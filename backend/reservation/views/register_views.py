# ==========================================
# 註冊 API
# ==========================================
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny
from django.utils import timezone
from django.db import transaction
import jwt
import datetime
from django.conf import settings

from ..models import Users, Passengers, Companions, FrequentLocations, Drivers
 
def coords_to_point(lat, lng):
    """將 (lat, lng) 轉為 POINT(lng lat)"""
    if lat is None or lng is None:
        return None
    return f"POINT({lng} {lat})"


class RegisterView(APIView):
    """
    註冊 API — 一次建立 Users + Passengers + Companions + FrequentLocations
    簡訊驗證由前端處理 (目前為 demo 模式，任意 6 位數即可)
    """
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data
        contact = data.get('contact', {})
        passenger_data = data.get('passenger', {})

        phone = contact.get('phone', '').replace('-', '').strip()
        password = data.get('password', '')

        # ========== 驗證 ==========
        if not phone:
            return Response({
                'status': 'error',
                'message': '請填寫手機號碼'
            }, status=status.HTTP_400_BAD_REQUEST)

        # 檢查手機號碼是否已存在
        if Users.objects.filter(phone_number=phone).exists():
            return Response({
                'status': 'error',
                'message': '此手機號碼已被註冊'
            }, status=status.HTTP_409_CONFLICT)

        if not password:
            return Response({
                'status': 'error',
                'message': '請提供密碼'
            }, status=status.HTTP_400_BAD_REQUEST)

        if len(password) < 6:
            return Response({
                'status': 'error',
                'message': '密碼長度至少需 6 位'
            }, status=status.HTTP_400_BAD_REQUEST)

        # ========== 建立資料 (使用 transaction 確保一致性) ==========
        try:
            with transaction.atomic():
                now = timezone.now()

                # 1. 建立 Users
                user = Users.objects.create(
                    user_name=contact.get('name', ''),
                    phone_number=phone,
                    password_hash=password,  # 簡易密碼（專題用）
                    user_role='passenger',
                    created_at=now,
                    updated_at=now,
                )

                # 2. 建立 Passengers
                same_as_contact = passenger_data.get('sameAsContact', True)
                passenger_name = contact.get('name', '') if same_as_contact else passenger_data.get('name', '')
                passenger_phone = contact.get('phone', '') if same_as_contact else passenger_data.get('phone', '')

                # 處理指定司機
                preferred_driver_id = passenger_data.get('preferred_driver_id')
                preferred_driver = None
                if preferred_driver_id:
                    try:
                        preferred_driver = Drivers.objects.get(driver_id=preferred_driver_id)
                    except Drivers.DoesNotExist:
                        pass # 容錯處理，若查無該司機則為 None

                passenger = Passengers.objects.create(
                    user=user,
                    passenger_name=passenger_name,
                    passenger_phone=passenger_phone,
                    id_number=passenger_data.get('id_card_number', ''),
                    is_ltc_eligible=passenger_data.get('is_longterm', False),
                    ltc_subsidy_type=passenger_data.get('social_status', 'none'),
                    home_address=passenger_data.get('address', ''),
                    home_location=coords_to_point(passenger_data.get('lat'), passenger_data.get('lng')),
                    need_stair=passenger_data.get('need_stair', False),
                    preferred_driver=preferred_driver,
                    notes=passenger_data.get('notes', '') or None,
                    created_by=None,
                    created_at=now,
                    updated_at=now,
                )

                # 3. 建立 Companions
                companions_data = passenger_data.get('companions', [])
                for comp in companions_data:
                    if comp.get('name'):
                        Companions.objects.create(
                            passenger=passenger,
                            companion_name=comp.get('name', ''),
                            companion_phone_number=comp.get('phone', ''),
                            relationship=comp.get('relationship', ''),
                            is_primary_contactor=False,
                        )

                # 4. 建立 FrequentLocations
                locations_data = passenger_data.get('common_locations', [])
                for loc in locations_data:
                    if loc.get('address'):
                        FrequentLocations.objects.create(
                            passenger=passenger,
                            name=loc.get('label', '未命名'),
                            address=loc.get('address', ''),
                            location=coords_to_point(loc.get('lat'), loc.get('lng')),
                            detail=loc.get('detail', ''),
                        )

            # ========== 產生 JWT Token ==========
            payload = {
                'user_id': user.user_id,
                'user_role': user.user_role,
                'exp': datetime.datetime.utcnow() + datetime.timedelta(days=1),
                'iat': datetime.datetime.utcnow(),
            }
            token = jwt.encode(payload, settings.SECRET_KEY, algorithm='HS256')

            # ========== 回應 ==========
            return Response({
                'status': 'success',
                'message': '註冊成功',
                'token': token,
                'user': {
                    'user_id': user.user_id,
                    'phone_number': user.phone_number,
                    'user_role': user.user_role,
                    'passenger_id': passenger.passenger_id,
                    'passenger_name': passenger.passenger_name,
                }
            }, status=status.HTTP_201_CREATED)

        except Exception as e:
            return Response({
                'status': 'error',
                'message': f'註冊失敗：{str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class CheckPhoneView(APIView):
    """
    檢查手機號碼是否已註冊
    """
    permission_classes = [AllowAny]

    def get(self, request):
        phone = request.query_params.get('phone', '').replace('-', '').strip()
        if not phone:
            return Response({
                'status': 'error',
                'message': '請提供手機號碼'
            }, status=status.HTTP_400_BAD_REQUEST)

        is_exists = Users.objects.filter(phone_number=phone).exists()
        return Response({
            'status': 'success',
            'exists': is_exists,
            'message': '此手機號碼已被註冊' if is_exists else '此手機號碼尚末被註冊'
        }, status=status.HTTP_200_OK)


class CheckIDView(APIView):
    """
    檢查身分證字號是否已註冊 (對應 Passengers.id_number)
    """
    permission_classes = [AllowAny]

    def get(self, request):
        id_number = request.query_params.get('id_number', '').strip().upper()
        if not id_number:
            return Response({
                'status': 'error',
                'message': '請提供身分證字號'
            }, status=status.HTTP_400_BAD_REQUEST)

        is_exists = Passengers.objects.filter(id_number=id_number).exists()
        return Response({
            'status': 'success',
            'exists': is_exists,
            'message': '此身分證字號已被註冊' if is_exists else '此身分證字號尚末被註冊'
        }, status=status.HTTP_200_OK)
