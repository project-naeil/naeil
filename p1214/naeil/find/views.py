# =====================================================================
# find/views.py : 🏠 동네찾기 (맞춤매물 · 동네커뮤니티 · 서울 동네 가이드 · 주변 시설 API)
# ---------------------------------------------------------------------
#  함수 하나 = 페이지 하나
#    listing()   → find/templates/listing.html     주소 /find/listing/      맞춤매물 (안심점수 지도)
#    community() → find/templates/community.html   주소 /find/community/    동네커뮤니티 (+ 가이드 목록)
#    guide()     → find/templates/guide.html       주소 /find/guide/        서울 동네 가이드 기사
#    nearby()    → 화면이 아니라 JSON              주소 /find/api/nearby/   지도에서 누른 곳 주변 시설 개수
#  화면 내용은 대부분 JS 가 그림 : static/js/data.js (예시 데이터) + static/js/find.js
#  CSS : static/css/data.css + static/css/find.css
# =====================================================================
import math
from django.shortcuts import render
from django.http import JsonResponse
from django.conf import settings   # settings.SEOUL_API_KEY 처럼 .env 의 API 키를 꺼낼 때 사용
from .models import Facility


def listing(request):
    """맞춤매물 : 왼쪽 지역 · 주변 시설 / 가운데 카카오 지도 / 오른쪽 안심점수
    (처음 프로젝트 '안심점수' 페이지 score.html)"""
    # 메인 화면 검색창 · #해시태그에서 넘어온 동네 이름 (?q=신림동) → find.js 가 그 동네를 골라 줌
    q = request.GET.get('q', '')

    # ---------------------------------------------------------------
    # [API 예시] 서울 열린데이터광장에서 데이터 가져오기 (쓸 때 주석 풀기)
    #   1) pip install requests
    #   2) .env 에  SEOUL_API_KEY=발급받은키  적기
    # ---------------------------------------------------------------
    # import requests
    # url = f'http://openapi.seoul.go.kr:8088/{settings.SEOUL_API_KEY}/json/서비스이름/1/100/'
    # res = requests.get(url, timeout=5)
    # rows = res.json()['서비스이름']['row']      # 받아온 데이터 (리스트)

    return render(request, 'listing.html', {'q': q})


def community(request):
    """동네커뮤니티 : 구 · 동 · 분류 · 키워드로 글 걸러 보기 + 아래 서울 동네 가이드 목록
    (처음 프로젝트 community.html, 글은 아직 html 에 적어 둔 예시 글)"""
    return render(request, 'community.html')


def guide(request):
    """서울 동네 가이드 : ?t=safe 처럼 테마를 넘기면 그 테마 TOP 10 기사, 없으면 기사 목록
    (처음 프로젝트 guide.html / 기사 내용은 static/js/find.js '4' 가 데이터로 자동 작성)"""
    return render(request, 'guide.html')


# =====================================================================
# [추가] API : 지도에서 누른 위치 주변 시설 개수 → JSON 으로 돌려줌 (맞춤매물 지도 왼쪽 카드에 쓰임)
# ---------------------------------------------------------------------
#  주소 예 : /find/api/nearby/?lat=37.4842&lng=126.9297&r=500
#            ? 뒤에 붙은 값들 = request.GET (파이썬 dict 처럼 꺼내 씀)  →  lat=위도, lng=경도, r=반경(m)
#  누가 부르나 : static/js/find.js 의 지도 코드에서 fetch(URLS.nearby + '?lat=...') 로 부름 (파이썬 requests.get 과 같은 역할)
#  돌려주는 값 : {'r': 500, 'db_empty': False, 'kinds': {'cctv': {...}, 'lamp': {...}, ...}}
#     kinds 안 종류마다  count = 반경 안 개수(CCTV 는 카메라 대수 합) / places = 반경 안 위치 수
#                      nearest = 가장 가까운 곳까지 m / points = 지도에 찍을 핀 [위도, 경도, 이름, 거리]
#  브라우저 주소창에 위 주소를 직접 치면 JSON 결과를 눈으로 확인할 수 있어요 (디버깅할 때 편함)
# =====================================================================
NEAREST_RANGE = 2000   # '가장 가까운 곳'은 2km 안에서만 찾음 (숫자만 바꾸면 범위 변경)

