import os

from django.core.files.base import ContentFile
from django.db import migrations, models
import django.db.models.deletion


def backfill_from_m2m(apps, schema_editor):
    ProjectResult = apps.get_model("core", "ProjectResult")
    ResultImageSnapshot = apps.get_model("core", "ResultImageSnapshot")
    ProjectImage = apps.get_model("core", "ProjectImage")

    for result in ProjectResult.objects.all():
        image_ids = list(result.images.values_list("id", flat=True))
        if not image_ids:
            continue

        result.image_count = len(image_ids)
        result.save(update_fields=["image_count"])

        for order, image_id in enumerate(image_ids):
            try:
                img = ProjectImage.objects.select_related("filter").get(pk=image_id)
            except ProjectImage.DoesNotExist:
                continue

            filter_name = ""
            filter_color = "#6b7280"
            if img.filter_id:
                Filter = apps.get_model("core", "Filter")
                try:
                    f = Filter.objects.get(pk=img.filter_id)
                    filter_name = f.name
                    filter_color = f.color
                except Filter.DoesNotExist:
                    pass

            snapshot = ResultImageSnapshot(
                result=result,
                file_name=img.file_name,
                file_extension=img.file_extension or "",
                filter_name=filter_name,
                filter_color=filter_color,
                order=order,
            )
            if img.image:
                base_name = os.path.basename(img.image.name)
                with img.image.open("rb") as source:
                    snapshot.image.save(base_name, ContentFile(source.read()), save=False)
            snapshot.save()


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0004_projectresult_images"),
    ]

    operations = [
        migrations.AddField(
            model_name="projectresult",
            name="image_count",
            field=models.PositiveIntegerField(
                default=0,
                verbose_name="Количество_снимков",
            ),
        ),
        migrations.CreateModel(
            name="ResultImageSnapshot",
            fields=[
                (
                    "id",
                    models.BigAutoField(
                        auto_created=True,
                        primary_key=True,
                        serialize=False,
                        verbose_name="ID",
                    ),
                ),
                ("image", models.ImageField(upload_to="result_snapshots/")),
                ("file_name", models.CharField(max_length=255)),
                ("file_extension", models.CharField(blank=True, max_length=10)),
                ("filter_name", models.CharField(blank=True, max_length=100)),
                ("filter_color", models.CharField(default="#6b7280", max_length=7)),
                ("order", models.PositiveSmallIntegerField(default=0)),
                (
                    "result",
                    models.ForeignKey(
                        on_delete=django.db.models.deletion.CASCADE,
                        related_name="image_snapshots",
                        to="core.projectresult",
                    ),
                ),
            ],
            options={
                "ordering": ("order", "id"),
            },
        ),
        migrations.RunPython(backfill_from_m2m, migrations.RunPython.noop),
        migrations.RemoveField(
            model_name="projectresult",
            name="images",
        ),
    ]
