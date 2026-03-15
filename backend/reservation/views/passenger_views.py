# ==========================================
# 乘客組 — 行程相關 API
# ==========================================
from rest_framework import generics
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta

from ..models import Drivers, Rides, Users, Notifications, Passengers, Districts
from ..serializers import RideSerializer


def normalize_district_name(raw_name):
    if not raw_name:
        return None
    normalized = str(raw_name).strip()
    if '-' in normalized:
        normalized = normalized.split('-', 1)[1].strip()
    return normalized or None


# ==========================================
# 1. 行程列表與新增 (整合組長查詢功能)
# ==========================================
class RideListCreateView(generics.ListCreateAPIView):
    serializer_class = RideSerializer

    def get_queryset(self):
        queryset = Rides.objects.all().select_related('driver', 'passenger').defer('pickup_location', 'dropoff_location').order_by('-created_at')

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
        final_status = 'scheduled'

        if driver and ride_date:
            buffer_hours = 2
            min_time = ride_date - timedelta(hours=buffer_hours)
            max_time = ride_date + timedelta(hours=buffer_hours)

            has_conflict = Rides.objects.filter(
                driver=driver,
                ride_date__range=(min_time, max_time),
                status__in=['scheduled', 'ongoing']
            ).exists()

            if has_conflict:
                final_status = 'scheduled'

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
            matched_district_ids = []
            for district in Districts.objects.all():
                district_name = normalize_district_name(district.district_name)
                if district_name and district_name in home_address:
                    matched_district_ids.append(district.district_id)

            if matched_district_ids:
                leaders = Drivers.objects.select_related('user', 'team').filter(
                    is_team_leader=True,
                    team__district_id__in=matched_district_ids,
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
