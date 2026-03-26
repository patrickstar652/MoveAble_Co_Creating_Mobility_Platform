from django.urls import path
from .views import (
    LoginView, LogoutView, UserUpdateView, RegisterView, CheckPhoneView, CheckIDView,
    RideListCreateView, RideDetailView,
    DriverOrdersView, TeamDispatchView, DriverStatusUpdateView, DriverListView, DriverLookupView,
    NotificationListView,
    FrequentLocationListCreateView, FrequentLocationDetailView,
    PassengerDetailView, PassengerListCreateView, ProductListView,
    CompanionListView
)

urlpatterns = [
    # ========== 共用 — 登入/登出 ==========
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('register/', RegisterView.as_view(), name='register'),
    path('register/check-phone/', CheckPhoneView.as_view(), name='check-phone'),
    path('register/check-id/', CheckIDView.as_view(), name='check-id'),

    # ========== 乘客組 — 行程 ==========
    path('rides/', RideListCreateView.as_view(), name='ride-list-create'),
    path('reservations/', RideListCreateView.as_view(), name='reservation-list-create'), # Alias for frontend
    path('rides/<int:pk>/', RideDetailView.as_view(), name='ride-detail'),
    path('reservations/<int:pk>/', RideDetailView.as_view(), name='reservation-detail'), # Alias for frontend
    path('passengers/', PassengerListCreateView.as_view(), name='passenger-list-create'),
    path('passengers/<int:pk>/', PassengerDetailView.as_view(), name='passenger-detail'),
    path('users/<int:pk>/', UserUpdateView.as_view(), name='user-update'),

    # ========== 司機組 ==========
    path('driver-orders/', DriverOrdersView.as_view(), name='driver-orders'),
    path('team-dispatch/', TeamDispatchView.as_view(), name='team-dispatch'),
    path('team-dispatch/assign/', TeamDispatchView.as_view(), name='team-assign'),
    path('driver-status/<int:driver_id>/', DriverStatusUpdateView.as_view(), name='driver-status-update'),
    path('drivers/', DriverListView.as_view(), name='driver-list'),
    path('drivers/lookup/', DriverLookupView.as_view(), name='driver-lookup'),

    # ========== 常用地點 ==========
    path('frequent-locations/', FrequentLocationListCreateView.as_view(), name='frequent-location-list-create'),
    path('frequent-locations/<int:pk>/', FrequentLocationDetailView.as_view(), name='frequent-location-detail'),

    # ========== 陪同者 ==========
    path('companions/', CompanionListView.as_view(), name='companion-list'),

    # ========== 產品 (加值服務) ==========
    path('products/', ProductListView.as_view(), name='product-list'),

    # ========== 通知 ==========
    path('notifications/', NotificationListView.as_view(), name='notifications'),
]