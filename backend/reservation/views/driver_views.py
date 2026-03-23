# ==========================================
# 司機組 — 司機/組長相關 API
# ==========================================
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.utils import timezone
from datetime import timedelta

from ..models import Drivers, Rides, Users, Notifications, DriverStatus, RideAssignments, Teams
from ..serializers import DriverStatusSerializer


# ==========================================
# 3. 司機行事曆 (行程列表)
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
            end_time = start_time + timedelta(hours=2) if start_time else None

            passenger_name = ride.passenger.passenger_name if ride.passenger else '未知乘客'

            events.append({
                'id': ride.ride_id,
                'title': f'{passenger_name} - {ride.pickup_address}',
                'start': start_time,
                'end': end_time,
                'status': ride.status,
                'pickup': ride.pickup_address,
                'dropoff': ride.dropoff_address,
                'passenger_name': passenger_name,
                'color': '#10b981' if ride.status == 'completed' else '#3b82f6',
            })

        return Response(events)


# ==========================================
# 4. 調度中心 (組長派單)
# ==========================================
class TeamDispatchView(APIView):
    def get(self, request):
        driver_id = request.query_params.get('driver_id')
        if not driver_id:
            return Response({'error': 'Missing driver_id'}, status=400)

        try:
            leader = Drivers.objects.get(driver_id=driver_id)
            if not leader.is_team_leader:
                return Response({'error': '權限不足：您不是組長'}, status=403)

            # 查同組成員
            if leader.team_id:
                team_members = Drivers.objects.filter(team_id=leader.team_id)
            else:
                team_members = Drivers.objects.filter(driver_id=leader.driver_id)

            member_ids = [m.driver_id for m in team_members]

            # 取得待派單行程
            pending_rides = Rides.objects.filter(
                driver_id__in=member_ids,
                status='scheduled'
            ).select_related('passenger', 'driver')

            orders_data = []
            for ride in pending_rides:
                p_name = ride.passenger.passenger_name if ride.passenger else '未知乘客'
                current_driver_id = ride.driver_id

                orders_data.append({
                    'id': ride.ride_id,
                    'date': ride.ride_date.date() if ride.ride_date else None,
                    'time': ride.ride_date.time() if ride.ride_date else None,
                    'pickup': ride.pickup_address,
                    'dropoff': ride.dropoff_address,
                    'passenger': p_name,
                    'status': ride.status,
                    'current_driver_id': current_driver_id,
                })

            # 成員列表
            members_data = []
            for member in team_members:
                try:
                    ds = DriverStatus.objects.get(driver_id=member.driver_id)
                    is_online = ds.is_online
                except DriverStatus.DoesNotExist:
                    is_online = False

                emoji = '🟢' if is_online else '⚪'
                members_data.append({
                    'id': member.driver_id,
                    'name': f'{emoji} {member.driver_name}{"（組長）" if member.is_team_leader else ""}',
                    'is_online': is_online,
                })

            return Response({
                'is_leader': True,
                'team_id': leader.team_id,
                'orders': orders_data,
                'members': members_data,
            })

        except Drivers.DoesNotExist:
            return Response({'error': 'Driver not found'}, status=404)

    def patch(self, request):
        """派單：將行程指派給指定司機"""
        ride_id = request.data.get('ride_id')
        target_driver_id = request.data.get('driver_id')

        if not ride_id or not target_driver_id:
            return Response({'error': '缺少參數'}, status=400)

        try:
            ride = Rides.objects.get(ride_id=ride_id)
            target_driver = Drivers.objects.get(driver_id=target_driver_id)

            ride.driver = target_driver
            ride.assigned_driver_at = timezone.now()
            ride.updated_at = timezone.now()
            ride.save()

            # 建立派遣紀錄
            RideAssignments.objects.create(
                ride=ride,
                team=target_driver.team,
                driver=target_driver,
                assignment_type='team_assist',
                status='accepted',
                created_at=timezone.now(),
                responded_at=timezone.now(),
            )

            # 發送通知
            if target_driver.user:
                Notifications.objects.create(
                    user=target_driver.user,
                    type='assignment',
                    title='您有一筆新的行程指派',
                    message=f'請確認行程：{ride.ride_date}',
                    is_read=False,
                    created_at=timezone.now(),
                )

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
    lookup_url_kwarg = 'driver_id'

    def get_object(self):
        driver_id = self.kwargs.get('driver_id')
        obj, created = DriverStatus.objects.get_or_create(
            driver_id=driver_id,
            defaults={
                'is_online': True,
                'updated_at': timezone.now(),
            }
        )
        return obj


# ==========================================
# 6. 司機列表
# ==========================================
class DriverListView(APIView):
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
                return Response({'error': 'Leader not found'}, status=404)

        data = []
        for driver in queryset.all():
            data.append({
                'id': driver.driver_id,
                'name': driver.driver_name,
                'plate_number': driver.plate_number,
                'team_id': driver.team_id,
                'is_team_leader': driver.is_team_leader,
            })

        return Response(data)

# ==========================================
# 7. 查詢司機 (根據手機號碼)
# ==========================================
class DriverLookupView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        phone_number = request.query_params.get('phone_number')
        if not phone_number:
            return Response({'status': 'error', 'message': '請提供手機號碼'}, status=400)

        # 稍微清理一下格式 (例如移除 '-')
        phone_number = phone_number.replace('-', '').strip()

        try:
            user = Users.objects.get(phone_number=phone_number, user_role='driver')
            driver = Drivers.objects.get(user=user)
            return Response({
                'status': 'success',
                'driver_id': driver.driver_id,
                'driver_name': driver.driver_name
            })
        except (Users.DoesNotExist, Drivers.DoesNotExist):
            return Response({'status': 'error', 'message': '查無此司機'}, status=404)
        except Users.MultipleObjectsReturned:
            return Response({'status': 'error', 'message': '資料異常：找到多名相同手機的司機'}, status=500)
