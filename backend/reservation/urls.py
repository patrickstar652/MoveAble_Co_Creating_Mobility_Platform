from django.urls import path
from .views import (
    LoginView, LogoutView,
    RideListCreateView, RideDetailView,
    DriverOrdersView, TeamDispatchView, DriverStatusUpdateView, DriverListView,
    NotificationListView,
)

urlpatterns = [
    # ========== 共用 — 登入/登出 ==========
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),

    # ========== 乘客組 ==========
    path('rides/', RideListCreateView.as_view(), name='ride-list-create'),
    path('rides/<int:ride_id>/', RideDetailView.as_view(), name='ride-detail'),

    # ========== 司機組 ==========
    path('driver-orders/', DriverOrdersView.as_view(), name='driver-orders'),
    path('team-dispatch/', TeamDispatchView.as_view(), name='team-dispatch'),
    path('team-dispatch/assign/', TeamDispatchView.as_view(), name='team-assign'),
    path('driver-status/<int:driver_id>/', DriverStatusUpdateView.as_view(), name='driver-status-update'),
    path('drivers/', DriverListView.as_view(), name='driver-list'),

    # ========== 數據分析組 ==========
    path('notifications/', NotificationListView.as_view(), name='notifications'),
]