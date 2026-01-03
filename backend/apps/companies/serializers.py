from rest_framework import serializers
from django.contrib.auth import get_user_model
from django.utils.text import slugify
from .models import Company, Holiday

User = get_user_model()


class CompanySerializer(serializers.ModelSerializer):
    logo = serializers.ImageField(required=False, allow_null=True, allow_empty_file=True)
    
    class Meta:
        model = Company
        fields = ['id', 'name', 'slug', 'email', 'phone', 'ceo_name', 'logo', 'working_hours', 'created_at']
        read_only_fields = ['id', 'slug', 'created_at']


class HolidaySerializer(serializers.ModelSerializer):
    class Meta:
        model = Holiday
        fields = ['id', 'name', 'date', 'is_optional', 'description', 'created_at']
        read_only_fields = ['id', 'created_at']


class CompanyRegistrationSerializer(serializers.Serializer):
    """Serializer for company registration with first admin user"""
    
    # Company fields
    company_name = serializers.CharField(max_length=200)
    ceo_name = serializers.CharField(max_length=200, required=False, allow_blank=True)
    logo = serializers.ImageField(required=False, allow_null=True, allow_empty_file=True, use_url=True)
    
    # User fields
    full_name = serializers.CharField(max_length=200)
    email = serializers.EmailField()
    phone = serializers.CharField(max_length=20, required=False, allow_blank=True)
    password = serializers.CharField(min_length=8, write_only=True)
    confirm_password = serializers.CharField(min_length=8, write_only=True)
    
    # Logo size limit: 2MB
    MAX_LOGO_SIZE = 2 * 1024 * 1024  # 2MB in bytes
    
    def validate_logo(self, value):
        # Only validate if value is actually a file
        if value and hasattr(value, 'size'):
            if value.size > self.MAX_LOGO_SIZE:
                raise serializers.ValidationError(
                    f'Logo file size must be less than 2MB. Current size: {value.size / (1024*1024):.2f}MB'
                )
            # Validate file type
            allowed_types = ['image/jpeg', 'image/png', 'image/gif', 'image/webp']
            if value.content_type not in allowed_types:
                raise serializers.ValidationError(
                    'Only JPEG, PNG, GIF, and WebP images are allowed'
                )
            return value
        # Return None if no valid file
        return None
    
    def validate_email(self, value):
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError('Email already registered')
        return value
    
    def validate_company_name(self, value):
        slug = slugify(value)
        if Company.objects.filter(slug=slug).exists():
            raise serializers.ValidationError('Company name already taken')
        return value
    
    def validate(self, data):
        if data['password'] != data['confirm_password']:
            raise serializers.ValidationError({'confirm_password': 'Passwords do not match'})
        return data
