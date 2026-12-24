# =====================================================================
# load_data : data/ 의 작은 파일 2개 → DB   (파일은 load_json 이 만듦)
#   python manage.py load_data              다시 넣기 (시설 위치는 새로, 동네 데이터는 파일에 있는 열만 새로)
#   python manage.py load_data --if-empty   비어 있는 표만 넣기 (start.bat 이 켤 때마다 실행)
#   매물 · 회원 · 게시글은 건드리지 않음
# =====================================================================
import csv
import gzip
import json
from itertools import islice
from pathlib import Path
from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand
from django.db import transaction
from find.models import DongStat, Facility


def latest(pattern):
    """날짜가 가장 최근인 파일"""
    files = sorted((Path(settings.BASE_DIR) / 'data').glob(pattern))
    return files[-1] if files else None


class Command(BaseCommand):
    help = 'data/ 의 시설위치 · 동네데이터 파일을 DB 에 넣어요'

    def add_arguments(self, parser):
        parser.add_argument('--if-empty', action='store_true', help='비어 있는 표만 넣기')

    @transaction.atomic
    def handle(self, *args, **opt):
        keep = opt['if_empty']
        dong, place = latest('동네데이터_*.json'), latest('시설위치_*.csv.gz')
        if dong and not (keep and DongStat.objects.exists()):
            # load_dong 은 빈 칸을 건드리지 않으므로, 이 파일에 있는 열은 먼저 비움 (직접 넣은 시세 등 다른 열은 그대로)
            head = json.loads(dong.read_text(encoding='utf-8'))[0]
            DongStat.objects.update(**{f: None for c, f, _ in DongStat.COLS if c in head})
            call_command('load_dong', str(dong), stdout=self.stdout)
        if place and not (keep and Facility.objects.exists()):
            self.stdout.write('시설 위치를 넣는 중이에요 (처음 한 번, 1분 안팎) …')
            Facility.objects.all().delete()
            n = 0
            with gzip.open(place, 'rt', encoding='utf-8', newline='') as f:
                rows = csv.reader(f)
                next(rows)
                while part := [Facility(kind=k, name=nm, lat=float(la), lng=float(ln), qty=int(q)) for k, nm, la, ln, q in islice(rows, 20000)]:
                    Facility.objects.bulk_create(part, batch_size=5000)
                    n += len(part)
            self.stdout.write(self.style.SUCCESS(f'완료 : 시설 위치 {n:,}곳'))
        if not dong and not place:
            self.stdout.write('data/ 에 넣을 파일이 없어요')
