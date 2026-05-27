from rest_framework import serializers

from core.models.models import Comment


class CommentSerializer(serializers.ModelSerializer):
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)
    author_name = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = (
            "id",
            "project",
            "content",
            "user_id",
            "username",
            "author_name",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "user_id",
            "username",
            "author_name",
            "created_at",
            "updated_at",
        )

    def get_author_name(self, obj):
        profile = getattr(obj.user, "profile", None)
        if profile:
            full = f"{profile.first_name} {profile.last_name}".strip()
            if full:
                return full
        return obj.user.username

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)
