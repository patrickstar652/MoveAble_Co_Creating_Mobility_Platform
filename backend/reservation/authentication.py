from pathlib import Path

import jwt
from django.conf import settings
from rest_framework import authentication
from rest_framework import exceptions

from .models import Users


LOG_PATH = Path(settings.BASE_DIR) / 'auth_error.log'


def _append_auth_error(message):
    with LOG_PATH.open('a', encoding='utf-8') as log_file:
        log_file.write(f'{message}\n')


class CustomJWTAuthentication(authentication.BaseAuthentication):
    def authenticate(self, request):
        auth_header = request.headers.get('Authorization')
        if not auth_header:
            return None

        try:
            prefix, token = auth_header.split(' ', 1)
        except ValueError:
            return None

        if prefix.lower() != 'bearer' or not token:
            return None

        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=['HS256'])
        except jwt.ExpiredSignatureError as exc:
            _append_auth_error(f'Auth error: Token expired. Token: {token[:10]}...')
            raise exceptions.AuthenticationFailed('Token expired. Please sign in again.') from exc
        except jwt.InvalidTokenError as exc:
            _append_auth_error(f'Auth error: Invalid token. Token: {token[:10]}...')
            raise exceptions.AuthenticationFailed('Invalid token.') from exc

        user_id = payload.get('user_id')
        if not user_id:
            raise exceptions.AuthenticationFailed('Token is missing user information.')

        try:
            user = Users.objects.get(user_id=user_id)
        except Users.DoesNotExist as exc:
            raise exceptions.AuthenticationFailed('User not found.') from exc

        return (user, token)
