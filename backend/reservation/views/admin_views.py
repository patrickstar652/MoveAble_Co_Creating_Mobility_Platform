from rest_framework import generics, status as http_status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Q, Count, Sum, DecimalField, Avg
from django.db.models.functions import Coalesce
from django.http import JsonResponse
from datetime import datetime

from reservation.models import (
    Drivers, Users, Teams, Districts, Passengers,
    Rides, RideAssignments, Notifications, DriverStatus, Companions,
    BuyRecord, Products, WishItems, FrequentLocations, PassengerAuditLogs
)
from reservation.serializers import NotificationSerializer


def parse_ride_datetime(value):
    if value in (None, ""):
        return None
    if isinstance(value, datetime):
        parsed = value
    else:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))

    if timezone.is_aware(parsed):
        return timezone.localtime(parsed, timezone.get_default_timezone())
    return timezone.make_aware(parsed, timezone.get_default_timezone())


# ==========================================
# 管理者後台 — 司機資料管理 (6.1) & 乘車訂單管理 (6.3)
# ==========================================
from rest_framework import viewsets, permissions
from rest_framework.permissions import AllowAny


# ==========================================
# 6. 通知列表 (原有)
# ==========================================
class NotificationListView(generics.ListCreateAPIView):
    serializer_class = NotificationSerializer
    permission_classes = [AllowAny]

    def get_queryset(self):
        user_id = self.request.query_params.get('user_id')
        driver_id = self.request.query_params.get('driver_id')

        if user_id:
            return Notifications.objects.filter(user_id=user_id).order_by('-created_at')

        if driver_id:
            driver = Drivers.objects.select_related('user').filter(driver_id=driver_id).first()
            if driver and driver.user_id:
                return Notifications.objects.filter(user_id=driver.user_id).order_by('-created_at')

        return Notifications.objects.none()

    def patch(self, request):
        notif_id = request.data.get('id')
        if notif_id:
            try:
                notif = Notifications.objects.get(notification_id=notif_id)
                notif.is_read = True
                notif.save()
                return Response({'status': 'success'})
            except Notifications.DoesNotExist:
                return Response({'error': 'Not found'}, status=404)
        return Response({'error': 'Missing id'}, status=400)


# ==========================================
# 6.1 司機資料管理
# ==========================================

# ---------- 6.1.1 查詢司機 ----------
class AdminDriverListView(APIView):
    """GET /api/admin/drivers/ — 查詢司機清單
    篩選：driver_name, phone, team_id, district_id, is_leader
    """

    def get(self, request):
        qs = Drivers.objects.select_related('user', 'team', 'team__district').all()

        # 篩選條件
        name = request.query_params.get('driver_name')
        phone = request.query_params.get('phone')
        team_id = request.query_params.get('team_id')
        district_id = request.query_params.get('district_id')
        is_leader = request.query_params.get('is_leader')

        if name:
            qs = qs.filter(driver_name__icontains=name)
        if phone:
            qs = qs.filter(user__phone_number__icontains=phone)
        if team_id:
            qs = qs.filter(team_id=team_id)
        if district_id:
            qs = qs.filter(team__district_id=district_id)
        if is_leader is not None and is_leader != '':
            qs = qs.filter(is_team_leader=(is_leader.lower() in ('true', '1')))

        qs = qs.order_by('driver_id')

        # KPI: 本月完成趟數
        now = timezone.now()
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)

        data = []
        for d in qs:
            completed = Rides.objects.filter(
                driver_id=d.driver_id,
                status='completed',
                ride_date__gte=month_start,
            ).count()
            kpi_pct = round(completed / 13 * 100, 1) if 13 > 0 else 0

            # 帳號狀態
            account_active = d.user.is_active if d.user else False

            data.append({
                'driver_id': d.driver_id,
                'driver_name': d.driver_name,
                'phone': d.user.phone_number if d.user else None,
                'team_id': d.team_id,
                'team_code': d.team.team_code if d.team else None,
                'district_name': d.team.district.district_name if d.team and d.team.district else None,
                'is_team_leader': d.is_team_leader,
                'plate_number': d.plate_number,
                'has_stair_climber': d.has_stair_climber,
                'gender': d.gender,
                'notes': d.notes,
                'kpi_completed': completed,
                'kpi_pct': kpi_pct,
                'account_active': account_active,
                'created_at': d.created_at,
            })

        return Response(data)


# ---------- 6.1.2 新增/編輯司機 ----------
class AdminDriverDetailView(APIView):
    """
    GET  /api/admin/drivers/<id>/  — 載入既有資料
    POST /api/admin/drivers/create/ — 新增司機
    PUT  /api/admin/drivers/<id>/  — 編輯司機
    """

    def get(self, request, driver_id):
        try:
            d = Drivers.objects.select_related('user', 'team', 'team__district').get(driver_id=driver_id)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        data = {
            'driver_id': d.driver_id,
            'driver_name': d.driver_name,
            'id_number': d.id_number,
            'gender': d.gender,
            'phone': d.user.phone_number if d.user else None,
            'plate_number': d.plate_number,
            'is_team_leader': d.is_team_leader,
            'team_id': d.team_id,
            'team_code': d.team.team_code if d.team else None,
            'has_stair_climber': d.has_stair_climber,
            'notes': d.notes,
            'license_photo_url': d.license_photo_url,
            'vehicle_registration_url': d.vehicle_registration_url,
            'id_card_photo_url': d.id_card_photo_url,
            'created_by': d.created_by_id,
            'created_at': d.created_at,
            'updated_at': d.updated_at,
        }
        return Response(data)

    def put(self, request, driver_id):
        try:
            d = Drivers.objects.get(driver_id=driver_id)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        d.driver_name = request.data.get('driver_name', d.driver_name)
        d.id_number = request.data.get('id_number', d.id_number)
        d.gender = request.data.get('gender', d.gender)
        d.plate_number = request.data.get('plate_number', d.plate_number)
        d.is_team_leader = request.data.get('is_team_leader', d.is_team_leader)
        d.has_stair_climber = request.data.get('has_stair_climber', d.has_stair_climber)
        d.notes = request.data.get('notes', d.notes)

        team_id = request.data.get('team_id')
        if team_id is not None:
            d.team_id = team_id if team_id else None

        d.updated_at = timezone.now()
        d.save()

        return Response({'status': 'success', 'message': '司機資料已更新'})


