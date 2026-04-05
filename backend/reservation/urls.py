from django.urls import path

from .views import (
    BuyRecordDetailView,
    BuyRecordListCreateView,
    CheckIDView,
    CheckPhoneView,
    CompanionDetailView,
    CompanionListView,
    DistrictListView,
    DriverListView,
    DriverOrdersView,
    DriverProfileView,
    DriverSelfRideCreateView,
    DriverStatusUpdateView,
    FrequentLocationDetailView,
    FrequentLocationListCreateView,
    LoginView,
    LogoutView,
    NotificationListView,
    PassengerDetailView,
    PassengerListCreateView,
    ProductListView,
    RegisterView,
    RideAcceptView,
    RideAssignmentListCreateView,
    RideDetailView,
    RideListCreateView,
    RideRejectView,
    TeamDetailView,
    TeamDispatchReleaseView,
    TeamDispatchView,
    TeamListCreateView,
    TeamSplitListCreateView,
    TeamSplitReviewView,
    UserUpdateView,
    WishItemListCreateView,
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
    path("companions/", CompanionListView.as_view(), name="companion-list"),
    path(
        "companions/<int:pk>/",
        CompanionDetailView.as_view(),
        name="companion-detail",
    ),
    path("products/", ProductListView.as_view(), name="product-list"),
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
    path(
        "drivers/<int:driver_id>/profile/",
        DriverProfileView.as_view(),
        name="driver-profile",
    ),
    path("rides/<int:ride_id>/accept/", RideAcceptView.as_view(), name="ride-accept"),
    path("rides/<int:ride_id>/reject/", RideRejectView.as_view(), name="ride-reject"),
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

    # Notifications
    path("notifications/", NotificationListView.as_view(), name="notifications"),
]
