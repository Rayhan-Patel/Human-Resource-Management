from django.db import models
from django.conf import settings
from django.utils import timezone


class Company(models.Model):
    """Company/Organization Model for multi-tenant support"""
    
    name = models.CharField(max_length=200, verbose_name='Company Name')
    slug = models.SlugField(max_length=100, unique=True, verbose_name='Company Slug')
    email = models.EmailField(verbose_name='Company Email')
    phone = models.CharField(max_length=20, blank=True)
    ceo_name = models.CharField(max_length=200, blank=True, verbose_name='CEO Name')
    address = models.TextField(blank=True)
    logo = models.ImageField(upload_to='company_logos/', null=True, blank=True)
    
    # Settings
    is_active = models.BooleanField(default=True)
    working_hours = models.DecimalField(
        max_digits=4,
        decimal_places=2,
        default=8.0,
        verbose_name='Standard Working Hours per Day',
        help_text='Standard number of working hours per day (e.g., 8.00)'
    )
    
    # Timestamps
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        verbose_name = 'Company'
        verbose_name_plural = 'Companies'
        ordering = ['name']
    
    def __str__(self):
        return self.name