def nearby(request):
    # 1) 주소에서 값 꺼내기 : request.GET['lat'] 는 글자(str) 라서 float() 로 숫자로 바꿈
    #    값이 없거나(KeyError) 숫자가 아니면(ValueError) → 400 에러 JSON 돌려줌
    try:
        lat, lng = float(request.GET['lat']), float(request.GET['lng'])
        r = min(max(int(request.GET.get('r', 500)), 100), 2000)   # r 이 없으면 500, 100~2000 사이로 제한
    except (KeyError, ValueError):
        return JsonResponse({'error': 'lat, lng 값이 필요해요'}, status=400)

    # 2) DB 에서 '네모 범위' 안에 있는 시설만 먼저 가져오기 (전체를 다 가져오면 느림)
    #    위도·경도 1도가 몇 m 인지로 반경(m) → 도(degree) 로 바꿈
    box = max(r, NEAREST_RANGE)
    dlat = box / 111000                                 # 위도 1도 ≈ 111km
    dlng = box / (111000 * math.cos(math.radians(lat)))  # 경도 1도는 위도에 따라 짧아짐 (서울 ≈ 88km)
    # ORM ↔ SQL 비교 (오라클 SQL 수업 내용과 같은 뜻)
    #   Facility.objects.filter(lat__range=(a, b), lng__range=(c, d)).values_list('kind', 'name', ...)
    #   =  SELECT kind, name, lat, lng, qty FROM home_facility WHERE lat BETWEEN a AND b AND lng BETWEEN c AND d
    rows = Facility.objects.filter(lat__range=(lat - dlat, lat + dlat), lng__range=(lng - dlng, lng + dlng)) \
                           .values_list('kind', 'name', 'lat', 'lng', 'qty')

    # 3) 종류별 결과 dict 준비 (dict 컴프리헨션) : {'cctv': {...}, 'lamp': {...}, ...}
    #    종류 목록은 models.py 의 Facility.KINDS 를 그대로 씀 → 종류를 추가하면 여기도 자동으로 늘어남
    kinds = {k: {'count': 0, 'places': 0, 'nearest': None, 'points': []} for k, _ in Facility.KINDS}

    # 4) 한 줄씩 실제 거리(m)를 재서 '원' 안에 있는지 확인
    for kind, name, la, ln, qty in rows:
        d = round(distance_m(lat, lng, la, ln))
        k = kinds[kind]
        if d <= NEAREST_RANGE and (k['nearest'] is None or d < k['nearest']):
            k['nearest'] = d                    # 지금까지 중 가장 가까우면 갱신
        if d <= r:                              # 반경 안이면 개수에 더하기
            k['count'] += qty
            k['places'] += 1
            k['points'].append([la, ln, name, d])
    for k in kinds.values():
        k['points'] = sorted(k['points'], key=lambda p: p[3])[:300]   # 거리(p[3]) 가까운 순 정렬, 핀은 300개까지만

    # 5) JSON 으로 돌려주기 (dict → JSON 글자 자동 변환)
    return JsonResponse({'r': r, 'db_empty': not Facility.objects.exists(), 'kinds': kinds})


# 두 좌표 사이 거리(m) : 하버사인 공식 (지구를 공 모양으로 보고 계산, 6371000 = 지구 반지름 m)
def distance_m(lat1, lng1, lat2, lng2):
    p1, p2 = math.radians(lat1), math.radians(lat2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(lng2 - lng1) / 2) ** 2
    return 6371000 * 2 * math.asin(math.sqrt(a))
