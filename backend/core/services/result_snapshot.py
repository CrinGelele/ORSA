import os

from django.core.files.base import ContentFile

from core.models.models import ProjectImage, ProjectResult, ResultImageSnapshot
from core.services.image_data import build_preview_content_file, is_fits_filename


def _snapshot_image_content(img: ProjectImage) -> tuple[ContentFile | None, str]:
    if img.preview:
        base_name = os.path.basename(img.preview.name)
        try:
            with img.preview.open("rb") as source:
                return ContentFile(source.read()), base_name
        except Exception:
            # Миграция на MinIO: в старых записях preview может ссылаться на несуществующий key.
            # В этом случае безопасно строим превью заново из исходного изображения.
            pass

    if not img.image:
        return None, ""

    if is_fits_filename(img.file_name or img.image.name):
        preview = build_preview_content_file(img.image, img.file_name)
        if preview:
            return preview, f"{os.path.splitext(img.file_name)[0]}_preview.png"
        return None, ""

    base_name = os.path.basename(img.image.name)
    with img.image.open("rb") as source:
        return ContentFile(source.read()), base_name


def create_result_image_snapshots(
    result: ProjectResult,
    project_images: list[ProjectImage],
) -> list[ResultImageSnapshot]:
    snapshots: list[ResultImageSnapshot] = []

    for order, img in enumerate(project_images):
        filter_name = ""
        filter_color = "#6b7280"
        if img.filter_id and img.filter:
            filter_name = img.filter.name
            filter_color = img.filter.color

        snapshot = ResultImageSnapshot(
            result=result,
            file_name=img.file_name,
            file_extension=img.file_extension,
            filter_name=filter_name,
            filter_color=filter_color,
            order=order,
        )

        content, name = _snapshot_image_content(img)
        if content and name:
            snapshot.image.save(name, content, save=False)

        snapshot.save()
        snapshots.append(snapshot)

    return snapshots
