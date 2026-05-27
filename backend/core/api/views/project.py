from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from core.api.serializers.access import GrantAccessSerializer, ProjectAccessSerializer
from core.api.serializers.project import ProjectSerializer
from core.api.serializers.result import ProjectResultSerializer
from core.models.models import Project, ProjectResult, UserProject
from core.project_permissions import (
    GUEST_ROLES,
    ROLE_DENIED,
    ROLE_READ,
    accessible_projects_queryset,
    can_manage_project,
    can_read_project,
)
from core.services.ml_service import predict_redshift, calculate_distance
from core.services.result_snapshot import create_result_image_snapshots


class ProjectViewSet(ModelViewSet):
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return accessible_projects_queryset(self.request.user).order_by("-created_at")

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context

    def _require_manage(self, project):
        if not can_manage_project(self.request.user, project):
            raise PermissionDenied("Недостаточно прав для изменения проекта.")

    def perform_create(self, serializer):
        project = serializer.save()
        UserProject.objects.get_or_create(
            user=self.request.user,
            project=project,
            defaults={"role": "admin"},
        )

    def perform_update(self, serializer):
        self._require_manage(serializer.instance)
        serializer.save()

    def perform_destroy(self, instance):
        self._require_manage(instance)
        instance.delete()

    @action(detail=True, methods=["post"])
    def predict(self, request, pk=None):
        project = self.get_object()
        self._require_manage(project)

        images = list(project.images.select_related("filter").all())

        if not images:
            return Response({"error": "В проекте нет снимков."}, status=400)

        result = ProjectResult.objects.create(
            project=project,
            status="processing",
            image_count=len(images),
        )
        create_result_image_snapshots(result, images)

        try:
            image_data = [
                {
                    "file": img.image,
                    "file_name": img.file_name,
                    "filter": img.filter.name if img.filter else None,
                    "wavelength_nm": (
                        img.filter.effective_wavelength_nm if img.filter else None
                    ),
                }
                for img in images
            ]

            data = predict_redshift(image_data)
            distance = calculate_distance(data["redshift"])

            result.redshift = data["redshift"]
            result.distance = distance
            result.confidence = data["confidence"]
            result.status = "completed"
            result.save()

        except Exception as e:
            result.status = "failed"
            result.save()
            return Response({"error": str(e)}, status=500)

        serializer = ProjectResultSerializer(result, context={"request": request})
        return Response(serializer.data)

    @action(detail=True, methods=["get"])
    def results(self, request, pk=None):
        project = self.get_object()
        if not can_read_project(request.user, project):
            raise PermissionDenied()
        results = project.results.all()
        serializer = ProjectResultSerializer(
            results,
            many=True,
            context={"request": request},
        )
        return Response(serializer.data)

    @action(detail=True, methods=["get", "post"], url_path="access")
    def access(self, request, pk=None):
        project = self.get_object()
        self._require_manage(project)

        if request.method == "GET":
            members = (
                UserProject.objects.filter(project=project, role__in=GUEST_ROLES)
                .select_related("user")
                .order_by("granted_at")
            )
            serializer = ProjectAccessSerializer(members, many=True)
            return Response(serializer.data)

        grant_serializer = GrantAccessSerializer(data=request.data)
        grant_serializer.is_valid(raise_exception=True)
        target_user = grant_serializer.validated_data["username"]

        if target_user == request.user:
            return Response(
                {"detail": "Нельзя выдать доступ самому себе."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        membership, created = UserProject.objects.update_or_create(
            project=project,
            user=target_user,
            defaults={"role": ROLE_READ},
        )
        if membership.role != ROLE_READ:
            membership.role = ROLE_READ
            membership.save(update_fields=["role"])

        out = ProjectAccessSerializer(membership)
        status_code = status.HTTP_201_CREATED if created else status.HTTP_200_OK
        return Response(out.data, status=status_code)

    @action(
        detail=True,
        methods=["patch"],
        url_path=r"access/(?P<member_id>\d+)",
    )
    def update_access(self, request, pk=None, member_id=None):
        project = self.get_object()
        self._require_manage(project)

        new_role = request.data.get("role")
        if new_role not in (ROLE_READ, ROLE_DENIED):
            return Response(
                {"detail": "Допустимые значения role: read, denied."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            membership = UserProject.objects.get(
                project=project,
                pk=member_id,
                role__in=GUEST_ROLES,
            )
        except UserProject.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

        membership.role = new_role
        membership.save(update_fields=["role"])
        return Response(ProjectAccessSerializer(membership).data)
