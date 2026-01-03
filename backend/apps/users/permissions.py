from rest_framework import permissions


class IsAdmin(permissions.BasePermission):
    """Permission class for Admin-only actions"""
    
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_admin


class IsHR(permissions.BasePermission):
    """Permission class for HR-only actions"""
    
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_hr


class IsAdminOrHR(permissions.BasePermission):
    """Permission class for Admin or HR actions"""
    
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        return request.user.is_admin or request.user.is_hr


class CanApproveLeaves(permissions.BasePermission):
    """
    Permission for leave approval:
    - Admin can approve HR's leaves
    - HR can approve Employee's leaves
    """
    
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        return request.user.can_approve_leaves


class CanEditPayroll(permissions.BasePermission):
    """Only Admin can edit payroll"""
    
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        return request.user.can_edit_payroll


class IsOwnerOrAdminOrHR(permissions.BasePermission):
    """
    Object-level permission to allow owners, Admin, or HR users to access.
    """
    
    def has_object_permission(self, request, view, obj):
        # Admin has full access
        if request.user.is_admin:
            return True
        
        # HR has access to non-admin objects
        if request.user.is_hr:
            if hasattr(obj, 'user'):
                return not obj.user.is_admin
            return True
        
        # Check if object has user attribute (owner check)
        if hasattr(obj, 'user'):
            return obj.user == request.user
        
        return obj == request.user


class IsHROrReadOnly(permissions.BasePermission):
    """
    Allow Admin/HR full access, employees read-only.
    """
    
    def has_permission(self, request, view):
        if not request.user.is_authenticated:
            return False
        
        # Admin or HR has full access
        if request.user.is_admin or request.user.is_hr:
            return True
        
        # Employees can only read
        return request.method in permissions.SAFE_METHODS


class IsOwnerOrHR(permissions.BasePermission):
    """
    Object-level permission for owners or HR/Admin users.
    """
    
    def has_object_permission(self, request, view, obj):
        # Admin/HR has full access
        if request.user.is_admin or request.user.is_hr:
            return True
        
        # Check if object has user attribute
        if hasattr(obj, 'user'):
            return obj.user == request.user
        
        return obj == request.user

