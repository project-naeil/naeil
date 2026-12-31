# =====================================================================
# naeil/urls.py : 전체 주소의 시작점 (폴더 이름 = 메뉴 이름)
#   html 에서는  {% url '이름:주소이름' %}  으로 씀   예) {% url 'listing:list' %} → /listing/
# =====================================================================
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path('admin/', admin.site.urls),                       # 관리자 페이지
    path('', include('home.urls')),                        # 홈              /
    path('listing/', include('menu1_listing.urls')),       # 1 맞춤매물       /listing/
    path('bill/', include('menu2_bill.urls')),             # 2 한 달 영수증   /bill/
    path('town/', include('menu3_town.urls')),             # 3 동네궁합       /town/
    path('guide/', include('menu4_guide.urls')),           # 4 자취 가이드    /guide/steps/
    path('community/', include('menu5_community.urls')),   # 5 커뮤니티       /community/story/
    path('event/', include('event_test.urls')),            # 이벤트 테스트    /event/test/
    path('member/', include('member.urls')),               # 회원 · 마이페이지 /member/mypage/
    path('board/', include('board.urls')),                 # 고객센터         /board/notice/
    path('etc/', include('etc.urls')),                     # 약관 · 출처      /etc/data/
    path('common/', include('common.urls')),               # 화면이 읽는 데이터 /common/data/
]
