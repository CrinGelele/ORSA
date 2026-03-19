from rest_framework import serializers
from core.models.models import Filter


class FilterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Filter
        fields = "__all__"