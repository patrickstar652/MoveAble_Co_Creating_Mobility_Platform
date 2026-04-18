# ==========================================
# 共用 — 登入/登出 API
# ==========================================
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
import jwt
import datetime
from django.conf import settings

from reservation.models import Users, Drivers, Passengers


class UserUpdateView(APIView):
    """更新用戶資料 (姓名、密碼)"""
    permission_classes = [AllowAny]

    def get(self, request, pk):
        try:
            user = Users.objects.get(pk=pk)
            return Response({
                'status': 'success',
                'user': {
                    'user_id': user.user_id,
                    'user_name': user.user_name or '',
                    'phone_number': user.phone_number,
                    'user_role': user.user_role,
                }
            })
        except Users.DoesNotExist:
            return Response({'status': 'error', 'message': '查無此用戶'}, status=404)

    def patch(self, request, pk):
        try:
            user = Users.objects.get(pk=pk)
        except Users.DoesNotExist:
            return Response({'status': 'error', 'message': '查無此用戶'}, status=404)

        if 'user_name' in request.data:
            user.user_name = request.data['user_name']

        if 'phone_number' in request.data:
            new_phone = request.data['phone_number'].replace('-', '').strip()
            if new_phone != user.phone_number:
                if Users.objects.filter(phone_number=new_phone).exclude(pk=user.pk).exists():
                    return Response({'status': 'error', 'message': '此手機號碼已被使用'}, status=400)
                user.phone_number = new_phone

        old_password = request.data.get('old_password')
        new_password = request.data.get('new_password')

        if old_password and new_password:
            if user.password_hash != old_password:
                return Response({'status': 'error', 'message': '舊密碼錯誤'}, status=400)
            user.password_hash = new_password

        user.save()

        # Sync Passenger name as well if the name changed and user has one primary passenger
        if 'user_name' in request.data:
            first_passenger = Passengers.objects.filter(user_id=user.user_id).first()
            if first_passenger:
                first_passenger.passenger_name = request.data['user_name']
                first_passenger.save()

        return Response({
            'status': 'success',
            'message': '更新成功',
            'user': {
                'user_name': user.user_name,
            }
        })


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

        # 檢查帳號是否已被停權
        if not user.is_active:
            return Response({
                'status': 'error',
                'message': '您的帳號已被停權，請洽管理員'
            }, status=403)

        # 簡易密碼驗證
        if user.password_hash != password:
            return Response({
                'status': 'error',
                'message': '密碼錯誤'
            }, status=401)

        # 建構回應
        response_data = {
            'user_id': user.user_id,
            'user_name': user.user_name or '',    # ← 加入姓名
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

        elif user.user_role in ['passenger', 'member']:
            patient = Passengers.objects.filter(user=user).first()
            if patient:
                response_data['passenger_id'] = patient.passenger_id
                response_data['passenger_name'] = patient.passenger_name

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
