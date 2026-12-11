# ==========================================
# 乘客組 — 行程 (Rides) API
# ==========================================
from rest_framework import generics, status,viewsets
from rest_framework.response import Response
from rest_framework.pagination import PageNumberPagination
from django.utils import timezone

from reservation.models import (
    Rides, Passengers, Drivers, Notifications, FrequentLocations, 
    Products, Companions, BuyRecord, WishItems, RideStatusEnum,
    PassengerFrequentRoutes
)
from reservation.serializers import (
    RideSerializer, FrequentLocationSerializer, PassengerSerializer,
    ProductSerializer, CompanionSerializer, BuyRecordSerializer, WishItemSerializer,
    NotificationSerializer, PassengerFrequentRouteSerializer
)


# ==========================================
# 0. 自定義分頁 (Pagination)
# ==========================================
class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 100

# ==========================================
# 1. 行程列表與新增
# ==========================================
class RideListCreateView(generics.ListCreateAPIView):
    serializer_class = RideSerializer
    pagination_class = StandardResultsSetPagination

    def paginate_queryset(self, queryset):
        """
        僅在請求中包含 'page' 參數時才啟動分頁。
        這能確保舊有的前端組件（預期收到陣列）不會因為分頁格式變更而壞掉。
        """
        if self.request.query_params.get('page') is None:
            return None
        return super().paginate_queryset(queryset)

    def create(self, request, *args, **kwargs):
        with open('/tmp/backend_entry.log', 'a') as f:
            f.write(f"\n--- Entry at {timezone.now()} ---\n")
            f.write(f"Method: {request.method}\n")
            f.write(f"Path: {request.path}\n")
            f.write(f"Headers: {request.headers}\n")
            f.write(f"Data: {request.data}\n")

        # [NEW] 限制在如果上一筆訂單還在 pending 的話則不能預約第二單 (如果是回程 ride_type == 'return' 則不限制)
        passenger_id = request.data.get('passenger')
        ride_type = request.data.get('ride_type', 'go')
        if passenger_id and ride_type != 'return':
            pending_exists = Rides.objects.filter(
                passenger_id=passenger_id, 
                status=RideStatusEnum.PENDING
            ).exists()
            if pending_exists:
                return Response(
                    {"error": "您已有一筆預約正在配對中，請稍後再試。"}, 
                    status=status.HTTP_400_BAD_REQUEST
                )

        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            with open('/tmp/backend_error.log', 'a') as f:
                f.write(f"Validation error: {serializer.errors}\nData: {request.data}\n")
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def get_queryset(self):
        # 1. 優化查詢：一次抓取所有關聯資料 (含司機及司機的手機/使用者資料)
        # 2. 解決 N+1：使用 prefetch_related 抓取陪同者
        queryset = Rides.objects.all().select_related(
            'passenger', 'driver', 'driver__user', 'team'
        ).prefetch_related(
            'ridecompanions_set__companion'
        ).order_by('-created_at')

        # 依使用者 ID 篩選 (核心篩選)
        user_id = self.request.query_params.get('user_id')
        if user_id:
            try:
                # 透過 passenger.user_id 對應的所有乘客個案
                passenger_ids = Passengers.objects.filter(user=user_id).values_list('passenger_id', flat=True)
                queryset = queryset.filter(passenger_id__in=passenger_ids)
            except Exception:
                return queryset.none()

        # [NEW] 依 Tab 篩選 (讓前端不再需要全載後過濾)
        tab = self.request.query_params.get('tab')
        if tab == 'upcoming':
            # 只顯示進行中或預計出發的行程
            queryset = queryset.filter(status__in=['pending', 'scheduled', 'en_route', 'arrived', 'in_progress'])
        elif tab == 'history':
            # 顯示已完成或已取消的紀錄
            queryset = queryset.filter(status__in=['completed', 'cancelled', 'abandoned'])

        # 原有細項篩選
        passenger_id = self.request.query_params.get('passenger_id')
        if passenger_id:
            queryset = queryset.filter(passenger_id=passenger_id)

        driver_id = self.request.query_params.get('driver_id')
        if driver_id:
            queryset = queryset.filter(driver_id=driver_id)

        status_param = self.request.query_params.get('status')
        if status_param:
            if status_param == 'in_progress':
                queryset = queryset.filter(status__in=['en_route', 'arrived', 'in_progress'])
            else:
                queryset = queryset.filter(status=status_param)

        team_id = self.request.query_params.get('team_id')
        if team_id:
            queryset = queryset.filter(team_id=team_id)

        return queryset

    def perform_create(self, serializer):
        """建立新行程"""
        # 如果前端沒提供 passenger FK，但提供了 user_id，自動查詢
        passenger = serializer.validated_data.get('passenger')
        if not passenger:
            user_id = self.request.data.get('user_id')
            if user_id:
                try:
                    passenger = Passengers.objects.filter(user_id=user_id).first()
                except Exception:
                    pass

        # [NEW] 自動帶入常用司機 (Preferred Driver)
        # 如果預約時沒指定司機，則抓取乘客的常用司機，但狀態仍維持 pending
        driver = serializer.validated_data.get('driver')
        team = serializer.validated_data.get('team')
        
        if not driver and passenger and passenger.preferred_driver:
            driver = passenger.preferred_driver
            # 如果有常用司機，也自動帶入該司機所屬的小組
            if not team:
                team = driver.team

        try:
            ride = serializer.save(
                passenger=passenger,
                driver=driver,
                team=team,
                status=RideStatusEnum.PENDING,
                created_at=timezone.now(),
                updated_at=timezone.now(),
            )
        except Exception as e:
            with open('/tmp/backend_error.log', 'a') as f:
                f.write(f"Save error: {str(e)}\nData: {serializer.validated_data}\n")
            raise e

        # 如果有指定司機，發送通知
        if ride.driver:
            try:
                Notifications.objects.create(
                    user=ride.driver.user,
                    type='new_ride',
                    title='您有一筆新的行程',
                    message=f'乘客將於 {ride.ride_date.strftime("%Y/%m/%d %H:%M")} 在 {ride.pickup_address} 上車',
                    is_read=False,
                    created_at=timezone.now(),
                )
            except Exception as e:
                with open('/tmp/backend_error.log', 'a') as f:
                    f.write(f"Notification error: {str(e)}\n")



