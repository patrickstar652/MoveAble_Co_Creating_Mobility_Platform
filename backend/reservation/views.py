from django.shortcuts import render

# Create your views here.
from rest_framework import generics
from .models import Reservation
from .serializers import ReservationSerializer

class ReservationListCreateView(generics.ListCreateAPIView):
    # 指定翻譯官 (這行維持原樣)
    serializer_class = ReservationSerializer

    # 覆寫 "取得資料範圍" 的邏輯
    def get_queryset(self):
        # 1. 先拿到所有的預約
        queryset = Reservation.objects.all().order_by('-create_at')
        
        # 2. 看看網址有沒有帶 "user_id" 這個參數
        # (例如：/api/reservations/?user_id=5)
        user_id = self.request.query_params.get('user_id')
        
        # 3. 如果有帶 user_id，就過濾只要這個人的
        if user_id is not None:
            queryset = queryset.filter(user=user_id)
            
        return queryset