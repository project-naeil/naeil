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
    """동네궁합테스트 : 성향 질문 → 동네 MBTI 유형 + 싫은 조건으로 거른 뒤 잘 맞는 동네 TOP 5
    ?start=filter 로 들어오면 성향 질문을 건너뛰고 거르기부터 (JS 가 처리)"""
    return render(request, 'match.html')
