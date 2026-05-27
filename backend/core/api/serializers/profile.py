from rest_framework import serializers

from core.models.models import UserProfile


ALLOWED_IMAGE_TYPES = {
    'image/jpeg',
    'image/jpg',
    'image/pjpeg',
    'image/png',
    'image/webp',
}
ALLOWED_IMAGE_EXTENSIONS = ('.jpg', '.jpeg', '.png', '.webp')
MAX_PHOTO_SIZE = 5 * 1024 * 1024


class ProfileSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = UserProfile
        fields = (
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'registered_at',
            'photo_url',
        )
        read_only_fields = ('id', 'username', 'email', 'registered_at', 'photo_url')


class ProfileUpdateSerializer(serializers.Serializer):
    first_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    last_name = serializers.CharField(max_length=150, required=False, allow_blank=True)
    photo = serializers.ImageField(required=False)

    def validate_photo(self, value):
        content_type = (getattr(value, 'content_type', '') or '').lower()
        name_lower = (getattr(value, 'name', '') or '').lower()
        type_ok = content_type in ALLOWED_IMAGE_TYPES
        ext_ok = name_lower.endswith(ALLOWED_IMAGE_EXTENSIONS)
        if not type_ok and not ext_ok:
            raise serializers.ValidationError(
                'Допустимые форматы: JPEG, PNG, WebP.'
            )
        if value.size > MAX_PHOTO_SIZE:
            raise serializers.ValidationError('Размер файла не должен превышать 5 МБ.')
        return value

    def update(self, instance: UserProfile, validated_data):
        from core.services.storage import (
            StorageError,
            delete_object_by_url,
            upload_profile_photo,
        )

        if 'first_name' in validated_data:
            instance.first_name = validated_data['first_name']
        if 'last_name' in validated_data:
            instance.last_name = validated_data['last_name']

        photo = validated_data.get('photo')
        if photo:
            content_type = (photo.content_type or 'image/jpeg').lower()
            if instance.photo_url:
                delete_object_by_url(instance.photo_url)
            try:
                instance.photo_url = upload_profile_photo(
                    instance.user_id,
                    photo,
                    content_type,
                )
            except StorageError as exc:
                raise serializers.ValidationError({'photo': exc.message}) from exc

        instance.save()
        return instance
