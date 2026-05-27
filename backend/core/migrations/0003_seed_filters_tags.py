from django.db import migrations

FILTERS = [
    ('Ультрафиолетовый', 365.0, '#7C3AED'),
    ('Синий', 450.0, '#2563EB'),
    ('Зелёный', 550.0, '#16A34A'),
    ('Красный', 700.0, '#DC2626'),
    ('Инфракрасный', 850.0, '#92400E'),
]

TAGS = [
    ('Метка1', '#16A34A'),
    ('Метка2', '#2563EB'),
    ('Архив', '#9333EA'),
]


def seed(apps, schema_editor):
    Filter = apps.get_model('core', 'Filter')
    Tag = apps.get_model('core', 'Tag')
    for name, wavelength, color in FILTERS:
        Filter.objects.get_or_create(
            name=name,
            defaults={
                'effective_wavelength_nm': wavelength,
                'color': color,
            },
        )
    for name, color in TAGS:
        Tag.objects.get_or_create(name=name, defaults={'color': color})


def unseed(apps, schema_editor):
    Filter = apps.get_model('core', 'Filter')
    Tag = apps.get_model('core', 'Tag')
    Filter.objects.filter(name__in=[f[0] for f in FILTERS]).delete()
    Tag.objects.filter(name__in=[t[0] for t in TAGS]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('core', '0002_userprofile'),
    ]

    operations = [
        migrations.RunPython(seed, unseed),
    ]
