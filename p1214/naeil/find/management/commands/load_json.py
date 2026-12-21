# =====================================================================
# find/management/commands/load_json.py : 통합데이터.json 의 시설 위치를 DB(Facility)에 넣는 명령
# ---------------------------------------------------------------------
#  실행 :  python manage.py load_json                       (data/통합데이터.json 을 읽음)
#          python manage.py load_json --path "다른/경로/통합데이터.json"
#     → 아래 KIND_MAP 에 있는 종류만 골라 find_facility 표에 저장 (이미 있던 같은 kind 는 지우고 새로)
#  통합데이터.json 모양 : [ {대분류, 데이터종류, 시도, 시군구, 이름, 주소, 위도, 경도, 좌표확인필요, 상세정보: {...}}, ... ]
#     한 줄에 한 건씩 들어 있어서, 330MB 파일도 한 줄씩 읽으면 메모리를 적게 씀
#  넣는 기준
#     - 서울특별시 데이터만 (맞춤매물 지도가 서울만 다룸)
#     - 위도 · 경도가 없거나 '좌표확인필요' 가 Y 인 줄은 건너뜀 (지도에 엉뚱하게 찍히지 않게)
#     - 중복은 한 건만 : 종류 · 이름 · 좌표 · 개수가 같고, 원본 상세 항목도 '관리번호'만 빼고 모두 같은 줄
#       (원본 상가정보 · CCTV 에 같은 시설이 두 번 등록된 경우. 같은 위치라도 목적 · 설치연월이 다른 CCTV 는 따로 셈)
#  ★ 종류를 추가하려면 KIND_MAP 에 '데이터종류': 'kind' 한 줄 추가
#     kind 는 find/models.py 의 Facility.KINDS 에 있는 값이어야 함 (+ 화면 카드는 static/js/find.js 의 CATS)
#  ★ 경찰서 · 지구대 (kind = police)
#     통합데이터.json 의 '지구대·파출소' 는 주소만 있고 위도 · 경도가 없음
#     → 카카오 지도 주소 검색으로 좌표를 붙여 둔 data/지구대파출소_좌표.json (서울 242곳) 을 따로 읽어서 넣음
#       (원본 243곳 중 '양천 신월2지구대' 1곳은 주소 · 이름 모두 검색이 안 돼서 뺌)
#     경찰서만 다시 넣기 :  python manage.py load_json --police-only   (큰 JSON 을 안 읽어서 빠름)
# =====================================================================
import json
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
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

        objs, skip, dup = [], 0, 0
        seen = set()   # 이미 넣은 줄의 '지문' (set : 같은 값은 한 번만 들어가는 묶음)
        for row in read_rows(path):
            kind = KIND_MAP.get(row.get('데이터종류'))
            if not kind or row.get('시도') != '서울특별시':
                continue
            la, ln = row.get('위도'), row.get('경도')
            if la is None or ln is None or row.get('좌표확인필요'):
                skip += 1
                continue
            qty = 1
            if kind == 'cctv':   # CCTV 는 한 위치에 카메라가 여러 대 → 개수(qty)에 카메라 대수
                try:
                    qty = max(int(float(row.get('상세정보', {}).get('카메라대수', 1))), 1)
                except ValueError:
                    pass
            name = row.get('이름') or row.get('주소') or ''
            detail = {k: v for k, v in row.get('상세정보', {}).items() if k != '관리번호'}
            key = (row['데이터종류'], name, la, ln, qty, json.dumps(detail, sort_keys=True, ensure_ascii=False))
            if key in seen:   # 똑같은 줄이 또 나오면 건너뜀
                dup += 1
                continue
            seen.add(key)
            objs.append(Facility(kind=kind, name=name[:200], lat=la, lng=ln, qty=qty))
        objs += police_objs()   # 경찰서 · 지구대는 좌표 파일에서 따로

        kinds = sorted({o.kind for o in objs})
        Facility.objects.filter(kind__in=kinds).delete()   # = DELETE FROM find_facility WHERE kind IN (...)
        Facility.objects.bulk_create(objs, batch_size=2000)
        for k in kinds:
            self.stdout.write(f'{k} : {sum(o.kind == k for o in objs):,}건')
        self.stdout.write(self.style.SUCCESS(f'완료 : 시설 {len(objs):,}건 저장 / 좌표 없음 · 이상 {skip:,}건 · 중복 {dup:,}건 건너뜀'))
