# menu5_community/admin.py : 관리자 페이지에서 글 · 모임 보기와 지우기
from django.contrib import admin
from .models import Comment, Meet, Post, RoomOut


@admin.register(Post)
class PostAdmin(admin.ModelAdmin):
    list_display = ('title', 'tag', 'sido', 'gu', 'dong', 'user', 'created_at')
    list_filter = ('tag', 'sido')
    search_fields = ('title', 'body')


@admin.register(Comment)
class CommentAdmin(admin.ModelAdmin):
    list_display = ('text', 'key', 'user', 'created_at')


@admin.register(Meet)
class MeetAdmin(admin.ModelAdmin):
    list_display = ('title', 'when', 'where', 'limit', 'gu', 'dong', 'user')


@admin.register(RoomOut)
class RoomOutAdmin(admin.ModelAdmin):
    list_display = ('kind', 'room', 'deposit', 'rent', 'day', 'gu', 'dong', 'user')
    list_filter = ('kind', 'room')
