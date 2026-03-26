from rest_framework import serializers
from .models import (
    Users, Passengers, Drivers, Rides, Companions, RideCompanions,
    Notifications, DriverStatus, Teams, RideAssignments,
    FrequentLocations, Products
)


# ========== 使用者 ==========
class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = Users
        fields = ['user_id', 'phone_number', 'user_role', 'created_at']
        read_only_fields = ['user_id', 'created_at']
 
 
def point_to_coords(point_str):
    """將 POINT(lng lat) 轉為 (lat, lng)"""
    if not point_str or not isinstance(point_str, str) or not point_str.startswith('POINT'):
        return None, None
    try:
        # POINT(121.5 25.0) -> ['121.5', '25.0']
        content = point_str.replace('POINT(', '').replace(')', '').replace(',', ' ')
        parts = content.split()
        if len(parts) >= 2:
            return float(parts[1]), float(parts[0])
    except:
        pass
    return None, None
 
def coords_to_point(lat, lng):
    """將 (lat, lng) 轉為 POINT(lng lat)"""
    if lat is None or lng is None:
        return None
    return f"POINT({lng} {lat})"


# ========== 常用地點 ==========
class FrequentLocationSerializer(serializers.ModelSerializer):
    lat = serializers.SerializerMethodField()
    lng = serializers.SerializerMethodField()
 
    def get_lat(self, obj):
        return point_to_coords(obj.location)[0]
 
    def get_lng(self, obj):
        return point_to_coords(obj.location)[1]
 
    def to_internal_value(self, data):
        lat = data.get('lat')
        lng = data.get('lng')
        ret = super().to_internal_value(data)
        if lat is not None and lng is not None:
            ret['location'] = coords_to_point(lat, lng)
        return ret
 
    class Meta:
        model = FrequentLocations
        fields = ['location_id', 'passenger', 'name', 'address', 'detail', 'lat', 'lng', 'created_at']
        read_only_fields = ['location_id', 'created_at']


# ========== 乘客 ==========
class PassengerSerializer(serializers.ModelSerializer):
    frequent_locations = FrequentLocationSerializer(many=True, read_only=True)
    user_id = serializers.SerializerMethodField()
    preferred_driver_name = serializers.SerializerMethodField()
    preferred_driver_phone = serializers.SerializerMethodField()
    phone = serializers.CharField(source='passenger_phone', required=False, allow_null=True, allow_blank=True)
    note = serializers.CharField(source='notes', required=False, allow_null=True, allow_blank=True)

    home_lat = serializers.SerializerMethodField()
    home_lng = serializers.SerializerMethodField()
 
    def get_home_lat(self, obj):
        return point_to_coords(obj.home_location)[0]
 
    def get_home_lng(self, obj):
        return point_to_coords(obj.home_location)[1]

    def get_user_id(self, obj):
        return obj.user_id

    def get_preferred_driver_name(self, obj):
        return obj.preferred_driver.driver_name if obj.preferred_driver else ''

    def get_preferred_driver_phone(self, obj):
        return obj.preferred_driver.user.phone_number if obj.preferred_driver and obj.preferred_driver.user else ''
 
    def to_internal_value(self, data):
        lat = data.get('home_lat') or data.get('lat') # 支援兩種名稱
        lng = data.get('home_lng') or data.get('lng')
        ret = super().to_internal_value(data)
        if lat is not None and lng is not None:
            ret['home_location'] = coords_to_point(lat, lng)
        return ret
 
    class Meta:
        model = Passengers
        fields = [
            'passenger_id', 'user', 'user_id', 'passenger_name', 'id_number',
            'is_ltc_eligible', 'ltc_subsidy_type', 'care_level',
            'home_address', 'home_lat', 'home_lng',
            'phone', 'note', 'need_stair', 'preferred_driver', 'preferred_driver_name', 'preferred_driver_phone', 'notes', 'created_at',
            'frequent_locations',
        ]
        read_only_fields = ['passenger_id', 'created_at']


# ========== 司機 ==========
class DriverSerializer(serializers.ModelSerializer):
    class Meta:
        model = Drivers
        fields = [
            'driver_id', 'user', 'driver_name', 'id_number', 'gender',
            'plate_number', 'is_team_leader', 'team',
            'has_stair_climber', 'notes', 'created_at',
        ]
        read_only_fields = ['driver_id', 'created_at']


