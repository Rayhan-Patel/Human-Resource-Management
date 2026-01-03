from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password

User = get_user_model()


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Serializer for user registration"""
    password = serializers.CharField(write_only=True, required=True, validators=[validate_password])
    password2 = serializers.CharField(write_only=True, required=True)
    
    class Meta:
        model = User
        fields = ('email', 'employee_id', 'password', 'password2', 'role')
        extra_kwargs = {
            'role': {'required': False, 'default': User.Role.EMPLOYEE}
        }
    
    def validate(self, attrs):
        if attrs['password'] != attrs['password2']:
            raise serializers.ValidationError({'password': "Password fields didn't match."})
        return attrs
    
    def create(self, validated_data):
        validated_data.pop('password2')
        user = User.objects.create_user(**validated_data)
        return user


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Custom JWT token serializer with additional user info"""
    username_field = 'email'
    
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        # Make email not required since we'll accept employee_id too
        self.fields['email'] = serializers.CharField(required=False)
        self.fields['employee_id'] = serializers.CharField(required=False)
    
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        
        # Add custom claims
        token['email'] = user.email
        token['employee_id'] = user.employee_id
        token['role'] = user.role
        
        return token
    
    def validate(self, attrs):
        # Accept either email or employee_id as username
        email = attrs.get('email')
        employee_id = attrs.get('employee_id')
        password = attrs.get('password')
        
        if not (email or employee_id):
            raise serializers.ValidationError('Must provide either email or employee_id')
        
        # Try to find user by email or employee_id
        user = None
        if employee_id:
            try:
                user = User.objects.get(employee_id=employee_id)
            except User.DoesNotExist:
                pass
        elif email:
            try:
                user = User.objects.get(email=email)
            except User.DoesNotExist:
                pass
        
        if not user or not user.check_password(password):
            raise serializers.ValidationError('Invalid credentials')
        
        if not user.is_active:
            raise serializers.ValidationError('User account is disabled')
        
        # Generate token
        refresh = self.get_token(user)
        
        data = {
            'refresh': str(refresh),
            'access': str(refresh.access_token),
            'user': {
                'id': user.id,
                'email': user.email,
                'employee_id': user.employee_id,
                'role': user.role,
                'is_hr': user.is_hr,
                'must_change_password': user.must_change_password,
            }
        }
        
        return data


class UserSerializer(serializers.ModelSerializer):
    """Serializer for user details"""
    
    class Meta:
        model = User
        fields = ('id', 'email', 'employee_id', 'role', 'is_active', 'must_change_password', 'date_joined')
        read_only_fields = ('id', 'date_joined')


class ChangePasswordSerializer(serializers.Serializer):
    """Serializer for password change"""
    old_password = serializers.CharField(required=True)
    new_password = serializers.CharField(required=True, validators=[validate_password])
    
    def validate_old_password(self, value):
        user = self.context['request'].user
        if not user.check_password(value):
            raise serializers.ValidationError('Old password is incorrect')
        return value
