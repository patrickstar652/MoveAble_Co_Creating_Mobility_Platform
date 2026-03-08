# Views 模組
# 各組的 view 分別放在各自的檔案中

from .auth_views import LoginView, LogoutView
from .passenger_views import RideListCreateView, RideDetailView
from .driver_views import DriverOrdersView, TeamDispatchView, TeamDispatchReleaseView, DriverStatusUpdateView, DriverListView, RideAcceptView, RideRejectView, RideAssignmentListCreateView, DriverSelfRideCreateView, DriverProfileView, TeamListCreateView, TeamDetailView, DistrictListView, TeamSplitListCreateView, TeamSplitReviewView
from .admin_views import NotificationListView
