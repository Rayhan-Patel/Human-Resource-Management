from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError


class LeaveRequest(models.Model):
    """Leave Request Model"""
    
    class LeaveType(models.TextChoices):
        PAID = 'PAID', 'Paid Leave'
        SICK = 'SICK', 'Sick Leave'
        UNPAID = 'UNPAID', 'Unpaid Leave'
    
    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        APPROVED = 'APPROVED', 'Approved'
        REJECTED = 'REJECTED', 'Rejected'
        CANCELLED = 'CANCELLED', 'Cancelled'
    
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='leave_requests'
    )
    leave_type = models.CharField(
        max_length=15,
        choices=LeaveType.choices
    )
    start_date = models.DateField()
    end_date = models.DateField()
    reason = models.TextField()
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PENDING
    )
    
    # Sick leave certificate
    certificate = models.FileField(
        upload_to='leave_certificates/',
        null=True,
        blank=True,
        help_text='Required for Sick Leave'
    )
    
    # Approval details
    approved_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='approved_leaves'
    )
    admin_remarks = models.TextField(blank=True)
    approved_at = models.DateTimeField(null=True, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Leave Request'
        verbose_name_plural = 'Leave Requests'
        ordering = ['-created_at']
    
    def __str__(self):
        return f"{self.user.employee_id} - {self.leave_type} ({self.start_date} to {self.end_date})"
    
    def clean(self):
        if self.start_date and self.end_date:
            if self.end_date < self.start_date:
                raise ValidationError('End date must be after start date')
    
    @property
    def days_count(self):
        """Calculate number of leave days"""
        if self.start_date and self.end_date:
            return (self.end_date - self.start_date).days + 1
        return 0
    
    def save(self, *args, **kwargs):
        self.full_clean()
        super().save(*args, **kwargs)


class LeavePolicy(models.Model):
    """Company Leave Policy for a specific year"""
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='leave_policies'
    )
    year = models.PositiveIntegerField()
    
    # Leave limits (only 3 types: Paid, Sick, Unpaid)
    paid_leave_days = models.PositiveIntegerField(default=12, verbose_name='Paid Leave')
    sick_leave_days = models.PositiveIntegerField(default=6, verbose_name='Sick Leave')
    # Unpaid leaves are unlimited by default, so no limit field needed
    
    class Meta:
        verbose_name = 'Leave Policy'
        verbose_name_plural = 'Leave Policies'
        unique_together = ['company', 'year']
        ordering = ['-year', 'company']
    
    def __str__(self):
        return f"{self.company.name} - {self.year}"


class LeaveBalance(models.Model):
    """Leave Balance for each employee"""
    
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='leave_balances'
    )
    paid_leave = models.PositiveIntegerField(default=12)
    sick_leave = models.PositiveIntegerField(default=6)
    unpaid_leave_used = models.PositiveIntegerField(default=0)  # Track unpaid leave usage
    
    # Used leaves
    paid_leave_used = models.PositiveIntegerField(default=0)
    sick_leave_used = models.PositiveIntegerField(default=0)
    
    year = models.PositiveIntegerField()
    
    class Meta:
        verbose_name = 'Leave Balance'
        verbose_name_plural = 'Leave Balances'
        unique_together = ['user', 'year']
    
    def __str__(self):
        return f"{self.user.employee_id} - {self.year}"
    
    @property
    def paid_leave_remaining(self):
        return max(0, self.paid_leave - self.paid_leave_used)
    
    @property
    def sick_leave_remaining(self):
        return max(0, self.sick_leave - self.sick_leave_used)
    
    def deduct_leave(self, leave_type, days):
        """Deduct leave balance based on leave type"""
        if leave_type == 'PAID':
            self.paid_leave_used += days
        elif leave_type == 'SICK':
            self.sick_leave_used += days
        elif leave_type == 'UNPAID':
            self.unpaid_leave_used += days
        self.save()
    
    def restore_leave(self, leave_type, days):
        """Restore leave balance when leave is cancelled or rejected"""
        if leave_type == 'PAID':
            self.paid_leave_used = max(0, self.paid_leave_used - days)
        elif leave_type == 'SICK':
            self.sick_leave_used = max(0, self.sick_leave_used - days)
        elif leave_type == 'UNPAID':
            self.unpaid_leave_used = max(0, self.unpaid_leave_used - days)
        self.save()
