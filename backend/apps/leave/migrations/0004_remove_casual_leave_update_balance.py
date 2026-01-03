# Generated migration for removing casual leave and updating leave balance

from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ('leave', '0003_alter_leavebalance_user_leavepolicy'),
    ]

    operations = [
        # Remove casual_leave_days from LeavePolicy
        migrations.RemoveField(
            model_name='leavepolicy',
            name='casual_leave_days',
        ),
        # Remove casual_leave from LeaveBalance
        migrations.RemoveField(
            model_name='leavebalance',
            name='casual_leave',
        ),
        # Remove casual_leave_used from LeaveBalance
        migrations.RemoveField(
            model_name='leavebalance',
            name='casual_leave_used',
        ),
        # Add unpaid_leave_used to LeaveBalance
        migrations.AddField(
            model_name='leavebalance',
            name='unpaid_leave_used',
            field=models.PositiveIntegerField(default=0),
        ),
    ]
