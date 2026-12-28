# =====================================================================
# load_home : 팀이 모은 실거래가 · 교통 · 청약 zip → data/ 의 작은 파일 + DB   [추가 2026-12-24]
# ---------------------------------------------------------------------
#  실행 (zip 을 풀 필요 없음, 한꺼번에 적기)
#     python manage.py load_home "내일의집_실용성_전국_csv.zip" "교통.zip" "청약데이터_정리.zip" "편의_통합데이터_전국.zip" "안전_통합데이터_전국.zip"
#     → 뒤의 통합데이터 2개는 실거래가 주소를 좌표로 바꾸는 데만 씀 (실거래가를 넣을 때는 꼭 필요)
#     → 교통이나 청약만 바뀌었으면 그 zip 만 적어도 됨
#  실거래가 (국토교통부, 최근 1년) → 맞춤매물의 '실거래' + 동네별 시세
#     - [수정 2026-12-28] 실거래 건물에는 모든 계약을 넣음 (60㎡ 초과 · 갱신 계약 · 보증금이 큰 월세 · 매매만 있는 건물까지)
#     - 동네 시세 · 절약 계산은 예전 기준 그대로 : 60㎡ 이하, 갱신 제외, 월세는 보증금이 월세의 240배 이하 (1인 가구가 새로 구할 때 내는 금액)
#     - 건물 하나 = 한 줄로 묶어 중간값. 단독 · 다가구는 지번이 가려져 있어 같은 길끼리 묶음
#     - 동네 시세는 계약이 MIN_DEAL 건 이상인 행정동만 (적으면 비움)
#     - 해제(취소)된 매매는 정상 매매와 섞지 않고 따로 셈 (s_x · s_xprice)
#  교통 → 지하철역수 · 역까지거리_m · 버스정류장 + 매물 상세의 주변 시설
#  청약 → 청약주택 페이지. 실거래 건물과 주소가 같으면 청약 배지
# =====================================================================
import csv
import io
import json
import re
import zipfile
from collections import defaultdict
from pathlib import Path
from statistics import mean, median
from xml.etree import ElementTree
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
import gzip
from find.geo import AddressBook, DongMap, Nearest, clean
from find.importers import TEMPLATE, read_csv
from find.management.commands.load_json import read_rows
from find.models import ApplyNotice, ApplyPlace, ApplyUnit, Deal
from find.packs import merge_dong, merge_facility, new_path, write_csv

MAX_AREA, MIN_DEAL, ONE_ROOM = 60, 5, 40
SAVE_TYPES = {'행복주택', '국민임대', '청년 매입임대', '청년안심주택'}      # '얼마나 절약할 수 있을까요' 에 쓰는 공공임대
TYPE = {'단독다가구': '단독·다가구', '연립다세대': '빌라', '오피스텔': '오피스텔', '아파트': '아파트'}


def csv_rows(z, info):
    b = z.read(info)
    for enc in ('utf-8-sig', 'cp949'):
        try:
            return csv.DictReader(io.StringIO(b.decode(enc), newline=''))
        except UnicodeDecodeError:
            continue
    raise CommandError(f'{info.filename} : 글자 형식을 알 수 없어요')


