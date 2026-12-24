# =====================================================================
# home/context_processors.py : 모든 html 에 자동으로 넘겨주는 값
# ---------------------------------------------------------------------
#  settings.py 의 TEMPLATES → context_processors 에 'home.context_processors.site' 로 등록돼 있어서
#  어떤 페이지를 열든 아래 site() 함수가 먼저 실행되고, return 한 값을 html 에서 바로 쓸 수 있음
#    {{ MENU }}           전체 메뉴     → base.html 의 오른쪽 햄버거 메뉴
#    {{ MAIN_MENU }}      메인 메뉴 4개 → base.html 의 헤더 가운데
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
    # [수정 2026-12] 동네비교(비교) 메뉴를 빼고, 헤더 메인을 맞춤매물 · 동네궁합 · 자취 가이드 · 커뮤니티 4개로 바꿈
    # [수정 2026-12-24] '동네궁합테스트' → '동네궁합' 으로 이름 변경 (앱 폴더 · 주소는 recommend 그대로)
    # [수정 2026-12-24] '출퇴근 · 통학' → '생활맞춤' 으로 이름 변경 (앱 폴더 · 주소는 commute 그대로)
    # [수정 2026-12 · 3차] 타깃 = 전국 1인 20·30대 청년 (직장인 · 대학생) → 헤더 5개
    #   맞춤매물(지역으로 찾기) · 생활맞춤(회사 · 학교로 찾기) · 동네궁합(성향으로 찾기) · 자취 가이드(계약 · 지원) · 커뮤니티(이웃과 나누기)
    #   비교는 맞춤매물에서 '담기' → 찜 목록 > 비교함 으로 옮김 (wish 앱)
    {'key': 'find', 'en': 'FIND', 'name': '맞춤매물', 'items': [
        ('find:listing', '일반매물', True),
        ('find:apply', '청약주택', False),      # [추가 2026-12-24]
    ]},
    {'key': 'commute', 'en': 'MY LIFE', 'name': '생활맞춤', 'items': [
        # [수정 2026-12-24] 기준점 설정 + 통근 동네 → '통근 동네 찾기' / 가성비 비교 + 근처 매물 → '가성비 매물'
        #   대학생은 '통학 동네 찾기', 그 외는 '가까운 동네 찾기' 로 보임 (static/js/store.js 의 stepName)
        ('commute:base', '통근 동네 찾기', True),
        ('commute:value', '가성비 매물', False),
    ]},
    {'key': 'recommend', 'en': 'MATCH', 'name': '동네궁합', 'items': [
        ('recommend:match', '동네궁합', True),
        ('recommend:result', '자취생활 미리보기', False),
    ]},
    # [추가 2026-12-24] main 에 있던 구별비교 · 동별비교를 전체 메뉴(햄버거)에 다시 넣음 (헤더에도 보이게 하려면 False → True)
    {'key': 'compare', 'en': 'COMPARE', 'name': '구별비교', 'items': [
        ('compare:gu', '구별비교', False),
        ('compare:dong', '동별비교', False),
    ]},
    {'key': 'guide', 'en': 'GUIDE', 'name': '자취 가이드', 'items': [
        ('guide:checklist', '집 구하기 체크리스트', True),
        ('guide:selfcheck', '전세 자가진단', False),
        ('guide:damage', '피해 대처', False),
        ('guide:youth', '청년 지원', False),
    ]},
    {'key': 'community', 'en': 'COMMUNITY', 'name': '커뮤니티', 'items': [
        ('community:story', '동네 이야기', True),
        ('community:board', '학교 · 회사 글', False),
        ('community:groupbuy', '자취생 공구', False),
        # 우리동네 소식은 동네 이야기 안으로 합침 · 전국 동네 가이드는 동네 이야기 아래 카드로만 들어감
    ]},
    {'key': 'wish', 'en': 'WISH', 'name': '찜 목록', 'items': [
        ('wish:likes', '찜한 매물', False),
        ('wish:compare', '비교함', False),
        ('wish:history', '비교 기록', False),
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
    'apply_detail': 'apply', 'apply_place': 'apply',   # [추가] 청약 상세 → 청약주택 탭
    'detail': 'listing',      # [추가] 매물 상세 → 지도 · 매물 탭
    'dong_view': 'dong',      # 동네 성적표 → 동별비교 탭
    'gu_view': 'gu',          # 구 상세 · 테마 순위 → 구별비교 탭
    'theme': 'gu',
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
                # [수정] 헤더에는 카테고리 이름(맞춤매물 · 동네궁합 · 자취 가이드 · 커뮤니티)으로 보이고,
                #        그 카테고리 안 어느 페이지를 보고 있어도 밑줄
                main_menu.append(dict(item, title=cat['name'], active=(ns == cat['key'])))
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
        # [추가] 메뉴에 없는 페이지의 위쪽 작은 글씨 (동네 성적표 · 구 비교 페이지는 메뉴에서 빠졌지만 메인 화면 링크로 들어올 수 있음)
        'CUR_CRUMB': {'compare': '동네 성적표'}.get(ns, '회원'),
        'KAKAO_MAP_KEY': settings.KAKAO_MAP_KEY,
    }
