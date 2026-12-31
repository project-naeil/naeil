# home/views.py : 첫 화면
from django.shortcuts import render
from board.models import Faq, Notice


def index(request):
    """메인 : 아래쪽 소통창구에 공지 3개 · 자주묻는질문 3개를 DB 에서 꺼내 보여 줌"""
    return render(request, 'home.html', {'notices': Notice.objects.all()[:3], 'faqs': Faq.objects.all()[:3], 'sidos': '서울 부산 대구 인천 광주 대전 울산 세종 경기 강원 충북 충남 전북 전남 경북 경남 제주'.split()})
