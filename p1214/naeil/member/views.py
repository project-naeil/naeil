# =====================================================================
# member/views.py : 👤 회원 (회원가입 · 마이페이지 · 좋아요)
# ---------------------------------------------------------------------
#  로그인 · 로그아웃은 Django 기본 기능(LoginView · LogoutView)을 member/urls.py 에서 바로 씀
#  회원 정보는 Django 기본 User 테이블(auth_user)에 저장됨 → 따로 모델을 만들지 않음
#    join()   → member/templates/join.html     주소 /member/join/
#    mypage() → member/templates/mypage.html   주소 /member/mypage/   (로그인 필요)
#    life()   → JSON                           주소 /member/life/     [추가] 나의 이동 기준 저장 · 지우기 (생활맞춤에서 부름)
#    likes()  → member/templates/likes.html    주소 /member/likes/    (로그인 필요)
# =====================================================================
import json
import re
from django.http import JsonResponse
from django.shortcuts import render, redirect
from django.views.decorators.http import require_POST
from django.contrib.auth import login
from django.contrib.auth.decorators import login_required
from .forms import SignupForm   # 기본 회원가입 폼(아이디 · 비밀번호 · 비밀번호 확인) + 이메일 (member/forms.py)
from .models import LifeProfile
from board.models import Question


def join(request):
    """회원가입 : 가입하자마자 로그인 상태로 만들고 메인으로 이동"""
    if request.user.is_authenticated:   # [추가] 이미 로그인했으면 가입 화면 대신 메인으로
        return redirect('home:index')
    if request.method == 'POST':
        form = SignupForm(request.POST)
        if form.is_valid():          # 아이디 중복 · 이메일 중복 · 비밀번호 규칙 · 비밀번호 확인 일치 검사
            user = form.save()       # auth_user 테이블에 저장 (비밀번호는 암호화돼서 저장됨)
            login(request, user)     # 바로 로그인
            return redirect('home:index')
    else:
        form = SignupForm()
    return render(request, 'join.html', {'form': form})


@login_required
def mypage(request):
    """마이페이지 : 내 정보 + 내가 쓴 Q&A 최근 5개"""
    my_questions = Question.objects.filter(user=request.user)[:5]   # WHERE user = 나
    life = LifeProfile.objects.filter(user=request.user).first()   # 생활맞춤에서 저장한 이동 기준 (없으면 None)
    return render(request, 'mypage.html', {'my_questions': my_questions, 'life': life, 'life_js': life.as_js() if life else None})


@require_POST
def life(request):
    """[추가 2026-12-24] 나의 이동 기준 저장 (static/js/commute.js 가 JSON 으로 보냄) / {"delete": true} 면 지우기"""
    if not request.user.is_authenticated:
        return JsonResponse({'error': '로그인이 필요해요'}, status=401)
    try:
        d = json.loads(request.body)
        if d.get('delete'):
            LifeProfile.objects.filter(user=request.user).delete()
            return JsonResponse({'ok': True})
        daily, custom = d.get('daily') or {}, d.get('custom') or {}

        def num(v, lo, hi):          # 숫자 범위 검사
            v = int(v)
            if not lo <= v <= hi:
                raise ValueError
            return v

        def won(k):                  # 하루 이동비 : 비어 있으면 None (= 거리로 추정)
            return None if daily.get(k) in (None, '') else num(daily[k], 0, 200000)

        row = {
            'who': d['who'], 'place': str(d['place'])[:80], 'place_name': str(d['placeName'])[:100], 'time': d['time'], 'mode': d['mode'],
            'late': str(d.get('late', '0')), 'remote': num(d.get('remote', 0), 0, 5), 'max_t': num(d['maxT'], 10, 120), 'budget': num(d['budget'], 20, 300),
            'cost_pt': won('pt'), 'cost_car': won('car'), 'cost_walk': won('walk'), 'place_info': None,
        }
        if (row['who'] not in dict(LifeProfile.WHO) or row['mode'] not in dict(LifeProfile.MODE) or row['late'] not in ('0', '1', '3')
                or not re.fullmatch(r'([01]\d|2[0-3]):[0-5]\d', row['time'])):
            raise ValueError
        if row['place'] == 'custom':
            row['place_info'] = {'sido': str(custom['sido'])[:10], 'addr': str(custom.get('addr', ''))[:200], 'lat': float(custom['lat']), 'lng': float(custom['lng'])}
    except (KeyError, TypeError, ValueError, AttributeError):
        return JsonResponse({'error': '저장할 값을 다시 확인해 주세요'}, status=400)
    LifeProfile.objects.update_or_create(user=request.user, defaults=row)   # 있으면 고치고 없으면 새로
    return JsonResponse({'ok': True})


def likes(request):
    """좋아요 : [수정 2026-12] 찜 목록 > 찜한 매물 로 옮김 (예전 주소로 들어오면 이동만)"""
    return redirect('wish:likes')