class AdminDriverCreateView(APIView):
    """POST /api/admin/drivers/create/ — 新增司機"""

    def post(self, request):
        driver_name = request.data.get('driver_name', '').strip()
        phone = request.data.get('phone', '').strip()
        team_id = request.data.get('team_id')

        if not driver_name:
            return Response({'error': '司機姓名為必填'}, status=400)
        if not team_id:
            return Response({'error': '組別 ID 為必填'}, status=400)

        # 建立或找到 user
        user = None
        if phone:
            user = Users.objects.filter(phone_number=phone).first()
            if not user:
                user = Users.objects.create(
                    phone_number=phone,
                    password_hash='temp_password',
                    user_role='driver',
                    created_at=timezone.now(),
                    updated_at=timezone.now(),
                )

        driver = Drivers.objects.create(
            user=user,
            driver_name=driver_name,
            id_number=request.data.get('id_number', ''),
            gender=request.data.get('gender', ''),
            plate_number=request.data.get('plate_number', ''),
            is_team_leader=request.data.get('is_team_leader', False),
            team_id=team_id,
            has_stair_climber=request.data.get('has_stair_climber', False),
            notes=request.data.get('notes', ''),
            created_by=user,
            created_at=timezone.now(),
            updated_at=timezone.now(),
        )

        return Response({
            'status': 'success',
            'driver_id': driver.driver_id,
            'message': '司機已新增',
        }, status=http_status.HTTP_201_CREATED)


# ---------- 6.1.3 司機換組 ----------
class AdminDriverTransferTeamView(APIView):
    """POST /api/admin/drivers/<id>/transfer/
    Body: { new_team_id: int }
    """

    def post(self, request, driver_id):
        new_team_id = request.data.get('new_team_id')
        if not new_team_id:
            return Response({'error': '請提供 new_team_id'}, status=400)

        try:
            driver = Drivers.objects.get(driver_id=driver_id)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        try:
            new_team = Teams.objects.get(team_id=new_team_id)
        except Teams.DoesNotExist:
            return Response({'error': '目標組別不存在'}, status=404)

        old_team_id = driver.team_id
        warnings = []

        # 檢查原組人數
        if old_team_id:
            old_team_count = Drivers.objects.filter(team_id=old_team_id).count()
            if old_team_count <= 3:
                warnings.append(f'原小組人數將不足 3 人（目前 {old_team_count} 人）')

        driver.team_id = new_team_id
        driver.is_team_leader = False  # 換組後重設組長
        driver.updated_at = timezone.now()
        driver.save()

        return Response({
            'status': 'success',
            'message': '換組成功',
            'warnings': warnings,
            'old_team_id': old_team_id,
            'new_team_id': new_team_id,
        })


# ---------- 6.1.4 帳號狀態管理 ----------
class AdminDriverToggleStatusView(APIView):
    """POST /api/admin/drivers/<id>/toggle-status/
    Body: { active: true/false }
    """

    def post(self, request, driver_id):
        active = request.data.get('active')
        if active is None:
            return Response({'error': '請提供 active 參數'}, status=400)

        try:
            driver = Drivers.objects.select_related('user').get(driver_id=driver_id)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        if not driver.user:
            return Response({'error': '此司機無關聯帳號'}, status=400)

        if active:
            driver.user.is_active = True
            driver.user.updated_at = timezone.now()
            driver.user.save()
            return Response({'status': 'success', 'message': '帳號已啟用', 'active': True})
        else:
            driver.user.is_active = False
            driver.user.updated_at = timezone.now()
            driver.user.save()
            return Response({'status': 'success', 'message': '帳號已停用', 'active': False})


# ==========================================
# 6.3 乘車訂單管理
# ==========================================

# ---------- 6.3.1 查詢乘車訂單 ----------
class AdminRideListView(APIView):
    """GET /api/admin/rides/ — 查詢所有訂單
    篩選: status, district, date_from, date_to, is_subsidized, driver_id, passenger_name
    """

    def get(self, request):
        qs = Rides.objects.select_related(
            'passenger', 'passenger__user', 'driver', 'driver__user', 'driver__team', 'team',
        ).defer('pickup_location', 'dropoff_location').all()

        # 篩選
        status = request.query_params.get('status')
        district = request.query_params.get('district')
        date_from = request.query_params.get('date_from')
        date_to = request.query_params.get('date_to')
        is_subsidized = request.query_params.get('is_subsidized')
        driver_id = request.query_params.get('driver_id')
        passenger_name = request.query_params.get('passenger_name')

        if status:
            qs = qs.filter(status=status)
        if district:
            qs = qs.filter(
                Q(pickup_address__icontains=district) |
                Q(dropoff_address__icontains=district)
            )
        if date_from:
            qs = qs.filter(ride_date__gte=date_from)
        if date_to:
            qs = qs.filter(ride_date__lte=date_to)
        if is_subsidized is not None and is_subsidized != '':
            qs = qs.filter(is_subsidized=(is_subsidized.lower() in ('true', '1')))
        if driver_id:
            qs = qs.filter(driver_id=driver_id)
        if passenger_name:
            qs = qs.filter(passenger__passenger_name__icontains=passenger_name)

        qs = qs.order_by('-ride_date')

        data = []
        for r in qs:
            data.append({
                'ride_id': r.ride_id,
                'passenger_name': r.passenger.passenger_name if r.passenger else None,
                'passenger_phone': r.passenger.user.phone_number if r.passenger and r.passenger.user else None,
                'pickup_address': r.pickup_address,
                'dropoff_address': r.dropoff_address,
                'ride_date': timezone.localtime(r.ride_date, timezone.get_default_timezone()) if r.ride_date else None,
                'ride_purpose': r.ride_purpose,
                'is_subsidized': r.is_subsidized,
                'driver_name': r.driver.driver_name if r.driver else None,
                'driver_id': r.driver_id,
                'status': r.status,
                'ride_type': r.ride_type,
                'need_stair': r.need_stair,
                'note': r.note,
                'created_at': timezone.localtime(r.created_at, timezone.get_default_timezone()) if r.created_at else None,
            })

        return Response(data)


