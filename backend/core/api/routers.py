from rest_framework.routers import DefaultRouter
from core.api.views.admin_filter import AdminFilterViewSet

from core.api.views.project import ProjectViewSet
from core.api.views.image import ProjectImageViewSet
from core.api.views.result import ProjectResultViewSet
from core.api.views.comment import CommentViewSet

router = DefaultRouter()

router.register(r"projects", ProjectViewSet)
router.register(r"images", ProjectImageViewSet)
router.register(r"results", ProjectResultViewSet)
router.register(r"comments", CommentViewSet)
router.register(r"admin/filters", AdminFilterViewSet)

urlpatterns = router.urls



