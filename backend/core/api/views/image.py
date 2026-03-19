from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response

from core.models.models import ProjectImage, ProjectResult
from core.api.serializers.image import ProjectImageSerializer
from core.api.serializers.result import ProjectResultSerializer
from core.services.ml_service import predict_redshift, calculate_distance


class ProjectImageViewSet(ModelViewSet):
    queryset = ProjectImage.objects.all()
    serializer_class = ProjectImageSerializer

    @action(detail=True, methods=["post"])
    def predict(self, request, pk=None):
        image = self.get_object()

        result = ProjectResult.objects.create(
            image=image,
            status="processing"
        )

        try:
            data = predict_redshift(image.image.path)
            distance = calculate_distance(data["redshift"])

            result.redshift = data["redshift"]
            result.distance = distance
            result.confidence = data["confidence"]
            result.status = "completed"
            result.save()

        except Exception:
            result.status = "failed"
            result.save()

        return Response(ProjectResultSerializer(result).data)