from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("core", "0007_admin_user"),
    ]

    operations = [
        migrations.AddField(
            model_name="projectimage",
            name="preview",
            field=models.ImageField(blank=True, null=True, upload_to="images/previews/"),
        ),
        migrations.AlterField(
            model_name="projectimage",
            name="image",
            field=models.FileField(upload_to="images/"),
        ),
    ]
