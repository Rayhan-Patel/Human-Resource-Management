from django.urls import path
from .views import (
    CheckInView,
    CheckOutView,
    TodayAttendanceView,
    MyAttendanceListView,
    AttendanceSummaryView,
    AttendanceOverviewView,
    TeamAttendanceView,
    AttendanceUpdateView,
)

urlpatterns = [
    path('check-in/', CheckInView.as_view(), name='check_in'),
    path('check-out/', CheckOutView.as_view(), name='check_out'),
    path('today/', TodayAttendanceView.as_view(), name='today_attendance'),
    path('my/', MyAttendanceListView.as_view(), name='my_attendance'),
    path('summary/', AttendanceSummaryView.as_view(), name='attendance_summary'),
    path('overview/', AttendanceOverviewView.as_view(), name='attendance_overview'),
    path('team/', TeamAttendanceView.as_view(), name='team_attendance'),
    path('<int:pk>/', AttendanceUpdateView.as_view(), name='attendance_update'),
]
