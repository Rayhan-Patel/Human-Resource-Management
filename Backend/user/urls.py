from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from user.views import (
    UserRegisterView,
    UserLoginView,
    UserLogoutView,
    UserRetrieveUpdateView,
    UserPasswordUpdateView, ValidateUserAuthToken,
)

urlpatterns = [
    # Auth
    path('register/', UserRegisterView.as_view(), name='user-register'),
    path('login/', UserLoginView.as_view(), name='user-login'),
    path('logout/', UserLogoutView.as_view(), name='user-logout'),

    # Tokens
    path('token/refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('validate_token/', ValidateUserAuthToken.as_view(), name='validate-user-auth-token'),

    # Profile (logged-in user)
    path('me/', UserRetrieveUpdateView.as_view(), name='user-profile'),
    path('me/password/', UserPasswordUpdateView.as_view(), name='user-password-update'),
]
