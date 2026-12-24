# =====================================================================
# find/management/commands/load_json.py : 통합데이터.json 의 시설 위치를 DB(Facility)에 넣는 명령
# ---------------------------------------------------------------------
#  실행 :  python manage.py load_json                       (data/통합데이터.json 을 읽음)
#          python manage.py load_json --path "다른/경로/통합데이터.json"
#     → 아래 KIND_MAP 에 있는 종류만 골라 find_facility 표에 저장 (이미 있던 같은 kind 는 지우고 새로)
#  통합데이터.json 모양 : [ {대분류, 데이터종류, 시도, 시군구, 이름, 주소, 위도, 경도, 좌표확인필요, 상세정보: {...}}, ... ]
#     한 줄에 한 건씩 들어 있어서, 330MB 파일도 한 줄씩 읽으면 메모리를 적게 씀
#  넣는 기준
#     - [수정 2026-12-24] 전국 데이터 모두 (예전에는 서울특별시만 넣었음)
#     - 위도 · 경도가 없거나 '좌표확인필요' 가 Y 인 줄은 건너뜀 (지도에 엉뚱하게 찍히지 않게)
#     - 중복은 한 건만 : 종류 · 이름 · 좌표 · 개수가 같고, 원본 상세 항목도 '관리번호'만 빼고 모두 같은 줄
#       (원본 상가정보 · CCTV 에 같은 시설이 두 번 등록된 경우. 같은 위치라도 목적 · 설치연월이 다른 CCTV 는 따로 셈)
#  ★ 종류를 추가하려면 KIND_MAP 에 '데이터종류': 'kind' 한 줄 추가
#     kind 는 find/models.py 의 Facility.KINDS 에 있는 값이어야 함 (+ 화면 카드는 static/js/find.js 의 CATS)
#  ★ 경찰서 · 지구대 (kind = police)
#     통합데이터.json 의 '지구대·파출소' 는 주소만 있고 위도 · 경도가 없음
#     → 카카오 지도 주소 검색으로 좌표를 붙여 둔 data/지구대파출소_좌표.json (지금은 서울 242곳) 을 따로 읽어서 넣음
#       전국으로 넓히려면 이 파일에 같은 모양 {이름, 위도, 경도} 으로 다른 지역을 추가하면 됨
#       (원본 243곳 중 '양천 신월2지구대' 1곳은 주소 · 이름 모두 검색이 안 돼서 뺌)
#     경찰서만 다시 넣기 :  python manage.py load_json --police-only   (큰 JSON 을 안 읽어서 빠름)
# =====================================================================
import json
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from find.models import Facility

# JSON 의 '데이터종류'  →  Facility 의 kind
KIND_MAP = {
    'CCTV': 'cctv',
    '가로등': 'lamp', '보안등': 'lamp',
    '편의점': 'conv',
    '카페': 'cafe',
    '세탁소': 'laundry', '코인세탁': 'laundry',   # 예전 편의_세탁소.csv 처럼 세탁소 + 셀프 빨래방을 함께
    '약국': 'pharmacy',                          # 상가정보 약국 (서울시 '약국(운영시간)' 은 같은 약국이 겹쳐서 뺌)
    '미용실': 'hair',
}


POLICE_FILE = Path(settings.BASE_DIR) / 'data' / '지구대파출소_좌표.json'


def police_objs():
    """data/지구대파출소_좌표.json → Facility(kind='police') 목록 (파일이 없으면 빈 목록)"""
    if not POLICE_FILE.exists():
        return []
    rows = json.loads(POLICE_FILE.read_text(encoding='utf-8'))
    return [Facility(kind='police', name=r['이름'][:200], lat=r['위도'], lng=r['경도'], qty=1) for r in rows]


def read_rows(path):
    """통합데이터.json 을 한 건(dict)씩 돌려줌 (yield = 다 읽지 않고 하나씩 넘겨 주기)"""
    with open(path, encoding='utf-8') as f:
        for line in f:
            line = line.strip().rstrip(',')
            if line in ('', '[', ']'):
                continue
            yield json.loads(line)


