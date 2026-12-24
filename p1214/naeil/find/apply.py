# =====================================================================
# find/apply.py : 청약주택 페이지 (맞춤매물 > 청약주택)   [추가 2026-12-24]
# ---------------------------------------------------------------------
#  page()   /find/apply/              공고 목록 · 나에게 맞는 청약 찾기 · 절약 비교      apply.html + static/js/apply.js
#  detail() /find/apply/<공고ID>/      공고 상세     매물 상세와 같은 화면 (detail.html + static/js/detail.js)
#  place()  /find/apply/place/<위치ID>/ 공고가 없는 기존 공공임대 단지 상세              (같은 화면)
#  api()    /find/api/apply/          목록 JSON   ?view=open|past|place &group= &sido= &q= &page= &ids=
#  청약 데이터(ApplyNotice · ApplyPlace · ApplyUnit)만 보여 줌
# =====================================================================
import json
import re
from functools import lru_cache
from django.db.models import Max, Min, Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.utils import timezone
from .models import ApplyNotice, ApplyPlace
from .packs import latest

PAGE = 10
# 화면의 유형 버튼 : (이름, 예시 사진, 주택유형들)   ★ 버튼을 바꾸려면 여기만
GROUPS = [
    ('행복주택', 'apply_happy', ['행복주택']),
    ('매입임대', 'apply_villa', ['청년 매입임대', '매입임대(기타)', '전세임대(기타)']),
    ('국민임대', 'apply_estate', ['국민임대', '영구임대', '통합공공임대', '50년임대', '10년임대', '6년임대', '5년임대', '장기전세', '공공지원 민간임대', '민간임대']),
    ('청년안심주택', 'apply_tower', ['청년안심주택']),
    ('분양', 'apply_sale', []),                         # '일반 분양(…)' 전부
]
SHORT = {'서울특별시': '서울', '부산광역시': '부산', '대구광역시': '대구', '인천광역시': '인천', '대전광역시': '대전', '울산광역시': '울산', '세종특별자치시': '세종', '경기도': '경기', '강원특별자치도': '강원',
         '충청북도': '충북', '충청남도': '충남', '전북특별자치도': '전북', '전남광주통합특별시': '광주 · 전남', '경상북도': '경북', '경상남도': '경남', '제주특별자치도': '제주'}
WHO = [('youth', '청년'), ('student', '대학생'), ('couple', '신혼부부'), ('senior', '고령자'), ('low', '저소득층'), ('homeless', '무주택자')]


def group_of(t):
    return next((g for g in GROUPS if t in g[2]), GROUPS[-1] if t.startswith('일반 분양') else GROUPS[2])


def photo_of(t, title=''):
    p = group_of(t)[1]
    if '기숙사' in title or (p == 'apply_happy' and len(title) % 2):      # 행복주택은 사진 2장을 번갈아
        return 'apply_dorm'
    return p


def status(n, today=None):
    """(코드, 화면 글자)  open 접수 중 / soon 접수 예정 / check 날짜가 없어 공고문 확인 / end 마감"""
    today = today or timezone.localdate()
    if n.end:
        if n.end < today:
            return 'end', '접수 마감'
        if n.start and n.start > today:
            return 'soon', f'{n.start.month}월 {n.start.day}일 접수 시작'
        left = (n.end - today).days
        return 'open', '오늘 마감' if left == 0 else f'접수 중 · D-{left}'
    if n.start and n.start > today:
        return 'soon', f'{n.start.month}월 {n.start.day}일 접수 시작'
    if '모집 중' in n.was or '예정' in n.was:
        return 'check', '접수 기간은 공고문 확인'
    return 'end', '접수 마감'


def man(v):
    """7650.0 → '7,650만원' · 57261 → '5억 7,261만원'"""
    if v is None:
        return ''
    v = round(v, 1)
    if v >= 10000:
        a, b = divmod(round(v), 10000)
        return f'{a}억 {b:,}만원' if b else f'{a}억원'
    return f'{v:,.0f}만원' if v == int(v) else f'{v:,.1f}만원'


