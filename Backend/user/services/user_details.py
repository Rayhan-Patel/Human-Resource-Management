from django.contrib.auth import get_user_model

User = get_user_model()


class UserDetails:
    """
    Implements fetch, update profile, and update password functionality for logged-in user
    """

    def __init__(self, serializer_class=None, data=None):
        self.serializer_class = serializer_class
        self.data = data
        self.model = User

    @staticmethod
    def validate_data(serializer):
        """
        Validates serializer containing request data
        """
        if serializer.is_valid():
            return True, serializer.validated_data
        return False, serializer.errors

    def get_user_details(self, user):
        """
        Returns logged-in user details
        """
        serializer = self.serializer_class(user)
        return {
            'status': 1,
            'message': 'User details fetched successfully',
            'data': serializer.data
        }

    def update_user_details(self, user):
        """
        Update logged-in user's profile details
        """
        serializer = self.serializer_class(instance=user, data=self.data, partial=True)
        is_valid, details = self.validate_data(serializer)
        if is_valid:
            serializer.save()
            return {
                'status': 1,
                'message': 'User details updated successfully',
                'data': serializer.data
            }
        return {'status': 0, 'message': details, 'data': None}

    def update_password(self, user):
        """
        Update logged-in user's password
        Expects 'old_password' and 'new_password' in self.data
        """
        old_password = self.data.get('old_password')
        new_password = self.data.get('new_password')

        if not user.check_password(old_password):
            return {'status': 0, 'message': {'old_password': ['Incorrect old password']}, 'data': None}

        user.set_password(new_password)
        user.save()

        return {
            'status': 1,
            'message': 'Password updated successfully',
            'data': None
        }
