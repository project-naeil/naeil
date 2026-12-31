# event_test/views.py : 🎁 동네 찾기 테스트 (static/event_test/quiz.js). 이벤트를 바꿀 때는 common/static/common/js/dock.js 의 EVENT 도 같이
from django.shortcuts import render


def test(request):
    """질문 7개"""
    return render(request, 'test.html')


def result(request):
    """결과"""
    return render(request, 'test.html')
