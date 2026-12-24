# find/importers.py : CSV · JSON 넣기 명령(load_dong · count_dong · load_listing · load_facility)이 같이 쓰는 도우미
import csv
import json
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
    raise CommandError(f'{path} : 글자 형식을 알 수 없어요. UTF-8 로 저장해 주세요 (엑셀은 "CSV UTF-8")')


def is_json(path):
    return Path(path).suffix.lower() in ('.json', '.jsonl')


def _text(v, where):
    """JSON 값 → CSV 에서 읽은 것과 같은 글자.  null · NaN → '' / true · false → Y · N / 1111051500.0 → '1111051500'"""
    if v is None or v != v:                       # v != v 가 참인 값은 NaN 뿐
        return ''
    if isinstance(v, bool):
        return 'Y' if v else 'N'
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    if isinstance(v, (dict, list)):
        raise CommandError(f'{where} : 값 안에 또 묶음이 들어 있어요 (중첩). 한 칸에 값 하나만 넣어 주세요')
    return str(v)


def read_json(path):
    """JSON → CSV 와 같은 모양 [{열: 글자}, …].  아래 세 가지 모양을 모두 읽음
         [ {…}, {…} ]                        pandas : df.to_json(경로, orient='records', force_ascii=False)
         한 줄에 {…} 하나씩 (.jsonl)          pandas : orient='records', lines=True
         { "편의점": {"0": 12, "1": 3}, … }   pandas : df.to_json(경로)  (옵션을 안 준 기본 모양)
    """
    text = Path(path).read_text(encoding=_encoding(path))
    try:
        data = json.loads(text)
    except json.JSONDecodeError as e:
        try:
            data = [json.loads(line) for line in text.splitlines() if line.strip()]
        except json.JSONDecodeError:
            raise CommandError(f'{path} : JSON 모양이 깨졌어요 ({e.lineno}번째 줄 근처)')
    if isinstance(data, dict):
        cols = list(data.values())
        if cols and all(isinstance(c, dict) for c in cols):           # 열 → 줄 번호 → 값  (pandas 기본)
            data = [{k: c.get(i) for k, c in data.items()} for i in dict.fromkeys(i for c in cols for i in c)]
        else:
            data = [data]
    if not isinstance(data, list) or not all(isinstance(r, dict) for r in data):
        raise CommandError(f'{path} : [ {{"열이름": 값, …}}, … ] 모양이어야 해요')
    head = list(dict.fromkeys(k for r in data for k in r))            # 어떤 줄에만 있는 열도 빠짐없이 (없으면 빈 칸)
    return [{k: _text(r.get(k), f'{i}번째 데이터 {k}') for k in head} for i, r in enumerate(data, 1)]


def iter_csv(path):
    """CSV 를 한 줄(dict)씩 돌려줌 → 큰 파일도 메모리를 적게 씀.  .json 이면 JSON 으로 읽음"""
    if not Path(path).exists():
        raise CommandError(f'{path} 파일이 없어요')
    if is_json(path):
        yield from read_json(path)
        return
    with open(path, encoding=_encoding(path), newline='') as f:
        yield from csv.DictReader(f)


def read_csv(path):
    rows = list(iter_csv(path))
    if not rows:
        raise CommandError(f'{path} 에 데이터가 없어요')
    return rows


def numbered(path, rows):
    """(어디인지 알려 줄 말, 줄) : CSV 는 엑셀 줄 번호(제목이 1번째), JSON 은 몇 번째 데이터인지"""
    js = is_json(path)
    for i, r in enumerate(rows, 1 if js else 2):
        yield (f'{i}번째 데이터' if js else f'{i}번째 줄'), r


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
