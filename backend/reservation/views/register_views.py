# ==========================================
# 註冊 API
# ==========================================
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny
from django.utils import timezone
from django.db import transaction, connection, IntegrityError
from django.core.management import call_command
from io import StringIO
import jwt
import datetime
from django.conf import settings

from ..models import Users, Passengers, Companions, FrequentLocations, Drivers
 
def coords_to_point(lat, lng):
    """將 (lat, lng) 轉為 POINT(lng lat)"""
    if lat is None or lng is None:
        return None
    return f"POINT({lng} {lat})"

def reset_reservation_sequences():
    """重新校準 reservation app 的所有資料表 Sequence"""
    try:
        output = StringIO()
        call_command('sqlsequencereset', 'reservation', stdout=output)
        sql = output.getvalue()
        with connection.cursor() as cursor:
            for line in sql.split('\n'):
                line = line.strip()
                if line.startswith('SELECT'):
                    cursor.execute(line)
        return True
    except Exception as e:
        print(f"Auto reset sequences failed: {str(e)}")
        return False


class RegisterView(APIView):
    """
    註冊 API — 一次建立 Users + Passengers + Companions + FrequentLocations
    具備自我修復功能：若發生編號衝突，自動重置 Sequence 並重試。
    """
    permission_classes = [AllowAny]

    def post(self, request):
        data = request.data
        contact = data.get('contact', {})
        
        # 支援多名乘客陣列，或回退相容單一乘客物件
        passengers_data = data.get('passengers', [])
        if not passengers_data and 'passenger' in data:
            passengers_data = [data.get('passenger')]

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

        # ========== 嘗試建立資料 ==========
        try:
            return self._perform_registration(data, phone, password, contact, passengers_data)
        except IntegrityError as e:
            # 偵測是否為 ID 衝突 (Primary Key violation)
            error_str = str(e).lower()
            if 'pkey' in error_str or 'duplicate key' in error_str:
                print(f"偵測到編號衝突 ({error_str})，正在自動修復 Sequence 並重試...")
                reset_reservation_sequences()
                try:
                    # 重跑一次
                    return self._perform_registration(data, phone, password, contact, passengers_data)
                except Exception as retry_e:
                    return Response({
                        'status': 'error',
                        'message': f'自動修復後重試失敗：{str(retry_e)}'
                    }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
            
            # 其他 IntegrityError
            return Response({
                'status': 'error',
                'message': f'資料完整性錯誤：{str(e)}'
            }, status=status.HTTP_400_BAD_REQUEST)

        except Exception as e:
            return Response({
                'status': 'error',
                'message': f'註冊失敗：{str(e)}'
            }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def _perform_registration(self, data, phone, password, contact, passengers_data):
        """核心註冊邏輯，包在 transaction 內"""
        with transaction.atomic():
            now = timezone.now()

            # 1. 建立 Users
            user = Users.objects.create(
                user_name=contact.get('name', ''),
                phone_number=phone,
                password_hash=password,
                user_role='member',
                created_at=now,
                updated_at=now,
            )

            primary_passenger = None

            # 2. 建立所有 Passengers
            for p_data in passengers_data:
                if not p_data: continue

                same_as_contact = p_data.get('sameAsContact', False)
                if same_as_contact or (len(passengers_data) == 1 and not p_data.get('name')):
                    p_name = contact.get('name', '')
                    p_phone = contact.get('phone', '')
                else:
                    p_name = p_data.get('name', '')
                    p_phone = p_data.get('phone', '')

                preferred_driver_id = p_data.get('preferred_driver_id')
                preferred_driver = None
                if preferred_driver_id:
                    try:
                        preferred_driver = Drivers.objects.get(driver_id=preferred_driver_id)
                    except Drivers.DoesNotExist:
                        pass

                passenger = Passengers.objects.create(
                    user=user,
                    passenger_name=p_name,
                    passenger_phone=p_phone,
                    id_number=p_data.get('id_card') or p_data.get('id_card_number', ''),
                    is_ltc_eligible=p_data.get('is_longterm', False),
                    ltc_subsidy_type=p_data.get('social_status', 'none'),
                    care_level=p_data.get('care_level', ''),
                    home_address=p_data.get('address', ''),
                    home_location=coords_to_point(p_data.get('lat'), p_data.get('lng')),
                    need_stair=p_data.get('need_stair', False),
                    preferred_driver=preferred_driver,
                    notes=p_data.get('notes', '') or None,
                    created_by=None,
                    created_at=now,
                    updated_at=now,
                )
                
                if primary_passenger is None:
                    primary_passenger = passenger

                # 3. 建立 Companions
                companions_data = p_data.get('companions', [])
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
                locations_data = p_data.get('common_locations', [])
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

        return Response({
            'status': 'success',
            'message': '註冊成功',
            'token': token,
            'user': {
                'user_id': user.user_id,
                'user_name': user.user_name,
                'phone_number': user.phone_number,
                'user_role': user.user_role,
                'passenger_id': primary_passenger.passenger_id if primary_passenger else None,
                'passenger_name': primary_passenger.passenger_name if primary_passenger else '',
            }
        }, status=status.HTTP_201_CREATED)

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
