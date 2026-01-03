from django.contrib.auth import authenticate
from user.constant import USER_LOGIN_SUCCESSFUL, INVALID_CREDENTIALS
from user.services.jwt_util import get_tokens_for_user

class Login:
    def __init__(self, serializer_class, data, user=None):
        self.serializer_class = serializer_class
        self.data = data
        self.user = user

    @staticmethod
    def validate(serializer):
        if serializer.is_valid():
            return True, serializer.validated_data
        return False, serializer.errors

    def login(self):
        serializer = self.serializer_class(data=self.data, context={'user': self.user})
        is_valid, details = self.validate(serializer)

        if not is_valid:
            return {'status': 0, 'message': details, 'data': None}

        user = authenticate(email=details.get('email'), password=details.get('password'))

        if user is None:
            return {'status': 0, 'message': INVALID_CREDENTIALS, 'data': None}

        tokens = get_tokens_for_user(user)

        response_data = {
            'user': {
                'id': user.id,
                'email': user.email,
                'first_name': user.first_name,
                'last_name': user.last_name,
            },
            'tokens': tokens
        }

        return {'status': 1, 'message': USER_LOGIN_SUCCESSFUL, 'data': response_data}
