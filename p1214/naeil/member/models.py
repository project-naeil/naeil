# =====================================================================
# member/models.py : 회원 DB 테이블 (아이디 · 비밀번호는 Django 기본 auth_user)
#   Profile    회원 조건 (다니는 곳 · 예산 · 집 형태 · 최소 계약 기간 ...) + 한 달 비용 기준. 회원 한 명에 한 줄
#   SocialAccount 카카오 · 네이버 · 구글 중 무엇으로 가입했는지
#   Like       찜한 집
#   BudgetPlan 저장한 예산안 (한 달 영수증)
#   Consult    중개사 상담 신청
#  화면의 자바스크립트와 주고받는 이름은 as_js() / save_part() 에서 맞춤
# =====================================================================
from django.conf import settings
from django.db import models

USER = settings.AUTH_USER_MODEL


class Profile(models.Model):
    STAGE = [('find', '집 구하는 중'), ('move', '이사 앞둠'), ('live', '살고 있어요')]
    WHO = [('worker', '직장인'), ('student', '대학생'), ('etc', '취업 준비 중, 그 외')]
    LATE = [('0', '거의 없음'), ('1', '주 1~2번'), ('3', '주 3번 이상')]
    FORM = [(f, f) for f in ('원룸', '투룸', '쓰리룸 이상', '오피스텔', '아파트')]

    user = models.OneToOneField(USER, on_delete=models.CASCADE, verbose_name='회원')
    nickname = models.CharField('닉네임', max_length=12, unique=True)
    # ---- 내 조건 (숫자는 0 부터 시작. 이동 시간 · 보증금 · 월세의 0 은 '상관없음' → core.js 의 inT · inDep · inCap)
    stage = models.CharField('지금 나는', max_length=5, choices=STAGE, default='find')
    who = models.CharField('하는 일', max_length=10, choices=WHO, default='worker')
    place_name = models.CharField('다니는 곳', max_length=100, blank=True)
    place_lat = models.FloatField('다니는 곳 위도', null=True, blank=True)
    place_lng = models.FloatField('다니는 곳 경도', null=True, blank=True)
    max_min = models.PositiveSmallIntegerField('편도 이동 시간 (분)', default=0)
    days = models.PositiveSmallIntegerField('일주일에 나가는 날', default=0)
    deposit = models.PositiveIntegerField('보증금 (만원)', default=0)
    rent = models.PositiveIntegerField('월세 (만원)', default=0)
    room = models.CharField('집 형태', max_length=10, choices=FORM, blank=True, default='원룸')
    min_contract = models.PositiveSmallIntegerField('최소 계약 기간 (개월)', default=0)
    late = models.CharField('밤 10시 넘어 들어오는 날', max_length=1, choices=LATE, default='0')
    pet = models.BooleanField('반려동물', default=False)
    picks = models.JSONField('더 중요한 것', default=list, blank=True)
    # ---- 한 달 비용 기준
    fee = models.PositiveSmallIntegerField('관리비 (만원)', default=0)
    utility = models.PositiveSmallIntegerField('공과금 (만원)', default=0)
    loan = models.PositiveIntegerField('보증금 대출 (만원)', default=0)
    loan_rate = models.FloatField('대출 이자 (연 %)', default=0)
    option_rule = models.JSONField('필요한 옵션과 가격', default=dict, blank=True)
    updated_at = models.DateTimeField('마지막 저장', auto_now=True)

    class Meta:
        verbose_name = verbose_name_plural = '회원 조건'

    def __str__(self):
        return self.nickname

    @classmethod
    def of(cls, user):
        """회원의 조건 한 줄. 없으면(예전 회원 · 관리자) 아이디로 닉네임을 만들어서 새로 만듦"""
        row = cls.objects.filter(user=user).first()
        if row:
            return row
        return cls.objects.create(user=user, nickname=cls.free_nick(user.username))

    @classmethod
    def free_nick(cls, want):
        """아직 아무도 안 쓰는 닉네임. 겹치면 뒤에 숫자를 붙임"""
        base, n = (want or '').strip()[:12].strip() or '새이웃', 1
        name = base
        while cls.objects.filter(nickname=name).exists():
            n += 1
            name = f'{base[:12 - len(str(n))]}{n}'
        return name

    def as_js(self):
        """화면(common/static/common/js/core.js 의 U())이 쓰는 모양"""
        from menu5_community.models import Join, Stamp, Vote
        u = self.user
        out = {
            'nick': self.nickname,
            'prof': {'stage': self.stage, 'who': self.who, 'pt': {'n': self.place_name, 'lat': self.place_lat, 'lng': self.place_lng} if self.place_lat is not None and self.place_lng is not None else None,
                     'maxT': self.max_min, 'days': self.days, 'dep': self.deposit, 'cap': self.rent, 'form': self.room, 'minC': self.min_contract, 'late': self.late, 'pet': self.pet, 'picks': self.picks},
            'fee': self.fee, 'util': self.utility, 'loan': self.loan, 'rate': self.loan_rate,
            'likes': list(Like.objects.filter(user=u).values_list('home_id', flat=True)),
            'plans': [p.as_js() for p in BudgetPlan.objects.filter(user=u)],
            'ct': [c.as_js() for c in Consult.objects.filter(user=u)],
            'up': list(Vote.objects.filter(user=u).values_list('key', flat=True)),
            'join': list(Join.objects.filter(user=u).values_list('key', flat=True)),
            'stamp': dict(Stamp.objects.filter(user=u).values_list('shop', 'count')),
        }
        if self.option_rule:
            out['std'] = self.option_rule
        return out


