# =====================================================================
# guide/urls.py : 📘 자취 가이드 주소  (naeil/urls.py 에서 'guide/' 로 연결)
# =====================================================================
from django.urls import path
from . import views

app_name = 'guide'
urlpatterns = [
    path('checklist/', views.checklist, name='checklist'),  # /guide/checklist/  계약·입주 체크 (단계별 체크리스트)
    path('selfcheck/', views.selfcheck, name='selfcheck'),  # /guide/selfcheck/  전세 자가진단 (다른 곳 매물도 확인)
    path('damage/', views.damage, name='damage'),           # /guide/damage/     피해 대처 (단계별 안내)
    path('youth/', views.youth, name='youth'),              # /guide/youth/      [추가] 청년 지원
]
