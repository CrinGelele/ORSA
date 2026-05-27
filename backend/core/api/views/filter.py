from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ReadOnlyModelViewSet

from core.api.serializers.filter import FilterSerializer
from core.models.models import Filter


class FilterViewSet(ReadOnlyModelViewSet):
    queryset = Filter.objects.all().order_by('effective_wavelength_nm')
    serializer_class = FilterSerializer
    permission_classes = [IsAuthenticated]
