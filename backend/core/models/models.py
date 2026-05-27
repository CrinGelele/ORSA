from django.db import models
from django.contrib.auth import get_user_model
from core.services.minio_media_storage import minio_media_storage

User = get_user_model()


class Tag(models.Model):
    name = models.CharField(max_length=100)
    color = models.CharField(max_length=7)  # HEX

    def __str__(self):
        return self.name


class Project(models.Model):
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    tags = models.ManyToManyField(Tag, blank=True, related_name="projects")

    def __str__(self):
        return self.name


class Filter(models.Model):
    name = models.CharField(max_length=100, default="unknown")
    effective_wavelength_nm = models.FloatField()
    color = models.CharField(max_length=7)

    def __str__(self):
        return f"{self.name} ({self.effective_wavelength_nm} nm)"


class ProjectImage(models.Model):
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="images")
    image = models.FileField(upload_to="images/", storage=minio_media_storage)
    preview = models.ImageField(
        upload_to="images/previews/",
        storage=minio_media_storage,
        null=True,
        blank=True,
    )
    file_name = models.CharField(max_length=255)
    file_extension = models.CharField(max_length=10)

    filter = models.ForeignKey(Filter, on_delete=models.SET_NULL, null=True, blank=True)

    tags = models.ManyToManyField(Tag, blank=True)

    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.file_name


class ProjectResult(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("processing", "Processing"),
        ("completed", "Completed"),
        ("failed", "Failed"),
    ]

    project = models.ForeignKey(
        Project,
        on_delete=models.CASCADE,
        related_name="results"
    )

    redshift = models.FloatField(null=True, blank=True)
    distance = models.FloatField(null=True, blank=True)
    confidence = models.FloatField(null=True, blank=True)

    model_version = models.CharField(max_length=50, default="v1")

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")

    created_at = models.DateTimeField(auto_now_add=True)

    image_count = models.PositiveIntegerField(
        "Количество_снимков",
        default=0,
    )


class ResultImageSnapshot(models.Model):
    """Снимок изображения на момент вычисления (не зависит от удаления из проекта)."""

    result = models.ForeignKey(
        ProjectResult,
        on_delete=models.CASCADE,
        related_name="image_snapshots",
    )
    image = models.ImageField(
        upload_to="result_snapshots/",
        storage=minio_media_storage,
    )
    file_name = models.CharField(max_length=255)
    file_extension = models.CharField(max_length=10, blank=True)
    filter_name = models.CharField(max_length=100, blank=True)
    filter_color = models.CharField(max_length=7, default="#6b7280")
    order = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ("order", "id")

    def __str__(self):
        return f"Snapshot({self.file_name})"


class Comment(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    project = models.ForeignKey(Project, on_delete=models.CASCADE, related_name="comments")

    content = models.TextField()
    tags = models.ManyToManyField(Tag, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class UserProfile(models.Model):
    """Профиль пользователя: имя, фамилия, дата регистрации, ссылка на фото в MinIO."""

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="profile",
    )
    first_name = models.CharField(
        "Имя_пользователя",
        max_length=150,
        blank=True,
    )
    last_name = models.CharField(
        "Фамилия_пользователя",
        max_length=150,
        blank=True,
    )
    registered_at = models.DateTimeField(
        "Дата_регистрации",
        auto_now_add=True,
    )
    photo_url = models.URLField(
        "Ссылка_на_фото",
        max_length=500,
        blank=True,
    )

    def __str__(self):
        return f"Profile({self.user.username})"


class UserProject(models.Model):
    ROLE_CHOICES = [
        ("read", "Read"),
        ("denied", "Denied"),
        ("write", "Write"),
        ("admin", "Admin"),
    ]

    user = models.ForeignKey(User, on_delete=models.CASCADE)
    project = models.ForeignKey(Project, on_delete=models.CASCADE)

    role = models.CharField(max_length=10, choices=ROLE_CHOICES)

    granted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("user", "project"),
                name="unique_user_project",
            ),
        ]