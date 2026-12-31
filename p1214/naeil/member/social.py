# =====================================================================
# member/social.py : 카카오 · 네이버 · 구글 로그인 (가입도 같은 버튼)
#   start()    버튼을 누르면 → 카카오 등의 로그인 화면으로 보냄      /member/social/kakao/
#   callback() 로그인하고 돌아오면 → 처음이면 가입, 아니면 로그인     /member/social/kakao/callback/
#   키는 .env 에 적음 (이름은 .env.example 참고). 받는 정보는 회원 번호 · 닉네임 · 이메일
# =====================================================================
import hashlib
import json
import logging
import secrets
from urllib.error import URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from django.conf import settings
from django.contrib import messages
from django.contrib.auth import login
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.core.validators import validate_email
from django.db import transaction
from django.http import Http404
from django.shortcuts import redirect
from django.urls import reverse
from django.utils.http import url_has_allowed_host_and_scheme
from .models import Profile, SocialAccount

log = logging.getLogger(__name__)
BACKEND = 'django.contrib.auth.backends.ModelBackend'

# kakao 의 scope 를 비워 두면 카카오 개발자 화면의 '동의항목' 에서 켠 것(닉네임 · 이메일)을 모두 물어봄
SITES = {
    'kakao': {
        'name': '카카오', 'scope': '',
        'login': 'https://kauth.kakao.com/oauth/authorize',
        'token': 'https://kauth.kakao.com/oauth/token',
        'me': 'https://kapi.kakao.com/v2/user/me',
        'read': lambda d: (d['id'], ((d.get('kakao_account') or {}).get('profile') or {}).get('nickname') or (d.get('properties') or {}).get('nickname'), (d.get('kakao_account') or {}).get('email')),
    },
    'naver': {
        'name': '네이버', 'scope': '',
        'login': 'https://nid.naver.com/oauth2.0/authorize',
        'token': 'https://nid.naver.com/oauth2.0/token',
        'me': 'https://openapi.naver.com/v1/nid/me',
        'read': lambda d: (d['response']['id'], d['response'].get('nickname'), d['response'].get('email')),
    },
    'google': {
        'name': '구글', 'scope': 'openid profile email',
        'login': 'https://accounts.google.com/o/oauth2/v2/auth',
        'token': 'https://oauth2.googleapis.com/token',
        'me': 'https://openidconnect.googleapis.com/v1/userinfo',
        'read': lambda d: (d['sub'], d.get('name'), d.get('email')),
    },
}


def site_or_404(key):
    if key not in SITES:
        raise Http404
    return SITES[key], settings.SOCIAL_KEYS[key]


def fail(request, text):
    messages.error(request, text)
    return redirect('member:login')


def ask(url, data=None, token=None):
    """주소를 불러서 JSON 답을 받음"""
    head = {'Accept': 'application/json'}
    if token:
        head['Authorization'] = f'Bearer {token}'
    body = urlencode(data).encode() if data else None
    with urlopen(Request(url, data=body, headers=head), timeout=10) as r:
        return json.loads(r.read())


def back_url(request, key):
    """카카오 · 네이버 · 구글 개발자 화면에 등록한 주소와 글자까지 같아야 함"""
    return request.build_absolute_uri(reverse('member:social_callback', args=[key]))


def start(request, key):
    site, keys = site_or_404(key)
    if request.user.is_authenticated:
        return redirect('home:index')
    if not keys['id'] or (key != 'kakao' and not keys['secret']):
        return fail(request, f"{site['name']} 로그인은 아직 준비 중이에요. 다른 방법으로 로그인해 주세요")
    state, to = secrets.token_urlsafe(24), request.GET.get('next', '')
    if not url_has_allowed_host_and_scheme(to, {request.get_host()}, require_https=request.is_secure()):
        to = ''                                   # 다른 사이트로는 보내지 않음
    request.session['social'] = {'key': key, 'state': state, 'next': to}
    q = {'response_type': 'code', 'client_id': keys['id'], 'redirect_uri': back_url(request, key), 'state': state}
    if site['scope']:
        q['scope'] = site['scope']
    return redirect(site['login'] + '?' + urlencode(q))


def callback(request, key):
    site, keys = site_or_404(key)
    memo = request.session.pop('social', None) or {}      # 한 번만 쓰고 버림
    state = request.GET.get('state', '')
    if memo.get('key') != key or not secrets.compare_digest(state.encode(), memo.get('state', '').encode()):
        return fail(request, '로그인 시간이 지났어요. 다시 눌러 주세요')
    if request.GET.get('error') or not request.GET.get('code'):
        return fail(request, f"{site['name']} 로그인을 취소했어요")
    data = {'grant_type': 'authorization_code', 'client_id': keys['id'], 'redirect_uri': back_url(request, key), 'code': request.GET['code'], 'state': state}
    if keys['secret']:
        data['client_secret'] = keys['secret']
    if key != 'naver':
        data.pop('state')
    try:
        uid, nick, mail = site['read'](ask(site['me'], token=ask(site['token'], data)['access_token']))
        if not uid:
            raise ValueError
    except (URLError, OSError, KeyError, TypeError, ValueError, AttributeError) as e:
        log.error('%s 로그인 실패 : %s', key, e)           # 키가 틀렸거나 등록한 주소가 다르면 여기로 옴
        return fail(request, f"{site['name']}에서 정보를 받지 못했어요. 잠시 뒤 다시 해 주세요")
    user, new = find_or_join(key, str(uid), nick, clean_mail(mail))
    if not user.is_active:
        return fail(request, '지금은 쓸 수 없는 계정이에요. 고객센터에 문의해 주세요')
    login(request, user, backend=BACKEND)
    return redirect(memo.get('next') or ('member:mypage' if new else 'home:index'))   # 처음이면 마이페이지에서 조건을 고름


def clean_mail(mail):
    """이메일을 안 줬거나 모양이 이상하면 빈 값 (이메일이 없어도 가입은 됨)"""
    mail = str(mail or '').strip()
    try:
        validate_email(mail)
    except ValidationError:
        return ''
    return mail if len(mail) <= 254 else ''


@transaction.atomic
def find_or_join(key, uid, nick, mail=''):
    """이미 가입했으면 그 회원, 처음이면 새 회원. 이메일이 같아도 다른 회원과 합치지는 않음"""
    old = SocialAccount.objects.select_related('user').filter(provider=key, uid=uid).first()
    if old:
        if mail and not old.user.email:           # 이메일을 받기 전에 가입한 회원
            old.user.email = mail
            old.user.save(update_fields=['email'])
        return old.user, False
    # 같은 사람이면 늘 같은 아이디가 나옴 → 두 번 눌러도 회원이 두 명 생기지 않음
    user, new = User.objects.get_or_create(username=f'{key}_{hashlib.sha256(uid.encode()).hexdigest()[:24]}')
    if new:
        user.email = mail
        user.set_unusable_password()               # 비밀번호 없이 소셜로만 로그인
        user.save()
        Profile.objects.create(user=user, nickname=Profile.free_nick(nick))
    SocialAccount.objects.get_or_create(provider=key, uid=uid, defaults={'user': user})
    return user, new
