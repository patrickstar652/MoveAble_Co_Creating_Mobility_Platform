from django.shortcuts import render

# Create your views here.
from rest_framework import generics
from .models import Reservation
from .serializers import ReservationSerializer

class ReservationListCreateView(generics.ListCreateAPIView):
    # 1. 指定要查詢的資料範圍 (QuerySet)
    # 這裡設定為依照建立時間 (create_at) 倒序排列，新的在上面
    queryset = Reservation.objects.all().order_by('-create_at')
    
    # 2. 指定要使用的序列化器 (翻譯官)
    serializer_class = ReservationSerializer