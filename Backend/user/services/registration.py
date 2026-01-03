from user.constant import USER_REGISTERED_SUCCESSFULLY
from user.models import User
from user.services.jwt_util import get_tokens_for_user


class Registration:
    def __init__(self, serializer_class, data, user=None):
        self.serializer_class = serializer_class
        self.data = data
        self.user = user
        self.model = User

    @staticmethod
    def validate(serializer):
        if serializer.is_valid():
            return True, serializer.validated_data
        return False, serializer.errors

    def register(self):
        serializer = self.serializer_class(data=self.data, context={'user': self.user})
        is_valid, details = self.validate(serializer)

        if not is_valid:
            return {'status': 0, 'message': details, 'data': None}

        user = User.objects.create_user(
            email=details['email'],
            password=details['password'],
            first_name=details.get('first_name', ''),
            last_name=details.get('last_name', '')
        )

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

        return {'status': 1, 'message': USER_REGISTERED_SUCCESSFULLY, 'data': response_data}
