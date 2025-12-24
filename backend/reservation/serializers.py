from rest_framework import serializers
from .models import Reservation, DriverProfile, DriverNotifications, DriverStatus
class ReservationSerializer(serializers.ModelSerializer):
    """
    這個 Serializer 會自動 "翻譯" Reservation model
    並且處理額外的電話查詢邏輯
    """
    
    # 1. [輸出] 顯示乘客姓名 (Read Only)
    # 設定 source='user.name'，它會自動去關聯的 User 表抓 name 欄位
    passenger_name = serializers.ReadOnlyField(source='user.name')

    # 2. [輸入] 接收乘客電話 (Write Only)
    # 這欄位不在 Reservation 資料表裡，但前端會傳過來，我們要用它來找人
    passenger_phone = serializers.CharField(
        write_only=True, 
        required=False, 
        allow_blank=True
    )
    user_name = serializers.CharField(source='user.name', read_only=True)
    class Meta:
        model = Reservation
        
        # 記得把新加的兩個欄位也放進來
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
            'create_at',
            'passenger_name',  # <--- 新增：回傳給前端顯示用
            'passenger_phone',  # <--- 新增：接收前端傳來的電話
            'is_driver_hidden',  # 給司機刪除行程用的欄位  
            'user_name',
        ]
        
        read_only_fields = ['id', 'create_at']

class DriverStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = DriverStatus
        # 我們允許更新 status 和 is_available 等欄位
        fields = ['id', 'status', 'is_available', 'driver_profile']

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = DriverNotifications
        fields = '__all__'