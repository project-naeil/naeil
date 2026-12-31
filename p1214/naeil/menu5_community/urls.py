# menu5_community/urls.py : 커뮤니티 주소 (앞에 /community/ 가 붙음)
from django.urls import path
from . import views

app_name = 'community'

# 이야기 · 집 내놔요 · 모임 · 동네가게 · 같이 사기.  뒤에 동네를 붙이면 그 동네   예) /community/story/서울/관악구/신림동/
urlpatterns = [
    path('post/<str:key>/', views.page, name='post'),          # /community/post/p-3/    글 보기
    path('write/', views.page, name='write'),                  # /community/write/       글쓰기
    path('edit/<str:key>/', views.page, name='edit'),          # /community/edit/p-3/    글 고치기
    # 저장 · 읽기 (화면의 자바스크립트가 부름)
    path('api/list/', views.api_list, name='api_list'),
    path('api/post/<str:key>/', views.api_post, name='api_post'),
    path('api/add/', views.api_add, name='api_add'),
    path('api/edit/', views.api_edit, name='api_edit'),
    path('api/delete/', views.api_delete, name='api_delete'),
    path('api/mark/', views.api_mark, name='api_mark'),
]
for tab in ('story', 'room', 'meet', 'shop', 'buy'):
    urlpatterns += [
        path(f'{tab}/', views.page, name=tab),
        path(f'{tab}/<str:sido>/<str:gu>/<str:dong>/', views.page, name=f'{tab}_dong'),
    ]