# ---------- 6.3.1 訂單詳情 ----------
class AdminRideDetailView(APIView):
    """GET /api/admin/rides/<id>/ — 訂單完整詳情"""

    def get(self, request, ride_id):
        try:
            r = Rides.objects.select_related(
                'passenger', 'passenger__user', 'passenger__preferred_driver',
                'driver', 'driver__user', 'driver__team',
                'team',
            ).get(ride_id=ride_id)
        except Rides.DoesNotExist:
            return Response({'error': '訂單不存在'}, status=404)

        # 乘客區塊
        passenger_data = None
        if r.passenger:
            p = r.passenger
            passenger_data = {
                'passenger_id': p.passenger_id,
                'passenger_name': p.passenger_name,
                'id_number': p.id_number,
                'phone': p.user.phone_number if p.user else None,
                'is_ltc_eligible': p.is_ltc_eligible,
                'ltc_subsidy_type': p.ltc_subsidy_type,
                'home_address': p.home_address,
                'notes': p.notes,
                'preferred_driver_name': p.preferred_driver.driver_name if p.preferred_driver else None,
            }

        # 司機區塊
        driver_data = None
        if r.driver:
            d = r.driver
            driver_data = {
                'driver_id': d.driver_id,
                'driver_name': d.driver_name,
                'phone': d.user.phone_number if d.user else None,
                'plate_number': d.plate_number,
                'team_code': d.team.team_code if d.team else None,
            }

        # 行程區塊
        trip_data = {
            'pickup_address': r.pickup_address,
            'dropoff_address': r.dropoff_address,
            'pickup_description': r.pickup_description,
            'dropoff_description': r.dropoff_description,
            'ride_date': timezone.localtime(r.ride_date, timezone.get_default_timezone()) if r.ride_date else None,
            'ride_purpose': r.ride_purpose,
            'ride_type': r.ride_type,
            'need_stair': r.need_stair,
            'note': r.note,
        }

        # 狀態區塊 + 變更紀錄
        assignments = RideAssignments.objects.filter(ride_id=ride_id).order_by('created_at')
        status_log = [
            {
                'assignment_id': a.assignment_id,
                'driver_name': a.driver.driver_name if a.driver else None,
                'status': a.status,
                'assignment_type': a.assignment_type,
                'created_at': a.created_at,
                'responded_at': a.responded_at,
                'rejection_reason': a.rejection_reason,
            }
            for a in assignments.select_related('driver')
        ]

        status_data = {
            'status': r.status,
            'created_at': timezone.localtime(r.created_at, timezone.get_default_timezone()) if r.created_at else None,
            'updated_at': timezone.localtime(r.updated_at, timezone.get_default_timezone()) if r.updated_at else None,
            'assigned_driver_at': timezone.localtime(r.assigned_driver_at, timezone.get_default_timezone()) if r.assigned_driver_at else None,
            'completed_at': timezone.localtime(r.completed_at, timezone.get_default_timezone()) if r.completed_at else None,
            'status_log': status_log,
        }

        # 補助區塊
        subsidy_data = None
        if r.is_subsidized and r.passenger:
            now = timezone.now()
            month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
            used = Rides.objects.filter(
                passenger=r.passenger,
                is_subsidized=True,
                status='completed',
                ride_date__gte=month_start,
            ).count()

            monthly_limit = 8  # 預設額度
            subsidy_data = {
                'is_subsidized': True,
                'monthly_used': used,
                'monthly_remaining': max(0, monthly_limit - used),
                'is_ltc_eligible': r.passenger.is_ltc_eligible,
                'ride_purpose': r.ride_purpose,
            }

        return Response({
            'ride_id': r.ride_id,
            'is_subsidized': r.is_subsidized,
            'passenger': passenger_data,
            'driver': driver_data,
            'trip': trip_data,
            'status': status_data,
            'subsidy': subsidy_data,
        })


# ---------- 6.3.2 新增乘車訂單 ----------
class AdminRideCreateView(APIView):
    """POST /api/admin/rides/create/"""

    def post(self, request):
        passenger_id = request.data.get('passenger_id')
        if not passenger_id:
            return Response({'error': '請選擇乘客'}, status=400)

        try:
            passenger = Passengers.objects.get(passenger_id=passenger_id)
        except Passengers.DoesNotExist:
            return Response({'error': '乘客不存在'}, status=404)

        ride_date = request.data.get('ride_date')
        pickup_address = request.data.get('pickup_address', '')
        dropoff_address = request.data.get('dropoff_address', '')

        if not ride_date or not pickup_address or not dropoff_address:
            return Response({'error': '乘車時間、上下車地點為必填'}, status=400)

        try:
            parsed_ride_date = parse_ride_datetime(ride_date)
        except ValueError:
            return Response({'error': '預約日期時間格式錯誤'}, status=400)

        ride = Rides.objects.create(
            passenger=passenger,
            ride_date=parsed_ride_date,
            ride_purpose=request.data.get('ride_purpose', 'non_medical'),
            pickup_address=pickup_address,
            dropoff_address=dropoff_address,
            pickup_description=request.data.get('pickup_description', ''),
            dropoff_description=request.data.get('dropoff_description', ''),
            need_stair=request.data.get('need_stair', False),
            is_subsidized=request.data.get('is_subsidized', False),
            note=request.data.get('note', ''),
            status='scheduled',
            created_at=timezone.now(),
            updated_at=timezone.now(),
        )

        # 指定司機
        driver_id = request.data.get('driver_id')
        if driver_id:
            try:
                driver = Drivers.objects.get(driver_id=driver_id)
                ride.driver = driver
                ride.team = driver.team
                ride.assigned_driver_at = timezone.now()
                ride.save()

                RideAssignments.objects.create(
                    ride=ride,
                    driver=driver,
                    team=driver.team,
                    assignment_type='team_assist',
                    status='pending',
                    created_at=timezone.now(),
                )
            except Drivers.DoesNotExist:
                pass

        return Response({
            'status': 'success',
            'ride_id': ride.ride_id,
            'message': '訂單已建立',
        }, status=http_status.HTTP_201_CREATED)


