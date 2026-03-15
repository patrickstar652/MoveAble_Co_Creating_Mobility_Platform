import json
from channels.generic.websocket import WebsocketConsumer
from asgiref.sync import async_to_sync


class RidesConsumer(WebsocketConsumer):
    """
    WebSocket consumer that joins the 'rides_updates' group.
    When the group receives a 'rides_updated' message, it forwards it
    to every connected client as a signal to re-fetch rides data.
    """

    GROUP_NAME = "rides_updates"

    def connect(self):
        async_to_sync(self.channel_layer.group_add)(
            self.GROUP_NAME,
            self.channel_name,
        )
        self.accept()

    def disconnect(self, close_code):
        async_to_sync(self.channel_layer.group_discard)(
            self.GROUP_NAME,
            self.channel_name,
        )

    def receive(self, text_data=None, bytes_data=None):
        pass

    def rides_updated(self, event):
        self.send(text_data=json.dumps({"type": "rides_updated"}))
