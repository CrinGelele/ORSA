from rest_framework import mixins, viewsets
from rest_framework.permissions import IsAuthenticated

from core.api.serializers.project import TagSerializer
from core.models.models import Tag


class TagViewSet(mixins.CreateModelMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    queryset = Tag.objects.all().order_by("name")
    serializer_class = TagSerializer
    permission_classes = [IsAuthenticated]
