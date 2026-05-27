from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0003_seed_filters_tags'),
    ]

    operations = [
        migrations.AddField(
            model_name='projectresult',
            name='images',
            field=models.ManyToManyField(blank=True, related_name='results', to='core.projectimage'),
        ),
    ]
