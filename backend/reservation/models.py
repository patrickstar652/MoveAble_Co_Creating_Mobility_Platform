from django.db import models

# Create your models here.
class Reservation(models.Model):
    id = models.BigAutoField(primary_key=True)
    user = models.ForeignKey('Users', models.DO_NOTHING)
    driver_profile = models.ForeignKey(DriverProfile, models.DO_NOTHING, blank=True, null=True)
    pickup_location = models.TextField(blank=True, null=True)
    dropoff_location = models.TextField(blank=True, null=True)
    datetime = models.DateTimeField(blank=True, null=True)
    status = models.TextField(blank=True, null=True)
    reserve_type = models.TextField(db_column='reserve _type', blank=True, null=True)  # Field renamed to remove unsuitable characters.
    notes = models.TextField(blank=True, null=True)
    actual_fare = models.DecimalField(max_digits=65535, decimal_places=65535, blank=True, null=True)
    create_at = models.DateTimeField()

    class Meta:
        managed = False
        db_table = 'reservation'