from rest_framework import serializers
from django.utils import timezone
from .models import LeaveRequest, LeaveBalance, LeavePolicy


class LeaveRequestSerializer(serializers.ModelSerializer):
    """Serializer for Leave Requests"""
    employee_id = serializers.CharField(source='user.employee_id', read_only=True)
    employee_name = serializers.SerializerMethodField()
    days_count = serializers.IntegerField(read_only=True)
    approved_by_name = serializers.SerializerMethodField()
    
    class Meta:
        model = LeaveRequest
        fields = (
            'id', 'employee_id', 'employee_name', 'leave_type',
            'start_date', 'end_date', 'days_count', 'reason',
            'certificate', 'status', 'approved_by_name', 'admin_remarks',
            'approved_at', 'created_at', 'updated_at'
        )
        read_only_fields = (
            'id', 'status', 'approved_by_name', 'admin_remarks',
            'approved_at', 'created_at', 'updated_at'
        )
    
    def get_employee_name(self, obj):
        if hasattr(obj.user, 'profile'):
            return obj.user.profile.full_name
        return obj.user.employee_id
    
    def get_approved_by_name(self, obj):
        if obj.approved_by and hasattr(obj.approved_by, 'profile'):
            return obj.approved_by.profile.full_name
        return None
    
    def validate(self, attrs):
        start_date = attrs.get('start_date')
        end_date = attrs.get('end_date')
        leave_type = attrs.get('leave_type')
        certificate = attrs.get('certificate')
        
        # Validate certificate for sick leave
        if leave_type == 'SICK' and not certificate and not self.instance:
            raise serializers.ValidationError({
                'certificate': 'Certificate is required for Sick Leave'
            })
        
        if start_date and end_date:
            if end_date < start_date:
                raise serializers.ValidationError({
                    'end_date': 'End date must be after start date'
                })
            
            if start_date < timezone.now().date():
                raise serializers.ValidationError({
                    'start_date': 'Cannot apply for leave in the past'
                })
        
        return attrs


class LeaveRequestCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating Leave Requests"""
    
    class Meta:
        model = LeaveRequest
        fields = ('leave_type', 'start_date', 'end_date', 'reason', 'certificate')
    
    def validate(self, attrs):
        start_date = attrs.get('start_date')
        end_date = attrs.get('end_date')
        leave_type = attrs.get('leave_type')
        certificate = attrs.get('certificate')
        
        # Validate certificate for sick leave
        if leave_type == 'SICK' and not certificate:
            raise serializers.ValidationError({
                'certificate': 'Certificate is required for Sick Leave'
            })
        
        if end_date < start_date:
            raise serializers.ValidationError({
                'end_date': 'End date must be after start date'
            })
        
        return attrs
    
    def create(self, validated_data):
        validated_data['user'] = self.context['request'].user
        return super().create(validated_data)


class LeaveApprovalSerializer(serializers.Serializer):
    """Serializer for leave approval/rejection"""
    admin_remarks = serializers.CharField(required=False, allow_blank=True)


class LeaveBalanceSerializer(serializers.ModelSerializer):
    """Serializer for Leave Balance"""
    paid_leave_remaining = serializers.IntegerField(read_only=True)
    sick_leave_remaining = serializers.IntegerField(read_only=True)
    casual_leave_remaining = serializers.IntegerField(read_only=True)
    
    class Meta:
        model = LeaveBalance
        fields = (
            'id', 'year',
            'paid_leave', 'paid_leave_used', 'paid_leave_remaining',
            'sick_leave', 'sick_leave_used', 'sick_leave_remaining',
            'casual_leave', 'casual_leave_used', 'casual_leave_remaining',
        )
        read_only_fields = ('id', 'year')


class LeavePolicySerializer(serializers.ModelSerializer):
    """Serializer for Company Leave Policy"""
    class Meta:
        model = LeavePolicy
        fields = ('id', 'year', 'paid_leave_days', 'sick_leave_days', 'casual_leave_days')
        read_only_fields = ('id', 'year')
