import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')
django.setup()

from rest_framework.test import APIRequestFactory, force_authenticate
from reservation.views.admin_views import AdminPassengerCreateView
from reservation.models import Users

factory = APIRequestFactory()
url = '/api/admin/passengers/create/'
payload = {
    'passenger_name': '林佳蓉',
    'phone': '0912345679',
    'id_number': '',
    'is_ltc_eligible': True,
    'ltc_subsidy_type': '一般',
    'care_level': '2',
    'home_address': '大直街九巷七弄',
    'preferred_driver_id': '',
    'need_stair': False,
    'notes': '',
    'companion_name': '',
    'companion_phone': '',
    'driver_phone': '',
    'preferred_driver_name': ''
}

request = factory.post(url, payload, format='json')
# Mock an admin user
admin_user = Users.objects.filter(user_role='admin').first()
if not admin_user:
    admin_user = Users.objects.create(phone_number='000', password_hash='000', user_role='admin')

force_authenticate(request, user=admin_user)
view = AdminPassengerCreateView.as_view()

try:
    response = view(request)
    print('STATUS:', response.status_code)
    print('DATA:', response.data)
except Exception as e:
    import traceback
    traceback.print_exc()
