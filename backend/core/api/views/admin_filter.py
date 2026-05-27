from rest_framework.permissions import IsAdminUser
from rest_framework.viewsets import ModelViewSet

from core.api.serializers.filter import FilterSerializer
from core.models.models import Filter


class AdminFilterViewSet(ModelViewSet):
    queryset = Filter.objects.all().order_by("effective_wavelength_nm")
    serializer_class = FilterSerializer
    permission_classes = [IsAdminUser]