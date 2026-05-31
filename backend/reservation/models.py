from django.contrib.gis.db import models as gis_models
from django.db import models


# ============================================================
# ENUM choices (對應 SQL 的 ENUM 類型)
# ============================================================

class UserRoleEnum(models.TextChoices):
    PASSENGER = 'passenger', '會員'
    DRIVER = 'driver', '司機'
    ADMIN = 'admin', '管理員'


class RidePurposeEnum(models.TextChoices):
    MEDICAL = 'medical', '醫療'
    NON_MEDICAL = 'non_medical', '非醫療'


class RideStatusEnum(models.TextChoices):
    PENDING = 'pending', '尋找司機中'
    SCHEDULED = 'scheduled', '預約成功'
    EN_ROUTE = 'en_route', '司機前往中'
    ARRIVED = 'arrived', '已抵達'
    IN_PROGRESS = 'in_progress', '行程進行中'
    COMPLETED = 'completed', '已完成'
    CANCELLED = 'cancelled', '已取消'
    ABANDONED = 'abandoned', '無車可派'





class OrderStatusEnum(models.TextChoices):
    CONFIRMED = 'confirmed', '待確認'
    SHIPPED = 'shipped', '待出貨'
    COMPLETED = 'completed', '已出貨'
    FAILED = 'failed', '流團'
    CANCELLED = 'cancelled', '已取消'

class ProductStatus(models.TextChoices):
    ACTIVE = 'active', '進行中'
    REACHED = 'reached', '已成團'
    FAILED = 'failed', '流團'

class AssignmentStatusEnum(models.TextChoices):
    PENDING = 'pending', '待處理'
    ACCEPTED = 'accepted', '已接受'
    REJECTED = 'rejected', '已拒絕'
    TIMEOUT = 'timeout', '已逾時'


class SplitRequestStatusEnum(models.TextChoices):
    APPLIED = 'applied', '已申請'
    REVIEWING = 'reviewing', '審核中'
    APPROVED = 'approved', '已通過'
    REJECTED = 'rejected', '已駁回'


# ============================================================
# 2. 行政區管理 (基礎表)
# ============================================================

class Cities(models.Model):
    city_id = models.BigAutoField(primary_key=True)
    city_name = models.CharField(max_length=50)
    city_code = models.CharField(max_length=20)

    class Meta:
        managed = False
        db_table = 'cities'

    def __str__(self):
        return self.city_name


