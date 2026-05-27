from django.urls import path
from rest_framework.routers import DefaultRouter

from core.api.views.admin_auth import AdminLoginView, AdminLogoutView, AdminMeView
from core.api.views.admin_filter import AdminFilterViewSet
from core.api.views.filter import FilterViewSet
from core.api.views.tag import TagViewSet
from core.api.views.auth import LoginView, LogoutView, MeView, RegisterView
from core.api.views.profile import ProfileView
from core.api.views.comment import CommentViewSet
from core.api.views.image import ProjectImageViewSet
from core.api.views.project import ProjectViewSet
from core.api.views.result import ProjectResultViewSet

router = DefaultRouter()

router.register(r"projects", ProjectViewSet)
router.register(r"images", ProjectImageViewSet)
router.register(r"results", ProjectResultViewSet)
router.register(r"comments", CommentViewSet)
router.register(r"filters", FilterViewSet, basename="filter")
router.register(r"tags", TagViewSet, basename="tag")
router.register(r"admin/filters", AdminFilterViewSet, basename="admin-filter")

urlpatterns = [
    path("admin/auth/login/", AdminLoginView.as_view(), name="admin-auth-login"),
    path("admin/auth/me/", AdminMeView.as_view(), name="admin-auth-me"),
    path("admin/auth/logout/", AdminLogoutView.as_view(), name="admin-auth-logout"),
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/me/", MeView.as_view(), name="auth-me"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout"),
    path("auth/profile/", ProfileView.as_view(), name="auth-profile"),
    *router.urls,
]



