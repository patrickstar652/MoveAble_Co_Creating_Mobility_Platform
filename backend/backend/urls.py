"""
URL configuration for backend project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/5.2/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
# from django.contrib import admin
from django.urls import path
from django.urls import path, include # <--- ⚠️ 注意：一定要多匯入 include

urlpatterns = [
    # path('admin/', admin.site.urls),
    # --- 新增下面這一行 ---
    # 意思是：把 http://你的網址/api/.... 的請求
    # 全部轉發到 reservation/urls.py 去找路
    path('api/', include('reservation.urls')),
]