class Districts(models.Model):
    district_id = models.BigAutoField(primary_key=True)
    city = models.ForeignKey(Cities, models.DO_NOTHING, blank=True, null=True)
    district_name = models.CharField(max_length=50)
    created_at = models.DateTimeField(blank=True, null=True)
    district_code = models.CharField(max_length=50, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'districts'

    def __str__(self):
        return self.district_name


# ============================================================
# 3. 使用者與角色基礎
# ============================================================

class Users(models.Model):
    user_id = models.BigAutoField(primary_key=True)
    user_name = models.CharField(max_length=50, blank=True, null=True)
    phone_number = models.CharField(unique=True, max_length=20)
    password_hash = models.CharField(max_length=255)
    user_role = models.CharField(
        max_length=20,
        choices=UserRoleEnum.choices,
        default=UserRoleEnum.PASSENGER,
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'users'

    def __str__(self):
        return f'{self.phone_number} ({self.user_role})'
    @property
    def is_authenticated(self):
        return True  # DRF requires this property to be True for authenticated users


# ============================================================
# 4. 小組與司機
# ============================================================

class Teams(models.Model):
    team_id = models.BigAutoField(primary_key=True)
    team_code = models.CharField(max_length=20)
    district = models.ForeignKey(Districts, models.DO_NOTHING, blank=True, null=True)
    status = models.CharField(max_length=20, blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'teams'

    def __str__(self):
        return self.team_code


class Drivers(models.Model):
    driver_id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True, related_name='driver_profile')
    driver_name = models.CharField(max_length=50)
    id_number = models.CharField(max_length=20, blank=True, null=True)
    gender = models.CharField(max_length=10, blank=True, null=True)
    license_photo_url = models.TextField(blank=True, null=True)
    vehicle_registration_url = models.TextField(blank=True, null=True)
    id_card_photo_url = models.TextField(blank=True, null=True)
    plate_number = models.CharField(max_length=20)
    is_team_leader = models.BooleanField(default=False)
    team = models.ForeignKey(Teams, models.DO_NOTHING, blank=True, null=True)
    has_stair_climber = models.BooleanField(default=False)
    notes = models.TextField(blank=True, null=True)
    created_by = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True, related_name='drivers_created', db_column='created_by')
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'drivers'

    def __str__(self):
        return self.driver_name


# ============================================================
# 5. 乘客與陪同者
# ============================================================

class Passengers(models.Model):
    passenger_id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True, related_name='passenger_profile')
    passenger_name = models.CharField(max_length=50)
    passenger_phone = models.CharField(max_length=20, blank=True, null=True)
    id_number = models.CharField(max_length=20, blank=True, null=True)
    is_ltc_eligible = models.BooleanField(default=False)
    ltc_subsidy_type = models.TextField(default='none', blank=True, null=True)
    care_level = models.CharField(max_length=10, blank=True, null=True)
    home_address = models.TextField(blank=True, null=True)
    need_stair = models.BooleanField(default=False)
    home_location = models.TextField(blank=True, null=True) # PostGIS geography point
    preferred_driver = models.ForeignKey(Drivers, models.DO_NOTHING, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    created_by = models.ForeignKey(Users, models.DO_NOTHING, db_column='created_by', blank=True, null=True, related_name='passengers_created')
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'passengers'

    def __str__(self):
        return self.passenger_name


class PassengerAuditLogs(models.Model):
    log_id = models.BigAutoField(primary_key=True)
    passenger = models.ForeignKey(Passengers, on_delete=models.CASCADE, related_name='audit_logs')
    action_type = models.CharField(max_length=50)
    changed_fields = models.JSONField(blank=True, null=True)
    action_by = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        managed = True
        db_table = 'passenger_audit_logs'

    def __str__(self):
        return f"{self.action_type} for passenger {self.passenger_id}"


class Companions(models.Model):
    companion_id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True)
    name = models.CharField(max_length=255, blank=True, null=True)
    companion_phone_number = models.CharField(max_length=20, blank=True, null=True)
    relationship = models.TextField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'companions'

    @property
    def is_primary_contactor(self):
        return False


# ============================================================
# 6. 行程表 (核心)
# ============================================================

class Rides(models.Model):
    ride_id = models.BigAutoField(primary_key=True)
    passenger = models.ForeignKey(Passengers, models.DO_NOTHING, blank=True, null=True)
    is_subsidized = models.BooleanField(default=False)
    driver = models.ForeignKey(Drivers, models.DO_NOTHING, blank=True, null=True)
    ride_purpose = models.CharField(max_length=20, choices=RidePurposeEnum.choices)
    ride_date = models.DateTimeField()
    pickup_address = models.TextField()
    dropoff_address = models.TextField()
    pickup_location = gis_models.PointField(geography=True, srid=4326, blank=True, null=True)
    dropoff_location = gis_models.PointField(geography=True, srid=4326, blank=True, null=True)
    pickup_description = models.CharField(max_length=255, blank=True, null=True)
    dropoff_description = models.CharField(max_length=255, blank=True, null=True)
    note = models.TextField(blank=True, null=True)
    need_stair = models.BooleanField(blank=True, null=True)
    status = models.CharField(
        max_length=20,
        choices=RideStatusEnum.choices,
        default=RideStatusEnum.PENDING,
    )
    ride_type = models.CharField(max_length=10, blank=True, null=True)  # 'go' / 'return'
    parent_ride = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='return_rides', verbose_name="關聯去程行程")
    verification_code = models.CharField(max_length=10, blank=True, null=True, verbose_name="驗證碼")


    team = models.ForeignKey(Teams, models.DO_NOTHING, blank=True, null=True)
    assigned_driver_at = models.DateTimeField(blank=True, null=True)
    departure_at = models.DateTimeField(blank=True, null=True, verbose_name="司機出發時間")
    estimated_arrival_at = models.DateTimeField(blank=True, null=True, verbose_name="預計到達時間")
    completed_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'rides'

    def __str__(self):
        return f'Ride #{self.ride_id} - {self.status}'

    @property
    def companion_links(self):
        prefetched = getattr(self, '_prefetched_objects_cache', {})
        if 'ridecompanions_set' in prefetched:
            return prefetched['ridecompanions_set']
        return self.ridecompanions_set.select_related('companion').all()

    @property
    def companions(self):
        return [
            link.companion
            for link in self.companion_links
            if getattr(link, 'companion', None) is not None
        ]

    @property
    def companion(self):
        return self.companions[0] if self.companions else None

    @property
    def companion_id(self):
        companion = self.companion
        return companion.companion_id if companion else None


