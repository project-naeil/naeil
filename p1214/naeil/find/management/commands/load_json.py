# =====================================================================
# load_json : 팀에서 만든 통합데이터(JSON 또는 zip) → 작은 파일 2개 + DB
# ---------------------------------------------------------------------
#  실행 (zip 을 풀 필요 없음)
#     python manage.py load_json "C:\경로\안전_통합데이터_전국.zip" "C:\경로\편의_통합데이터_전국.zip"
#  하는 일
#     1) 필요한 종류만 골라 data/ 에 작은 파일 2개를 만듦
#          시설위치_날짜.csv.gz    시설 한 곳 = 한 줄 (kind, 이름, 위도, 경도, 개수)
#          동네데이터_날짜.json    행정동 하나 = 한 줄 (data_template/동네데이터_양식.csv 와 같은 열)
#     2) load_data 로 그 파일을 DB 에 넣음   ★ 팀원은 이 작은 파일만 있으면 됨 (start.bat 이 알아서 넣음)
#  읽는 파일 : 이름에 '서울' 이 든 JSON (전국 파일에 이미 포함) 과 '나머지상가' (쓰는 종류가 없음) 는 건너뜀
#  넣는 기준
#     - 위도 · 경도가 없거나 한국 밖인 줄, '좌표확인필요' 가 Y 인 줄은 뺌
#       단 지구대 · 경찰서는 Y 도 넣음 (같은 길의 옆 건물 좌표. 빼면 '가장 가까운 지구대' 가 다른 동네 것으로 바뀜)
#     - 가게는 상가정보(상가업소번호가 있는 줄)와 건강보험심사평가원 자료만. 안전 파일의 인허가 가게 목록은 같은 가게가 겹쳐서 뺌
#     - 똑같은 줄은 한 번만
#     - 자료가 거의 없는 시군구는 0 이 아니라 빈 칸 (MIN_PER_DONG)
#  ★ 종류를 추가하려면 FACILITY 나 DONG_ONLY 에 한 줄 추가 (FACILITY 의 kind 는 find/models.py 의 Facility.KINDS 에 있어야 함)
# =====================================================================
import csv
import gzip
import io
import json
import zipfile
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from find.geo import DongMap, Nearest
from find.importers import TEMPLATE, DongFinder, read_csv

# '데이터종류' → 지도에 찍을 종류 (Facility.kind)
FACILITY = {
    'CCTV': 'cctv', '가로등': 'lamp', '보안등': 'lamp', '지구대·파출소': 'police', '경찰서': 'police',
    '편의점': 'conv', '카페': 'cafe', '세탁소': 'laundry', '코인세탁': 'laundry', '약국': 'pharmacy',
    '미용실': 'hair', '네일샵': 'nail',
}
CLINICS = ['의원', '내과/소아과 의원', '외과 의원', '신경/정신과 의원', '피부/비뇨기과 의원', '안과 의원', '이비인후과 의원', '산부인과 의원', '성형외과 의원',
           '방사선 진단/병리 검사 의원', '기타 의원', '치과의원', '한의원', '일반병원', '종합병원', '상급종합병원', '치과병원', '한방병원', '요양병원', '정신병원', '보건의료원']
# 동별 개수에만 쓰는 종류
DONG_ONLY = {'헬스장': 'gym', '도시공원': 'park', '동물병원': 'vet', '애완동물/애완용품 소매업': 'petshop', '지하철역': 'station', **{c: 'hospital' for c in CLINICS}}
# 종류 → 동네 표의 열 이름
COLUMN = {'cctv': 'CCTV', 'lamp': '가로등_보안등', 'conv': '편의점', 'cafe': '카페', 'laundry': '세탁소', 'hair': '미용실', 'nail': '네일샵',
          'hospital': '병원_의원', 'gym': '헬스장', 'park': '공원', 'vet': '동물병원', 'petshop': '펫샵', 'station': '지하철역수'}
SHOPS = {'conv', 'cafe', 'laundry', 'pharmacy', 'hair', 'nail', 'gym', 'vet', 'petshop', 'hospital'}
QTY = {'cctv': '카메라대수', 'lamp': '설치개수'}          # 한 줄에 여러 개가 있는 종류
# 시군구 안 동 하나당 평균이 이보다 적으면 '그 시군구 자료가 아직 없음' 으로 보고 비움 ★ 자료를 채우면 저절로 나옴
MIN_PER_DONG = {'cctv': 10, 'lamp': 20, 'park': 0.01}


def json_files(path):
    """(이름, 여는 함수) : zip 이면 안의 JSON 들, 아니면 그 파일"""
    if path.suffix.lower() == '.zip':
        z = zipfile.ZipFile(path)
        for i in z.infolist():
            if i.filename.lower().endswith('.json') and '서울' not in i.filename and '나머지상가' not in i.filename:
                yield i.filename, lambda i=i: z.open(i)
    else:
        yield path.name, lambda: open(path, 'rb')


def read_rows(f, name):
    """한 줄에 한 건씩 → 1GB 파일도 메모리를 적게 씀"""
    for n, line in enumerate(io.TextIOWrapper(f, encoding='utf-8-sig'), 1):
        line = line.strip().rstrip(',')
        if line and line not in '[]':
            try:
                yield json.loads(line)
            except json.JSONDecodeError:
                raise CommandError(f'{name} {n}번째 줄 : JSON 모양이 깨졌어요 (한 줄에 한 건씩 있어야 해요)')


