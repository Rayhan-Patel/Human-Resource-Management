from django.urls import path
from .views import (
    LeaveRequestCreateView,
    MyLeaveRequestsView,
    LeaveRequestDetailView,
    CancelLeaveView,
    AllLeaveRequestsView,
    ApproveLeaveView,
    RejectLeaveView,
    MyLeaveBalanceView,
    LeaveTypesView,
    LeavePolicyView,
    LeaveCalendarView,
)

urlpatterns = [
    path('request/', LeaveRequestCreateView.as_view(), name='leave_request_create'),
    path('my/', MyLeaveRequestsView.as_view(), name='my_leave_requests'),
    path('balance/', MyLeaveBalanceView.as_view(), name='my_leave_balance'),
    path('types/', LeaveTypesView.as_view(), name='leave_types'),
    path('policy/', LeavePolicyView.as_view(), name='leave_policy'),
    path('calendar/', LeaveCalendarView.as_view(), name='leave_calendar'),
    path('all/', AllLeaveRequestsView.as_view(), name='all_leave_requests'),
    path('<int:pk>/', LeaveRequestDetailView.as_view(), name='leave_request_detail'),
    path('<int:pk>/cancel/', CancelLeaveView.as_view(), name='cancel_leave'),
    path('<int:pk>/approve/', ApproveLeaveView.as_view(), name='approve_leave'),
    path('<int:pk>/reject/', RejectLeaveView.as_view(), name='reject_leave'),
]
