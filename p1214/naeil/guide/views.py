# =====================================================================
# guide/views.py : 📘 자취 가이드
# ---------------------------------------------------------------------
#  checklist() → guide/templates/checklist.html   계약·입주 체크 (체크한 내용은 브라우저 localStorage 에 저장)
#  selfcheck() → guide/templates/selfcheck.html   전세 자가진단 계산기 (입력값은 저장하지 않음)
#  damage()    → guide/templates/damage.html      피해를 입었을 때 대처 순서 + 공식 사이트
#  youth()     → guide/templates/youth.html       [추가 2026-12] 청년 주거 지원 (제도 종류 + 공식 사이트, 내용은 html 에 직접)
#  화면 내용은 static/js/guide.js 가 그림 · CSS : static/css/naeil.css
# =====================================================================
from django.shortcuts import render


def checklist(request):
    """계약·입주 체크 : 집 보기 전 → 현장 체크 → 계약할 때 → 입주 당일 4단계"""
    return render(request, 'checklist.html')


def selfcheck(request):
    """전세 자가진단 : 보증금 · 시세 · 근저당 + 등기부 질문 4개 → 양호 / 주의 / 위험"""
    return render(request, 'selfcheck.html')


def youth(request):
    """청년 지원 : 청년 월세 지원 · 전월세 보증금 대출 · 공공임대 · 지자체 지원 (조건은 공식 사이트에서 확인)"""
    return render(request, 'youth.html')


def damage(request):
    """피해 대처 : 임차권등기명령 → 보증보험 이행청구 → 무료 상담 → 피해자 결정 신청"""
    return render(request, 'damage.html')
