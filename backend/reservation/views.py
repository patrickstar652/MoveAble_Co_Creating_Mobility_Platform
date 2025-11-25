from django.shortcuts import render
from rest_framework import generics
from .models import DriverProfile, Reservation, Users
from .serializers import ReservationSerializer
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from rest_framework.views import APIView
from rest_framework.exceptions import ValidationError

class ReservationListCreateView(generics.ListCreateAPIView):
    # 指定翻譯官
    serializer_class = ReservationSerializer

    # 1. 查詢邏輯 (GET)
    def get_queryset(self):
        # 先拿到所有的預約
        queryset = Reservation.objects.all().order_by('-create_at')
        
        # 看看網址有沒有帶 "user_id"
        user_id = self.request.query_params.get('user_id')
        
        # 如果有帶 user_id，就過濾
        if user_id is not None:
            queryset = queryset.filter(user=user_id)
            
        return queryset

    # 2. 新增邏輯 (POST) - 在這裡加入檢查司機時間的功能
    def perform_create(self, serializer):
        # 取得前端傳來的驗證後資料
        request_data = serializer.validated_data
        driver = request_data.get('driver_profile')
        booking_time = request_data.get('datetime')

        # 預設狀態
        final_status = 'pending' 

        # 如果有指定司機且有時間，才進行檢查
        if driver and booking_time:
            # 設定緩衝時間 (前後 2 小時)
            buffer_hours = 2
            min_time = booking_time - timedelta(hours=buffer_hours)
            max_time = booking_time + timedelta(hours=buffer_hours)

            # 檢查該司機在該時段是否有 "有效訂單"
            # (排除已取消的，只看 已接受/已完成/進行中)
            has_conflict = Reservation.objects.filter(
                driver_profile=driver,
                datetime__range=(min_time, max_time),
                status__in=['confirmed', 'completed', '進行中', '已接受']
            ).exists()

            if not has_conflict:
                # ✅ 沒衝突 (為空) -> 設為 "confirmed" (已接受)
                # 注意：我建議用 confirmed 代表成功預約，completed 通常指跑完行程
                final_status = 'confirmed'
            else:
                # ❌ 有衝突 (沒空) -> 設為 "pending" (預約中/待接)
                final_status = 'pending'
        
        else:
            # 沒指定司機，一律設為 pending
            final_status = 'pending'

        # 強制寫入我們決定的狀態
        serializer.save(status=final_status)
class ReservationDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    [GET, PUT, PATCH, DELETE] /api/reservation/<id>/
    負責處理單筆預約的操作，包含「取消預約」(PATCH status='cancelled')
    """
    queryset = Reservation.objects.all()
    serializer_class = ReservationSerializer

class DriverOrdersView(APIView):
    """
    [GET] /api/driver-orders/?driver_id=1
    功能：只撈取 "工作訂單"，並轉成行事曆格式
    """
    def get(self, request):
        driver_id = request.query_params.get('driver_id')
        
        if not driver_id:
            return Response({'error': '請提供 driver_id 參數'}, status=400)

        # 1. 只撈該司機的訂單，且排除已取消的
        reservations = Reservation.objects.filter(
            driver_profile_id=driver_id
        ).exclude(status__in=['cancelled', '已取消']).select_related('user')

        # 2. 轉換成前端行事曆需要的 JSON 格式
        events = []
        for res in reservations:
            # 預設每趟行程 2 小時
            start_time = res.datetime
            end_time = start_time + timedelta(hours=2)
            
            # 處理乘客名稱
            passenger_name = res.user.name if res.user else "未知乘客"

            events.append({
                'id': res.id,
                'title': f'{passenger_name} - {res.pickup_location}', 
                'start': start_time,
                'end': end_time,
                'status': res.status,
                'pickup': res.pickup_location,
                'dropoff': res.dropoff_location,
                # 狀態顏色邏輯
                'color': '#10b981' if res.status == 'completed' else '#3b82f6' 
            })

        return Response(events)
class TeamDispatchView(APIView):
    """
    [GET] /api/team-dispatch/?driver_id=2
    功能：
    1. 檢查該 driver_id 是否為組長
    2. 找出同組的所有隊員 (ID 列表)
    3. 抓出「指派給該組任何成員」的 pending 訂單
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

            # 3. 找出同組的所有組員 (包含組長自己)
            # 如果 team_id 是 1，就會抓出 Driver 1 和 Driver 2
            if leader.team_id:
                team_members = DriverProfile.objects.filter(team_id=leader.team_id)
            else:
                # 如果沒分組，就只能看自己的
                team_members = DriverProfile.objects.filter(id=leader.id)

            # 把組員的 ID 變成一個列表，例如 [1, 2]
            member_ids = [member.id for member in team_members]

            # 4. 【關鍵修改】抓出屬於這個 Team 所有人的待分配訂單
            # 使用 driver_profile_id__in 來搜尋列表中的任何一人
            pending_orders = Reservation.objects.filter(
                driver_profile_id__in=member_ids,
                status__in=['pending', '預約中', '待接']
            ).select_related('user', 'driver_profile') # 順便抓 User 和 Driver 資料

            # 5. 組裝訂單資料
            orders_data = []
            for res in pending_orders:
                passenger_name = res.user.name if res.user else "未知"
                
                # 顯示目前這單掛在誰頭上
                current_owner_id = res.driver_profile.id
                is_assigned_to_leader = (current_owner_id == leader.id)

                orders_data.append({
                    'id': res.id,
                    'date': res.datetime.date(),
                    'time': res.datetime.time(),
                    'pickup': res.pickup_location,
                    'dropoff': res.dropoff_location,
                    'passenger': passenger_name,
                    'status': res.status,
                    # 讓前端知道目前這單是誰的
                    'current_driver_id': current_owner_id, 
                    'assigned_to': f"司機 #{current_owner_id} {'(我)' if is_assigned_to_leader else ''}"
                })

            # 6. 組裝組員名單 (給下拉選單用)
            members_data = []
            for member in team_members:
                members_data.append({
                    'id': member.id,
                    'name': f"司機 #{member.id} { '(組長)' if member.is_team_leader else ''}"
                })

            return Response({
                'is_leader': True,
                'team_id': leader.team_id,
                'orders': orders_data,
                'members': members_data
            })

        except DriverProfile.DoesNotExist:
            return Response({'error': 'Driver not found'}, status=404)

    # PATCH 維持不變
    # def patch(self, request):
    #     res_id = request.data.get('reservation_id')
    #     target_driver_id = request.data.get('driver_id')

    #     if not res_id or not target_driver_id:
    #         return Response({'error': '缺少參數'}, status=400)

    #     try:
    #         reservation = Reservation.objects.get(id=res_id)
    #         reservation.driver_profile_id = target_driver_id
    #         reservation.status = 'confirmed' # 派單後變更為已確認
    #         reservation.save()
            
    #         return Response({'status': 'success', 'message': '派單成功'})
            
    #     except Reservation.DoesNotExist:
    #         return Response({'error': '訂單不存在'}, status=404)


class ReservationListCreateView(generics.ListCreateAPIView):
    serializer_class = ReservationSerializer

    # ... (get_queryset 維持不變) ...

    def perform_create(self, serializer):
        # 1. 取得驗證後的資料
        request_data = serializer.validated_data
        driver = request_data.get('driver_profile')
        
        # 2. 取得前端傳來的電話號碼 (用來肉搜)
        phone_input = request_data.get('passenger_phone')
        
        target_user = None
        
        # 3. 肉搜邏輯 (這段維持不變)
        if phone_input:
            try:
                target_user = Users.objects.get(phone_number=phone_input)
                print(f"🎉 找到乘客了：{target_user.name} (ID: {target_user.id})")
            except Users.DoesNotExist:
                print("找不到此電話號碼的註冊會員")
                target_user = None

        # 4. 決定狀態 (維持不變)
        final_status = 'confirmed' if driver else 'pending'

        # 🔥🔥🔥 關鍵修改在這裡！ 🔥🔥🔥
        # 因為 'passenger_phone' 不是資料庫欄位，我們用完它之後，
        # 必須把它從 validated_data 中移除，否則 save() 時會報錯！
        if 'passenger_phone' in serializer.validated_data:
            serializer.validated_data.pop('passenger_phone')

        # 5. 存檔
        serializer.save(
            user=target_user, 
            status=final_status
        )