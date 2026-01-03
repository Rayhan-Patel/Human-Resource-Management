from django.contrib import admin
from .models import Attendance


@admin.register(Attendance)
class AttendanceAdmin(admin.ModelAdmin):
    list_display = ('user', 'date', 'check_in', 'check_out', 'status', 'hours_worked')
    list_filter = ('status', 'date')
    search_fields = ('user__email', 'user__employee_id')
    date_hierarchy = 'date'
    ordering = ('-date', '-check_in')
