# =====================================================================
# member/views.py : 👤 회원 (회원가입 · 로그인 · 마이페이지)
#   화면은 static/member/ 의 js 가 그리고, 저장은 아래 api_ 함수가 DB 에 함
#   join()      회원가입 (아이디). 이메일 인증은 mail.py, 카카오 · 네이버 · 구글 가입은 social.py
#   api_save()  조건 · 찜 · 예산안 저장      POST /member/api/save/
#   api_consult() 상담 신청 · 지우기         POST /member/api/consult/
# =====================================================================
import json
from functools import wraps
from django.contrib.auth import login
from django.core.exceptions import ValidationError
from django.db import transaction
from django.http import JsonResponse
from django.shortcuts import redirect, render
from django.utils.http import url_has_allowed_host_and_scheme
from django.views.decorators.http import require_POST
from . import mail
from .forms import JoinForm, ProfileForm, clean_nick
from .models import BudgetPlan, Consult, Like, Profile


def api():
    """JSON 을 받는 함수에 붙임 : 로그인 확인 · JSON 읽기 · 잘못된 값이면 400"""
    def deco(fn):
        @require_POST
        @wraps(fn)
        def run(request):
            if not request.user.is_authenticated:
                return JsonResponse({'error': '로그인이 필요해요'}, status=401)
            try:
                d = json.loads(request.body)
                if not isinstance(d, dict):
                    raise ValueError
                with transaction.atomic():
                    return JsonResponse(fn(request, d) or {'ok': True})
            except ValidationError as e:
                return JsonResponse({'error': e.messages[0]}, status=400)
            except (KeyError, TypeError, ValueError, AttributeError, OverflowError):
                return JsonResponse({'error': '저장할 값을 다시 확인해 주세요'}, status=400)
        return run
    return deco


def number(v, lo, hi, kind=int):
    """숫자이고 범위 안인지 확인"""
    v = kind(v)
    if not lo <= v <= hi:
        raise ValueError
    return v


def first_error(form):
    return ValidationError(next(iter(form.errors.values()))[0])


def join(request):
    if request.user.is_authenticated:
        return redirect('home:index')
    done = mail.okay(request)                                # 인증이 끝난 이메일 (mail.py)
    form = JoinForm(request.POST if request.method == 'POST' else None, mail=done)
    if request.method == 'POST' and form.is_valid():
        with transaction.atomic():
            user = form.save()
            Profile.objects.create(user=user, nickname=form.cleaned_data['nick'])
        request.session.pop('mail', None)                   # 인증은 가입 한 번에만 씀
        login(request, user)
        to = request.GET.get('next', '')
        ok = url_has_allowed_host_and_scheme(to, {request.get_host()}, require_https=request.is_secure())
        return redirect(to if ok else 'member:mypage')      # 마이페이지에서 조건을 고름
    return render(request, 'join.html', {'form': form, 'mail_done': done})


def mypage(request):
    """마이페이지 (로그인 전이면 화면에서 가입 안내를 보여 줌)"""
    return render(request, 'mypage.html')


@api()
def api_save(request, d):
    """바뀐 것만 받아서 저장. 예) {"likes": [...]} 또는 {"prof": {...}, "nick": "하나"}"""
    user, row = request.user, Profile.of(request.user)
    if 'nick' in d:
        row.nickname = clean_nick(d['nick'], user)
    if 'prof' in d:
        form = ProfileForm.from_js(d['prof'], row)
        if not form.is_valid():
            raise first_error(form)
        row = form.save(commit=False)
    if 'fee' in d: row.fee = number(d['fee'], 0, 500)
    if 'util' in d: row.utility = number(d['util'], 0, 500)
    if 'loan' in d: row.loan = number(d['loan'], 0, 100000)
    if 'rate' in d: row.loan_rate = number(d['rate'], 0, 20, float)
    if 'std' in d:
        s = d['std']
        row.option_rule = {'need': [str(x)[:10] for x in s['need']][:10], 'price': {str(k)[:10]: number(v, 0, 1000, float) for k, v in list(s['price'].items())[:10]}, 'term': number(s['term'], 1, 120)}
    row.save()
    if 'likes' in d:                    # [{"id": "집 번호", "title": "강남구 신사동 월세 1,000/62"}, ...]
        want = {str(x['id'])[:20]: str(x.get('title', ''))[:120] for x in d['likes'][:300]}
        Like.objects.filter(user=user).exclude(home_id__in=want).delete()
        have = set(Like.objects.filter(user=user).values_list('home_id', flat=True))
        Like.objects.bulk_create([Like(user=user, home_id=k, title=t) for k, t in want.items() if k not in have])
    if 'plans' in d:
        BudgetPlan.objects.filter(user=user).delete()
        BudgetPlan.objects.bulk_create([BudgetPlan(user=user, room=str(p['form'])[:10], deposit=number(p['dep'], 0, 1000000), monthly=number(p['cap'], 0, 10000), sido=str(p.get('s') or '')[:10], gu=str(p.get('g') or '')[:30],
                                                   loan=number(p.get('loan') or 0, 0, 100000), loan_rate=number(p.get('rate') or 0, 0, 20, float)) for p in d['plans'][:5]])


@api()
def api_consult(request, d):
    """{"delete": 번호} 면 지우기, 아니면 새 신청"""
    if d.get('delete'):
        Consult.objects.filter(user=request.user, pk=number(d['delete'], 1, 10**12)).delete()
        return None
    c = Consult.objects.create(user=request.user, broker=str(d['b'])[:100], home=str(d['t'])[:120], want=str(d['w'])[:30], day=str(d.get('d') or '')[:20], memo=str(d.get('m') or '')[:200])
    return c.as_js()
