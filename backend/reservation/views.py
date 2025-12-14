from django.shortcuts import render
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from rest_framework.exceptions import ValidationError

# 匯入 Models
from .models import DriverProfile, Reservation, Users, DriverNotifications

# 匯入 Serializers
from .serializers import ReservationSerializer, DriverStatusSerializer, NotificationSerializer

# ==========================================
# 1. 預約列表與新增 (整合版)
# ==========================================
class ReservationListCreateView(generics.ListCreateAPIView):
    # 指定翻譯官
    serializer_class = ReservationSerializer

    # 【重要】必須保留這個方法，歷史紀錄查詢才不會壞掉
    def get_queryset(self):
        # 先拿到所有的預約
        queryset = Reservation.objects.all().order_by('-create_at')
        
        # 看看網址有沒有帶 "user_id"
        user_id = self.request.query_params.get('user_id')
        
        # 如果有帶 user_id，就過濾
        if user_id is not None:
            queryset = queryset.filter(user=user_id)
            
        return queryset

    # 新增預約的邏輯 (包含電話肉搜 & 狀態判斷 & 🔥通知發送)
    def perform_create(self, serializer):
        # 1. 取得驗證後的資料
        request_data = serializer.validated_data
        driver = request_data.get('driver_profile')
        booking_time = request_data.get('datetime')
        
        # 2. 處理電話號碼 (從 validated_data 取出並移除)
        phone_input = None
        if 'passenger_phone' in serializer.validated_data:
            phone_input = serializer.validated_data.pop('passenger_phone')
        
        target_user = request_data.get('user') # 預設 User
        
        # 3. 肉搜邏輯：如果沒指定 User 但有電話，嘗試去 Users 表找人
        if not target_user and phone_input:
            try:
                target_user = Users.objects.get(phone_number=phone_input)
                print(f"🎉 找到對應 APP 用戶：{target_user.name}")
            except Users.DoesNotExist:
                print("查無此電話會員，存為路人訂單")
                target_user = None

        # 4. 決定訂單狀態 (結合你之前的衝突檢查邏輯)
        final_status = 'pending' # 預設

        # 如果是司機自己新增的 (driver 有值)，直接確認
        if driver and not target_user: # 假設是純電話單，直接確認
             final_status = 'confirmed'
        
        # 如果是 APP 預約 (有 user)，檢查衝突
        elif driver and booking_time:
            # 設定緩衝時間
            buffer_hours = 2
            min_time = booking_time - timedelta(hours=buffer_hours)
            max_time = booking_time + timedelta(hours=buffer_hours)

            has_conflict = Reservation.objects.filter(
                driver_profile=driver,
                datetime__range=(min_time, max_time),
                status__in=['confirmed', 'completed', '進行中', '已接受', '預約成功']
            ).exists()

            if not has_conflict:
                final_status = 'confirmed' # 沒衝突，直接確認
            else:
                final_status = 'pending'   # 有衝突，轉待接單
        
        # 5. 存檔 (⚠️注意：用變數 reservation 接住存檔後的物件)
        reservation = serializer.save(
            user=target_user, 
            status=final_status
        )

        # 🔥🔥🔥 6. 新增通知邏輯 (User Story 5.1.2) 🔥🔥🔥
        # 如果狀態確認是 "confirmed" 且有指定司機，就發送通知
        if final_status == 'confirmed' and reservation.driver_profile:
            try:
                # 直接取得 DriverProfile 物件
                driver_obj = reservation.driver_profile
                
                DriverNotifications.objects.create(
                    driver=driver_obj,  # 🔥 改存 driver (對應資料庫修改)
                    # user=driver_obj.user, # 這行可以拿掉了，因為我們改用 driver 欄位
                    title="您有一筆新的預約訂單",
                    message=f"乘客將於 {reservation.datetime.strftime('%H:%M')} 在 {reservation.pickup_location} 上車，請前往確認。",
                    reservation=reservation, # 連結訂單ID，方便點擊跳轉
                    is_read=False
                )
                print(f"🔔 [系統通知] 已發送新訂單通知給司機 (Driver ID: {driver_obj.id})")
                
            except Exception as e:
                print(f"❌ 發送通知失敗: {e}")

# ==========================================
# 2. 單筆預約操作 (修改/取消/刪除)
# ==========================================
class ReservationDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    [GET, PUT, PATCH, DELETE] /api/reservation/<id>/
    負責處理單筆預約的操作，包含「取消預約」(PATCH status='cancelled')
    """
    queryset = Reservation.objects.all()
    serializer_class = ReservationSerializer

# ==========================================
# 3. 司機行事曆 (只看工作訂單)
# ==========================================
class DriverOrdersView(APIView):
    def get(self, request):
        driver_id = request.query_params.get('driver_id')
        if not driver_id:
            return Response({'error': '請提供 driver_id 參數'}, status=400)

        # 🔥 修改查詢邏輯：只顯示 "已確認" 或 "已完成" 的行程
        reservations = Reservation.objects.filter(
            driver_profile_id=driver_id,
            status__in=['confirmed', 'completed', '預約成功', '已完成', '進行中', '已接受'] 
        ).exclude(
            is_driver_hidden=True # 同時也要排除司機手動隱藏的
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
                p_name = res.user.name if res.user else (res.guest_name or "未知")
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
                status_emoji = "🟢" if member.status == 'available' else "🟠" if member.status == 'busy' else "⚪"
                members_data.append({
                    'id': member.id,
                    'name': f"{status_emoji} 司機 #{member.id} { '(組長)' if member.is_team_leader else ''}",
                    'status': member.status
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
            
            # 🔥 User Story 觸發點 B：組長手動指派給司機
            target_driver = DriverProfile.objects.get(id=target_driver_id)
            
            DriverNotifications.objects.create(
                driver=target_driver,  # 🔥 改存 driver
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
# 5. 司機狀態更新 & 通知列表
# ==========================================
class DriverStatusUpdateView(generics.RetrieveUpdateAPIView):
    queryset = DriverProfile.objects.all()
    serializer_class = DriverStatusSerializer

# ==========================================
# 5. 通知列表 (修正版：加入 driver_id 篩選)
# ==========================================
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        # 1. 嘗試取得前端傳來的 driver_id
        driver_id = self.request.query_params.get('driver_id')
        
        # 2. 嘗試取得前端傳來的 user_id (當作備用)
        user_id = self.request.query_params.get('user_id')
        
        # 🔥🔥🔥 關鍵修改：優先判斷 driver_id 🔥🔥🔥
        if driver_id:
            # 撈取 "driver_id" 欄位等於傳入值的通知
            return DriverNotifications.objects.filter(driver_id=driver_id).order_by('-created_at')
            
        elif user_id:
            # 如果沒有 driver_id，才用 user_id 找
            return DriverNotifications.objects.filter(user_id=user_id).order_by('-created_at')
            
        # 如果都沒傳，回傳空的
        return DriverNotifications.objects.none()

    # (Patch 方法保持不變，用來標示已讀)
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
# backend/reservation/views.py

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
            # 簡單計算結束時間 (+2小時)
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
                # 顏色邏輯：完成=綠色，其他=藍色
                'color': '#10b981' if res.status in ['completed', '已完成'] else '#3b82f6' 
            })

        # 🔥🔥🔥 關鍵修正：這行必須要在最外面 (跟 for 迴圈同層級)，不能縮進去！ 🔥🔥🔥
        return Response(events)