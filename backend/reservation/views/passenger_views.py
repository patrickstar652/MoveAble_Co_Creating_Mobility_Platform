# ==========================================
# 乘客組 — 行程 (Rides) API
# ==========================================
from rest_framework import generics, status
from rest_framework.response import Response
from django.utils import timezone

from ..models import Rides, Passengers, Drivers, Notifications, FrequentLocations, Products, Companions
from ..serializers import RideSerializer, FrequentLocationSerializer, PassengerSerializer, ProductSerializer, CompanionSerializer


# ==========================================
# 1. 行程列表與新增
# ==========================================
class RideListCreateView(generics.ListCreateAPIView):
    serializer_class = RideSerializer

    def create(self, request, *args, **kwargs):
        with open('/tmp/backend_entry.log', 'a') as f:
            f.write(f"\n--- Entry at {timezone.now()} ---\n")
            f.write(f"Method: {request.method}\n")
            f.write(f"Path: {request.path}\n")
            f.write(f"Headers: {request.headers}\n")
            f.write(f"Data: {request.data}\n")

        serializer = self.get_serializer(data=request.data)
        if not serializer.is_valid():
            with open('/tmp/backend_error.log', 'a') as f:
                f.write(f"Validation error: {serializer.errors}\nData: {request.data}\n")
        return super().create(request, *args, **kwargs)

    def get_queryset(self):
        queryset = Rides.objects.all().select_related(
            'passenger', 'driver', 'companion', 'team'
        ).order_by('-created_at')

        # 依乘客 ID 篩選
        passenger_id = self.request.query_params.get('passenger_id')
        if passenger_id:
            queryset = queryset.filter(passenger_id=passenger_id)

        # 依使用者 ID 篩選 (透過 passenger.user_id)
        user_id = self.request.query_params.get('user_id')
        if user_id:
            try:
                # Optimize to avoid heavy JOINs during filtering
                passenger = Passengers.objects.only('passenger_id').get(user=user_id)
                queryset = queryset.filter(passenger_id=passenger.passenger_id)
            except Passengers.DoesNotExist:
                return queryset.none()

        # 依司機 ID 篩選
        driver_id = self.request.query_params.get('driver_id')
        if driver_id:
            queryset = queryset.filter(driver_id=driver_id)

        # 依狀態篩選
        status = self.request.query_params.get('status')
        if status:
            queryset = queryset.filter(status=status)

        # 依小組 ID 篩選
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
                    passenger = Passengers.objects.get(user_id=user_id)
                except Passengers.DoesNotExist:
                    pass

        try:
            ride = serializer.save(
                passenger=passenger,
                created_at=timezone.now(),
                updated_at=timezone.now(),
            )
            
            companion_ids = self.request.data.get('companion_ids', [])
            if isinstance(companion_ids, list) and companion_ids:
                from ..models import RideCompanions, Companions
                for comp_id in companion_ids:
                    try:
                        comp_obj = Companions.objects.get(pk=comp_id)
                        RideCompanions.objects.create(ride=ride, companion=comp_obj)
                    except Companions.DoesNotExist:
                        continue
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
# 4. 乘客資料 API
# ==========================================
class PassengerListCreateView(generics.ListCreateAPIView):
    serializer_class = PassengerSerializer

    def get_queryset(self):
        queryset = Passengers.objects.all().order_by('-created_at')
        user_id = self.request.query_params.get('user_id')
        if user_id:
            queryset = queryset.filter(user_id=user_id)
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
class ProductListView(generics.ListAPIView):
    queryset = Products.objects.all().order_by('-created_at')
    serializer_class = ProductSerializer

# ==========================================
# 6. 陪同者 API
# ==========================================
class CompanionListView(generics.ListCreateAPIView):
    serializer_class = CompanionSerializer

    def get_queryset(self):
        queryset = Companions.objects.all().order_by('-companion_id')
        passenger_id = self.request.query_params.get('passenger_id')
        if passenger_id:
            queryset = queryset.filter(passenger_id=passenger_id)
        
        user_id = self.request.query_params.get('user_id')
        if user_id:
            queryset = queryset.filter(passenger__user_id=user_id)
            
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
            passenger=passenger,
            companion_name=companion_name,
            companion_phone_number=phone,
            relationship=relationship,
            is_primary_contactor=False,
        )
        serializer = self.get_serializer(companion)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
