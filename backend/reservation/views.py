from django.shortcuts import render
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from rest_framework.exceptions import ValidationError

# 匯入 Models (請確保 models.py 有這些模型)
from .models import DriverProfile, Reservation, Users, DriverNotifications, DriverStatus, MemberProfile

# 匯入 Serializers (請確保 serializers.py 有對應設定)
from .serializers import ReservationSerializer, DriverStatusSerializer, NotificationSerializer

# ==========================================
# 1. 預約列表與新增 (整合組長查詢功能)
# ==========================================
class ReservationListCreateView(generics.ListCreateAPIView):
    serializer_class = ReservationSerializer

    def get_queryset(self):
        # 1. 基本查詢：取得所有預約，並預先抓取關聯資料以優化效能
        # select_related('user') 讓前端能拿到 user.name
        queryset = Reservation.objects.all().select_related('user', 'driver_profile').order_by('-create_at')
        
        # 2. 取得網址參數
        user_id = self.request.query_params.get('user_id')
        group_id = self.request.query_params.get('group_id') # 🔥 前端傳來的 group_id
        
        # 3. 過濾邏輯
        if user_id is not None:
            # 一般使用者：只看自己的
            queryset = queryset.filter(user_id=user_id)
            
        elif group_id is not None:
            # 🔥🔥🔥 組長邏輯：查詢該組別下所有司機的訂單 🔥🔥🔥
            # 假設：group_id 是指 DriverProfile 的 team_id
            # 1. 找出該組的所有司機 ID
            team_member_ids = DriverProfile.objects.filter(team_id=group_id).values_list('id', flat=True)
            
            # 2. 過濾出這些司機負責的訂單
            # 注意：如果您是要查「該組 使用者(Users)」的訂單，請將這裡改成 user__group_id=group_id
            queryset = queryset.filter(driver_profile_id__in=team_member_ids)

        return queryset

    # 新增預約的邏輯
    def perform_create(self, serializer):
        # 1. 取得驗證後的資料
        request_data = serializer.validated_data
        driver = request_data.get('driver_profile')
        booking_time = request_data.get('datetime')
        
        # 2. 處理電話號碼
        phone_input = None
        if 'passenger_phone' in serializer.validated_data:
            phone_input = serializer.validated_data.pop('passenger_phone')
        
        target_user = request_data.get('user')
        
        # 3. 肉搜邏輯
        if not target_user and phone_input:
            try:
                target_user = Users.objects.get(phone_number=phone_input)
                print(f"🎉 找到對應 APP 用戶：{target_user.name}")
            except Users.DoesNotExist:
                print("查無此電話會員，存為路人訂單")
                target_user = None

        # 🔥 新增：如果沒指定司機，自動從會員資料取得負責司機
        if not driver and target_user:
            try:
                member = MemberProfile.objects.get(user=target_user)
                if member.assigned_driver:
                    driver = member.assigned_driver
                    print(f"🚗 自動指派給會員的負責司機：Driver ID {driver.id}")
            except MemberProfile.DoesNotExist:
                print("⚠️ 此用戶沒有 member_profile，無法自動指派司機")

        # 4. 決定訂單狀態
        final_status = 'pending' 

        if driver and not target_user: 
             final_status = 'confirmed'
        elif driver and booking_time:
            buffer_hours = 2
            min_time = booking_time - timedelta(hours=buffer_hours)
            max_time = booking_time + timedelta(hours=buffer_hours)

            has_conflict = Reservation.objects.filter(
                driver_profile=driver,
                datetime__range=(min_time, max_time),
                status__in=['confirmed', 'completed', '進行中', '已接受', '預約成功']
            ).exists()

            if not has_conflict:
                final_status = 'confirmed'
            else:
                final_status = 'pending'
        
        # 5. 存檔 (🔥 包含自動指派的 driver)
        reservation = serializer.save(
            user=target_user, 
            driver_profile=driver,  # 🔥 包含自動從 member_profile 取得的司機
            status=final_status
        )

        # 6. 發送通知
        # 6. 發送通知
        # 🔥🔥🔥 修正：確保 driver_profile 存在才發送
        # 🔥🔥🔥 修正：同時填入 driver (Profile) 和 user (Account) 欄位
        if reservation.driver_profile:
            try:
                driver_obj = reservation.driver_profile
                
                # 判斷是「新預約」還是「需確認」
                title_text = "您有一筆新的預約訂單"
                if final_status == 'pending':
                    title_text = "您有一筆新的預約請求 (待確認)"

                DriverNotifications.objects.create(
                    driver=driver_obj,       # 對應 DriverProfile
                    user=driver_obj.user,    # 🔥 關鍵修正：必須填入 User (因為 model 沒設 nullable)
                    title=title_text,
                    message=f"乘客將於 {reservation.datetime.strftime('%H:%M')} 在 {reservation.pickup_location} 上車，請前往確認。",
                    reservation=reservation,
                    is_read=False
                )
                print(f"🔔 [系統通知] 已發送新訂單通知給司機 (Driver ID: {driver_obj.id}, User ID: {driver_obj.user.id})")
            except Exception as e:
                # 印出詳細錯誤以便 Debug
                print(f"❌ 發送通知失敗: {str(e)}")
                import traceback
                traceback.print_exc()

# ==========================================
# 2. 單筆預約操作 (修改/取消/刪除)
# ==========================================
class ReservationDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Reservation.objects.all()
    serializer_class = ReservationSerializer

