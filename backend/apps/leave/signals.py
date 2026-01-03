from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone
from django.contrib.auth import get_user_model
from apps.companies.models import Company
from .models import LeaveBalance, LeavePolicy

User = get_user_model()


@receiver(post_save, sender=Company)
def create_company_leave_policy(sender, instance, created, **kwargs):
    """Create default leave policy for new company"""
    if created:
        current_year = timezone.now().year
        # Create for current year and next year
        for year in [current_year, current_year + 1]:
            LeavePolicy.objects.get_or_create(
                company=instance,
                year=year,
                defaults={
                    'paid_leave_days': 12,
                    'sick_leave_days': 6,
                    'casual_leave_days': 6
                }
            )


@receiver(post_save, sender=User)
def create_employee_leave_balance(sender, instance, created, **kwargs):
    """Create leave balance for new employee based on company policy"""
    if created and instance.role != User.Role.ADMIN:  # Admins might not need leave balance? kept it flexible
        current_year = timezone.now().year
        
        # Get company policy or use defaults
        paid_leaves = 12
        sick_leaves = 6
        casual_leaves = 6
        
        if instance.company:
            try:
                policy = LeavePolicy.objects.get(company=instance.company, year=current_year)
                paid_leaves = policy.paid_leave_days
                sick_leaves = policy.sick_leave_days
                casual_leaves = policy.casual_leave_days
            except LeavePolicy.DoesNotExist:
                # If no policy exists for this year, maybe create one?
                # For now, fallback to defaults
                pass
        
        LeaveBalance.objects.create(
            user=instance,
            year=current_year,
            paid_leave=paid_leaves,
            sick_leave=sick_leaves,
            casual_leave=casual_leaves
        )
