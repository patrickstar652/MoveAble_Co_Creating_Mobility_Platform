# ==========================================
# 乘客組 — 行程相關 API
# ==========================================
from rest_framework import generics
from rest_framework.response import Response
from django.db.models import Prefetch
from django.utils import timezone
from datetime import timedelta
import re

from ..models import Drivers, Rides, Users, Notifications, Passengers, Districts, RideCompanions
from ..serializers import RideSerializer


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


def debug_passenger_match_context(passenger, home_address, matched_districts):
    extracted = extract_district_from_address(home_address)
    district_labels = [
        f"{district.district_id}:{get_district_match_tokens(district.district_name)}"
        for district in matched_districts
    ]
    print(
        "[MATCH DEBUG][passenger_create] "
        f"passenger_id={getattr(passenger, 'passenger_id', None)} "
        f"passenger_name={getattr(passenger, 'passenger_name', None)!r} "
        f"preferred_driver_id={getattr(passenger, 'preferred_driver_id', None)} "
        f"home_address={home_address!r} "
        f"extracted_district={extracted!r} "
        f"matched_districts={district_labels}"
    )


# ==========================================
# 1. 行程列表與新增 (整合組長查詢功能)
# ==========================================
class RideListCreateView(generics.ListCreateAPIView):
    serializer_class = RideSerializer

    def get_queryset(self):
        queryset = (
            Rides.objects.all()
            .select_related('driver', 'passenger')
            .prefetch_related(
                Prefetch(
                    'ridecompanions_set',
                    queryset=RideCompanions.objects.select_related('companion'),
                )
            )
            .defer('pickup_location', 'dropoff_location')
            .order_by('-created_at')
        )

        user_id = self.request.query_params.get('user_id')
        team_id = self.request.query_params.get('team_id')

        if user_id is not None:
            # 透過 passenger 表對應 user_id
            queryset = queryset.filter(passenger__user_id=user_id)
        elif team_id is not None:
            # 組長邏輯：查詢該組別下所有司機的行程
            team_driver_ids = Drivers.objects.filter(team_id=team_id).values_list('driver_id', flat=True)
            queryset = queryset.filter(driver_id__in=team_driver_ids)

        return queryset

    def perform_create(self, serializer):
        request_data = serializer.validated_data
        driver = request_data.get('driver')
        ride_date = request_data.get('ride_date')
        passenger = request_data.get('passenger')

        # 如果沒指定司機，自動從乘客的偏好司機取得
        if not driver and passenger:
            if passenger.preferred_driver:
                driver = passenger.preferred_driver
                print(f"🚗 自動指派給乘客的偏好司機：Driver ID {driver.driver_id}")

        # 決定訂單狀態
        final_status = 'pending'

        if driver and ride_date:
            buffer_hours = 2
            min_time = ride_date - timedelta(hours=buffer_hours)
            max_time = ride_date + timedelta(hours=buffer_hours)

            has_conflict = Rides.objects.filter(
                driver=driver,
                ride_date__range=(min_time, max_time),
                status__in=['scheduled', 'in_progress']
            ).exists()

            if has_conflict:
                final_status = 'pending'

        ride = serializer.save(
            driver=driver,
            status=final_status
        )

        # 發送通知給司機
        if ride.driver and ride.driver.user:
            try:
                title_text = '您有一筆新的訂單'

                Notifications.objects.create(
                    user=ride.driver.user,
                    type='dr_assigned',
                    title=title_text,
                    message=f"乘客將於 {ride.ride_date.strftime('%H:%M')} 在 {ride.pickup_address} 上車，請前往確認。",
                    metadata={'ride_id': ride.ride_id},
                    is_read=False,
                    created_at=timezone.now()
                )
                print(f"🔔 [系統通知] 已發送新行程通知給司機 (Driver ID: {ride.driver.driver_id})")
            except Exception as e:
                print(f"❌ 發送通知失敗: {str(e)}")
                import traceback
                traceback.print_exc()

        if not ride.driver and passenger and not passenger.preferred_driver_id:
            home_address = passenger.home_address or ''
            matched_districts = []
            for district in Districts.objects.all():
                if address_matches_district(home_address, district.district_name):
                    matched_districts.append(district)

            debug_passenger_match_context(passenger, home_address, matched_districts)

            matched_district_ids = [district.district_id for district in matched_districts]

            if matched_district_ids:
                leaders = Drivers.objects.select_related('user', 'team').filter(
                    is_team_leader=True,
                    team__district_id__in=matched_district_ids,
                )
                print(
                    "[MATCH DEBUG][passenger_create] "
                    f"leader_ids_notified={[leader.driver_id for leader in leaders]}"
                )
                for leader in leaders:
                    if leader.user_id:
                        Notifications.objects.create(
                            user=leader.user,
                            type='dr_new_match',
                            title='有新的媒合服務訂單',
                            message=f"乘客 {passenger.passenger_name} 於 {ride.ride_date.strftime('%H:%M')} 用車，請前往調度中心查看。",
                            metadata={'ride_id': ride.ride_id},
                            is_read=False,
                            created_at=timezone.now(),
                        )
            else:
                print(
                    "[MATCH DEBUG][passenger_create] "
                    "no_district_match_found_for_passenger"
                )


# ==========================================
# 2. 單筆行程操作 (修改/取消/刪除)
# ==========================================
class RideDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Rides.objects.all()
    serializer_class = RideSerializer
    lookup_field = 'ride_id'

    def _notify_trip_cancelled(self, ride):
        recipients = []
        if ride.driver and ride.driver.user_id:
            recipients.append(ride.driver.user)
        if ride.passenger and ride.passenger.user_id:
            recipients.append(ride.passenger.user)

        for recipient in recipients:
            Notifications.objects.create(
                user=recipient,
                type='trip_cancelled',
                title='行程已取消',
                message=f'行程 #{ride.ride_id} 已取消，請留意最新狀態。',
                metadata={'ride_id': ride.ride_id},
                is_read=False,
                created_at=timezone.now(),
            )

    def perform_update(self, serializer):
        previous_status = serializer.instance.status
        ride = serializer.save()
        if previous_status != 'cancelled' and ride.status == 'cancelled':
            self._notify_trip_cancelled(ride)

    def perform_destroy(self, instance):
        self._notify_trip_cancelled(instance)
        instance.delete()
