# =====================================================================
# find/apply.py : 청약주택 페이지 (맞춤매물 > 청약주택)   [추가 2026-12-24]
# ---------------------------------------------------------------------
#  page()   /find/apply/              공고 목록 · 나에게 맞는 청약 찾기 · 절약 비교      apply.html + static/js/apply.js
#  detail() /find/apply/<공고ID>/      공고 상세                                      apply_detail.html
#  place()  /find/apply/place/<위치ID>/ 공고가 없는 기존 공공임대 단지 상세              (같은 html)
#  api()    /find/api/apply/          목록 JSON   ?view=open|past|place &group= &sido= &q= &page= &ids=
#  청약 데이터(ApplyNotice · ApplyPlace · ApplyUnit)만 보여 줌
# =====================================================================
from django.db.models import Count, Max, Min, Q
from django.http import JsonResponse
from django.shortcuts import get_object_or_404, render
from django.utils import timezone
from .models import ApplyNotice, ApplyPlace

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
            'who': {k: getattr(n, k) for k, _ in WHO if getattr(n, k)}, 'extra': n.extra, 'end': n.end and n.end.isoformat(), 'spot': next((s for s in map(spot_of, ps) if s), None) or area_of(n.sido, n.gu), 'places': len(ps)}


def place_js(p):
    return {'id': f'place/{p.id}', 'title': p.name, 'type': p.type, 'group': group_of(p.type)[0], 'photo': photo_of(p.type, p.name), 'agency': p.agency, 'sido': p.sido, 'where': p.address or place_text(p.sido, p.gu), 'st': 'place', 'stText': '지금은 공고 없음',
            'homes': p.homes, 'area': span(p.a0, p.a1, m2), 'rent': span(p.r0, p.r1, man), 'dep': span(p.d0, p.d1, man), 'price': '', 'who': {}, 'extra': '', 'end': None, 'spot': spot_of(p), 'places': 1}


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


def units_of(places, many):
    out = []
    for p in places:
        for u in p.units.all():
            if u.area or u.dep or u.rent or u.price or u.name:
                out.append({'place': p.name if many else '', 'name': u.name or '-', 'area': m2(u.area) if u.area else '-', 'homes': f'{u.homes:,.0f}세대' if u.homes else '-', 'dep': man(u.dep) or '-', 'rent': man(u.rent) or '-', 'price': man(u.price)})
    return out


def detail(request, pk):
    n = get_object_or_404(ApplyNotice.objects.prefetch_related('places__units'), pk=pk)
    code, text = status(n)
    places = list(n.places.all())
    units = units_of(places, len({p.name for p in places}) > 1)
    who = [(label, '공고에 적힌 대상' if getattr(n, k) == 'Y' else '주택유형으로 볼 때 가능 · 공고문 확인') for k, label in WHO if getattr(n, k)]
    return render(request, 'apply_detail.html', {
        'pk': n.id, 'title': n.title, 'type': n.type, 'agency': n.agency, 'where': place_text(n.sido, n.gu), 'st': code, 'st_text': text, 'photo': photo_of(n.type, n.title), 'url': n.url, 'source': n.source, 'collected': n.collected,
        'top': rows_of([('공급', f'{n.homes:,.0f}세대' if n.homes else ''), ('전용면적', span(n.area_min, n.area_max, m2)), ('보증금', span(n.dep_min, n.dep_max, man)), ('월임대료', span(n.rent_min, n.rent_max, man)), ('분양가', span(n.price_min, n.price_max, man))]),
        'dates': rows_of([('공고일', day(n.posted)), ('접수 시작', day(n.start)), ('접수 마감', day(n.end)), ('당첨자 발표', day(n.result)), ('입주 예정', n.move_in), ('모집 방식', n.method)]),
        'who': who, 'more': rows_of([('특이조건', n.extra), ('임대조건', n.terms), ('임대기간', n.period), ('문의처', n.tel)]),
        'units': units[:60], 'units_more': max(len(units) - 60, 0), 'has_price': any(u['price'] for u in units), 'many': any(u['place'] for u in units),
        'places': [{'name': p.name, 'address': p.address, 'lat': p.lat, 'lng': p.lng, 'exact': p.spot in ('단지', '근처'), 'spot': spot_of(p) or area_of(p.sido, p.gu)} for p in places],
    })


def place(request, pk):
    p = get_object_or_404(ApplyPlace.objects.prefetch_related('units'), pk=pk)
    if p.notice_id:
        return detail(request, p.notice_id)
    units, us = units_of([p], False), list(p.units.all())
    lo = lambda k, f: span(min((getattr(u, k) for u in us if getattr(u, k)), default=None), max((getattr(u, k) for u in us if getattr(u, k)), default=None), f)
    return render(request, 'apply_detail.html', {
        'pk': '', 'title': p.name, 'type': p.type, 'agency': p.agency, 'where': p.address, 'st': 'place', 'st_text': '지금은 공고 없음', 'photo': photo_of(p.type, p.name), 'url': p.url, 'source': p.source,
        'top': rows_of([('단지 규모', f'{p.homes:,.0f}세대' if p.homes else ''), ('전용면적', lo('area', m2)), ('보증금', lo('dep', man)), ('월임대료', lo('rent', man))]),
        'dates': rows_of([('준공 · 최초 입주', p.built), ('난방', p.heating), ('승강기', {'Y': '있음', 'N': '없음'}.get(p.elevator, p.elevator)), ('주차', f'{p.parking:,.0f}대' if p.parking else ''), ('교통', p.transit)]),
        'who': [], 'more': [], 'units': units[:60], 'units_more': max(len(units) - 60, 0), 'has_price': False, 'many': False,
        'places': [{'name': p.name, 'address': p.address, 'lat': p.lat, 'lng': p.lng, 'exact': p.spot in ('단지', '근처'), 'spot': spot_of(p)}],
    })
