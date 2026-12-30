# menu1_listing/urls.py : 맞춤매물 주소 (앞에 /listing/ 이 붙음)
from django.urls import path
from . import views

app_name = 'listing'

urlpatterns = [
    path('', views.listing, name='list'),                                        # /listing/                       일반매물
    path('dong/<str:sido>/<str:gu>/<str:dong>/', views.dong, name='dong'),       # /listing/dong/서울/관악구/신림동/  동네 매물
    path('home/<str:home_id>/', views.home, name='home'),                        # /listing/home/번호/             매물 상세
    path('apply/', views.apply, name='apply'),                                   # /listing/apply/                 청약주택
    path('apply/<str:notice_id>/', views.apply_view, name='apply_view'),         # /listing/apply/공고번호/         공고 상세
]
