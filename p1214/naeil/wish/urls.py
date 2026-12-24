# =====================================================================
# wish/urls.py : ♡ 찜 목록 주소  (naeil/urls.py 에서 'wish/' 로 연결)
#   맞춤매물에서 '좋아요' → 찜한 매물 / '담기' → 비교함 / 2개 이상 비교하면 → 비교 기록
# =====================================================================
from django.urls import path
from . import views

app_name = 'wish'
urlpatterns = [
    path('likes/', views.likes, name='likes'),        # /wish/likes/    찜한 매물
    path('compare/', views.compare, name='compare'),  # /wish/compare/  비교함 (매물 비교 · 동별 비교)
    path('history/', views.history, name='history'),  # /wish/history/  비교 기록
]
