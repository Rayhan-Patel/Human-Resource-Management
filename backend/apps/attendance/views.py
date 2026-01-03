from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone
from django.db.models import Sum, Count, Q
from datetime import datetime, timedelta
import pytz

from .models import Attendance
from .serializers import (
    AttendanceSerializer,
    CheckInSerializer,
    CheckOutSerializer,
    AttendanceOverviewSerializer,
    AttendanceSummarySerializer,
)
from apps.users.permissions import IsHR, IsAdminOrHR


def get_ist_time():
    """Get current time in IST timezone"""
    ist = pytz.timezone('Asia/Kolkata')
    return timezone.now().astimezone(ist).time()


def get_ist_date():
    """Get current date in IST timezone"""
    ist = pytz.timezone('Asia/Kolkata')
    return timezone.now().astimezone(ist).date()


class CheckInView(APIView):
    """Employee Check-in"""
    permission_classes = (permissions.IsAuthenticated,)
    
    def post(self, request):
        serializer = CheckInSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        today = get_ist_date()
        
        # Check if already checked in today
        attendance, created = Attendance.objects.get_or_create(
            user=request.user,
            date=today,
            defaults={
                'check_in': get_ist_time(),
                'remarks': serializer.validated_data.get('remarks', '')
            }
        )
        
        if not created:
            if attendance.check_in:
                return Response(
                    {'error': 'You have already checked in today'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            attendance.check_in = get_ist_time()
            attendance.save()
        
        return Response({
            'message': 'Check-in successful',
            'attendance': AttendanceSerializer(attendance).data
        }, status=status.HTTP_200_OK)


class CheckOutView(APIView):
    """Employee Check-out"""
    permission_classes = (permissions.IsAuthenticated,)
    
    def post(self, request):
        from decimal import Decimal
        from datetime import datetime
        
        serializer = CheckOutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        
        today = get_ist_date()
        
        try:
            attendance = Attendance.objects.get(user=request.user, date=today)
        except Attendance.DoesNotExist:
            return Response(
                {'error': 'You need to check in first'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if not attendance.check_in:
            return Response(
                {'error': 'You need to check in first'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        if attendance.check_out:
            return Response(
                {'error': 'You have already checked out today'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Calculate potential hours worked
        current_time = get_ist_time()
        check_in_dt = datetime.combine(today, attendance.check_in)
        check_out_dt = datetime.combine(today, current_time)
        time_diff = check_out_dt - check_in_dt
        hours_worked = Decimal(str(time_diff.total_seconds() / 3600))
        
        # Get company working hours
        company_hours = Decimal('8.0')
        if request.user.company and hasattr(request.user.company, 'working_hours'):
            company_hours = request.user.company.working_hours
        
        # Check if checking out early
        force_checkout = serializer.validated_data.get('force_checkout', False)
        if hours_worked < company_hours and not force_checkout:
            return Response({
                'warning': True,
                'message': f'You are checking out early. You have worked {hours_worked:.2f} hours, but standard hours are {company_hours:.2f}.',
                'hours_worked': float(hours_worked),
                'required_hours': float(company_hours),
                'shortage': float(company_hours - hours_worked)
            }, status=status.HTTP_200_OK)
        
        attendance.check_out = current_time
        if serializer.validated_data.get('remarks'):
            attendance.remarks += f"\n{serializer.validated_data['remarks']}"
        attendance.save()
        
        return Response({
            'message': 'Check-out successful',
            'attendance': AttendanceSerializer(attendance).data
        }, status=status.HTTP_200_OK)


class TodayAttendanceView(generics.RetrieveAPIView):
    """Get today's attendance for current user"""
    serializer_class = AttendanceSerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_object(self):
        today = get_ist_date()
        attendance, _ = Attendance.objects.get_or_create(
            user=self.request.user,
            date=today,
            defaults={'status': Attendance.Status.ABSENT}
        )
        return attendance


class MyAttendanceListView(generics.ListAPIView):
    """List attendance records for current user"""
    serializer_class = AttendanceSerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_queryset(self):
        queryset = Attendance.objects.filter(user=self.request.user)
        
        # Filter by date range
        start_date = self.request.query_params.get('start_date')
        end_date = self.request.query_params.get('end_date')
        
        if start_date:
            queryset = queryset.filter(date__gte=start_date)
        if end_date:
            queryset = queryset.filter(date__lte=end_date)
        
        # Filter by month/year
        month = self.request.query_params.get('month')
        year = self.request.query_params.get('year')
        
        if month and year:
            queryset = queryset.filter(date__month=month, date__year=year)
        elif year:
            queryset = queryset.filter(date__year=year)
        
        return queryset.order_by('-date')


class AttendanceSummaryView(APIView):
    """Get attendance summary for current user"""
    permission_classes = (permissions.IsAuthenticated,)
    
    def get(self, request):
        # Default to current month
        today = timezone.now().date()
        month = int(request.query_params.get('month', today.month))
        year = int(request.query_params.get('year', today.year))
        
        attendances = Attendance.objects.filter(
            user=request.user,
            date__month=month,
            date__year=year
        )
        
        summary = {
            'total_days': attendances.count(),
            'present_days': attendances.filter(status=Attendance.Status.PRESENT).count(),
            'absent_days': attendances.filter(status=Attendance.Status.ABSENT).count(),
            'half_days': attendances.filter(status=Attendance.Status.HALF_DAY).count(),
            'leave_days': attendances.filter(status=Attendance.Status.LEAVE).count(),
            'total_hours': attendances.aggregate(total=Sum('hours_worked'))['total'] or 0,
        }
        
        return Response(AttendanceSummarySerializer(summary).data)


class AttendanceOverviewView(generics.ListAPIView):
    """HR view - All employees attendance"""
    serializer_class = AttendanceOverviewSerializer
    permission_classes = (permissions.IsAuthenticated, IsAdminOrHR)
    
    def get_queryset(self):
        # Filter by company for multi-tenancy
        queryset = Attendance.objects.select_related('user', 'user__profile').filter(
            user__company=self.request.user.company
        )
        
        # Filter by date
        date = self.request.query_params.get('date')
        if date:
            queryset = queryset.filter(date=date)
        else:
            queryset = queryset.filter(date=timezone.now().date())
        
        # Filter by department
        department = self.request.query_params.get('department')
        if department:
            queryset = queryset.filter(user__profile__department=department)
        
        # Filter by status
        status_filter = self.request.query_params.get('status')
        if status_filter:
            queryset = queryset.filter(status=status_filter)
        
        return queryset.order_by('-check_in')


class TeamAttendanceView(APIView):
    """Get today's attendance for team members (same department)"""
    permission_classes = (permissions.IsAuthenticated,)
    
    def get(self, request):
        today = timezone.now().date()
        
        # Get user's department
        try:
            user_dept = request.user.profile.department
        except:
            user_dept = None
        
        # Get all attendance for today, filtered by department if available
        if user_dept:
            attendances = Attendance.objects.filter(
                date=today,
                user__profile__department=user_dept
            ).select_related('user', 'user__profile')
        else:
            attendances = Attendance.objects.filter(
                date=today
            ).select_related('user', 'user__profile')
        
        result = []
        for att in attendances:
            result.append({
                'employee_id': att.user.employee_id,
                'status': att.status,
                'check_in': att.check_in,
                'check_out': att.check_out,
            })
        
        return Response(result)


class AttendanceUpdateView(generics.UpdateAPIView):
    """HR view - Update attendance record"""
    serializer_class = AttendanceSerializer
    permission_classes = (permissions.IsAuthenticated, IsAdminOrHR)
    
    def get_queryset(self):
        return Attendance.objects.filter(user__company=self.request.user.company)
