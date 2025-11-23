from django.urls import path
from .views import ReservationListCreateView, DriverOrdersView, TeamDispatchView

urlpatterns = [
    # 設定這隻 API 的路徑為 'reservation/'
    # 當外層轉發過來時，就會對應到這個 View
    path('reservation/', ReservationListCreateView.as_view(), name='reservation-list-create'),
    path('driver-orders/', DriverOrdersView.as_view(), name='driver-orders'),
    path('team-dispatch/', TeamDispatchView.as_view(), name='team-dispatch'),
]