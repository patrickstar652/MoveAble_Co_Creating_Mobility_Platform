# ==========================================
# 數據分析組 — 後台管理 API
# ==========================================
from rest_framework import generics
from rest_framework.response import Response

from ..models import Notifications, SystemErrorLog
from ..serializers import NotificationSerializer, SystemErrorLogSerializer


# ==========================================
# 通知列表
# ==========================================
class NotificationListView(generics.ListAPIView):
    serializer_class = NotificationSerializer

    def get_queryset(self):
        user_id = self.request.query_params.get('user_id')
        if user_id:
            return Notifications.objects.filter(user_id=user_id).order_by('-created_at')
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
# 系統錯誤日誌
# ==========================================
class SystemErrorLogListView(generics.ListAPIView):
    queryset = SystemErrorLog.objects.all().order_by('-created_at')
    serializer_class = SystemErrorLogSerializer
