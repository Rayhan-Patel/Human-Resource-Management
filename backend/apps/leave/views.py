from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone
from django.db import transaction

from .models import LeaveRequest, LeaveBalance
from .serializers import (
    LeaveRequestSerializer,
    LeaveRequestCreateSerializer,
    LeaveApprovalSerializer,
    LeaveBalanceSerializer,
    LeavePolicySerializer,
)
from apps.users.permissions import IsHR, IsOwnerOrHR, IsAdminOrHR, CanApproveLeaves, IsAdmin
from apps.attendance.models import Attendance
from .models import LeaveRequest, LeaveBalance, LeavePolicy


class LeaveRequestCreateView(generics.CreateAPIView):
    """Create a new leave request"""
    serializer_class = LeaveRequestCreateSerializer
    permission_classes = (permissions.IsAuthenticated,)


class MyLeaveRequestsView(generics.ListAPIView):
    """List leave requests for current user"""
    serializer_class = LeaveRequestSerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_serializer_context(self):
        """Add request to serializer context for certificate URL generation"""
        context = super().get_serializer_context()
        context['request'] = self.request
        return context
    
    def get_queryset(self):
        queryset = LeaveRequest.objects.filter(user=self.request.user)
        
        # Filter by status
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # Filter by year
        year = self.request.query_params.get('year')
        if year:
            queryset = queryset.filter(start_date__year=year)
        
        return queryset


class LeaveRequestDetailView(generics.RetrieveAPIView):
    """Get leave request details"""
    serializer_class = LeaveRequestSerializer
    permission_classes = (permissions.IsAuthenticated, IsOwnerOrHR)
    def get_queryset(self):
        # Filter by company to ensure multi-tenancy
        return LeaveRequest.objects.filter(user__company=self.request.user.company)


