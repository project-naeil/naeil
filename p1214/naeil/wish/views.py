# =====================================================================
# wish/views.py : ♡ 찜 목록
# ---------------------------------------------------------------------
#  지금은 찜 · 비교함 · 비교 기록을 브라우저 localStorage 에 저장해요 (static/js/naeil.js 의 Store)
#  TODO : 매물 모델(Listing)과 찜 모델(Like · CompareLog)을 만들면 로그인한 사람은 DB 에 저장하기
#    예) Like.objects.filter(user=request.user)  /  CompareLog.objects.filter(user=request.user)
#  화면은 static/js/wish.js 가 그림 · CSS : static/css/naeil.css
# =====================================================================
from django.shortcuts import render


def likes(request):
    """찜한 매물 : 매물 상세 · 지도 팝업에서 좋아요를 누른 매물"""
    return render(request, 'wish_likes.html')


def compare(request):
    """비교함 : 담기를 누른 매물(최대 3개)을 매물 비교 · 동별 비교로 보기. 2개 이상이면 비교 기록에 남김"""
    return render(request, 'wish_compare.html')


def history(request):
    """비교 기록 : 지난 비교 묶음 · 다시 비교"""
    return render(request, 'wish_history.html')