# ---------- 6.3.3 修改乘車訂單 ----------
class AdminRideUpdateView(APIView):
    """PATCH /api/admin/rides/<id>/update/"""

    def patch(self, request, ride_id):
        try:
            ride = Rides.objects.get(ride_id=ride_id)
        except Rides.DoesNotExist:
            return Response({'error': '訂單不存在'}, status=404)

        # 僅 pending / scheduled 可修改
        if ride.status not in ('pending', 'scheduled'):
            return Response({
                'error': f'訂單狀態為 {ride.status}，不可修改',
            }, status=400)

        changed_fields = []

        for field in ['ride_date', 'pickup_address', 'dropoff_address', 'need_stair', 'note']:
            new_val = request.data.get(field)
            if new_val is not None:
                old_val = getattr(ride, field)
                if field == 'ride_date':
                    try:
                        new_val = parse_ride_datetime(new_val)
                    except ValueError:
                        return Response({'error': '預約日期時間格式錯誤'}, status=400)
                if str(new_val) != str(old_val):
                    changed_fields.append({
                        'field': field,
                        'old': str(old_val),
                        'new': str(new_val),
                    })
                    setattr(ride, field, new_val)

        ride.updated_at = timezone.now()
        ride.save()

        # 若已有司機（scheduled），通知司機
        if ride.status == 'scheduled' and ride.driver and ride.driver.user:
            try:
                Notifications.objects.create(
                    user=ride.driver.user,
                    type='ride_modified',
                    title='您接的訂單資訊已變更',
                    message=f'行程 #{ride.ride_id} 的資訊已由管理者修改，請確認。',
                    metadata={'ride_id': ride.ride_id, 'changed_fields': changed_fields},
                    is_read=False,
                    created_at=timezone.now(),
                )
            except Exception:
                pass

        return Response({
            'status': 'success',
            'message': '訂單已更新',
            'changed_fields': changed_fields,
        })


# ---------- 6.3.3 取消訂單 ----------
class AdminRideCancelView(APIView):
    """POST /api/admin/rides/<id>/cancel/
    Body: { cancel_reason: str }
    """

    def post(self, request, ride_id):
        cancel_reason = request.data.get('cancel_reason', '').strip()
        if not cancel_reason:
            return Response({'error': '請填寫取消原因'}, status=400)

        try:
            ride = Rides.objects.select_related('passenger', 'passenger__user', 'driver', 'driver__user').get(ride_id=ride_id)
        except Rides.DoesNotExist:
            return Response({'error': '訂單不存在'}, status=404)

        ride.status = 'cancelled'
        ride.note = f'{ride.note or ""}\n[取消原因] {cancel_reason}'.strip()
        ride.updated_at = timezone.now()
        ride.save()

        # 通知乘客
        if ride.passenger and ride.passenger.user:
            try:
                Notifications.objects.create(
                    user=ride.passenger.user,
                    type='ride_cancelled',
                    title='您的行程已被取消',
                    message=f'行程 #{ride.ride_id} 已取消。原因：{cancel_reason}',
                    is_read=False,
                    created_at=timezone.now(),
                )
            except Exception:
                pass

        # 通知司機
        if ride.driver and ride.driver.user:
            try:
                Notifications.objects.create(
                    user=ride.driver.user,
                    type='ride_cancelled',
                    title='您的行程已被管理者取消',
                    message=f'行程 #{ride.ride_id} 已取消。原因：{cancel_reason}',
                    is_read=False,
                    created_at=timezone.now(),
                )
            except Exception:
                pass

        return Response({'status': 'success', 'message': '訂單已取消'})


# ---------- 6.3.4 指派乘車訂單 ----------
class AdminRideAssignView(APIView):
    """POST /api/admin/rides/<id>/assign/
    Body: { driver_id: int, cross_district: bool }
    """

    def post(self, request, ride_id):
        driver_id = request.data.get('driver_id')
        if not driver_id:
            return Response({'error': '請選擇司機'}, status=400)

        try:
            ride = Rides.objects.get(ride_id=ride_id)
        except Rides.DoesNotExist:
            return Response({'error': '訂單不存在'}, status=404)

        if ride.status not in ('pending', 'scheduled', 'abandoned'):
            return Response({'error': f'訂單狀態為 {ride.status}，無法指派'}, status=400)

        try:
            driver = Drivers.objects.select_related('user').get(driver_id=driver_id)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        # 建立派遣記錄
        assignment = RideAssignments.objects.create(
            ride=ride,
            driver=driver,
            team=driver.team,
            assignment_type='new_match',
            status='accepted',
            created_at=timezone.now(),
            responded_at=timezone.now(),
        )

        ride.driver = driver
        ride.team = driver.team
        ride.status = 'scheduled'
        ride.assigned_driver_at = timezone.now()
        ride.updated_at = timezone.now()
        ride.save()

        # 1. 通知司機接單
        if driver.user_id:
            try:
                Notifications.objects.create(
                    user_id=driver.user_id,
                    type='dr_assigned',
                    title='管理者指派了一筆新行程',
                    message=f'行程 #{ride.ride_id} 已加入您的行事曆。',
                    metadata={'ride_id': ride.ride_id},
                    is_read=False,
                    created_at=timezone.now(),
                )
                print(f"🔔 已發送指派通知給司機 (User ID: {driver.user_id})")
            except Exception as e:
                print(f"⚠️ 司機通知建立失敗: {e}")

        # 診斷訊息 (幫我們找出為什麼沒通知)
        print(f"🔍 [Diagnostic] Ride ID: {ride.ride_id}")
        print(f"🔍 [Diagnostic] Passenger Object: {ride.passenger}")
        if ride.passenger:
            print(f"🔍 [Diagnostic] Passenger User ID: {ride.passenger.user_id}")
        else:
            print(f"🔍 [Diagnostic] This ride has NO passenger assigned!")

        # 2. 通知乘客 (發送給該乘客帳號)
        if ride.passenger and ride.passenger.user_id:
            try:
                Notifications.objects.create(
                    user_id=ride.passenger.user_id,
                    type='driver_assigned',
                    title='已為您指派司機',
                    message=f'管理者已為您的行程 #{ride.ride_id} 指派司機：{driver.driver_name}',
                    metadata={'ride_id': ride.ride_id},
                    is_read=False,
                    created_at=timezone.now(),
                )
                print(f"🔔 已發送指派通知給乘客 (User ID: {ride.passenger.user_id})")
            except Exception as e:
                print(f"⚠️ 乘客通知建立失敗: {e}")

        return Response({
            'status': 'success',
            'message': '訂單已指派',
            'assignment_id': assignment.assignment_id,
        })


# ---------- 6.3.4 可用司機清單 ----------
class AdminAvailableDriversView(APIView):
    """GET /api/admin/available-drivers/?ride_id=&cross_district=false"""

    def get(self, request):
        qs = Drivers.objects.select_related('user', 'team', 'team__district').all()

        need_stair = request.query_params.get('need_stair')
        if need_stair and need_stair.lower() in ('true', '1'):
            qs = qs.filter(has_stair_climber=True)

        # 排除帳號停用的
        qs = qs.filter(user__is_active=True)

        data = []
        for d in qs:
            # 判斷是否在線
            try:
                ds = DriverStatus.objects.get(driver_id=d.driver_id)
                is_online = ds.is_online
            except DriverStatus.DoesNotExist:
                is_online = False

            data.append({
                'driver_id': d.driver_id,
                'driver_name': d.driver_name,
                'phone': d.user.phone_number if d.user else None,
                'plate_number': d.plate_number,
                'team_code': d.team.team_code if d.team else None,
                'district_name': d.team.district.district_name if d.team and d.team.district else None,
                'has_stair_climber': d.has_stair_climber,
                'is_online': is_online,
                'is_team_leader': d.is_team_leader,
            })

        return Response(data)


