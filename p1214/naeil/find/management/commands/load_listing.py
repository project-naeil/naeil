# =====================================================================
# load_listing : 전처리한 매물 CSV · JSON → DB(Listing)
#   python manage.py load_listing "data/매물.csv"            (이어서 추가 · .json 도 됨)
#   python manage.py load_listing "data/매물.csv" --clear    (기존 매물을 지우고 새로)
#   양식 : data_template/매물_양식.csv
# =====================================================================
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from find.importers import TEMPLATE, numbered, read_csv, to_number
from find.models import Listing

TEXT = [('시도', 'sido'), ('시군구', 'gu'), ('행정동', 'dong'), ('거래', 'kind'), ('방종류', 'room_type'), ('가까운역', 'station'), ('방향', 'direction'), ('옵션', 'options'), ('메모', 'note')]
NUM = [('보증금_만원', 'deposit', True), ('월세_만원', 'rent', False), ('관리비_만원', 'fee', False), ('면적_m2', 'area', True), ('층', 'floor', False), ('준공연도', 'built', True),
       ('역까지도보_분', 'walk', False), ('위도', 'lat', False), ('경도', 'lng', False), ('근저당_만원', 'mortgage', False), ('매매시세_만원', 'market', True), ('큰길까지_m', 'road', False)]
YN = [('소유자확인', 'owner_ok'), ('압류', 'seized'), ('신탁', 'trust'), ('최근소유자변경', 'recent'), ('보증보험가능', 'insurable'), ('단기가능', 'short_term')]


class Command(BaseCommand):
    help = '전처리한 매물 CSV · JSON 을 매물 표에 넣어요 (양식 : data_template/매물_양식.csv)'

    def add_arguments(self, parser):
        parser.add_argument('path')
        parser.add_argument('--clear', action='store_true', help='기존 매물을 모두 지우고 새로 넣기')

    @transaction.atomic
    def handle(self, *args, **opt):
        rows = read_csv(opt['path'])
        need = {c for c, _ in TEXT[:5]} | {c for c, _, must in NUM if must}
        if need - set(rows[0]):
            raise CommandError(f'필요한 열이 없어요 : {", ".join(sorted(need - set(rows[0])))}')
        places = {(r['시도'], r['시군구'], r['행정동']) for r in read_csv(TEMPLATE)}
        objs, bad = [], []
        for at, r in numbered(opt['path'], rows):
            o = Listing()
            for c, f in TEXT:
                if (r.get(c) or '').strip():
                    setattr(o, f, r[c].strip())
            for c, f, must in NUM:
                v = to_number(r.get(c), f'{at} {c}')
                if v is None and must:
                    raise CommandError(f'{at} {c} : 꼭 있어야 하는 값이에요')
                if v is not None:
                    setattr(o, f, v if f in ('lat', 'lng') else round(v))
            for c, f in YN:
                v = (r.get(c) or '').strip().upper()
                if v:
                    if v not in ('Y', 'N'):
                        raise CommandError(f'{at} {c} : Y 또는 N 이어야 해요 ({v})')
                    setattr(o, f, v == 'Y')
            if o.kind not in dict(Listing.KIND) or o.room_type not in dict(Listing.TYPE):
                raise CommandError(f'{at} : 거래는 월세 · 전세, 방종류는 {" · ".join(dict(Listing.TYPE))} 중 하나여야 해요')
            if (o.sido, o.gu, o.dong) not in places:
                bad.append(f'{at} {o.sido} {o.gu} {o.dong}')
            objs.append(o)
        if bad:
            raise CommandError(f'동네 이름이 우리 목록(동네데이터_양식.csv)과 달라요 {len(bad)}건\n  ' + '\n  '.join(bad[:10]))
        if opt['clear']:
            Listing.objects.all().delete()
        Listing.objects.bulk_create(objs, batch_size=500)
        self.stdout.write(self.style.SUCCESS(f'완료 : 매물 {len(objs):,}건 저장'))
