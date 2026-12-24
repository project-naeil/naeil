# find/importers.py : CSV 넣기 명령(load_dong · count_dong · load_listing)이 같이 쓰는 도우미
import csv
import math
from pathlib import Path
from django.conf import settings
from django.core.management.base import CommandError

TEMPLATE = Path(settings.BASE_DIR) / 'data_template' / '동네데이터_양식.csv'   # 전국 행정동 목록 (이름 · 코드 · 면적)


def _encoding(path):
    """공공데이터 CSV 는 utf-8 또는 cp949(엑셀) → 앞에서부터 읽어 보고 맞는 쪽을 고름"""
    for enc in ('utf-8-sig', 'cp949'):
        try:
            with open(path, encoding=enc, newline='') as f:
                for _ in f:
                    pass
            return enc
        except UnicodeDecodeError:
            continue
    raise CommandError(f'{path} : 글자 형식을 알 수 없어요. 엑셀에서 "CSV UTF-8" 로 저장해 주세요')


def iter_csv(path):
    """CSV 를 한 줄(dict)씩 돌려줌 → 큰 파일도 메모리를 적게 씀"""
    if not Path(path).exists():
        raise CommandError(f'{path} 파일이 없어요')
    with open(path, encoding=_encoding(path), newline='') as f:
        yield from csv.DictReader(f)


def read_csv(path):
    rows = list(iter_csv(path))
    if not rows:
        raise CommandError(f'{path} 에 데이터가 없어요')
    return rows


def to_number(v, where=''):
    """'1,234' → 1234.0 / 빈 칸 → None / 글자면 어느 줄인지 알려 주고 멈춤"""
    v = (v or '').strip().replace(',', '')
    if not v:
        return None
    try:
        n = float(v)
    except ValueError:
        n = math.nan
    if not math.isfinite(n):
        raise CommandError(f'{where} : 숫자가 아니에요 ({v!r})')
    return n


# =====================================================================
# 상가정보의 행정동 → 우리 지도(2025년 4월 경계)의 행정동 찾기
#   1) 행정동코드가 같으면 그대로
#   2) 2026년에 행정구역이 바뀐 곳은 이름으로 (전남광주통합특별시 · 인천 서해구 등 · 화성시 일반구)
#   그래도 없으면 None (경계가 나온 뒤 새로 생기거나 합쳐진 동)
# =====================================================================
SIDO = {'강원': '강원', '전북': '전북', '전라북': '전북', '전라남': '전남', '충청북': '충북', '충청남': '충남', '경상북': '경북', '경상남': '경남'}
MOVED = {('인천', '서해구'): ['서구'], ('인천', '검단구'): ['서구'], ('인천', '제물포구'): ['중구', '동구'], ('인천', '영종구'): ['중구']}


def _clean(s):
    return ''.join(c for c in s if c.isalnum()).replace('제', '')


class DongFinder:
    def __init__(self, base):
        self.codes = {r['행정동코드'][:8]: r for r in base}
        self.names = {(r['시도'], r['시군구'], _clean(r['행정동'])): r for r in base}
        self.cache = {}

    def find(self, r):
        code = r['행정동코드'].strip()[:8]
        if code in self.codes:
            return self.codes[code]
        if code not in self.cache:
            self.cache[code] = self._by_name(r.get('시도명', ''), r.get('시군구명', '').strip(), _clean(r.get('행정동명', '')))
        return self.cache[code]

    def _by_name(self, sido, gu, dong):
        if sido.startswith('전남광주'):
            short = '광주' if gu in ('동구', '서구', '남구', '북구', '광산구') else '전남'
        else:
            short = SIDO.get(sido[:2]) or SIDO.get(sido[:3]) or sido[:2]
        gus = MOVED.get((short, gu)) or [gu, gu.split(' ')[0]]     # '화성시 동탄구' → '화성시'
        for g in gus:
            hit = self.names.get((short, g, dong))
            if hit:
                return hit
        return None
