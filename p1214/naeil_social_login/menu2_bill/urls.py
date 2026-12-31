# menu2_bill/urls.py : 한 달 영수증 주소 (앞에 /bill/ 이 붙음)
from django.urls import path
from . import views

app_name = 'bill'

urlpatterns = [
    path('', views.bill, name='bill'),                                     # /bill/                   전국
    path('home/<str:home_id>/', views.home, name='home'),                  # /bill/home/번호/          집 하나의 영수증
    path('<str:sido>/', views.bill, name='sido'),                          # /bill/서울/
    path('<str:sido>/<str:gu>/', views.bill, name='gu'),                   # /bill/서울/관악구/
    path('<str:sido>/<str:gu>/<str:dong>/', views.bill, name='dong'),      # /bill/서울/관악구/신림동/
]
