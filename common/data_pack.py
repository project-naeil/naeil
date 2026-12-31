# =====================================================================
# common/data_pack.py : data 폴더의 CSV · JSON → 브라우저가 읽는 파일 하나로 묶기
# ---------------------------------------------------------------------
#  ★ data 폴더의 파일을 같은 이름 · 같은 열로 바꿔 넣고 새로고침하면 끝 (명령어 필요 없음)
#    묶은 파일은 .cache/ 에 저장되고 깃허브에는 올라가지 않음
#  화면에서 읽는 곳 : common/static/common/js/core.js 의 load()
# =====================================================================
import csv
import gzip
import hashlib
import json
import os
import threading
from pathlib import Path
from django.conf import settings

DATA = Path(settings.BASE_DIR) / 'data'
CACHE = Path(settings.BASE_DIR) / '.cache'
LOCK = threading.Lock()

# 화면에서 쓰는 순서 (순서를 바꾸면 core.js 의 MK · SK · FK · DK 도 같이)
DONG_NUM = ['CCTV_대수', '지구대까지_m', '편의점', '카페', '세탁소', '병원_의원', '헬스장', '공원', '동물병원', '지하철역까지_m', '버스정류장', '월세중간값_만원', '월세보증금평균_만원', '제곱미터당월세_만원']
DONG_SCORE = ['점수_안전', '점수_편의', '점수_교통', '점수_자기관리', '점수_반려동물', '점수_종합']
NEAR_CNT = ['CCTV_500m', '편의점_500m', '카페_500m', '세탁소_500m', '약국_500m', '버스정류장_500m']
NEAR_M = ['지구대까지_m', '편의점까지_m', '카페까지_m', '세탁소까지_m', '약국까지_m']
KINDS, SPOTS = ['단독·다가구', '빌라', '아파트', '오피스텔'], ['정확', '근처', '길', '동']
APPLY = {'공고번호': 'id', '제목': 't', '주택유형': 'ty', '기관': 'ag', '위치': 'w', '시도': 'sido', '시군구': 'gu', '세대수': 'h', '면적': 'ar', '임대료': 'rent', '최저월세_만원': 'rm', '보증금': 'dep', '분양가': 'pr',
         '대상': 'who', '접수마감': 'end', '접수시작': 'start', '공고주소': 'url', '위도': 'la', '경도': 'lo', '단지수': 'np'}


class DataError(Exception):
    """data 폴더의 파일에 문제가 있을 때"""


def read(path):
    """CSV 한 파일 → dict 목록 (엑셀에서 저장한 cp949 도 읽음)"""
    if not path.exists():
        raise DataError(f'data 폴더에 {path.name} 파일이 없어요')
    for enc in ('utf-8-sig', 'cp949'):
        try:
            with open(path, encoding=enc, newline='') as f:
                return list(csv.DictReader(f))
        except UnicodeDecodeError:
            continue
    raise DataError(f'{path.name} 의 글자를 읽지 못했어요. UTF-8 로 저장해 주세요')


def read_json(name):
    try:
        return json.loads((DATA / name).read_text(encoding='utf-8-sig'))
    except FileNotFoundError:
        raise DataError(f'data 폴더에 {name} 파일이 없어요')
    except ValueError as e:
        raise DataError(f'{name} 의 형식이 잘못됐어요 ({e})')


def num(v):
    """'' → None (자료 없음), '12' → 12, '2.93' → 2.93"""
    if v is None or v == '':
        return None
    f = float(v)
    return int(f) if f.is_integer() else f


