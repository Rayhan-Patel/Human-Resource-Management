from rest_framework_simplejwt.tokens import RefreshToken

from user.constant import LOGOUT_SUCCESSFULLY


class Logout:
    def __init__(self, data):
        self.data = data

    def logout(self):
        refresh_token = self.data.get('refresh')
        if not refresh_token:
            return {
                "status": 0,
                "message": "Refresh token is required",
            }

        try:
            token = RefreshToken(refresh_token)
            token.blacklist()
            return {
                "status": 1,
                "message": LOGOUT_SUCCESSFULLY,
            }
        except Exception as e:
            return {
                "status": 0,
                "message": "Invalid token provided",
                "error_traceback": str(e), }
