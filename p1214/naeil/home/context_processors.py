# =====================================================================
# home/context_processors.py : 모든 html 에 자동으로 넘겨주는 값
# ---------------------------------------------------------------------
#  settings.py 의 TEMPLATES → context_processors 에 'home.context_processors.site' 로 등록돼 있어서
#  어떤 페이지를 열든 아래 site() 함수가 먼저 실행되고, return 한 값을 html 에서 바로 쓸 수 있음
#    {{ MENU }}           전체 메뉴     → base.html 의 오른쪽 햄버거 메뉴
#    {{ MAIN_MENU }}      메인 메뉴 3개 → base.html 의 헤더 가운데
#    {{ CUR_CAT }}        지금 페이지가 속한 카테고리 → sub_base.html 의 위쪽 제목 · 탭
#    {{ KAKAO_MAP_KEY }}  카카오맵 키 (settings.py → .env)
#
#  ★ 메뉴 추가 · 이름 변경은 아래 MENU 만 고치면 헤더 / 햄버거 메뉴 / 서브탭에 한 번에 반영됨
#     ('앱이름:url이름', '화면에 보일 이름', 메인메뉴여부)
#     url이름 은 각 앱 urls.py 의 name='...' 과 같아야 함
# =====================================================================
from django.conf import settings
from django.urls import reverse

MENU = [
    {'key': 'find', 'en': 'FIND', 'name': '동네찾기', 'items': [
        ('find:listing', '맞춤매물', True),
        ('find:community', '동네커뮤니티', False),
    ]},
    {'key': 'compare', 'en': 'COMPARE', 'name': '비교', 'items': [
        ('compare:listing', '매물비교', False),
        ('compare:gu', '구별비교', True),
        ('compare:dong', '동별비교', False),
    ]},
    {'key': 'recommend', 'en': 'RECOMMEND', 'name': '추천', 'items': [
        ('recommend:match', '동네궁합테스트', True),
    ]},
    {'key': 'board', 'en': 'CONTACT', 'name': '소통창구', 'items': [
        ('board:qna', 'Q&A', False),
        ('board:notice', '공지사항', False),
        ('board:faq', '자주묻는질문', False),
        ('board:support', '고객센터', False),
    ]},
    {'key': 'etc', 'en': 'ETC', 'name': 'ETC', 'items': [
        ('etc:terms', '이용약관', False),
        ('etc:privacy', '개인정보처리방침', False),
        ('etc:data', '데이터출처', False),
    ]},
]

# 상세 · 글쓰기 페이지를 볼 때 어느 탭에 불이 들어올지  (url이름 : 탭 url이름)
#   예) Q&A 상세(qview)를 보고 있으면 'Q&A' 탭이 선택된 것처럼 보임
TAB_ALIAS = {
    'qview': 'qna',           # Q&A 상세 · 글쓰기 → Q&A 탭
    'qwrite': 'qna',
    'nview': 'notice',        # 공지 상세 → 공지사항 탭
    'guide': 'community',     # 서울 동네 가이드 → 동네커뮤니티 탭
    'dong_view': 'dong',      # 동네 성적표 → 동별비교 탭
    'gu_view': 'gu',          # 구 상세 → 구별비교 탭
    'theme': 'gu',            # 테마 전체 순위 → 구별비교 탭
}


def site(request):
    # request.resolver_match : 지금 열린 페이지의 주소 정보
    #   namespace = 앱이름 (예: 'board')   url_name = urls.py 의 name (예: 'qview')
    match = request.resolver_match
    ns = match.namespace if match else ''
    page = match.url_name if match else ''
    page = TAB_ALIAS.get(page, page)

    menu, cur_cat, main_menu = [], None, []
    for cat in MENU:
        items = []
        for url_name, title, is_main in cat['items']:
            app, name = url_name.split(':')
            item = {
                'url': reverse(url_name),                 # 'board:faq' → '/board/faq/'
                'title': title,
                'main': is_main,
                'active': ns == app and page == name,     # 지금 보고 있는 페이지면 True
            }
            items.append(item)
            if is_main:
                main_menu.append(item)
        # open : 햄버거 메뉴에서 이 카테고리를 펼쳐 둘지 (지금 페이지의 카테고리면 펼침)
        c = dict(cat, items=items, open=(ns == cat['key']))
        menu.append(c)
        if c['open']:
            cur_cat = c

    if not cur_cat:          # 메인 · 회원 페이지에서는 햄버거 메뉴 첫 칸(동네찾기)을 펼쳐 둠
        menu[0]['open'] = True

    return {
        'MENU': menu,
        'MAIN_MENU': main_menu,
        'CUR_CAT': cur_cat,
        'KAKAO_MAP_KEY': settings.KAKAO_MAP_KEY,
    }
