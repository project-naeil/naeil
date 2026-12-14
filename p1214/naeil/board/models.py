# =====================================================================
# board/models.py : 💬 소통창구 DB 테이블 (class 하나 = 테이블 하나)
# ---------------------------------------------------------------------
#   Notice    공지사항        (관리자가 /admin/ 에서 작성)
#   Faq       자주묻는질문     (관리자가 /admin/ 에서 작성)
#   Question  Q&A            (회원이 /board/qna/write/ 에서 작성 → 관리자가 /admin/ 에서 답변)
#  ★ 모델(필드)을 고치면 꼭 :  python manage.py makemigrations  →  python manage.py migrate
#  ★ 관리자 계정 만들기    :  python manage.py createsuperuser
# =====================================================================
from django.db import models
from django.conf import settings


class Notice(models.Model):
    """공지사항"""
    title = models.CharField('제목', max_length=200)                  # 짧은 글자 (최대 200자)
    content = models.TextField('내용')                                 # 긴 글
    is_pinned = models.BooleanField('상단 고정', default=False)         # 체크하면 목록 맨 위 + '공지' 표시
    created_at = models.DateTimeField('작성일', auto_now_add=True)      # 처음 저장할 때 시간 자동 입력

    class Meta:
        ordering = ['-is_pinned', '-created_at']   # 정렬 : 고정글 먼저, 그다음 최신순 (- 는 내림차순)
        verbose_name = verbose_name_plural = '공지사항'   # 관리자 페이지에 보이는 이름

    def __str__(self):          # 관리자 페이지 목록 등에 보이는 글자
        return self.title


class Faq(models.Model):
    """자주묻는질문"""
    question = models.CharField('질문', max_length=200)
    answer = models.TextField('답변')
    order = models.PositiveIntegerField('순서', default=0)   # 작은 숫자가 위로

    class Meta:
        ordering = ['order', 'id']
        verbose_name = verbose_name_plural = '자주묻는질문'

    def __str__(self):
        return self.question


class Question(models.Model):
    """Q&A : 회원이 쓴 문의 + 관리자 답변"""
    # ForeignKey : 다른 테이블(회원)과 연결. on_delete=CASCADE → 회원이 탈퇴하면 그 회원 글도 같이 삭제
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, verbose_name='작성자')
    title = models.CharField('제목', max_length=200)
    content = models.TextField('내용')
    answer = models.TextField('답변', blank=True)        # blank=True : 비어 있어도 됨 (답변 전)
    created_at = models.DateTimeField('작성일', auto_now_add=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = verbose_name_plural = 'Q&A'

    def __str__(self):
        return self.title

    @property
    def is_answered(self):
        """답변이 달렸으면 True  →  html 에서 {% if q.is_answered %} 로 사용"""
        return bool(self.answer)
