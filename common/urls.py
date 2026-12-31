# common/urls.py : 화면이 읽는 데이터 주소
from django.urls import path
from . import views

app_name = 'common'

urlpatterns = [
    path('data/', views.data, name='data'),   # /common/data/   data 폴더의 파일을 하나로 묶어서 보내 줌
]