# ==========================================
# 2. 單筆行程操作 (查詢/修改/取消)
# ==========================================
class RideDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Rides.objects.all().select_related('passenger', 'driver')
    serializer_class = RideSerializer
    lookup_field = 'ride_id'
    lookup_url_kwarg = 'pk'


# ==========================================
# 3. 常用地點 API
# ==========================================
class FrequentLocationListCreateView(generics.ListCreateAPIView):
    serializer_class = FrequentLocationSerializer

    def get_queryset(self):
        queryset = FrequentLocations.objects.all().order_by('-created_at')
        passenger_id = self.request.query_params.get('passenger_id')
        if passenger_id:
            queryset = queryset.filter(passenger_id=passenger_id)
        
        user_id = self.request.query_params.get('user_id')
        if user_id:
            # Get ALL passengers for this user (a user may have multiple)
            passenger_ids = Passengers.objects.filter(user=user_id).values_list('passenger_id', flat=True)
            if not passenger_ids:
                return queryset.none()
            queryset = queryset.filter(passenger_id__in=passenger_ids)
            
        return queryset

class FrequentLocationDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = FrequentLocations.objects.all()
    serializer_class = FrequentLocationSerializer
    lookup_field = 'location_id'
    lookup_url_kwarg = 'pk'


# ==========================================
# 3.5 常用行程 API
# ==========================================
class FrequentRouteListCreateView(generics.ListCreateAPIView):
    serializer_class = PassengerFrequentRouteSerializer

    def get_queryset(self):
        queryset = PassengerFrequentRoutes.objects.all().order_by('-created_at')
        passenger_id = self.request.query_params.get('passenger_id')
        if passenger_id:
            queryset = queryset.filter(passenger_id=passenger_id)
        
        user_id = self.request.query_params.get('user_id')
        if user_id:
            # Get ALL passengers for this user (a user may have multiple)
            passenger_ids = Passengers.objects.filter(user=user_id).values_list('passenger_id', flat=True)
            if not passenger_ids:
                return queryset.none()
            queryset = queryset.filter(passenger_id__in=passenger_ids)
            
        return queryset

class FrequentRouteDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = PassengerFrequentRoutes.objects.all()
    serializer_class = PassengerFrequentRouteSerializer
    lookup_field = 'route_id'
    lookup_url_kwarg = 'pk'


# ==========================================
# 4. 乘客資料 API
# ==========================================
class PassengerListCreateView(generics.ListCreateAPIView):
    serializer_class = PassengerSerializer

    def get_queryset(self):
        queryset = Passengers.objects.all().order_by('-created_at')
        user_id = self.request.query_params.get('user_id')
        if user_id:
            queryset = queryset.filter(user_id=user_id)
        preferred_driver_id = self.request.query_params.get('preferred_driver_id')
        if preferred_driver_id:
            queryset = queryset.filter(preferred_driver_id=preferred_driver_id)
        return queryset

    def list(self, request, *args, **kwargs):
        try:
            queryset = self.get_queryset()
            serializer = self.get_serializer(queryset, many=True)
            return Response(serializer.data)
        except Exception as e:
            print(f"[PassengerListCreateView] list failed: {e}")
            return Response(
                {'status': 'error', 'message': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class PassengerDetailView(generics.RetrieveUpdateAPIView):
    queryset = Passengers.objects.all()
    serializer_class = PassengerSerializer
    lookup_field = 'passenger_id'
    lookup_url_kwarg = 'pk'


# ==========================================
# 5. 產品 (加值服務) API
# ==========================================
from rest_framework.permissions import AllowAny

class ProductListView(generics.ListCreateAPIView):
    permission_classes = [AllowAny]
    queryset = Products.objects.all().order_by('-created_at')
    serializer_class = ProductSerializer


class ProductDetailView(generics.ListCreateAPIView):
    """
    🔥 專門處理單一商品的局部修改 (透過網址上的 pk，也就是 product_id)
    """
    def patch(self, request, pk, *args, **kwargs):
        try:
            # 用網址傳進來的 pk 鎖定商品
            product = Products.objects.get(product_id=pk)
            
            # partial=True 代表局部更新，前端傳什麼欄位就改什麼
            serializer = ProductSerializer(product, data=request.data, partial=True)
            
            if serializer.is_valid():
                serializer.save()  # ✅ 原地改寫，絕對不長新 ID！
                return Response(serializer.data, status=status.HTTP_200_OK)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
            
        except Products.DoesNotExist:
            return Response({"error": f"找不到 product_id 為 {pk} 的商品"}, status=status.HTTP_404_NOT_FOUND)



# 6. 陪同者 API
# ==========================================
class CompanionListView(generics.ListCreateAPIView):
    serializer_class = CompanionSerializer

    def get_queryset(self):
        queryset = Companions.objects.all().order_by('-companion_id')
        passenger_id = self.request.query_params.get('passenger_id')
        if passenger_id:
            try:
                p_obj = Passengers.objects.get(pk=passenger_id)
                queryset = queryset.filter(user=p_obj.user)
            except:
                return queryset.none()
        
        user_id = self.request.query_params.get('user_id')
        if user_id:
            queryset = queryset.filter(user_id=user_id)
            
        return queryset

    def create(self, request, *args, **kwargs):
        from rest_framework.response import Response
        from rest_framework import status
        user_id = request.data.get('user_id')
        passenger_id = request.data.get('passenger_id')
        companion_name = request.data.get('companion_name', '')
        relationship = request.data.get('relationship', '')
        phone = request.data.get('companion_phone_number', '')
        
        passenger = None
        if passenger_id:
            try:
                passenger = Passengers.objects.get(pk=passenger_id)
            except Passengers.DoesNotExist:
                return Response({'error': '找不到指定乘客'}, status=status.HTTP_404_NOT_FOUND)
        elif user_id:
            passenger = Passengers.objects.filter(user_id=user_id).first()
        
        companion = Companions.objects.create(
            user_id=user_id if user_id else (passenger.user_id if passenger else None),
            name=companion_name,
            companion_phone_number=phone,
            relationship=relationship,
        )
        serializer = self.get_serializer(companion)
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class CompanionDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Companions.objects.all()
    serializer_class = CompanionSerializer
    lookup_field = 'companion_id'
    lookup_url_kwarg = 'pk'
# ==========================================
# 7. 購買記錄 (加值服務) API
# ==========================================
class BuyRecordListCreateView(generics.ListCreateAPIView):
    serializer_class = BuyRecordSerializer

    def get_queryset(self):
        queryset = BuyRecord.objects.all().order_by('-created_at')
        passenger_id = self.request.query_params.get('passenger_id')
        if passenger_id:
            queryset = queryset.filter(passenger_id=passenger_id)
        
        user_id = self.request.query_params.get('user_id')
        if user_id:
            passenger_ids = Passengers.objects.filter(user_id=user_id).values_list('passenger_id', flat=True)
            queryset = queryset.filter(passenger_id__in=passenger_ids)
            
        return queryset

    def perform_create(self, serializer):
        user_id = self.request.data.get('user_id')
        passenger = None
        if user_id:
            try:
                passenger = Passengers.objects.filter(user_id=user_id).first()
            except:
                pass
        
        if not passenger:
            # Fallback or error
            pass
            
        serializer.save(passenger=passenger, created_at=timezone.now())


class BuyRecordDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = BuyRecord.objects.all()
    serializer_class = BuyRecordSerializer
    lookup_field = 'buy_record_id'
    lookup_url_kwarg = 'pk'


# ==========================================
# 8. 許願清單 API
# ==========================================
class WishItemListCreateView(generics.ListCreateAPIView):
    permission_classes = [AllowAny]
    serializer_class = WishItemSerializer

    def get_queryset(self):
        queryset = WishItems.objects.all().order_by('-created_at')
        passenger_id = self.request.query_params.get('passenger_id')
        if passenger_id:
            queryset = queryset.filter(passenger_id=passenger_id)
        
        user_id = self.request.query_params.get('user_id')
        if user_id:
            passenger_ids = Passengers.objects.filter(user_id=user_id).values_list('passenger_id', flat=True)
            queryset = queryset.filter(passenger_id__in=passenger_ids)
            
        return queryset

    def create(self, request, *args, **kwargs):
        wish_title = request.data.get('wish_title', '').strip()
        user_id = request.data.get('user_id')
        
        if not wish_title:
            return Response({"error": "商品名稱不能為空"}, status=status.HTTP_400_BAD_REQUEST)

        # 💡 核心邏輯：檢查資料庫是否已有「同名」商品（不分大小寫）
        existing_wish = WishItems.objects.filter(wish_title__iexact=wish_title).first()

        if existing_wish:
            # 如果已有相同商品，將許願次數 +1，並儲存
            existing_wish.wish_count = (existing_wish.wish_count or 1) + 1
            existing_wish.updated_at = timezone.now()
            existing_wish.save()
            
            serializer = self.get_serializer(existing_wish)
            return Response(serializer.data, status=status.HTTP_200_OK)

        # 找出當前乘客 (用於記錄歸屬者)
        passenger = None
        if user_id:
            passenger = Passengers.objects.filter(user_id=user_id).first()

        # 如果是新商品，執行建立邏輯 (wish_count 預設為 1)
        new_wish = WishItems.objects.create(
            wish_title=wish_title,
            passenger=passenger,
            wish_count=1,
            created_at=timezone.now(),
            updated_at=timezone.now(),
            wish_item_image_url=request.data.get('wish_item_image_url'),
            wish_item_url=request.data.get('wish_item_url')
        )
        serializer = self.get_serializer(new_wish)
        return Response(serializer.data, status=status.HTTP_201_CREATED)

