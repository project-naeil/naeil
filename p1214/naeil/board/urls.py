# =====================================================================
# board/urls.py : 💬 소통창구 주소
#   naeil/urls.py 에서  path('board/', include('board.urls'))  →  주소 앞에 /board/
#   html 링크 :  {% url 'board:faq' %}   →  /board/faq/
#               {% url 'board:qview' q.pk %}  →  /board/qna/3/   (숫자가 필요한 주소는 뒤에 값 넣기)
#   <int:pk> : 주소의 숫자 부분을 views 함수의 pk 로 넘겨줌
# =====================================================================
from django.urls import path
from . import views

app_name = 'board'

urlpatterns = [
    # Q&A
    path('qna/', views.qna, name='qna'),                    # /board/qna/          목록
    path('qna/write/', views.qwrite, name='qwrite'),        # /board/qna/write/    글쓰기 (로그인 필요)
    path('qna/<int:pk>/', views.qview, name='qview'),       # /board/qna/3/        상세
    # 공지사항
    path('notice/', views.notice, name='notice'),           # /board/notice/       목록
    path('notice/<int:pk>/', views.nview, name='nview'),    # /board/notice/3/     상세
    # 자주묻는질문 · 고객센터
    path('faq/', views.faq, name='faq'),                    # /board/faq/
    path('support/', views.support, name='support'),        # /board/support/
]
