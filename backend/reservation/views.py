from django.shortcuts import render
from rest_framework import generics
from .models import Reservation
from .serializers import ReservationSerializer
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from rest_framework.views import APIView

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