from rest_framework import serializers
from .models import Payroll, PaymentHistory


class PayrollSerializer(serializers.ModelSerializer):
    """Serializer for Payroll (read-only for employees)"""
    employee_id = serializers.CharField(source='user.employee_id', read_only=True)
    employee_name = serializers.SerializerMethodField()
    total_allowances = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    total_deductions = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    gross_salary = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    net_salary = serializers.DecimalField(max_digits=12, decimal_places=2, read_only=True)
    
    class Meta:
        model = Payroll
        fields = (
            'id', 'employee_id', 'employee_name',
            'basic_salary', 'hra', 'transport_allowance',
            'medical_allowance', 'other_allowances',
            'total_allowances',
            'tax_deduction', 'provident_fund', 'other_deductions',
            'total_deductions',
            'gross_salary', 'net_salary',
            'payment_frequency', 'bank_account', 'bank_name',
            'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'created_at', 'updated_at')
    
    def get_employee_name(self, obj):
        if hasattr(obj.user, 'profile'):
            return obj.user.profile.full_name
        return obj.user.employee_id


class PayrollUpdateSerializer(serializers.ModelSerializer):
    """Serializer for HR to update payroll"""
    
    class Meta:
        model = Payroll
        fields = (
            'basic_salary', 'hra', 'transport_allowance',
            'medical_allowance', 'other_allowances',
            'tax_deduction', 'provident_fund', 'other_deductions',
            'payment_frequency', 'bank_account', 'bank_name',
        )


class PaymentHistorySerializer(serializers.ModelSerializer):
    """Serializer for Payment History"""
    employee_id = serializers.CharField(source='payroll.user.employee_id', read_only=True)
    final_net_salary = serializers.SerializerMethodField()
    
    class Meta:
        model = PaymentHistory
        fields = (
            'id', 'employee_id', 'month', 'year',
            'basic_salary', 'total_allowances', 'total_deductions',
            'leave_deduction', 'gross_salary', 'net_salary', 'final_net_salary',
            'status', 'paid_date', 'remarks',
            'created_at'
        )
        read_only_fields = ('id', 'created_at')
    
    def get_final_net_salary(self, obj):
        """Calculate final salary after leave deduction"""
        return obj.net_salary


class PayrollSummarySerializer(serializers.Serializer):
    """Serializer for payroll summary"""
    employee_id = serializers.CharField()
    employee_name = serializers.CharField()
    department = serializers.CharField()
    net_salary = serializers.DecimalField(max_digits=12, decimal_places=2)
