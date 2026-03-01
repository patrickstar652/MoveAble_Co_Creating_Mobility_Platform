from django.urls import path
from .views import (
    LoginView, LogoutView,
    RideListCreateView, RideDetailView,
    DriverOrdersView, TeamDispatchView, TeamDispatchReleaseView, DriverStatusUpdateView, DriverListView,
    RideAcceptView, RideRejectView,
    RideAssignmentListCreateView,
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
    path('team-dispatch/release/', TeamDispatchReleaseView.as_view(), name='team-release'),
    path('driver-status/<int:driver_id>/', DriverStatusUpdateView.as_view(), name='driver-status-update'),
    path('drivers/', DriverListView.as_view(), name='driver-list'),
    path('rides/<int:ride_id>/accept/', RideAcceptView.as_view(), name='ride-accept'),
    path('rides/<int:ride_id>/reject/', RideRejectView.as_view(), name='ride-reject'),
    path('ride-assignments/', RideAssignmentListCreateView.as_view(), name='ride-assignment-list-create'),

    # ========== 數據分析組 ==========
    path('notifications/', NotificationListView.as_view(), name='notifications'),
]