def span(a, b, f):
    if a is None and b is None:
        return ''
    a, b = a if a is not None else b, b if b is not None else a
    return f(a) if f(a) == f(b) else f'{f(a)} ~ {f(b)}'


m2 = lambda v: f'{v:g}㎡'
place_text = lambda sido, gu: ' '.join(x for x in (SHORT.get(sido, sido), gu) if x)


def spot_of(p):
    return {'sido': p.d_sido, 'gu': p.d_gu, 'dong': p.d_dong} if p and p.d_gu else None


def area_of(sido, gu):
    """좌표가 없는 공고 : 시군구가 하나만 적혀 있으면 그 시군구 평균 점수"""
    if not gu or ',' in gu:
        return None
    s = SHORT.get(sido, '')
    return {'sido': ('광주' if gu in ('동구', '서구', '남구', '북구', '광산구') else '전남') if '전남' in s and '광주' in s else s, 'gu': gu, 'dong': ''}


def notice_js(n):
    code, text = status(n)
    ps = list(n.places.all())
    return {'id': n.id, 'title': n.title, 'type': n.type, 'group': group_of(n.type)[0], 'photo': photo_of(n.type, n.title), 'agency': n.agency.split(',')[0].strip(), 'sido': n.sido, 'where': place_text(n.sido, n.gu), 'st': code, 'stText': text,
            'homes': n.homes, 'area': span(n.area_min, n.area_max, m2), 'rentMin': n.rent_min, 'rent': span(n.rent_min, n.rent_max, man), 'dep': span(n.dep_min, n.dep_max, man), 'price': span(n.price_min, n.price_max, man),
            'who': {k: getattr(n, k) for k, _ in WHO if getattr(n, k)}, 'extra': n.extra, 'end': n.end and n.end.isoformat(), 'spot': next((s for s in map(spot_of, ps) if s), None) or area_of(n.sido, n.gu), 'places': len(ps), 'chance': chance(n.type, n.title, n.sido, n.gu)}


def place_js(p):
    return {'id': f'place/{p.id}', 'title': p.name, 'type': p.type, 'group': group_of(p.type)[0], 'photo': photo_of(p.type, p.name), 'agency': p.agency, 'sido': p.sido, 'where': p.address or place_text(p.sido, p.gu), 'st': 'place', 'stText': '지금은 공고 없음',
            'homes': p.homes, 'area': span(p.a0, p.a1, m2), 'rent': span(p.r0, p.r1, man), 'dep': span(p.d0, p.d1, man), 'price': '', 'who': {}, 'extra': '', 'end': None, 'spot': spot_of(p), 'places': 1, 'chance': chance(p.type, p.name, p.sido, p.gu)}


def page(request):
    return render(request, 'apply.html', {'GROUPS': [g[0] for g in GROUPS], 'SIDOS': SHORT.items(), 'collected': ApplyNotice.objects.aggregate(d=Max('collected'))['d']})


