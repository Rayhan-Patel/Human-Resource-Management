from django.urls import path
from .views import (
    MyPayrollView,
    PayrollDetailView,
    PayrollListView,
    MyPaymentHistoryView,
    GeneratePayrollView,
    ProcessPaymentView,
    PayrollByUserView,
)

urlpatterns = [
    path('my/', MyPayrollView.as_view(), name='my_payroll'),
    path('my/history/', MyPaymentHistoryView.as_view(), name='my_payment_history'),
    path('list/', PayrollListView.as_view(), name='payroll_list'),
    path('generate/', GeneratePayrollView.as_view(), name='generate_payroll'),
    path('<int:pk>/', PayrollDetailView.as_view(), name='payroll_detail'),
    path('<int:pk>/process/', ProcessPaymentView.as_view(), name='process_payment'),
    path('user/<int:user_id>/', PayrollByUserView.as_view(), name='payroll_by_user'),
]
