# ==========================================
# 司機組 — 司機/組長相關 API
# ==========================================
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta

from ..models import DriverProfile, Reservation, Users, DriverNotifications, DriverStatus
from ..serializers import DriverStatusSerializer


# ==========================================
# 3. 司機行事曆
# ==========================================
class DriverOrdersView(APIView):
    def get(self, request):
        driver_id = request.query_params.get('driver_id')
        if not driver_id:
            return Response({'error': '請提供 driver_id 參數'}, status=400)

        # 查詢訂單 (owner_driver 或 executor_driver)
        reservations = Reservation.objects.filter(
            owner_driver_id=driver_id,
            status__in=[
                'confirmed', '預約成功', '已接受', '進行中',
                'heading', '前往中',
                'arrived', '已抵達',
                'onboard', '行程中',
                'completed', '已完成'
            ]
        ).exclude(
            is_driver_hidden=True
        )

        events = []
        for res in reservations:
            start_time = res.datetime
            end_time = start_time + timedelta(hours=2)
            passenger_name = "未知乘客"
            passenger_phone = None
            if res.user_id:
                try:
                    user = Users.objects.get(id=res.user_id)
                    passenger_name = user.name or "未知乘客"
                    passenger_phone = user.phone_number
                except Users.DoesNotExist:
                    pass

            events.append({
                'id': res.id,
                'title': f'{passenger_name} - {res.pickup_location}',
                'start': start_time,
                'end': end_time,
                'status': res.status,
                'pickup': res.pickup_location,
                'dropoff': res.dropoff_location,
                'phone': passenger_phone,
                'color': '#10b981' if res.status in ['completed', '已完成'] else '#3b82f6'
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
            leader = DriverProfile.objects.get(id=current_driver_id)
            if not leader.is_team_leader:
                return Response({'error': '權限不足：您不是組長'}, status=403)

            if leader.team_id:
                team_members = DriverProfile.objects.filter(team_id=leader.team_id)
            else:
                team_members = DriverProfile.objects.filter(id=leader.id)

            member_ids = [m.id for m in team_members]

            pending_orders = Reservation.objects.filter(
                owner_driver_id__in=member_ids,
                status__in=['pending', '預約中', '待接']
            ).select_related('owner_driver')

            orders_data = []
            for res in pending_orders:
                p_name = "未知乘客"
                if res.user_id:
                    try:
                        user = Users.objects.get(id=res.user_id)
                        p_name = user.name or "未知乘客"
                    except Users.DoesNotExist:
                        pass

                current_owner_id = res.owner_driver.id if res.owner_driver else None
                is_assigned_to_leader = (current_owner_id == leader.id)

                orders_data.append({
                    'id': res.id,
                    'date': res.datetime.date() if res.datetime else None,
                    'time': res.datetime.time() if res.datetime else None,
                    'pickup': res.pickup_location,
                    'dropoff': res.dropoff_location,
                    'passenger': p_name,
                    'status': res.status,
                    'current_driver_id': current_owner_id,
                    'assigned_to': f"司機 #{current_owner_id} {'(我)' if is_assigned_to_leader else ''}" if current_owner_id else "未指派"
                })

            members_data = []
            for member in team_members:
                try:
                    driver_status_obj = DriverStatus.objects.get(driver_profile_id=member.id)
                    member_status = driver_status_obj.status or 'offline'
                except DriverStatus.DoesNotExist:
                    member_status = 'offline'

                status_emoji = "🟢" if member_status == 'available' else "🟠" if member_status == 'busy' else "⚪"
                members_data.append({
                    'id': member.id,
                    'name': f"{status_emoji} 司機 #{member.id} { '(組長)' if member.is_team_leader else ''}",
                    'status': member_status
                })

            return Response({
                'is_leader': True,
                'team_id': leader.team_id,
                'orders': orders_data,
                'members': members_data
            })

        except DriverProfile.DoesNotExist:
            return Response({'error': 'Driver not found'}, status=404)

    # PATCH (派單功能)
    def patch(self, request):
        res_id = request.data.get('reservation_id')
        target_driver_id = request.data.get('driver_id')

        if not res_id or not target_driver_id:
            return Response({'error': '缺少參數'}, status=400)

        try:
            reservation = Reservation.objects.get(id=res_id)
            reservation.owner_driver_id = target_driver_id
            reservation.status = 'confirmed'
            reservation.save()

            target_driver = DriverProfile.objects.get(id=target_driver_id)

            DriverNotifications.objects.create(
                driver=target_driver,
                user=target_driver.user,
                title="您有一筆新的預約訂單 (組長指派)",
                message=f"請確認行程：{reservation.datetime}",
                reservation=reservation,
                is_read=False,
                created_at=timezone.now()
            )
            print(f"🔔 已發送派單通知給司機 (Driver ID: {target_driver.id})")

            return Response({'status': 'success', 'message': '派單成功'})

        except Reservation.DoesNotExist:
            return Response({'error': '訂單不存在'}, status=404)
        except DriverProfile.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)


# ==========================================
# 5. 司機狀態更新
# ==========================================
class DriverStatusUpdateView(generics.RetrieveUpdateAPIView):
    queryset = DriverStatus.objects.all()
    serializer_class = DriverStatusSerializer
    lookup_field = 'driver_profile_id'

    def get_object(self):
        driver_id = self.kwargs.get(self.lookup_field)
        obj, created = DriverStatus.objects.get_or_create(
            driver_profile_id=driver_id,
            defaults={
                'is_available': True,
                'status': 'available'
            }
        )
        return obj


# ==========================================
# 7. 取得司機列表 API
# ==========================================
class DriverListView(generics.ListAPIView):
    def get(self, request):
        leader_id = request.query_params.get('leader_id')

        queryset = DriverProfile.objects.select_related('user')

        if leader_id:
            try:
                leader = DriverProfile.objects.get(id=leader_id)
                if leader.team_id:
                    queryset = queryset.filter(team_id=leader.team_id)
                    print(f"🔍 查詢同組司機: Leader ID={leader_id}, Team ID={leader.team_id}")
                else:
                    queryset = queryset.filter(id=leader_id)
            except DriverProfile.DoesNotExist:
                return Response({'error': 'Leader ID not found'}, status=404)

        drivers = queryset.all()

        data = []
        for driver in drivers:
            user_name = "未知司機"
            if driver.user:
                if driver.user.name:
                    user_name = driver.user.name
                elif driver.user.phone_number:
                    user_name = driver.user.phone_number

            data.append({
                "id": driver.id,
                "username": user_name,
                "name": f"{user_name} (ID: {driver.id})",
                "team_id": driver.team_id
            })

        return Response(data)
