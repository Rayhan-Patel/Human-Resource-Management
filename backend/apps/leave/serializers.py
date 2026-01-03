from rest_framework import serializers
from django.utils import timezone
from django.db.models import Q
from .models import LeaveRequest, LeaveBalance, LeavePolicy


class LeaveRequestSerializer(serializers.ModelSerializer):
    """Serializer for Leave Requests"""
    employee_id = serializers.CharField(source='user.employee_id', read_only=True)
    employee_name = serializers.SerializerMethodField()
    days_count = serializers.IntegerField(read_only=True)
    approved_by_name = serializers.SerializerMethodField()
    certificate_url = serializers.SerializerMethodField()
    
    class Meta:
        model = LeaveRequest
        fields = (
            'id', 'employee_id', 'employee_name', 'leave_type',
            'start_date', 'end_date', 'days_count', 'reason',
            'certificate', 'certificate_url', 'status', 'approved_by_name', 'admin_remarks',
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
    
    def get_certificate_url(self, obj):
        """Return the full certificate URL for admin/HR to view"""
        if obj.certificate:
            request = self.context.get('request')
            if request:
                return request.build_absolute_uri(obj.certificate.url)
            return obj.certificate.url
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
            
            # Only check past dates for non-sick leave
            if leave_type != 'SICK' and start_date < timezone.now().date():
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
        user = self.context['request'].user
        
        # Validate certificate for sick leave
        if leave_type == 'SICK' and not certificate:
            raise serializers.ValidationError({
                'certificate': 'Certificate is required for Sick Leave'
            })
        
        if end_date < start_date:
            raise serializers.ValidationError({
                'end_date': 'End date must be after start date'
            })
        
        # Only check past dates for non-sick leave
        if leave_type != 'SICK' and start_date < timezone.now().date():
            raise serializers.ValidationError({
                'start_date': 'Cannot apply for leave in the past (except sick leave)'
            })
        
        # Check if any date in the range falls on a weekend (Saturday or Sunday)
        from datetime import timedelta
        
        current_date = start_date
        weekend_dates = []
        
        while current_date <= end_date:
            # weekday() returns 5 for Saturday, 6 for Sunday
            if current_date.weekday() in [5, 6]:
                day_name = current_date.strftime('%A')
                weekend_dates.append(f"{day_name} ({current_date.strftime('%B %d, %Y')})")
            
            current_date += timedelta(days=1)
        
        if weekend_dates:
            raise serializers.ValidationError({
                'start_date': f"Cannot apply for leave on weekends: {', '.join(weekend_dates)}"
            })
        
        # Check if any date in the range falls on a company holiday
        from apps.companies.models import Holiday
        
        company = user.company
        current_date = start_date
        holiday_dates = []
        
        while current_date <= end_date:
            holiday = Holiday.objects.filter(
                company=company,
                date=current_date,
                is_optional=False
            ).first()
            
            if holiday:
                holiday_dates.append(f"{holiday.name} ({current_date.strftime('%B %d, %Y')})")
            
            current_date += timedelta(days=1)
        
        if holiday_dates:
            raise serializers.ValidationError({
                'start_date': f"Cannot apply for leave on company holidays: {', '.join(holiday_dates)}"
            })
        
        # Check for overlapping leave requests (not cancelled or rejected)
        overlapping_leaves = LeaveRequest.objects.filter(
            user=user,
            status__in=[LeaveRequest.Status.PENDING, LeaveRequest.Status.APPROVED]
        ).filter(
            Q(start_date__lte=end_date, end_date__gte=start_date)
        )
        
        if overlapping_leaves.exists():
            existing = overlapping_leaves.first()
            raise serializers.ValidationError({
                'start_date': f'You already have a leave request ({existing.leave_type}) from {existing.start_date} to {existing.end_date} that overlaps with these dates.'
            })
        
        # Check leave balance for paid and sick leaves (unpaid is unlimited)
        if leave_type in ['PAID', 'SICK']:
            days_requested = (end_date - start_date).days + 1
            year = start_date.year
            
            try:
                balance = LeaveBalance.objects.get(user=user, year=year)
                if leave_type == 'PAID' and balance.paid_leave_remaining < days_requested:
                    raise serializers.ValidationError({
                        'leave_type': f'Insufficient paid leave balance. You have {balance.paid_leave_remaining} days remaining but requested {days_requested} days.'
                    })
                elif leave_type == 'SICK' and balance.sick_leave_remaining < days_requested:
                    raise serializers.ValidationError({
                        'leave_type': f'Insufficient sick leave balance. You have {balance.sick_leave_remaining} days remaining but requested {days_requested} days.'
                    })
            except LeaveBalance.DoesNotExist:
                pass  # Will be created in the view
        
        return attrs
    
    def create(self, validated_data):
        user = self.context['request'].user
        validated_data['user'] = user
        
        # Create the leave request
        leave_request = super().create(validated_data)
        
        # Deduct leave balance immediately when applying
        year = leave_request.start_date.year
        days = leave_request.days_count
        
        try:
            balance = LeaveBalance.objects.get(user=user, year=year)
            balance.deduct_leave(leave_request.leave_type, days)
        except LeaveBalance.DoesNotExist:
            # Create balance if doesn't exist
            from .signals import calculate_prorated_leave
            balance = calculate_prorated_leave(user, year)
            if balance:
                balance.deduct_leave(leave_request.leave_type, days)
        
        return leave_request


class LeaveApprovalSerializer(serializers.Serializer):
    """Serializer for leave approval/rejection"""
    admin_remarks = serializers.CharField(required=False, allow_blank=True)


class LeaveBalanceSerializer(serializers.ModelSerializer):
    """Serializer for Leave Balance"""
    paid_leave_remaining = serializers.IntegerField(read_only=True)
    sick_leave_remaining = serializers.IntegerField(read_only=True)
    
    class Meta:
        model = LeaveBalance
        fields = (
            'id', 'year',
            'paid_leave', 'paid_leave_used', 'paid_leave_remaining',
            'sick_leave', 'sick_leave_used', 'sick_leave_remaining',
            'unpaid_leave_used',
        )
        read_only_fields = ('id', 'year')


class LeavePolicySerializer(serializers.ModelSerializer):
    """Serializer for Company Leave Policy"""
    class Meta:
        model = LeavePolicy
        fields = ('id', 'year', 'paid_leave_days', 'sick_leave_days')
        read_only_fields = ('id', 'year')
