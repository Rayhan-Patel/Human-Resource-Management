from django.urls import path
from .views import (
    MyProfileView,
    ProfileDetailView,
    EmployeeDirectoryView,
    DepartmentListView,
)

urlpatterns = [
    path('profile/', MyProfileView.as_view(), name='my_profile'),
    path('profile/<int:pk>/', ProfileDetailView.as_view(), name='profile_detail'),
    path('directory/', EmployeeDirectoryView.as_view(), name='employee_directory'),
    path('departments/', DepartmentListView.as_view(), name='department_list'),
]
