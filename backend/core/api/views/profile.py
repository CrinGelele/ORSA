from rest_framework import status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from core.api.serializers.profile import ProfileSerializer, ProfileUpdateSerializer
from core.profile_utils import get_or_create_profile


class ProfileView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        profile = get_or_create_profile(request.user)
        return Response(ProfileSerializer(profile).data)

    def patch(self, request):
        profile = get_or_create_profile(request.user)
        data = {}
        if hasattr(request.data, 'get'):
            for key in ('first_name', 'last_name'):
                if key in request.data:
                    data[key] = request.data.get(key)
        photo_file = request.FILES.get('photo')
        if photo_file:
            data['photo'] = photo_file

        serializer = ProfileUpdateSerializer(
            data=data,
            partial=True,
        )
        serializer.is_valid(raise_exception=True)
        profile = serializer.update(profile, serializer.validated_data)
        return Response(ProfileSerializer(profile).data)
