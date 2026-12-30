# home/urls.py : 첫 화면 주소
from django.urls import path
from . import views

app_name = 'home'

urlpatterns = [
    path('', views.index, name='index'),   # /
]
