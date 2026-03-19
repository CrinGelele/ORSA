from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from core.models.models import Project, ProjectResult
from core.api.serializers.project import ProjectSerializer
from core.api.serializers.result import ProjectResultSerializer
from core.services.ml_service import predict_redshift, calculate_distance


class ProjectViewSet(ModelViewSet):
    queryset = Project.objects.all()
    serializer_class = ProjectSerializer

    @action(detail=True, methods=["post"])
    def predict(self, request, pk=None):
        project = self.get_object()

        images = project.images.all()

        if not images.exists():
            return Response({"error": "No images in project"}, status=400)

        result = ProjectResult.objects.create(
            project=project,
            status="processing"
        )

        try:
            image_data = [
                {
                    "path": img.image.path,
                    "filter": img.filter.name if img.filter else None
                }
                for img in images
            ]

            data = predict_redshift(image_data)
            distance = calculate_distance(data["redshift"])

            result.redshift = data["redshift"]
            result.distance = distance
            result.confidence = data["confidence"]
            result.status = "completed"
            result.save()

        except Exception as e:
            result.status = "failed"
            result.save()

            return Response({"error": str(e)}, status=500)

        return Response(ProjectResultSerializer(result).data)
    
    @action(detail=True, methods=["get"])
    def results(self, request, pk=None):
        project = self.get_object()
        results = project.results.all()
        return Response(ProjectResultSerializer(results, many=True).data)