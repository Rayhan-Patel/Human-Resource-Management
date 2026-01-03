from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone
from django.db import transaction

from .models import Payroll, PaymentHistory
from .serializers import (
    PayrollSerializer,
    PayrollUpdateSerializer,
    PaymentHistorySerializer,
    PayrollSummarySerializer,
)
from apps.users.permissions import (
    IsHR, 
    IsOwnerOrHR, 
    IsAdminOrHR, 
    CanEditPayroll, 
    IsAdmin
)


class MyPayrollView(generics.RetrieveAPIView):
    """Get current user's payroll details (read-only for employees)"""
    serializer_class = PayrollSerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_object(self):
        payroll, _ = Payroll.objects.get_or_create(user=self.request.user)
        return payroll


class PayrollDetailView(generics.RetrieveUpdateAPIView):
    """
    Admin: Get/Update payroll
    HR: Get only
    """
    def get_queryset(self):
        # Filter by company to ensure multi-tenancy
        return Payroll.objects.filter(user__company=self.request.user.company)
    
    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH']:
             # Only Admin can edit payroll structure
            return [permissions.IsAuthenticated(), CanEditPayroll()]
        # Admin and HR can view
        return [permissions.IsAuthenticated(), IsAdminOrHR()]
    
    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return PayrollUpdateSerializer
        return PayrollSerializer


class PayrollListView(generics.ListAPIView):
    """Admin/HR view - List all payrolls"""
    serializer_class = PayrollSerializer
    permission_classes = (permissions.IsAuthenticated, IsAdminOrHR)
    
    def get_queryset(self):
        company = self.request.user.company
        
        # Get all users in company and ensure they have payroll records
        from apps.users.models import User
        users = User.objects.filter(company=company)
        
        for user in users:
            Payroll.objects.get_or_create(user=user)
        
        # Now get all payroll records
        queryset = Payroll.objects.filter(user__company=company).select_related('user', 'user__profile')
        
        # Filter by department
        department = self.request.query_params.get('department')
        if department:
            queryset = queryset.filter(user__profile__department=department)
        
        return queryset


class MyPaymentHistoryView(generics.ListAPIView):
    """Get current user's payment history"""
    serializer_class = PaymentHistorySerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_queryset(self):
        return PaymentHistory.objects.filter(
            payroll__user=self.request.user
        ).order_by('-year', '-month')


class GeneratePayrollView(APIView):
    """Admin/HR - Generate payroll for a month"""
    permission_classes = (permissions.IsAuthenticated, IsAdminOrHR)
    
    @transaction.atomic
    def post(self, request):
        company = request.user.company
        month = request.data.get('month', timezone.now().month)
        year = request.data.get('year', timezone.now().year)
        
        # Only generate for users in same company
        payrolls = Payroll.objects.filter(user__company=company)
        generated = 0
        
        for payroll in payrolls:
            # Check if already generated
            exists = PaymentHistory.objects.filter(
                payroll=payroll,
                month=month,
                year=year
            ).exists()
            
            if not exists:
                # Calculate leave deduction for this month
                leave_deduction = payroll.calculate_leave_deduction(month, year)
                
                # Calculate net salary with leave deduction
                gross_salary = payroll.gross_salary
                total_deductions_with_leave = payroll.total_deductions + leave_deduction
                net_salary = gross_salary - total_deductions_with_leave
                
                PaymentHistory.objects.create(
                    payroll=payroll,
                    month=month,
                    year=year,
                    basic_salary=payroll.basic_salary,
                    total_allowances=payroll.total_allowances,
                    total_deductions=payroll.total_deductions,
                    leave_deduction=leave_deduction,
                    gross_salary=gross_salary,
                    net_salary=net_salary,
                    status=PaymentHistory.Status.PENDING
                )
                generated += 1
        
        return Response({
            'message': f'Payroll generated for {generated} employees',
            'month': month,
            'year': year
        })


class ProcessPaymentView(APIView):
    """Admin/HR - Process a payment"""
    permission_classes = (permissions.IsAuthenticated, IsAdminOrHR)
    
    def post(self, request, pk):
        try:
            # Ensure payment belongs to company
            payment = PaymentHistory.objects.get(
                pk=pk, 
                payroll__user__company=request.user.company
            )
        except PaymentHistory.DoesNotExist:
            return Response(
                {'error': 'Payment record not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        if payment.status == PaymentHistory.Status.PAID:
            return Response(
                {'error': 'Payment already processed'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        payment.status = PaymentHistory.Status.PAID
        payment.paid_date = timezone.now().date()
        payment.save()
        
        return Response({
            'message': 'Payment processed successfully',
            'payment': PaymentHistorySerializer(payment).data
        })


class PayrollByUserView(generics.RetrieveUpdateAPIView):
    """
    Admin: Get/Update payroll by user ID
    HR: Get only
    """
    
    def get_permissions(self):
        if self.request.method in ['PUT', 'PATCH']:
            return [permissions.IsAuthenticated(), CanEditPayroll()]
        return [permissions.IsAuthenticated(), IsAdminOrHR()]
    
    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            return PayrollUpdateSerializer
        return PayrollSerializer
    
    def get_object(self):
        user_id = self.kwargs.get('user_id')
        company = self.request.user.company
        
        # Ensure user belongs to same company
        try:
            payroll = Payroll.objects.get(user__id=user_id, user__company=company)
        except Payroll.DoesNotExist:
            # Auto create if not exists (but check if user exists in company first)
            from apps.users.models import User
            try:
                user = User.objects.get(pk=user_id, company=company)
                payroll = Payroll.objects.create(user=user)
            except User.DoesNotExist:
                 # Should raise 404
                 from django.http import Http404
                 raise Http404("User does not exist in this company")
                 
        return payroll