# ---------- 6.1.1 查詢乘客 ----------
class AdminPassengerListView(APIView):
    """GET /api/admin/passengers/ — 乘客清單
    篩選: search (姓名或電話), is_ltc_eligible
    """

    def get(self, request):
        qs = Passengers.objects.select_related('user', 'preferred_driver', 'created_by').all()

        search = request.query_params.get('search', '').strip()
        is_ltc_eligible = request.query_params.get('is_ltc_eligible')

        if search:
            qs = qs.filter(
                Q(passenger_name__icontains=search) |
                Q(user__phone_number__icontains=search)
            )

        if is_ltc_eligible is not None and is_ltc_eligible != '':
            qs = qs.filter(is_ltc_eligible=(is_ltc_eligible.lower() in ('true', '1')))

        qs = qs.order_by('-passenger_id')

        data = []
        for p in qs:
            # Companion info — companions now link to user, not passenger
            primary_companion = None
            if p.user:
                primary_companion = Companions.objects.filter(user=p.user).first()

            # Account status
            account_active = p.user.is_active if p.user else False

            data.append({
                'passenger_id': p.passenger_id,
                'passenger_name': p.passenger_name,
                'phone': p.user.phone_number if p.user else None,
                'id_number': p.id_number,
                'is_ltc_eligible': p.is_ltc_eligible,
                'ltc_subsidy_type': p.ltc_subsidy_type,
                'home_address': p.home_address,
                'preferred_driver_id': p.preferred_driver_id,
                'preferred_driver_name': p.preferred_driver.driver_name if p.preferred_driver else None,
                'notes': p.notes,
                'created_at': p.created_at,
                'created_by_name': '管理員' if p.created_by else None,
                'account_active': account_active,
                'companion_name': primary_companion.name if primary_companion else None,
                'companion_phone': primary_companion.companion_phone_number if primary_companion else None,
            })

        return Response(data)

# ---------- 6.1.3 乘客詳情 ----------
class AdminPassengerDetailView(APIView):
    def get(self, request, passenger_id):
        try:
            p = Passengers.objects.select_related('user', 'preferred_driver', 'created_by').get(passenger_id=passenger_id)
            
            primary_companion = None
            if p.user:
                primary_companion = Companions.objects.filter(user=p.user).first()

            account_active = p.user.is_active if p.user else False

            # Rides stat
            rides_count = Rides.objects.filter(passenger_id=passenger_id).count()
            
            # Subsidized rides stat
            subsidized_rides_count = Rides.objects.filter(passenger_id=passenger_id, is_subsidized=True).count()

            data = {
                'passenger_id': p.passenger_id,
                'passenger_name': p.passenger_name,
                'phone': p.user.phone_number if p.user else None,
                'id_number': p.id_number,
                'is_ltc_eligible': p.is_ltc_eligible,
                'ltc_subsidy_type': p.ltc_subsidy_type,
                'home_address': p.home_address,
                'preferred_driver_id': p.preferred_driver_id,
                'preferred_driver_name': p.preferred_driver.driver_name if p.preferred_driver else None,
                'notes': p.notes,
                'created_at': p.created_at,
                'created_by_id': p.created_by_id,
                'account_active': account_active,
                'companion_name': primary_companion.name if primary_companion else None,
                'companion_phone': primary_companion.companion_phone_number if primary_companion else None,
                'rides_count': rides_count,
                'subsidized_rides_count': subsidized_rides_count,
            }
            return Response(data)
        except Passengers.DoesNotExist:
            return Response({'error': 'Passenger not found'}, status=http_status.HTTP_404_NOT_FOUND)

# ---------- 6.1.2 新增乘客 ----------
class AdminPassengerCreateView(APIView):
    def post(self, request):
        data = request.data
        phone_number = data.get('phone')

        if not data.get('passenger_name') or not phone_number:
            return Response({'error': 'Name and phone are required'}, status=http_status.HTTP_400_BAD_REQUEST)

        # Check if phone exists
        if Users.objects.filter(phone_number=phone_number).exists():
            return Response({'error': 'Phone number already registered'}, status=http_status.HTTP_400_BAD_REQUEST)

        now = timezone.now()
        creator = Users.objects.filter(user_role='admin').first()

        # Create user
        user = Users.objects.create(
            phone_number=phone_number,
            password_hash='123456', # Default password for new users inserted from admin
            user_role='member',
            created_at=now,
            updated_at=now
        )

        p = Passengers.objects.create(
            user=user,
            passenger_name=data.get('passenger_name'),
            id_number=data.get('id_number', ''),
            is_ltc_eligible=bool(data.get('is_ltc_eligible')),
            ltc_subsidy_type=data.get('ltc_subsidy_type', 'none'),
            care_level=str(data.get('care_level', '')),
            need_stair=bool(data.get('need_stair')),
            home_address=data.get('home_address', ''),
            preferred_driver_id=data.get('preferred_driver_id') or None,
            notes=data.get('notes', ''),
            created_by=creator,
            created_at=now,
            updated_at=now
        )

        if data.get('companion_name') or data.get('companion_phone'):
            Companions.objects.create(
                user=user,
                name=data.get('companion_name', ''),
                companion_phone_number=data.get('companion_phone', ''),
            )

        return Response({'status': 'success', 'passenger_id': p.passenger_id})

