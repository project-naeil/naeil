# member/admin.py : 관리자 페이지(/admin/)에서 회원이 저장한 이동 기준 보기
from django.contrib import admin
from .models import LifeProfile


@admin.register(LifeProfile)
class LifeProfileAdmin(admin.ModelAdmin):
    list_display = ('user', 'who', 'place_name', 'mode', 'budget', 'updated_at')
    list_filter = ('who', 'mode')
    search_fields = ('user__username', 'place_name')