class CancelLeaveView(APIView):
    """Cancel a pending leave request"""
    permission_classes = (permissions.IsAuthenticated,)
    
    def post(self, request, pk):
        try:
            leave_request = LeaveRequest.objects.get(pk=pk, user=request.user)
        except LeaveRequest.DoesNotExist:
            return Response(
                {'error': 'Leave request not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        if leave_request.status != LeaveRequest.Status.PENDING:
            return Response(
                {'error': 'Only pending requests can be cancelled'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Restore leave balance before cancelling
        year = leave_request.start_date.year
        days = leave_request.days_count
        try:
            balance = LeaveBalance.objects.get(user=request.user, year=year)
            balance.restore_leave(leave_request.leave_type, days)
        except LeaveBalance.DoesNotExist:
            pass
        
        leave_request.status = LeaveRequest.Status.CANCELLED
        leave_request.save()
        
        return Response({
            'message': 'Leave request cancelled',
            'leave_request': LeaveRequestSerializer(leave_request, context={'request': request}).data
        })


class AllLeaveRequestsView(generics.ListAPIView):
    """
    Role-based leave request viewing:
    - Admin: Can see only HR's leave requests
    - HR: Can see only Employee's leave requests
    """
    serializer_class = LeaveRequestSerializer
    permission_classes = (permissions.IsAuthenticated, IsAdminOrHR)
    
    def get_serializer_context(self):
        """Add request to serializer context for certificate URL generation"""
        context = super().get_serializer_context()
        context['request'] = self.request
        return context
    
    def get_queryset(self):
        user = self.request.user
        queryset = LeaveRequest.objects.select_related('user', 'user__profile').filter(
            user__company=user.company
        )
        
        # Role-based filtering
        if user.is_admin:
            # Admin sees only HR's leave requests
            queryset = queryset.filter(user__role='HR')
        elif user.is_hr:
            # HR sees only Employee's leave requests
            queryset = queryset.filter(user__role='EMPLOYEE')
        else:
            # Employees shouldn't access this view (handled by permissions)
            return LeaveRequest.objects.none()
        
        # Filter by status
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        # Filter by department
        department = self.request.query_params.get('department')
        if department:
            queryset = queryset.filter(user__profile__department=department)
        
        return queryset


class ApproveLeaveView(APIView):
    """
    Role-based leave approval:
    - Admin can approve HR's leave requests
    - HR can approve Employee's leave requests
    """
    permission_classes = (permissions.IsAuthenticated, CanApproveLeaves)
    
    @transaction.atomic
    def post(self, request, pk):
        try:
            leave_request = LeaveRequest.objects.get(pk=pk)
        except LeaveRequest.DoesNotExist:
            return Response(
                {'error': 'Leave request not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Role-based approval validation
        requester = leave_request.user
        approver = request.user
        
        if approver.is_admin:
            # Admin can only approve HR's leave requests
            if not requester.is_hr:
                return Response(
                    {'error': 'Admin can only approve HR leave requests'},
                    status=status.HTTP_403_FORBIDDEN
                )
        elif approver.is_hr:
            # HR can only approve Employee's leave requests
            if not requester.is_employee:
                return Response(
                    {'error': 'HR can only approve employee leave requests'},
                    status=status.HTTP_403_FORBIDDEN
                )
        else:
            return Response(
                {'error': 'You do not have permission to approve leaves'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if leave_request.status != LeaveRequest.Status.PENDING:
            return Response(
                {'error': 'Only pending requests can be approved'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = LeaveApprovalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        leave_request.status = LeaveRequest.Status.APPROVED
        leave_request.approved_by = request.user
        leave_request.admin_remarks = serializer.validated_data.get('admin_remarks', '')
        leave_request.approved_at = timezone.now()
        leave_request.save()
        
        # Note: Leave balance was already deducted when the request was created
        # No need to deduct again on approval
        
        # Update attendance records for the leave period
        from datetime import timedelta
        current_date = leave_request.start_date
        while current_date <= leave_request.end_date:
            Attendance.objects.update_or_create(
                user=leave_request.user,
                date=current_date,
                defaults={
                    'status': Attendance.Status.LEAVE,
                    'remarks': f'On {leave_request.leave_type} leave'
                }
            )
            current_date += timedelta(days=1)
        
        return Response({
            'message': 'Leave request approved',
            'leave_request': LeaveRequestSerializer(leave_request, context={'request': request}).data
        })


class RejectLeaveView(APIView):
    """
    Role-based leave rejection:
    - Admin can reject HR's leave requests
    - HR can reject Employee's leave requests
    """
    permission_classes = (permissions.IsAuthenticated, CanApproveLeaves)
    
    def post(self, request, pk):
        try:
            leave_request = LeaveRequest.objects.get(pk=pk)
        except LeaveRequest.DoesNotExist:
            return Response(
                {'error': 'Leave request not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Role-based rejection validation
        requester = leave_request.user
        approver = request.user
        
        if approver.is_admin:
            if not requester.is_hr:
                return Response(
                    {'error': 'Admin can only reject HR leave requests'},
                    status=status.HTTP_403_FORBIDDEN
                )
        elif approver.is_hr:
            if not requester.is_employee:
                return Response(
                    {'error': 'HR can only reject employee leave requests'},
                    status=status.HTTP_403_FORBIDDEN
                )
        else:
            return Response(
                {'error': 'You do not have permission to reject leaves'},
                status=status.HTTP_403_FORBIDDEN
            )
        
        if leave_request.status != LeaveRequest.Status.PENDING:
            return Response(
                {'error': 'Only pending requests can be rejected'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        serializer = LeaveApprovalSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        # Restore leave balance before rejecting (since it was deducted when created)
        year = leave_request.start_date.year
        days = leave_request.days_count
        try:
            balance = LeaveBalance.objects.get(user=leave_request.user, year=year)
            balance.restore_leave(leave_request.leave_type, days)
        except LeaveBalance.DoesNotExist:
            pass
        
        leave_request.status = LeaveRequest.Status.REJECTED
        leave_request.approved_by = request.user
        leave_request.admin_remarks = serializer.validated_data.get('admin_remarks', '')
        leave_request.approved_at = timezone.now()
        leave_request.save()
        
        return Response({
            'message': 'Leave request rejected',
            'leave_request': LeaveRequestSerializer(leave_request, context={'request': request}).data
        })


class LeavePolicyView(APIView):
    """
    Admin: Manage Leave Policies
    - GET: List policies for current and next year
    - POST: Create/Update policy for next year
    """
    permission_classes = (permissions.IsAuthenticated, IsAdmin)
    
    def get(self, request):
        company = request.user.company
        current_year = timezone.now().year
        
        # Get policies for current and next year
        policies = LeavePolicy.objects.filter(
            company=company,
            year__in=[current_year, current_year + 1]
        )
        serializer = LeavePolicySerializer(policies, many=True)
        return Response(serializer.data)
    
    def post(self, request):
        company = request.user.company
        current_year = timezone.now().year
        target_year = current_year + 1
        
        # Validate data
        data = request.data.copy()
        
        # Ensure we are updating/creating for next year
        policy, created = LeavePolicy.objects.update_or_create(
            company=company,
            year=target_year,
            defaults={
                'paid_leave_days': data.get('paid_leave_days', 12),
                'sick_leave_days': data.get('sick_leave_days', 6),
            }
        )
        
        return Response({
            'message': f'Leave policy updated for year {target_year}',
            'policy': LeavePolicySerializer(policy).data
        })


class MyLeaveBalanceView(generics.RetrieveAPIView):
    """Get current user's leave balance"""
    serializer_class = LeaveBalanceSerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_object(self):
        year = timezone.now().year
        user = self.request.user
        
        # Check if balance exists
        try:
            return LeaveBalance.objects.get(user=user, year=year)
        except LeaveBalance.DoesNotExist:
            # Create new balance based on company policy with pro-rating
            from .signals import calculate_prorated_leave
            return calculate_prorated_leave(user, year)


class LeaveTypesView(APIView):
    """List all leave types"""
    permission_classes = (permissions.IsAuthenticated,)
    
    def get(self, request):
        leave_types = [
            {'value': choice[0], 'label': choice[1]}
            for choice in LeaveRequest.LeaveType.choices
        ]
        return Response(leave_types)


class LeaveCalendarView(APIView):
    """
    Get leave calendar data for a specific month.
    Returns who is on leave for each day of the month.
    """
    permission_classes = (permissions.IsAuthenticated, IsAdminOrHR)
    
    def get(self, request):
        from datetime import datetime, timedelta
        from calendar import monthrange
        from apps.employees.models import Profile
        
        # Get month and year from query params (default to current month)
        year = int(request.query_params.get('year', timezone.now().year))
        month = int(request.query_params.get('month', timezone.now().month))
        
        # Get first and last day of month
        first_day = datetime(year, month, 1).date()
        last_day_num = monthrange(year, month)[1]
        last_day = datetime(year, month, last_day_num).date()
        
        # Get all approved leaves in this month for the company
        company = request.user.company
        leaves = LeaveRequest.objects.filter(
            user__company=company,
            status=LeaveRequest.Status.APPROVED,
            start_date__lte=last_day,
            end_date__gte=first_day
        ).select_related('user', 'user__profile')
        
        # Build calendar data
        calendar_data = {}
        current_date = first_day
        while current_date <= last_day:
            date_str = current_date.strftime('%Y-%m-%d')
            calendar_data[date_str] = []
            
            for leave in leaves:
                if leave.start_date <= current_date <= leave.end_date:
                    employee_name = leave.user.employee_id
                    if hasattr(leave.user, 'profile'):
                        employee_name = leave.user.profile.full_name
                    
                    calendar_data[date_str].append({
                        'employee_id': leave.user.employee_id,
                        'employee_name': employee_name,
                        'leave_type': leave.leave_type,
                        'leave_id': leave.id,
                    })
            
            current_date += timedelta(days=1)
        
        # Also get today's leaves and upcoming leaves summary
        today = timezone.now().date()
        today_str = today.strftime('%Y-%m-%d')
        on_leave_today = calendar_data.get(today_str, [])
        
        # Upcoming leaves (next 7 days)
        upcoming = []
        for i in range(1, 8):
            future_date = today + timedelta(days=i)
            future_str = future_date.strftime('%Y-%m-%d')
            if future_str in calendar_data and calendar_data[future_str]:
                upcoming.append({
                    'date': future_str,
                    'employees': calendar_data[future_str]
                })
        
        return Response({
            'year': year,
            'month': month,
            'calendar': calendar_data,
            'on_leave_today': on_leave_today,
            'upcoming': upcoming,
        })
