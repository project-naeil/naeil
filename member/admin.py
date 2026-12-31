# member/admin.py : 관리자 페이지(/admin/)에서 회원 정보 보기
from django.contrib import admin
from .models import BudgetPlan, Consult, Like, Profile, SocialAccount


@admin.register(Profile)
class ProfileAdmin(admin.ModelAdmin):
    list_display = ('nickname', 'user', 'who', 'place_name', 'deposit', 'rent', 'room', 'min_contract', 'updated_at')
    list_filter = ('stage', 'who', 'room')
    search_fields = ('nickname', 'user__username', 'place_name')


@admin.register(SocialAccount)
class SocialAccountAdmin(admin.ModelAdmin):
    list_display = ('user', 'provider', 'created_at')
    list_filter = ('provider',)


@admin.register(Like)
class LikeAdmin(admin.ModelAdmin):
    list_display = ('user', 'title', 'created_at')


@admin.register(BudgetPlan)
class BudgetPlanAdmin(admin.ModelAdmin):
    list_display = ('user', 'room', 'deposit', 'monthly', 'sido', 'gu')


@admin.register(Consult)
class ConsultAdmin(admin.ModelAdmin):
    list_display = ('created_at', 'user', 'broker', 'home', 'want', 'day')
    list_filter = ('want',)
