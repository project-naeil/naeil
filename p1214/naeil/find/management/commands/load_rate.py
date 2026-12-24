# =====================================================================
# load_rate : 지난 청약 경쟁률 CSV 2개 → data/청약경쟁률_날짜.json   [추가 2026-12-24]
#   python manage.py load_rate "07_청년임대_경쟁률_20261224.csv" "08_APT_분양_경쟁률_1순위_20261224.csv"
#   시도 · 시군구별로 신청자 수와 모집 수를 더해 둠 → 청약 확률 = 모집 ÷ 신청 (find/apply.py 의 chance)
#   분양은 SINCE 년 이후 공고만 (청약 경기가 해마다 크게 달라서)
# =====================================================================
import json
import re
from collections import defaultdict
from django.core.management.base import BaseCommand
from find.importers import iter_csv
from find.packs import new_path

SINCE = '2023'
KIND = {'청년매입임대': '청년 매입임대', '신혼·신생아매입임대': '신혼 매입임대', '신혼·신생아매입임대Ⅱ(전세형)': '신혼 매입임대', '아파트': '행복주택'}
SIDO = {'서울': '서울특별시', '부산': '부산광역시', '대구': '대구광역시', '인천': '인천광역시', '광주': '전남광주통합특별시', '대전': '대전광역시', '울산': '울산광역시', '세종': '세종특별자치시', '경기': '경기도', '강원': '강원특별자치도',
        '충북': '충청북도', '충남': '충청남도', '전북': '전북특별자치도', '전남': '전남광주통합특별시', '경북': '경상북도', '경남': '경상남도', '제주': '제주특별자치도'}


def num(v):
    try:
        return float((v or '').replace(',', ''))
    except ValueError:
        return None


class Command(BaseCommand):
    help = '지난 청약 경쟁률을 지역별로 모아 data/ 에 저장해요'

    def add_arguments(self, parser):
        parser.add_argument('paths', nargs='+')

    def handle(self, *args, **opt):
        got = defaultdict(lambda: [0, 0, 0, '9999', '0'])          # (종류, 시도, 시군구) → 모집, 신청, 건수, 처음 해, 마지막 해
        for path in opt['paths']:
            for r in iter_csv(path):
                if '주택관리번호' in r:
                    kind, homes, apps, day = '분양', num(r['공급세대수']), num(r['순위1_접수건수']), r['모집공고일']
                    at = r['공급위치'].split()
                    sido = SIDO.get(r['공급지역명'], '')
                    if day < SINCE or len(at) < 2:
                        continue
                    at = at[1:]
                else:
                    kind, homes, apps, day = KIND.get(r['주택유형']), num(r['공급호수']), num(r['신청자수_합계']), r['공고일자']
                    at = (r['지역'] or ('충청남도' if '충남' in r['출처'] else '')).split()
                    if kind == '행복주택' and '행복주택' not in r['출처'] or not at:
                        continue
                    sido, at = SIDO.get(at[0], at[0]), at[1:]
                if not kind or not homes or apps is None or not sido:
                    continue
                gu = ' '.join(at[:2]) if len(at) > 1 and at[0].endswith('시') and re.fullmatch(r'\S+구', at[1]) else at[0] if at and re.fullmatch(r'\S+[시군구]', at[0]) else ''
                for k in {(kind, sido, gu), (kind, sido, gu.split(' ')[0]), (kind, sido, '')}:
                    g = got[k]
                    g[0] += homes; g[1] += apps; g[2] += 1; g[3] = min(g[3], day[:4]); g[4] = max(g[4], day[:4])
        rows = [[*k, *v] for k, v in sorted(got.items())]
        new_path('청약경쟁률', 'json').write_text(json.dumps(rows, ensure_ascii=False), encoding='utf-8')
        self.stdout.write(self.style.SUCCESS(f'완료 : {len(rows):,}줄'))
