from django.urls import path
from .views import CompanyRegistrationView, MyCompanyView

urlpatterns = [
    path('register/', CompanyRegistrationView.as_view(), name='company_register'),
    path('my/', MyCompanyView.as_view(), name='my_company'),
]