def xlsx_rows(z, info):
    """엑셀 첫 시트를 dict 로 (openpyxl 없이. xlsx 는 xml 을 zip 으로 묶은 파일)"""
    x, ns = zipfile.ZipFile(io.BytesIO(z.read(info))), {'m': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    words = [''.join(t.text or '' for t in si.iter(f'{{{ns["m"]}}}t')) for si in ElementTree.fromstring(x.read('xl/sharedStrings.xml'))] if 'xl/sharedStrings.xml' in x.namelist() else []
    sheet = sorted(n for n in x.namelist() if n.startswith('xl/worksheets/sheet'))[0]
    head = None
    for row in ElementTree.fromstring(x.read(sheet)).iterfind('.//m:row', ns):
        cells = {}
        for c in row:
            v = c.find('m:v', ns)
            text = ''.join(t.text or '' for t in c.iter(f'{{{ns["m"]}}}t')) if c.get('t') == 'inlineStr' else '' if v is None else words[int(v.text)] if c.get('t') == 's' else v.text
            cells[re.match('[A-Z]+', c.get('r'))[0]] = text or ''
        if head is None:
            head = cells
        else:
            yield {h: cells.get(k, '') for k, h in head.items()}


def num(v):
    try:
        return float((v or '').replace(',', ''))
    except ValueError:
        return None


class Command(BaseCommand):
    help = '실거래가 · 교통 · 청약 zip 을 읽어 DB 에 넣어요'

    def add_arguments(self, parser):
        parser.add_argument('paths', nargs='+', help='zip 파일 (여러 개)')

    def handle(self, *args, **opt):
        parts = defaultdict(list)
        for p in map(Path, opt['paths']):
            if not p.exists():
                raise CommandError(f'{p} 파일이 없어요')
            z = zipfile.ZipFile(p)
            for i in z.infolist():
                name = i.filename if i.flag_bits & 0x800 else i.filename.encode('cp437').decode('cp949', 'replace')   # 윈도우에서 만든 zip 의 한글 이름
                key = ('deal' if '실거래가' in name else 'bus' if '전국 버스정류장' in name else 'station' if '전체_도시철도역사정보' in name
                       else 'notice' if name.endswith('청약공고.csv') else 'place' if name.endswith('청약위치.csv') else 'unit' if name.endswith('청약주택형.csv')
                       else 'geo' if '통합데이터' in name and name.endswith('.json') else '')
                if key and not i.is_dir():
                    parts[key].append((z, i, name.split('/')[-1]))
        if parts['deal'] and not parts['geo']:
            raise CommandError('실거래가에는 좌표가 없어요. 편의 · 안전 통합데이터 zip 도 같이 적어 주세요')
        self.dmap = DongMap()
        self.base = read_csv(TEMPLATE)
        self.stat = defaultdict(dict)       # {(시도, 시군구, 행정동): {열: 값}}
        self.save = {}
        if parts['station'] or parts['bus']:
            self.transit(parts)
        places = self.apply(parts) if parts['notice'] else {}
        if parts['deal']:
            self.deals(parts, places)
        if self.stat:
            merge_dong([{'행정동코드': r['행정동코드'], '시도': r['시도'], '시군구': r['시군구'], '행정동': r['행정동'], **self.stat[r['시도'], r['시군구'], r['행정동']]} for r in self.base])
        call_command('load_data', stdout=self.stdout)

    # ---------- 교통 ----------
    def transit(self, parts):
        fac = []
        keys = [(r['시도'], r['시군구'], r['행정동']) for r in self.base]
        if parts['station']:
            pts, names = [], defaultdict(set)
            for r in xlsx_rows(*parts['station'][0][:2]):
                la, ln = num(r['역위도']), num(r['역경도'])
                if not la or not (33 < la < 39 and 124 < ln < 132):
                    continue
                pts.append((la, ln))
                name = re.sub(r'\(.*', '', r['역사명']).strip()
                fac.append(['station', f'{name} ({r["노선명"].strip()})', round(la, 6), round(ln, 6), 1])
                names[self.dmap.find(la, ln)].add(name)        # 환승역은 노선마다 한 줄 → 이름으로 한 번만
            near = Nearest(pts)
            for k in keys:
                self.stat[k].update({'지하철역수': len(names.get(k, ())), '역까지거리_m': round(near.m(*self.dmap.center[k]))})
            self.stdout.write(f'지하철역 {len(pts):,}줄')
        if parts['bus']:
            seen, cnt = set(), defaultdict(int)
            for r in csv_rows(*parts['bus'][0][:2]):
                la, ln = num(r['위도']), num(r['경도'])
                if not la or not (33 < la < 39 and 124 < ln < 132):
                    continue
                k = (r['정류장명'], round(la, 4), round(ln, 4))   # 서울 · 경기 버스 시스템에 같은 정류장이 두 번 있음 (약 10m 안 · 같은 이름)
                if k in seen:
                    continue
                seen.add(k)
                cnt[self.dmap.find(la, ln)] += 1
                fac.append(['bus', r['정류장명'][:200], round(la, 6), round(ln, 6), 1])
            for k in keys:
                self.stat[k]['버스정류장'] = cnt.get(k, 0)
            self.stdout.write(f'버스정류장 {len(seen):,}곳')
        merge_facility(fac)

    # ---------- 청약 ----------
    def apply(self, parts):
        pick = lambda key, model: [{f: r.get(c) or None for c, f in model.COLS} | {'_r': r} for r in csv_rows(*parts[key][0][:2])]
        notices = [n for n in pick('notice', ApplyNotice) if n['_r']['대표공고'] == 'Y']     # 여러 사이트에 올라온 같은 공고는 대표만
        ids = {n['id'] for n in notices}
        places = [p for p in pick('place', ApplyPlace) if not p['notice_id'] or p['notice_id'] in ids]
        for p in places:
            la, ln = num(p['lat']), num(p['lng'])
            if la and p['spot'] in ('단지', '근처', '동네'):
                p['d_sido'], p['d_gu'], p['d_dong'] = self.dmap.find(la, ln) or (None, None, None)
            elif la and p['spot'] == '시군구' and (hit := self.dmap.find(la, ln)):
                p['d_sido'], p['d_gu'] = hit[:2]          # 시군구까지만 알려진 공고 → 화면에는 시군구 평균 점수
        pid = {p['id']: p for p in places}
        units = [u for u in pick('unit', ApplyUnit) if u['place_id'] in pid]
        with gzip.open(new_path('청약', 'json.gz'), 'wt', encoding='utf-8') as f:
            strip = lambda rows: [{k: v for k, v in r.items() if v is not None and k != '_r'} for r in rows]
            json.dump({'notice': strip(notices), 'place': strip(places), 'unit': strip(units)}, f, ensure_ascii=False)
        got = defaultdict(list)
        for u in units:
            p, a, rent = pid[u['place_id']], num(u['area']), num(u['rent'])
            if p['type'] in SAVE_TYPES and rent and (a is None or a <= ONE_ROOM):
                for s in ('전국', p['sido']):
                    got[s].append((rent, num(u['dep']) or 0))
        for s, v in got.items():
            self.save.setdefault(s, {}).update(pub=round(median(x[0] for x in v)), pubDep=round(median(x[1] for x in v)), pubN=len(v))
        self.stdout.write(f'청약 공고 {len(notices):,} · 위치 {len(places):,} · 주택형 {len(units):,}')
        return pid

    # ---------- 실거래가 ----------
    def deals(self, parts, places):
        book = AddressBook()
        for z, i, name in parts['geo']:
            if '서울' in name:
                continue
            self.stdout.write(f'주소 읽는 중 : {name}')
            for r in read_rows(z.open(i), name):
                if r['좌표확인필요'] or r['위도'] is None:
                    continue
                gu, d = clean(f"{r['시도']} {r['시군구']}"), r['상세정보']
                for a in {r['주소'], d.get('지번주소'), d.get('도로명주소')} - {None, ''}:
                    book.add(gu, a, round(r['위도'], 6), round(r['경도'], 6))
        # 청약 단지 주소 → 위치 (배지용. 단지 위치가 정확한 것만)
        apply_at = {}
        for p in places.values():
            if p['spot'] == '단지':
                k = book.key(clean(f"{p['sido']} {p['gu'] or ''}"), p['address'])
                if k:
                    apply_at.setdefault(k, p)
        group, where, dong_w, dong_j, market = {}, {}, defaultdict(list), defaultdict(list), defaultdict(list)
        for z, i, name in parts['deal']:
            kind, sale = TYPE[name.split('(')[0]], '매매' in name
            for r in csv_rows(z, i):
                area = num(r.get('전용면적(㎡)') or r.get('계약면적(㎡)') or r.get('연면적(㎡)'))
                if not area:
                    continue
                usual = area <= MAX_AREA and r.get('계약구분') != '갱신'        # 동네 시세에 쓰는 계약
                at = (clean(r['시군구']), '' if kind == '단독·다가구' else clean(r['번지']), clean(r['도로명']))
                if at not in where:
                    pt, spot = book.find(*at)
                    where[at] = (pt, spot, self.dmap.find(*pt) if pt else None)
                pt, spot, dong = where[at]
                if not dong:
                    continue
                label = f'{at[2]} 단독·다가구' if kind == '단독·다가구' else clean(r.get('단지명') or r.get('건물명')) or at[2] or at[1]
                g = group.setdefault((kind, *at, '' if kind == '단독·다가구' else label), {'name': label, 'pt': pt, 'spot': spot, 'dong': dong, 'w': [], 'j': [], 's': [], 'x': [], 'built': [], 'last': ''})
                g['last'] = max(g['last'], r['계약년월'])
                if r['건축년도'].isdigit():
                    g['built'].append(int(r['건축년도']))
                if sale:
                    g['x' if (r.get('해제사유발생일') or '-') != '-' else 's'].append((num(r['거래금액(만원)']) or 0, area))
                    continue
                dep, rent = num(r['보증금(만원)']) or 0, num(r['월세금(만원)']) or 0
                if rent == 0 and dep:
                    g['j'].append((dep, area))
                    if usual:
                        dong_j[dong].append(dep)
                elif rent:
                    g['w'].append((dep, rent, area))
                    if not usual or dep > rent * 240:
                        continue
                    dong_w[dong].append((dep, rent, area))
                    if area <= ONE_ROOM:
                        market['전국'].append((rent, dep))
                        market[at[0].split(' ')[0]].append((rent, dep))
        for s, v in market.items():
            self.save.setdefault(s, {}).update(rent=round(median(x[0] for x in v)), dep=round(median(x[1] for x in v)), n=len(v))
        rows, hits = [], 0
        mid = lambda ls, i: median(x[i] for x in ls) if ls else ''
        whole = lambda v: '' if v == '' else round(v)
        for (kind, area, lot, road, _), g in group.items():
            p = None
            if lot or re.search(r'\d$', road):
                gu, emd = book.split(area)
                p = next((apply_at[k] for k in (book.key(gu, f'{gu} {road}'), book.key(gu, f'{gu} {emd} {lot}')) if k in apply_at), None) if gu else None
            hits += bool(p)
            rows.append([kind, g['name'][:80], *g['dong'], f'{area} {lot}'.strip() if lot else f'{area} {road}'.strip(), *g['pt'], g['spot'], round(median(g['built'])) if g['built'] else '',
                         len(g['w']), whole(mid(g['w'], 0)), whole(mid(g['w'], 1)), mid(g['w'], 2) and round(mid(g['w'], 2), 1), len(g['j']), whole(mid(g['j'], 0)), mid(g['j'], 1) and round(mid(g['j'], 1), 1),
                         len(g['s']), whole(mid(g['s'], 0)), mid(g['s'], 1) and round(mid(g['s'], 1), 1), len(g['x']), whole(mid(g['x'], 0)), g['last'], p['type'] if p else '', p['id'] if p else ''])
        write_csv(new_path('실거래', 'csv.gz'), Deal.COLS, sorted(rows, key=lambda r: (r[2], r[3], r[4], r[1])))
        for r in self.base:
            k = (r['시도'], r['시군구'], r['행정동'])
            w, j = dong_w[k], dong_j[k]
            ok = len(w) >= MIN_DEAL
            self.stat[k].update({'월세중간값_만원': round(mid(w, 1), 1) if ok else None, '월세보증금평균_만원': round(mean(x[0] for x in w)) if ok else None,
                                 '제곱미터당월세_만원': round(median(x[1] / x[2] for x in w), 2) if ok else None, '전세중간값_만원': round(median(j)) if len(j) >= MIN_DEAL else None})
        out = Path(settings.BASE_DIR) / 'static' / 'json' / 'apply_save.json'
        if any('pub' in v for v in self.save.values()):
            out.write_text(json.dumps(self.save, ensure_ascii=False, indent=1), encoding='utf-8')
        self.stdout.write(f'실거래 건물 {len(rows):,}곳 (청약과 겹침 {hits:,}) · 월세 시세 있는 동 {sum(len(v) >= MIN_DEAL for v in dong_w.values()):,}곳 · 전세 {sum(len(v) >= MIN_DEAL for v in dong_j.values()):,}곳')
