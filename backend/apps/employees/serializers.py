from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Profile

User = get_user_model()


class ProfileSerializer(serializers.ModelSerializer):
    """Serializer for Employee Profile"""
    email = serializers.EmailField(source='user.email', read_only=True)
    employee_id = serializers.CharField(source='user.employee_id', read_only=True)
    role = serializers.CharField(source='user.role', read_only=True)
    
    class Meta:
        model = Profile
        fields = (
            'id', 'email', 'employee_id', 'role',
            'first_name', 'last_name', 'phone', 'address',
            'date_of_birth', 'profile_picture',
            'department', 'designation', 'joining_date',
            'documents', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'created_at', 'updated_at')


class ProfileUpdateSerializer(serializers.ModelSerializer):
    """Serializer for Employee to update limited fields"""
    
    class Meta:
        model = Profile
        fields = ('phone', 'address', 'profile_picture')


class ProfileAdminSerializer(serializers.ModelSerializer):
    """Serializer for HR/Admin to update all profile fields"""
    email = serializers.EmailField(source='user.email', read_only=True)
    employee_id = serializers.CharField(source='user.employee_id', read_only=True)
    role = serializers.CharField(source='user.role', read_only=True)
    
    class Meta:
        model = Profile
        fields = (
            'id', 'email', 'employee_id', 'role',
            'first_name', 'last_name', 'phone', 'address',
            'date_of_birth', 'profile_picture',
            'department', 'designation', 'joining_date',
            'documents', 'created_at', 'updated_at'
        )
        read_only_fields = ('id', 'email', 'employee_id', 'created_at', 'updated_at')


class EmployeeDirectorySerializer(serializers.ModelSerializer):
    """Serializer for employee directory listing"""
    email = serializers.EmailField(source='user.email', read_only=True)
    employee_id = serializers.CharField(source='user.employee_id', read_only=True)
    role = serializers.CharField(source='user.role', read_only=True)
    is_active = serializers.BooleanField(source='user.is_active', read_only=True)
    
    class Meta:
        model = Profile
        fields = (
            'id', 'email', 'employee_id', 'role', 'is_active',
            'first_name', 'last_name', 'department', 'designation',
            'profile_picture'
        )