# ---------- 6.1.3 修改乘客 ----------
class AdminPassengerUpdateView(APIView):
    def patch(self, request, passenger_id):
        try:
            p = Passengers.objects.select_related('user').get(passenger_id=passenger_id)
            data = request.data

            if 'passenger_name' in data:
                p.passenger_name = data['passenger_name']
            if 'phone' in data and p.user:
                # Check duplication
                new_phone = data['phone']
                if new_phone != p.user.phone_number and Users.objects.filter(phone_number=new_phone).exists():
                    return Response({'error': 'Phone number already in use'}, status=http_status.HTTP_400_BAD_REQUEST)
                p.user.phone_number = new_phone
                p.user.save()
                
            if 'id_number' in data:
                p.id_number = data['id_number']

            # --- Scenario 6: 追蹤長照資格異動 ---
            ltc_changed = False
            old_ltc = p.is_ltc_eligible
            if 'is_ltc_eligible' in data:
                new_ltc = bool(data['is_ltc_eligible'])
                if old_ltc != new_ltc:
                    ltc_changed = True
                p.is_ltc_eligible = new_ltc

            if 'ltc_subsidy_type' in data:
                p.ltc_subsidy_type = data['ltc_subsidy_type']
            if 'care_level' in data:
                p.care_level = str(data['care_level'])
            if 'home_address' in data:
                p.home_address = data['home_address']
            if 'preferred_driver_id' in data:
                p.preferred_driver_id = data['preferred_driver_id'] or None
            if 'need_stair' in data:
                p.need_stair = bool(data['need_stair'])
            if 'notes' in data:
                p.notes = data['notes']

            p.updated_at = timezone.now()
            p.save()

            # Companion
            if 'companion_name' in data or 'companion_phone' in data:
                comp = None
                if p.user:
                    comp = Companions.objects.filter(user=p.user).first()
                
                if comp:
                    if 'companion_name' in data:
                        comp.name = data['companion_name']
                    if 'companion_phone' in data:
                        comp.companion_phone_number = data['companion_phone']
                    comp.save()
                else:
                    if (data.get('companion_name') or data.get('companion_phone')) and p.user:
                        Companions.objects.create(
                            user=p.user,
                            name=data.get('companion_name', ''),
                            companion_phone_number=data.get('companion_phone', ''),
                        )

            # Scenario 6: 寫入長照異動紀錄 (DEACTIVATED)
            # if ltc_changed:
            #     from reservation.models import PassengerAuditLogs
            #     PassengerAuditLogs.objects.create(
            #         passenger=p,
            #         action_type='ltc_eligibility_change',
            #         changed_fields={
            #             'is_ltc_eligible': {
            #                 'old': old_ltc,
            #                 'new': bool(data['is_ltc_eligible'])
            #             }
            #         },
            #         action_by=getattr(request, 'user', None) if request.user.is_authenticated else None
            #     )

            return Response({'status': 'success'})
        except Passengers.DoesNotExist:
            return Response({'error': 'Passenger not found'}, status=http_status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=http_status.HTTP_500_INTERNAL_SERVER_ERROR)

# ---------- 6.1.3 搭乘紀錄查詢 (Scenario 5) ----------
class AdminPassengerRidesView(APIView):
    def get(self, request, passenger_id):
        try:
            rides = Rides.objects.select_related('driver').filter(
                passenger_id=passenger_id
            ).order_by('-ride_date')
            data = []
            for r in rides:
                # 由於模型只有 ride_date (DateTimeField)，我們從中提取時間
                ride_time_str = r.ride_date.strftime('%H:%M') if r.ride_date else None
                data.append({
                    'ride_id': r.ride_id,
                    'ride_date': r.ride_date.strftime('%Y-%m-%d') if r.ride_date else None,
                    'ride_time': ride_time_str,
                    'pickup_address': r.pickup_address,
                    'dropoff_address': r.dropoff_address,
                    'is_subsidized': r.is_subsidized,
                    'status': r.status,
                    'driver_name': r.driver.driver_name if r.driver else None,
                    'ride_purpose': r.ride_purpose,
                })
            return Response(data)
        except Exception as e:
            return Response({'error': str(e)}, status=http_status.HTTP_500_INTERNAL_SERVER_ERROR)

# ---------- 6.1.3 異動紀錄查詢 (Scenario 6) ----------
class AdminPassengerAuditLogsView(APIView):
    def get(self, request, passenger_id):
        try:
            logs = (
                PassengerAuditLogs.objects
                .filter(passenger_id=passenger_id)
                .select_related('action_by')
                .order_by('-created_at')
            )
            data = [
                {
                    'log_id': log.log_id,
                    'action_type': log.action_type,
                    'changed_fields': log.changed_fields,
                    'created_at': log.created_at,
                    'action_by': log.action_by.user_name if log.action_by else 'admin',
                }
                for log in logs
            ]
            return Response(data, status=http_status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=http_status.HTTP_500_INTERNAL_SERVER_ERROR)


# ---------- 6.1.3 停用/啟用帳號 ----------
class AdminPassengerToggleStatusView(APIView):
    def post(self, request, passenger_id):
        try:
            p = Passengers.objects.select_related('user').get(passenger_id=passenger_id)
            if not p.user:
                return Response({'error': 'Passenger has no base user account'}, status=http_status.HTTP_400_BAD_REQUEST)

            if not p.user.is_active:
                p.user.is_active = True
                status_msg = 'activated'
            else:
                p.user.is_active = False
                status_msg = 'disabled'

            p.user.save()
            return Response({'status': 'success', 'account_status': status_msg})
        except Passengers.DoesNotExist:
            return Response({'error': 'Passenger not found'}, status=http_status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'error': str(e)}, status=http_status.HTTP_500_INTERNAL_SERVER_ERROR)

# ==========================================
# 8. 統計分析 API
# ==========================================
class AdminDestinationAnalysisView(APIView):
    def get(self, request):
        analysis_data = (
            Rides.objects.filter(status='completed')
            .values('dropoff_address', 'ride_purpose')
            .annotate(total_trips=Count('ride_id'))
            .order_by('-total_trips', 'dropoff_address')
        )

        return Response(
            [
                {
                    'location': item.get('dropoff_address') or '未提供目的地',
                    'purpose': item.get('ride_purpose') or 'non_medical',
                    'trips': int(item.get('total_trips', 0)),
                    'hourly_data': [],
                }
                for item in analysis_data
            ],
            status=http_status.HTTP_200_OK,
        )


class AdminFrequentRoutesView(APIView):
    def get(self, request):
        stats = (
            FrequentLocations.objects
            .values('address', 'name')
            .annotate(trips=Count('location_id'))
            .order_by('-trips', 'address')
        )

        return Response(
            {
                'frequent_pickups': [
                    {
                        'address': item.get('address') or 'N/A',
                        'name': item.get('name') or 'Other',
                        'trips': int(item.get('trips') or 0),
                    }
                    for item in stats
                ],
                'total_all': FrequentLocations.objects.count(),
            },
            status=http_status.HTTP_200_OK,
        )


