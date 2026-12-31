# =====================================================================
# etc/urls.py : 📄 ETC 주소
#   html 링크 :  {% url 'etc:terms' %}  →  /etc/terms/
# =====================================================================
from django.urls import path
from . import views

app_name = 'etc'

urlpatterns = [
    path('terms/', views.terms, name='terms'),        # /etc/terms/     이용약관
    path('privacy/', views.privacy, name='privacy'),  # /etc/privacy/   개인정보처리방침
    path('data/', views.data, name='data'),           # /etc/data/      데이터출처
]
