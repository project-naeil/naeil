# =====================================================================
# compare/urls.py : ⚖️ 비교 주소
#   naeil/urls.py 에서  path('compare/', include('compare.urls'))  →  주소 앞에 /compare/
#   html 링크 :  {% url 'compare:gu' %}  →  /compare/gu/
#   JS 에서는 base.html 의 window.URLS 로 꺼내 씀 (예: URLS.dongView)
# =====================================================================
from django.urls import path
from . import views

app_name = 'compare'

urlpatterns = [
    # 메뉴에 있는 페이지
    path('listing/', views.listing, name='listing'),        # /compare/listing/      매물비교 (준비 중)
    path('gu/', views.gu, name='gu'),                       # /compare/gu/           구별비교  (?a=관악구&b=마포구)
    path('dong/', views.dong, name='dong'),                 # /compare/dong/         동별비교  (?a=관악구 신림동&b=마포구 서교동)
    # 메뉴에는 없고 링크로 들어오는 페이지 (탭은 home/context_processors.py 의 TAB_ALIAS 로 부모 메뉴에 불이 들어옴)
    path('dong/view/', views.dong_view, name='dong_view'),  # /compare/dong/view/    동네 성적표 (?gu=관악구&dong=신림동)
    path('gu/view/', views.gu_view, name='gu_view'),        # /compare/gu/view/      구 상세     (?name=마포구)
    path('theme/', views.theme, name='theme'),              # /compare/theme/        테마 전체 순위 (?t=safe)
]
