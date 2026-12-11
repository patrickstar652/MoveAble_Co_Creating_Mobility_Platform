from django.urls import path

from reservation.views import (
    BuyRecordDetailView,
    BuyRecordListCreateView,
    CheckIDView,
    CheckPhoneView,
    CompanionDetailView,
    CompanionListView,
    DistrictListView,
    DriverListView,
    DriverLookupView,
    DriverOrdersView,
    DriverProfileView,
    DriverSelfRideCreateView,
    DriverStatusUpdateView,
    FrequentLocationDetailView,
    FrequentLocationListCreateView,
    FrequentRouteDetailView,
    FrequentRouteListCreateView,
    LoginView,
    LogoutView,
    NotificationListView,
    PassengerDetailView,
    PassengerListCreateView,
    ProductListView,
    ProductDetailView,
    RegisterView,
    RideAcceptView,
    RideAssignmentListCreateView,
    RideDetailView,
    RideListCreateView,
    RideRejectView,
    RideStartView,
    RideCompleteView,
    TeamDetailView,
    TeamDispatchReleaseView,
    TeamDispatchView,
    TeamListCreateView,
    TeamSplitListCreateView,
    TeamSplitReviewView,
    UserUpdateView,
    WishItemListCreateView,
)
from reservation.views.admin_views import (
    AdminAvailableDriversView,
    AdminDriverCreateView,
    AdminDriverDetailView,
    AdminDriverListView,
    AdminDriverToggleStatusView,
    AdminDriverTransferTeamView,
    AdminPassengerCreateView,
    AdminPassengerDetailView,
    AdminPassengerListView,
    AdminPassengerToggleStatusView,
    AdminPassengerUpdateView,
    AdminPassengerRidesView,
    AdminPassengerAuditLogsView,
    AdminRideAssignView,
    AdminRideCancelView,
    AdminRideCreateView,
    AdminRideDetailView,
    AdminRideListView,
    AdminRideUpdateView,
    AdminDestinationAnalysisView,
    AdminFrequentRoutesView,
    RegionalAnalysisView,
    RideFlowAnalysisView,
    value_added_stats,
    team_analytics
)


