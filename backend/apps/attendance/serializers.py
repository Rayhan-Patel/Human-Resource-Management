from rest_framework import serializers
from django.utils import timezone
from .models import Attendance


class AttendanceSerializer(serializers.ModelSerializer):
    """Serializer for Attendance records"""
    employee_id = serializers.CharField(source='user.employee_id', read_only=True)
    employee_name = serializers.SerializerMethodField()
    
    class Meta:
        model = Attendance
        fields = (
            'id', 'employee_id', 'employee_name', 'date',
            'check_in', 'check_out', 'status', 'hours_worked',
            'remarks', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'hours_worked', 'created_at', 'updated_at')
    
    def get_employee_name(self, obj):
        if hasattr(obj.user, 'profile'):
            return obj.user.profile.full_name
        return obj.user.employee_id


class CheckInSerializer(serializers.Serializer):
    """Serializer for check-in"""
    remarks = serializers.CharField(required=False, allow_blank=True)


class CheckOutSerializer(serializers.Serializer):
    """Serializer for check-out"""
    remarks = serializers.CharField(required=False, allow_blank=True)
    force_checkout = serializers.BooleanField(required=False, default=False)


class AttendanceOverviewSerializer(serializers.ModelSerializer):
    """Serializer for HR attendance overview"""
    employee_id = serializers.CharField(source='user.employee_id', read_only=True)
    employee_name = serializers.SerializerMethodField()
    department = serializers.SerializerMethodField()
    
    class Meta:
        model = Attendance
        fields = (
            'id', 'employee_id', 'employee_name', 'department',
            'date', 'check_in', 'check_out', 'status', 'hours_worked'
        )
    
    def get_employee_name(self, obj):
        if hasattr(obj.user, 'profile'):
            return obj.user.profile.full_name
        return obj.user.employee_id
    
    def get_department(self, obj):
        if hasattr(obj.user, 'profile'):
            return obj.user.profile.department
        return None


class AttendanceSummarySerializer(serializers.Serializer):
    """Serializer for attendance summary stats"""
    total_days = serializers.IntegerField()
    present_days = serializers.IntegerField()
    absent_days = serializers.IntegerField()
    half_days = serializers.IntegerField()
    leave_days = serializers.IntegerField()
    total_hours = serializers.DecimalField(max_digits=10, decimal_places=2)