# ==========================================
# 3. 司機行事曆 (修正縮排錯誤)
# ==========================================
class DriverOrdersView(APIView):
    def get(self, request):
        driver_id = request.query_params.get('driver_id')
        if not driver_id:
            return Response({'error': '請提供 driver_id 參數'}, status=400)

        # 查詢訂單
        reservations = Reservation.objects.filter(
            driver_profile_id=driver_id,
            status__in=[
                'confirmed', '預約成功', '已接受', '進行中',  
                'heading', '前往中',                       
                'arrived', '已抵達',                       
                'onboard', '行程中',                       
                'completed', '已完成'                      
            ]
        ).exclude(
            is_driver_hidden=True
        ).select_related('user')

        events = []
        for res in reservations:
            start_time = res.datetime
            end_time = start_time + timedelta(hours=2)
            passenger_name = res.user.name if res.user else (res.guest_name or "未知乘客")

            events.append({
                'id': res.id,
                'title': f'{passenger_name} - {res.pickup_location}', 
                'start': start_time,
                'end': end_time,
                'status': res.status,
                'pickup': res.pickup_location,
                'dropoff': res.dropoff_location,
                'color': '#10b981' if res.status in ['completed', '已完成'] else '#3b82f6' 
            })

        # 🔥 修正：return Response 必須在迴圈外面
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
                driver_profile_id__in=member_ids,
                status__in=['pending', '預約中', '待接'] 
            ).select_related('user', 'driver_profile')

            orders_data = []
            for res in pending_orders:
                p_name = res.user.name if res.user else "未知乘客"
                current_owner_id = res.driver_profile.id
                is_assigned_to_leader = (current_owner_id == leader.id)

                orders_data.append({
                    'id': res.id,
                    'date': res.datetime.date(),
                    'time': res.datetime.time(),
                    'pickup': res.pickup_location,
                    'dropoff': res.dropoff_location,
                    'passenger': p_name,
                    'status': res.status,
                    'current_driver_id': current_owner_id, 
                    'assigned_to': f"司機 #{current_owner_id} {'(我)' if is_assigned_to_leader else ''}"
                })

            members_data = []
            for member in team_members:
                # 🔥 從 driver_status 表取得狀態 (不是 driver_profile)
                try:
                    driver_status_obj = DriverStatus.objects.get(driver_profile_id=member.id)
                    member_status = driver_status_obj.status or 'offline'
                except DriverStatus.DoesNotExist:
                    member_status = 'offline'  # 如果沒有狀態記錄，預設離線
                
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
            reservation.driver_profile_id = target_driver_id
            reservation.status = 'confirmed'
            reservation.save()
            
            target_driver = DriverProfile.objects.get(id=target_driver_id)
            
            DriverNotifications.objects.create(
                driver=target_driver,
                user=target_driver.user,  # 🔥 關鍵：必須填入 User
                title="您有一筆新的預約訂單 (組長指派)",
                message=f"請確認行程：{reservation.datetime}",
                reservation=reservation,
                is_read=False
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
    lookup_field = 'driver_profile_id'  # 讓 URL 的 ID 對應到 driver_profile_id

    def get_object(self):
        import uuid  # 🔥 Import uuid
        # 取得 URL 中的 ID (或是從 query 參數)
        driver_id = self.kwargs.get(self.lookup_field)
        
        # 嘗試從 DriverStatus 找這名司機的紀錄，沒有就建立一個
        obj, created = DriverStatus.objects.get_or_create(
            driver_profile_id=driver_id,
            defaults={
                'id': uuid.uuid4,  # 🔥 自動產生 UUID
                'is_available': True, 
                'status': 'available'
            }
        )
        return obj

# ==========================================
# 6. 通知列表
# ==========================================
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        driver_id = self.request.query_params.get('driver_id')
        user_id = self.request.query_params.get('user_id')
        
        if driver_id:
            return DriverNotifications.objects.filter(driver_id=driver_id).order_by('-created_at')
        elif user_id:
            return DriverNotifications.objects.filter(user_id=user_id).order_by('-created_at')
            
        return DriverNotifications.objects.none()

    def patch(self, request):
        notif_id = request.data.get('id')
        if notif_id:
            try:
                notif = DriverNotifications.objects.get(id=notif_id)
                notif.is_read = True
                notif.save()
                return Response({'status': 'success'})
            except DriverNotifications.DoesNotExist:
                return Response({'error': 'Not found'}, status=404)
        return Response({'error': 'Missing id'}, status=400)
# views.py

# ... (保留上面的 imports)

# ==========================================
# 7. (修改後) 取得司機列表 API
# 功能：根據傳入的 leader_id，只回傳同組的司機
# ==========================================
class DriverListView(generics.ListAPIView):
    def get(self, request):
        # 1. 取得前端傳來的 leader_id (目前登入的組長 ID)
        leader_id = request.query_params.get('leader_id')
        
        # 預設查詢 (如果沒傳 ID，防呆用，或是回傳空)
        queryset = DriverProfile.objects.select_related('user')

        if leader_id:
            try:
                # 2. 找出這位組長的資料，看他是哪一組 (team_id)
                leader = DriverProfile.objects.get(id=leader_id)
                
                if leader.team_id:
                    # 3. 過濾：只抓取 team_id 相同的司機
                    queryset = queryset.filter(team_id=leader.team_id)
                    print(f"🔍 查詢同組司機: Leader ID={leader_id}, Team ID={leader.team_id}")
                else:
                    # 如果該組長沒有所屬隊伍，就只回傳他自己
                    queryset = queryset.filter(id=leader_id)
            except DriverProfile.DoesNotExist:
                # 查無此人，回傳空列表或錯誤
                return Response({'error': 'Leader ID not found'}, status=404)
        
        # 執行查詢
        drivers = queryset.all()

        data = []
        for driver in drivers:
            # 取得顯示名稱邏輯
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
                # 順便回傳 team_id 方便前端 debug 確認
                "team_id": driver.team_id 
            })
            
        return Response(data)