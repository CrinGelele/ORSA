from django.db import migrations, models

import core.services.minio_media_storage


class Migration(migrations.Migration):
    dependencies = [
        ("core", "0008_projectimage_preview_fits"),
    ]

    operations = [
        migrations.AlterField(
            model_name="projectimage",
            name="image",
            field=models.FileField(
                storage=core.services.minio_media_storage.minio_media_storage,
                upload_to="images/",
            ),
        ),
        migrations.AlterField(
            model_name="projectimage",
            name="preview",
            field=models.ImageField(
                blank=True,
                null=True,
                storage=core.services.minio_media_storage.minio_media_storage,
                upload_to="images/previews/",
            ),
        ),
        migrations.AlterField(
            model_name="resultimagesnapshot",
            name="image",
            field=models.ImageField(
                storage=core.services.minio_media_storage.minio_media_storage,
                upload_to="result_snapshots/",
            ),
        ),
    ]
