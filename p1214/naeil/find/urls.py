# =====================================================================
# find/urls.py : 🏠 동네찾기 주소
#   naeil/urls.py 에서  path('find/', include('find.urls'))  →  주소 앞에 /find/ 가 붙음
#   html 링크 :  {% url 'find:listing' %}  →  /find/listing/
#   JS 에서는 base.html 의 window.URLS 로 꺼내 씀 (예: URLS.nearby)
# =====================================================================
from django.urls import path
from . import views

app_name = 'find'

urlpatterns = [
    path('listing/', views.listing, name='listing'),          # /find/listing/      맞춤매물 (?q=동네이름 · ?gu=관악구&dong=신림동)
    path('community/', views.community, name='community'),    # /find/community/    동네커뮤니티
    path('guide/', views.guide, name='guide'),                # /find/guide/        서울 동네 가이드 (?t=safe)
    path('api/nearby/', views.nearby, name='nearby'),         # /find/api/nearby/   주변 시설 개수 JSON (?lat=&lng=&r=)
]
