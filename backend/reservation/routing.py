from django.urls import path
from . import consumers

websocket_urlpatterns = [
    path("ws/rides/", consumers.RidesConsumer.as_asgi()),
]
