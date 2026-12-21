# =====================================================================
# home/urls.py : 메인 주소
#   naeil/urls.py 에서  path('', include('home.urls'))  →  주소 앞부분 없음
#   html 에서 메인으로 가는 링크 :  {% url 'home:index' %}  →  /
# =====================================================================
from django.urls import path
from . import views

app_name = 'home'   # {% url 'home:...' %} 의 'home' 부분

urlpatterns = [
    path('', views.index, name='index'),   # /   메인 화면
]
