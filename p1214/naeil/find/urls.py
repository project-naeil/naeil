# =====================================================================
# find/urls.py : 🏠 맞춤매물 주소  (naeil/urls.py 에서 'find/' 로 연결)
# =====================================================================
from django.urls import path
from . import views

app_name = 'find'
urlpatterns = [
    path('listing/', views.listing, name='listing'),              # /find/listing/      맞춤매물 지도 (?q=동네이름)
    path('listing/<int:pk>/', views.detail, name='detail'),       # [추가] /find/listing/3/  매물 상세
    path('community/', views.community, name='community'),        # (옮김) → /community/story/ 로 이동
    path('guide/', views.guide, name='guide'),                    # (옮김) → /community/seoulguide/ 로 이동
    path('listings.js', views.listings_js, name='listings_js'),    # [추가] DB 매물 → window.DB_LISTINGS (naeil.js 보다 먼저 불러옴)
    path('api/nearby/', views.nearby, name='nearby'),             # /find/api/nearby/   주변 시설 개수 JSON (?lat=&lng=&r=)
]
