from django.db import models


class Roles(models.Model):
    id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=50)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'roles'


class ServiceAreas(models.Model):
    id = models.BigAutoField(primary_key=True)
    city = models.CharField(max_length=255)
    district = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'service_areas'


class Users(models.Model):
    password = models.CharField(max_length=255)
    id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=50)
    id_card_number = models.CharField(unique=True, max_length=50)
    email = models.CharField(unique=True, max_length=50)
    phone_number = models.CharField(unique=True, max_length=50, blank=True, null=True)
    profile_image_url = models.TextField(blank=True, null=True)
    is_active = models.BooleanField()
    date_joined = models.DateTimeField()
    role = models.ForeignKey(Roles, models.DO_NOTHING, blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'users'


class Teams(models.Model):
    team_id = models.BigAutoField(primary_key=True)
    team_name = models.CharField(max_length=50)
    area = models.ForeignKey(ServiceAreas, models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'teams'


class DriverProfile(models.Model):
    id = models.BigAutoField(primary_key=True)
    id_card_number = models.CharField(unique=True, max_length=50)
    address = models.CharField(max_length=255)
    license_number = models.CharField(unique=True, max_length=50)
    emergency_contact = models.CharField(max_length=50, blank=True, null=True)
    license_image = models.TextField(blank=True, null=True)
    driver_license_expiry = models.DateTimeField()
    license_plate = models.CharField(max_length=50)
    vehicle_model = models.CharField(max_length=50)
    user = models.OneToOneField('Users', models.DO_NOTHING)
    name = models.CharField(max_length=50, blank=True, null=True)
    team = models.ForeignKey('Teams', models.DO_NOTHING, blank=True, null=True)
    is_team_leader = models.BooleanField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'driver_profile'


class DriverStatus(models.Model):
    is_available = models.BooleanField(blank=True, null=True)
    status = models.CharField(max_length=50, blank=True, null=True)
    current_lat = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    current_lng = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    last_active_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)
    updated_at = models.DateTimeField(blank=True, null=True)
    driver_profile = models.ForeignKey(DriverProfile, models.DO_NOTHING, blank=True, null=True)
    id = models.BigAutoField(primary_key=True)

    class Meta:
        managed = False
        db_table = 'driver_status'


class Reservation(models.Model):
    id = models.BigAutoField(primary_key=True)
    user_id = models.BigIntegerField(blank=True, null=True)
    pickup_location = models.CharField(max_length=255, blank=True, null=True)
    dropoff_location = models.CharField(max_length=255, blank=True, null=True)
    datetime = models.DateTimeField(blank=True, null=True)
    status = models.CharField(max_length=50, blank=True, null=True)
    reserve_type = models.CharField(max_length=50, blank=True, null=True)
    notes = models.CharField(max_length=255, blank=True, null=True)
    actual_fare = models.DecimalField(max_digits=10, decimal_places=2, blank=True, null=True)
    create_at = models.DateTimeField(blank=True, null=True)
    is_driver_hidden = models.BooleanField(blank=True, null=True)
    pickup_lat = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    pickup_lng = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    dropoff_lat = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    dropoff_lng = models.DecimalField(max_digits=10, decimal_places=6, blank=True, null=True)
    owner_driver = models.ForeignKey(DriverProfile, models.DO_NOTHING, blank=True, null=True)
    executor_driver = models.ForeignKey(DriverProfile, models.DO_NOTHING, related_name='reservation_executor_driver_set', blank=True, null=True)
    estimated_duration = models.BigIntegerField(blank=True, null=True)
    actual_pickup_time = models.DateTimeField(blank=True, null=True)
    actual_completion_time = models.DateTimeField(blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'reservation'


class DriverNotifications(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey('Users', models.DO_NOTHING, blank=True, null=True)
    title = models.CharField(max_length=255, blank=True, null=True)
    message = models.TextField(blank=True, null=True)
    reservation = models.ForeignKey('Reservation', models.DO_NOTHING, blank=True, null=True)
    is_read = models.BooleanField(blank=True, null=True)
    created_at = models.DateTimeField(blank=True, null=True)
    driver = models.ForeignKey('DriverProfile', models.DO_NOTHING, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'driver_notifications'


class MemberProfile(models.Model):
    id = models.BigAutoField(primary_key=True)
    name = models.CharField(max_length=50)
    id_card_number = models.CharField(unique=True, max_length=50)
    address = models.CharField(max_length=255)
    emergency_contact = models.CharField(max_length=50)
    emergency_carer = models.CharField(max_length=50, blank=True, null=True)
    is_longterm_client = models.BooleanField()
    cert_number = models.CharField(max_length=50, blank=True, null=True)
    cert_expiry = models.DateTimeField(blank=True, null=True)
    disability_type = models.CharField(max_length=50, blank=True, null=True)
    certificate_image_url = models.CharField(max_length=500, blank=True, null=True)
    user = models.OneToOneField('Users', models.DO_NOTHING)
    assigned_driver = models.ForeignKey(DriverProfile, models.DO_NOTHING, blank=True, null=True)
    longterm_address = models.CharField(max_length=255, blank=True, null=True)

    class Meta:
        managed = False
        db_table = 'member_profile'
