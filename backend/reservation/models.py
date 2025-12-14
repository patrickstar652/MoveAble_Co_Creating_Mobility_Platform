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


class Users(models.Model):
    id = models.BigAutoField(primary_key=True)
    id_card_number = models.CharField(max_length=255, blank=True, null=True)
    phone_number = models.CharField(unique=True, max_length=255, blank=True, null=True)
    name = models.CharField(max_length=255, blank=True, null=True)
    email = models.CharField(unique=True, max_length=255, blank=True, null=True)
    password_hash = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)
    # --- 修正外鍵為字串 ---
    role = models.ForeignKey('Roles', models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'users'


class Teams(models.Model):
    team_id = models.BigAutoField(primary_key=True)
    team_name = models.TextField()
    # --- 修正外鍵為字串 ---
    area = models.ForeignKey('ServiceAreas', models.DO_NOTHING, blank=True, null=True)
    leader_driver_id = models.BooleanField(blank=True, null=True)
    is_team_leader = models.BooleanField(blank=True, null=True)
    # --- 修正外鍵為字串 (處理循環依賴) ---
    lead_driver = models.ForeignKey('DriverProfile', models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'teams'


class DriverProfile(models.Model):
    id = models.BigAutoField(primary_key=True)
    # --- 修正外鍵為字串 ---
    user = models.ForeignKey('Users', models.DO_NOTHING)
    license_plate = models.CharField(blank=True, null=True)
    vehicle_model = models.CharField(blank=True, null=True)
    driver_license_expiry = models.DateField(blank=True, null=True)
    is_available = models.BooleanField(blank=True, null=True)
    # --- 修正外鍵為字串 ---
    team = models.ForeignKey('Teams', models.DO_NOTHING, blank=True, null=True)
    is_team_leader = models.BooleanField(blank=True, null=True)
    status = models.TextField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'driver_profile'

# 
# 2. 
# 你的主要 Model：Reservation (已修正)
#

class Reservation(models.Model):
    id = models.BigAutoField(primary_key=True)
    
    # --- 修正外鍵為字串 ---
    user = models.ForeignKey(Users, models.DO_NOTHING, blank=True, null=True)
    driver_profile = models.ForeignKey('DriverProfile', models.DO_NOTHING, blank=True, null=True)
    
    pickup_location = models.TextField(blank=True, null=True)
    dropoff_location = models.TextField(blank=True, null=True)
    datetime = models.DateTimeField(blank=True, null=True)
    status = models.TextField(blank=True, null=True)
    # 這是你 inspectdb 輸出的欄位名稱
    reserve_type = models.TextField(db_column='reserve_type', blank=True, null=True)  
    notes = models.TextField(blank=True, null=True)
    
    # --- (重要修正) ---
    # 修正 inspectdb 的錯誤 (max_digits 必須 > decimal_places)
    actual_fare = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    
    # --- (重要修正) ---
    # inspectdb 漏掉了 default=now()，用 auto_now_add=True 補上
    # 這樣 Django 在 .save() 時會自動填入建立時間
    create_at = models.DateTimeField(auto_now_add=True)

    # 給司機刪除行程用的欄位  
    is_driver_hidden = models.BooleanField(default=False)
    class Meta:
        managed = False
        db_table = 'reservation'

# 記得匯入 Users 和 Reservation
class DriverNotifications(models.Model):
    user = models.ForeignKey(Users, on_delete=models.DO_NOTHING)
    title = models.CharField(max_length=255)
    message = models.TextField()
    reservation = models.ForeignKey(Reservation, on_delete=models.DO_NOTHING, blank=True, null=True)
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    # 🔥 新增這行：關聯到 DriverProfile
    driver = models.ForeignKey(DriverProfile, models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'driver_notifications'