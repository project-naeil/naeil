# menu2_bill/views.py : 🧾 한 달 영수증. 시도 → 시군구 → 동 순서로 좁힘 (static/menu2_bill/bill.js)
from django.shortcuts import render


def bill(request, sido='', gu='', dong=''):
    """예산별 생활지도"""
    return render(request, 'bill.html')


def home(request, home_id):
    """집 하나의 한 달 영수증"""
    return render(request, 'bill.html')
