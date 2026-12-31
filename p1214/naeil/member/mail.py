# =====================================================================
# member/mail.py : 아이디로 가입할 때 이메일 인증
#   send()   인증번호 6자리를 메일로 보냄        POST /member/mail/send/    {"email": "..."}
#   check()  받은 번호가 맞는지 확인              POST /member/mail/check/   {"code": "123456"}
#   okay()   지금 인증이 끝난 이메일 (forms.py 의 JoinForm 이 가입할 때 한 번 더 확인)
#   보내는 메일 계정은 .env 의 MAIL_ID · MAIL_PASSWORD. 비워 두면 서버 창(터미널)에 인증번호가 나옴 (개발할 때만)
#   번호는 그대로 저장하지 않고 암호로 바꿔서 세션에 둠
# =====================================================================
import json
import logging
import secrets
import time
from functools import wraps
from smtplib import SMTPException
from django.conf import settings
from django.contrib.auth.models import User
from django.core.cache import cache
from django.core.exceptions import ValidationError
from django.core.mail import send_mail
from django.core.validators import validate_email
from django.http import JsonResponse
from django.utils.crypto import constant_time_compare, salted_hmac
from django.views.decorators.http import require_POST

log = logging.getLogger(__name__)
LIVE = 5 * 60           # 인증번호를 쓸 수 있는 시간 (초)
DONE = 30 * 60          # 인증한 뒤 가입을 마칠 때까지 (초)
WAIT = 60               # 다시 보내기까지 기다리는 시간 (초)
TRY = 5                 # 번호 하나를 틀릴 수 있는 횟수
HOUR = {'mail': 5, 'ip': 20}      # 한 시간에 보낼 수 있는 메일 수 : 같은 이메일 · 같은 컴퓨터


def body(fn):
    """JSON 을 읽어서 넘기고, ValidationError 는 안내 글로 돌려줌"""
    @require_POST
    @wraps(fn)
    def run(request):
        try:
            d = json.loads(request.body)
            return JsonResponse(fn(request, d if isinstance(d, dict) else {}))
        except ValidationError as e:
            return JsonResponse({'error': e.messages[0]}, status=400)
        except ValueError:
            return JsonResponse({'error': '값을 다시 확인해 주세요'}, status=400)
    return run


def lock(mail, code):
    return salted_hmac('member.mail', f'{mail}:{code}', algorithm='sha256').hexdigest()


def many(kind, who):
    """한 시간 동안 보낸 수를 하나 늘리고, 너무 많으면 막음"""
    key = f'mail-{kind}-{salted_hmac("member.mail", who).hexdigest()}'
    cache.add(key, 0, 3600)
    if cache.incr(key) > HOUR[kind]:
        raise ValidationError('인증번호를 너무 많이 보냈어요. 한 시간 뒤에 다시 해 주세요')


@body
def send(request, d):
    mail = str(d.get('email') or '').strip().lower()
    try:
        validate_email(mail)
    except ValidationError:
        raise ValidationError('이메일 주소를 다시 확인해 주세요')
    if len(mail) > 254:
        raise ValidationError('이메일 주소를 다시 확인해 주세요')
    if User.objects.filter(email__iexact=mail).exists():
        raise ValidationError('이미 가입한 이메일이에요')
    if not settings.MAIL_READY and not settings.DEBUG:
        raise ValidationError('지금은 인증 메일을 보낼 수 없어요. 고객센터에 문의해 주세요')
    wait = f'mail-wait-{salted_hmac("member.mail", mail).hexdigest()}'
    if not cache.add(wait, 1, WAIT):
        raise ValidationError('방금 보냈어요. 1분 뒤에 다시 보낼 수 있어요')
    many('ip', request.META.get('REMOTE_ADDR', ''))
    many('mail', mail)
    code = f'{secrets.randbelow(10**6):06d}'
    try:
        send_mail('[내일의 집] 이메일 인증번호', f'내일의 집 회원가입 인증번호는 {code} 입니다.\n\n{LIVE // 60}분 안에 가입 화면에 적어 주세요.\n직접 요청하지 않았다면 이 메일은 무시해도 됩니다.\n', None, [mail])
    except (SMTPException, OSError) as e:
        cache.delete(wait)
        log.error('인증 메일 보내기 실패 : %s', type(e).__name__)      # 메일 계정 · 앱 비밀번호가 틀리면 여기로 옴
        raise ValidationError('메일을 보내지 못했어요. 잠시 뒤 다시 해 주세요')
    request.session['mail'] = {'to': mail, 'code': lock(mail, code), 'end': time.time() + LIVE, 'left': TRY}
    return {'live': LIVE, 'wait': WAIT, 'test': not settings.MAIL_READY}


@body
def check(request, d):
    memo = request.session.get('mail') or {}
    if not memo.get('code') or time.time() > memo['end']:
        raise ValidationError('인증번호 시간이 지났어요. 다시 받아 주세요')
    if memo['left'] < 1:
        raise ValidationError('여러 번 틀렸어요. 인증번호를 다시 받아 주세요')
    if not constant_time_compare(lock(memo['to'], str(d.get('code') or '').strip()), memo['code']):
        memo['left'] -= 1
        request.session['mail'] = memo
        raise ValidationError(f"인증번호가 달라요. {memo['left']}번 더 적을 수 있어요" if memo['left'] else '여러 번 틀렸어요. 인증번호를 다시 받아 주세요')
    request.session['mail'] = {'to': memo['to'], 'ok': True, 'end': time.time() + DONE}
    return {'ok': True}


def okay(request):
    """인증이 끝난 이메일. 없거나 시간이 지났으면 빈 값"""
    memo = request.session.get('mail') or {}
    return memo['to'] if memo.get('ok') and time.time() <= memo['end'] else ''
