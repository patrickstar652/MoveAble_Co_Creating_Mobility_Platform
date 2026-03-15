from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
from channels.layers import get_channel_layer
from asgiref.sync import async_to_sync

from .models import Rides


def _broadcast_rides_updated():
    channel_layer = get_channel_layer()
    async_to_sync(channel_layer.group_send)(
        "rides_updates",
        {"type": "rides_updated"},
    )


@receiver(post_save, sender=Rides)
def rides_post_save(sender, instance, created, **kwargs):
    _broadcast_rides_updated()


@receiver(post_delete, sender=Rides)
def rides_post_delete(sender, instance, **kwargs):
    _broadcast_rides_updated()