class Command(BaseCommand):
    help = '통합데이터 JSON · zip 을 읽어 시설 위치와 동네별 개수를 DB 에 넣어요'

    def add_arguments(self, parser):
        parser.add_argument('paths', nargs='+', help='통합데이터 .json 또는 .zip (여러 개)')

    def handle(self, *args, **opt):
        paths = [Path(p) for p in opt['paths']]
        for p in paths:
            if not p.exists():
                raise CommandError(f'{p} 파일이 없어요')
        base = read_csv(TEMPLATE)
        key = lambda r: (r['시도'], r['시군구'], r['행정동'])
        finder, dmap = DongFinder(base), DongMap()
        rows, used, seen, names = [], Counter(), set(), set()
        skip, dup, nodong = Counter(), Counter(), Counter()
        total = defaultdict(Counter)          # 종류 → {동: 개수}
        boxes, stations = [], []              # 지구대 · 파출소, 지하철역 좌표
        for p in paths:
            for name, op in json_files(p):
                self.stdout.write(f'읽는 중 : {name}')
                for r in read_rows(op(), name):
                    t = r.get('데이터종류')
                    k = FACILITY.get(t) or DONG_ONLY.get(t)
                    if not k:
                        continue
                    d = r.get('상세정보') or {}
                    if k in SHOPS and not d.get('상가업소번호') and '건강보험심사평가원' not in (d.get('출처') or ''):
                        continue
                    try:
                        la, ln = float(r['위도']), float(r['경도'])
                    except (KeyError, TypeError, ValueError):
                        la = ln = 0
                    if not (33 < la < 39 and 124 < ln < 132) or (r.get('좌표확인필요') and k != 'police'):
                        skip[k] += 1
                        continue
                    mark = hash((t, r.get('이름'), la, ln, json.dumps({a: b for a, b in d.items() if a != '관리번호'}, sort_keys=True, ensure_ascii=False)))
                    if mark in seen:
                        dup[k] += 1
                        continue
                    seen.add(mark)
                    try:
                        qty = max(int(float(d.get(QTY[k]) or 1)), 1) if k in QTY else 1
                    except ValueError:
                        qty = 1
                    if t == '지구대·파출소':
                        boxes.append((la, ln))
                    hit = finder.find({'행정동코드': d['행정동코드'], '시도명': r.get('시도') or '', '시군구명': r.get('시군구') or '', '행정동명': ''}) if d.get('행정동코드') else None
                    dong = key(hit) if hit else dmap.find(la, ln)
                    if k == 'station':        # 환승역은 노선마다 한 줄 → 동 안에서 이름이 같으면 한 역
                        stations.append((la, ln))
                        if (dong, r['이름']) in names:
                            continue
                        names.add((dong, r['이름']))
                    if dong:
                        total[k][dong] += qty
                    else:
                        nodong[k] += 1
                    used[k] += 1
                    if t in FACILITY:
                        # CCTV · 가로등 이름은 주소라 화면에 안 씀 → 비워서 파일을 작게
                        rows.append((k, '' if k in QTY else (r.get('이름') or '')[:200], round(la, 6), round(ln, 6), qty, dong))
        if not used:
            raise CommandError('쓸 수 있는 데이터가 없어요. 파일을 확인해 주세요')

        # 자료가 거의 없는 시군구 찾기
        dongs, gus = [key(r) for r in base], Counter(key(r)[:2] for r in base)
        blank = {}
        for k, least in MIN_PER_DONG.items():
            s = Counter()
            for dong, n in total[k].items():
                s[dong[:2]] += n
            blank[k] = {g for g, n in gus.items() if s[g] / n < least} if k in used else set()
        rows = [r for r in rows if not (r[5] and r[5][:2] in blank.get(r[0], ()))]

        near_box, near_st = Nearest(boxes), Nearest(stations)
        out = []
        for r, dong in zip(base, dongs):
            o = {'행정동코드': r['행정동코드'], '시도': dong[0], '시군구': dong[1], '행정동': dong[2], '면적_km2': float(r['면적_km2'])}
            for k, col in COLUMN.items():
                if k in used:
                    # CCTV · 가로등이 하나도 없는 동은 0 이 아니라 자료 없음으로 봄
                    n = total[k][dong]
                    o[col] = None if dong[:2] in blank.get(k, ()) or (k in QTY and not n) else n
            if boxes:
                o['지구대거리_m'] = round(near_box.m(*dmap.center[dong]))
            if stations:
                o['역까지거리_m'] = round(near_st.m(*dmap.center[dong]))
            out.append(o)

        folder, day = Path(settings.BASE_DIR) / 'data', f'{date.today():%Y%m%d}'
        folder.mkdir(exist_ok=True)
        with gzip.open(folder / f'시설위치_{day}.csv.gz', 'wt', encoding='utf-8', newline='') as f:
            w = csv.writer(f)
            w.writerow(['kind', '이름', '위도', '경도', '개수'])
            w.writerows(r[:5] for r in sorted(rows, key=lambda r: (r[0], r[2], r[3])))
        with open(folder / f'동네데이터_{day}.json', 'w', encoding='utf-8') as f:
            f.write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False) for o in out) + '\n]\n')

        for k in sorted(used):
            self.stdout.write(f'{k:9} 사용 {used[k]:>8,} / 좌표 없음 · 확인 필요 {skip[k]:,} / 중복 {dup[k]:,} / 경계 밖 {nodong[k]:,}')
        for k, g in blank.items():
            if g:
                self.stdout.write(self.style.WARNING(f'{COLUMN[k]} 자료가 부족해 비운 시군구 {len(g)}곳 : ' + ', '.join(' '.join(x) for x in sorted(g)[:12]) + (' …' if len(g) > 12 else '')))
        call_command('load_data', stdout=self.stdout)
