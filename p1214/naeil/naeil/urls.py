# =====================================================================
# naeil/urls.py : 전체 주소의 시작점
# ---------------------------------------------------------------------
#  브라우저 주소 → 앞부분을 보고 어느 앱(카테고리)의 urls.py 로 보낼지 정함
#    예) /board/faq/  →  'board/' 로 시작  →  board/urls.py 에서 'faq/' 를 찾음
#  html 에서 주소는 직접 쓰지 않고  {% url '앱이름:이름' %}  으로 씀
#    예) {% url 'board:faq' %}  →  /board/faq/
#  → 여기서 앞부분(예: 'board/')을 바꿔도 html 링크가 자동으로 따라 바뀜
# =====================================================================
from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('admin/', admin.site.urls),              # 관리자 페이지 (공지 · FAQ 작성, Q&A 답변)
    path('', include('home.urls')),               # 메인          /
    path('member/', include('member.urls')),      # 👤 회원        /member/login/ ...
    path('find/', include('find.urls')),          # 🏠 동네찾기     /find/listing/ ...
    path('compare/', include('compare.urls')),    # ⚖️ 비교        /compare/gu/ ...
    path('recommend/', include('recommend.urls')),# 🎯 추천        /recommend/match/
    path('board/', include('board.urls')),        # 💬 소통창구     /board/qna/ ...
    path('etc/', include('etc.urls')),            # 📄 ETC        /etc/terms/ ...
]
