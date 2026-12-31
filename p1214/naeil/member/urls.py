# member/urls.py : 회원 주소 (앞에 /member/ 가 붙음)
from django.contrib.auth import views as auth_views
from django.urls import path
from . import mail, social, views

app_name = 'member'

urlpatterns = [
    path('join/', views.join, name='join'),                       # /member/join/          회원가입
    path('mail/send/', mail.send, name='mail_send'),              # 가입 이메일로 인증번호 보내기
    path('mail/check/', mail.check, name='mail_check'),           # 인증번호 확인
    path('login/', auth_views.LoginView.as_view(template_name='login.html', redirect_authenticated_user=True), name='login'),   # /member/login/
    path('social/<str:key>/', social.start, name='social'),                          # /member/social/kakao/   (naver · google 도 같음)
    path('social/<str:key>/callback/', social.callback, name='social_callback'),   # 로그인하고 돌아오는 주소
    path('logout/', auth_views.LogoutView.as_view(), name='logout'),   # /member/logout/
    path('mypage/', views.mypage, name='mypage'),                 # /member/mypage/        찜한 집
    path('mypage/info/', views.mypage, name='info'),              # /member/mypage/info/   내 조건
    path('mypage/cost/', views.mypage, name='cost'),              # /member/mypage/cost/   한 달 비용 기준
    # 저장 (화면의 자바스크립트가 부름)
    path('api/save/', views.api_save, name='api_save'),
    path('api/consult/', views.api_consult, name='api_consult'),
]
