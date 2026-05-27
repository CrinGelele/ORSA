from core.models.models import UserProfile


def get_or_create_profile(user) -> UserProfile:
    profile, _ = UserProfile.objects.get_or_create(user=user)
    return profile


def serialize_user(user) -> dict:
    from core.api.serializers.profile import ProfileSerializer

    profile = get_or_create_profile(user)
    return ProfileSerializer(profile).data
