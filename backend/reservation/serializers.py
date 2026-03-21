from rest_framework import serializers
from .models import (
    Users, Drivers, Passengers, Companions,
    Rides, RideAssignments, DriverStatus, Notifications,
    Products, BuyRecord, WishItems, Teams,
    Cities, Districts, RideCompanions, TeamSplitRequests,
)


# ============================================================
# 使用者
# ============================================================

class UserSerializer(serializers.ModelSerializer):
    """用於登入回應的用戶序列化器"""

    class Meta:
        model = Users
        fields = ['user_id', 'phone_number', 'user_role', 'created_at', 'updated_at']
        read_only_fields = ['user_id', 'created_at']


# ============================================================
# 行政區
# ============================================================

class CitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Cities
        fields = '__all__'


class DistrictSerializer(serializers.ModelSerializer):
    class Meta:
        model = Districts
        fields = '__all__'


# ============================================================
# 小組 & 司機
# ============================================================

class TeamSerializer(serializers.ModelSerializer):
    class Meta:
        model = Teams
        fields = '__all__'


class DriverSerializer(serializers.ModelSerializer):
    class Meta:
        model = Drivers
        fields = '__all__'


# ============================================================
# 乘客 & 陪同者
# ============================================================

class PassengerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Passengers
        fields = [
            'passenger_id',
            'user',
            'passenger_name',
            'id_number',
            'is_ltc_eligible',
            'ltc_subsidy_type',
            'home_address',
            'preferred_driver',
            'notes',
            'created_by',
            'created_at',
            'updated_at',
        ]


class CompanionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Companions
        fields = '__all__'


# ============================================================
# 行程 (核心)
# ============================================================

class RideSerializer(serializers.ModelSerializer):
    """行程序列化器 — 回傳乘客名稱、司機名稱等額外欄位"""

    passenger_name = serializers.SerializerMethodField()
    driver_name = serializers.SerializerMethodField()

    def get_passenger_name(self, obj):
        if obj.passenger:
            return obj.passenger.passenger_name
        return None

    def get_driver_name(self, obj):
        if obj.driver:
            return obj.driver.driver_name
        return None

    class Meta:
        model = Rides
        fields = [
            'ride_id',
            'passenger', 'passenger_name',
            'is_subsidized',
            'driver', 'driver_name',
            'ride_purpose', 'ride_date',
            'companion',
            'pickup_address', 'dropoff_address',
            'pickup_location', 'dropoff_location',
            'pickup_description', 'dropoff_description',
            'note', 'need_stair',
            'status', 'ride_type',
            'team',
            'assigned_driver_at', 'completed_at',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['ride_id', 'created_at']


class RideCompanionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RideCompanions
        fields = '__all__'


# ============================================================
# 派遣記錄
# ============================================================

class RideAssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = RideAssignments
        fields = '__all__'


# ============================================================
# 加值服務
# ============================================================

class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Products
        fields = '__all__'


class BuyRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = BuyRecord
        fields = '__all__'


class WishItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = WishItems
        fields = '__all__'


# ============================================================
# 系統狀態 & 通知
# ============================================================

class DriverStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = DriverStatus
        fields = ['status_id', 'driver', 'is_online', 'current_location', 'updated_at']

    def update(self, instance, validated_data):
        # 將前端傳來的 GeoJSON dict 轉換為 GIS Point 物件
        loc = validated_data.get('current_location')
        if isinstance(loc, dict) and loc.get('type') == 'Point':
            from django.contrib.gis.geos import Point
            coords = loc.get('coordinates', [])
            if len(coords) >= 2:
                validated_data['current_location'] = Point(coords[0], coords[1], srid=4326)
        return super().update(instance, validated_data)


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notifications
        fields = '__all__'


# ============================================================
# 管理功能 (拆組申請)
# ============================================================

class TeamSplitRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = TeamSplitRequests
        fields = '__all__'
