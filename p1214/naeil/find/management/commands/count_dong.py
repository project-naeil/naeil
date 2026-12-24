# =====================================================================
# count_dong : 상가(상권)정보 CSV 를 행정동별로 세어서 DB(DongStat)의 한 열에 넣기
#   python manage.py count_dong 편의점 "G20405_편의점.csv"
#   python manage.py count_dong 병원_의원 "전국_병원_5종.csv" "전국_의원_12종.csv"     ← 여러 파일은 더함
#   - 첫 번째 값 = DongStat.COLS 의 열 이름 (편의점 · 카페 · 세탁소 · 미용실 · 네일샵 · 병원_의원 · 헬스장 · 동물병원 …)
#   - CSV 에 '행정동코드' 열이 있어야 함 (소상공인시장진흥공단 상가정보 원본 그대로)
#   - 파일에 나온 시도만 고침. 그 시도 안에서 한 곳도 없는 동은 0
# =====================================================================
from collections import Counter
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from find.importers import TEMPLATE, DongFinder, iter_csv, read_csv, to_number
from find.models import DongStat


class Command(BaseCommand):
    help = '상가정보 CSV 를 행정동별로 세어서 동네 데이터 표에 넣어요'

    def add_arguments(self, parser):
        parser.add_argument('column', help='넣을 열 이름 (예 : 편의점)')
        parser.add_argument('paths', nargs='+', help='상가정보 CSV (여러 개면 더함)')

    @transaction.atomic
    def handle(self, *args, **opt):
        field = {c: f for c, f, _ in DongStat.COLS}.get(opt['column'])
        if not field:
            raise CommandError(f'열 이름은 이 중 하나여야 해요 : {", ".join(c for c, _, _ in DongStat.COLS)}')
        base = read_csv(TEMPLATE)                     # 전국 행정동 목록
        finder = DongFinder(base)
        cnt, seen, total, miss = Counter(), set(), 0, Counter()
        for path in opt['paths']:
            for r in iter_csv(path):
                if '행정동코드' not in r:
                    raise CommandError(f"{path} 에 '행정동코드' 열이 없어요")
                key = r.get('상가업소번호')            # 같은 가게가 두 번 나오면 한 번만
                if key and key in seen:
                    continue
                seen.add(key)
                total += 1
                hit = finder.find(r)
                if hit:
                    cnt[hit['행정동코드']] += 1
                else:
                    miss[f"{r.get('시도명', '')} {r.get('시군구명', '')} {r.get('행정동명', '')}"] += 1
        sidos = {r['시도'] for r in base if cnt.get(r['행정동코드'])}
        if not sidos:
            raise CommandError('행정동코드가 맞는 줄이 하나도 없어요. 파일을 확인해 주세요')
        have, new, old, used = {d.code: d for d in DongStat.objects.all()}, [], [], 0
        for r in base:
            if r['시도'] not in sidos:
                continue
            code, n = r['행정동코드'], cnt.get(r['행정동코드'], 0)
            d = have.get(code)
            if d:
                old.append(d)
            else:
                d = DongStat(code=code, sido=r['시도'], gu=r['시군구'], dong=r['행정동'], area=to_number(r['면적_km2']))
                new.append(d)
            setattr(d, field, n)
            used += n
        DongStat.objects.bulk_create(new, batch_size=500)
        DongStat.objects.bulk_update(old, [field], batch_size=500)
        self.stdout.write(self.style.SUCCESS(f"완료 : {opt['column']} {used:,}곳을 동네 {len(new) + len(old):,}곳에 넣었어요"))
        if miss:
            names = ', '.join(f'{k}({v})' for k, v in miss.most_common(5))
            self.stdout.write(self.style.WARNING(f'지도 경계(2025년 4월)에 없는 동이라 뺀 가게 : {sum(miss.values()):,}곳 → {names}'))
