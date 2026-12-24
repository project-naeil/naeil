# =====================================================================
# commute/views.py : 🧭 생활맞춤  [추가 2026-12]
# ---------------------------------------------------------------------
#  직장인은 회사(업무지구), 대학생은 학교를 기준점으로 동네와 매물을 찾는 메뉴
#  base()  → commute/templates/commute_base.html   통근 동네 찾기 = 기준점 설정 + 동네 결과 (직장인 · 대학생 탭, 회사 · 학교, 출근 시각 · 수단 · 야근 · 재택)
#  dong()  → commute/templates/commute_dong.html   지도에서 자세히 보기 (지도 + 표 + '10분 늘면 월세 N만 원')
#  value() → commute/templates/commute_value.html  가성비 매물 (비용 대비 만족도 그래프 + 예산 안 TOP 3 + 근처 매물)
#  near()  → 가성비 매물로 합침 (이동만)
#  화면 내용은 static/js/commute.js 가 그림 (계산은 static/js/naeil.js) · CSS : static/css/naeil.css
#  고른 기준점은 브라우저(Store 의 prof)에 저장돼서 동네궁합테스트 결과 · 맞춤매물에도 그대로 쓰임
#  월 실수령액은 저장하지 않고 주소(?inc=260)로만 다음 페이지에 넘김
# =====================================================================
from django.shortcuts import redirect, render


def base(request):
    """통근 동네 찾기 : 기준점 설정 + 조건에 맞는 동네"""
    return render(request, 'commute_base.html')


def dong(request):
    """통근 동네 : ?inc= 월 실수령액(만원, 선택) 이 있으면 주거비 비율 열이 생김"""
    return render(request, 'commute_dong.html')


def value(request):
    """가성비 매물 : 비용 대비 만족도 + 근처 매물"""
    return render(request, 'commute_value.html')


def near(request):
    """근처 매물 : [수정 2026-12-24] 가성비 매물로 합침 (예전 주소로 들어오면 이동만)"""
    return redirect('commute:value')
