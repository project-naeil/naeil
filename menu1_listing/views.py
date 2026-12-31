# menu1_listing/views.py : 🏠 맞춤매물. 목록 · 지도 · 상세는 브라우저에서 그림 (static/menu1_listing/)
from django.shortcuts import render


def listing(request):
    """일반매물 지도와 목록"""
    return render(request, 'listing.html')


def dong(request, sido, gu, dong):
    """한 동네의 매물만 보기"""
    return render(request, 'listing.html')


def home(request, home_id):
    """매물 상세 (home_id : 건물마다 정해진 번호. data 를 바꿔도 같은 건물이면 그대로)"""
    return render(request, 'listing.html')


def apply(request):
    """청약주택 목록"""
    return render(request, 'listing.html')


def apply_view(request, notice_id):
    """청약 공고 상세"""
    return render(request, 'listing.html')
