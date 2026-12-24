# =====================================================================
# member/models.py : 👤 회원 DB 테이블
#   LifeProfile  나의 이동 기준 (생활맞춤에서 '마이페이지에 저장' 을 누르면 저장 · 회원 1명당 1개)
#   회원 자체는 Django 기본 User 테이블(auth_user)을 씀
#   ★ 모델을 고치면 꼭 :  python manage.py makemigrations  →  python manage.py migrate
# =====================================================================
from django.conf import settings
from django.db import models


class LifeProfile(models.Model):
    """나의 이동 기준 : 어디로 · 어떻게 다니는지 + 이동수단별 하루 비용"""
    WHO = [('worker', '직장인'), ('student', '대학생'), ('etc', '그 외')]
    MODE = [('pt', '대중교통'), ('car', '자차'), ('walk', '자전거 · 도보')]

    # OneToOneField : 회원 한 명에 한 줄만 (다시 저장하면 덮어씀)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='life', verbose_name='회원')
    who = models.CharField('구분', max_length=10, choices=WHO)
    place = models.CharField('기준점 번호', max_length=80)                    # static/js/naeil.js · places.js 의 id ('custom' = 주소로 고른 곳)
    place_name = models.CharField('기준점 이름', max_length=100)
    place_info = models.JSONField('주소로 고른 곳 정보', null=True, blank=True)   # { sido, addr, lat, lng }  목록에서 골랐으면 비어 있음
    time = models.CharField('도착 시각', max_length=5)                        # '09:00'
    mode = models.CharField('이동수단', max_length=5, choices=MODE)
    late = models.CharField('늦은 귀가', max_length=1, default='0')            # 0 거의 없음 / 1 주 1~2회 / 3 주 3회 이상
    remote = models.PositiveSmallIntegerField('재택 · 온라인 (주 일수)', default=0)
    max_t = models.PositiveSmallIntegerField('편도 최대 (분)', default=45)
    budget = models.PositiveSmallIntegerField('월 주거 · 교통 예산 (만원)', default=80)
    # 이동수단별 하루 이동비 (원) : 비어 있으면(null) 화면에서 거리로 추정
    cost_pt = models.PositiveIntegerField('하루 이동비 · 대중교통 (원)', null=True, blank=True)
    cost_car = models.PositiveIntegerField('하루 이동비 · 자차 (원)', null=True, blank=True)
    cost_walk = models.PositiveIntegerField('하루 이동비 · 자전거 · 도보 (원)', null=True, blank=True)
    updated_at = models.DateTimeField('저장한 때', auto_now=True)

    class Meta:
        verbose_name = verbose_name_plural = '나의 이동 기준'

    def __str__(self):
        return f'{self.user} · {self.place_name}'

    @property
    def daily_text(self):
        """입력한 하루 이동비만 글자로  예) ['대중교통 5,000원', '자차 12,000원']  (하나도 없으면 빈 목록)"""
        rows = zip(('대중교통', '자차', '자전거 · 도보'), (self.cost_pt, self.cost_car, self.cost_walk))
        return [f'{name} {won:,}원' for name, won in rows if won is not None]

    def as_js(self):
        """화면(JS)에서 쓰는 모양으로 바꾸기 : Store 의 prof 와 같은 이름"""
        daily = {k: v for k, v in (('pt', self.cost_pt), ('car', self.cost_car), ('walk', self.cost_walk)) if v is not None}
        prof = {'who': self.who, 'place': self.place, 'time': self.time, 'mode': self.mode, 'late': self.late, 'remote': self.remote,
                'maxT': self.max_t, 'budget': self.budget, 'daily': daily}
        if self.place == 'custom':
            prof['custom'] = {'id': 'custom', 'type': '', 'n': self.place_name, **(self.place_info or {})}
        return prof
