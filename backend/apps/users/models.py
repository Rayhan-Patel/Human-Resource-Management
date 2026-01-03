from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.db import models
from django.utils import timezone


class UserManager(BaseUserManager):
    """Custom User Manager"""
    
    def create_user(self, email, employee_id, password=None, **extra_fields):
        if not email:
            raise ValueError('Users must have an email address')
        if not employee_id:
            raise ValueError('Users must have an employee ID')
        
        email = self.normalize_email(email)
        user = self.model(email=email, employee_id=employee_id, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user
    
    def create_superuser(self, email, employee_id, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('role', User.Role.ADMIN)
        
        if extra_fields.get('is_staff') is not True:
            raise ValueError('Superuser must have is_staff=True.')
        if extra_fields.get('is_superuser') is not True:
            raise ValueError('Superuser must have is_superuser=True.')
        
        return self.create_user(email, employee_id, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """Custom User Model with Employee ID and Role"""
    
    class Role(models.TextChoices):
        ADMIN = 'ADMIN', 'Company Admin'
        HR = 'HR', 'HR Officer'
        EMPLOYEE = 'EMPLOYEE', 'Employee'
    
    email = models.EmailField(unique=True, verbose_name='Email Address')
    employee_id = models.CharField(max_length=20, unique=True, verbose_name='Employee ID')
    role = models.CharField(max_length=10, choices=Role.choices, default=Role.EMPLOYEE)
    
    # Company relation (multi-tenant)
    company = models.ForeignKey(
        'companies.Company',
        on_delete=models.CASCADE,
        related_name='employees',
        null=True,
        blank=True
    )
    
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    is_email_verified = models.BooleanField(default=False)
    must_change_password = models.BooleanField(default=True)  # Force password change on first login
    
    date_joined = models.DateTimeField(default=timezone.now)
    
    objects = UserManager()
    
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['employee_id']
    
    class Meta:
        verbose_name = 'User'
        verbose_name_plural = 'Users'
        ordering = ['-date_joined']
    
    def __str__(self):
        return f"{self.employee_id} - {self.email}"
    
    @property
    def is_admin(self):
        return self.role == self.Role.ADMIN
    
    @property
    def is_hr(self):
        return self.role == self.Role.HR
    
    @property
    def is_employee(self):
        return self.role == self.Role.EMPLOYEE
    
    @property
    def can_approve_leaves(self):
        """Admin can approve HR leaves, HR can approve employee leaves"""
        return self.role in [self.Role.ADMIN, self.Role.HR]
    
    @property
    def can_edit_payroll(self):
        """Only Admin can edit payroll"""
        return self.role == self.Role.ADMIN