class RideCompanions(models.Model):
    ride_companions_id = models.BigAutoField(primary_key=True)
    ride = models.ForeignKey(Rides, models.DO_NOTHING, blank=True, null=True)
    companion = models.ForeignKey(Companions, models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'ride_companions'


# ============================================================
# 7. 派遣記錄
# ============================================================

class RideAssignments(models.Model):
    assignment_id = models.BigAutoField(primary_key=True)
    ride = models.ForeignKey(Rides, models.DO_NOTHING, blank=True, null=True)
    team = models.ForeignKey(Teams, models.DO_NOTHING, blank=True, null=True)
    driver = models.ForeignKey(Drivers, models.DO_NOTHING, blank=True, null=True)
    assignment_type = models.CharField(max_length=20, blank=True, null=True)  # 'new_match', 'team_assist', 'return_trip'
    priority_level = models.SmallIntegerField(blank=True, null=True)
    status = models.CharField(
        max_length=20,
        choices=AssignmentStatusEnum.choices,
        default=AssignmentStatusEnum.PENDING,
    )
    created_at = models.DateTimeField(blank=True, null=True)
    responded_at = models.DateTimeField(blank=True, null=True)
    rejection_reason = models.TextField(
        null=True,
        blank=True,
        verbose_name='拒絕/轉讓原因'
    )

    class Meta:
        managed = False
        db_table = 'ride_assignments'


# ============================================================
# 8. 加值服務 (產品與購買)
# ============================================================

class Products(models.Model):
    product_id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True)
    product_name = models.TextField()
    target_quantity = models.IntegerField(default=0)
    product_image_url = models.TextField(blank=True, null=True)
    product_description = models.TextField(blank=True, null=True)
    unit = models.TextField(null=True, blank=True)  # 販售單位：箱、包
    min_purchase_quantity = models.IntegerField(null=True,blank=True ,default=1)
    price = models.DecimalField(max_digits=19, decimal_places=2, default=0)
    estimated_cycle_days = models.IntegerField(blank=True, null=True)
    end_time = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)
    current_quantity = models.IntegerField(
        default=0, 
        null=True, 
        blank=True,
        verbose_name="當前累積數量"
    )
    product_status = models.CharField(
        max_length=20,
        choices=ProductStatus.choices,
        default=ProductStatus.ACTIVE,
        null=True
    )

    class Meta:
        managed = False
        db_table = 'products'

    def __str__(self):
        return self.product_name


