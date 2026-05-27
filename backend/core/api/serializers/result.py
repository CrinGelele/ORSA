from rest_framework import serializers

from core.models.models import ProjectResult, ResultImageSnapshot
from core.services.ml_service import C_KM_S, H0_KM_S_MPC


class ResultImageSnapshotSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()
    filter_color = serializers.CharField(read_only=True)
    filter_name = serializers.CharField(read_only=True)

    class Meta:
        model = ResultImageSnapshot
        fields = (
            "id",
            "image_url",
            "file_name",
            "file_extension",
            "filter_name",
            "filter_color",
        )

    def get_image_url(self, obj):
        if not obj.image:
            return None
        return obj.image.url


class ProjectResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectResult
        fields = (
            "id",
            "project",
            "redshift",
            "distance",
            "confidence",
            "model_version",
            "status",
            "created_at",
            "image_count",
        )
        read_only_fields = fields


class ProjectResultDetailSerializer(ProjectResultSerializer):
    images = ResultImageSnapshotSerializer(
        source="image_snapshots",
        many=True,
        read_only=True,
    )
    h0 = serializers.SerializerMethodField()
    c_km_s = serializers.SerializerMethodField()

    class Meta(ProjectResultSerializer.Meta):
        fields = ProjectResultSerializer.Meta.fields + (
            "images",
            "h0",
            "c_km_s",
        )
        read_only_fields = fields

    def get_h0(self, obj):
        return H0_KM_S_MPC

    def get_c_km_s(self, obj):
        return C_KM_S
