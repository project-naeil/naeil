# =====================================================================
# home/views.py : 메인 화면
# ---------------------------------------------------------------------
#  화면 : home/templates/index.html   (CSS static/css/main.css · JS static/js/main.js)
#  메인 맨 아래 '소통창구' 칸에 공지사항 · 자주묻는질문 최신 3개를 보여 주려고 board 앱 DB 를 읽음
# =====================================================================
from django.shortcuts import render
from board.models import Notice, Faq   # 다른 앱(board)의 모델도 이렇게 불러와서 쓸 수 있음


def index(request):
    context = {
        # [:3] = 앞에서 3개만 (SQL 의 LIMIT 3)
        # 순서는 board/models.py 의 Meta ordering 대로 (공지 : 고정글 → 최신순 / FAQ : order 순)
        'notices': Notice.objects.all()[:3],
        'faqs': Faq.objects.all()[:3],
    }
    # render(request, 'html파일이름', 넘길값)  →  html 에서 {{ notices }} 로 사용
    return render(request, 'index.html', context)
