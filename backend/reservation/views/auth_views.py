# ==========================================
# 共用 — 登入/登出 API
# ==========================================
from rest_framework.views import APIView
from rest_framework.response import Response

from ..models import Users, Drivers, Passengers


class LoginView(APIView):
    """簡易登入 API — 使用 phone_number + password 登入"""

    def post(self, request):
        phone_number = request.data.get('phone_number')
        password = request.data.get('password')

        if not phone_number or not password:
            return Response({
                'status': 'error',
                'message': '請輸入手機號碼和密碼'
            }, status=400)

        try:
            user = Users.objects.get(phone_number=phone_number)

            # 簡易密碼驗證 (注意：實際生產環境應使用加密比對)
            if user.password_hash == password:
                # 角色對應 role_id: 1=乘客, 2=司機, 3=管理員
                role_id_map = {
                    'passenger': 1,
                    'driver': 2,
                    'admin': 3,
                }

                driver_id = None
                is_team_leader = False
                team_id = None
                driver_name = None
                passenger_id = None

                # 如果是司機或管理員，查詢 driver 資料
                if user.user_role in ['driver', 'admin']:
                    try:
                        driver = Drivers.objects.get(user=user)
                        driver_id = driver.driver_id
                        team_id = driver.team_id
                        is_team_leader = driver.is_team_leader
                        driver_name = driver.driver_name
                    except Drivers.DoesNotExist:
                        pass

                # 如果是乘客，查詢 passenger 資料
                if user.user_role == 'passenger':
                    try:
                        passenger = Passengers.objects.get(user=user)
                        passenger_id = passenger.passenger_id
                    except Passengers.DoesNotExist:
                        pass

                response_data = {
                    'id': user.user_id,
                    'phone_number': user.phone_number,
                    'name': driver_name or user.phone_number,
                    'email': None,
                    'role': user.user_role,
                    'driver_id': driver_id,
                    'passenger_id': passenger_id,
                    'is_team_leader': is_team_leader,
                    'team_id': team_id,
                    'profile_image_url': None,
                }

                return Response({
                    'status': 'success',
                    'message': '登入成功',
                    'user': response_data
                })
            else:
                return Response({
                    'status': 'error',
                    'message': '密碼錯誤'
                }, status=401)

        except Users.DoesNotExist:
            return Response({
                'status': 'error',
                'message': '查無此用戶'
            }, status=404)


class LogoutView(APIView):
    """簡易登出 API"""

    def post(self, request):
        return Response({
            'status': 'success',
            'message': '已成功登出'
        })
