from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.shortcuts import get_object_or_404
from django.db import models

from .models import Profile
from .serializers import (
    ProfileSerializer,
    ProfileUpdateSerializer,
    ProfileAdminSerializer,
    EmployeeDirectorySerializer,
)
from apps.users.permissions import IsHR, IsOwnerOrHR


class MyProfileView(generics.RetrieveUpdateAPIView):
    """View for current user to get/update their profile"""
    permission_classes = (permissions.IsAuthenticated,)
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    
    def get_object(self):
        # Ensure profile exists
        profile, created = Profile.objects.get_or_create(user=self.request.user)
        return profile
    
    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            # Admin and HR can edit all fields, employees can only edit limited fields
            if self.request.user.is_hr or self.request.user.is_admin:
                return ProfileAdminSerializer
            return ProfileUpdateSerializer
        return ProfileSerializer


class ProfileDetailView(generics.RetrieveUpdateAPIView):
    """View for HR to get/update any employee's profile"""
    queryset = Profile.objects.all()
    permission_classes = (permissions.IsAuthenticated, IsOwnerOrHR)
    parser_classes = (MultiPartParser, FormParser, JSONParser)
    
    def get_serializer_class(self):
        if self.request.method in ['PUT', 'PATCH']:
            if self.request.user.is_hr or self.request.user.is_admin:
                return ProfileAdminSerializer
            return ProfileUpdateSerializer
        return ProfileSerializer


class EmployeeDirectoryView(generics.ListAPIView):
    """Employee Directory - HR can view all, employees see limited info"""
    serializer_class = EmployeeDirectorySerializer
    permission_classes = (permissions.IsAuthenticated,)
    
    def get_queryset(self):
        # Filter by company to ensure multi-tenancy
        queryset = Profile.objects.select_related('user').filter(
            user__company=self.request.user.company
        )
        
        # Filter by department
        department = self.request.query_params.get('department')
        if department:
            queryset = queryset.filter(department=department)
        
        # Filter by search term
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                models.Q(first_name__icontains=search) |
                models.Q(last_name__icontains=search) |
                models.Q(user__employee_id__icontains=search) |
                models.Q(user__email__icontains=search)
            )
        
        return queryset


class DepartmentListView(generics.ListAPIView):
    """List all departments"""
    permission_classes = (permissions.IsAuthenticated,)
    
    def list(self, request, *args, **kwargs):
        departments = [
            {'value': choice[0], 'label': choice[1]}
            for choice in Profile.Department.choices
        ]
        return Response(departments)
