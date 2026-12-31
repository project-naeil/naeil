# =====================================================================
# menu5_community/views.py : 💬 커뮤니티
#   page()    화면 (이야기 · 집 내놔요 · 모임 · 동네가게 · 같이 사기). 그리는 곳 : static/menu5_community/story.js
#   api_list  한 동네의 글 · 모임 · 집 목록   GET  /community/api/list/?sido=서울&gu=관악구&dong=신림동
#   api_add   글 · 답글 · 모임 · 집 올리기    POST /community/api/add/      {"kind": "post", ...}
#   api_mark  도움돼요 · 참여 · 도장          POST /community/api/mark/     {"kind": "vote", "key": "p-3"}
# =====================================================================
import re
from collections import Counter
from datetime import date
from django.core.exceptions import ValidationError
from django.http import JsonResponse
from django.shortcuts import render
from member.models import Profile
from member.views import api, number
from .models import Comment, Join, Meet, Post, RoomOut, Stamp, Vote

ROOMS = [f for f, _ in Profile.FORM]


def page(request, sido='', gu='', dong=''):
    return render(request, 'community.html')


def api_list(request):
    g = request.GET
    at = {k: g.get(k, '') for k in ('sido', 'gu', 'dong')}
    rows = lambda model, n: [x.as_js() for x in model.objects.filter(**at).select_related('user__profile')[:n]]
    comments = {}
    posts = rows(Post, 100)
    keys = [p['id'] for p in posts]
    from django.db.models import Q
    show = Q(key__in=keys) | Q(key__startswith='s')          # s1, s2 ... : 예시 글에 달린 답글도 보여 줌
    for c in Comment.objects.filter(show).select_related('user__profile'):
        comments.setdefault(c.key, []).append([Profile.of(c.user).nickname, c.text])
    return JsonResponse({'posts': posts, 'meets': rows(Meet, 100), 'outs': rows(RoomOut, 100), 'comments': comments,
                         'votes': Counter(Vote.objects.filter(show).values_list('key', flat=True)), 'joins': Counter(Join.objects.values_list('key', flat=True))})


def text(d, k, limit):
    """빈칸이 아니고 글자 수가 맞는지"""
    v = str(d.get(k) or '').strip()
    if not v or len(v) > limit:
        raise ValidationError('빈칸이 있거나 글자가 너무 길어요')
    return v


def key_of(d):
    k = str(d['key'])
    if not re.fullmatch(r'[a-z]-?\d{1,12}', k):
        raise ValueError
    return k


@api()
def api_add(request, d):
    me, kind = request.user, d['kind']
    if kind == 'comment':
        Comment.objects.create(user=me, key=key_of(d), text=text(d, 't', 200))
        return None
    at = {'user': me, 'sido': text(d, 'sido', 10), 'gu': text(d, 'gu', 30), 'dong': text(d, 'dong', 30)}
    if kind == 'post':
        if d['g'] not in dict(Post.TAG):
            raise ValueError
        return Post.objects.create(**at, tag=d['g'], title=text(d, 't', 60), body=text(d, 'b', 1000)).as_js()
    if kind == 'meet':
        row = Meet.objects.create(**at, title=text(d, 't', 30), when=text(d, 'd', 20), where=text(d, 'p', 20), limit=number(d['m'], 2, 50))
        Join.objects.create(user=me, key=f'v-{row.pk}')      # 만든 사람은 바로 참여
        return row.as_js()
    if kind == 'room':
        if d['k'] not in ('out', 'in') or d['f'] not in ROOMS:
            raise ValueError
        return RoomOut.objects.create(**at, kind=d['k'], room=d['f'], deposit=number(d['dep'], 0, 100000), rent=number(d['rent'], 1, 1000), day=date.fromisoformat(d['dt']), months=number(d['mo'], 1, 48), why=text(d, 'y', 20)).as_js()
    raise ValueError


@api()
def api_mark(request, d):
    me, key, kind = request.user, key_of(d), d['kind']
    if kind == 'stamp':                                       # 도장 3개를 모으고 한 번 더 누르면 혜택을 받고 0 으로
        s, _ = Stamp.objects.get_or_create(user=me, shop=key)
        s.count = 0 if s.count > 2 else s.count + 1
        s.save()
        return {'n': s.count}
    model = {'vote': Vote, 'join': Join}[kind]
    row, new = model.objects.get_or_create(user=me, key=key)
    if not new:
        row.delete()
    elif kind == 'join' and key.startswith('v-'):             # 회원이 만든 모임은 정원까지만
        m = Meet.objects.filter(pk=key[2:]).first()
        if not m or model.objects.filter(key=key).count() > m.limit:
            raise ValidationError('모임 자리가 다 찼어요')
    return {'on': new, 'n': model.objects.filter(key=key).count()}
