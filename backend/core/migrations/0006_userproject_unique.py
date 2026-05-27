from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0005_result_image_snapshots'),
    ]

    operations = [
        migrations.AddConstraint(
            model_name='userproject',
            constraint=models.UniqueConstraint(
                fields=('user', 'project'),
                name='unique_user_project',
            ),
        ),
    ]
