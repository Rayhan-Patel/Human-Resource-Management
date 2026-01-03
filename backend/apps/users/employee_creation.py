from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.utils import timezone
from django.db import transaction
import secrets
import string

from apps.users.models import User
from apps.users.permissions import IsAdminOrHR, IsAdmin
from apps.employees.models import Profile
from apps.payroll.models import Payroll


class CreateEmployeeView(APIView):
    """Admin/HR - Create new employee with auto-generated Login ID and temp password"""
    permission_classes = (permissions.IsAuthenticated, IsAdminOrHR)
    
    @transaction.atomic
    def post(self, request):
        data = request.data
        
        # Validate required fields
        required = ['first_name', 'last_name', 'email', 'department', 'joining_date']
        for field in required:
            if not data.get(field):
                return Response({'error': f'{field} is required'}, status=status.HTTP_400_BAD_REQUEST)
        
        # Generate Employee ID: OI + FirstName[0:2] + LastName[0:2] + Year + Serial
        first_name = data['first_name'].strip()
        last_name = data['last_name'].strip()
        joining_date = data['joining_date']
        year = joining_date[:4] if isinstance(joining_date, str) else str(joining_date.year)
        
        prefix = 'OI'
        name_part = (first_name[:2] + last_name[:2]).upper()
        
        # Get next serial number for this year
        existing_count = User.objects.filter(
            employee_id__startswith=f'{prefix}{name_part}{year}'
        ).count()
        serial = str(existing_count + 1).zfill(4)
        
        employee_id = f'{prefix}{name_part}{year}{serial}'
        
        # Ensure uniqueness
        while User.objects.filter(employee_id=employee_id).exists():
            existing_count += 1
            serial = str(existing_count).zfill(4)
            employee_id = f'{prefix}{name_part}{year}{serial}'
        
        # Generate temporary password
        alphabet = string.ascii_letters + string.digits + '!@#$%'
        temp_password = 'Temp' + ''.join(secrets.choice(alphabet) for _ in range(8))
        
        # Determine role - only Admin can create HR, HR can only create EMPLOYEE
        requested_role = data.get('role', 'EMPLOYEE')
        if requested_role == 'HR' and not request.user.is_admin:
            requested_role = 'EMPLOYEE'  # HR can only create employees
        if requested_role == 'ADMIN':
            requested_role = 'EMPLOYEE'  # No one can create admin via this endpoint
        
        # Create user with company assignment
        user = User.objects.create_user(
            email=data['email'],
            employee_id=employee_id,
            password=temp_password,
            role=requested_role,
            company=request.user.company,  # Assign to same company
            must_change_password=True
        )
        
        # Ensure profile exists and update it
        profile, _ = Profile.objects.get_or_create(user=user)
        profile.first_name = first_name
        profile.last_name = last_name
        profile.department = data.get('department', 'OTHER')
        profile.designation = data.get('designation', '')
        profile.joining_date = joining_date
        profile.phone = data.get('phone', '')
        profile.save(update_fields=['first_name', 'last_name', 'department', 'designation', 'joining_date', 'phone'])
        
        # Refresh user to ensure profile relationship is loaded
        user.refresh_from_db()
        
        # Create payroll with default salary structure
        basic_salary = float(data.get('basic_salary', 0))
        if basic_salary > 0:
            Payroll.objects.create(
                user=user,
                basic_salary=basic_salary * 0.5,  # Basic is 50% of wage
                hra=basic_salary * 0.25,  # HRA is 50% of Basic (25% of wage)
                transport_allowance=4167,  # Standard allowance
                medical_allowance=basic_salary * 0.0833,  # Performance bonus 8.33%
                other_allowances=basic_salary * 0.08333,  # LTA 8.333%
                provident_fund=basic_salary * 0.06,  # 12% of Basic (6% of wage)
                tax_deduction=200,  # Professional tax
            )
        
        return Response({
            'message': 'Employee created successfully',
            'employee_id': employee_id,
            'temp_password': temp_password,
            'user': {
                'id': user.id,
                'email': user.email,
                'employee_id': user.employee_id,
                'role': user.role,
                'profile': {
                    'first_name': profile.first_name,
                    'last_name': profile.last_name,
                    'full_name': profile.full_name,
                    'department': profile.department,
                    'designation': profile.designation,
                    'joining_date': str(profile.joining_date),
                }
            }
        }, status=status.HTTP_201_CREATED)


class UpdateUserRoleView(APIView):
    """Admin only - Update user's role (promote employee to HR or demote HR to employee)"""
    permission_classes = (permissions.IsAuthenticated, IsAdmin)
    
    def patch(self, request, pk):
        try:
            user = User.objects.get(pk=pk, company=request.user.company)
        except User.DoesNotExist:
            return Response(
                {'error': 'User not found'},
                status=status.HTTP_404_NOT_FOUND
            )
        
        # Prevent updating self or other admins
        if user.is_admin:
            return Response(
                {'error': 'Cannot change admin role'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        new_role = request.data.get('role')
        if new_role not in ['HR', 'EMPLOYEE']:
            return Response(
                {'error': 'Invalid role. Must be HR or EMPLOYEE'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        old_role = user.role
        user.role = new_role
        user.save()
        
        return Response({
            'message': f'Role updated from {old_role} to {new_role}',
            'user': {
                'id': user.id,
                'email': user.email,
                'employee_id': user.employee_id,
                'role': user.role,
            }
        })

