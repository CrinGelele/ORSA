import os

from django.db import transaction
from rest_framework import serializers

from core.models.models import Project, ProjectImage
from core.services.image_data import file_extension, is_fits_filename, save_upload_preview


class ProjectImageSerializer(serializers.ModelSerializer):
    filter_color = serializers.CharField(source="filter.color", read_only=True, default="")
    filter_name = serializers.CharField(source="filter.name", read_only=True, default="")
    image_url = serializers.SerializerMethodField()
    is_fits = serializers.SerializerMethodField()

    class Meta:
        model = ProjectImage
        fields = (
            "id",
            "project",
            "image",
            "image_url",
            "is_fits",
            "file_name",
            "file_extension",
            "filter",
            "filter_color",
            "filter_name",
            "uploaded_at",
        )
        read_only_fields = (
            "id",
            "file_name",
            "file_extension",
            "uploaded_at",
            "image_url",
            "is_fits",
        )

    def get_image_url(self, obj):
        request = self.context.get("request")
        if obj.preview:
            url = obj.preview.url
            return request.build_absolute_uri(url) if request else url
        if obj.image and not is_fits_filename(obj.file_name or obj.image.name):
            url = obj.image.url
            return request.build_absolute_uri(url) if request else url
        return None

    def get_is_fits(self, obj):
        return is_fits_filename(obj.file_name or (obj.image.name if obj.image else ""))

    def validate_project(self, project: Project):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            if not project.userproject_set.filter(user=request.user).exists():
                raise serializers.ValidationError("Нет доступа к этому проекту.")
        return project

    def _apply_image_file_metadata(self, validated_data):
        image_file = validated_data.get("image")
        if image_file:
            validated_data["file_name"] = os.path.basename(image_file.name)
            validated_data["file_extension"] = file_extension(image_file.name) or "bin"

    @transaction.atomic
    def create(self, validated_data):
        if validated_data.get("image"):
            self._apply_image_file_metadata(validated_data)
        instance = super().create(validated_data)
        if instance.image:
            save_upload_preview(instance, instance.file_name)
            instance.save(update_fields=["preview"])
        return instance

    @transaction.atomic
    def update(self, instance, validated_data):
        validated_data.pop("filter", None)
        new_image = validated_data.get("image")
        if new_image:
            self._apply_image_file_metadata(validated_data)
        instance = super().update(instance, validated_data)
        if new_image:
            save_upload_preview(instance, instance.file_name)
            instance.save(update_fields=["preview"])
        return instance
