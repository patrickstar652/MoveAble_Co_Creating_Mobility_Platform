# ==========================================
# 司機組 — 司機/組長相關 API
# ==========================================
from rest_framework import generics, status as http_status, permissions
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from django.db import transaction
from django.db.models import Q, Exists, OuterRef, Prefetch, Max
from datetime import timedelta
import re
import random
from datetime import datetime
from reservation.models import Drivers, Rides, Notifications, DriverStatus, RideAssignments, Teams, Districts, Passengers, RideCompanions, Users
from reservation.serializers import (
    DriverStatusSerializer,
    RideAssignmentSerializer,
    point_to_coords,
)


def normalize_identifier_text(value):
    return re.sub(r'\s+', '', str(value or '')).strip()


def generate_verification_code():
    """生成 4 位數驗證碼"""
    return "".join([str(random.randint(0, 9)) for _ in range(4)])


def get_district_code_prefix(district):
    if not district:
        return ''
    return normalize_identifier_text(district.district_name)


def normalize_location_text(value):
    return str(value or '').replace('臺', '台').replace(' ', '').strip()


def extract_administrative_division(text):
    normalized_text = normalize_location_text(text)
    if not normalized_text:
        return None

    matches = re.findall(r'[\u4e00-\u9fff]{1,4}[區市鎮鄉]', normalized_text)
    if not matches:
        return None

    for suffix in ('區', '鎮', '鄉', '市'):
        filtered = [match for match in matches if match.endswith(suffix)]
        if filtered:
            return filtered[-1]

    return matches[-1]


def split_district_aliases(raw_name):
    if not raw_name:
        return []

    normalized = str(raw_name).strip()
    if '-' in normalized:
        normalized = normalized.split('-', 1)[1].strip()

    parts = re.split(r'[\\/、,，]+', normalized)
    return [part for part in parts if part and part.strip()]


def normalize_district_name(raw_name):
    tokens = get_district_match_tokens(raw_name)
    return tokens[0] if tokens else None


def get_district_match_tokens(raw_name):
    tokens = []

    for part in split_district_aliases(raw_name):
        extracted = extract_administrative_division(part)
        normalized = extracted or normalize_location_text(part)
        if not normalized:
            continue

        normalized = normalize_location_text(normalized)
        tokens.append(normalized)

        if normalized.startswith('台'):
            tokens.append('臺' + normalized[1:])
        elif normalized.startswith('臺'):
            tokens.append('台' + normalized[1:])

    return list(dict.fromkeys(token for token in tokens if token))


def extract_district_from_address(address):
    return extract_administrative_division(address)


def address_matches_district(address, raw_district_name):
    address_district = extract_district_from_address(address)
    if not address_district:
        return False

    return address_district in get_district_match_tokens(raw_district_name)


def debug_team_dispatch_context(leader, district_name, candidate_rides, matched_rides):
    leader_district = None
    if leader.team and leader.team.district:
        leader_district = get_district_match_tokens(leader.team.district.district_name)

    print(
        "[MATCH DEBUG][team_dispatch] "
        f"leader_id={leader.driver_id} "
        f"leader_name={leader.driver_name!r} "
        f"leader_team_id={leader.team_id} "
        f"leader_district={leader_district!r} "
        f"normalized_district={district_name!r} "
        f"candidate_ride_count={len(candidate_rides)} "
        f"matched_ride_count={len(matched_rides)}"
    )

    for ride in candidate_rides:
        passenger = getattr(ride, 'passenger', None)
        home_address = passenger.home_address if passenger else None
        extracted = extract_district_from_address(home_address)
        is_match = ride in matched_rides
        print(
            "[MATCH DEBUG][team_dispatch][ride] "
            f"ride_id={ride.ride_id} "
            f"passenger_id={getattr(passenger, 'passenger_id', None)} "
            f"passenger_name={getattr(passenger, 'passenger_name', None)!r} "
            f"preferred_driver_id={getattr(passenger, 'preferred_driver_id', None)} "
            f"ride_team_id={ride.team_id} "
            f"status={ride.status!r} "
            f"home_address={home_address!r} "
            f"extracted_district={extracted!r} "
            f"is_match={is_match}"
        )


LEADER_CLAIM_ASSIGNMENT_TYPE = 'leader_claim'


def resolve_team_dispatch_type(ride):
    if ride.ride_type == 'return':
        return 'return_trip'
    if ride.passenger and ride.passenger.preferred_driver_id is not None:
        return 'team_assist'
    return 'new_match'


def is_cross_team_assignment_allowed(assign_type):
    return assign_type == 'return_trip'


def validate_team_dispatch_target_driver(leader, target_driver, assign_type):
    if (
        leader.team_id
        and target_driver.team_id != leader.team_id
        and not is_cross_team_assignment_allowed(assign_type)
    ):
        return '只能指派給同小組司機'
    return None


def can_reassign_pending_return_trip(assign_type, active_assignment):
    return (
        assign_type == 'return_trip'
        and active_assignment is not None
        and active_assignment.assignment_type == 'return_trip'
        and active_assignment.status == 'pending'
    )


def is_duplicate_pending_return_trip_assignment(assign_type, active_assignment, target_driver_id):
    return (
        can_reassign_pending_return_trip(assign_type, active_assignment)
        and str(active_assignment.driver_id) == str(target_driver_id)
    )


def should_auto_accept_team_dispatch(assign_type):
    return assign_type in {'new_match', 'team_assist', 'return_trip'}


def apply_team_dispatch_assignment_to_ride(ride, target_driver, leader, assignment_status):
    ride.driver = target_driver
    ride.team = target_driver.team or leader.team
    ride.status = 'scheduled' if assignment_status == 'accepted' else 'pending'
    ride.assigned_driver_at = timezone.now() if assignment_status == 'accepted' else None
    
    # 指派成功時生成驗證碼
    if ride.status == 'scheduled' and not ride.verification_code:
        ride.verification_code = generate_verification_code()
        
    ride.save(update_fields=['driver', 'team', 'status', 'assigned_driver_at', 'verification_code'])


def normalize_bool(value):
    if isinstance(value, bool):
        return value
    if isinstance(value, (int, float)):
        return value == 1
    if isinstance(value, str):
        return value.strip().lower() in {'1', 'true', 't', 'yes', 'y'}
    return False


def get_active_driver_assignment_subquery():
    return RideAssignments.objects.filter(
        ride=OuterRef('pk'),
        status__in=['pending', 'accepted'],
    ).exclude(assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE)


def get_candidate_team_ids_for_ride(ride, fallback_team=None):
    passenger = getattr(ride, 'passenger', None)
    home_address = getattr(passenger, 'home_address', None)

    matched_district_ids = []
    if home_address:
        for district in Districts.objects.all():
            if address_matches_district(home_address, district.district_name):
                matched_district_ids.append(district.district_id)

    if matched_district_ids:
        return list(
            Drivers.objects.filter(
                is_team_leader=True,
                team_id__isnull=False,
                team__district_id__in=matched_district_ids,
            )
            .values_list('team_id', flat=True)
            .distinct()
        )

    if not fallback_team or not fallback_team.district_id:
        return []

    return list(
        Drivers.objects.filter(
            is_team_leader=True,
            team_id__isnull=False,
            team__district_id=fallback_team.district_id,
        )
        .values_list('team_id', flat=True)
        .distinct()
    )


def get_related_go_ride(return_ride):
    if not return_ride or return_ride.ride_type != 'return':
        return None

    qs = Rides.objects.filter(
        passenger_id=return_ride.passenger_id,
        ride_type='go',
        ride_date__lte=return_ride.ride_date,
    )

    if return_ride.team_id:
        qs = qs.filter(team_id=return_ride.team_id)
    if return_ride.pickup_address and return_ride.dropoff_address:
        qs = qs.filter(
            pickup_address=return_ride.dropoff_address,
            dropoff_address=return_ride.pickup_address,
        )

    return qs.select_related('driver').order_by('-ride_date').first()


def with_ride_companions(queryset):
    return queryset.prefetch_related(
        Prefetch(
            'ridecompanions_set',
            queryset=RideCompanions.objects.select_related('companion'),
        )
    )


def get_primary_companion_data(ride):
    companion = ride.companion
    if not companion:
        return {
            'companion_id': None,
            'companion_name': None,
            'companion_phone': None,
        }

    return {
        'companion_id': companion.companion_id,
        'companion_name': companion.name,
        'companion_phone': companion.companion_phone_number,
    }


def to_current_timezone(value):
    if value is None:
        return None
    if timezone.is_aware(value):
        return timezone.localtime(value, timezone.get_default_timezone())
    return timezone.make_aware(value, timezone.get_default_timezone())


