from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ModelViewSet

from core.api.serializers.comment import CommentSerializer
from core.models.models import Comment
from core.project_permissions import READABLE_ROLES, can_manage_project, can_read_project


class CommentViewSet(ModelViewSet):
    queryset = Comment.objects.all()
    serializer_class = CommentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        qs = Comment.objects.filter(
            project__userproject__user=self.request.user,
            project__userproject__role__in=READABLE_ROLES,
        ).select_related("user", "user__profile").order_by("-created_at")

        project_id = self.request.query_params.get("project")
        if project_id:
            qs = qs.filter(project_id=project_id)
        return qs

    def perform_create(self, serializer):
        project = serializer.validated_data["project"]
        if not can_read_project(self.request.user, project):
            raise PermissionDenied("Нет доступа к проекту.")
        serializer.save()

    def perform_update(self, serializer):
        comment = self.get_object()
        if comment.user_id != self.request.user.id:
            raise PermissionDenied("Можно редактировать только свои комментарии.")
        serializer.save()

    def perform_destroy(self, instance):
        is_author = instance.user_id == self.request.user.id
        is_owner = can_manage_project(self.request.user, instance.project)
        if not is_author and not is_owner:
            raise PermissionDenied(
                "Удалять можно только свои комментарии или любые — владельцу проекта."
            )
        instance.delete()
