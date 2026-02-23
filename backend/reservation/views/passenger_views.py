# ==========================================
# 乘客組 — 預約相關 API
# ==========================================
from rest_framework import generics
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta

from ..models import DriverProfile, Reservation, Users, DriverNotifications, MemberProfile
from ..serializers import ReservationSerializer


# ==========================================
# 1. 預約列表與新增 (整合組長查詢功能)
# ==========================================
class ReservationListCreateView(generics.ListCreateAPIView):
    serializer_class = ReservationSerializer

    def get_queryset(self):
        # 1. 基本查詢：取得所有預約，並預先抓取關聯資料以優化效能
        queryset = Reservation.objects.all().select_related('owner_driver', 'executor_driver').order_by('-create_at')

        # 2. 取得網址參數
        user_id = self.request.query_params.get('user_id')
        group_id = self.request.query_params.get('group_id')

        # 3. 過濾邏輯
        if user_id is not None:
            queryset = queryset.filter(user_id=user_id)
        elif group_id is not None:
            team_member_ids = DriverProfile.objects.filter(team_id=group_id).values_list('id', flat=True)
            queryset = queryset.filter(owner_driver_id__in=team_member_ids)

        return queryset

    # 新增預約的邏輯
    def perform_create(self, serializer):
        # 1. 取得驗證後的資料
        request_data = serializer.validated_data
        owner_driver = request_data.get('owner_driver')
        booking_time = request_data.get('datetime')

        # 2. 處理電話號碼
        phone_input = None
        if 'passenger_phone' in serializer.validated_data:
            phone_input = serializer.validated_data.pop('passenger_phone')

        # 取得 user_id (現在是 BigIntegerField)
        target_user_id = request_data.get('user_id')
        target_user = None

        if target_user_id:
            try:
                target_user = Users.objects.get(id=target_user_id)
            except Users.DoesNotExist:
                target_user = None

        # 3. 肉搜邏輯
        if not target_user and phone_input:
            try:
                target_user = Users.objects.get(phone_number=phone_input)
                target_user_id = target_user.id
                print(f"🎉 找到對應 APP 用戶：{target_user.name}")
            except Users.DoesNotExist:
                print("查無此電話會員，存為路人訂單")
                target_user = None
                target_user_id = None

        # 如果沒指定司機，自動從會員資料取得負責司機
        if not owner_driver and target_user:
            try:
                member = MemberProfile.objects.get(user=target_user)
                if member.assigned_driver:
                    owner_driver = member.assigned_driver
                    print(f"🚗 自動指派給會員的負責司機：Driver ID {owner_driver.id}")
            except MemberProfile.DoesNotExist:
                print("⚠️ 此用戶沒有 member_profile，無法自動指派司機")

        # 4. 決定訂單狀態
        final_status = 'pending'

        if owner_driver and not target_user:
            final_status = 'confirmed'
        elif owner_driver and booking_time:
            buffer_hours = 2
            min_time = booking_time - timedelta(hours=buffer_hours)
            max_time = booking_time + timedelta(hours=buffer_hours)

            has_conflict = Reservation.objects.filter(
                owner_driver=owner_driver,
                datetime__range=(min_time, max_time),
                status__in=['confirmed', 'completed', '進行中', '已接受', '預約成功']
            ).exists()

            if not has_conflict:
                final_status = 'confirmed'
            else:
                final_status = 'pending'

        # 5. 存檔
        reservation = serializer.save(
            user_id=target_user_id,
            owner_driver=owner_driver,
            status=final_status
        )

        # 6. 發送通知
        if reservation.owner_driver:
            try:
                driver_obj = reservation.owner_driver

                title_text = "您有一筆新的預約訂單"
                if final_status == 'pending':
                    title_text = "您有一筆新的預約請求 (待確認)"

                DriverNotifications.objects.create(
                    driver=driver_obj,
                    user=driver_obj.user,
                    title=title_text,
                    message=f"乘客將於 {reservation.datetime.strftime('%H:%M')} 在 {reservation.pickup_location} 上車，請前往確認。",
                    reservation=reservation,
                    is_read=False,
                    created_at=timezone.now()
                )
                print(f"🔔 [系統通知] 已發送新訂單通知給司機 (Driver ID: {driver_obj.id}, User ID: {driver_obj.user.id})")
            except Exception as e:
                print(f"❌ 發送通知失敗: {str(e)}")
                import traceback
                traceback.print_exc()


# ==========================================
# 2. 單筆預約操作 (修改/取消/刪除)
# ==========================================
class ReservationDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Reservation.objects.all()
    serializer_class = ReservationSerializer
