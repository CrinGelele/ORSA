from rest_framework import serializers

from core.models.models import Filter


class FilterSerializer(serializers.ModelSerializer):
    class Meta:
        model = Filter
        fields = ("id", "name", "effective_wavelength_nm", "color")

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Укажите название фильтра.")
        return value

    def validate_color(self, value):
        value = value.strip()
        if not value.startswith("#") or len(value) != 7:
            raise serializers.ValidationError("Цвет должен быть в формате #RRGGBB.")
        return value

    def validate_effective_wavelength_nm(self, value):
        if value <= 0:
            raise serializers.ValidationError("Длина волны должна быть больше нуля.")
        return value