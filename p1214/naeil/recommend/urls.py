# =====================================================================
# recommend/urls.py : 🎯 추천 주소
#   html 링크 :  {% url 'recommend:match' %}  →  /recommend/match/
# =====================================================================
from django.urls import path
from . import views

app_name = 'recommend'

urlpatterns = [
    path('match/', views.match, name='match'),     # /recommend/match/    동네궁합테스트 (?start=filter · ?step=filter)
    path('result/', views.result, name='result'),  # [추가] /recommend/result/   결과 · 자취생활 미리보기 (?dong=관악구 신림동)
]
