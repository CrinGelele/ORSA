from django.contrib.auth.hashers import make_password
from django.db import migrations


def create_admin_user(apps, schema_editor):
    User = apps.get_model("auth", "User")
    user, _ = User.objects.get_or_create(
        username="admin",
        defaults={
            "email": "admin@orsa.local",
            "is_staff": True,
            "is_superuser": True,
            "password": make_password("admin"),
        },
    )
    user.password = make_password("admin")
    user.is_staff = True
    user.is_superuser = True
    user.save()


def remove_admin_user(apps, schema_editor):
    User = apps.get_model("auth", "User")
    User.objects.filter(username="admin").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0006_userproject_unique"),
    ]

    operations = [
        migrations.RunPython(create_admin_user, remove_admin_user),
    ]
