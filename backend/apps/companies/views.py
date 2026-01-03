from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework_simplejwt.tokens import RefreshToken
from django.utils.text import slugify
from django.db import transaction

from .models import Company, Holiday
from .serializers import CompanySerializer, CompanyRegistrationSerializer, HolidaySerializer
from apps.users.models import User
from apps.users.serializers import UserSerializer


class CompanyRegistrationView(APIView):
    """Register a new company with first admin user"""
    permission_classes = (permissions.AllowAny,)
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    
    @transaction.atomic
    def post(self, request):
        # Remove logo from data if it's empty or not a file
        data = request.data.copy()
        
        # Get logo from FILES if it exists
        if 'logo' in request.FILES:
            data['logo'] = request.FILES['logo']
        elif 'logo' in data and (not data['logo'] or data['logo'] == '' or data['logo'] == 'null'):
            data.pop('logo', None)
        
        serializer = CompanyRegistrationSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        
        data = serializer.validated_data
        
        # Create company
        company = Company.objects.create(
            name=data['company_name'],
            slug=slugify(data['company_name']),
            email=data['email'],
            phone=data.get('phone', ''),
            ceo_name=data.get('ceo_name', ''),
            logo=data.get('logo'),
        )
        
        # Parse full name
        name_parts = data['full_name'].strip().split(' ', 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ''
        
        # Generate employee ID for first user
        employee_id = f"ADM{company.id:04d}001"
        
        # Create admin user (company owner)
        user = User.objects.create_user(
            email=data['email'],
            employee_id=employee_id,
            password=data['password'],
            role=User.Role.ADMIN,
            company=company,
            must_change_password=False,
        )
        
        # Update profile
        profile = user.profile
        profile.first_name = first_name
        profile.last_name = last_name
        profile.phone = data.get('phone', '')
        profile.department = 'Management'
        profile.designation = 'Company Administrator'
        profile.save()
        
        # Generate tokens
        refresh = RefreshToken.for_user(user)
        
        return Response({
            'message': 'Company registered successfully',
            'company': CompanySerializer(company).data,
            'user': UserSerializer(user).data,
            'tokens': {
                'refresh': str(refresh),
                'access': str(refresh.access_token),
            }
        }, status=status.HTTP_201_CREATED)


class MyCompanyView(generics.RetrieveUpdateAPIView):
    """Get or update current user's company"""
    serializer_class = CompanySerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_object(self):
        return self.request.user.company
    
    def update(self, request, *args, **kwargs):
        # Only admin can update company settings
        if request.user.role != User.Role.ADMIN:
            return Response(
                {'error': 'Only admins can update company settings'},
                status=status.HTTP_403_FORBIDDEN
            )
        return super().update(request, *args, **kwargs)


class HolidayListView(generics.ListAPIView):
    """Get company holidays"""
    serializer_class = HolidaySerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_queryset(self):
        company = self.request.user.company
        year = self.request.query_params.get('year')
        
        queryset = Holiday.objects.filter(company=company)
        
        if year:
            queryset = queryset.filter(date__year=year)
        
        return queryset.order_by('date')
