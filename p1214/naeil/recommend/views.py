# =====================================================================
# recommend/views.py : 🎯 추천 (동네궁합테스트)
# ---------------------------------------------------------------------
#    match() → recommend/templates/match.html   주소 /recommend/match/
#  CSS : static/css/recommend.css   JS : static/js/recommend.js
#  화면은 JS 가 그림 : static/js/data.js (서울 전체 동 예시 점수) + static/js/recommend.js
#    처음 naeil 프로젝트 '맞춤 동네 찾기'(동네 MBTI 8문항 + 안 맞는 동네 거르기 7문항 → TOP 5) 를 옮김
#  CSS : static/css/data.css + static/css/recommend.css
# =====================================================================
from django.shortcuts import render


def match(request):
    """동네궁합테스트 : [수정 2026-12] 나의 하루 6 → 성향 질문 8 → 이건 싫어요 7
    ?start=filter 로 들어오면 성향 질문을 건너뛰고 / ?step=filter 면 지난 답은 두고 거르기만 다시 (JS 가 처리)
    다 답하면 답을 브라우저에 저장하고 결과 페이지(result)로 이동"""
    return render(request, 'match.html')


def result(request):
    """[추가] 결과 · 자취생활 미리보기 : 동네 MBTI + 남은 동네 TOP 5 + 고른 동네의 생활만족도 · 하루 미리보기 · AI 생활분석
    ?dong=관악구 신림동 으로 들어오면 그 동네 미리보기 (매물 상세의 '이 동네 자취생활 미리보기')"""
    return render(request, 'result.html')
