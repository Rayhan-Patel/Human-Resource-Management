from django.db import models
from django.conf import settings


class Profile(models.Model):
    """Employee Profile Model"""
    
    class Department(models.TextChoices):
        ENGINEERING = 'ENGINEERING', 'Engineering'
        MARKETING = 'MARKETING', 'Marketing'
        SALES = 'SALES', 'Sales'
        HR = 'HR', 'Human Resources'
        FINANCE = 'FINANCE', 'Finance'
        OPERATIONS = 'OPERATIONS', 'Operations'
        IT = 'IT', 'Information Technology'
        ADMIN = 'ADMIN', 'Administration'
        OTHER = 'OTHER', 'Other'
    
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='profile'
    )
    
    # Personal Details
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    phone = models.CharField(max_length=20, blank=True)
    address = models.TextField(blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    profile_picture = models.ImageField(upload_to='profile_pics/', null=True, blank=True)
    
    # Job Details
    department = models.CharField(
        max_length=20,
        choices=Department.choices,
        default=Department.OTHER
    )
    designation = models.CharField(max_length=100, blank=True)
    joining_date = models.DateField(null=True, blank=True)
    
    # Documents (stored as JSON)
    documents = models.JSONField(default=dict, blank=True)
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Employee Profile'
        verbose_name_plural = 'Employee Profiles'
        ordering = ['first_name', 'last_name']
    
    def __str__(self):
        return f"{self.first_name} {self.last_name} ({self.user.employee_id})"
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}"
