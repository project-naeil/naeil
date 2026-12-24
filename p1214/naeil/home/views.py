# =====================================================================
# home/views.py : 메인 화면
# ---------------------------------------------------------------------
#  화면 : home/templates/index.html   (CSS static/css/main.css · JS static/js/main.js)
#  메인 맨 아래 '소통창구' 칸에 공지사항 · 자주묻는질문 최신 3개를 보여 주려고 board 앱 DB 를 읽음
# =====================================================================
from django.shortcuts import render
from find.models import Facility
from board.models import Notice, Faq   # 다른 앱(board)의 모델도 이렇게 불러와서 쓸 수 있음


# 메인 배너 '지역 선택' 목록 : 전국 17개 시도 (static/js/nation.js 의 이름과 같아야 함)
SIDOS = '서울 부산 대구 인천 광주 대전 울산 세종 경기 강원 충북 충남 전북 전남 경북 경남 제주'.split()


def index(request):
    cnt = Facility.objects.count()
    context = {
        'sidos': SIDOS,
        'facility_cnt': cnt,             # 시설 DB 개수 (0 이면 메인 숫자 칸에서 빠짐)
        'facility_man': cnt // 10000,    # 1,044,908 → 104 (만 단위, 아래는 버림). 1만 건보다 적으면 0 → 원래 숫자로 보임
        # [:3] = 앞에서 3개만 (SQL 의 LIMIT 3)
        # 순서는 board/models.py 의 Meta ordering 대로 (공지 : 고정글 → 최신순 / FAQ : order 순)
        'notices': Notice.objects.all()[:3],
        'faqs': Faq.objects.all()[:3],
    }
    # render(request, 'html파일이름', 넘길값)  →  html 에서 {{ notices }} 로 사용
    return render(request, 'index.html', context)
