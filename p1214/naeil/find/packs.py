# =====================================================================
# find/packs.py : data/ 의 작은 데이터 파일 읽기 · 합치기 (load_json · load_home · load_data 가 같이 씀)
#   동네데이터_날짜.json    행정동 하나 = 한 줄     시설위치_날짜.csv.gz    시설 한 곳 = 한 줄
#   실거래_날짜.csv.gz     건물 하나 = 한 줄       청약_날짜.json.gz       공고 · 위치 · 주택형
#   같은 종류가 여러 개면 날짜가 가장 최근인 파일만 씀 (예전 날짜 파일은 지워도 됨)
# =====================================================================
import csv
import gzip
import json
from datetime import date
from pathlib import Path
from django.conf import settings

DATA = Path(settings.BASE_DIR) / 'data'
FAC_HEAD = ['kind', '이름', '위도', '경도', '개수']


def latest(pattern):
    files = sorted(DATA.glob(pattern))
    return files[-1] if files else None


def new_path(name, ext):
    DATA.mkdir(exist_ok=True)
    return DATA / f'{name}_{date.today():%Y%m%d}.{ext}'


def merge_dong(rows):
    """rows 에 있는 열만 바꾸고, 다른 명령이 넣은 열은 그대로 둠"""
    old = latest('동네데이터_*.json')
    have = {r['행정동코드']: r for r in json.loads(old.read_text(encoding='utf-8'))} if old else {}
    out = [{**have.get(r['행정동코드'], {}), **r} for r in rows]
    with open(new_path('동네데이터', 'json'), 'w', encoding='utf-8') as f:
        f.write('[\n' + ',\n'.join(json.dumps(o, ensure_ascii=False) for o in out) + '\n]\n')


def merge_facility(rows):
    """rows 에 나온 종류만 바꾸고, 다른 종류는 그대로 둠.  rows : [kind, 이름, 위도, 경도, 개수]"""
    kinds, old, keep = {r[0] for r in rows}, latest('시설위치_*.csv.gz'), []
    if old:
        with gzip.open(old, 'rt', encoding='utf-8', newline='') as f:
            keep = [r for r in csv.reader(f) if r[0] not in kinds and r[0] != 'kind']
    write_csv(new_path('시설위치', 'csv.gz'), FAC_HEAD, sorted(keep + [[str(v) for v in r] for r in rows], key=lambda r: (r[0], r[2], r[3])))


def write_csv(path, head, rows):
    with gzip.open(path, 'wt', encoding='utf-8', newline='') as f:
        w = csv.writer(f)
        w.writerow(head)
        w.writerows(rows)