# ========== 行程 (核心) ==========
class RideSerializer(serializers.ModelSerializer):
    """行程序列化器 — 對應新的 rides 表"""

    # 額外輸出欄位 (read-only)
    passenger_name = serializers.SerializerMethodField()
    passenger_phone = serializers.SerializerMethodField()
    driver_name = serializers.SerializerMethodField()
    companion_name = serializers.SerializerMethodField()
    companion_phone = serializers.SerializerMethodField()
    companion_relationship = serializers.SerializerMethodField()

    def get_passenger_name(self, obj):
        if obj.passenger:
            return obj.passenger.passenger_name
        return None

    def get_passenger_phone(self, obj):
        if obj.passenger:
            return obj.passenger.passenger_phone
        return None

    def get_driver_name(self, obj):
        if obj.driver:
            return obj.driver.driver_name
        return None

    def get_companion_name(self, obj):
        if obj.companion:
            return obj.companion.companion_name
        return None

    def get_companion_phone(self, obj):
        if obj.companion:
            return obj.companion.companion_phone_number
        return None

    def get_companion_relationship(self, obj):
        if obj.companion:
            return obj.companion.relationship
        return None

    companions = serializers.SerializerMethodField()

    def get_companions(self, obj):
        rcs = RideCompanions.objects.filter(ride=obj).select_related('companion')
        return [
            {
                'id': rc.companion.companion_id,
                'name': rc.companion.companion_name,
                'phone': rc.companion.companion_phone_number,
                'relationship': rc.companion.relationship
            } for rc in rcs if rc.companion
        ]

    driver_phone = serializers.SerializerMethodField()
    driver_plate = serializers.SerializerMethodField()

    def get_driver_phone(self, obj):
        if obj.driver and obj.driver.user:
            return obj.driver.user.phone_number
        return None

    def get_driver_plate(self, obj):
        if obj.driver:
            return obj.driver.plate_number
        return None

    pickup_lat = serializers.SerializerMethodField()
    pickup_lng = serializers.SerializerMethodField()
    dropoff_lat = serializers.SerializerMethodField()
    dropoff_lng = serializers.SerializerMethodField()
 
    def get_pickup_lat(self, obj):
        return point_to_coords(obj.pickup_location)[0]
 
    def get_pickup_lng(self, obj):
        return point_to_coords(obj.pickup_location)[1]
 
    def get_dropoff_lat(self, obj):
        return point_to_coords(obj.dropoff_location)[0]
 
    def get_dropoff_lng(self, obj):
        return point_to_coords(obj.dropoff_location)[1]
 
    def to_internal_value(self, data):
        p_lat = data.get('pickup_lat')
        p_lng = data.get('pickup_lng')
        d_lat = data.get('dropoff_lat')
        d_lng = data.get('dropoff_lng')
        
        ret = super().to_internal_value(data)
        
        if p_lat is not None and p_lng is not None:
            ret['pickup_location'] = coords_to_point(p_lat, p_lng)
        if d_lat is not None and d_lng is not None:
            ret['dropoff_location'] = coords_to_point(d_lat, d_lng)
            
        return ret
 
    class Meta:
        model = Rides
        fields = [
            'ride_id',
            'passenger', 'passenger_name', 'passenger_phone',
            'driver', 'driver_name', 'driver_phone', 'driver_plate',
            'is_subsidized',
            'ride_purpose', 'ride_date',
            'companion', 'companion_name', 'companion_phone', 'companion_relationship',
            'companions',
            'pickup_address', 'dropoff_address',
            'pickup_description', 'dropoff_description',
            'pickup_lat', 'pickup_lng', 'dropoff_lat', 'dropoff_lng',
            'note', 'need_stair',
            'status', 'ride_type',
            'team',
            'assigned_driver_at', 'completed_at',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['ride_id', 'created_at', 'updated_at']


# ========== 陪同者 ==========
class CompanionSerializer(serializers.ModelSerializer):
    passenger_id = serializers.SerializerMethodField()

    def get_passenger_id(self, obj):
        return obj.passenger_id

    class Meta:
        model = Companions
        fields = '__all__'


# ========== 司機狀態 ==========
class DriverStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = DriverStatus
        fields = ['status_id', 'driver', 'is_online', 'updated_at']


# ========== 通知 ==========
class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notifications
        fields = '__all__'


# ========== 派遣紀錄 ==========
class RideAssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = RideAssignments
        fields = '__all__'


# ========== 產品 (加值服務) ==========
class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Products
        fields = '__all__'
