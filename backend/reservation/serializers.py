from rest_framework import serializers
from .models import Reservation # 從你的 models.py 匯入 Reservation

class ReservationSerializer(serializers.ModelSerializer):
    """
    這個 Serializer 會自動 "翻譯" Reservation model
    """
    
    class Meta:
        model = Reservation  # 告訴 Serializer 要對應哪個 model
        
        # fields = '__all__'  # 包含 model 上的所有欄位
        
        # --- (推薦) 
        # 只包含你需要讓 React 讀寫的欄位 ---
        fields = [
            'id', 
            'user', 
            'driver_profile', 
            'pickup_location', 
            'dropoff_location', 
            'datetime', 
            'status',
            'reserve_type',
            'notes',
            'actual_fare',
            'create_at'
        ]
        
        # 告訴 Serializer 哪些欄位是 "唯讀" 的
        # (不應該由 React 前端在 "新增" 時提供)
        read_only_fields = ['id', 'create_at']