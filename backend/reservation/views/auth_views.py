# ==========================================
# 共用 — 登入/登出 API
# ==========================================
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
import jwt
import datetime
from django.conf import settings

from ..models import Users, Drivers, Passengers


class LoginView(APIView):
    """簡易登入 API — 使用 phone_number + password"""
    permission_classes = [AllowAny]

    def post(self, request):
        phone_number = request.data.get('phone_number')
        password = request.data.get('password')

        if not phone_number:
            return Response({
                'status': 'error',
                'message': '請輸入手機號碼'
            }, status=400)

        if not password:
            return Response({
                'status': 'error',
                'message': '請輸入密碼'
            }, status=400)

        try:
            user = Users.objects.get(phone_number=phone_number)
        except Users.DoesNotExist:
            return Response({
                'status': 'error',
                'message': '查無此用戶'
            }, status=404)

        # 簡易密碼驗證
        if user.password_hash != password:
            return Response({
                'status': 'error',
                'message': '密碼錯誤'
            }, status=401)

        # 建構回應
        response_data = {
            'user_id': user.user_id,
            'phone_number': user.phone_number,
            'user_role': user.user_role,
            'driver_id': None,
            'driver_name': None,
            'passenger_id': None,
            'passenger_name': None,
            'is_team_leader': False,
            'team_id': None,
        }

        # 根據 user_role 附加對應的 profile 資料
        if user.user_role == 'driver':
            try:
                driver = Drivers.objects.get(user=user)
                response_data['driver_id'] = driver.driver_id
                response_data['driver_name'] = driver.driver_name
                response_data['is_team_leader'] = driver.is_team_leader
                response_data['team_id'] = driver.team_id
            except Drivers.DoesNotExist:
                pass

        elif user.user_role == 'passenger':
            try:
                passenger = Passengers.objects.get(user=user)
                response_data['passenger_id'] = passenger.passenger_id
                response_data['passenger_name'] = passenger.passenger_name
            except Passengers.DoesNotExist:
                pass

        # 管理員不需要額外 profile

        # 產生 JWT Token (設定 24 小時過期)
        payload = {
            'user_id': user.user_id,
            'user_role': user.user_role,
            'exp': datetime.datetime.utcnow() + datetime.timedelta(days=1),
            'iat': datetime.datetime.utcnow(),
        }
        token = jwt.encode(payload, settings.SECRET_KEY, algorithm='HS256')

        return Response({
            'status': 'success',
            'message': '登入成功',
            'token': token,  # 回傳 token 給前端
            'user': response_data,
        })


class LogoutView(APIView):
    """簡易登出 API"""
    permission_classes = [AllowAny]  # 登出時如果 token 已失效也應該能成功清除前端狀態

    def post(self, request):
        return Response({
            'status': 'success',
            'message': '已成功登出'
        })
