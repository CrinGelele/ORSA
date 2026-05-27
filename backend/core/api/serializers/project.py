from rest_framework import serializers

from core.models.models import Project, Tag
from core.project_permissions import can_manage_project, get_membership


class TagSerializer(serializers.ModelSerializer):
    class Meta:
        model = Tag
        fields = ("id", "name", "color")

    def validate_name(self, value):
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Укажите название метки.")
        qs = Tag.objects.filter(name__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("Метка с таким именем уже существует.")
        return value

    def validate_color(self, value):
        value = value.strip()
        if not value.startswith("#") or len(value) != 7:
            raise serializers.ValidationError("Цвет должен быть в формате #RRGGBB.")
        return value


class ProjectSerializer(serializers.ModelSerializer):
    tags = TagSerializer(many=True, read_only=True)
    tag_ids = serializers.PrimaryKeyRelatedField(
        queryset=Tag.objects.all(),
        many=True,
        write_only=True,
        required=False,
    )
    role = serializers.SerializerMethodField()
    can_edit = serializers.SerializerMethodField()
    can_manage = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = (
            'id',
            'name',
            'created_at',
            'tags',
            'tag_ids',
            'role',
            'can_edit',
            'can_manage',
        )
        read_only_fields = ('id', 'created_at', 'tags', 'role', 'can_edit', 'can_manage')

    def get_role(self, obj):
        request = self.context.get('request')
        if not request or not request.user.is_authenticated:
            return None
        membership = get_membership(request.user, obj)
        return membership.role if membership else None

    def get_can_edit(self, obj):
        request = self.context.get('request')
        if not request:
            return False
        return can_manage_project(request.user, obj)

    def get_can_manage(self, obj):
        return self.get_can_edit(obj)

    def update(self, instance, validated_data):
        tag_ids = validated_data.pop('tag_ids', None)
        instance = super().update(instance, validated_data)
        if tag_ids is not None:
            instance.tags.set(tag_ids)
        return instance