from django.shortcuts import render
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from rest_framework.exceptions import ValidationError

# 匯入 Models
from .models import DriverProfile, Reservation, Users

# 匯入 Serializers
from .serializers import ReservationSerializer, DriverStatusSerializer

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

    # 新增預約的邏輯 (包含電話肉搜 & 狀態判斷)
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
        
        # 5. 存檔
        serializer.save(
            user=target_user, 
            status=final_status
        )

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
        # 也就是排除掉 'pending' (衝突/待接) 和 'cancelled' (已取消)
        reservations = Reservation.objects.filter(
            driver_profile_id=driver_id,
            # 指定只抓這些狀態
            status__in=['confirmed', 'completed', '預約成功', '已完成', '進行中', '已接受'] 
        ).exclude(
            is_driver_hidden=True # 同時也要排除司機手動隱藏的
        ).select_related('user')

        events = []
        for res in reservations:
            # ... (下面的轉換邏輯保持不變) ...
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
    """
    [GET] /api/team-dispatch/?driver_id=2
    功能：
    1. 檢查該 driver_id 是否為組長
    2. 找出同組的所有隊員
    3. 抓出指派給該組，且狀態為 "pending" (待分配) 的訂單
    """
    def get(self, request):
        current_driver_id = request.query_params.get('driver_id')
        
        if not current_driver_id:
            return Response({'error': 'Missing driver_id'}, status=400)

        try:
            # 1. 取得當前司機 (組長)
            leader = DriverProfile.objects.get(id=current_driver_id)
            
            # 2. 權限檢查
            if not leader.is_team_leader:
                return Response({'error': '權限不足：您不是組長'}, status=403)

            # 3. 找出同組的所有組員
            if leader.team_id:
                team_members = DriverProfile.objects.filter(team_id=leader.team_id)
            else:
                team_members = DriverProfile.objects.filter(id=leader.id)

            member_ids = [m.id for m in team_members]

            # 4. 【關鍵設定】只抓出 "pending" 的訂單
            # 如果訂單已經是 confirmed (系統自動接單)，組長就不會在這裡看到
            pending_orders = Reservation.objects.filter(
                driver_profile_id__in=member_ids,
                status__in=['pending', '預約中', '待接'] 
            ).select_related('user', 'driver_profile')

            # 5. 組裝資料
            orders_data = []
            for res in pending_orders:
                # 處理乘客名稱 (優先顯示 App 會員名，沒有則顯示電話客名)
                p_name = res.user.name if res.user else (res.guest_name or "未知")
                
                # 判斷這張單目前掛在誰頭上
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

            # 6. 組裝組員名單
            members_data = []
            for member in team_members:
                # 這裡加上狀態燈號，讓組長知道誰有空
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

    # PATCH (派單功能) 維持不變
    def patch(self, request):
        res_id = request.data.get('reservation_id')
        target_driver_id = request.data.get('driver_id')

        if not res_id or not target_driver_id:
            return Response({'error': '缺少參數'}, status=400)

        try:
            reservation = Reservation.objects.get(id=res_id)
            reservation.driver_profile_id = target_driver_id
            reservation.status = 'confirmed' # 派單後，狀態變更為已確認
            reservation.save()
            
            return Response({'status': 'success', 'message': '派單成功'})
            
        except Reservation.DoesNotExist:
            return Response({'error': '訂單不存在'}, status=404)

# ==========================================
# 5. 司機狀態更新
# ==========================================
class DriverStatusUpdateView(generics.RetrieveUpdateAPIView):
    queryset = DriverProfile.objects.all()
    serializer_class = DriverStatusSerializer