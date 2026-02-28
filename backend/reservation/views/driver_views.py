# ==========================================
# 司機組 — 司機/組長相關 API
# ==========================================
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta

from ..models import Drivers, Rides, Notifications, DriverStatus
from ..serializers import DriverStatusSerializer


# ==========================================
# 3. 司機行事曆
# ==========================================
class DriverOrdersView(APIView):
    def get(self, request):
        driver_id = request.query_params.get('driver_id')
        if not driver_id:
            return Response({'error': '請提供 driver_id 參數'}, status=400)

        rides = Rides.objects.filter(
            driver_id=driver_id,
            status__in=['scheduled', 'ongoing', 'completed']
        ).select_related('passenger')

        events = []
        for ride in rides:
            start_time = ride.ride_date
            end_time = start_time + timedelta(hours=2)

            passenger_name = ride.passenger.passenger_name if ride.passenger else "未知乘客"

            events.append({
                'id': ride.ride_id,
                'title': f'{passenger_name} - {ride.pickup_address}',
                'start': start_time,
                'end': end_time,
                'status': ride.status,
                'pickup': ride.pickup_address,
                'dropoff': ride.dropoff_address,
                'color': '#10b981' if ride.status == 'completed' else '#3b82f6'
            })

        return Response(events)


# ==========================================
# 4. 調度中心 (組長派單)
# ==========================================
class TeamDispatchView(APIView):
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

            pending_rides = Rides.objects.filter(
                driver_id__in=member_ids,
                status='scheduled'
            ).select_related('driver', 'passenger')

            orders_data = []
            for ride in pending_rides:
                p_name = ride.passenger.passenger_name if ride.passenger else "未知乘客"
                current_driver_pk = ride.driver.driver_id if ride.driver else None
                is_assigned_to_leader = (current_driver_pk == leader.driver_id)

                orders_data.append({
                    'id': ride.ride_id,
                    'date': ride.ride_date.date() if ride.ride_date else None,
                    'time': ride.ride_date.time() if ride.ride_date else None,
                    'pickup': ride.pickup_address,
                    'dropoff': ride.dropoff_address,
                    'passenger': p_name,
                    'status': ride.status,
                    'current_driver_id': current_driver_pk,
                    'assigned_to': f"司機 #{current_driver_pk} {'(我)' if is_assigned_to_leader else ''}" if current_driver_pk else "未指派"
                })

            members_data = []
            for member in team_members:
                try:
                    ds = DriverStatus.objects.get(driver_id=member.driver_id)
                    member_status = 'online' if ds.is_online else 'offline'
                except DriverStatus.DoesNotExist:
                    member_status = 'offline'

                status_emoji = "🟢" if member_status == 'online' else "⚪"
                members_data.append({
                    'id': member.driver_id,
                    'name': f"{status_emoji} {member.driver_name} {'(組長)' if member.is_team_leader else ''}",
                    'status': member_status
                })

            return Response({
                'is_leader': True,
                'team_id': leader.team_id,
                'orders': orders_data,
                'members': members_data
            })

        except Drivers.DoesNotExist:
            return Response({'error': 'Driver not found'}, status=404)

    # PATCH (派單功能)
    def patch(self, request):
        ride_id = request.data.get('ride_id')
        target_driver_id = request.data.get('driver_id')

        if not ride_id or not target_driver_id:
            return Response({'error': '缺少參數'}, status=400)

        try:
            ride = Rides.objects.get(ride_id=ride_id)
            ride.driver_id = target_driver_id
            ride.status = 'scheduled'
            ride.assigned_driver_at = timezone.now()
            ride.save()

            target_driver = Drivers.objects.get(driver_id=target_driver_id)

            if target_driver.user:
                Notifications.objects.create(
                    user=target_driver.user,
                    ride=ride,
                    type='dispatch',
                    title='您有一筆新的行程 (組長指派)',
                    message=f"請確認行程：{ride.ride_date}",
                    is_read=False,
                    created_at=timezone.now()
                )
                print(f"🔔 已發送派單通知給司機 (Driver ID: {target_driver.driver_id})")

            return Response({'status': 'success', 'message': '派單成功'})

        except Rides.DoesNotExist:
            return Response({'error': '行程不存在'}, status=404)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)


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

        drivers = queryset.all()

        data = []
        for driver in drivers:
            display_name = driver.driver_name or "未知司機"

            data.append({
                "id": driver.driver_id,
                "username": display_name,
                "name": f"{display_name} (ID: {driver.driver_id})",
                "team_id": driver.team_id
            })

        return Response(data)
