# =====================================================================
# find/views.py : 🏠 동네찾기 (맞춤매물 · 동네커뮤니티 · 전국 동네 가이드 · 주변 시설 API)
# ---------------------------------------------------------------------
#  함수 하나 = 페이지 하나
#    listing()   → find/templates/listing.html     주소 /find/listing/      맞춤매물 (지도 + 옆 패널)
#    detail()    → find/templates/detail.html      주소 /find/listing/3/    [추가] 매물 상세
#    community() · guide() → 커뮤니티 앱으로 옮김 (예전 주소는 이동만)
#    nearby()    → 화면이 아니라 JSON              주소 /find/api/nearby/   지도에서 누른 곳 주변 시설 개수
#  화면 내용은 JS 가 그림 : static/js/data.js (전국 동 점수) + static/js/naeil.js (매물 예시 · 계산) + listing.js / detail.js
#  CSS : static/css/naeil.css
# =====================================================================
import json
import math
from django.shortcuts import get_object_or_404, render, redirect
from django.urls import reverse
from django.http import HttpResponse, JsonResponse
from django.conf import settings   # settings.SEOUL_API_KEY 처럼 .env 의 API 키를 꺼낼 때 사용
from django.db.models import Count, F, Q
from .models import Deal, DongStat, Facility, Listing


def listing(request):
    """맞춤매물 : 지도가 메인 + 옆 패널에 매물 목록 · 매물 요약 팝업
    [수정 2026-12] 매물을 누르면 옆에 요약이 뜨고, '매물 보기'를 누르면 상세(detail)로 이동"""
    # 메인 화면 검색창 · 테스트 결과에서 넘어온 동네 이름 (?q=신림동) → listing.js 가 그 동네 매물만 보여 줌
    q = request.GET.get('q', '')
    return render(request, 'listing.html', {'q': q})


def detail(request, pk):
    """[추가] 매물 상세 : 기본 정보 · 숫자 4개 · 비용 · 귀갓길 · 등기부 분석 · 생활 편의 · 입주 전 진단
    지금 매물은 static/js/naeil.js 의 LISTINGS (예시 데이터) → 매물 모델을 만들면 여기서 get_object_or_404 로 꺼내기"""
    return render(request, 'detail.html', {'pk': pk})


def deal(request, pk):
    """[추가 2026-12-24] 실거래 건물 상세 : 매물 상세와 같은 화면 (detail.html + detail.js). 자료에 없는 칸은 '-'"""
    x = get_object_or_404(Deal, pk=pk)
    units = [{'kind': '월세', 'dep': x.w_dep, 'rent': x.w_rent, 'area': x.w_area, 'n': x.w_n}] if x.w_n else []
    units += [{'kind': '전세', 'dep': x.j_dep, 'rent': 0, 'area': x.j_area, 'n': x.j_n}] if x.j_n else []
    units += [{'kind': '매매', 'dep': x.s_price, 'rent': 0, 'area': x.s_area, 'n': x.s_n}] if x.s_n else []
    units = units or [{'kind': '취소된 매매', 'dep': x.s_xprice, 'rent': 0, 'area': None, 'n': x.s_x}]     # 취소된 기록만 있는 건물
    item = {'id': f'deal-{x.pk}', 'src': 'deal', 'url': request.path, 'title': x.name, 'type': x.type, 'built': x.built, 'cancel': {'n': x.s_x, 'price': x.s_xprice} if x.s_x and units[0]['kind'] != '취소된 매매' else None, 'last': x.last,
            'apply': x.apply, 'applyUrl': reverse('find:apply_place', args=[x.place]) if x.place else '',
            'places': [{'name': '', 'address': x.address, 'lat': x.lat, 'lng': x.lng, 'spot': x.spot, 'near': x.spot != '동', 'sido': x.sido, 'gu': x.gu, 'dong': x.dong, 'units': units}]}
    return render(request, 'detail.html', {'pk': 0, 'item': item, 'title': x.name})


def listings_js(request):
    """[추가 2026-12-24] DB 매물 · 동네 데이터 → 자바스크립트 (window.DB_LISTINGS · window.DB_DONG)
    data.js 보다 먼저 불러옴. DB 가 비어 있으면 화면도 비어 있음 (예시 데이터 없음)"""
    rows = [x.as_js() for x in Listing.objects.filter(is_active=True)]
    cols = [(f, js) for _, f, js in DongStat.COLS]
    dongs = {}                         # { '서울|관악구|신림동': { conv: 77, … }, … }  빈 칸은 뺌
    for r in DongStat.objects.values('sido', 'gu', 'dong', *[f for f, _ in cols]):
        dongs[f"{r['sido']}|{r['gu']}|{r['dong']}"] = {js: r[f] for f, js in cols if r[f] is not None}
    body = f'window.DB_LISTINGS = {json.dumps(rows)};\nwindow.DB_DONG = {json.dumps(dongs, separators=(",", ":"))};'
    res = HttpResponse(body, content_type='application/javascript; charset=utf-8')
    res['Cache-Control'] = 'no-cache'   # 관리자에서 고치면 바로 보이게
    return res


