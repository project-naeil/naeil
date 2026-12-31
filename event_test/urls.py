# event_test/urls.py : 이벤트 주소
from django.urls import path
from . import views

app_name = 'event'

urlpatterns = [
    path('test/', views.test, name='test'),               # /event/test/          질문
    path('test/result/', views.result, name='result'),    # /event/test/result/   결과
]