# ==========================================
# 3. 司機行事曆 (§3.5 行程管理改造)
# ==========================================
class DriverOrdersView(APIView):
    """GET /api/driver-orders/?driver_id=&tab=upcoming|history|all
    支援 tab 篩選：
      - upcoming (預設)：ride_date >= 現在，排序 ASC
      - history：ride_date < 現在 或 status=completed/cancelled，排序 DESC
      - all：全部（向下相容舊行為）
    額外回傳 KPI 統計數據。
    """

    def get(self, request):
        driver_id = request.query_params.get('driver_id')
        if not driver_id:
            return Response({'error': '請提供 driver_id 參數'}, status=400)

        tab = request.query_params.get('tab', 'all')  # 預設 all 保持向下相容
        now = timezone.now()
        today = timezone.localdate()

        base_qs = with_ride_companions(
            Rides.objects.filter(
                driver_id=driver_id,
            ).select_related(
                'passenger', 'passenger__user', 
                'parent_ride', 'parent_ride__driver'
            ).defer(
                'pickup_location', 'dropoff_location'
            )
        )

        if tab == 'upcoming':
            rides = base_qs.filter(
                status__in=['pending', 'scheduled', 'en_route', 'arrived', 'in_progress'],
                ride_date__date__gte=today,
            ).order_by('ride_date')
        elif tab == 'history':
            rides = base_qs.filter(
                Q(status__in=['completed', 'cancelled']) | Q(ride_date__lt=now)
            ).order_by('-ride_date')
        else:
            # all — 保持原邏輯向下相容
            rides = base_qs.filter(
                status__in=['pending', 'scheduled', 'en_route', 'arrived', 'in_progress', 'completed']
            )

        events = []
        for ride in rides:
            start_time = to_current_timezone(ride.ride_date)
            end_time = start_time + timedelta(hours=2)

            passenger_name = ride.passenger.passenger_name if ride.passenger else "未知乘客"
            passenger_phone = (
                ride.passenger.user.phone_number
                if ride.passenger and ride.passenger.user
                else None
            )

            companion_data = get_primary_companion_data(ride)
            events.append({
                'id': ride.ride_id,
                'title': f'{passenger_name} - {ride.pickup_address}',
                'start': start_time,
                'end': end_time,
                'status': ride.status,
                'pickup': ride.pickup_address,
                'dropoff': ride.dropoff_address,
                'color': '#10b981' if ride.status == 'completed' else '#3b82f6',
                'ride_purpose': ride.ride_purpose,
                'note': ride.note,
                'need_stair': ride.need_stair,
                **companion_data,
                'is_subsidized': ride.is_subsidized,
                'assigned_driver_at': ride.assigned_driver_at,
                'passenger_name': passenger_name,
                'passenger_phone': passenger_phone,
                'pickup_description': ride.pickup_description,
                'dropoff_description': ride.dropoff_description,
                'completed_at': ride.completed_at,
                'ride_type': ride.ride_type,
                'team_id': ride.team_id,
                'verification_code': ride.verification_code,
                'driver_plate': ride.driver.plate_number if ride.driver else None,
                'passenger_home_address': ride.passenger.home_address if ride.passenger else None,
                'passenger_health_condition': None,
                'created_at': ride.created_at,
                'departure_at': ride.departure_at,
                'estimated_arrival_at': ride.estimated_arrival_at,
                # -- Return trip outbound driver info --
                'go_trip_driver_id': ride.parent_ride.driver.driver_id if (ride.ride_type == 'return' and ride.parent_ride and ride.parent_ride.driver) else None,
                'go_trip_driver_name': ride.parent_ride.driver.driver_name if (ride.ride_type == 'return' and ride.parent_ride and ride.parent_ride.driver) else None,
            })

        # ---- KPI 統計 (§3.5 — 400×13 趟 KPI) ----
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if now.month == 12:
            month_end = now.replace(year=now.year + 1, month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        else:
            month_end = now.replace(month=now.month + 1, day=1, hour=0, minute=0, second=0, microsecond=0)

        completed_rides_qs = Rides.objects.filter(
            driver_id=driver_id,
            status='completed',
        ).exclude(ride_type='return')

        completed_this_month = completed_rides_qs.filter(
            ride_date__gte=month_start,
            ride_date__lt=month_end,
        ).count()

        total_completed = completed_rides_qs.count()

        kpi = {
            'completed_this_month': completed_this_month,
            'monthly_target': 13,
            'total_completed': total_completed,
            'total_target': 400,
            'total_progress_pct': round(total_completed / 400 * 100, 1) if 400 > 0 else 0,
            'monthly_progress_pct': round(completed_this_month / 13 * 100, 1) if 13 > 0 else 0,
        }

        return Response({
            'events': events,
            'kpi': kpi,
        })


# ==========================================
# 3.1 司機出發 (行程開始)
# ==========================================
class RideStartView(APIView):
    """POST /api/rides/<ride_id>/start/
    司機按下出發按鈕，將狀態更新為 en_route，記錄出發時間。
    可選接收 estimated_minutes 來計算預計到達時間。
    """

    def post(self, request, ride_id):
        try:
            ride = Rides.objects.select_related('passenger', 'passenger__user', 'driver', 'driver__user').get(ride_id=ride_id)
        except Rides.DoesNotExist:
            return Response({'error': '找不到此行程'}, status=404)

        if ride.status not in ('scheduled', 'pending'):
            return Response(
                {'error': f'行程狀態為 {ride.status}，無法執行出發操作'},
                status=http_status.HTTP_400_BAD_REQUEST,
            )

        # 行程若不是當日行程，不可出發
        today = timezone.localtime().date()
        if ride.ride_date.date() != today:
             return Response(
                {'error': f'此行程日期為 {ride.ride_date.strftime("%Y-%m-%d")}，非今日行程，無法執行出發操作'},
                status=http_status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()
        ride.status = 'en_route'
        ride.departure_at = now
        ride.updated_at = now

        # 計算預計到達時間（前端可傳入 estimated_minutes，否則預設 30 分鐘）
        estimated_minutes = request.data.get('estimated_minutes')
        if estimated_minutes:
            try:
                ride.estimated_arrival_at = now + timedelta(minutes=int(estimated_minutes))
            except (TypeError, ValueError):
                ride.estimated_arrival_at = now + timedelta(minutes=30)
        else:
            ride.estimated_arrival_at = now + timedelta(minutes=30)

        ride.save(update_fields=['status', 'departure_at', 'estimated_arrival_at', 'updated_at'])

        # Store Driver's location
        lat = request.data.get('latitude')
        lng = request.data.get('longitude')
        if lat and lng and ride.driver:
            from django.contrib.gis.geos import Point
            try:
                point = Point(float(lng), float(lat), srid=4326)
                DriverStatus.objects.update_or_create(
                    driver=ride.driver,
                    defaults={
                        'current_location': point,
                        'is_online': True,
                        'updated_at': now
                    }
                )
            except (ValueError, TypeError) as e:
                pass

        # 發送通知給乘客
        if ride.passenger and ride.passenger.user:
            try:
                driver_name = ride.driver.driver_name if ride.driver else '司機'
                eta_str = ride.estimated_arrival_at.strftime('%H:%M') if ride.estimated_arrival_at else '約30分鐘後'
                Notifications.objects.create(
                    user=ride.passenger.user,
                    type='driver_departed',
                    title='🚗 司機已出發',
                    message=f'{driver_name} 已於 {now.strftime("%H:%M")} 出發前往您的上車地點，預計 {eta_str} 抵達。',
                    metadata={
                        'ride_id': ride.ride_id,
                        'departure_at': now.isoformat(),
                        'estimated_arrival_at': ride.estimated_arrival_at.isoformat() if ride.estimated_arrival_at else None,
                    },
                    is_read=False,
                    created_at=now,
                )
            except Exception as e:
                print(f'[RideStartView] Notification error: {e}')

        return Response({
            'ride_id': ride.ride_id,
            'status': ride.status,
            'departure_at': ride.departure_at,
            'estimated_arrival_at': ride.estimated_arrival_at,
            'message': '已成功出發',
        })


# ==========================================
# 3.2 司機行程完成
# ==========================================
class RideCompleteView(APIView):
    """POST /api/rides/<ride_id>/complete/
    司機按下行程完成按鈕。
    如果是去程，會通知乘客可以預約回程。
    """

    def post(self, request, ride_id):
        try:
            ride = Rides.objects.select_related('passenger', 'passenger__user', 'driver').get(ride_id=ride_id)
        except Rides.DoesNotExist:
            return Response({'error': '找不到此行程'}, status=404)

        if ride.status in ('completed', 'cancelled', 'abandoned'):
            return Response(
                {'error': f'行程狀態為 {ride.status}，無法完成'},
                status=http_status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()
        ride.status = 'completed'
        ride.completed_at = now
        ride.updated_at = now
        ride.save(update_fields=['status', 'completed_at', 'updated_at'])

        # 發送通知給乘客
        if ride.passenger and ride.passenger.user:
            try:
                is_go_trip = ride.ride_type == 'go'
                if is_go_trip:
                    Notifications.objects.create(
                        user=ride.passenger.user,
                        type='ride_completed_return_available',
                        title='✅ 去程已完成，是否需要回程？',
                        message='您的去程行程已順利完成。如果需要回程服務，請點擊預約回程。',
                        metadata={
                            'ride_id': ride.ride_id,
                            'ride_type': 'go',
                            'can_book_return': True,
                            'pickup_address': ride.dropoff_address,
                            'dropoff_address': ride.pickup_address,
                        },
                        is_read=False,
                        created_at=now,
                    )
                else:
                    Notifications.objects.create(
                        user=ride.passenger.user,
                        type='ride_completed',
                        title='✅ 行程已完成',
                        message='您的行程已順利完成，感謝您的搭乘！',
                        metadata={'ride_id': ride.ride_id},
                        is_read=False,
                        created_at=now,
                    )
            except Exception as e:
                print(f'[RideCompleteView] Notification error: {e}')

        return Response({
            'ride_id': ride.ride_id,
            'status': ride.status,
            'completed_at': ride.completed_at,
            'message': '行程已完成',
            'is_go_trip': ride.ride_type == 'go',
        })


# ==========================================
# 4. 調度中心 (組長搶單 — 使用 ride_assignments)
# ==========================================
class TeamDispatchView(APIView):
    """GET: 列出待搶/待派訂單 | PATCH: 組長搶單/派單"""

    def get(self, request):
        current_driver_id = request.query_params.get('driver_id')

        if not current_driver_id:
            return Response({'error': 'Missing driver_id'}, status=400)

        try:
            leader = Drivers.objects.get(driver_id=current_driver_id)
            if not leader.is_team_leader:
                return Response({'error': '權限不足：您不是組長'}, status=403)

            if leader.team_id:
                team_members = Drivers.objects.filter(team_id=leader.team_id)
            else:
                team_members = Drivers.objects.filter(driver_id=leader.driver_id)

            member_ids = [m.driver_id for m in team_members]

            # ----- 共用：排除已有待回覆/已接受「司機派遣」的行程 -----
            active_driver_assignment_sub = get_active_driver_assignment_subquery()
            any_team_claim_sub = RideAssignments.objects.filter(
                ride=OuterRef('pk'),
                assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                status='accepted',
            )
            any_team_claim_history_sub = RideAssignments.objects.filter(
                ride=OuterRef('pk'),
                assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
            )
            current_team_claim_sub = RideAssignments.objects.filter(
                ride=OuterRef('pk'),
                team_id=leader.team_id,
                assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                status='accepted',
            )
            released_to_matching_sub = RideAssignments.objects.filter(
                ride=OuterRef('pk'),
                assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                status='rejected',
            )
            released_by_current_team_sub = RideAssignments.objects.filter(
                ride=OuterRef('pk'),
                team_id=leader.team_id,
                assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                status='rejected',
            )

            common_select = ['driver', 'passenger', 'passenger__user', 'passenger__preferred_driver']

            # ----- 分流 -----
            # 1. 搶單（new_match）：preferred_driver 為 NULL、team 為 NULL
            #    以乘客 home_address 比對組長所在行政區
            district_name = None
            if leader.team and leader.team.district_id:
                try:
                    district_name = normalize_district_name(
                        Districts.objects.get(
                        district_id=leader.team.district_id
                    ).district_name
                    )
                except Districts.DoesNotExist:
                    pass

            if district_name:
                candidate_grab_rides = with_ride_companions(
                    Rides.objects.filter(status='pending')
                    .exclude(ride_type='return')
                    .exclude(Exists(active_driver_assignment_sub))
                    .exclude(Exists(any_team_claim_sub))
                    .exclude(Exists(released_by_current_team_sub))
                    .annotate(has_matching_release=Exists(released_to_matching_sub))
                    .select_related(*common_select)
                    .defer('pickup_location', 'dropoff_location')
                )

                # ----- [MODIFIED] 分流核心邏輯 -----
                # 1. 屬於本組的單 (直接派)：已在小組名下 OR 指定司機是本組組員
                from django.db.models import Q
                is_team_targeted_q = Q(team_id=leader.team_id) | Q(passenger__preferred_driver__team_id=leader.team_id)

                # 2. 媒合單 (需拿單)：排除掉屬於本組的單，且符合行政區
                grab_rides = [
                    ride
                    for ride in candidate_grab_rides
                    if ride.passenger
                    and address_matches_district(
                        ride.passenger.home_address,
                        district_name,
                    )
                    and not (
                        (ride.team_id == leader.team_id) or 
                        (ride.passenger.preferred_driver and ride.passenger.preferred_driver.team_id == leader.team_id)
                    )
                ]
                debug_team_dispatch_context(
                    leader,
                    district_name,
                    list(candidate_grab_rides),
                    grab_rides,
                )
            else:
                grab_rides = []
                print(
                    "[MATCH DEBUG][team_dispatch] "
                    f"leader_id={leader.driver_id} no_leader_district_found"
                )

            claimed_grab_rides = [] # 這裡保持空，因為 Grab 的單我們會直接放在 Grab 清單中處理

            if leader.team_id:
                return_rides = with_ride_companions(
                    Rides.objects.filter(
                        status='pending',
                        ride_type='return',
                        team_id=leader.team_id,
                    )
                    .select_related(*common_select)
                    .defer('pickup_location', 'dropoff_location')
                )
            else:
                return_rides = Rides.objects.none()

            # 2. 待重新指派（team_assist）：ride.team = 組長小組，preferred_driver 已拒單
            rejected_sub = RideAssignments.objects.filter(
                ride=OuterRef('pk'),
                status='rejected',
            )
            # 2. 待重新指派/小組訂單（team_assist）：
            # 包括：(1) 已在組下但被拒絕 (2) 指定給組員但尚未處理的單
            reassign_rides = with_ride_companions(
                Rides.objects.filter(
                    status='pending'
                ).filter(
                    Q(team_id=leader.team_id) | 
                    Q(passenger__preferred_driver__team_id=leader.team_id)
                )
                .exclude(Exists(active_driver_assignment_sub)) # 排除已經派出去且有司機正在處理的
                .exclude(Exists(released_by_current_team_sub)) # 排除本組已經釋出的
                .select_related(*common_select)
                .defer('pickup_location', 'dropoff_location')
            )

            def serialize_rides(rides, order_type):
                result = []

                for ride in rides:
                    companion_data = get_primary_companion_data(ride)
                    pickup_lat, pickup_lng = point_to_coords(ride.pickup_location)
                    district_team_ids = (
                        get_candidate_team_ids_for_ride(ride, leader.team)
                        if order_type == 'new_match'
                        else []
                    )
                    p_name = ride.passenger.passenger_name if ride.passenger else "未知乘客"
                    p_phone = (
                        ride.passenger.user.phone_number
                        if ride.passenger and ride.passenger.user
                        else None
                    )
                    current_driver_pk = ride.driver.driver_id if ride.driver else None
                    is_assigned_to_leader = (current_driver_pk == leader.driver_id)
                    is_claimed_by_current_team = (
                        order_type == 'new_match'
                        and leader.team_id is not None
                        and ride.team_id == leader.team_id
                        and RideAssignments.objects.filter(
                            ride=ride,
                            team_id=leader.team_id,
                            assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                            status='accepted',
                        ).exists()
                    )
                    released_team_count = (
                        RideAssignments.objects.filter(
                            ride=ride,
                            assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                            status='rejected',
                            team_id__in=district_team_ids,
                        )
                        .values('team_id')
                        .distinct()
                        .count()
                        if district_team_ids else 0
                    )

                    # 查詢此行程已有的 assignment 記錄
                    assignment_logs = list(
                        RideAssignments.objects.filter(ride=ride)
                        .values('assignment_id', 'driver_id', 'driver__driver_name', 'status', 'assignment_type', 'created_at', 'rejection_reason')
                    )

                    order_data = {
                        'id': ride.ride_id,
                        'order_type': order_type,
                        'date': timezone.localtime(ride.ride_date, timezone.get_default_timezone()).date() if ride.ride_date else None,
                        'time': timezone.localtime(ride.ride_date, timezone.get_default_timezone()).time() if ride.ride_date else None,
                        'created_at': timezone.localtime(ride.created_at, timezone.get_default_timezone()) if ride.created_at else None,
                        'pickup': ride.pickup_address,
                        'pickup_lat': pickup_lat,
                        'pickup_lng': pickup_lng,
                        'dropoff': ride.dropoff_address,
                        'passenger': p_name,
                        'passenger_phone': p_phone,
                        'status': ride.status,
                        'current_driver_id': current_driver_pk,
                        'assigned_to': (
                            f"司機 #{current_driver_pk} {'(我)' if is_assigned_to_leader else ''}"
                            if current_driver_pk
                            else "本組已拿單，待分配"
                            if is_claimed_by_current_team
                            else "待組長拿單"
                        ),
                        'ride_purpose': ride.ride_purpose,
                        'note': ride.note,
                        'need_stair': ride.need_stair,
                        **companion_data,
                        'is_subsidized': ride.is_subsidized,
                        'pickup_description': ride.pickup_description,
                        'dropoff_description': ride.dropoff_description,
                        'assignment_logs': assignment_logs,
                        'dispatch_stage': (
                            'claimed' if is_claimed_by_current_team else 'available'
                        ),
                        'verification_code': ride.verification_code,
                        'driver_plate': ride.driver.plate_number if ride.driver else None,
                        'is_claimed_by_current_team': is_claimed_by_current_team,
                        'can_claim': order_type == 'new_match' and not is_claimed_by_current_team,
                        'can_assign': order_type != 'new_match' or is_claimed_by_current_team,
                        'can_release': (
                            (
                                order_type == 'new_match'
                                and is_claimed_by_current_team
                            )
                            or order_type == 'team_assist'
                        ) and ride.assigned_driver_at is None,
                        'released_team_count': released_team_count,
                        'district_team_count': len(district_team_ids),
                    }

                    if order_type == 'return_trip':
                        go_ride = get_related_go_ride(ride)
                        go_driver = go_ride.driver if go_ride else None
                        order_data['go_trip_driver_id'] = (
                            go_driver.driver_id if go_driver else ride.driver_id
                        )
                        order_data['go_trip_driver_name'] = (
                            go_driver.driver_name if go_driver else (
                                ride.driver.driver_name if ride.driver else None
                            )
                        )

                    # 多回傳原指定司機資訊 (適用於所有訂單類型)
                    if ride.passenger and ride.passenger.preferred_driver:
                        pref = ride.passenger.preferred_driver
                        order_data['preferred_driver_name'] = pref.driver_name
                        order_data['preferred_driver_id'] = pref.driver_id

                    result.append(order_data)
                return result

            grab_orders = (
                serialize_rides(claimed_grab_rides, 'new_match')
                + serialize_rides(grab_rides, 'new_match')
            )
            reassign_orders = serialize_rides(reassign_rides, 'team_assist')
            return_orders = serialize_rides(return_rides, 'return_trip')

            # ----- 取得所有待派訂單涉及日期的組員行程 -----
            # 收集所有待派訂單的乘車日期
            all_orders = grab_orders + reassign_orders + return_orders
            relevant_dates = set()
            try:
                today = timezone.localtime().date()
            except Exception:
                today = timezone.now().date()
            relevant_dates.add(today)  # 至少包含今日

            for order_data in all_orders:
                order_date = order_data.get('date')
                if order_date:
                    if isinstance(order_date, str):
                        try:
                            from datetime import date as date_type
                            order_date = date_type.fromisoformat(order_date)
                        except (ValueError, TypeError):
                            continue
                    relevant_dates.add(order_date)

            relevant_rides = Rides.objects.filter(
                driver_id__in=member_ids,
                ride_date__date__in=list(relevant_dates),
                status__in=['scheduled', 'in_progress', 'completed']
            ).select_related('passenger')

            # 按 (driver_id, date) 分組
            from collections import defaultdict
            driver_schedules_by_date = defaultdict(lambda: defaultdict(list))
            for tr in relevant_rides:
                ride_dt = tr.ride_date if timezone.is_aware(tr.ride_date) else timezone.make_aware(tr.ride_date)
                local_time = timezone.localtime(ride_dt)
                ride_date_str = local_time.date().isoformat()
                end_time = local_time + timedelta(hours=2)  # 預設行程為兩小時供參考
                ride_entry = {
                    'id': tr.ride_id,
                    'time': local_time.strftime('%H:%M'),
                    'end_time': end_time.strftime('%H:%M'),
                    'pickup_district': tr.pickup_address[:3] if tr.pickup_address else "未知",
                    'dropoff_district': tr.dropoff_address[:3] if tr.dropoff_address else "未知",
                    'passenger': tr.passenger.passenger_name if tr.passenger else "未知",
                    'pickup': tr.pickup_address,
                    'dropoff': tr.dropoff_address,
                    'status': tr.status,
                }
                driver_schedules_by_date[tr.driver_id][ride_date_str].append(ride_entry)

            # 排序每個日期的行程
            for m_id in driver_schedules_by_date:
                for date_str in driver_schedules_by_date[m_id]:
                    driver_schedules_by_date[m_id][date_str].sort(key=lambda x: x['time'])

            # 向下相容：today_rides 仍保留今日的資料
            today_str = today.isoformat()

            # ----- 組員狀態 -----
            members_data = []
            for member in team_members:
                try:
                    ds = DriverStatus.objects.get(driver_id=member.driver_id)
                    member_status = 'online' if ds.is_online else 'offline'
                except DriverStatus.DoesNotExist:
                    member_status = 'offline'

                status_emoji = "🟢" if member_status == 'online' else "⚪"
                member_all_dates = dict(driver_schedules_by_date.get(member.driver_id, {}))
                today_rides_list = member_all_dates.get(today_str, [])
                members_data.append({
                    'id': member.driver_id,
                    'name': f"{status_emoji} {member.driver_name} {'(組長)' if member.is_team_leader else ''}",
                    'raw_name': member.driver_name,
                    'is_leader': member.is_team_leader,
                    'status': member_status,
                    'has_stair_climber': normalize_bool(member.has_stair_climber),
                    'notes': member.notes or '',
                    'today_rides': today_rides_list,
                    'today_trip_count': len(today_rides_list),
                    'rides_by_date': member_all_dates,
                })

            return Response({
                'is_leader': True,
                'team_id': leader.team_id,
                'grab_orders': grab_orders,
                'reassign_orders': reassign_orders,
                'return_orders': return_orders,
                # 保留 orders 方便向下相容
                'orders': grab_orders + reassign_orders + return_orders,
                'members': members_data,
            })

        except Drivers.DoesNotExist:
            return Response({'error': 'Driver not found'}, status=404)

    # PATCH — 搶單/派單 (建立 ride_assignment 記錄)
    def patch(self, request):
        ride_id = request.data.get('ride_id')
        target_driver_id = request.data.get('driver_id')
        leader_driver_id = request.data.get('leader_id')  # 搶單的組長 ID
        action = (request.data.get('action') or '').strip()

        if not ride_id or not leader_driver_id:
            return Response({'error': '缺少參數'}, status=400)

        try:
            with transaction.atomic():
                leader = Drivers.objects.select_related('team').get(driver_id=leader_driver_id)
                if not leader.is_team_leader:
                    return Response({'error': '權限不足：您不是組長'}, status=403)

                ride = (
                    Rides.objects.select_for_update()
                    .get(ride_id=ride_id)
                )
                base_assign_type = resolve_team_dispatch_type(ride)
                has_matching_release_history = RideAssignments.objects.filter(
                    ride=ride,
                    assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                ).exists()
                assign_type = (
                    'new_match'
                    if has_matching_release_history and base_assign_type == 'team_assist'
                    else base_assign_type
                )
                active_claim = RideAssignments.objects.filter(
                    ride=ride,
                    team_id=leader.team_id,
                    assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                    status='accepted',
                ).order_by('-created_at').first()
                active_claim_by_other_team = RideAssignments.objects.filter(
                    ride=ride,
                    assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                    status='accepted',
                ).exclude(team_id=leader.team_id).exists()
                active_driver_assignment = RideAssignments.objects.filter(
                    ride=ride,
                    status__in=['pending', 'accepted'],
                ).exclude(assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE).order_by('-created_at').first()
                active_driver_assignment_exists = active_driver_assignment is not None

                if not action:
                    # 如果這筆單已經指定給本組成員，則視同已拿下，可以直接指派
                    is_natively_ours = (
                        ride.team_id == leader.team_id or 
                        (ride.passenger and ride.passenger.preferred_driver and ride.passenger.preferred_driver.team_id == leader.team_id)
                    )

                    if assign_type == 'new_match' and not active_claim and not is_natively_ours:
                        action = 'claim'
                    else:
                        action = (
                            'self_assign'
                            if str(target_driver_id) == str(leader_driver_id)
                            else 'assign'
                        )

                if action == 'claim':
                    if assign_type != 'new_match':
                        return Response({'error': '此訂單不需要先拿單'}, status=400)
                    if not leader.team_id:
                        return Response({'error': '組長尚未加入小組，無法拿單'}, status=400)
                    if ride.status != 'pending':
                        return Response({'error': '此訂單目前不可拿單'}, status=409)
                    if active_claim_by_other_team:
                        return Response({'error': '此訂單已被其他小組拿下'}, status=409)
                    if active_claim:
                        return Response({'error': '此訂單已由您的小組拿下'}, status=409)
                    if RideAssignments.objects.filter(
                        ride=ride,
                        team_id=leader.team_id,
                        assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                        status='rejected',
                    ).exists():
                        return Response({'error': '您的小組已釋出過此訂單，請交由其他小組處理'}, status=409)
                    if active_driver_assignment_exists:
                        return Response({'error': '此行程已有待回覆或已接受的派遣'}, status=409)

                    claim_assignment = RideAssignments.objects.create(
                        ride=ride,
                        driver=leader,
                        team_id=leader.team_id,
                        assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                        status='accepted',
                        created_at=timezone.now(),
                        responded_at=timezone.now(),
                    )
                    ride.team = leader.team
                    ride.driver = None
                    ride.status = 'pending'
                    ride.assigned_driver_at = None
                    ride.save(update_fields=['team', 'driver', 'status', 'assigned_driver_at'])

                    return Response({
                        'status': 'success',
                        'message': '已由您的小組拿下訂單，請決定派給組員或自己接單',
                        'assignment_id': claim_assignment.assignment_id,
                    })

                if not target_driver_id:
                    return Response({'error': '缺少指派司機'}, status=400)

                target_driver = Drivers.objects.select_related('team', 'user').get(driver_id=target_driver_id)
                target_driver_error = validate_team_dispatch_target_driver(
                    leader,
                    target_driver,
                    assign_type,
                )
                if target_driver_error:
                    return Response({'error': target_driver_error}, status=403)

                # 設備驗證：需要爬梯機的乘客 -> 沒有爬梯機的司機 (阻擋)
                if ride.need_stair and not target_driver.has_stair_climber:
                    return Response({'error': '指派失敗：乘客需要爬梯機，但該司機未配備爬梯機設備'}, status=400)

                if assign_type == 'new_match':
                    is_natively_ours = (
                        ride.team_id == leader.team_id or 
                        (ride.passenger and ride.passenger.preferred_driver and ride.passenger.preferred_driver.team_id == leader.team_id)
                    )
                    if not is_natively_ours and (not active_claim or ride.team_id != leader.team_id):
                        return Response({'error': '請先由組長拿下這筆訂單'}, status=409)

                if is_duplicate_pending_return_trip_assignment(
                    assign_type,
                    active_driver_assignment,
                    target_driver_id,
                ):
                    active_driver_assignment.status = 'accepted'
                    active_driver_assignment.responded_at = timezone.now()
                    active_driver_assignment.save(
                        update_fields=['status', 'responded_at']
                    )
                    apply_team_dispatch_assignment_to_ride(
                        ride,
                        target_driver,
                        leader,
                        'accepted',
                    )
                    return Response({
                        'status': 'success',
                        'message': '回程訂單已成功指派司機',
                        'assignment_id': active_driver_assignment.assignment_id,
                    })

                if (
                    active_driver_assignment_exists
                    and not can_reassign_pending_return_trip(assign_type, active_driver_assignment)
                ):
                    return Response({'error': '此行程已有待回覆或已接受的派遣'}, status=409)

                if can_reassign_pending_return_trip(assign_type, active_driver_assignment):
                    active_driver_assignment.status = 'rejected'
                    active_driver_assignment.responded_at = timezone.now()
                    active_driver_assignment.rejection_reason = 'leader_reassign'
                    active_driver_assignment.save(
                        update_fields=['status', 'responded_at', 'rejection_reason']
                    )

                is_self_assign = action == 'self_assign' or str(target_driver_id) == str(leader_driver_id)
                auto_accept_assignment = should_auto_accept_team_dispatch(assign_type)
                assignment_status = 'accepted' if (is_self_assign or auto_accept_assignment) else 'pending'
                assignment_responded_at = timezone.now() if assignment_status == 'accepted' else None

                assignment = RideAssignments.objects.create(
                    ride=ride,
                    driver=target_driver,
                    team_id=target_driver.team_id,
                    assignment_type=assign_type,
                    status=assignment_status,
                    created_at=timezone.now(),
                    responded_at=assignment_responded_at,
                )

                apply_team_dispatch_assignment_to_ride(
                    ride,
                    target_driver,
                    leader,
                    assignment_status,
                )

                if (
                    assignment_status == 'accepted'
                    and assign_type == 'new_match'
                    and ride.passenger
                    and ride.passenger.preferred_driver_id is None
                ):
                    ride.passenger.preferred_driver = target_driver
                    ride.passenger.save(update_fields=['preferred_driver'])

                try:
                    if not is_self_assign and target_driver.user_id:
                        Notifications.objects.create(
                            user_id=target_driver.user_id,
                            type='dr_assigned',
                            title='您有一筆新的回程行程' if assign_type == 'return_trip' else '您有一筆新的行程 (組長指派)',
                            message=f"行程已加入您的行事曆：{ride.ride_date}",
                            metadata={'ride_id': ride.ride_id},
                            is_read=False,
                            created_at=timezone.now(),
                        )
                        print(f"🔔 已發送派單通知給司機 (Driver ID: {target_driver.driver_id})")
                except Exception as e:
                    print(f'⚠️ 司機通知建立失敗: {e}')

                # --- 新增：發送通知給乘客 ---
                try:
                    if ride.passenger and ride.passenger.user_id:
                        Notifications.objects.create(
                            user_id=ride.passenger.user_id,
                            type='driver_assigned',
                            title='已為您指派司機',
                            message=f'組長已為您的行程 #{ride.ride_id} 指派司機：{target_driver.driver_name}',
                            metadata={'ride_id': ride.ride_id},
                            is_read=False,
                            created_at=timezone.now(),
                        )
                        print(f"🔔 已發送指派通知給乘客 (User ID: {ride.passenger.user_id})")
                except Exception as e:
                    print(f'⚠️ 乘客通知建立失敗: {e}')

                return Response({
                    'status': 'success',
                    'message': '組長已自行接單' if is_self_assign else '已成功指派司機',
                    'assignment_id': assignment.assignment_id,
                })

        except Rides.DoesNotExist:
            return Response({'error': '行程不存在'}, status=404)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)


# ==========================================
# 4.1 派遣紀錄 CRUD (§3.1)
# ==========================================
class RideAssignmentListCreateView(APIView):
    """GET /api/ride-assignments/ — 查看派遣紀錄
       POST /api/ride-assignments/ — 手動建立派遣紀錄
    """

    def get(self, request):
        """查詢派遣紀錄，支援 ?ride_id=, ?driver_id=, ?team_id= 篩選"""
        qs = RideAssignments.objects.select_related('ride', 'driver', 'team').all()

        ride_id = request.query_params.get('ride_id')
        driver_id = request.query_params.get('driver_id')
        team_id = request.query_params.get('team_id')
        assignment_status = request.query_params.get('status')

        if ride_id:
            qs = qs.filter(ride_id=ride_id)
        if driver_id:
            qs = qs.filter(driver_id=driver_id)
        if team_id:
            qs = qs.filter(team_id=team_id)
        if assignment_status:
            qs = qs.filter(status=assignment_status)

        qs = qs.order_by('-created_at')

        data = []
        for a in qs:
            data.append({
                'assignment_id': a.assignment_id,
                'ride_id': a.ride_id,
                'driver_id': a.driver_id,
                'driver_name': a.driver.driver_name if a.driver else None,
                'team_id': a.team_id,
                'assignment_type': a.assignment_type,
                'priority_level': a.priority_level,
                'status': a.status,
                'created_at': a.created_at,
                'responded_at': a.responded_at,
            })

        return Response(data)

    def post(self, request):
        """手動建立派遣紀錄"""
        serializer = RideAssignmentSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(created_at=timezone.now())
            return Response(serializer.data, status=http_status.HTTP_201_CREATED)
        return Response(serializer.errors, status=http_status.HTTP_400_BAD_REQUEST)


# ==========================================
# 5. 司機狀態更新
# ==========================================
class DriverStatusUpdateView(generics.RetrieveUpdateAPIView):
    queryset = DriverStatus.objects.all()
    serializer_class = DriverStatusSerializer
    lookup_field = 'driver_id'

    def get_object(self):
        driver_id = self.kwargs.get(self.lookup_field)
        obj, created = DriverStatus.objects.get_or_create(
            driver_id=driver_id,
            defaults={'is_online': True}
        )
        return obj


# ==========================================
# 7. 取得司機列表 API
# ==========================================
class DriverListView(generics.ListAPIView):
    def get(self, request):
        leader_id = request.query_params.get('leader_id')

        queryset = Drivers.objects.select_related('user')

        if leader_id:
            try:
                leader = Drivers.objects.get(driver_id=leader_id)
                if leader.team_id:
                    queryset = queryset.filter(team_id=leader.team_id)
                else:
                    queryset = queryset.filter(driver_id=leader_id)
            except Drivers.DoesNotExist:
                return Response({'error': 'Leader ID not found'}, status=404)

        drivers = list(queryset.all())
        driver_ids = [driver.driver_id for driver in drivers]
        passengers_by_driver = {driver_id: [] for driver_id in driver_ids}

        if driver_ids:
            team_passengers = (
                Passengers.objects.filter(preferred_driver_id__in=driver_ids)
                .select_related('user')
                .order_by('passenger_name')
            )
            for passenger in team_passengers:
                passengers_by_driver.setdefault(passenger.preferred_driver_id, []).append({
                    'passenger_id': passenger.passenger_id,
                    'passenger_name': passenger.passenger_name,
                    'phone': passenger.user.phone_number if passenger.user else None,
                    'home_address': passenger.home_address,
                })

        data = []
        for driver in drivers:
            display_name = driver.driver_name or "未知司機"
            driver_passengers = passengers_by_driver.get(driver.driver_id, [])

            data.append({
                "id": driver.driver_id,
                "username": display_name,
                "name": f"{display_name} (ID: {driver.driver_id})",
                "team_id": driver.team_id,
                "passenger_count": len(driver_passengers),
                "passengers": driver_passengers,
            })

        return Response(data)


# ==========================================
# 8. 司機接單 (§3.3)
# ==========================================
class RideAcceptView(APIView):
    """POST /api/rides/<ride_id>/accept/ — 司機接單"""

    def post(self, request, ride_id):
        driver_id = request.data.get('driver_id')
        if not driver_id:
            return Response({'error': '缺少 driver_id'}, status=400)

        try:
            ride = Rides.objects.get(ride_id=ride_id)
            driver = Drivers.objects.select_related('user').get(driver_id=driver_id)
        except Rides.DoesNotExist:
            return Response({'error': '行程不存在'}, status=404)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        if RideAssignments.objects.filter(
            ride=ride,
            status='accepted',
        ).exclude(
            assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE
        ).exclude(driver=driver).exists():
            return Response({'error': '此行程已由其他司機接單'}, status=409)

        pending_assignment = (
            RideAssignments.objects.filter(
                ride=ride,
                driver=driver,
                status='pending',
            )
            .order_by('-created_at')
            .first()
        )

        if pending_assignment:
            pending_assignment.status = 'accepted'
            pending_assignment.responded_at = timezone.now()
            pending_assignment.save(update_fields=['status', 'responded_at'])
            assignment_type = pending_assignment.assignment_type
        else:
            fallback_assignment = RideAssignments.objects.create(
                ride=ride,
                driver=driver,
                team_id=driver.team_id,
                assignment_type='accept',
                status='accepted',
                created_at=timezone.now(),
                responded_at=timezone.now(),
            )
            assignment_type = fallback_assignment.assignment_type

        # 更新行程：確認司機、記錄接單時間
        ride.driver = driver
        ride.status = 'scheduled'
        ride.assigned_driver_at = timezone.now()
        ride.save(update_fields=['driver', 'status', 'assigned_driver_at'])

        if (
            assignment_type == 'new_match'
            and ride.passenger
            and ride.passenger.preferred_driver_id is None
        ):
            ride.passenger.preferred_driver = driver
            ride.passenger.save(update_fields=['preferred_driver'])

        # 發送通知給乘客帳號 (User 帳號)
        try:
            if ride.passenger and ride.passenger.user_id:
                Notifications.objects.create(
                    user_id=ride.passenger.user_id,
                    type='driver_assigned',
                    title='司機已接單',
                    message=f'司機 {driver.driver_name} 已接受您的行程，車牌：{driver.plate_number}',
                    metadata={'ride_id': ride.ride_id},
                    is_read=False,
                    created_at=timezone.now(),
                )
                print(f"🔔 已發送接單通知給乘客帳號 (User ID: {ride.passenger.user_id})")
        except Exception as e:
            print(f'⚠️ 乘客通知建立失敗: {e}')

        print(f"✅ 司機 {driver.driver_name} (ID:{driver.driver_id}) 接單：行程 #{ride.ride_id}")
        return Response({'status': 'success', 'message': '接單成功'})


# ==========================================
# 9. 司機拒單 (§3.3)
# ==========================================
class RideRejectView(APIView):
    """POST /api/rides/<ride_id>/reject/ — 司機不接，通知組長"""

    def post(self, request, ride_id):
        return Response({
            'error': '司機目前不允許自行拒絕訂單。',
            'detail': '全部訂單改由組長統一指派與取消。若有接單困難，請聯繫您的組長。'
        }, status=403)

# ==========================================
# 10. 組長釋出訂單 (§3.1)
# ==========================================
class TeamDispatchReleaseView(APIView):
    """POST /api/team-dispatch/release/ — 組長釋出已搶但無司機可派的訂單"""

    def post(self, request):
        ride_id = request.data.get('ride_id')
        leader_id = request.data.get('leader_id')

        if not ride_id or not leader_id:
            return Response({'error': '缺少參數'}, status=400)

        try:
            with transaction.atomic():
                ride = Rides.objects.select_for_update().get(ride_id=ride_id)
                leader = Drivers.objects.select_related('team').get(driver_id=leader_id)

                if not leader.is_team_leader:
                    return Response({'error': '權限不足：您不是組長'}, status=403)

                release_type = resolve_team_dispatch_type(ride)
                if release_type not in ['new_match', 'team_assist']:
                    return Response({'error': '只有媒合服務與小組互助單支援釋出'}, status=400)

                active_claim = RideAssignments.objects.filter(
                    ride=ride,
                    team_id=leader.team_id,
                    assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                    status='accepted',
                ).order_by('-created_at').first()
                is_natively_ours = (
                    ride.team_id == leader.team_id or 
                    (ride.passenger and ride.passenger.preferred_driver and ride.passenger.preferred_driver.team_id == leader.team_id)
                )
                if not is_natively_ours and not active_claim:
                    return Response({'error': '此訂單目前不在您的小組名下'}, status=409)
                
                if release_type == 'new_match' and not active_claim and not is_natively_ours:
                    return Response({'error': '請先由組長拿下這筆訂單後再釋出'}, status=409)
                if ride.assigned_driver_at:
                    return Response({'error': '此訂單已有司機正式接單，無法釋出'}, status=409)

                RideAssignments.objects.filter(
                    ride=ride,
                    team_id=leader.team_id,
                    status__in=['pending', 'accepted'],
                ).update(
                    status='rejected',
                    responded_at=timezone.now(),
                    rejection_reason='team_release',
                )

                current_team_claim_log = RideAssignments.objects.filter(
                    ride=ride,
                    team_id=leader.team_id,
                    assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                ).order_by('-created_at').first()
                if current_team_claim_log:
                    if current_team_claim_log.status != 'rejected':
                        current_team_claim_log.status = 'rejected'
                        current_team_claim_log.responded_at = timezone.now()
                        current_team_claim_log.rejection_reason = 'team_release'
                        current_team_claim_log.save(
                            update_fields=['status', 'responded_at', 'rejection_reason']
                        )
                else:
                    RideAssignments.objects.create(
                        ride=ride,
                        driver=leader,
                        team_id=leader.team_id,
                        assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                        status='rejected',
                        created_at=timezone.now(),
                        responded_at=timezone.now(),
                        rejection_reason='team_release',
                    )

                district_team_ids = get_candidate_team_ids_for_ride(ride, leader.team)
                released_team_count = (
                    RideAssignments.objects.filter(
                        ride=ride,
                        assignment_type=LEADER_CLAIM_ASSIGNMENT_TYPE,
                        status='rejected',
                        team_id__in=district_team_ids,
                    )
                    .values('team_id')
                    .distinct()
                    .count()
                )
                team_count = len(district_team_ids)
                all_teams_released = team_count > 0 and released_team_count >= team_count

                ride.driver = None
                ride.team = None
                ride.assigned_driver_at = None
                ride.status = 'abandoned' if all_teams_released else 'pending'
                ride.save(update_fields=['driver', 'team', 'assigned_driver_at', 'status'])

                # --- 新增連動處理：如果是去程(go)，則自動解除其對應回程(return)的司機/小組指派 ---
                if ride.ride_type == 'go':
                    return_rides = ride.return_rides.all()
                    for r_ride in return_rides:
                        r_ride.driver = None
                        r_ride.team = None
                        r_ride.assigned_driver_at = None
                        r_ride.status = 'pending' # 回程不鎖 abandoned，保留給其他組接
                        r_ride.save(update_fields=['driver', 'team', 'assigned_driver_at', 'status'])
                        
                        # 同步更新回程的 RideAssignments 狀態
                        RideAssignments.objects.filter(
                            ride=r_ride,
                            status='accepted'
                        ).update(
                            status='rejected',
                            rejection_reason='因去程被釋出而自動解除',
                            responded_at=timezone.now()
                        )
                        print(f"🔄 已連動解除回程行程 #{r_ride.ride_id} 的指派 (釋出流程)")

                if all_teams_released:
                    print(f"🔄 訂單 #{ride.ride_id} 已被該行政區所有小組釋出，標記為 abandoned")
                    return Response({
                        'status': 'success',
                        'message': '此行政區所有小組皆已釋出，訂單已標記為 ABANDONED',
                    })

                print(f"🔄 組長 {leader.driver_name} 釋出行程 #{ride.ride_id}，回到其他小組搶單池")
                return Response({
                    'status': 'success',
                    'message': '已釋出訂單，其他小組可繼續搶單',
                })

        except Rides.DoesNotExist:
            return Response({'error': '行程不存在'}, status=404)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)


class DriverSelfRideCreateView(APIView):
    def post(self, request):
        driver_id = request.data.get('driver_id')
        phone = request.data.get('phone', '').strip()
        passenger_name_input = request.data.get('passenger_name', '').strip()
        date = request.data.get('date')
        time_str = request.data.get('time')
        pickup = request.data.get('pickup', '')
        dropoff = request.data.get('dropoff', '')
        pickup_description = request.data.get('pickup_description', '')
        dropoff_description = request.data.get('dropoff_description', '')
        ride_purpose = request.data.get('ride_purpose', 'non_medical')
        note = request.data.get('note', request.data.get('special_demand', request.data.get('notes', '')))
        need_stair = request.data.get('need_stair')

        if not driver_id or not date or not time_str or not pickup or not dropoff:
            return Response({'error': '缺少必填欄位（driver_id, date, time, pickup, dropoff）'}, status=400)

        try:
            driver = Drivers.objects.get(driver_id=driver_id)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        passenger = None
        if phone:
            from reservation.models import Users
            user = Users.objects.filter(phone_number=phone).first()
            if user:
                passenger = Passengers.objects.filter(user=user).first()

            if not passenger:
                passenger = Passengers.objects.create(
                    passenger_name=passenger_name_input or f'乘客({phone})',
                    home_address='',
                    notes=f'由司機 {driver.driver_name} 自拉客建立',
                    created_at=timezone.now(),
                )
        elif passenger_name_input:
            passenger = Passengers.objects.create(
                passenger_name=passenger_name_input,
                home_address='',
                notes=f'由司機 {driver.driver_name} 自拉客建立',
                created_at=timezone.now(),
            )

        from datetime import datetime as dt
        try:
            ride_datetime = timezone.make_aware(
                dt.strptime(f'{date}T{time_str}', '%Y-%m-%dT%H:%M'),
                timezone.get_default_timezone()
            )
        except ValueError:
            return Response({'error': '日期/時間格式不正確'}, status=400)

        ride = Rides.objects.create(
            passenger=passenger,
            driver=driver,
            team=driver.team,
            ride_purpose=ride_purpose,
            ride_date=ride_datetime,
            pickup_address=pickup,
            dropoff_address=dropoff,
            pickup_description=pickup_description or None,
            dropoff_description=dropoff_description or None,
            note=note or None,
            need_stair=need_stair if need_stair is not None else None,
            status='scheduled',
            ride_type='go',
            is_subsidized=False,
            assigned_driver_at=timezone.now(),
            created_at=timezone.now(),
        )

        # 自動建立回程訂單（地址互換，+2hr，team 跟去程同組）
        return_ride = Rides.objects.create(
            passenger=passenger,
            driver=None,
            team=driver.team,
            ride_purpose=ride_purpose,
            ride_date=ride_datetime + timedelta(hours=2),
            pickup_address=dropoff,
            dropoff_address=pickup,
            pickup_description=dropoff_description or None,
            dropoff_description=pickup_description or None,
            note=note or None,
            need_stair=need_stair if need_stair is not None else None,
            status='pending',
            ride_type='return',
            is_subsidized=False,
            created_at=timezone.now(),
        )

        RideAssignments.objects.create(
            ride=ride,
            driver=driver,
            team=driver.team,
            assignment_type='self_sourced',
            status='accepted',
            created_at=timezone.now(),
            responded_at=timezone.now(),
        )

        try:
            if driver.user_id:
                Notifications.objects.create(
                    user=driver.user,
                    type='dr_return_req',
                    title='系統已建立回程任務',
                    message=f'回程行程 #{return_ride.ride_id} 已建立，請留意後續派遣。',
                    metadata={'ride_id': return_ride.ride_id},
                    is_read=False,
                    created_at=timezone.now(),
                )

            if driver.team_id:
                leaders = Drivers.objects.filter(
                    team_id=driver.team_id, is_team_leader=True
                )
                for leader in leaders:
                    if leader.user:
                        Notifications.objects.create(
                            user=leader.user,
                            type='self_sourced',
                            title=f'司機 {driver.driver_name} 自拉客新增行程',
                            message=f'行程 #{ride.ride_id}，乘客：{passenger.passenger_name if passenger else "未知"}，請確認',
                            is_read=False,
                            created_at=timezone.now(),
                        )
        except Exception as e:
            print(f'⚠️ 通知組長失敗（不影響建立）: {e}')

        return Response({
            'status': 'success',
            'message': '自拉客行程已建立，已通知組長',
            'ride_id': ride.ride_id,
            'passenger_id': passenger.passenger_id if passenger else None,
        }, status=http_status.HTTP_201_CREATED)


# ==========================================
# 11. 司機個資維護 (§3.4.2)
# ==========================================
class DriverProfileView(APIView):
    """GET/PUT /api/drivers/<driver_id>/profile/ — 司機個資維護
    
    可編輯欄位：driver_name, plate_number, has_stair_climber, notes
    唯讀欄位：team_id, is_team_leader（不可改組別）
    """

    def get(self, request, driver_id):
        """取得司機個資"""
        try:
            driver = Drivers.objects.select_related('user', 'team').get(driver_id=driver_id)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        team_name = driver.team.team_code if driver.team else None

        return Response({
            'driver_id': driver.driver_id,
            'user_id': driver.user_id,
            'driver_name': driver.driver_name,
            'id_number': driver.id_number,
            'gender': driver.gender,
            'plate_number': driver.plate_number,
            'is_team_leader': driver.is_team_leader,
            'team_id': driver.team_id,
            'team_name': team_name,
            'has_stair_climber': driver.has_stair_climber,
            'notes': driver.notes,
            'license_photo_url': driver.license_photo_url,
            'vehicle_registration_url': driver.vehicle_registration_url,
            'id_card_photo_url': driver.id_card_photo_url,
            'phone_number': driver.user.phone_number if driver.user else None,
        })

    def put(self, request, driver_id):
        """更新司機個資（不可改 team_id / is_team_leader）"""
        try:
            driver = Drivers.objects.get(driver_id=driver_id)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        # 只允許編輯這些欄位
        allowed_fields = ['driver_name', 'plate_number', 'has_stair_climber', 'notes']
        
        for field in allowed_fields:
            if field in request.data:
                setattr(driver, field, request.data[field])

        if 'phone_number' in request.data and driver.user:
            new_phone_number = str(request.data.get('phone_number') or '').strip()
            if not new_phone_number:
                return Response({'error': '????????'}, status=400)

            duplicated_user = Users.objects.filter(phone_number=new_phone_number).exclude(user_id=driver.user_id).exists()
            if duplicated_user:
                return Response({'error': '????????'}, status=400)

            driver.user.phone_number = new_phone_number
            driver.user.save(update_fields=['phone_number'])

        driver.save()

        print(f"✅ 司機 {driver.driver_name} (ID:{driver.driver_id}) 更新了個人資料")
        return Response({'status': 'success', 'message': '個人資料已更新'})


# ==========================================
# 12. 小組設定 CRUD (§6.1)
# ==========================================
class TeamListCreateView(APIView):
    """GET /api/teams/ — 查詢小組列表（支援篩選）
       POST /api/teams/ — 新增小組
    """

    def get(self, request):
        """查詢小組列表，支援 ?district_id=, ?team_code=, ?leader_name= 篩選"""
        qs = Teams.objects.select_related('district').all()

        district_id = request.query_params.get('district_id')
        team_code = request.query_params.get('team_code')
        leader_name = request.query_params.get('leader_name')

        if district_id:
            qs = qs.filter(district_id=district_id)
        if team_code:
            qs = qs.filter(team_code__icontains=team_code)

        # 如果有 leader_name 篩選，先找出符合的 driver，再用 team_id 篩選
        if leader_name:
            leader_team_ids = Drivers.objects.filter(
                is_team_leader=True,
                driver_name__icontains=leader_name,
            ).values_list('team_id', flat=True)
            qs = qs.filter(team_id__in=leader_team_ids)

        qs = qs.order_by('district_id', 'team_code')

        data = []
        for team in qs:
            # 查詢組長
            leader = Drivers.objects.filter(
                team_id=team.team_id, is_team_leader=True
            ).first()

            # 組員數
            member_count = Drivers.objects.filter(team_id=team.team_id).count()

            # 乘客數：此小組所有司機的 preferred_driver 關聯乘客
            team_driver_ids = Drivers.objects.filter(
                team_id=team.team_id
            ).values_list('driver_id', flat=True)
            passenger_count = Passengers.objects.filter(
                preferred_driver_id__in=team_driver_ids
            ).count()

            data.append({
                'team_id': team.team_id,
                'team_code': team.team_code,
                'district_id': team.district_id,
                'district_name': team.district.district_name if team.district else None,
                'district_code': team.district.district_code if team.district else None,
                'leader_id': leader.driver_id if leader else None,
                'leader_name': leader.driver_name if leader else None,
                'member_count': member_count,
                'passenger_count': passenger_count,
                'status': team.status,
            })

        return Response(data)

    def post(self, request):
        """新增小組
        接收：district_id, leader_id, member_ids (list)
        自動產生 team_code = 行政區代碼 + 遞增 A/B/C…
        """
        district_id = request.data.get('district_id')
        leader_id = request.data.get('leader_id')
        member_ids = request.data.get('member_ids', [])

        if not district_id or not leader_id:
            return Response({'error': '缺少必填欄位（district_id, leader_id）'}, status=400)

        # 確保 leader 在 member_ids 中
        try:
            leader_id = int(leader_id)
            member_ids = [int(member_id) for member_id in member_ids]
        except (TypeError, ValueError):
            return Response({'error': 'leader_id / member_ids 格式錯誤'}, status=400)

        member_ids = list(dict.fromkeys(member_ids))

        if leader_id not in member_ids:
            member_ids.insert(0, leader_id)

        if len(member_ids) < 2:
            return Response({
                'status': 'warning',
                'message': '小組人數不足，建議至少 2 人',
            }, status=400)

        if len(member_ids) > 3:
            return Response({'error': '小組最多 3 人（含組長）'}, status=400)

        try:
            district = Districts.objects.get(district_id=district_id)
        except Districts.DoesNotExist:
            return Response({'error': '行政區不存在'}, status=404)

        try:
            leader = Drivers.objects.get(driver_id=leader_id)
        except Drivers.DoesNotExist:
            return Response({'error': '組長司機不存在'}, status=404)

        # 自動產生 team_code：行政區名 + A/B/C…
        if leader.team_id is not None:
            return Response({'error': '組長必須為尚未分組的司機'}, status=400)

        drivers = list(Drivers.objects.filter(driver_id__in=member_ids))
        found_driver_ids = {driver.driver_id for driver in drivers}
        missing_driver_ids = [
            driver_id for driver_id in member_ids if driver_id not in found_driver_ids
        ]
        if missing_driver_ids:
            return Response(
                {'error': f'部分司機不存在：{", ".join(map(str, missing_driver_ids))}'},
                status=404,
            )

        assigned_drivers = [
            driver.driver_name for driver in drivers if driver.team_id is not None
        ]
        if assigned_drivers:
            return Response(
                {'error': f'以下司機已有小組，無法加入新小組：{", ".join(assigned_drivers)}'},
                status=400,
            )

        existing_teams = Teams.objects.filter(district_id=district_id).order_by('team_code')
        existing_count = existing_teams.count()
        # 用 A, B, C… 排列
        suffix = chr(ord('A') + existing_count)
        district_prefix = get_district_code_prefix(district)
        team_code = f"{district_prefix}{suffix}"

        # 建立小組
        next_team_id = (Teams.objects.aggregate(max_team_id=Max('team_id'))['max_team_id'] or 0) + 1
        team = Teams.objects.create(
            team_id=next_team_id,
            team_code=team_code,
            district=district,
            status='active',
            created_at=timezone.now(),
            updated_at=timezone.now(),
        )

        # 更新所有組員的 team_id
        for mid in member_ids:
            try:
                driver = Drivers.objects.get(driver_id=mid)
                driver.team = team
                driver.is_team_leader = (mid == leader_id)
                driver.save()
            except Drivers.DoesNotExist:
                pass

        print(f"✅ 新增小組 {team_code} (ID:{team.team_id})，組長：{leader.driver_name}")
        return Response({
            'status': 'success',
            'message': f'小組 {team_code} 已建立',
            'team_id': team.team_id,
            'team_code': team_code,
        }, status=http_status.HTTP_201_CREATED)


class TeamDetailView(APIView):
    """GET /api/teams/<team_id>/ — 小組詳情（含組員、乘客分配）
       PUT /api/teams/<team_id>/ — 編輯小組（組長/組員異動）
    """

    def get(self, request, team_id):
        """取得小組詳情"""
        try:
            team = Teams.objects.select_related('district').get(team_id=team_id)
        except Teams.DoesNotExist:
            return Response({'error': '小組不存在'}, status=404)

        # 組員列表
        members = Drivers.objects.filter(team_id=team_id).order_by('-is_team_leader', 'driver_name')
        members_data = []
        for m in members:
            # 每位司機對應的乘客數
            pax_count = Passengers.objects.filter(preferred_driver_id=m.driver_id).count()
            members_data.append({
                'driver_id': m.driver_id,
                'driver_name': m.driver_name,
                'is_team_leader': m.is_team_leader,
                'plate_number': m.plate_number,
                'passenger_count': pax_count,
                'over_limit': pax_count > 50,
            })

        # 小組總乘客
        team_driver_ids = [m.driver_id for m in members]
        passengers = Passengers.objects.filter(
            preferred_driver_id__in=team_driver_ids
        ).select_related('user')

        passengers_data = []
        for p in passengers:
            passengers_data.append({
                'passenger_id': p.passenger_id,
                'passenger_name': p.passenger_name,
                'home_address': p.home_address,
                'preferred_driver_id': p.preferred_driver_id,
                'preferred_driver_name': next(
                    (m['driver_name'] for m in members_data if m['driver_id'] == p.preferred_driver_id),
                    None
                ),
                'phone': p.user.phone_number if p.user else None,
            })

        total_passenger_count = len(passengers_data)

        return Response({
            'team_id': team.team_id,
            'team_code': team.team_code,
            'district_id': team.district_id,
            'district_name': team.district.district_name if team.district else None,
            'status': team.status,
            'members': members_data,
            'passengers': passengers_data,
            'total_passenger_count': total_passenger_count,
            'over_team_limit': total_passenger_count > 150,
        })

    def put(self, request, team_id):
        """編輯小組：修改組長/組員"""
        try:
            team = Teams.objects.get(team_id=team_id)
        except Teams.DoesNotExist:
            return Response({'error': '小組不存在'}, status=404)

        new_leader_id = request.data.get('leader_id')
        new_member_ids = request.data.get('member_ids', [])

        if not new_member_ids:
            return Response({'error': '組員列表不可為空'}, status=400)

        # 確保組長在組員列表中
        if new_leader_id and new_leader_id not in new_member_ids:
            new_member_ids.insert(0, new_leader_id)

        # 驗證人數 >= 2
        if len(new_member_ids) < 2:
            return Response({
                'status': 'warning',
                'message': '小組人數不足，建議補充組員或合併小組',
            }, status=400)

        if len(new_member_ids) > 3:
            return Response({'error': '小組最多 3 人（含組長）'}, status=400)

        # 如果變更組長，驗證新組長需為該組現有組員
        if new_leader_id:
            try:
                new_leader = Drivers.objects.get(driver_id=new_leader_id)
            except Drivers.DoesNotExist:
                return Response({'error': '新組長不存在'}, status=404)

        # 先將原本的組員移除（設 team=None, is_team_leader=False）
        old_members = Drivers.objects.filter(team_id=team_id)
        for m in old_members:
            if m.driver_id not in new_member_ids:
                m.team = None
                m.is_team_leader = False
                m.save()

        # 設定新的組員
        for mid in new_member_ids:
            try:
                driver = Drivers.objects.get(driver_id=mid)
                driver.team = team
                driver.is_team_leader = (mid == new_leader_id) if new_leader_id else driver.is_team_leader
                driver.save()
            except Drivers.DoesNotExist:
                pass

        team.updated_at = timezone.now()
        team.save()

        print(f"✅ 小組 {team.team_code} (ID:{team.team_id}) 已更新")
        return Response({'status': 'success', 'message': f'小組 {team.team_code} 已更新'})


# ==========================================
# 13. 行政區管理 (§6.3 — GET/POST)
# ==========================================
class DistrictListView(APIView):
    """GET /api/districts/ — 行政區列表（含小組數量）
       POST /api/districts/ — 新增行政區
    """

    def get(self, request):
        """查詢行政區列表，支援 ?city_id= 篩選"""
        qs = Districts.objects.select_related('city').order_by('city_id', 'district_name')

        city_id = request.query_params.get('city_id')
        if city_id:
            qs = qs.filter(city_id=city_id)

        data = []
        for d in qs:
            team_count = Teams.objects.filter(district_id=d.district_id).count()
            data.append({
                'district_id': d.district_id,
                'district_name': d.district_name,
                'district_code': d.district_code,
                'city_id': d.city_id,
                'city_name': d.city.city_name if d.city else None,
                'team_count': team_count,
                'created_at': d.created_at,
            })
        return Response(data)

    def post(self, request):
        """新增行政區

        接收欄位：
          - city_id (必填)
          - district_name (必填)
        """
        from reservation.models import Cities

        city_id = request.data.get('city_id')
        district_name = request.data.get('district_name', '').strip()
        district_code = normalize_identifier_text(request.data.get('district_code'))
        if not district_name:
            return Response({'error': '缺少必填欄位（district_name）'}, status=400)

        city = None
        if city_id not in (None, ''):
            try:
                city = Cities.objects.get(city_id=city_id)
            except Cities.DoesNotExist:
                return Response({'error': '城市不存在'}, status=404)

        duplicate_qs = Districts.objects.filter(district_name=district_name)
        if city:
            duplicate_qs = duplicate_qs.filter(city_id=city.city_id)
        else:
            duplicate_qs = duplicate_qs.filter(city__isnull=True)

        if duplicate_qs.exists():
            city_label = city.city_name if city else '未指定城市'
            return Response({'error': f'{city_label} 已存在行政區「{district_name}」'}, status=409)

        if district_code and Districts.objects.filter(district_code=district_code).exists():
            return Response({'error': f'行政區代碼「{district_code}」已存在'}, status=409)

        district = Districts.objects.create(
            city=city,
            district_name=district_name,
            created_at=timezone.now(),
            district_code=district_code or None,
        )

        print(
            f"✅ 新增行政區 {district_name} (ID:{district.district_id})，城市："
            f"{city.city_name if city else '未指定城市'}"
        )
        return Response({
            'status': 'success',
            'message': f'行政區「{district_name}」已建立',
            'district_id': district.district_id,
            'district_name': district_name,
            'district_code': district.district_code,
            'city_id': city.city_id if city else None,
            'city_name': city.city_name if city else None,
        }, status=http_status.HTTP_201_CREATED)

        if not district_name:
            return Response({'error': '缺少必填欄位（city_id, district_name）'}, status=400)

        try:
            city = Cities.objects.get(city_id=city_id)
        except Cities.DoesNotExist:
            return Response({'error': '城市不存在'}, status=404)

        # 檢查同城市下是否已有同名行政區
        if Districts.objects.filter(city_id=city_id, district_name=district_name).exists():
            return Response({'error': f'{city.city_name} 已存在行政區「{district_name}」'}, status=409)

        district = Districts.objects.create(
            city=city,
            district_name=district_name,
            created_at=timezone.now(),
        )

        print(f"✅ 新增行政區 {district_name} (ID:{district.district_id})，城市：{city.city_name}")
        return Response({
            'status': 'success',
            'message': f'行政區「{district_name}」已建立',
            'district_id': district.district_id,
            'district_name': district_name,
            'city_id': city_id,
            'city_name': city.city_name,
        }, status=http_status.HTTP_201_CREATED)


# ==========================================
# 14. 拆組申請 CRUD (§6.2)
# ==========================================
class TeamSplitListCreateView(APIView):
    """GET /api/team-split/ — 查詢拆組申請列表
       POST /api/team-split/ — 組長提交拆組申請
    """

    def get(self, request):
        """查詢拆組申請，支援 ?team_id=, ?status=, ?applicant_user_id= 篩選"""
        from reservation.models import TeamSplitRequests, Users

        qs = TeamSplitRequests.objects.select_related('team', 'applicant_user', 'reviewed_by').all()

        team_id = request.query_params.get('team_id')
        req_status = request.query_params.get('status')
        applicant_user_id = request.query_params.get('applicant_user_id')

        if team_id:
            qs = qs.filter(team_id=team_id)
        if req_status:
            qs = qs.filter(status=req_status)
        if applicant_user_id:
            qs = qs.filter(applicant_user_id=applicant_user_id)

        qs = qs.order_by('-created_at')

        data = []
        for r in qs:
            # 取得小組資訊
            team_code = r.team.team_code if r.team else None
            district_name = None
            if r.team and r.team.district:
                district_name = r.team.district.district_name

            # 取得申請人資訊
            applicant_phone = r.applicant_user.phone_number if r.applicant_user else None
            # 嘗試找出申請人對應的司機名稱
            applicant_name = None
            if r.applicant_user:
                applicant_driver = Drivers.objects.filter(user=r.applicant_user).first()
                applicant_name = applicant_driver.driver_name if applicant_driver else applicant_phone

            # 審核者資訊
            reviewer_name = None
            if r.reviewed_by:
                reviewer_name = r.reviewed_by.phone_number

            # 申請類型中文標籤
            type_labels = {
                'add_driver': '新增司機',
                'split_team': '拆分小組',
                'split': '拆組',
                'merge': '合組',
            }

            data.append({
                'request_id': r.request_id,
                'team_id': r.team_id,
                'team_code': team_code,
                'district_name': district_name,
                'request_type': r.request_type,
                'request_type_label': type_labels.get(r.request_type, r.request_type or '未知'),
                'current_member_count': r.current_member_count,
                'current_passenger_count': r.current_passenger_count,
                'reason': r.reason,
                'split': r.split,
                'applicant_user_id': r.applicant_user_id,
                'applicant_name': applicant_name,
                'status': r.status,
                'rejection_reason': r.rejection_reason,
                'reviewed_by_id': r.reviewed_by_id,
                'reviewer_name': reviewer_name,
                'created_at': r.created_at,
                'reviewed_at': r.reviewed_at,
            })

        return Response(data)

    def post(self, request):
        """組長提交拆組申請

        接收欄位：
          - team_id (必填)
          - applicant_user_id (必填，組長的 user_id)
          - reason (必填)
          - split: 建議拆法描述（如 2-1 或 2-2 配置）
        申請類型由後端根據組員數與乘客數自動判斷：
          - 組員 < 3 → add_driver（新增司機）
          - 組員 = 3 且乘客 > 150 → split_team（拆分小組）
        """
        from reservation.models import TeamSplitRequests

        team_id = request.data.get('team_id')
        applicant_user_id = request.data.get('applicant_user_id')
        reason = request.data.get('reason', '').strip()
        split_desc = request.data.get('split', '')

        if not team_id or not applicant_user_id:
            return Response({'error': '缺少必填欄位（team_id, applicant_user_id）'}, status=400)
        if not reason:
            return Response({'error': '請填寫申請理由'}, status=400)

        try:
            team = Teams.objects.get(team_id=team_id)
        except Teams.DoesNotExist:
            return Response({'error': '小組不存在'}, status=404)

        # 驗證申請人是否為該組組長
        applicant_driver = Drivers.objects.filter(
            user_id=applicant_user_id, team_id=team_id, is_team_leader=True
        ).first()
        if not applicant_driver:
            return Response({'error': '權限不足：您不是此小組的組長'}, status=403)

        # 自動計算現況
        member_count = Drivers.objects.filter(team_id=team_id).count()
        team_driver_ids = Drivers.objects.filter(team_id=team_id).values_list('driver_id', flat=True)
        passenger_count = Passengers.objects.filter(preferred_driver_id__in=team_driver_ids).count()

        # 自動判斷申請類型
        if member_count < 3:
            request_type = 'add_driver'
        elif member_count >= 3 and passenger_count > 150:
            request_type = 'split_team'
        else:
            # 其他情況預設為 add_driver
            request_type = 'add_driver'

        split_request = TeamSplitRequests.objects.create(
            team=team,
            request_type=request_type,
            current_member_count=member_count,
            current_passenger_count=passenger_count,
            reason=reason,
            split=split_desc or None,
            applicant_user_id=applicant_user_id,
            status='applied',
            created_at=timezone.now(),
        )

        type_labels = {'add_driver': '新增司機', 'split_team': '拆分小組'}
        type_label = type_labels.get(request_type, request_type)

        # 通知管理者
        try:
            from reservation.models import Users
            admins = Users.objects.filter(user_role='admin')
            for admin in admins:
                Notifications.objects.create(
                    user=admin,
                    type='team_split_request',
                    title=f'小組 {team.team_code} 提交{type_label}申請',
                    message=f'組長 {applicant_driver.driver_name} 提交了{type_label}申請，理由：{reason[:50]}',
                    is_read=False,
                    created_at=timezone.now(),
                )
        except Exception as e:
            print(f'⚠️ 通知管理者失敗（不影響申請）: {e}')

        print(f"📋 小組 {team.team_code} 提交{type_label}申請 (ID:{split_request.request_id})，申請人：{applicant_driver.driver_name}")
        return Response({
            'status': 'success',
            'message': f'{type_label}申請已送出，等待管理員審核',
            'request_id': split_request.request_id,
            'request_type': request_type,
            'request_type_label': type_label,
        }, status=http_status.HTTP_201_CREATED)


class TeamSplitReviewView(APIView):
    """PUT /api/team-split/<request_id>/review/ — 管理者審核拆組申請"""

    def put(self, request, request_id):
        """審核拆組申請

        接收欄位：
          - action: 'approved' / 'rejected' (必填)
          - reviewer_user_id (必填，管理者的 user_id)
          - rejection_reason (action=rejected 時必填)
        """
        from reservation.models import TeamSplitRequests, Users

        action = request.data.get('action')
        reviewer_user_id = request.data.get('reviewer_user_id')
        rejection_reason = request.data.get('rejection_reason', '').strip()

        if action not in ('approved', 'rejected'):
            return Response({'error': 'action 必須為 approved 或 rejected'}, status=400)
        if not reviewer_user_id:
            return Response({'error': '缺少 reviewer_user_id'}, status=400)
        if action == 'rejected' and not rejection_reason:
            return Response({'error': '駁回時請填寫拒絕原因'}, status=400)

        try:
            split_req = TeamSplitRequests.objects.select_related('team', 'applicant_user').get(
                request_id=request_id
            )
        except TeamSplitRequests.DoesNotExist:
            return Response({'error': '拆組申請不存在'}, status=404)

        if split_req.status not in ('applied', 'reviewing'):
            return Response({'error': f'申請狀態為「{split_req.status}」，無法審核'}, status=400)

        try:
            reviewer = Users.objects.get(user_id=reviewer_user_id)
        except Users.DoesNotExist:
            return Response({'error': '審核者不存在'}, status=404)

        # 更新申請狀態
        split_req.status = action
        split_req.reviewed_by = reviewer
        split_req.reviewed_at = timezone.now()
        if action == 'rejected':
            split_req.rejection_reason = rejection_reason
        split_req.save()

        # 通知申請人
        try:
            if split_req.applicant_user:
                team_code = split_req.team.team_code if split_req.team else '未知'
                if action == 'approved':
                    title = f'拆組申請已通過'
                    message = f'您的小組 {team_code} 拆組申請已通過審核'
                else:
                    title = f'拆組申請已駁回'
                    message = f'您的小組 {team_code} 拆組申請已被駁回，原因：{rejection_reason}'

                Notifications.objects.create(
                    user=split_req.applicant_user,
                    type='team_split_reviewed',
                    title=title,
                    message=message,
                    is_read=False,
                    created_at=timezone.now(),
                )
        except Exception as e:
            print(f'⚠️ 通知申請人失敗（不影響審核）: {e}')

        status_label = '通過' if action == 'approved' else '駁回'
        print(f"📋 拆組申請 #{request_id} 已{status_label}，審核者：{reviewer.phone_number}")
        return Response({
            'status': 'success',
            'message': f'拆組申請已{status_label}',
        })


class DriverLookupView(APIView):
    """GET /api/drivers/lookup/?phone_number=09xxxxxxxx"""
    permission_classes = [permissions.AllowAny]
    def get(self, request):
        phone = request.query_params.get('phone_number')
        if not phone:
            return Response({'status': 'error', 'message': 'Missing phone_number'}, status=400)
            
        try:
            from reservation.models import Drivers
            driver = Drivers.objects.select_related('user').filter(user__phone_number=phone).first()
            if driver:
                return Response({
                    'status': 'success',
                    'driver_id': driver.driver_id,
                    'driver_name': driver.driver_name
                }, status=http_status.HTTP_200_OK)
            else:
                return Response({'status': 'error', 'message': '查無此司機'}, status=http_status.HTTP_404_NOT_FOUND)
        except Exception as e:
            return Response({'status': 'error', 'message': str(e)}, status=http_status.HTTP_500_INTERNAL_SERVER_ERROR)
