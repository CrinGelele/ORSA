from rest_framework.viewsets import ModelViewSet
from core.models.models import Comment
from core.api.serializers.comment import CommentSerializer


class CommentViewSet(ModelViewSet):
    queryset = Comment.objects.all()
    serializer_class = CommentSerializer