from django.contrib import admin
from .models import Payroll, PaymentHistory


@admin.register(Payroll)
class PayrollAdmin(admin.ModelAdmin):
    list_display = ('user', 'basic_salary', 'net_salary', 'payment_frequency')
    search_fields = ('user__email', 'user__employee_id')
    ordering = ('-created_at',)


@admin.register(PaymentHistory)
class PaymentHistoryAdmin(admin.ModelAdmin):
    list_display = ('payroll', 'month', 'year', 'net_salary', 'status', 'paid_date')
    list_filter = ('status', 'year', 'month')
    search_fields = ('payroll__user__email', 'payroll__user__employee_id')
    ordering = ('-year', '-month')
