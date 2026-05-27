from rest_framework.exceptions import PermissionDenied
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from core.api.serializers.image import ProjectImageSerializer
from core.models.models import ProjectImage
from core.project_permissions import READABLE_ROLES, can_manage_project


class ProjectImageViewSet(ModelViewSet):
    queryset = ProjectImage.objects.select_related("filter", "project")
    serializer_class = ProjectImageSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        qs = ProjectImage.objects.filter(
            project__userproject__user=self.request.user,
            project__userproject__role__in=READABLE_ROLES,
        ).select_related("filter", "project")
        project_id = self.request.query_params.get("project")
        if project_id:
            qs = qs.filter(project_id=project_id)
        return qs.order_by("uploaded_at")

    def _require_manage(self, project):
        if not can_manage_project(self.request.user, project):
            raise PermissionDenied("Недостаточно прав для изменения снимков.")

    def perform_create(self, serializer):
        project = serializer.validated_data["project"]
        self._require_manage(project)
        serializer.save()

    def perform_update(self, serializer):
        self._require_manage(serializer.instance.project)
        serializer.save()

    def perform_destroy(self, instance):
        self._require_manage(instance.project)
        instance.delete()
