# ==========================================
# 司機組 — 司機/組長相關 API
# ==========================================
from rest_framework import generics, status as http_status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Q, Exists, OuterRef
from datetime import timedelta

from ..models import Drivers, Rides, Notifications, DriverStatus, RideAssignments, Teams, Districts
from ..serializers import DriverStatusSerializer, RideAssignmentSerializer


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
        ).select_related(
            'passenger', 'passenger__user'
        ).defer(
            'pickup_location', 'dropoff_location'  # 排除 GIS 欄位，避免 PostGIS select 錯誤
        )

        events = []
        for ride in rides:
            start_time = ride.ride_date
            end_time = start_time + timedelta(hours=2)

            passenger_name = ride.passenger.passenger_name if ride.passenger else "未知乘客"
            passenger_phone = (
                ride.passenger.user.phone_number
                if ride.passenger and ride.passenger.user
                else None
            )

            events.append({
                'id': ride.ride_id,
                'title': f'{passenger_name} - {ride.pickup_address}',
                'start': start_time,
                'end': end_time,
                'status': ride.status,
                'pickup': ride.pickup_address,
                'dropoff': ride.dropoff_address,
                'color': '#10b981' if ride.status == 'completed' else '#3b82f6',
                # §3.3 新增欄位
                'ride_purpose': ride.ride_purpose,
                'special_demand': ride.special_demand,
                'is_subsidized': ride.is_subsidized,
                'assigned_driver_at': ride.assigned_driver_at,
                'passenger_name': passenger_name,
                'passenger_phone': passenger_phone,
                'pickup_description': ride.pickup_description,
                'dropoff_description': ride.dropoff_description,
            })

        return Response(events)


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

            # ----- 共用：排除已有 accepted assignment 的行程 -----
            accepted_sub = RideAssignments.objects.filter(
                ride=OuterRef('pk'),
                status='accepted',
            )

            common_select = ['driver', 'passenger', 'passenger__user', 'passenger__preferred_driver']

            # ----- 分流 -----
            # 1. 搶單（new_match）：preferred_driver 為 NULL、team 為 NULL
            #    以乘客 home_address 比對組長所在行政區
            district_name = None
            if leader.team and leader.team.district_id:
                try:
                    district_name = Districts.objects.get(
                        district_id=leader.team.district_id
                    ).district_name
                except Districts.DoesNotExist:
                    pass

            if district_name:
                grab_rides = (
                    Rides.objects.filter(
                        status='scheduled',
                        team__isnull=True,
                        passenger__preferred_driver__isnull=True,
                        passenger__home_address__contains=district_name,
                    )
                    .exclude(Exists(accepted_sub))
                    .select_related(*common_select)
                    .defer('pickup_location', 'dropoff_location')
                )
            else:
                grab_rides = Rides.objects.none()

            # 2. 待重新指派（team_assist）：ride.team = 組長小組，preferred_driver 已拒單
            rejected_sub = RideAssignments.objects.filter(
                ride=OuterRef('pk'),
                status='rejected',
            )
            reassign_rides = (
                Rides.objects.filter(
                    status='scheduled',
                    team_id=leader.team_id,
                    passenger__preferred_driver__isnull=False,
                )
                .exclude(Exists(accepted_sub))
                .filter(Exists(rejected_sub))
                .select_related(*common_select)
                .defer('pickup_location', 'dropoff_location')
            )

            def serialize_rides(rides, order_type):
                result = []
                for ride in rides:
                    p_name = ride.passenger.passenger_name if ride.passenger else "未知乘客"
                    p_phone = (
                        ride.passenger.user.phone_number
                        if ride.passenger and ride.passenger.user
                        else None
                    )
                    current_driver_pk = ride.driver.driver_id if ride.driver else None
                    is_assigned_to_leader = (current_driver_pk == leader.driver_id)

                    # 查詢此行程已有的 assignment 記錄
                    assignment_logs = list(
                        RideAssignments.objects.filter(ride=ride)
                        .values('assignment_id', 'driver_id', 'status', 'assignment_type', 'created_at')
                    )

                    order_data = {
                        'id': ride.ride_id,
                        'order_type': order_type,
                        'date': ride.ride_date.date() if ride.ride_date else None,
                        'time': ride.ride_date.time() if ride.ride_date else None,
                        'pickup': ride.pickup_address,
                        'dropoff': ride.dropoff_address,
                        'passenger': p_name,
                        'passenger_phone': p_phone,
                        'status': ride.status,
                        'current_driver_id': current_driver_pk,
                        'assigned_to': (
                            f"司機 #{current_driver_pk} {'(我)' if is_assigned_to_leader else ''}"
                            if current_driver_pk else "未指派"
                        ),
                        'ride_purpose': ride.ride_purpose,
                        'special_demand': ride.special_demand,
                        'is_subsidized': ride.is_subsidized,
                        'pickup_description': ride.pickup_description,
                        'dropoff_description': ride.dropoff_description,
                        'assignment_logs': assignment_logs,
                    }

                    # team_assist 多回傳原指定司機資訊
                    if order_type == 'team_assist' and ride.passenger and ride.passenger.preferred_driver:
                        pref = ride.passenger.preferred_driver
                        order_data['preferred_driver_name'] = pref.driver_name
                        order_data['preferred_driver_id'] = pref.driver_id

                    result.append(order_data)
                return result

            grab_orders = serialize_rides(grab_rides, 'new_match')
            reassign_orders = serialize_rides(reassign_rides, 'team_assist')

            # ----- 組員狀態 -----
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
                    'raw_name': member.driver_name,
                    'is_leader': member.is_team_leader,
                    'status': member_status,
                })

            return Response({
                'is_leader': True,
                'team_id': leader.team_id,
                'grab_orders': grab_orders,
                'reassign_orders': reassign_orders,
                # 保留 orders 方便向下相容
                'orders': grab_orders + reassign_orders,
                'members': members_data,
            })

        except Drivers.DoesNotExist:
            return Response({'error': 'Driver not found'}, status=404)

    # PATCH — 搶單/派單 (建立 ride_assignment 記錄)
    def patch(self, request):
        ride_id = request.data.get('ride_id')
        target_driver_id = request.data.get('driver_id')
        leader_driver_id = request.data.get('leader_id')  # 搶單的組長 ID

        if not ride_id or not target_driver_id:
            return Response({'error': '缺少參數'}, status=400)

        try:
            ride = Rides.objects.select_related('passenger').get(ride_id=ride_id)
            target_driver = Drivers.objects.get(driver_id=target_driver_id)

            # 檢查是否已有 accepted assignment
            if RideAssignments.objects.filter(ride=ride, status='accepted').exists():
                return Response({'error': '此行程已被其他人接單'}, status=409)

            # 根據乘客的 preferred_driver 決定 assignment_type
            if ride.passenger and ride.passenger.preferred_driver_id is not None:
                assign_type = 'team_assist'
            else:
                assign_type = 'new_match'

            # 建立 ride_assignment 記錄
            assignment = RideAssignments.objects.create(
                ride=ride,
                driver=target_driver,
                team_id=target_driver.team_id,
                assignment_type=assign_type,
                status='accepted',
                created_at=timezone.now(),
                responded_at=timezone.now(),
            )

            # 更新 ride 狀態（搶單成功後把訂單歸屬到搶單小組）
            ride.driver = target_driver
            ride.team = target_driver.team
            ride.status = 'scheduled'
            ride.assigned_driver_at = timezone.now()
            ride.save()

            # 發送通知（通知失敗不影響搶單結果）
            try:
                if target_driver.user:
                    Notifications.objects.create(
                        user=target_driver.user,
                        type='dispatch',
                        title='您有一筆新的行程 (組長指派)',
                        message=f"請確認行程：{ride.ride_date}",
                        is_read=False,
                        created_at=timezone.now(),
                    )
                    print(f"🔔 已發送派單通知給司機 (Driver ID: {target_driver.driver_id})")
            except Exception as e:
                print(f'⚠️ 通知建立失敗（不影響搶單）: {e}')

            return Response({
                'status': 'success',
                'message': '搶單/派單成功',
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
            driver = Drivers.objects.get(driver_id=driver_id)
        except Rides.DoesNotExist:
            return Response({'error': '行程不存在'}, status=404)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        # 建立接單記錄
        RideAssignments.objects.create(
            ride=ride,
            driver=driver,
            team_id=driver.team_id,
            assignment_type='accept',
            status='accepted',
            created_at=timezone.now(),
            responded_at=timezone.now(),
        )

        # 更新行程：確認司機、記錄接單時間
        ride.driver = driver
        ride.assigned_driver_at = timezone.now()
        ride.save()

        # 發送通知給乘客（通知失敗不影響接單結果）
        try:
            if ride.passenger and ride.passenger.user:
                Notifications.objects.create(
                    user=ride.passenger.user,
                    type='driver_assigned',
                    title='司機已接單',
                    message=f'司機 {driver.driver_name} 已接受您的行程，車牌：{driver.plate_number}',
                    is_read=False,
                    created_at=timezone.now(),
                )
        except Exception as e:
            print(f'⚠️ 通知建立失敗（不影響接單）: {e}')

        print(f"✅ 司機 {driver.driver_name} (ID:{driver.driver_id}) 接單：行程 #{ride.ride_id}")
        return Response({'status': 'success', 'message': '接單成功'})


# ==========================================
# 9. 司機拒單 (§3.3)
# ==========================================
class RideRejectView(APIView):
    """POST /api/rides/<ride_id>/reject/ — 司機不接，通知組長"""

    def post(self, request, ride_id):
        driver_id = request.data.get('driver_id')
        if not driver_id:
            return Response({'error': '缺少 driver_id'}, status=400)

        try:
            ride = Rides.objects.get(ride_id=ride_id)
            driver = Drivers.objects.get(driver_id=driver_id)
        except Rides.DoesNotExist:
            return Response({'error': '行程不存在'}, status=404)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        # 建立拒單記錄
        RideAssignments.objects.create(
            ride=ride,
            driver=driver,
            team_id=driver.team_id,
            assignment_type='reject',
            status='rejected',
            created_at=timezone.now(),
            responded_at=timezone.now(),
        )

        # 通知組長重新分配（通知失敗不影響拒單結果）
        try:
            if driver.team_id:
                leaders = Drivers.objects.filter(
                    team_id=driver.team_id, is_team_leader=True
                )
                for leader in leaders:
                    if leader.user:
                        passenger_name = (
                            ride.passenger.passenger_name
                            if ride.passenger else '未知乘客'
                        )
                        Notifications.objects.create(
                            user=leader.user,
                            type='ride_rejected',
                            title=f'司機 {driver.driver_name} 拒絕了行程',
                            message=f'行程 #{ride.ride_id}（乘客：{passenger_name}）需要重新指派司機',
                            is_read=False,
                            created_at=timezone.now(),
                        )
                        print(f"🔔 已通知組長 {leader.driver_name}：司機拒單")
        except Exception as e:
            print(f'⚠️ 通知建立失敗（不影響拒單）: {e}')

        # 清除行程的司機指派（讓組長可重新分配）
        ride.driver = None
        ride.assigned_driver_at = None
        ride.save()

        print(f"❌ 司機 {driver.driver_name} (ID:{driver.driver_id}) 拒單：行程 #{ride.ride_id}")
        return Response({'status': 'success', 'message': '已拒絕接單，已通知組長'})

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
            ride = Rides.objects.get(ride_id=ride_id)
            leader = Drivers.objects.get(driver_id=leader_id)

            if not leader.is_team_leader:
                return Response({'error': '權限不足：您不是組長'}, status=403)

            # 將對應的 accepted assignment 改為 rejected
            updated = RideAssignments.objects.filter(
                ride=ride,
                status='accepted',
            ).update(
                status='rejected',
                responded_at=timezone.now(),
            )

            # 清除 ride 的 driver / team，讓訂單回到搶單池
            ride.driver = None
            ride.team = None
            ride.assigned_driver_at = None
            ride.save()

            print(f"🔄 組長 {leader.driver_name} 釋出行程 #{ride.ride_id}，回到搶單池")
            return Response({
                'status': 'success',
                'message': '已釋出訂單，其他小組可搶單',
            })

        except Rides.DoesNotExist:
            return Response({'error': '行程不存在'}, status=404)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)
