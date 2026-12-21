# =====================================================================
# commute/views.py : 🚇 출퇴근 · 통학  [추가 2026-12]
# ---------------------------------------------------------------------
#  직장인은 회사(업무지구), 대학생은 학교를 기준점으로 동네와 매물을 찾는 메뉴
#  base()  → commute/templates/commute_base.html   기준점 찾기 (직장인 · 대학생 탭, 회사 · 학교, 출근 시각 · 수단 · 야근 · 재택)
#  dong()  → commute/templates/commute_dong.html   통근 동네 (30 · 45 · 60분 범위 + 표 + '10분 늘면 월세 N만 원')
#  value() → commute/templates/commute_value.html  가성비 동네 (비용 대비 만족도 그래프 + 예산 안 TOP 3)
#  near()  → commute/templates/commute_near.html   근처 매물 (시간 순, 단기 · 셰어 필터)
#  화면 내용은 static/js/commute.js 가 그림 (계산은 static/js/naeil.js) · CSS : static/css/naeil.css
#  고른 기준점은 브라우저(Store 의 prof)에 저장돼서 동네궁합테스트 결과 · 맞춤매물에도 그대로 쓰임
#  월 실수령액은 저장하지 않고 주소(?inc=260)로만 다음 페이지에 넘김
# =====================================================================
from django.shortcuts import render


def base(request):
    """기준점 찾기"""
    return render(request, 'commute_base.html')


def dong(request):
    """통근 동네 : ?inc= 월 실수령액(만원, 선택) 이 있으면 주거비 비율 열이 생김"""
    return render(request, 'commute_dong.html')


def value(request):
    """가성비 동네"""
    return render(request, 'commute_value.html')


def near(request):
    """근처 매물"""
    return render(request, 'commute_near.html')
