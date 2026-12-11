import binascii
import struct

from django.db import transaction
from django.db.models import Sum
from django.utils import timezone
from rest_framework import serializers

from reservation.models import (
    BuyRecord,
    Cities,
    Companions,
    Districts,
    DriverStatus,
    Drivers,
    FrequentLocations,
    Notifications,
    OrderStatusEnum,
    Passengers,
    PassengerFrequentRoutes,
    Products,
    RideAssignments,
    RideCompanions,
    RidePurposeEnum,
    RideStatusEnum,
    Rides,
    TeamSplitRequests,
    Teams,
    Users,
    WishItems,
)


def point_to_coords(value):
    if value in (None, ""):
        return None, None

    if hasattr(value, "x") and hasattr(value, "y"):
        return float(value.y), float(value.x)

    if isinstance(value, (list, tuple)) and len(value) >= 2:
        return float(value[1]), float(value[0])

    if not isinstance(value, str):
        return None, None

    try:
        clean = value.strip()
        if (
            len(clean) >= 32
            and all(char in "0123456789ABCDEFabcdef" for char in clean)
        ):
            data = binascii.unhexlify(clean)
            endian = "<" if data[0] == 1 else ">"
            x, y = struct.unpack(endian + "dd", data[-16:])
            return float(y), float(x)

        if "POINT" in clean.upper():
            content = (
                clean.upper()
                .replace("SRID=4326;", "")
                .replace("POINT", "")
                .replace("(", "")
                .replace(")", "")
                .replace(",", " ")
            )
            parts = content.split()
            if len(parts) >= 2:
                return float(parts[1]), float(parts[0])
    except (TypeError, ValueError, binascii.Error, struct.error):
        return None, None

    return None, None


def coords_to_point(lat, lng):
    if lat in (None, "") or lng in (None, ""):
        return None

    try:
        lat_value = float(lat)
        lng_value = float(lng)
    except (TypeError, ValueError):
        return None

    return f"POINT({lng_value} {lat_value})"


def geojson_to_point(value):
    if isinstance(value, dict) and value.get("type") == "Point":
        coordinates = value.get("coordinates", [])
        if len(coordinates) >= 2:
            try:
                from django.contrib.gis.geos import Point

                return Point(float(coordinates[0]), float(coordinates[1]), srid=4326)
            except (TypeError, ValueError):
                return None

    return None


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = Users
        fields = ["user_id", "phone_number", "user_role", "created_at"]
        read_only_fields = ["user_id", "created_at"]


class FrequentLocationSerializer(serializers.ModelSerializer):
    lat = serializers.SerializerMethodField()
    lng = serializers.SerializerMethodField()

    def get_lat(self, obj):
        return point_to_coords(obj.location)[0]

    def get_lng(self, obj):
        return point_to_coords(obj.location)[1]

    def to_internal_value(self, data):
        validated = super().to_internal_value(data)
        location = coords_to_point(data.get("lat"), data.get("lng"))
        if location is not None:
            validated["location"] = location
        return validated

    class Meta:
        model = FrequentLocations
        fields = [
            "location_id",
            "passenger",
            "name",
            "address",
            "detail",
            "lat",
            "lng",
            "created_at",
        ]
        read_only_fields = ["location_id", "created_at"]


