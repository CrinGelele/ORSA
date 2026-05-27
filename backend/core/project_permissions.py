from django.contrib.auth import get_user_model

from core.models.models import Project, UserProject

User = get_user_model()

ROLE_ADMIN = "admin"
ROLE_READ = "read"
ROLE_DENIED = "denied"

READABLE_ROLES = (ROLE_ADMIN, ROLE_READ)
GUEST_ROLES = (ROLE_READ, ROLE_DENIED)


def get_membership(user, project: Project) -> UserProject | None:
    if not user or not user.is_authenticated:
        return None
    try:
        return UserProject.objects.get(user=user, project=project)
    except UserProject.DoesNotExist:
        return None


def can_read_project(user, project: Project) -> bool:
    membership = get_membership(user, project)
    return membership is not None and membership.role in READABLE_ROLES


def can_manage_project(user, project: Project) -> bool:
    membership = get_membership(user, project)
    return membership is not None and membership.role == ROLE_ADMIN


def accessible_projects_queryset(user):
    return Project.objects.filter(
        userproject__user=user,
        userproject__role__in=READABLE_ROLES,
    ).distinct()