class Command(BaseCommand):
    help = '통합데이터.json 의 CCTV · 가로등 · 보안등 · 편의점 · 카페 · 세탁소 · 약국 · 미용실 + 경찰서 · 지구대 위치를 Facility 표에 넣어요'

    def add_arguments(self, parser):
        parser.add_argument('--path', default=str(Path(settings.BASE_DIR) / 'data' / '통합데이터.json'),
                            help='통합데이터.json 위치 (기본 : data/통합데이터.json)')
        parser.add_argument('--police-only', action='store_true',
                            help='경찰서 · 지구대(data/지구대파출소_좌표.json)만 다시 넣기')

    @transaction.atomic      # 중간에 오류가 나면 기존 데이터를 그대로 둠
    def handle(self, *args, **options):
        if options['police_only']:
            objs = police_objs()
            if not objs:
                raise CommandError(f'{POLICE_FILE} 파일이 없어요')
            Facility.objects.filter(kind='police').delete()
            Facility.objects.bulk_create(objs)
            self.stdout.write(self.style.SUCCESS(f'완료 : 경찰서 · 지구대 {len(objs):,}건 저장'))
            return

        path = Path(options['path'])
        if not path.exists():
            raise CommandError(f'{path} 파일이 없어요. --path 로 위치를 알려 주세요')

        # 전국은 수백만 건이라 한꺼번에 들고 있지 않고 5,000건씩 나눠서 저장 (메모리 절약)
        objs, skip, dup = [], 0, 0
        count, sidos = {}, {}   # 종류별 건수, 시도별 건수
        seen = set()   # 이미 넣은 줄의 '지문' (hash = 긴 내용을 숫자 하나로 줄인 값)
        for row in read_rows(path):
            kind = KIND_MAP.get(row.get('데이터종류'))
            if not kind:
                continue
            try:
                la, ln = float(row.get('위도')), float(row.get('경도'))
            except (TypeError, ValueError):
                la = ln = 0
            if not (33 < la < 39 and 124 < ln < 132) or row.get('좌표확인필요'):   # 좌표가 없거나 한국 밖이면 건너뜀
                skip += 1
                continue
            qty = 1
            if kind == 'cctv':   # CCTV 는 한 위치에 카메라가 여러 대 → 개수(qty)에 카메라 대수
                try:
                    qty = max(int(float(row.get('상세정보', {}).get('카메라대수', 1))), 1)
                except (TypeError, ValueError):
                    pass
            name = row.get('이름') or row.get('주소') or ''
            detail = {k: v for k, v in row.get('상세정보', {}).items() if k != '관리번호'}
            key = hash((row['데이터종류'], name, la, ln, qty, json.dumps(detail, sort_keys=True, ensure_ascii=False)))
            if key in seen:   # 똑같은 줄이 또 나오면 건너뜀
                dup += 1
                continue
            seen.add(key)
            if kind not in count:   # 이 종류가 처음 나오면 예전 데이터를 지움 = DELETE FROM find_facility WHERE kind = ...
                Facility.objects.filter(kind=kind).delete()
                count[kind] = 0
            count[kind] += 1
            sido = row.get('시도') or '시도 없음'
            sidos[sido] = sidos.get(sido, 0) + 1
            objs.append(Facility(kind=kind, name=name[:200], lat=la, lng=ln, qty=qty))
            if len(objs) >= 5000:
                Facility.objects.bulk_create(objs, batch_size=2000)
                objs = []
        Facility.objects.bulk_create(objs, batch_size=2000)

        police = police_objs()   # 경찰서 · 지구대는 좌표 파일에서 따로
        if police:
            Facility.objects.filter(kind='police').delete()
            Facility.objects.bulk_create(police, batch_size=2000)
            count['police'] = len(police)

        for k in sorted(count):
            self.stdout.write(f'{k} : {count[k]:,}건')
        self.stdout.write('시도별 : ' + ' · '.join(f'{k} {v:,}' for k, v in sorted(sidos.items())))   # 빠진 지역이 없는지 확인용
        self.stdout.write(self.style.SUCCESS(f'완료 : 시설 {sum(count.values()):,}건 저장 / 좌표 없음 · 이상 {skip:,}건 · 중복 {dup:,}건 건너뜀'))
