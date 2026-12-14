# =====================================================================
# compare/views.py : ⚖️ 비교 (매물비교 · 구별비교 · 동별비교 + 성적표 · 구 상세 · 테마 순위)
# ---------------------------------------------------------------------
#  함수              html (compare/templates/)     주소                        메뉴
#  listing()         compare_listing.html          /compare/listing/           매물비교 (준비 중)
#  gu()              compare_gu.html               /compare/gu/                구별비교 + 테마별 1등 동네
#  dong()            compare_dong.html             /compare/dong/              동별비교
#  dong_view()       compare_dong_view.html        /compare/dong/view/         동네 성적표 (메뉴 X, 동네 이름을 누르면 옴)
#  gu_view()         compare_gu_view.html          /compare/gu/view/           구 상세 (메뉴 X, 구 이름을 누르면 옴)
#  theme()           compare_theme.html            /compare/theme/             테마 전체 순위 (메뉴 X)
#  ★ html 이름 앞에 compare_ 를 붙인 이유 : find 앱에도 listing.html 이 있어서 이름이 겹치지 않게
#  화면 내용은 JS 가 그림 : static/js/data.js (서울 전체 동 예시 점수) + static/js/compare.js
#    처음 naeil 프로젝트 dong.html · compare.html · gu.html · ranking.html · theme_rank.html 을 옮김
#    어느 동네 · 구를 보여 줄지는 주소 ? 뒤 값(?gu=관악구&dong=신림동)을 JS 가 직접 읽음
#  CSS : static/css/data.css + static/css/compare.css
# =====================================================================
from django.shortcuts import render


def listing(request):
    """매물비교 : 좋아요한 매물 2~3개를 골라 나란히 비교 (처음 프로젝트에 매물 데이터가 없어서 준비 중)"""
    return render(request, 'compare_listing.html')


def gu(request):
    """구별비교 : 두 구를 골라 테마별 점수 비교 + 아래 테마 9개 1등 동네 카드 (처음 프로젝트 '구 비교' + '안심순위')"""
    return render(request, 'compare_gu.html')


def dong(request):
    """동별비교 : 두 동네를 골라 테마 점수 · 시설 수 · 시세 비교 (처음 프로젝트 '동네 비교')"""
    return render(request, 'compare_dong.html')


def dong_view(request):
    """동네 성적표 : ?gu=관악구&dong=신림동 (처음 프로젝트 /dong/)"""
    return render(request, 'compare_dong_view.html')


def gu_view(request):
    """구 상세 : ?name=마포구 → 구 점수 · 동 히트맵 · 동 순위 (처음 프로젝트 /gu/)"""
    return render(request, 'compare_gu_view.html')


def theme(request):
    """테마 전체 순위 : ?t=safe → 서울 전체 동 순위표 (처음 프로젝트 /ranking/theme/)"""
    return render(request, 'compare_theme.html')
