# =====================================================================
# menu5_community/models.py : 커뮤니티 DB 테이블
#   Post 글 · Comment 답글 · Vote 도움돼요 · Meet 모임 · RoomOut 집 내놔요 · Join 참여 · Stamp 가게 도장
#   화면에 보이는 예시 글 · 모임 · 가게는 static/menu5_community/story.js 에 있고 번호가 s1 · m1 · b1 · p1 처럼 생김
#   DB 에 저장된 것은 번호 앞에 글자를 붙임 : 글 p-12, 모임 v-3, 집 o-5  → 답글 · 도움돼요 · 참여의 key 로 씀
# =====================================================================
from django.conf import settings
from django.db import models
from django.utils import timezone

USER = settings.AUTH_USER_MODEL


class Town(models.Model):
    """동네 칸이 있는 표가 같이 쓰는 열"""
    sido = models.CharField('시도', max_length=10)
    gu = models.CharField('시군구', max_length=30)
    dong = models.CharField('행정동', max_length=30)
    user = models.ForeignKey(USER, on_delete=models.CASCADE, verbose_name='쓴 사람')
    created_at = models.DateTimeField('올린 날', auto_now_add=True)

    class Meta:
        abstract = True
        ordering = ['-id']

    @property
    def writer(self):
        return self.user.profile.nickname if hasattr(self.user, 'profile') else self.user.username


class Post(Town):
    TAG = [(t, t) for t in ('동네후기', '질문', '자취팁', '긴급')]
    tag = models.CharField('종류', max_length=10, choices=TAG)
    title = models.CharField('제목', max_length=60)
    body = models.TextField('내용', max_length=1000)

    class Meta(Town.Meta):
        verbose_name = verbose_name_plural = '글'

    def __str__(self):
        return self.title

    def as_js(self):
        return {'id': f'p-{self.pk}', 'g': self.tag, 'w': self.writer, 't': self.title, 'b': self.body, 'at': timezone.localtime(self.created_at).date().isoformat()}


class Comment(models.Model):
    key = models.CharField('글 번호', max_length=20, db_index=True)
    user = models.ForeignKey(USER, on_delete=models.CASCADE, verbose_name='쓴 사람')
    text = models.CharField('답글', max_length=200)
    created_at = models.DateTimeField('쓴 날', auto_now_add=True)

    class Meta:
        ordering = ['id']
        verbose_name = verbose_name_plural = '답글'

    def __str__(self):
        return self.text


class Meet(Town):
    title = models.CharField('무엇을', max_length=30)
    when = models.CharField('언제', max_length=20)
    where = models.CharField('어디에서', max_length=20)
    limit = models.PositiveSmallIntegerField('몇 명까지')

    class Meta(Town.Meta):
        verbose_name = verbose_name_plural = '모임'

    def __str__(self):
        return self.title

    def as_js(self):
        return {'id': f'v-{self.pk}', 't': self.title, 'd': self.when, 'p': self.where, 'n': 0, 'm': self.limit, 'w': self.writer}


class RoomOut(Town):
    KIND = [('out', '나가요'), ('in', '들어가요')]
    kind = models.CharField('구분', max_length=3, choices=KIND)
    room = models.CharField('집 형태', max_length=10)
    deposit = models.PositiveIntegerField('보증금 (만원)')
    rent = models.PositiveIntegerField('월세 (만원)')
    day = models.DateField('나가는 날 · 들어갈 날')
    months = models.PositiveSmallIntegerField('남은 · 살 개월')
    why = models.CharField('이유', max_length=20)

    class Meta(Town.Meta):
        verbose_name = verbose_name_plural = '집 내놔요'

    def __str__(self):
        return f'{self.get_kind_display()} {self.room} {self.deposit}/{self.rent}'

    def as_js(self):
        return {'id': f'o-{self.pk}', 'k': self.kind, 'f': self.room, 'dep': self.deposit, 'rent': self.rent, 'dt': self.day.isoformat(), 'mo': self.months, 'y': self.why, 'w': self.writer}


class Mark(models.Model):
    """누르면 켜지고 다시 누르면 꺼지는 것"""
    user = models.ForeignKey(USER, on_delete=models.CASCADE, verbose_name='회원')
    key = models.CharField('번호', max_length=20, db_index=True)

    class Meta:
        abstract = True

    def __str__(self):
        return f'{self.user} · {self.key}'


class Vote(Mark):
    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'key'], name='vote_once')]
        verbose_name = verbose_name_plural = '도움돼요'


class Join(Mark):
    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'key'], name='join_once')]
        verbose_name = verbose_name_plural = '참여'


class Stamp(models.Model):
    user = models.ForeignKey(USER, on_delete=models.CASCADE, verbose_name='회원')
    shop = models.CharField('가게 번호', max_length=20)
    count = models.PositiveSmallIntegerField('도장', default=0)

    class Meta:
        constraints = [models.UniqueConstraint(fields=['user', 'shop'], name='stamp_once')]
        verbose_name = verbose_name_plural = '가게 도장'
