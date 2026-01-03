from django.db import models
from django.conf import settings
from django.utils import timezone
from decimal import Decimal


class Attendance(models.Model):
    """Attendance Record Model"""
    
    class Status(models.TextChoices):
        PRESENT = 'PRESENT', 'Present'
        ABSENT = 'ABSENT', 'Absent'
        HALF_DAY = 'HALF_DAY', 'Half Day'
        LEAVE = 'LEAVE', 'On Leave'
        HOLIDAY = 'HOLIDAY', 'Holiday'
    
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='attendances'
    )
    date = models.DateField(default=timezone.now)
    check_in = models.TimeField(null=True, blank=True)
    check_out = models.TimeField(null=True, blank=True)
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        default=Status.PRESENT
    )
    hours_worked = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        default=Decimal('0.00')
    )
    remarks = models.TextField(blank=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Attendance Record'
        verbose_name_plural = 'Attendance Records'
        ordering = ['-date', '-check_in']
        unique_together = ['user', 'date']
    
    def __str__(self):
        return f"{self.user.employee_id} - {self.date} - {self.status}"
    
    def calculate_hours(self):
        """Calculate hours worked from check-in and check-out times"""
        if self.check_in and self.check_out:
            from datetime import datetime, timedelta
            
            check_in_dt = datetime.combine(self.date, self.check_in)
            check_out_dt = datetime.combine(self.date, self.check_out)
            
            # Handle overnight shifts
            if check_out_dt < check_in_dt:
                check_out_dt += timedelta(days=1)
            
            diff = check_out_dt - check_in_dt
            hours = Decimal(str(diff.total_seconds() / 3600))
            self.hours_worked = round(hours, 2)
        return self.hours_worked
    
    def save(self, *args, **kwargs):
        self.calculate_hours()
        
        # Don't auto-update status if it's LEAVE or HOLIDAY (set by HR)
        if self.status not in [self.Status.LEAVE, self.Status.HOLIDAY]:
            if self.check_in and self.check_out:
                # Completed day - determine by hours worked
                if self.hours_worked >= Decimal('8.0'):
                    self.status = self.Status.PRESENT
                elif self.hours_worked >= Decimal('4.0'):
                    self.status = self.Status.HALF_DAY
                else:
                    self.status = self.Status.ABSENT
            elif self.check_in:
                # Checked in but not out yet - mark as PRESENT
                self.status = self.Status.PRESENT
            else:
                # No check-in at all
                self.status = self.Status.ABSENT
        
        super().save(*args, **kwargs)