urlpatterns = [
    # Authentication / Register
    path("login/", LoginView.as_view(), name="login"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("register/", RegisterView.as_view(), name="register"),
    path("register/check-phone/", CheckPhoneView.as_view(), name="check-phone"),
    path("register/check-id/", CheckIDView.as_view(), name="check-id"),
    path("users/<int:pk>/", UserUpdateView.as_view(), name="user-update"),

    # Passenger
    path("rides/", RideListCreateView.as_view(), name="ride-list-create"),
    path(
        "reservations/",
        RideListCreateView.as_view(),
        name="reservation-list-create",
    ),
    path("rides/<int:pk>/", RideDetailView.as_view(), name="ride-detail"),
    path(
        "reservations/<int:pk>/",
        RideDetailView.as_view(),
        name="reservation-detail",
    ),
    path(
        "passengers/",
        PassengerListCreateView.as_view(),
        name="passenger-list-create",
    ),
    path(
        "passengers/<int:pk>/",
        PassengerDetailView.as_view(),
        name="passenger-detail",
    ),
    path(
        "frequent-locations/",
        FrequentLocationListCreateView.as_view(),
        name="frequent-location-list-create",
    ),
    path(
        "frequent-locations/<int:pk>/",
        FrequentLocationDetailView.as_view(),
        name="frequent-location-detail",
    ),
    path(
        "frequent-routes/",
        FrequentRouteListCreateView.as_view(),
        name="frequent-route-list-create",
    ),
    path(
        "frequent-routes/<int:pk>/",
        FrequentRouteDetailView.as_view(),
        name="frequent-route-detail",
    ),
    path("companions/", CompanionListView.as_view(), name="companion-list"),
    path(
        "companions/<int:pk>/",
        CompanionDetailView.as_view(),
        name="companion-detail",
    ),
    path("products/", ProductListView.as_view(), name="product-list"),
    path("products/<int:pk>/", ProductDetailView.as_view(), name="product-detail"),
    path("buy/", BuyRecordListCreateView.as_view(), name="buy-list-create"),
    path("buy/<int:pk>/", BuyRecordDetailView.as_view(), name="buy-detail"),
    path("wishes/", WishItemListCreateView.as_view(), name="wish-list-create"),

    # Driver / Leader / Manager related routes keep local version first
    path("driver-orders/", DriverOrdersView.as_view(), name="driver-orders"),
    path("team-dispatch/", TeamDispatchView.as_view(), name="team-dispatch"),
    path("team-dispatch/assign/", TeamDispatchView.as_view(), name="team-assign"),
    path(
        "team-dispatch/release/",
        TeamDispatchReleaseView.as_view(),
        name="team-release",
    ),
    path(
        "driver-status/<int:driver_id>/",
        DriverStatusUpdateView.as_view(),
        name="driver-status-update",
    ),
    path("drivers/", DriverListView.as_view(), name="driver-list"),
    path("drivers/lookup/", DriverLookupView.as_view(), name="driver-lookup"),
    path(
        "drivers/<int:driver_id>/profile/",
        DriverProfileView.as_view(),
        name="driver-profile",
    ),
    path("rides/<int:ride_id>/accept/", RideAcceptView.as_view(), name="ride-accept"),
    path("rides/<int:ride_id>/reject/", RideRejectView.as_view(), name="ride-reject"),
    path("rides/<int:ride_id>/start/", RideStartView.as_view(), name="ride-start"),
    path("rides/<int:ride_id>/complete/", RideCompleteView.as_view(), name="ride-complete"),
    path(
        "ride-assignments/",
        RideAssignmentListCreateView.as_view(),
        name="ride-assignment-list-create",
    ),
    path(
        "driver-rides/create/",
        DriverSelfRideCreateView.as_view(),
        name="driver-self-ride-create",
    ),
    path("teams/", TeamListCreateView.as_view(), name="team-list-create"),
    path("teams/<int:team_id>/", TeamDetailView.as_view(), name="team-detail"),
    path("districts/", DistrictListView.as_view(), name="district-list"),
    path(
        "team-split/",
        TeamSplitListCreateView.as_view(),
        name="team-split-list-create",
    ),
    path(
        "team-split/<int:request_id>/review/",
        TeamSplitReviewView.as_view(),
        name="team-split-review",
    ),

    # Manager - Admin driver management
    path("admin/drivers/", AdminDriverListView.as_view(), name="admin-driver-list"),
    path(
        "admin/drivers/create/",
        AdminDriverCreateView.as_view(),
        name="admin-driver-create",
    ),
    path(
        "admin/drivers/<int:driver_id>/",
        AdminDriverDetailView.as_view(),
        name="admin-driver-detail",
    ),
    path(
        "admin/drivers/<int:driver_id>/transfer/",
        AdminDriverTransferTeamView.as_view(),
        name="admin-driver-transfer",
    ),
    path(
        "admin/drivers/<int:driver_id>/toggle-status/",
        AdminDriverToggleStatusView.as_view(),
        name="admin-driver-toggle-status",
    ),

    # Manager - Admin ride management
    path("admin/rides/", AdminRideListView.as_view(), name="admin-ride-list"),
    path(
        "admin/rides/create/",
        AdminRideCreateView.as_view(),
        name="admin-ride-create",
    ),
    path(
        "admin/rides/<int:ride_id>/",
        AdminRideDetailView.as_view(),
        name="admin-ride-detail",
    ),
    path(
        "admin/rides/<int:ride_id>/update/",
        AdminRideUpdateView.as_view(),
        name="admin-ride-update",
    ),
    path(
        "admin/rides/<int:ride_id>/cancel/",
        AdminRideCancelView.as_view(),
        name="admin-ride-cancel",
    ),
    path(
        "admin/rides/<int:ride_id>/assign/",
        AdminRideAssignView.as_view(),
        name="admin-ride-assign",
    ),
    path(
        "admin/available-drivers/",
        AdminAvailableDriversView.as_view(),
        name="admin-available-drivers",
    ),

    # Manager - Admin passenger management
    path(
        "admin/passengers/",
        AdminPassengerListView.as_view(),
        name="admin-passenger-list",
    ),
    path(
        "admin/passengers/create/",
        AdminPassengerCreateView.as_view(),
        name="admin-passenger-create",
    ),
    path(
        "admin/passengers/<int:passenger_id>/",
        AdminPassengerDetailView.as_view(),
        name="admin-passenger-detail",
    ),
    path(
        "admin/passengers/<int:passenger_id>/update/",
        AdminPassengerUpdateView.as_view(),
        name="admin-passenger-update",
    ),
    path(
        "admin/passengers/<int:passenger_id>/toggle-status/",
        AdminPassengerToggleStatusView.as_view(),
        name="admin-passenger-toggle-status",
    ),
    path(
        "admin/passengers/<int:passenger_id>/rides/",
        AdminPassengerRidesView.as_view(),
        name="admin-passenger-rides",
    ),
    path(
        "admin/passengers/<int:passenger_id>/audit-logs/",
        AdminPassengerAuditLogsView.as_view(),
        name="admin-passenger-audit-logs",
    ),

    # Notifications
    path("notifications/", NotificationListView.as_view(), name="notifications"),
    path('admin/analysis/destinations/', AdminDestinationAnalysisView.as_view(), name='admin-destination-analysis'),
    path('admin/analysis/frequent/', AdminFrequentRoutesView.as_view(), name='admin-frequent-analysis'),
    
    # Logic 8.2: Regional Order Analysis (Baru)
    path('admin/analysis/regional-orders/', RegionalAnalysisView.as_view(), name='admin-regional-orders'),
    path('admin/analysis/ride-flows/', RideFlowAnalysisView.as_view(), name='admin-ride-flows'),
    path('admin/value-added-stats/', value_added_stats, name='value-added-stats'),
    path('team-analytics/', team_analytics, name='team-analytics'),
]