class PassengerFrequentRouteSerializer(serializers.ModelSerializer):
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
        validated = super().to_internal_value(data)

        pickup_location = coords_to_point(data.get("pickup_lat"), data.get("pickup_lng"))
        if pickup_location is not None:
            validated["pickup_location"] = pickup_location

        dropoff_location = coords_to_point(data.get("dropoff_lat"), data.get("dropoff_lng"))
        if dropoff_location is not None:
            validated["dropoff_location"] = dropoff_location

        return validated

    class Meta:
        model = PassengerFrequentRoutes
        fields = [
            "route_id",
            "passenger",
            "pickup_name",
            "pickup_address",
            "pickup_location",
            "pickup_description",
            "pickup_lat",
            "pickup_lng",
            "dropoff_name",
            "dropoff_address",
            "dropoff_location",
            "dropoff_description",
            "dropoff_lat",
            "dropoff_lng",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["route_id", "created_at", "updated_at"]


class PassengerSerializer(serializers.ModelSerializer):
    frequent_locations = FrequentLocationSerializer(many=True, read_only=True)
    user_id = serializers.SerializerMethodField()
    preferred_driver_name = serializers.SerializerMethodField()
    preferred_driver_phone = serializers.SerializerMethodField()
    phone = serializers.CharField(
        source="passenger_phone",
        required=False,
        allow_null=True,
        allow_blank=True,
    )
    note = serializers.CharField(
        source="notes",
        required=False,
        allow_null=True,
        allow_blank=True,
    )
    home_lat = serializers.SerializerMethodField()
    home_lng = serializers.SerializerMethodField()

    def get_home_lat(self, obj):
        return point_to_coords(obj.home_location)[0]

    def get_home_lng(self, obj):
        return point_to_coords(obj.home_location)[1]

    def get_user_id(self, obj):
        return obj.user_id

    def get_preferred_driver_name(self, obj):
        return obj.preferred_driver.driver_name if obj.preferred_driver else ""

    def get_preferred_driver_phone(self, obj):
        if obj.preferred_driver and obj.preferred_driver.user:
            return obj.preferred_driver.user.phone_number
        return ""

    def to_internal_value(self, data):
        validated = super().to_internal_value(data)
        home_location = coords_to_point(
            data.get("home_lat") or data.get("lat"),
            data.get("home_lng") or data.get("lng"),
        )
        if home_location is not None:
            validated["home_location"] = home_location
        return validated

    class Meta:
        model = Passengers
        fields = [
            "passenger_id",
            "user",
            "user_id",
            "passenger_name",
            "passenger_phone",
            "phone",
            "id_number",
            "is_ltc_eligible",
            "ltc_subsidy_type",
            "care_level",
            "home_address",
            "home_location",
            "home_lat",
            "home_lng",
            "need_stair",
            "preferred_driver",
            "preferred_driver_name",
            "preferred_driver_phone",
            "note",
            "notes",
            "created_by",
            "created_at",
            "updated_at",
            "frequent_locations",
        ]
        read_only_fields = ["passenger_id", "created_at", "updated_at"]


class CitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Cities
        fields = "__all__"


class DistrictSerializer(serializers.ModelSerializer):
    class Meta:
        model = Districts
        fields = "__all__"


class TeamSerializer(serializers.ModelSerializer):
    class Meta:
        model = Teams
        fields = "__all__"


class DriverSerializer(serializers.ModelSerializer):
    class Meta:
        model = Drivers
        fields = "__all__"


class CompanionSerializer(serializers.ModelSerializer):
    user_id = serializers.SerializerMethodField()

    def get_user_id(self, obj):
        return obj.user_id

    class Meta:
        model = Companions
        fields = "__all__"


class RideSerializer(serializers.ModelSerializer):
    passenger_name = serializers.SerializerMethodField()
    passenger_phone = serializers.SerializerMethodField()
    passenger_is_ltc_eligible = serializers.ReadOnlyField(
        source="passenger.is_ltc_eligible"
    )
    driver_name = serializers.SerializerMethodField()
    driver_phone = serializers.SerializerMethodField()
    driver_plate = serializers.SerializerMethodField()
    companion_id = serializers.SerializerMethodField()
    companion_name = serializers.SerializerMethodField()
    companion_phone = serializers.SerializerMethodField()
    companion_relationship = serializers.SerializerMethodField()
    companions = serializers.SerializerMethodField()
    companion_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False,
    )
    pickup_lat = serializers.SerializerMethodField()
    pickup_lng = serializers.SerializerMethodField()
    dropoff_lat = serializers.SerializerMethodField()
    dropoff_lng = serializers.SerializerMethodField()

    def get_passenger_name(self, obj):
        return obj.passenger.passenger_name if obj.passenger else None

    def get_passenger_phone(self, obj):
        return obj.passenger.passenger_phone if obj.passenger else None

    def get_driver_name(self, obj):
        return obj.driver.driver_name if obj.driver else None

    def get_driver_phone(self, obj):
        if obj.driver and obj.driver.user:
            return obj.driver.user.phone_number
        return None

    def get_driver_plate(self, obj):
        return obj.driver.plate_number if obj.driver else None

    def _get_ride_companion_links(self, obj):
        if hasattr(obj, "companion_links"):
            return obj.companion_links

        related_manager = getattr(obj, "ridecompanions_set", None)
        if related_manager is None:
            return []

        return related_manager.select_related("companion").all()

    def _get_companion_objects(self, obj):
        links = self._get_ride_companion_links(obj)
        return [
            link.companion
            for link in links
            if getattr(link, "companion", None) is not None
        ]

    def get_companions(self, obj):
        companions = []
        for companion in self._get_companion_objects(obj):
            companions.append(
                {
                    "id": companion.companion_id,
                    "companion_id": companion.companion_id,
                    "name": companion.name,
                    "phone": companion.companion_phone_number,
                    "companion_phone_number": companion.companion_phone_number,
                    "relationship": companion.relationship,
                    "is_primary_contactor": getattr(
                        companion, "is_primary_contactor", False
                    ),
                }
            )
        return companions

    def _get_primary_companion(self, obj):
        companions = self._get_companion_objects(obj)
        return companions[0] if companions else None

    def get_companion_id(self, obj):
        companion = self._get_primary_companion(obj)
        return companion.companion_id if companion else None

    def get_companion_name(self, obj):
        companion = self._get_primary_companion(obj)
        return companion.name if companion else None

    def get_companion_phone(self, obj):
        companion = self._get_primary_companion(obj)
        return companion.companion_phone_number if companion else None

    def get_companion_relationship(self, obj):
        companion = self._get_primary_companion(obj)
        return companion.relationship if companion else None

    driver_location_lat = serializers.SerializerMethodField()
    driver_location_lng = serializers.SerializerMethodField()

    def get_ride_purpose_label(self, obj):
        return dict(RidePurposeEnum.choices).get(obj.ride_purpose, obj.ride_purpose)

    def get_status_label(self, obj):
        return dict(RideStatusEnum.choices).get(obj.status, obj.status)

    def get_driver_location_lat(self, obj):
        if obj.driver:
            from reservation.models import DriverStatus
            status_obj = DriverStatus.objects.filter(driver=obj.driver).order_by('-updated_at').first()
            if status_obj and status_obj.current_location:
                return status_obj.current_location.y
        return None

    def get_driver_location_lng(self, obj):
        if obj.driver:
            from reservation.models import DriverStatus
            status_obj = DriverStatus.objects.filter(driver=obj.driver).order_by('-updated_at').first()
            if status_obj and status_obj.current_location:
                return status_obj.current_location.x
        return None

    def get_pickup_lat(self, obj):
        return point_to_coords(obj.pickup_location)[0]

    def get_pickup_lng(self, obj):
        return point_to_coords(obj.pickup_location)[1]

    def get_dropoff_lat(self, obj):
        return point_to_coords(obj.dropoff_location)[0]

    def get_dropoff_lng(self, obj):
        return point_to_coords(obj.dropoff_location)[1]

    def validate(self, data):
        passenger = data.get("passenger", getattr(self.instance, 'passenger', None))

        if passenger:
            is_subsidized = data.get("is_subsidized", getattr(self.instance, 'is_subsidized', False))
            if not passenger.is_ltc_eligible:
                data["is_subsidized"] = False
                data["ride_purpose"] = "non_medical"
            else:
                if is_subsidized:
                    data["ride_purpose"] = "medical"
                else:
                    data["ride_purpose"] = "non_medical"

        # [NEW] 強制 parent_ride 唯一性 (一筆去程只能有一筆回程)
        parent_ride = data.get("parent_ride")
        if parent_ride:
            qs = Rides.objects.filter(parent_ride=parent_ride)
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)
            if qs.exists():
                raise serializers.ValidationError({"parent_ride": "此行程已經有預約過回程紀錄，不可重複預約。"})

        return data

    def to_internal_value(self, data):
        validated = super().to_internal_value(data)

        pickup_location = coords_to_point(data.get("pickup_lat"), data.get("pickup_lng"))
        if pickup_location is not None:
            validated["pickup_location"] = pickup_location

        dropoff_location = coords_to_point(
            data.get("dropoff_lat"), data.get("dropoff_lng")
        )
        if dropoff_location is not None:
            validated["dropoff_location"] = dropoff_location

        return validated

    def _replace_ride_companions(self, ride, companion_ids):
        RideCompanions.objects.filter(ride=ride).delete()
        if not companion_ids:
            return

        RideCompanions.objects.bulk_create(
            [
                RideCompanions(ride=ride, companion_id=companion_id)
                for companion_id in companion_ids
            ]
        )

    @transaction.atomic
    def create(self, validated_data):
        companion_ids = validated_data.pop("companion_ids", [])
        ride = super().create(validated_data)
        self._replace_ride_companions(ride, companion_ids)
        return ride

    @transaction.atomic
    def update(self, instance, validated_data):
        companion_ids = validated_data.pop("companion_ids", None)
        if "status" in validated_data:
            next_status = validated_data["status"]
            if next_status == "completed":
                validated_data["completed_at"] = timezone.now()
            elif instance.status == "completed":
                validated_data["completed_at"] = None
        ride = super().update(instance, validated_data)
        if companion_ids is not None:
            self._replace_ride_companions(ride, companion_ids)
        return ride

    class Meta:
        model = Rides
        fields = [
            "ride_id",
            "passenger",
            "passenger_name",
            "passenger_phone",
            "passenger_is_ltc_eligible",
            "is_subsidized",
            "driver",
            "driver_name",
            "driver_phone",
            "driver_plate",
            "ride_purpose",
            "ride_date",
            "companion_id",
            "companion_name",
            "companion_phone",
            "companion_relationship",
            "companions",
            "companion_ids",
            "pickup_address",
            "dropoff_address",
            "pickup_location",
            "dropoff_location",
            "pickup_description",
            "dropoff_description",
            "pickup_lat",
            "pickup_lng",
            "dropoff_lat",
            "dropoff_lng",
            "note",
            "need_stair",
            "status",
            "ride_type",
            "driver_location_lat",
            "driver_location_lng",
            "verification_code",
            "parent_ride",
            "team",
            "assigned_driver_at",
            "departure_at",
            "estimated_arrival_at",
            "completed_at",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["ride_id", "created_at", "updated_at"]


class RideCompanionSerializer(serializers.ModelSerializer):
    class Meta:
        model = RideCompanions
        fields = "__all__"


class RideAssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = RideAssignments
        fields = "__all__"


class ProductSerializer(serializers.ModelSerializer):
    current_quantity = serializers.SerializerMethodField()

    class Meta:
        model = Products
        fields = "__all__"

    def get_current_quantity(self, obj):
        valid_statuses = [
            OrderStatusEnum.CONFIRMED,
            OrderStatusEnum.SHIPPED,
            OrderStatusEnum.COMPLETED,
        ]
        return (
            BuyRecord.objects.filter(
                product=obj, order_status__in=valid_statuses
            ).aggregate(total=Sum("amount"))["total"]
            or 0
        )


class BuyRecordSerializer(serializers.ModelSerializer):
    product_name = serializers.ReadOnlyField(source="product.product_name")
    price = serializers.ReadOnlyField(source="product.price")
    user_id = serializers.ReadOnlyField(source="passenger.id")

    class Meta:
        model = BuyRecord
        fields = "__all__"

    def update(self, instance, validated_data):
        # 如果有更新數量，則重新計算總價
        amount = validated_data.get("amount", instance.amount)
        product = instance.product  # 產品通常不會在修改訂單時更換，但保險起見從實例抓
        
        if "amount" in validated_data:
            instance.total_price = product.price * amount
            
        return super().update(instance, validated_data)


class WishItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = WishItems
        fields = "__all__"


class DriverStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = DriverStatus
        fields = ["status_id", "driver", "is_online", "current_location", "updated_at"]

    def update(self, instance, validated_data):
        current_location = validated_data.get("current_location")
        point = geojson_to_point(current_location)
        if point is not None:
            validated_data["current_location"] = point
        return super().update(instance, validated_data)


class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notifications
        fields = "__all__"


class TeamSplitRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = TeamSplitRequests
        fields = "__all__"
