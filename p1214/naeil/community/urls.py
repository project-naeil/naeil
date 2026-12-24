# =====================================================================
# community/urls.py : 💬 커뮤니티 주소  (naeil/urls.py 에서 'community/' 로 연결)
#   예전 find 앱의 동네커뮤니티(/find/community/) · 전국 동네 가이드(/find/guide/) 를 이 앱으로 옮김
#   (예전 주소로 들어오면 find/views.py 가 여기로 보내 줌)
# =====================================================================
from django.urls import path
from . import views

app_name = 'community'
urlpatterns = [
    path('story/', views.story, name='story'),                 # /community/story/       동네 이야기 (예전 동네커뮤니티)
    path('groupbuy/', views.groupbuy, name='groupbuy'),        # /community/groupbuy/    자취생 공구
    path('news/', views.news, name='news'),                    # /community/news/        → 동네 이야기 #news 로 보냄 (소식 칸으로 합침)
    path('board/', views.board, name='board'),                 # /community/board/       [추가] 학교 · 회사 글
    path('seoulguide/', views.seoulguide, name='seoulguide'),  # /community/seoulguide/  전국 동네 가이드 (?t=safe)
]