def build():
    """data 폴더 전체를 읽어서 하나로 묶기"""
    name = '01_동네.csv'
    try:
        rows = read(DATA / name)
        dongs = [[r['시도'], r['시군구'], r['행정동'], float(r['위도']), float(r['경도']), [num(r[k]) for k in DONG_NUM], [num(r[k]) for k in DONG_SCORE]] for r in rows]
        where = {(d[0], d[1], d[2]): i for i, d in enumerate(dongs)}

        homes, files = [], sorted((DATA / '02_실거래건물').glob('*.csv'))
        if not files:
            raise DataError('data/02_실거래건물 폴더에 CSV 파일이 없어요')
        for path in files:
            name = '02_실거래건물/' + path.name
            homes += [(where[k], r) for r in read(path) if (k := (r['시도'], r['시군구'], r['행정동'])) in where]
        homes.sort(key=lambda x: x[0])           # 동네 순서로 (같은 동네 안에서는 파일의 줄 순서 그대로)
        R = [r for _, r in homes]
        n0 = lambda k: [num(r[k]) or 0 for r in R]
        deals = {
            'd': [i for i, _ in homes], 't': [KINDS.index(r['건물종류']) for r in R], 'n': [r['건물이름'] for r in R], 'a': [r['주소'] for r in R],
            'la': [round(float(r['위도']) * 1e5) for r in R], 'lo': [round(float(r['경도']) * 1e5) for r in R], 's': [SPOTS.index(r['위치정확도']) for r in R], 'b': n0('준공년도'),
            'wn': n0('월세_계약수'), 'wd': n0('월세_보증금_만원'), 'wr': n0('월세_만원'), 'wa': n0('월세_면적'), 'jn': n0('전세_계약수'), 'jd': n0('전세금_만원'), 'ja': n0('전세_면적'),
            'sn': n0('매매_계약수'), 'sp': n0('매매가_만원'), 'sa': n0('매매_면적'), 'l': [max(0, (num(r['마지막계약월']) or 202500) - 202500) for r in R],
            'f': [n0(k) for k in NEAR_CNT], 'p': [[9999 if (v := num(r[k])) is None else v for r in R] for k in NEAR_M],
        }

        name = '03_중개사.csv'
        brokers = [[] for _ in dongs]
        for r in read(DATA / name):
            i = where.get((r['시도'], r['시군구'], r['행정동']))
            if i is not None:
                brokers[i].append([r['중개사무소'], r['주소'], float(r['위도']), float(r['경도'])])

        name = '04_청약공고.json'
        apply = [{APPLY[k]: v for k, v in a.items() if k in APPLY} for a in read_json(name)]

        name = '05_지하철역.csv'
        rows = read(DATA / name)
        lines = list(dict.fromkeys(r['노선'] for r in rows))
        no = {r['번호']: i for i, r in enumerate(rows)}
        stations = {'lines': lines, 'st': [[r['역이름'], float(r['위도']), float(r['경도']), lines.index(r['노선'])] for r in rows]}
        name = '06_지하철연결.csv'
        stations['edges'] = [[no[r['역번호1']], no[r['역번호2']]] for r in read(DATA / name)]

        name = '07_학교_회사.csv'
        places = [[r['이름'], 'student' if r['종류'] == '학교' else 'worker', r['시도'], float(r['위도']), float(r['경도']), r['다른이름']] for r in read(DATA / name)]

        name = '08_지도경계.json'
        geo = read_json(name)
        name = '09_점수기준.json'
        base = read_json(name)
        return {'dongs': dongs, 'deals': deals, 'bk': brokers, 'apply': apply, 'places': places, 'gu': geo['시군구'], 'sd': geo['시도'], 'dg': geo['행정동'],
                'an': {'MODEL': base['적정월세_계산식'], 'REF': base['시도별_시설순위'], 'STATIONS': stations}}
    except KeyError as e:
        raise DataError(f'{name} 에 {e} 열이 없거나 값이 맞지 않아요. 열 이름을 확인해 주세요')
    except (ValueError, TypeError) as e:
        raise DataError(f'{name} 에 숫자가 아니거나 정해진 값이 아닌 칸이 있어요 ({e})')


def ready():
    """묶은 파일의 위치와 표시(바뀌었는지 확인용)를 돌려줌. data 폴더가 바뀌었으면 새로 묶음"""
    files = sorted(p for p in DATA.rglob('*') if p.suffix in ('.csv', '.json')) + [Path(__file__)]
    sign = hashlib.md5('|'.join(f'{p.name}:{p.stat().st_size}:{p.stat().st_mtime_ns}' for p in files).encode()).hexdigest()[:16]
    path = CACHE / f'naeil_{sign}.json.gz'
    with LOCK:                                   # 두 사람이 동시에 열어도 한 번만 묶음
        if not path.exists():
            raw = json.dumps(build(), ensure_ascii=False, separators=(',', ':')).encode()
            CACHE.mkdir(exist_ok=True)
            tmp = path.with_suffix('.tmp')
            tmp.write_bytes(gzip.compress(raw, 6))
            for old in CACHE.glob('naeil_*.json.gz'):
                try:
                    old.unlink()
                except OSError:                  # 윈도우에서 다른 창이 아직 읽는 중이면 그대로 둠
                    pass
            os.replace(tmp, path)
    return path, f'"{sign}"'