class RegionalAnalysisView(APIView):
    def get(self, request):
        stats = (
            Districts.objects.annotate(
                total_orders=Count('teams__rides'),
                completed_orders=Count(
                    'teams__rides',
                    filter=Q(teams__rides__status='completed'),
                ),
                canceled_orders=Count(
                    'teams__rides',
                    filter=Q(teams__rides__status='cancelled'),
                ),
                pending_orders=Count(
                    'teams__rides',
                    filter=Q(teams__rides__status__in=['pending', 'scheduled']),
                ),
            )
            .values(
                'district_id',
                'district_name',
                'total_orders',
                'completed_orders',
                'canceled_orders',
                'pending_orders',
            )
            .order_by('-total_orders', 'district_id')
        )

        results = []
        for item in stats:
            total = int(item.get('total_orders') or 0)
            completed = int(item.get('completed_orders') or 0)
            canceled = int(item.get('canceled_orders') or 0)
            pending = int(item.get('pending_orders') or 0)

            results.append({
                'district_id': item['district_id'],
                'district_name': item['district_name'],
                'total_orders': total,
                'completed_orders': completed,
                'canceled_orders': canceled,
                'pending_orders': pending,
                'completion_rate': round((completed / total) * 100, 1) if total else 0,
            })

        return Response(results, status=http_status.HTTP_200_OK)


class RideFlowAnalysisView(APIView):
    def get(self, request):
        return Response([], status=http_status.HTTP_200_OK)



def value_added_stats(request):
    try:
        # 1. Calculate Core Metrics
        # Aggregate total revenue and order count to minimize database hits
        stats_data = BuyRecord.objects.aggregate(
            total_rev=Coalesce(Sum('total_price'), 0, output_field=DecimalField()),
            total_cnt=Count('buy_record_id')
        )
        
        total_orders = stats_data['total_cnt']
        total_revenue = stats_data['total_rev']

        # 2. Logistics & Order Status Processing
        # Group data by order_status to show progress in frontend bars
        shipping_status_raw = list(
            BuyRecord.objects.values('order_status')
            .annotate(count=Count('buy_record_id'))
        )

        # Calculate Fulfillment Rate
        # We exclude orders that are not successful (Pending, Cancelled, or Failed)
        completed_orders = 0
        # Added 'Failed' and '失敗' to ensure accuracy
        excluded_statuses = [
            'Pending', 'Cancelled', 'Canceled', 'Failed', 
            '待付款', '已取消', '失敗'
        ]
        
        for item in shipping_status_raw:
            if item['order_status'] not in excluded_statuses:
                completed_orders += item['count']
        
        fulfillment_rate = (completed_orders / total_orders * 100) if total_orders > 0 else 0

        # 3. Top Selling Products
        # Retrieve the top 5 products based on total quantity sold
        top_records = BuyRecord.objects.values('product_id').annotate(
            total_sold=Coalesce(Sum('amount'), 0, output_field=DecimalField())
        ).order_by('-total_sold')[:10]
        
        formatted_products = []
        for record in top_records:
            try:
                product = Products.objects.get(product_id=record['product_id'])
                formatted_products.append({
                    "product_name": product.product_name,
                    "total_sold": float(record['total_sold'])
                })
            except Products.DoesNotExist:
                # Silently skip if the product ID no longer exists in the Products table
                continue

        # 4. Wishlist Trends
        # Fetch top 3 items customers are wishing for
        top_wishes_query = WishItems.objects.all().order_by('-wish_count')[:3]
        
        formatted_wishes = [
            {
                "wish_name": wish.wish_title, 
                "wish_count": wish.wish_count
            } for wish in top_wishes_query
        ]

        # 5. Final JSON Response
        return JsonResponse({
            "stats": {
                "totalRevenue": f"NT$ {float(total_revenue):,}",
                "orderCount": total_orders,
                "fulfillmentRate": round(fulfillment_rate, 1),
                "pendingWishes": WishItems.objects.count()
            },
            "shippingStatus": shipping_status_raw,
            "topProducts": formatted_products,
            "topWishes": formatted_wishes
        })

    except Exception as e:
        # Provide the error message for debugging purposes
        return JsonResponse({"error_message": str(e)}, status=500)


def value_added_stats(request):
    try:
        stats_data = BuyRecord.objects.aggregate(
            total_rev=Coalesce(Sum('total_price'), 0, output_field=DecimalField()),
            total_cnt=Count('buy_record_id')
        )
        total_orders = stats_data['total_cnt']
        total_revenue = stats_data['total_rev']

        shipping_status_raw = list(
            BuyRecord.objects.values('order_status')
            .annotate(count=Count('buy_record_id'))
        )
        completed_statuses = {'completed', 'shipped', '已完成', '已出貨'}
        completed_orders = sum(
            item['count']
            for item in shipping_status_raw
            if item.get('order_status') in completed_statuses
        )
        fulfillment_rate = (completed_orders / total_orders * 100) if total_orders > 0 else 0

        top_records = (
            BuyRecord.objects.values('product_id')
            .annotate(total_sold=Coalesce(Sum('amount'), 0, output_field=DecimalField()))
            .order_by('-total_sold')[:10]
        )
        formatted_products = []
        for record in top_records:
            try:
                product = Products.objects.get(product_id=record['product_id'])
                formatted_products.append({
                    'product_name': product.product_name,
                    'total_sold': float(record['total_sold']),
                })
            except Products.DoesNotExist:
                continue

        formatted_wishes = [
            {
                'wish_name': wish.wish_title,
                'wish_count': wish.wish_count or 0,
            }
            for wish in WishItems.objects.all().order_by('-wish_count')[:3]
        ]

        subsidy_counts = {'general': 0, 'middle_low_income': 0, 'low_income': 0, 'none': 0}
        subsidy_aliases = {
            '一般身分': 'general',
            '一般': 'general',
            '一般戶': 'general',
            '中低收入戶': 'middle_low_income',
            '低收入戶': 'low_income',
        }
        for passenger in Passengers.objects.all():
            subsidy = (passenger.ltc_subsidy_type or 'none').strip()
            subsidy = subsidy_aliases.get(subsidy, subsidy)
            if subsidy not in subsidy_counts:
                subsidy = 'none'
            subsidy_counts[subsidy] += 1

        passenger_stats = []
        for subsidy, count in subsidy_counts.items():
            if count == 0:
                continue
            top_product = (
                BuyRecord.objects
                .filter(passenger__ltc_subsidy_type__in=[subsidy])
                .values('product__product_name')
                .annotate(cnt=Count('buy_record_id'))
                .order_by('-cnt')
                .first()
            )
            passenger_stats.append({
                'type': subsidy,
                'count': count,
                'top_product': top_product['product__product_name'] if top_product else 'N/A',
            })

        missing_opportunities = [
            {
                'name': wish.wish_title,
                'wish_count': wish.wish_count or 0,
            }
            for wish in WishItems.objects.filter(
                preferred_product_id__isnull=True
            ).order_by('-wish_count')[:3]
        ]

        top_repurchased = []
        for product in Products.objects.all():
            total_users = (
                BuyRecord.objects
                .filter(product=product)
                .values('passenger_id')
                .distinct()
                .count()
            )
            if total_users == 0:
                continue

            repeat_users = (
                BuyRecord.objects
                .filter(product=product)
                .values('passenger_id')
                .annotate(order_count=Count('buy_record_id'))
                .filter(order_count__gt=1)
                .count()
            )
            avg_cycle = (
                BuyRecord.objects
                .filter(product=product, actual_cycle_days__isnull=False)
                .aggregate(avg_cycle=Avg('actual_cycle_days'))
                .get('avg_cycle')
            )
            top_repurchased.append({
                'product_name': product.product_name,
                'rate': round((repeat_users / total_users) * 100, 1),
                'avg_cycle': round(avg_cycle or 0, 1),
            })
        top_repurchased = sorted(
            top_repurchased,
            key=lambda item: item['rate'],
            reverse=True
        )[:3]

        return JsonResponse({
            'stats': {
                'totalRevenue': float(total_revenue),
                'orderCount': total_orders,
                'fulfillmentRate': round(fulfillment_rate, 1),
                'pendingWishes': WishItems.objects.count(),
            },
            'shippingStatus': shipping_status_raw,
            'topProducts': formatted_products,
            'topWishes': formatted_wishes,
            'passengerStats': passenger_stats,
            'missingOpportunities': missing_opportunities,
            'topRepurchased': top_repurchased,
        })
    except Exception as e:
        return JsonResponse({'error_message': str(e)}, status=500)


