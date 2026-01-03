from django.urls import path
from .views import CompanyRegistrationView, MyCompanyView, HolidayListView

urlpatterns = [
    path('register/', CompanyRegistrationView.as_view(), name='company_register'),
    path('my/', MyCompanyView.as_view(), name='my_company'),
    path('holidays/', HolidayListView.as_view(), name='holidays_list'),
]