def api(request):
    q = request.GET
    view, no = q.get('view', 'open'), max(int(q['page']), 1) if q.get('page', '').isdigit() else 1
    if view == 'place':
        ls = ApplyPlace.objects.filter(notice=None)
    else:
        ls = ApplyNotice.objects.prefetch_related('places')
    g = next((g for g in GROUPS if g[0] == q.get('group')), None)
    if g:
        ls = ls.filter(Q(type__in=g[2]) if g[2] else Q(type__startswith='일반 분양'))
    if q.get('sido'):
        ls = ls.filter(sido=q['sido'])
    for w in q.get('q', '').split():
        ls = ls.filter(Q(name__icontains=w) | Q(address__icontains=w) if view == 'place' else Q(title__icontains=w) | Q(gu__icontains=w) | Q(agency__icontains=w))
    if view == 'place':
        ls = ls.annotate(a0=Min('units__area'), a1=Max('units__area'), r0=Min('units__rent'), r1=Max('units__rent'), d0=Min('units__dep'), d1=Max('units__dep')).order_by('sido', 'gu', 'name', 'id')
        total, items = ls.count(), [place_js(p) for p in ls[(no - 1) * PAGE:no * PAGE]]
    elif q.get('ids'):                                    # 찜 목록에서 씀
        items = [notice_js(n) for n in ls.filter(id__in=q['ids'].split(','))]
        total = len(items)
    else:
        rows = [n for n in ls if (status(n)[0] == 'end') == (view == 'past')]
        if view == 'past':
            rows.sort(key=lambda n: str(n.posted or ''), reverse=True)
            total, items = len(rows), [notice_js(n) for n in rows[(no - 1) * PAGE:no * PAGE]]
        else:                                             # 신청 가능한 공고는 100건 안팎이라 한 번에 (맞춤 추천은 화면에서 계산)
            order = {'open': 0, 'check': 1, 'soon': 2}
            rows.sort(key=lambda n: (not (n.youth or n.student), order[status(n)[0]], str(n.end or '9')))
            total, items = len(rows), [notice_js(n) for n in rows]
    return JsonResponse({'total': total, 'items': items})


def rows_of(pairs):
    return [(k, v) for k, v in pairs if v not in (None, '', 'None')]


def day(d):
    return f'{d.year}. {d.month}. {d.day}.' if d else ''


# ---------- 청약 확률 : 지난 모집의 모집 수 ÷ 신청 수 (data/청약경쟁률_날짜.json, load_rate 가 만듦) ----------
@lru_cache(maxsize=1)
def rates():
    path = latest('청약경쟁률_*.json')
    return {tuple(r[:3]): r[3:] for r in json.loads(path.read_text(encoding='utf-8'))} if path else {}


def chance(kind, title, sido, gu):
    """같은 유형 · 같은 지역의 지난 경쟁률.  시군구 자료가 3건보다 적으면 시도 전체. 자료가 없으면 None (지어내지 않음)"""
    if kind == '매입임대(기타)':
        kind = '신혼 매입임대' if re.search('신혼|신생아', title) else ''
    elif kind.startswith('일반 분양'):
        kind = '분양' if kind in ('일반 분양(민영)', '일반 분양(국민)', '일반 분양(공공)') else ''      # 무순위 · 재공급은 경쟁이 전혀 달라서 뺌
    if not kind:
        return None
    gu = '' if ',' in gu else gu
    for at in (gu, ''):
        r = rates().get((kind, sido, at))
        if r and (r[2] >= 3 or not at):
            homes, apps, n, y1, y2 = r
            pct = 100 * homes / apps if apps else 100
            return {'pct': '100%' if pct >= 100 else '1% 미만' if pct < 1 else f'약 {pct:.0f}%', 'ratio': f'{apps / homes:.1f}'.removesuffix('.0'), 'at': place_text(sido, at), 'n': n, 'years': y1 if y1 == y2 else f'{y1}~{y2}',
                    'kind': {'신혼 매입임대': '신혼 · 신생아 매입임대', '분양': '아파트 분양 1순위'}.get(kind, kind)}
    return None


def unit_js(u):
    kind = '분양' if u.price else '월세' if u.rent else '전세' if u.dep else ''
    return {'name': u.name, 'kind': kind, 'dep': u.price or u.dep, 'rent': u.rent or 0, 'area': u.area, 'homes': u.homes}


def place_item(p, spare=None):
    """상세 화면(detail.js)이 쓰는 위치 하나. 주택형에 금액이 없으면 공고 전체의 최저 금액(spare)"""
    units = [unit_js(u) for u in p.units.all() if u.area or u.dep or u.rent or u.price]
    if spare and not any(u['kind'] for u in units):
        units = [spare]
    at = spot_of(p) or area_of(p.sido, p.gu) or {}
    return {'name': p.name, 'address': p.address, 'lat': p.lat, 'lng': p.lng, 'spot': '정확' if p.spot == '단지' else p.spot, 'near': p.spot in ('단지', '근처'), **at, 'units': units[:60]}


