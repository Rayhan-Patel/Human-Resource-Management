from django.db.models.signals import post_save
from django.dispatch import receiver
from django.utils import timezone
from django.contrib.auth import get_user_model
from apps.companies.models import Company
from apps.employees.models import Profile
from .models import LeaveBalance, LeavePolicy
import math

User = get_user_model()


def calculate_prorated_leave(user, year):
    """
    Calculate pro-rated leave balance based on joining date.
    If an employee joins mid-year, their leave balance is calculated proportionally.
    """
    # Get company policy or use defaults
    paid_leaves = 12
    sick_leaves = 6
    
    if user.company:
        try:
            policy = LeavePolicy.objects.get(company=user.company, year=year)
            paid_leaves = policy.paid_leave_days
            sick_leaves = policy.sick_leave_days
        except LeavePolicy.DoesNotExist:
            pass
    
    # Get joining date from profile
    joining_date = None
    try:
        profile = Profile.objects.get(user=user)
        joining_date = profile.joining_date
    except Profile.DoesNotExist:
        pass
    
    # Calculate pro-rated leaves based on joining date
    if joining_date and joining_date.year == year:
        # Employee joined this year - pro-rate leaves
        # Calculate remaining months in the year (including the joining month)
        remaining_months = 12 - joining_date.month + 1
        
        # Pro-rate the leaves (round up to give benefit to employee)
        paid_leaves = math.ceil((paid_leaves * remaining_months) / 12)
        sick_leaves = math.ceil((sick_leaves * remaining_months) / 12)
    
    # Create or update the leave balance
    balance, created = LeaveBalance.objects.update_or_create(
        user=user,
        year=year,
        defaults={
            'paid_leave': paid_leaves,
            'sick_leave': sick_leaves,
        }
    )
    
    return balance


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
                }
            )


@receiver(post_save, sender=User)
def create_employee_leave_balance(sender, instance, created, **kwargs):
    """Create leave balance for new employee based on company policy with pro-rating"""
    if created and instance.role != User.Role.ADMIN:
        current_year = timezone.now().year
        # Calculate pro-rated leave balance
        calculate_prorated_leave(instance, current_year)


@receiver(post_save, sender=Profile)
def update_leave_balance_on_joining_date_change(sender, instance, **kwargs):
    """Update leave balance when employee's joining date is updated"""
    if instance.joining_date:
        from datetime import date
        
        # Handle both date object and string
        joining_date = instance.joining_date
        if isinstance(joining_date, str):
            try:
                joining_date = date.fromisoformat(joining_date)
            except (ValueError, TypeError):
                return  # Invalid date format, skip
        
        current_year = timezone.now().year
        user = instance.user
        
        # Only recalculate if joining date is in the current year
        if joining_date.year == current_year:
            # Check if balance exists and hasn't been used yet
            try:
                balance = LeaveBalance.objects.get(user=user, year=current_year)
                # Only update if no leaves have been used (to avoid messing up records)
                if balance.paid_leave_used == 0 and balance.sick_leave_used == 0:
                    calculate_prorated_leave(user, current_year)
            except LeaveBalance.DoesNotExist:
                calculate_prorated_leave(user, current_year)
