# =====================================================================
# community/models.py : 💬 커뮤니티 DB 테이블  [추가 2026-12-24]
#   화면에 직접 적어 뒀던 예시 글 · 공구 · 소식을 지우고, 여기에 넣은 것만 보이게 함
#   넣는 곳 : 관리자 페이지 /admin/  (비어 있으면 화면에는 '아직 글이 없어요' 가 나옴)
#   ★ 모델을 고치면 꼭 :  python manage.py makemigrations  →  python manage.py migrate
# =====================================================================
from django.conf import settings
from django.db import models


class Post(models.Model):
    """게시글 : 동네 이야기 + 학교 · 회사 글 (room 을 적으면 그 방에 보임)"""
    CATS = [(c, c) for c in ('동네후기', '질문', '자취팁', '긴급')]
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, verbose_name='작성자')
    category = models.CharField('분류', max_length=10, choices=CATS, default='동네후기')
    sido = models.CharField('시도', max_length=10, blank=True, help_text='짧은 이름 (예 : 서울, 부산, 경기)')   # [추가] 전국이라 시도도 받음
    gu = models.CharField('시군구', max_length=20, blank=True)    # 예 : 관악구
    dong = models.CharField('동', max_length=20, blank=True)      # 예 : 신림동
    room = models.CharField('학교 · 회사 방', max_length=30, blank=True, help_text='학교 · 회사 글이면 naeil.js 의 PLACES 번호 (예 : gangnam, snu). 동네 이야기면 비워 두기')
    title = models.CharField('제목', max_length=200)
    content = models.TextField('내용', blank=True)
    keywords = models.CharField('키워드', max_length=100, blank=True, help_text='쉼표로 나눠 적기 (예 : 밤길,원룸)')
    created_at = models.DateTimeField('작성일', auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = verbose_name_plural = '게시글'

    def __str__(self):
        return self.title


class GroupBuy(models.Model):
    """자취생 공구"""
    title = models.CharField('제목', max_length=100)
    place = models.CharField('나누는 곳', max_length=100)
    price = models.PositiveIntegerField('1인 가격 (원)')
    need = models.PositiveSmallIntegerField('모집 인원')
    have = models.PositiveSmallIntegerField('지금 인원', default=0)
    end_date = models.DateField('마감일')

    class Meta:
        ordering = ['end_date']
        verbose_name = verbose_name_plural = '자취생 공구'

    def __str__(self):
        return self.title


class News(models.Model):
    """우리동네 소식"""
    dong = models.CharField('동네', max_length=30)
    title = models.CharField('소식', max_length=200)
    date = models.DateField('날짜')

    class Meta:
        ordering = ['-date', '-id']
        verbose_name = verbose_name_plural = '우리동네 소식'

    def __str__(self):
        return self.title
