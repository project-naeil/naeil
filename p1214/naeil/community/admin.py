# community/admin.py : 관리자 페이지(/admin/)에서 게시글 · 공구 · 소식 넣기
from django.contrib import admin
from .models import GroupBuy, News, Post


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ('title', 'category', 'sido', 'gu', 'dong', 'room', 'created_at')
    list_filter = ('category',)
    search_fields = ('title', 'dong')


@admin.register(GroupBuy)
class GroupBuyAdmin(admin.ModelAdmin):
    list_display = ('title', 'place', 'price', 'have', 'need', 'end_date')


@admin.register(News)
class NewsAdmin(admin.ModelAdmin):
    list_display = ('date', 'dong', 'title')
