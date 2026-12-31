# menu3_town/views.py : 🧩 동네궁합. 가입할 때 고른 조건으로 동네 5곳 추천 (static/menu3_town/town.js)
from django.shortcuts import render


def town(request):
    """나와 맞는 동네 5곳"""
    return render(request, 'town.html')
