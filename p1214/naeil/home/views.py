# =====================================================================
# home/views.py : 메인 화면
# ---------------------------------------------------------------------
#  화면 : home/templates/index.html   (CSS static/css/main.css · JS static/js/main.js)
#  메인 맨 아래 '소통창구' 칸에 공지사항 · 자주묻는질문 최신 3개를 보여 주려고 board 앱 DB 를 읽음
# =====================================================================
from django.shortcuts import render
from board.models import Notice, Faq   # 다른 앱(board)의 모델도 이렇게 불러와서 쓸 수 있음


# 메인 배너 '지역 선택' 목록 (static/js/data.js 의 구 이름과 같아야 함)
GUS = '강남구 강동구 강북구 강서구 관악구 광진구 구로구 금천구 노원구 도봉구 동대문구 동작구 마포구 서대문구 서초구 성동구 성북구 송파구 양천구 영등포구 용산구 은평구 종로구 중구 중랑구'.split()


def index(request):
    context = {
        'gus': GUS,
        # [:3] = 앞에서 3개만 (SQL 의 LIMIT 3)
        # 순서는 board/models.py 의 Meta ordering 대로 (공지 : 고정글 → 최신순 / FAQ : order 순)
        'notices': Notice.objects.all()[:3],
        'faqs': Faq.objects.all()[:3],
    }
    # render(request, 'html파일이름', 넘길값)  →  html 에서 {{ notices }} 로 사용
    return render(request, 'index.html', context)
