# ==========================================
# 數據分析組 — 後台管理 API
# ==========================================
from rest_framework import generics
from rest_framework.response import Response

from ..models import Notifications, Drivers
from ..serializers import NotificationSerializer


# ==========================================
# 6. 通知列表
# ==========================================
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        user_id = self.request.query_params.get('user_id')
        driver_id = self.request.query_params.get('driver_id')

        if user_id:
            return Notifications.objects.filter(user_id=user_id).order_by('-created_at')

        if driver_id:
            driver = Drivers.objects.select_related('user').filter(driver_id=driver_id).first()
            if driver and driver.user_id:
                return Notifications.objects.filter(user_id=driver.user_id).order_by('-created_at')

        return Notifications.objects.none()

    def patch(self, request):
        notif_id = request.data.get('id')
        if notif_id:
            try:
                notif = Notifications.objects.get(notification_id=notif_id)
                notif.is_read = True
                notif.save()
                return Response({'status': 'success'})
            except Notifications.DoesNotExist:
                return Response({'error': 'Not found'}, status=404)
        return Response({'error': 'Missing id'}, status=400)


# ==========================================
# 數據組未來新增的 API 放在這裡
# 例如：
# - 訂單看板 API
# - 營運數據 API
# - 系統參數 API
# ==========================================
