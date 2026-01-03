from django.db import models
from django.conf import settings
from decimal import Decimal


class Payroll(models.Model):
    """Payroll/Salary Model"""
    
    class PaymentFrequency(models.TextChoices):
        MONTHLY = 'MONTHLY', 'Monthly'
        BI_WEEKLY = 'BI_WEEKLY', 'Bi-Weekly'
        WEEKLY = 'WEEKLY', 'Weekly'
    
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='payroll'
    )
    
    # Salary Structure
    basic_salary = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal('0.00')
    )
    hra = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00'),
        verbose_name='House Rent Allowance'
    )
    transport_allowance = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00')
    )
    medical_allowance = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00')
    )
    other_allowances = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00')
    )
    
    # Deductions
    tax_deduction = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00')
    )
    provident_fund = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00')
    )
    other_deductions = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal('0.00')
    )
    
    payment_frequency = models.CharField(
        max_length=15,
        choices=PaymentFrequency.choices,
        default=PaymentFrequency.MONTHLY
    )
    bank_account = models.CharField(max_length=50, blank=True)
    bank_name = models.CharField(max_length=100, blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Payroll'
        verbose_name_plural = 'Payrolls'
    
    def __str__(self):
        return f"{self.user.employee_id} - Payroll"
    
    @property
    def total_allowances(self):
        return (
            self.hra +
            self.transport_allowance +
            self.medical_allowance +
            self.other_allowances
        )
    
    @property
    def total_deductions(self):
        return (
            self.tax_deduction +
            self.provident_fund +
            self.other_deductions
        )
    
    def calculate_leave_deduction(self, month, year):
        """Calculate salary deduction for unpaid leaves in a given month"""
        from apps.leave.models import LeaveRequest, LeaveBalance
        from datetime import date
        from decimal import Decimal
        
        # Get unpaid leaves for the month
        start_date = date(year, month, 1)
        if month == 12:
            end_date = date(year + 1, 1, 1)
        else:
            end_date = date(year, month + 1, 1)
        
        unpaid_leaves = LeaveRequest.objects.filter(
            user=self.user,
            leave_type='UNPAID',
            status='APPROVED',
            start_date__lt=end_date,
            end_date__gte=start_date
        )
        
        total_unpaid_days = sum(leave.days_count for leave in unpaid_leaves)
        
        if total_unpaid_days == 0:
            return Decimal('0.00')
        
        # Calculate deduction based on working days in month (assume 22 working days)
        working_days_per_month = Decimal('22.0')
        daily_salary = self.basic_salary / working_days_per_month
        leave_deduction = daily_salary * Decimal(str(total_unpaid_days))
        
        return leave_deduction
    
    @property
    def gross_salary(self):
        return self.basic_salary + self.total_allowances
    
    @property
    def net_salary(self):
        return self.gross_salary - self.total_deductions


class PaymentHistory(models.Model):
    """Payment History Model"""
    
    class Status(models.TextChoices):
        PENDING = 'PENDING', 'Pending'
        PROCESSING = 'PROCESSING', 'Processing'
        PAID = 'PAID', 'Paid'
        FAILED = 'FAILED', 'Failed'
    
    payroll = models.ForeignKey(
        Payroll,
        on_delete=models.CASCADE,
        related_name='payment_history'
    )
    month = models.PositiveIntegerField()
    year = models.PositiveIntegerField()
    
    basic_salary = models.DecimalField(max_digits=12, decimal_places=2)
    total_allowances = models.DecimalField(max_digits=12, decimal_places=2)
    total_deductions = models.DecimalField(max_digits=12, decimal_places=2)
    leave_deduction = models.DecimalField(
        max_digits=10, 
        decimal_places=2, 
        default=Decimal('0.00'),
        help_text='Deduction for unpaid leaves'
    )
    gross_salary = models.DecimalField(max_digits=12, decimal_places=2)
    net_salary = models.DecimalField(max_digits=12, decimal_places=2)
    
    status = models.CharField(
        max_length=15,
        choices=Status.choices,
        default=Status.PENDING
    )
    paid_date = models.DateField(null=True, blank=True)
    remarks = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Payment History'
        verbose_name_plural = 'Payment Histories'
        unique_together = ['payroll', 'month', 'year']
        ordering = ['-year', '-month']
    
    def __str__(self):
        return f"{self.payroll.user.employee_id} - {self.month}/{self.year}"
