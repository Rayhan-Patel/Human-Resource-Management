from rest_framework.generics import GenericAPIView
from rest_framework.permissions import AllowAny, IsAuthenticated

from response_util.custom_response import ApiResponse
from user.constant import TOKEN_VALIDATION_SUCCESSFUL
from user.serializer import UserRegisterSerializer, UserLoginSerializer, UserSerializer
from user.services.login import Login
from user.services.logout import Logout
from user.services.registration import Registration
from user.services.user_details import UserDetails


# Create your views here.
class UserRegisterView(GenericAPIView):
    """
    This API will register the new user based on the given details.
    """
    serializer_class = UserRegisterSerializer

    def post(self, request, *args, **kwargs):
        registration_obj = Registration(serializer_class=self.serializer_class, data=request.data,
                                        user=self.request.user)
        response = registration_obj.register()
        return ApiResponse(status=response['status'], message=response['message'],
                           data=response['data']).create_response()


class UserLoginView(GenericAPIView):
    """
    This API will authenticate the user based on the given credentials
    """
    permission_classes = (AllowAny,)
    serializer_class = UserLoginSerializer

    def post(self, request, *args, **kwargs):
        login_obj = Login(serializer_class=self.serializer_class, data=request.data)
        response = login_obj.login()
        return ApiResponse(status=response['status'], message=response['message'],
                           data=response['data']).create_response()


class UserRetrieveUpdateView(GenericAPIView):
    """
    API to retrieve or update the logged-in user's details
    """
    permission_classes = [IsAuthenticated]
    serializer_class = UserSerializer

    def get(self, request, *args, **kwargs):
        """
        Retrieve current user's details
        """
        service = UserDetails(serializer_class=self.serializer_class)
        response = service.get_user_details(user=request.user)
        return ApiResponse(
            status=response['status'],
            message=response['message'],
            data=response['data']
        ).create_response()

    def patch(self, request, *args, **kwargs):
        """
        Update current user's profile details
        """
        service = UserDetails(serializer_class=self.serializer_class, data=request.data)
        response = service.update_user_details(user=request.user)
        return ApiResponse(
            status=response['status'],
            message=response['message'],
            data=response['data']
        ).create_response()


class UserPasswordUpdateView(GenericAPIView):
    """
    API to update the logged-in user's password
    """
    permission_classes = [IsAuthenticated]

    def put(self, request, *args, **kwargs):
        serializer = self.serializer_class(data=request.data)
        if not serializer.is_valid():
            return ApiResponse(
                status=0,
                message=serializer.errors,
                data=None
            ).create_response()

        service = UserDetails(data=serializer.validated_data)
        response = service.update_password(user=request.user)
        return ApiResponse(
            status=response['status'],
            message=response['message'],
            data=response['data']
        ).create_response()

class UserLogoutView(GenericAPIView):
    """
    This API will log out the authenticate the user based on the given token
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, *args, **kwargs):
        logout_obj = Logout(data=request.data)
        response = logout_obj.logout()
        return ApiResponse(status=response['status'], message=response['message'],
                           data=response['data']).create_response()

class ValidateUserAuthToken(GenericAPIView):
    """
    This API will validate user auth token
    """
    permission_classes = (IsAuthenticated,)

    def get(self, request, *args, **kwargs):
        return ApiResponse(
            status=1,
            message=TOKEN_VALIDATION_SUCCESSFUL
        ).create_response()