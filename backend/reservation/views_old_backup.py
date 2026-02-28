"""
views_old_backup.py
===================
舊版 views 備份 — 已更新為使用新的 model 名稱。
此檔案僅作為參考，實際 API 邏輯已拆分至 views/ 目錄下。
"""

from django.shortcuts import render
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from rest_framework.exceptions import ValidationError

# 匯入新 Models
from .models import Drivers, Rides, Users, Notifications, DriverStatus, Passengers

# 匯入 Serializers
from .serializers import RideSerializer, DriverStatusSerializer, NotificationSerializer, UserSerializer


# ==========================================
# 1. 行程列表與新增 (整合組長查詢功能)
# ==========================================
class RideListCreateView(generics.ListCreateAPIView):
    serializer_class = RideSerializer

    def get_queryset(self):
        queryset = Rides.objects.all().select_related('driver', 'passenger').order_by('-created_at')

        user_id = self.request.query_params.get('user_id')
        team_id = self.request.query_params.get('team_id')

        if user_id is not None:
            # 一般使用者：透過 passenger 表對應 user_id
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

        ride = serializer.save(status=final_status)

        # 發送通知給司機
        if ride.driver and ride.driver.user:
            try:
                Notifications.objects.create(
                    user=ride.driver.user,
                    ride=ride,
                    type='new_ride',
                    title='您有一筆新的行程',
                    message=f"乘客將於 {ride.ride_date.strftime('%H:%M')} 在 {ride.pickup_address} 上車，請前往確認。",
                    is_read=False,
                    created_at=timezone.now()
                )
            except Exception as e:
                print(f"❌ 發送通知失敗: {str(e)}")


# ==========================================
# 2. 單筆行程操作 (修改/取消/刪除)
# ==========================================
class RideDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Rides.objects.all()
    serializer_class = RideSerializer
    lookup_field = 'ride_id'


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
# 6. 通知列表
# ==========================================
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        user_id = self.request.query_params.get('user_id')

        if user_id:
            return Notifications.objects.filter(user_id=user_id).order_by('-created_at')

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
            user_name = driver.driver_name or "未知司機"

            data.append({
                "id": driver.driver_id,
                "username": user_name,
                "name": f"{user_name} (ID: {driver.driver_id})",
                "team_id": driver.team_id
            })

        return Response(data)


# ==========================================
# 8. 登入 API
# ==========================================
class LoginView(APIView):
    """簡易登入 API — 驗證 phone_number + password"""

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
                response_data = {
                    'user_id': user.user_id,
                    'phone_number': user.phone_number,
                    'user_role': user.user_role,
                    'driver_id': None,
                    'is_team_leader': False,
                    'team_id': None
                }

                # 如果是司機，查詢 driver 資料
                if user.user_role in ['driver', 'admin']:
                    try:
                        driver = Drivers.objects.get(user=user)
                        response_data['driver_id'] = driver.driver_id
                        response_data['team_id'] = driver.team_id
                        response_data['is_team_leader'] = driver.is_team_leader
                    except Drivers.DoesNotExist:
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


# ==========================================
# 9. 登出 API
# ==========================================
class LogoutView(APIView):
    """簡易登出 API"""

    def post(self, request):
        return Response({
            'status': 'success',
            'message': '已成功登出'
        })