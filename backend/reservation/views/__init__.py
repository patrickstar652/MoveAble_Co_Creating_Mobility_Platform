# Views 模組
# 各組的 view 分別放在各自的檔案中

from reservation.views.auth_views import LoginView, LogoutView, UserUpdateView
from reservation.views.register_views import RegisterView, CheckPhoneView, CheckIDView
from reservation.views.passenger_views import (
    RideListCreateView, RideDetailView,
    FrequentLocationListCreateView, FrequentLocationDetailView,
    FrequentRouteListCreateView, FrequentRouteDetailView,
    PassengerDetailView, PassengerListCreateView, ProductListView,ProductDetailView,
    CompanionListView, CompanionDetailView,
    BuyRecordListCreateView, BuyRecordDetailView, WishItemListCreateView
)
from reservation.views.driver_views import DriverOrdersView, TeamDispatchView, TeamDispatchReleaseView, DriverStatusUpdateView, DriverListView, RideAcceptView, RideRejectView, RideAssignmentListCreateView, DriverSelfRideCreateView, DriverProfileView, TeamListCreateView, TeamDetailView, DistrictListView, TeamSplitListCreateView, TeamSplitReviewView, DriverLookupView, RideStartView, RideCompleteView
from reservation.views.admin_views import (
    NotificationListView,
    NotificationViewSet,
    ProductViewSet,
    BuyRecordViewSet,
    WishItemViewSet,
    # 6.1 司機資料管理
    AdminDriverListView,
    AdminDriverDetailView,
    AdminDriverCreateView,
    AdminDriverTransferTeamView,
    AdminDriverToggleStatusView,
    # 6.3 乘車訂單管理
    AdminRideListView,
    AdminRideDetailView,
    AdminRideCreateView,
    AdminRideUpdateView,
    AdminRideCancelView,
    AdminRideAssignView,
    AdminAvailableDriversView,
    # 6.4 乘客資料管理
    AdminPassengerListView,
    AdminPassengerDetailView,
    AdminPassengerCreateView,
    AdminPassengerUpdateView,
    AdminPassengerToggleStatusView,
    AdminPassengerRidesView,
)