def community(request):
    """(옮김) 동네커뮤니티 → 커뮤니티 > 동네 이야기"""
    return redirect('community:story')


def guide(request):
    """(옮김) 전국 동네 가이드 → 커뮤니티 > 전국 동네 가이드 (?t=safe 그대로 넘김)"""
    url = reverse('community:seoulguide')
    return redirect(f"{url}?{request.GET.urlencode()}" if request.GET else url)


# =====================================================================
# [추가 2026-12-24] API : 맞춤매물의 실거래 건물 (국토교통부 실거래가를 건물별로 묶은 것, find/models.py 의 Deal)
#   ?sido=서울&gu=관악구&dong=신림동 &kind=월세|전세|매매 &type=오피스텔 &max=70(월세 상한, 만원) &apply=1(청약만) &sort=many|cost|new &page=1
#   돌려주는 값 : total 건물 수 / counts 한 단계 아래 지역별 건물 수 (전국이면 시도별 …) / items 30곳
# =====================================================================
DEAL_PAGE = 30


def deals(request):
    q, ls = request.GET, Deal.objects.all()
    kind = q.get('kind') if q.get('kind') in ('월세', '전세', '매매') else ''
    if kind:
        ls = ls.filter({'월세': Q(w_n__gt=0), '전세': Q(j_n__gt=0), '매매': Q(s_n__gt=0) | Q(s_x__gt=0)}[kind])
    if q.get('type') in ('원룸', '투룸'):          # 실거래에는 방 개수가 없어서 면적으로 나눔 (40㎡)
        size = {'lte': 40} if q['type'] == '원룸' else {'gt': 40, 'lte': 60}      # 60㎡ 보다 넓은 집은 투룸으로 보지 않음
        w, j, s = (Q(**{f'{c}_area__{op}': v for op, v in size.items()}) for c in 'wjs')
        ls = ls.filter({'월세': w, '전세': j, '매매': s}.get(kind, w | j if q.get('apply') else w | j | s))
    elif q.get('type'):
        ls = ls.filter(type=q['type'])
    if q.get('apply'):                             # 청약은 빌려 사는 집만 → 매매는 뺌
        ls = ls.none() if kind == '매매' else ls.exclude(apply='').filter(Q(w_n__gt=0) | Q(j_n__gt=0))
    # 전세 · 매매는 금액을 연 4.5% 이자로 바꿔 월세처럼 비교 (static/js/naeil.js 의 eqRent 와 같은 값)
    if q.get('max', '').isdigit():
        top = int(q['max'])
        rent, dep, buy = Q(w_rent__lte=top), Q(j_dep__lte=top * 12 / 0.045), Q(s_price__lte=top * 12 / 0.045)
        ls = ls.filter({'월세': rent, '전세': dep, '매매': buy}.get(kind, rent | dep if q.get('apply') else rent | dep | buy))
    counts, child = [], 'sido'
    for f, nxt in (('sido', 'gu'), ('gu', 'dong'), ('dong', '')):
        if not q.get(f):
            break
        ls, child = ls.filter(**{f: q[f]}), nxt
    if child:
        counts = {r[child]: r['n'] for r in ls.values(child).annotate(n=Count('id')).order_by()}
    n = {'전세': F('j_n'), '월세': F('w_n'), '매매': F('s_n')}.get(kind, F('w_n') + F('j_n') + F('s_n'))
    order = {'cost': [F({'전세': 'j_dep', '매매': 's_price'}.get(kind, 'w_rent')).asc(nulls_last=True)], 'new': ['-last', '-m']}.get(q.get('sort'), ['-m'])
    page = max(int(q['page']), 1) if q.get('page', '').isdigit() else 1
    items = ls.annotate(m=n).order_by(*order, 'id')[(page - 1) * DEAL_PAGE:page * DEAL_PAGE]
    return JsonResponse({'total': sum(counts.values()) if child else ls.count(), 'counts': counts or {}, 'items': list(items.values('id', *Deal.COLS))})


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
    kinds = {k: {'count': 0, 'places': 0, 'nearest': None, 'name': '', 'points': []} for k, _ in Facility.KINDS}

    # 4) 한 줄씩 실제 거리(m)를 재서 '원' 안에 있는지 확인
    for kind, name, la, ln, qty in rows:
        d = round(distance_m(lat, lng, la, ln))
        k = kinds[kind]
        if d <= NEAREST_RANGE and (k['nearest'] is None or d < k['nearest']):
            k['nearest'], k['name'] = d, name   # 지금까지 중 가장 가까우면 갱신 (name 은 가장 가까운 역 이름에 씀)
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
