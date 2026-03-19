from rest_framework.viewsets import ModelViewSet
from rest_framework.permissions import IsAdminUser

from core.models.models import Filter
from core.api.serializers.filter import FilterSerializer


class AdminFilterViewSet(ModelViewSet):
    queryset = Filter.objects.all()
    serializer_class = FilterSerializer
    #permission_classes = [IsAdminUser]