# ==========================================
# 司機組 — 司機/組長相關 API
# ==========================================
from rest_framework import generics, status as http_status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from django.db.models import Q, Exists, OuterRef
from datetime import timedelta

from ..models import Drivers, Rides, Notifications, DriverStatus, RideAssignments, Teams, Districts, Passengers
from ..serializers import DriverStatusSerializer, RideAssignmentSerializer


def normalize_district_name(raw_name):
    """Convert values like '63000020-信義區' into '信義區' for address matching."""
    if not raw_name:
        return None

    normalized = str(raw_name).strip()
    if '-' in normalized:
        normalized = normalized.split('-', 1)[1].strip()
    return normalized or None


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

        base_qs = Rides.objects.filter(
            driver_id=driver_id,
        ).select_related(
            'passenger', 'passenger__user', 'companion'
        ).defer(
            'pickup_location', 'dropoff_location'
        )

        if tab == 'upcoming':
            rides = base_qs.filter(
                status__in=['scheduled', 'confirmed', 'heading', 'arrived', 'onboard', 'ongoing'],
                ride_date__gte=now,
            ).order_by('ride_date')
        elif tab == 'history':
            rides = base_qs.filter(
                Q(status__in=['completed', 'cancelled']) | Q(ride_date__lt=now)
            ).order_by('-ride_date')
        else:
            # all — 保持原邏輯向下相容
            rides = base_qs.filter(
                status__in=['scheduled', 'confirmed', 'heading', 'arrived', 'onboard', 'ongoing', 'completed']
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
                'ride_purpose': ride.ride_purpose,
                'note': ride.note,
                'need_stair': ride.need_stair,
                'companion_id': ride.companion_id,
                'companion_name': ride.companion.name if ride.companion else None,
                'is_subsidized': ride.is_subsidized,
                'assigned_driver_at': ride.assigned_driver_at,
                'passenger_name': passenger_name,
                'passenger_phone': passenger_phone,
                'pickup_description': ride.pickup_description,
                'dropoff_description': ride.dropoff_description,
                'completed_at': ride.completed_at,
                'ride_type': ride.ride_type,
                'team_id': ride.team_id,
                'passenger_home_address': ride.passenger.home_address if ride.passenger else None,
                'passenger_health_condition': None,
                'created_at': ride.created_at,
            })

        # ---- KPI 統計 (§3.5 — 400×13 趟 KPI) ----
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        if now.month == 12:
            month_end = now.replace(year=now.year + 1, month=1, day=1, hour=0, minute=0, second=0, microsecond=0)
        else:
            month_end = now.replace(month=now.month + 1, day=1, hour=0, minute=0, second=0, microsecond=0)

        completed_this_month = Rides.objects.filter(
            driver_id=driver_id,
            status='completed',
            ride_date__gte=month_start,
            ride_date__lt=month_end,
        ).count()

        total_completed = Rides.objects.filter(
            driver_id=driver_id,
            status='completed',
        ).count()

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

            # ----- 共用：排除已有待回覆/已接受 assignment 的行程 -----
            active_assignment_sub = RideAssignments.objects.filter(
                ride=OuterRef('pk'),
                status__in=['pending', 'accepted'],
            )

            common_select = ['driver', 'passenger', 'passenger__user', 'passenger__preferred_driver', 'companion']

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
                dispatch_match_filters = {
                    'status': 'scheduled',
                    'team__isnull': True,
                    'passenger__preferred_driver__isnull': True,
                    'passenger__home_address__contains': district_name,
                }
                grab_rides = (
                    Rides.objects.filter(**dispatch_match_filters)
                    .exclude(ride_type='return')
                    .exclude(Exists(active_assignment_sub))
                    .select_related(*common_select)
                    .defer('pickup_location', 'dropoff_location')
                )
            else:
                grab_rides = Rides.objects.none()

            if leader.team_id:
                return_rides = (
                    Rides.objects.filter(
                        status='scheduled',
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
            reassign_rides = (
                Rides.objects.filter(
                    status='scheduled',
                    team_id=leader.team_id,
                )
                .exclude(Exists(active_assignment_sub))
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
                        .values('assignment_id', 'driver_id', 'driver__driver_name', 'status', 'assignment_type', 'created_at', 'rejection_reason')
                    )

                    order_data = {
                        'id': ride.ride_id,
                        'order_type': order_type,
                        'date': ride.ride_date.date() if ride.ride_date else None,
                        'time': ride.ride_date.time() if ride.ride_date else None,
                        'created_at': ride.created_at,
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
                        'note': ride.note,
                        'need_stair': ride.need_stair,
                        'companion_id': ride.companion_id,
                        'companion_name': ride.companion.name if ride.companion else None,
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
            return_orders = serialize_rides(return_rides, 'return_trip')

            # ----- 取得今日所有組員的行程 -----
            from django.utils import timezone
            from datetime import timedelta
            try:
                today = timezone.localtime().date()
            except Exception:
                today = timezone.now().date()
                
            today_rides = Rides.objects.filter(
                driver_id__in=member_ids,
                ride_date__date=today,
                status__in=['scheduled', 'ongoing', 'completed']
            ).select_related('passenger')

            driver_schedules = {m_id: [] for m_id in member_ids}
            for tr in today_rides:
                ride_dt = tr.ride_date if timezone.is_aware(tr.ride_date) else timezone.make_aware(tr.ride_date)
                local_time = timezone.localtime(ride_dt)
                end_time = local_time + timedelta(hours=2) # 預設行程為兩小時供參考
                driver_schedules[tr.driver_id].append({
                    'id': tr.ride_id,
                    'time': local_time.strftime('%H:%M'),
                    'end_time': end_time.strftime('%H:%M'),
                    'pickup_district': tr.pickup_address[:3] if tr.pickup_address else "未知", # 簡單抓前3字當作區
                    'dropoff_district': tr.dropoff_address[:3] if tr.dropoff_address else "未知",
                    'passenger': tr.passenger.passenger_name if tr.passenger else "未知",
                    'pickup': tr.pickup_address,
                    'dropoff': tr.dropoff_address,
                    'status': tr.status,
                })
                
            # 將今日行程按時間排序
            for m_id in driver_schedules:
                driver_schedules[m_id].sort(key=lambda x: x['time'])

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
                    'today_rides': driver_schedules[member.driver_id],
                    'today_trip_count': len(driver_schedules[member.driver_id])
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

        if not ride_id or not target_driver_id:
            return Response({'error': '缺少參數'}, status=400)

        try:
            ride = Rides.objects.select_related('passenger').get(ride_id=ride_id)
            target_driver = Drivers.objects.get(driver_id=target_driver_id)

            # 檢查是否已有待回覆或已接受的派遣
            if RideAssignments.objects.filter(
                ride=ride,
                status__in=['pending', 'accepted'],
            ).exists():
                return Response({'error': '此行程已有待回覆或已接受的派遣'}, status=409)

            # 回程單獨標記，其他維持原本媒合/重派邏輯
            if ride.ride_type == 'return':
                assign_type = 'return_trip'
            elif ride.passenger and ride.passenger.preferred_driver_id is not None:
                assign_type = 'team_assist'
            else:
                assign_type = 'new_match'

            is_self_assign = str(target_driver_id) == str(leader_driver_id)
            assignment_status = 'accepted' if is_self_assign else 'pending'

            # 建立派遣記錄；若組長派給自己，直接視為已接單
            assignment = RideAssignments.objects.create(
                ride=ride,
                driver=target_driver,
                team_id=target_driver.team_id,
                assignment_type=assign_type,
                status=assignment_status,
                created_at=timezone.now(),
                responded_at=timezone.now() if is_self_assign else None,
            )

            # 將行程掛到目標司機名下；若派給自己則直接完成接單
            ride.driver = target_driver
            ride.team = target_driver.team
            ride.status = 'scheduled'
            ride.assigned_driver_at = timezone.now() if is_self_assign else None
            ride.save()

            if (
                is_self_assign
                and assign_type == 'new_match'
                and ride.passenger
                and ride.passenger.preferred_driver_id is None
            ):
                ride.passenger.preferred_driver = target_driver
                ride.passenger.save(update_fields=['preferred_driver'])

            # 發送通知（通知失敗不影響搶單結果）
            try:
                if target_driver.user:
                    Notifications.objects.create(
                        user=target_driver.user,
                        type='dr_return_req' if assign_type == 'return_trip' else 'dr_assigned',
                        title='您有一筆回程派遣通知' if assign_type == 'return_trip' else '您有一筆新的行程 (組長指派)',
                        message=f"請確認行程：{ride.ride_date}",
                        metadata={'ride_id': ride.ride_id},
                        is_read=False,
                        created_at=timezone.now(),
                    )
                    print(f"🔔 已發送派單通知給司機 (Driver ID: {target_driver.driver_id})")
            except Exception as e:
                print(f'⚠️ 通知建立失敗（不影響搶單）: {e}')

            return Response({
                'status': 'success',
                'message': '組長已自行接單' if is_self_assign else '已派單，待司機確認是否接單',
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
            driver = Drivers.objects.select_related('user').get(driver_id=driver_id)
        except Rides.DoesNotExist:
            return Response({'error': '行程不存在'}, status=404)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        if RideAssignments.objects.filter(
            ride=ride,
            status='accepted',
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
        ride.assigned_driver_at = timezone.now()
        ride.save()

        if (
            assignment_type == 'new_match'
            and ride.passenger
            and ride.passenger.preferred_driver_id is None
        ):
            ride.passenger.preferred_driver = driver
            ride.passenger.save(update_fields=['preferred_driver'])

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
        rejection_reason = request.data.get('rejection_reason', '').strip()
        if not driver_id:
            return Response({'error': '缺少 driver_id'}, status=400)

        try:
            ride = Rides.objects.get(ride_id=ride_id)
            driver = Drivers.objects.get(driver_id=driver_id)
        except Rides.DoesNotExist:
            return Response({'error': '行程不存在'}, status=404)
        except Drivers.DoesNotExist:
            return Response({'error': '司機不存在'}, status=404)

        # 更新或建立拒單記錄
        updated_count = RideAssignments.objects.filter(
            ride=ride,
            driver=driver,
        ).exclude(status='rejected').update(
            status='rejected',
            rejection_reason=rejection_reason or None,
            responded_at=timezone.now()
        )

        if updated_count == 0:
            RideAssignments.objects.create(
                ride=ride,
                driver=driver,
                team_id=driver.team_id,
                assignment_type='reject',
                status='rejected',
                rejection_reason=rejection_reason or None,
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
            ride.status = 'abandoned'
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
            from ..models import Users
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
                dt.strptime(f'{date}T{time_str}', '%Y-%m-%dT%H:%M')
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
            status='scheduled',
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
        existing_teams = Teams.objects.filter(district_id=district_id).order_by('team_code')
        existing_count = existing_teams.count()
        # 用 A, B, C… 排列
        suffix = chr(ord('A') + existing_count)
        team_code = f"{district.district_name}{suffix}"

        # 建立小組
        team = Teams.objects.create(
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
        from ..models import Cities

        city_id = request.data.get('city_id')
        district_name = request.data.get('district_name', '').strip()

        if not city_id or not district_name:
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
        from ..models import TeamSplitRequests, Users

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
        from ..models import TeamSplitRequests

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
            from ..models import Users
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
        from ..models import TeamSplitRequests, Users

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

