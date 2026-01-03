from django.contrib import admin
from .models import LeaveRequest, LeaveBalance, LeavePolicy


@admin.register(LeaveRequest)
class LeaveRequestAdmin(admin.ModelAdmin):
    list_display = ('user', 'leave_type', 'start_date', 'end_date', 'status', 'created_at')
    list_filter = ('status', 'leave_type')
    search_fields = ('user__email', 'user__employee_id')
    date_hierarchy = 'created_at'
    ordering = ('-created_at',)


@admin.register(LeaveBalance)
class LeaveBalanceAdmin(admin.ModelAdmin):
    list_display = ('user', 'year', 'paid_leave', 'paid_leave_used', 'sick_leave', 'sick_leave_used', 'unpaid_leave_used')
    list_filter = ('year',)
    search_fields = ('user__email', 'user__employee_id')


@admin.register(LeavePolicy)
class LeavePolicyAdmin(admin.ModelAdmin):
    list_display = ('company', 'year', 'paid_leave_days', 'sick_leave_days')
    list_filter = ('year', 'company')
    search_fields = ('company__name',)