class SocialAccount(models.Model):
    SITE = [('kakao', '카카오'), ('naver', '네이버'), ('google', '구글')]
    user = models.ForeignKey(USER, on_delete=models.CASCADE, verbose_name='회원')
    provider = models.CharField('가입한 곳', max_length=10, choices=SITE)
    uid = models.CharField('그곳의 회원 번호', max_length=255)
    created_at = models.DateTimeField('가입한 날', auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['provider', 'uid'], name='social_once')]
        verbose_name = verbose_name_plural = '소셜 로그인'

    def __str__(self):
        return f'{self.get_provider_display()} · {self.user}'


class Like(models.Model):
    user = models.ForeignKey(USER, on_delete=models.CASCADE, verbose_name='회원')
    home_id = models.CharField('집 번호', max_length=20)            # /listing/home/번호/ 와 같은 값
    title = models.CharField('집', max_length=120, blank=True)       # 관리자 페이지에서 알아보기 위한 이름
    created_at = models.DateTimeField('찜한 날', auto_now_add=True)

    class Meta:
        ordering = ['id']
        constraints = [models.UniqueConstraint(fields=['user', 'home_id'], name='like_once')]
        verbose_name = verbose_name_plural = '찜한 집'

    def __str__(self):
        return self.title or self.home_id


class BudgetPlan(models.Model):
    user = models.ForeignKey(USER, on_delete=models.CASCADE, verbose_name='회원')
    room = models.CharField('집 형태', max_length=10)
    deposit = models.PositiveIntegerField('보증금 (만원)')
    monthly = models.PositiveIntegerField('한 달 주거비 (만원)')
    sido = models.CharField('시도', max_length=10, blank=True)
    gu = models.CharField('시군구', max_length=30, blank=True)
    loan = models.PositiveIntegerField('대출 (만원)', default=0)
    loan_rate = models.FloatField('이자 (연 %)', default=0)

    class Meta:
        ordering = ['id']
        verbose_name = verbose_name_plural = '저장한 예산안'

    def __str__(self):
        return f'{self.gu or self.sido or "전국"} {self.room} {self.deposit}/{self.monthly}'

    def as_js(self):
        return {'form': self.room, 'dep': self.deposit, 'cap': self.monthly, 's': self.sido, 'g': self.gu, 'loan': self.loan, 'rate': self.loan_rate}


class Consult(models.Model):
    user = models.ForeignKey(USER, on_delete=models.CASCADE, verbose_name='회원')
    broker = models.CharField('중개사무소', max_length=100)
    home = models.CharField('집', max_length=120)
    want = models.CharField('필요한 것', max_length=30)
    day = models.CharField('원하는 날', max_length=20, blank=True)
    memo = models.CharField('남길 말', max_length=200, blank=True)
    created_at = models.DateTimeField('신청한 날', auto_now_add=True)

    class Meta:
        ordering = ['-id']
        verbose_name = verbose_name_plural = '상담 신청'

    def __str__(self):
        return f'{self.broker} · {self.home}'

    def as_js(self):
        return {'id': self.pk, 'b': self.broker, 't': self.home, 'w': self.want, 'd': self.day}
