from rest_framework.viewsets import ReadOnlyModelViewSet
from core.models.models import ProjectResult
from core.api.serializers.result import ProjectResultSerializer


class ProjectResultViewSet(ReadOnlyModelViewSet):
    queryset = ProjectResult.objects.all()
    serializer_class = ProjectResultSerializer