class BuyRecord(models.Model):
    buy_record_id = models.BigAutoField(primary_key=True)
    passenger = models.ForeignKey(Passengers, models.DO_NOTHING, blank=True, null=True)
    product = models.ForeignKey(Products, models.DO_NOTHING, blank=True, null=True)
    total_price = models.DecimalField(max_digits=19, decimal_places=2, default=0)
    amount = models.IntegerField(default=1)
    estimated_cycle_days = models.IntegerField(blank=True, null=True)
    actual_cycle_days = models.IntegerField(null=True, blank=True)
    delivery_address = models.TextField(blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    order_status = models.CharField(
        max_length=20,
        choices=OrderStatusEnum.choices,
        default=OrderStatusEnum.CONFIRMED,
    )
    created_at = models.DateTimeField(blank=True, null=True)
    last_purchase_date = models.DateTimeField(null=True, blank=True)

    class Meta:
        managed = False
        db_table = 'buy_record'


class WishItems(models.Model):
    TYPE_CHOICES = [
        ('product', '商品'),
        ('service', '服務'),
    ]
    wish_item_id = models.BigAutoField(primary_key=True)
    passenger = models.ForeignKey(Passengers, models.DO_NOTHING, blank=True, null=True)
    wish_title = models.CharField(max_length=255)
    wish_item_image_url = models.TextField(null=True, blank=True)
    wish_item_url = models.TextField(null=True, blank=True)
    wish_count = models.IntegerField(default=1, null=True, blank=True)
    preferred_product = models.ForeignKey(Products, models.DO_NOTHING, blank=True, null=True)
    wish_type = models.TextField(choices=TYPE_CHOICES, blank=False, null=False)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'wish_items'

    def __str__(self):
        return self.wish_title


# ============================================================
# 9. 系統狀態與通知
# ============================================================

class DriverStatus(models.Model):
    status_id = models.BigAutoField(primary_key=True)
    driver = models.ForeignKey(Drivers, models.DO_NOTHING, blank=True, null=True)
    is_online = models.BooleanField(default=False)
    current_location = gis_models.PointField(geography=True, srid=4326, blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'driver_status'


class Notifications(models.Model):
    notification_id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True)
    type = models.CharField(max_length=30)
    title = models.CharField(max_length=100)
    message = models.TextField(blank=True, null=True)
    metadata = models.JSONField(blank=True, null=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'notifications'

    def __str__(self):
        return self.title


# ============================================================
# 10. 管理功能 (拆組申請)
# ============================================================

class TeamSplitRequests(models.Model):
    request_id = models.BigAutoField(primary_key=True)
    team = models.ForeignKey(Teams, models.DO_NOTHING, blank=True, null=True)
    request_type = models.CharField(max_length=20, blank=True, null=True)
    current_member_count = models.SmallIntegerField(blank=True, null=True)
    current_passenger_count = models.SmallIntegerField(blank=True, null=True)
    reason = models.TextField(blank=True, null=True)
    split = models.CharField(max_length=20, blank=True, null=True)
    applicant_user = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True, related_name='split_requests_applied')
    status = models.CharField(
        max_length=20,
        choices=SplitRequestStatusEnum.choices,
        default=SplitRequestStatusEnum.APPLIED,
    )
    rejection_reason = models.TextField(blank=True, null=True)
    reviewed_by = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True, related_name='split_requests_reviewed', db_column='reviewed_by')
    created_at = models.DateTimeField(blank=True, null=True)
    reviewed_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'team_split_requests'
# ============================================================
# 11. 常用地點
# ============================================================

class FrequentLocations(models.Model):
    location_id = models.BigAutoField(primary_key=True)
    passenger = models.ForeignKey(Passengers, models.DO_NOTHING, related_name='frequent_locations')
    name = models.CharField(max_length=100)
    address = models.TextField()
    location = models.TextField(blank=True, null=True)
    detail = models.CharField(max_length=255, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'frequent_locations'

    def __str__(self):
        return f'{self.name} ({self.passenger.passenger_name})'

# ============================================================
# 12. 系統日誌
# ============================================================
class SystemErrorLog(models.Model):
    error_id = models.BigAutoField(primary_key=True)
    error_type = models.CharField(max_length=100)
    error_message = models.TextField(blank=True, null=True)
    chinese_description = models.TextField(blank=True, null=True)
    path = models.CharField(max_length=255, blank=True, null=True)
    user_id = models.BigIntegerField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        managed = True
        db_table = 'system_error_logs'
        verbose_name_plural = '系統錯誤日誌'

    def __str__(self):
        return f'[{self.error_type}] {self.chinese_description} ({self.created_at})'


# ============================================================
# 13. 常用行程
# ============================================================
class PassengerFrequentRoutes(models.Model):
    route_id = models.BigAutoField(primary_key=True)
    passenger = models.ForeignKey(Passengers, models.DO_NOTHING, db_column='passenger_id', related_name='frequent_routes')
    
    # 出發地資訊
    pickup_name = models.CharField(max_length=255, blank=True, null=True)
    pickup_address = models.CharField(max_length=500)
    pickup_location = gis_models.PointField(geography=True, srid=4326, blank=True, null=True)
    pickup_description = models.TextField(blank=True, null=True)
    
    # 目的地資訊
    dropoff_name = models.CharField(max_length=255, blank=True, null=True)
    dropoff_address = models.CharField(max_length=500)
    #dropoff_location = gis_models.PointField(geography=True, srid=4326, blank=True, null=True)
    dropoff_description = models.TextField(blank=True, null=True)
    
    # 時間戳記
    created_at = models.DateTimeField(auto_now_add=True, blank=True, null=True)
    updated_at = models.DateTimeField(auto_now=True, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'passenger_frequent_routes'

    def __str__(self):
        return f'Route #{self.route_id} - Passenger #{self.passenger_id}'



