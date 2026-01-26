from django.urls import path
from .views import DriverListView, NotificationListView, ReservationListCreateView, ReservationDetailView, DriverOrdersView, TeamDispatchView, DriverStatusUpdateView, LoginView, LogoutView

urlpatterns = [
    # 設定這隻 API 的路徑為 'reservations/' (複數)
    # 當外層轉發過來時，就會對應到這個 View
    path('reservations/', ReservationListCreateView.as_view(), name='reservation-list-create'),
    path('reservations/<int:pk>/', ReservationDetailView.as_view(), name='reservation-detail'),
    path('driver-orders/', DriverOrdersView.as_view(), name='driver-orders'),
    path('team-dispatch/', TeamDispatchView.as_view(), name='team-dispatch'),
    path('team-dispatch/assign/', TeamDispatchView.as_view(), name='team-assign'),
    path('driver-status/<int:driver_profile_id>/', DriverStatusUpdateView.as_view(), name='driver-status-update'),
    path('notifications/', NotificationListView.as_view(), name='notifications'),
    path('drivers/', DriverListView.as_view(), name='driver-list'),
    # Authentication routes
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
]