def team_analytics(request):
    try:
        year = request.GET.get('year')
        month = request.GET.get('month')

        filters = {}
        if year and year != 'all':
            filters['created_at__year'] = year
        if month and month != 'all':
            filters['created_at__month'] = month

        results = []
        teams = Teams.objects.all()
        for team in teams:
            drivers_in_team = Drivers.objects.filter(team=team)
            team_rides = Rides.objects.filter(driver__team=team, **filters)
            team_assignments = RideAssignments.objects.filter(driver__team=team, **filters)

            driver_list = []
            for driver in drivers_in_team:
                driver_rides = team_rides.filter(driver=driver)
                driver_list.append({
                    'driver_id': driver.driver_id,
                    'driver_name': driver.driver_name,
                    'total_orders': driver_rides.count(),
                    'completed_orders': driver_rides.filter(status='completed').count(),
                    'rejected_orders': team_assignments.filter(driver=driver, status='rejected').count(),
                    'gender': getattr(driver, 'gender', 'male'),
                    'has_stair_climber': getattr(driver, 'has_stair_climber', False),
                    'is_team_leader': getattr(driver, 'is_team_leader', False),
                })

            total_orders = team_rides.count()
            completed_orders = team_rides.filter(status='completed').count()
            rejected_orders = team_assignments.filter(status='rejected').count()
            driver_count = drivers_in_team.count()

            results.append({
                'team_id': team.team_id,
                'team_code': team.team_code,
                'driver_count': driver_count,
                'total_orders': total_orders,
                'completed_orders': completed_orders,
                'rejected_orders': rejected_orders,
                'avg_load': round(total_orders / driver_count, 1) if driver_count > 0 else 0,
                'completion_rate': round((completed_orders / total_orders) * 100, 1) if total_orders > 0 else 0,
                'drivers': driver_list,
            })
        return JsonResponse(results, safe=False)
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)


# ==========================================
# 數據組未來新增的 API 放在這裡
# ==========================================


from reservation.models import Products, BuyRecord, WishItems
from reservation.serializers import ProductSerializer, BuyRecordSerializer, WishItemSerializer

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Products.objects.all()
    serializer_class = ProductSerializer
    permission_classes = [permissions.AllowAny]

class NotificationViewSet(viewsets.ModelViewSet):
    queryset = Notifications.objects.all().order_by('-created_at')
    serializer_class = NotificationSerializer
    permission_classes = [permissions.AllowAny]

class BuyRecordViewSet(viewsets.ModelViewSet):
    queryset = BuyRecord.objects.all()
    serializer_class = BuyRecordSerializer
    permission_classes = [permissions.AllowAny]
    
    # 💡 1. 處理「下單後」增加商品的累計數量
    def perform_create(self, serializer):
        instance = serializer.save()
        product = instance.product
        if product:
            product.current_quantity += instance.amount
            product.save()

    # 💡 2. 處理「取消訂單(刪除)後」扣除商品的累計數量
    def perform_destroy(self, instance):
        product = instance.product
        amount = instance.amount
        instance.delete()  # 先執行刪除
        if product:
            product.current_quantity -= amount
            product.save()

    # 💡 3. 解決你之前 PATCH 報 400 的問題 (允許局部更新狀態)
    def partial_update(self, request, *args, **kwargs):
        kwargs['partial'] = True
        return super().partial_update(request, *args, **kwargs)

class WishItemViewSet(viewsets.ModelViewSet):
    queryset = WishItems.objects.all()
    serializer_class = WishItemSerializer

    def create(self, request, *args, **kwargs):
        # 取得前端傳來的商品名稱
        wish_title = request.data.get('wish_title', '').strip()
        
        if not wish_title:
            return Response({"error": "商品名稱不能為空"}, status=http_status.HTTP_400_BAD_REQUEST)

        # 💡 核心邏輯：檢查資料庫是否已有「同名」商品（不分大小寫）
        existing_wish = WishItems.objects.filter(wish_title__iexact=wish_title).first()

        if existing_wish:
            # 如果已有相同商品，將許願次數 +1，並儲存
            existing_wish.wish_count = (existing_wish.wish_count or 1) + 1
            existing_wish.save()
            
            # 回傳 200 OK 而不是 201 Created，代表這是一次更新
            serializer = self.get_serializer(existing_wish)
            return Response(serializer.data, status=http_status.HTTP_200_OK)

        # 如果是新商品，執行原本的建立邏輯 (wish_count 預設為 1)
        return super().create(request, *args, **kwargs)

