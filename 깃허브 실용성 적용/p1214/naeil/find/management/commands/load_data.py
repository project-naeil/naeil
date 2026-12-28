# =====================================================================
# load_data : data/ 의 작은 파일 → DB   (파일은 load_json · load_home 이 만듦)
#   python manage.py load_data              다시 넣기 (시설 · 실거래 · 청약은 새로, 동네 데이터는 파일에 있는 열만 새로)
#   python manage.py load_data --if-empty   비어 있는 표와, 파일이 새로 바뀐 표만 넣기 (start.bat 이 켤 때마다 실행)
#   매물 · 회원 · 게시글은 건드리지 않음
# =====================================================================
import csv
import gzip
import json
from itertools import count, islice
from pathlib import Path
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils.dateparse import parse_date
from find.models import ApplyNotice, ApplyPlace, ApplyUnit, Deal, DongStat, Facility
from find.packs import latest

STAMP = Path(settings.BASE_DIR) / '.data_loaded.json'     # 이 PC 의 DB 에 어떤 파일을 넣었는지 (git 에는 안 올라감)


class Command(BaseCommand):
    help = 'data/ 의 동네 · 시설 · 실거래 · 청약 파일을 DB 에 넣어요'

    def add_arguments(self, parser):
        parser.add_argument('--if-empty', action='store_true', help='비어 있거나 파일이 바뀐 표만 넣기')

    def handle(self, *args, **opt):
        try:
            done = json.loads(STAMP.read_text(encoding='utf-8'))
        except (OSError, ValueError):
            done = {}
        for pattern, model, run, label in (('동네데이터_*.json', DongStat, self.dong, '동네 데이터'), ('시설위치_*.csv.gz', Facility, self.place, '시설 위치'),
                                           ('실거래_*.csv.gz', Deal, self.deal, '실거래 건물'), ('청약_*.json.gz', ApplyNotice, self.apply, '청약')):
            path = latest(pattern)
            if not path:
                continue
            mark = [path.name, path.stat().st_size]
            if opt['if_empty'] and done.get(pattern) == mark and model.objects.exists():
                continue
            self.stdout.write(f'{label} 넣는 중 …')
            with transaction.atomic():       # 중간에 오류가 나면 그 표는 예전 그대로
                run(path)
            done[pattern] = mark
            STAMP.write_text(json.dumps(done, ensure_ascii=False), encoding='utf-8')

    def dong(self, path):
        # load_dong 은 빈 칸을 건드리지 않으므로, 이 파일에 있는 열은 먼저 비움 (직접 넣은 다른 열은 그대로)
        head = json.loads(path.read_text(encoding='utf-8'))[0]
        DongStat.objects.update(**{f: None for c, f, _ in DongStat.COLS if c in head})
        call_command('load_dong', str(path), stdout=self.stdout)

    def table(self, path, model, make):
        model.objects.all().delete()
        n = 0
        with gzip.open(path, 'rt', encoding='utf-8', newline='') as f:
            rows = csv.reader(f)
            next(rows)
            while part := [make(r) for r in islice(rows, 20000)]:
                model.objects.bulk_create(part, batch_size=1000)
                n += len(part)
        self.stdout.write(self.style.SUCCESS(f'완료 : {n:,}곳'))

    def place(self, path):
        self.table(path, Facility, lambda r: Facility(kind=r[0], name=r[1], lat=float(r[2]), lng=float(r[3]), qty=int(r[4])))

    def deal(self, path):
        text = {'type', 'name', 'sido', 'gu', 'dong', 'address', 'spot', 'last', 'apply', 'place'}
        no = count(1)                         # 번호를 파일의 줄 순서로 고정 → 같은 파일을 다시 넣어도 상세 페이지 주소가 그대로
        self.table(path, Deal, lambda r: Deal(id=next(no), **{c: v if c in text else (None if v == '' else float(v) if c in ('lat', 'lng', 'w_area', 'j_area', 's_area') else int(v)) for c, v in zip(Deal.COLS, r)}))

    def apply(self, path):
        with gzip.open(path, 'rt', encoding='utf-8') as f:
            data = json.load(f)
        ApplyNotice.objects.all().delete()
        ApplyPlace.objects.all().delete()
        for key, model in (('notice', ApplyNotice), ('place', ApplyPlace), ('unit', ApplyUnit)):
            kind = {f.attname: f.get_internal_type() for f in model._meta.fields}
            conv = {'FloatField': float, 'DateField': parse_date}
            model.objects.bulk_create([model(**{k: conv.get(kind[k], str)(v) for k, v in r.items()}) for r in data[key]], batch_size=500)
        self.stdout.write(self.style.SUCCESS(f"완료 : 공고 {len(data['notice']):,} · 위치 {len(data['place']):,} · 주택형 {len(data['unit']):,}"))
