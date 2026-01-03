from django.contrib import admin
from .models import Profile


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'first_name', 'last_name', 'department', 'designation')
    list_filter = ('department',)
    search_fields = ('first_name', 'last_name', 'user__email', 'user__employee_id')
    ordering = ('first_name', 'last_name')
