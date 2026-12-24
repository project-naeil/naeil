# =====================================================================
# load_dong : 전처리한 동네 CSV · JSON → DB(DongStat)
#   python manage.py load_dong "data/동네데이터.csv"      (.json 도 같은 열 이름이면 됨)
#   - 양식 : data_template/동네데이터_양식.csv (전국 행정동 이름 · 코드 · 면적이 채워져 있음 → 나머지 열만 채우기)
#   - 행정동코드로 찾아서 고침. CSV 에 없는 열과 빈 칸은 건드리지 않음 → 열을 나눠서 여러 번 넣어도 됨
# =====================================================================
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from find.importers import numbered, read_csv, to_number
from find.models import DongStat


class Command(BaseCommand):
    help = '전처리한 동네 CSV · JSON 을 동네 데이터 표에 넣어요 (양식 : data_template/동네데이터_양식.csv)'

    def add_arguments(self, parser):
        parser.add_argument('path', help='CSV 또는 JSON 파일 위치')
        parser.add_argument('--clear', action='store_true', help='기존 동네 데이터를 모두 지우고 새로 넣기')

    @transaction.atomic      # 중간에 틀린 줄이 있으면 하나도 저장하지 않음
    def handle(self, *args, **opt):
        rows = read_csv(opt['path'])
        head = set(rows[0])
        need = {'행정동코드', '시도', '시군구', '행정동'} - head
        if need:
            raise CommandError(f'필요한 열이 없어요 : {", ".join(sorted(need))}')
        cols = [(c, f) for c, f, _ in DongStat.COLS if c in head]
        unknown = head - {c for c, _ in cols} - {'행정동코드', '시도', '시군구', '행정동'}
        if unknown:
            self.stdout.write(self.style.WARNING(f'모르는 열은 건너뛰어요 : {", ".join(sorted(unknown))}'))
        if opt['clear']:
            DongStat.objects.all().delete()
        have, new, old, cells = {d.code: d for d in DongStat.objects.all()}, [], [], 0
        for at, r in numbered(opt['path'], rows):
            code = r['행정동코드'].strip().ljust(10, '0')
            if len(code) != 10 or not code.isdigit():
                raise CommandError(f'{at} : 행정동코드가 이상해요 ({r["행정동코드"]!r})')
            d = have.get(code)
            if d:
                old.append(d)
            else:
                d = have[code] = DongStat(code=code)
                new.append(d)
            d.sido, d.gu, d.dong = r['시도'].strip(), r['시군구'].strip(), r['행정동'].strip()
            for c, f in cols:
                v = to_number(r[c], f'{at} {c}')
                if v is not None:
                    if f.startswith('s_') and not 0 <= v <= 100:
                        raise CommandError(f'{at} {c} : 점수는 0~100 이어야 해요 ({v})')
                    setattr(d, f, v)
                    cells += 1
        DongStat.objects.bulk_create(new, batch_size=500)
        DongStat.objects.bulk_update(old, ['sido', 'gu', 'dong'] + [f for _, f in cols], batch_size=200)
        self.stdout.write(self.style.SUCCESS(f'완료 : 동네 {len(rows):,}곳 (새로 {len(new):,} · 고침 {len(old):,}), 값 {cells:,}칸'))
