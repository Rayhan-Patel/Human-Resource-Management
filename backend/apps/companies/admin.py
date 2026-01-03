from django.contrib import admin
from .models import Company, Holiday


@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ('name', 'email', 'ceo_name', 'working_hours', 'is_active', 'created_at')
    list_filter = ('is_active', 'created_at')
    search_fields = ('name', 'email', 'ceo_name')
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Holiday)
class HolidayAdmin(admin.ModelAdmin):
    list_display = ('name', 'company', 'date', 'is_optional', 'created_at')
    list_filter = ('company', 'is_optional', 'date')
    search_fields = ('name', 'description')
    date_hierarchy = 'date'
