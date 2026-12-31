# =====================================================================
# common/context_processors.py : 모든 html 에 자동으로 넘겨주는 값
#   {{ MENU }}  메뉴 목록 → base.html 의 헤더와 오른쪽 전체 메뉴
#   {{ ME }}    로그인한 회원의 닉네임 · 조건 · 찜 → 화면의 자바스크립트가 씀 (로그인 전이면 None)
#   {{ KAKAO_MAP_KEY }}  카카오맵 JavaScript 키 (.env → settings.py)
#  ★ 메뉴 이름을 바꾸거나 추가할 때는 아래 MENU 만 고치면 됨
# =====================================================================
from django.conf import settings
from django.urls import reverse

# key : 폴더의 주소 앞부분 (/listing/ 이면 listing).  main=True 만 헤더 가운데에 보임
MENU = [
    {'key': 'listing', 'en': 'FIND', 'name': '맞춤매물', 'main': True, 'items': [('listing:list', '일반매물'), ('listing:apply', '청약주택')]},
    {'key': 'bill', 'en': 'BILL', 'name': '한 달 영수증', 'main': True, 'items': [('bill:bill', '예산별 생활지도')]},
    {'key': 'town', 'en': 'MATCH', 'name': '동네궁합', 'main': True, 'items': [('town:town', '나와 맞는 동네 5곳')]},
    {'key': 'guide', 'en': 'GUIDE', 'name': '자취 가이드', 'main': True, 'items': [('guide:steps', '집 구하는 순서'), ('guide:danger', '전세 위험 신호'), ('guide:support', '청년 지원'), ('guide:damage', '피해 대처')]},
    {'key': 'community', 'en': 'COMMUNITY', 'name': '커뮤니티', 'main': True, 'items': [('community:story', '동네이야기'), ('community:room', '집 내놔요'), ('community:meet', '모임'), ('community:shop', '동네가게'), ('community:buy', '같이 사기')]},
    {'key': 'member', 'en': 'MY PAGE', 'name': '마이페이지', 'main': False, 'items': [('member:mypage', '찜한 집'), ('member:info', '내 조건')]},
    {'key': 'board', 'en': 'CONTACT', 'name': '고객센터', 'main': False, 'items': [('board:notice', '공지사항'), ('board:faq', '자주묻는질문'), ('board:qna', 'Q&A'), ('board:support', '고객센터')]},
]


def site(request):
    first = request.path.strip('/').split('/')[0]          # /bill/서울/ → 'bill'
    menu = [{**c, 'url': reverse(c['items'][0][0]), 'active': c['key'] == first, 'items': [{'url': reverse(u), 'title': t, 'active': reverse(u) == request.path} for u, t in c['items']]} for c in MENU]
    me = None
    if request.user.is_authenticated:
        from member.models import Profile
        me = Profile.of(request.user).as_js()
    return {'MENU': menu, 'CUR': next((c for c in menu if c['active']), None), 'ME': me, 'KAKAO_MAP_KEY': settings.KAKAO_MAP_KEY}
