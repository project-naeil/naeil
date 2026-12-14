# =====================================================================
# recommend/urls.py : 🎯 추천 주소
#   html 링크 :  {% url 'recommend:match' %}  →  /recommend/match/
# =====================================================================
from django.urls import path
from . import views

app_name = 'recommend'

urlpatterns = [
    path('match/', views.match, name='match'),   # /recommend/match/   동네궁합테스트
]
