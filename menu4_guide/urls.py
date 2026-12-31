# menu4_guide/urls.py : 자취 가이드 주소 (앞에 /guide/ 가 붙음)
from django.urls import path
from . import views

app_name = 'guide'

urlpatterns = [
    path('steps/', views.steps, name='steps'),         # /guide/steps/     집 구하는 순서
    path('danger/', views.danger, name='danger'),      # /guide/danger/    전세 위험 신호
    path('support/', views.support, name='support'),   # /guide/support/   청년 지원
    path('damage/', views.damage, name='damage'),      # /guide/damage/    피해 대처
]
