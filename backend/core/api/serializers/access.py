from django.contrib.auth import get_user_model
from rest_framework import serializers

from core.models.models import UserProject

User = get_user_model()


class ProjectAccessSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = UserProject
        fields = ("id", "username", "role", "granted_at")
        read_only_fields = fields


class GrantAccessSerializer(serializers.Serializer):
    username = serializers.CharField(max_length=150)

    def validate_username(self, value):
        username = value.strip()
        if not username:
            raise serializers.ValidationError("Укажите имя пользователя.")
        try:
            return User.objects.get(username__iexact=username)
        except User.DoesNotExist:
            raise serializers.ValidationError("Пользователь с таким ником не найден.")
