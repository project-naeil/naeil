# =====================================================================
# member/urls.py : 👤 회원 주소
#   naeil/urls.py 에서  path('member/', include('member.urls'))  →  주소 앞에 /member/
#   html 링크 :  {% url 'member:login' %}  →  /member/login/
# =====================================================================
from django.urls import path
from django.contrib.auth import views as auth_views   # Django 기본 로그인 · 로그아웃 기능
from . import views

app_name = 'member'

urlpatterns = [
    # 로그인 : 화면만 우리 html(login.html)로 바꿔서 씀. 아이디 · 비밀번호 확인은 Django 가 해 줌
    path('login/', auth_views.LoginView.as_view(template_name='login.html'), name='login'),   # /member/login/
    # 로그아웃 : 보안 때문에 <form method="post"> 로만 동작 (base.html 의 로그아웃 버튼 참고)
    path('logout/', auth_views.LogoutView.as_view(), name='logout'),   # /member/logout/
    path('join/', views.join, name='join'),                            # /member/join/     회원가입
    path('mypage/', views.mypage, name='mypage'),                      # /member/mypage/   마이페이지
    path('likes/', views.likes, name='likes'),                         # /member/likes/    좋아요
]