def show(request, item, extra):
    return render(request, 'detail.html', {'pk': 0, 'item': item, 'extra': extra, 'title': item['title']})


def detail(request, pk):
    n = get_object_or_404(ApplyNotice.objects.prefetch_related('places__units'), pk=pk)
    code, text = status(n)
    ps, seen = [], set()
    dep, price = n.dep_min, n.price_min
    spare = {'name': '가장 낮은 금액', 'kind': '분양' if price else '월세' if n.rent_min else '전세', 'dep': price or dep or 0, 'rent': n.rent_min or 0, 'area': n.area_min, 'homes': None} if price or n.rent_min or dep else None
    for p in n.places.all():
        if (p.address, p.name) not in seen:
            seen.add((p.address, p.name))
            ps.append(place_item(p, spare))
    if not ps:
        ps = [{'name': '', 'address': place_text(n.sido, n.gu), 'lat': None, 'lng': None, 'spot': '시군구', 'near': False, **(area_of(n.sido, n.gu) or {}), 'units': [spare] if spare else []}]
    who = [(label, '공고에 적힌 대상' if getattr(n, k) == 'Y' else '주택유형으로 볼 때 가능 · 공고문 확인') for k, label in WHO if getattr(n, k)]
    item = {'id': f'apply-{n.id}', 'src': 'apply', 'notice': n.id, 'url': request.path, 'title': n.title, 'type': n.type, 'agency': n.agency, 'where': place_text(n.sido, n.gu), 'st': code, 'stText': text, 'photo': photo_of(n.type, n.title),
            'link': n.url, 'linkText': '공고문 보기' if code == 'end' else '공고문 보고 신청하기', 'homes': n.homes, 'built': None, 'chance': chance(n.type, n.title, n.sido, n.gu), 'places': ps[:20]}
    return show(request, item, {'notice': True, 'who': who, 'source': n.source, 'collected': n.collected,
        'dates': rows_of([('공고일', day(n.posted)), ('접수 시작', day(n.start)), ('접수 마감', day(n.end)), ('당첨자 발표', day(n.result)), ('입주 예정', n.move_in), ('모집 방식', n.method)]),
        'more': rows_of([('공급', f'{n.homes:,.0f}세대' if n.homes else ''), ('공급기관', n.agency), ('특이조건', n.extra), ('임대조건', n.terms), ('임대기간', n.period), ('문의처', n.tel)])})


def place(request, pk):
    p = get_object_or_404(ApplyPlace.objects.prefetch_related('units'), pk=pk)
    if p.notice_id:
        return detail(request, p.notice_id)
    year = re.match(r'(19|20)\d\d', p.built or '')
    item = {'id': f'place-{p.id}', 'src': 'apply', 'url': request.path, 'title': p.name, 'type': p.type, 'agency': p.agency, 'where': p.address, 'st': 'place', 'stText': '지금은 공고 없음', 'photo': photo_of(p.type, p.name),
            'link': p.url, 'linkText': '단지 홈페이지', 'homes': p.homes, 'built': int(year[0]) if year else None, 'chance': chance(p.type, p.name, p.sido, p.gu), 'places': [place_item(p)]}
    return show(request, item, {'notice': False, 'who': [], 'source': p.source,
        'dates': rows_of([('단지 규모', f'{p.homes:,.0f}세대' if p.homes else ''), ('준공 · 최초 입주', p.built), ('난방', p.heating), ('승강기', {'Y': '있음', 'N': '없음'}.get(p.elevator, p.elevator)), ('주차', f'{p.parking:,.0f}대' if p.parking else ''), ('교통', p.transit)]), 'more': rows_of([('운영기관', p.agency)])})
