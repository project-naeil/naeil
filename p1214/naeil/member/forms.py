# =====================================================================
# member/forms.py : 입력값 검사
#   JoinForm     아이디로 회원가입 (아이디 · 닉네임 · 이메일 · 비밀번호 · 비밀번호 확인)
#   ProfileForm  내 조건 (숫자 범위 · 고를 수 있는 값인지 확인)
# =====================================================================
from django import forms
from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User
from .models import Profile, SocialAccount

PICKS = ('c', 'cost', 'safe', 'conv', 'well', 'pet')     # core.js 의 FEAT 와 같은 이름


def clean_nick(name, user=None):
    name = (name or '').strip()
    if not 1 <= len(name) <= 12:
        raise forms.ValidationError('닉네임은 12자까지 쓸 수 있어요')
    if Profile.objects.filter(nickname=name).exclude(user=user).exists():
        raise forms.ValidationError('이미 있는 닉네임이에요')
    return name


class JoinForm(UserCreationForm):
    nick = forms.CharField(max_length=12)
    email = forms.EmailField(max_length=254, error_messages={'required': '이메일을 적어 주세요', 'invalid': '이메일 주소를 다시 확인해 주세요'})
    error_messages = {'password_mismatch': '비밀번호 두 개가 서로 달라요'}

    def __init__(self, *a, mail='', **k):
        super().__init__(*a, **k)
        self.mail = mail                         # 인증이 끝난 이메일 (mail.py 의 okay)

    class Meta:
        model = User
        fields = ('username', 'email')

    def clean_username(self):
        name = super().clean_username()
        if (name or '').lower().startswith(tuple(f'{k}_' for k, _ in SocialAccount.SITE)):     # 소셜 회원의 아이디와 겹치지 않게 (social.py)
            raise forms.ValidationError('이 아이디는 쓸 수 없어요')
        return name

    def clean_email(self):
        mail = self.cleaned_data['email']
        if User.objects.filter(email__iexact=mail).exists():
            raise forms.ValidationError('이미 가입한 이메일이에요')
        if not self.mail or mail.lower() != self.mail:
            raise forms.ValidationError('이메일 인증을 먼저 해 주세요')
        return mail

    def clean_nick(self):
        return clean_nick(self.cleaned_data['nick'])


class ProfileForm(forms.ModelForm):
    class Meta:
        model = Profile
        fields = ['stage', 'who', 'place_name', 'place_lat', 'place_lng', 'max_min', 'days', 'deposit', 'rent', 'room', 'min_contract', 'late', 'pet', 'picks']

    @classmethod
    def from_js(cls, d, row):
        """화면에서 온 이름(prof) → 표의 열 이름"""
        d = d if isinstance(d, dict) else {}
        pt = d.get('pt') if isinstance(d.get('pt'), dict) else {}
        return cls({'stage': d.get('stage'), 'who': d.get('who'), 'place_name': pt.get('n', ''), 'place_lat': pt.get('lat'), 'place_lng': pt.get('lng'), 'max_min': d.get('maxT'), 'days': d.get('days'),
                    'deposit': d.get('dep'), 'rent': d.get('cap'), 'room': d.get('form'), 'min_contract': d.get('minC', 0), 'late': d.get('late'), 'pet': d.get('pet'), 'picks': d.get('picks') or []}, instance=row)

    def limit(self, k, lo, hi):
        v = self.cleaned_data.get(k)
        if v is None or not lo <= v <= hi:
            raise forms.ValidationError('값을 다시 확인해 주세요')
        return v

    def clean_max_min(self): return self.limit('max_min', 0, 180)     # 이동 시간 · 보증금 · 월세의 0 은 '상관없음'
    def clean_days(self): return self.limit('days', 0, 7)
    def clean_deposit(self): return self.limit('deposit', 0, 100000)
    def clean_rent(self): return self.limit('rent', 0, 1000)
    def clean_min_contract(self): return self.limit('min_contract', 0, 48)

    def clean_picks(self):
        v = self.cleaned_data.get('picks') or []
        if not isinstance(v, list) or len(v) > 7 or any(x not in PICKS for x in v):
            raise forms.ValidationError('더 중요한 것을 다시 골라 주세요')
        return v
