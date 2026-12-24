# =====================================================================
# commute/urls.py : 🧭 생활맞춤 주소  (naeil/urls.py 에서 'commute/' 로 연결)  [추가 2026-12]
# =====================================================================
from django.urls import path
from . import views

app_name = 'commute'
urlpatterns = [
    path('base/', views.base, name='base'),     # /commute/base/   기준점 설정
    path('dong/', views.dong, name='dong'),     # /commute/dong/   통근 동네
    path('value/', views.value, name='value'),  # /commute/value/  가성비 비교
    path('near/', views.near, name='near'),     # /commute/near/   근처 매물
]
