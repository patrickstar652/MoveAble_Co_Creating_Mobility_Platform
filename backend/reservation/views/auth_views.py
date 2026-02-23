# ==========================================
# 共用 — 登入/登出 API
# ==========================================
from rest_framework.views import APIView
from rest_framework.response import Response

from ..models import Users, DriverProfile


class LoginView(APIView):
    """簡易登入 API - 支援 phone_number 或 id_card_number 登入"""

    def post(self, request):
        # 支援多種登入方式：phone_number（優先）、id_card_number、email
        phone_number = request.data.get('phone_number')
        id_card_number = request.data.get('id_card_number') or request.data.get('email')
        password = request.data.get('password')

        if not password:
            return Response({
                'status': 'error',
                'message': '請輸入密碼'
            }, status=400)

        if not phone_number and not id_card_number:
            return Response({
                'status': 'error',
                'message': '請輸入手機號碼或身分證字號'
            }, status=400)

        try:
            # 優先用 phone_number 查詢，其次用 id_card_number
            if phone_number:
                user = Users.objects.get(phone_number=phone_number)
            else:
                user = Users.objects.get(id_card_number=id_card_number)

            # 檢查帳號是否啟用
            if not user.is_active:
                return Response({
                    'status': 'error',
                    'message': '此帳號尚未啟用'
                }, status=403)

            # 簡易密碼驗證 (注意：實際生產環境應使用加密比對)
            if user.password == password:
                # 登入成功，查詢額外資訊
                response_data = {
                    'id': user.id,
                    'name': user.name,
                    'email': user.email,
                    'phone_number': user.phone_number,
                    'profile_image_url': user.profile_image_url,
                    'role_id': user.role_id,
                    'role': 'member',  # 預設為 member
                    'driver_profile_id': None,
                    'is_team_leader': False,
                    'team_id': None
                }

                # 根據 role_id 判斷角色
                # roles 表: 1=會員, 2=司機, 3=平台管理者, 4=司機組長
                if user.role_id == 1:
                    response_data['role'] = 'member'
                elif user.role_id == 2:
                    response_data['role'] = 'driver'
                elif user.role_id == 3:
                    response_data['role'] = 'admin'
                elif user.role_id == 4:
                    response_data['role'] = 'driver'
                    response_data['is_team_leader'] = True

                # 如果是司機身份 (role_id = 2 或 4)，查詢 driver_profile
                if user.role_id in [2, 4]:
                    try:
                        driver = DriverProfile.objects.get(user=user)
                        response_data['driver_profile_id'] = driver.id
                        response_data['team_id'] = driver.team_id
                        # 雙重確認是否為組長
                        if driver.is_team_leader:
                            response_data['is_team_leader'] = True
                    except DriverProfile.DoesNotExist:
                        pass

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
        # 簡易版本，只回傳成功 (前端處理 localStorage 清除)
        return Response({
            'status': 'success',
            'message': '已成功登出'
        })
