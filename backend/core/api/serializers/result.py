from rest_framework import serializers
from core.models.models import ProjectResult


class ProjectResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectResult
        fields = "__all__"