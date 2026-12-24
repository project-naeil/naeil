# =====================================================================
# find/urls.py : 🏠 맞춤매물 주소  (naeil/urls.py 에서 'find/' 로 연결)
# =====================================================================
from django.urls import path
from . import apply, views

app_name = 'find'
urlpatterns = [
    path('listing/', views.listing, name='listing'),              # /find/listing/      맞춤매물 지도 (?q=동네이름)
    path('listing/<int:pk>/', views.detail, name='detail'),       # [추가] /find/listing/3/  매물 상세
    path('community/', views.community, name='community'),        # (옮김) → /community/story/ 로 이동
    path('guide/', views.guide, name='guide'),                    # (옮김) → /community/seoulguide/ 로 이동
    path('listings.js', views.listings_js, name='listings_js'),    # [추가] DB 매물 → window.DB_LISTINGS (naeil.js 보다 먼저 불러옴)
    path('deal/<int:pk>/', views.deal, name='deal'),               # [추가] 실거래 건물 상세 (매물 상세와 같은 화면)
    path('apply/', apply.page, name='apply'),                      # [추가] /find/apply/        청약주택
    path('apply/place/<str:pk>/', apply.place, name='apply_place'),  # [추가] 공고가 없는 공공임대 단지 상세
    path('apply/<str:pk>/', apply.detail, name='apply_detail'),    # [추가] 청약 공고 상세
    path('api/apply/', apply.api, name='apply_api'),               # [추가] 청약 목록 JSON
    path('api/deals/', views.deals, name='deals'),                 # [추가] 맞춤매물의 실거래 건물 목록 JSON
    path('api/nearby/', views.nearby, name='nearby'),             # /find/api/nearby/   주변 시설 개수 JSON (?lat=&lng=&r=)
]
