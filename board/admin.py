# =====================================================================
# board/admin.py : 관리자 페이지(/admin/)에서 공지 · FAQ · Q&A 관리
#   @admin.register(모델) 을 붙이면 관리자 페이지 왼쪽 메뉴에 나타남
# =====================================================================
from django.contrib import admin
from .models import Notice, Faq, Question


@admin.register(Notice)
class NoticeAdmin(admin.ModelAdmin):
    list_display = ['title', 'is_pinned', 'created_at']   # 목록에 보일 칸


@admin.register(Faq)
class FaqAdmin(admin.ModelAdmin):
    list_display = ['question', 'order']
    list_editable = ['order']          # 목록에서 바로 순서 숫자를 고칠 수 있음


@admin.register(Question)
class QuestionAdmin(admin.ModelAdmin):
    list_display = ['title', 'user', 'is_answered', 'created_at']
    # 회원이 쓴 내용은 관리자가 못 고치게 읽기 전용 → 관리자는 '답변' 칸만 입력
    readonly_fields = ['user', 'title', 'content', 'created_at']
