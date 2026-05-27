from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ReadOnlyModelViewSet

from core.api.serializers.result import (
    ProjectResultDetailSerializer,
    ProjectResultSerializer,
)
from core.models.models import ProjectResult
from core.project_permissions import READABLE_ROLES


class ProjectResultViewSet(ReadOnlyModelViewSet):
    queryset = ProjectResult.objects.all()
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return (
            ProjectResult.objects.filter(
                project__userproject__user=self.request.user,
                project__userproject__role__in=READABLE_ROLES,
            )
            .select_related('project')
            .prefetch_related('image_snapshots')
        )

    def get_serializer_class(self):
        if self.action == 'retrieve':
            return ProjectResultDetailSerializer
        return ProjectResultSerializer
