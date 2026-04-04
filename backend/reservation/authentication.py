import jwt
from django.conf import settings
from rest_framework import authentication
from rest_framework import exceptions
from .models import Users

class CustomJWTAuthentication(authentication.BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get('Authorization')

        if not auth_header:
            return None

        # Expect header to be "Bearer <token>"
        try:
            prefix, token = auth_header.split(' ')
            if prefix.lower() != 'bearer':
                return None
        except ValueError:
            # Not enough values to unpack (header is just a token without prefix)
            return None

        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=['HS256'])
        except jwt.ExpiredSignatureError:
            with open('/tmp/backend_auth_error.log', 'a') as f:
                f.write(f"Auth error: Token expired. Token: {token[:10]}...\n")
            raise exceptions.AuthenticationFailed('Token 已經過期，請重新登入')
        except jwt.DecodeError:
            with open('/tmp/backend_auth_error.log', 'a') as f:
                f.write(f"Auth error: Decode error. Token: {token[:10]}...\n")
            raise exceptions.AuthenticationFailed('無效的 Token')

        user_id = payload.get('user_id')
        if not user_id:
            raise exceptions.AuthenticationFailed('Token 中缺少使用者 ID')

        try:
            user = Users.objects.get(user_id=user_id)
        except Users.DoesNotExist:
            raise exceptions.AuthenticationFailed('查無此使用者')

        # DRF expects (user, auth)
        return (user, token)
