from rest_framework import serializers
from .models import Reservation, DriverProfile, DriverNotifications, DriverStatus, Users


class ReservationSerializer(serializers.ModelSerializer):
    """
    這個 Serializer 會自動 "翻譯" Reservation model
    並且處理額外的電話查詢邏輯
    """
    
    # 1. [輸出] 顯示乘客姓名 (Read Only)
    # 🔥 user_id 是 BigIntegerField，需要手動查詢 Users
    passenger_name = serializers.SerializerMethodField()

    # 2. [輸入] 接收乘客電話 (Write Only)
    # 這欄位不在 Reservation 資料表裡，但前端會傳過來，我們要用它來找人
    passenger_phone = serializers.CharField(
        write_only=True, 
        required=False, 
        allow_blank=True
    )
    
    # 🔥 user_name 也需要使用 SerializerMethodField
    user_name = serializers.SerializerMethodField()
    
    # 🔥 新增：回傳乘客電話號碼 (Read Only)
    passenger_phone_display = serializers.SerializerMethodField()
    
    # 🔥 新增：回傳司機名稱
    driver_name = serializers.SerializerMethodField()

    def get_passenger_name(self, obj):
        """根據 user_id 查詢使用者姓名"""
        if obj.user_id:
            try:
                user = Users.objects.get(id=obj.user_id)
                return user.name
            except Users.DoesNotExist:
                return None
        return None

    def get_user_name(self, obj):
        """根據 user_id 查詢使用者姓名"""
        return self.get_passenger_name(obj)

    def get_passenger_phone_display(self, obj):
        """根據 user_id 查詢使用者電話號碼"""
        if obj.user_id:
            try:
                user = Users.objects.get(id=obj.user_id)
                return user.phone_number
            except Users.DoesNotExist:
                return None
        return None

    def get_driver_name(self, obj):
        """根據 owner_driver 查詢司機名稱"""
        if obj.owner_driver:
            # 優先使用 DriverProfile.name，若無則使用關聯的 User.name
            if obj.owner_driver.name:
                return obj.owner_driver.name
            elif obj.owner_driver.user:
                return obj.owner_driver.user.name
        return None

    class Meta:
        model = Reservation
        
        # 🔥 更新欄位名稱：user -> user_id, driver_profile -> owner_driver
        fields = [
            'id', 
            'user_id',           # 🔥 改為 user_id (BigIntegerField)
            'owner_driver',      # 🔥 改為 owner_driver
            'executor_driver',   # 🔥 新增 executor_driver
            'pickup_location', 
            'dropoff_location', 
            'datetime', 
            'status',
            'reserve_type',
            'notes',
            'actual_fare',
            'create_at',
            'passenger_name',    # 回傳給前端顯示用
            'passenger_phone',   # 接收前端傳來的電話
            'is_driver_hidden',  # 給司機刪除行程用的欄位  
            'user_name',
            'driver_name',       # 🔥 新增：司機名稱
            'passenger_phone_display',  # 🔥 新增：乘客電話
            'pickup_lat',
            'pickup_lng',
            'dropoff_lat',
            'dropoff_lng',
            'estimated_duration',
            'actual_pickup_time',
            'actual_completion_time',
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


class UserSerializer(serializers.ModelSerializer):
    """用於登入回應的用戶序列化器"""
    role_name = serializers.SerializerMethodField()
    
    def get_role_name(self, obj):
        if obj.role:
            return obj.role.name
        return None
    
    class Meta:
        model = Users
        fields = ['id', 'name', 'email', 'phone_number', 'role', 'role_name', 'profile_image_url']