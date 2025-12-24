from django.db import models

# 
# 1. 
# 依賴 Model (順序不重要，因為我們全部使用 '字串' 指定外鍵)
#

class Roles(models.Model):
    id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'roles'


class ServiceAreas(models.Model):
    id = models.BigAutoField(primary_key=True)
    city = models.TextField()
    district = models.TextField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'service_areas'


# 🔥 根據資料庫截圖更新
class Users(models.Model):
    id = models.BigAutoField(primary_key=True)
    password = models.CharField(max_length=255, blank=True, null=True)
    last_login = models.DateTimeField(blank=True, null=True)
    is_superuser = models.BooleanField(default=False)
    name = models.CharField(max_length=255, blank=True, null=True)
    id_card_number = models.CharField(max_length=255, blank=True, null=True)
    email = models.CharField(unique=True, max_length=255, blank=True, null=True)
    phone_number = models.CharField(unique=True, max_length=255, blank=True, null=True)
    profile_image_url = models.CharField(max_length=255, blank=True, null=True)
    is_active = models.BooleanField(default=True)
    date_joined = models.DateTimeField(blank=True, null=True)
    role = models.ForeignKey('Roles', models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'users'


# 🔥 根據資料庫截圖更新 - 只有 team_id, team_name, area_id
class Teams(models.Model):
    team_id = models.BigAutoField(primary_key=True)
    team_name = models.TextField()
    area = models.ForeignKey('ServiceAreas', models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'teams'


# 🔥 根據資料庫截圖更新
class DriverProfile(models.Model):
    id = models.BigAutoField(primary_key=True)
    id_card_number = models.CharField(max_length=255, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    license_number = models.CharField(max_length=255, blank=True, null=True)
    emergency_contact = models.CharField(max_length=255, blank=True, null=True)
    license_image = models.CharField(max_length=255, blank=True, null=True)
    driver_license_expiry = models.DateField(blank=True, null=True)
    license_plate = models.CharField(max_length=255, blank=True, null=True)
    vehicle_model = models.CharField(max_length=255, blank=True, null=True)
    user = models.ForeignKey('Users', models.DO_NOTHING)
    name = models.TextField(blank=True, null=True)
    team = models.ForeignKey('Teams', models.DO_NOTHING, blank=True, null=True)
    is_team_leader = models.BooleanField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'driver_profile'


# 🔥 根據資料庫截圖新增 driver_status 表
class DriverStatus(models.Model):
    id = models.UUIDField(primary_key=True)
    is_available = models.BooleanField(blank=True, null=True)
    is_team_leader = models.BooleanField(blank=True, null=True)
    status = models.TextField(blank=True, null=True)
    current_lat = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    current_lng = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    last_active_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    # 🔥 方案 A：關聯回司機基本資料
    driver_profile = models.ForeignKey('DriverProfile', models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'driver_status'

# 
# 2. 
# 你的主要 Model：Reservation (已修正)
#

class Reservation(models.Model):
    id = models.BigAutoField(primary_key=True)
    
    user = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True)
    driver_profile = models.ForeignKey('DriverProfile', models.DO_NOTHING, blank=True, null=True)
    
    pickup_location = models.TextField(blank=True, null=True)
    dropoff_location = models.TextField(blank=True, null=True)
    datetime = models.DateTimeField(blank=True, null=True)
    status = models.TextField(blank=True, null=True)
    reserve_type = models.TextField(db_column='reserve_type', blank=True, null=True)  
    notes = models.TextField(blank=True, null=True)
    actual_fare = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    create_at = models.DateTimeField(auto_now_add=True)
    is_driver_hidden = models.BooleanField(default=False)

    # 空間運算
    pickup_lat = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    pickup_lng = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    dropoff_lat = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    dropoff_lng = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)

    # 派單邏輯
    owner_driver = models.ForeignKey('DriverProfile', models.DO_NOTHING, blank=True, null=True, related_name='owned_reservations')
    executor_driver = models.ForeignKey('DriverProfile', models.DO_NOTHING, blank=True, null=True, related_name='executed_reservations')

    # 時間運算
    estimated_duration = models.IntegerField(blank=True, null=True)
    actual_pickup_time = models.DateTimeField(blank=True, null=True)
    actual_completion_time = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'reservation'


class DriverNotifications(models.Model):
    user = models.ForeignKey(Users, on_delete=models.DO_NOTHING)
    title = models.CharField(max_length=255)
    message = models.TextField()
    reservation = models.ForeignKey(Reservation, on_delete=models.DO_NOTHING, blank=True, null=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    driver = models.ForeignKey(DriverProfile, models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'driver_notifications'


# 🔥 新增：會員資料表 (對應 member_profile)
class MemberProfile(models.Model):
    id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=255, blank=True, null=True)
    id_card_number = models.CharField(max_length=255, blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    emergency_contact = models.CharField(max_length=255, blank=True, null=True)
    emergency_carer = models.CharField(max_length=255, blank=True, null=True)
    is_longterm_client = models.BooleanField(blank=True, null=True)
    cert_number = models.CharField(max_length=255, blank=True, null=True)
    cert_expiry = models.DateField(blank=True, null=True)
    disability_type = models.CharField(max_length=255, blank=True, null=True)
    certificate_image_url = models.CharField(max_length=255, blank=True, null=True)
    user = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True)
    # 🔥 關鍵：每位會員有專屬負責的司機
    assigned_driver = models.ForeignKey(DriverProfile, models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'member_profile'