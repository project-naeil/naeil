# =====================================================================
# community/views.py : 💬 커뮤니티
# ---------------------------------------------------------------------
#  story()      → community/templates/story.html       동네 이야기 (예전 find/templates/community.html 그대로)
#  seoulguide() → community/templates/seoulguide.html  전국 동네 가이드 (예전 find/templates/guide.html 그대로)
#  groupbuy()   → community/templates/groupbuy.html    자취생 공구 (DB · static/js/community.js)
#  news()       → [수정 2026-12 · 3차] 동네 이야기 안의 '우리동네 소식' 칸으로 합침 → /community/story/#news 로 보냄
#  board()      → community/templates/board.html       [추가] 학교 · 회사 글 (같은 학교 · 업무지구 사람끼리)
# =====================================================================
from django.shortcuts import render, redirect
from django.urls import reverse
from .models import GroupBuy, News, Post


def story(request):
    """동네 이야기 : 구 · 동 · 분류 · 키워드로 글 걸러 보기 (static/js/find.js 가 걸러 줌)
    글 · 소식은 DB 에서 꺼냄 (넣는 곳 : /admin/)"""
    news = {}
    for n in News.objects.all():                       # { '2026-12': [[동네, 소식], …], … }
        news.setdefault(f'{n.date:%Y-%m}', []).append([n.dong, n.title])
    return render(request, 'story.html', {'posts': Post.objects.filter(room='').select_related('user')[:200], 'news': news})


def seoulguide(request):
    """전국 동네 가이드 : ?t=safe 처럼 테마를 넘기면 그 테마 TOP 10 기사"""
    return render(request, 'seoulguide.html')


def groupbuy(request):
    """자취생 공구 : 혼자 사기엔 많은 생필품을 이웃과 나눠 사기"""
    items = [{'id': g.pk, 't': g.title, 'place': g.place, 'need': g.need, 'have': g.have, 'price': f'1인 {g.price:,}원', 'end': f'{g.end_date.month}월 {g.end_date.day}일'} for g in GroupBuy.objects.all()]
    return render(request, 'groupbuy.html', {'items': items})


def news(request):
    """우리동네 소식 : 동네 이야기 페이지의 소식 칸으로 합침 (예전 주소로 들어와도 그쪽으로)"""
    return redirect(reverse('community:story') + '#news')


def board(request):
    """학교 · 회사 글 : 기준점(대학 · 업무지구)별 방 (DB 글 + 브라우저에 저장되는 글쓰기 · static/js/community.js)"""
    rooms = {}
    for p in Post.objects.exclude(room=''):            # { 'gangnam': ['제목', …], … }
        rooms.setdefault(p.room, []).append(p.title)
    return render(request, 'board.html', {'rooms': rooms})
