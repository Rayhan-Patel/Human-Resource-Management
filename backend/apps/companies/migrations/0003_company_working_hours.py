# Generated migration for adding working hours to Company model

from django.db import migrations, models
from decimal import Decimal


class Migration(migrations.Migration):

    dependencies = [
        ('companies', '0002_company_ceo_name'),
    ]

    operations = [
        migrations.AddField(
            model_name='company',
            name='working_hours',
            field=models.DecimalField(
                decimal_places=2,
                default=Decimal('8.0'),
                help_text='Standard number of working hours per day (e.g., 8.00)',
                max_digits=4,
                verbose_name='Standard Working Hours per Day'
            ),
        ),
    ]
