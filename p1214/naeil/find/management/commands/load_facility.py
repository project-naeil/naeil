# =====================================================================
# find/management/commands/load_facility.py : data/ 폴더의 시설 CSV 를 DB(Facility)에 한 번에 넣는 명령
# ---------------------------------------------------------------------
#  실행 :  python manage.py load_facility
#     → 편의점 · 카페 · 세탁소 · 약국 CSV 4개를 읽어서 find_facility 표에 저장 (이미 있던 같은 종류는 지우고 새로)
#  처음 프로젝트에서는 data/편의데이터_출처.md 의 shell 명령 4줄을 하나씩 쳤는데, 이 파일로 한 번에 됨
#  ★ CSV 를 추가하려면 아래 FILES 에 (파일 이름, kind, 이름 열) 한 줄 추가
#     kind 는 find/models.py 의 Facility.KINDS 에 있는 값이어야 함
#  ★ [추가] '편의_편의점.json' 처럼 같은 이름의 JSON 도 됨 (열 이름은 CSV 와 같게)
#  ★ manage.py 옆에 있는 data/ 폴더 기준으로 찾음
#  Django 'management command' : manage.py 뒤에 붙이는 명령(runserver, migrate ...)을 직접 만드는 방법
#    폴더 이름(management/commands)과 class 이름(Command)은 Django 규칙이라 바꾸면 안 됨
# =====================================================================
from pathlib import Path
from django.conf import settings
from django.core.management.base import BaseCommand
from find.models import Facility

FILES = [
    # (data/ 안 파일 이름,  kind,       가게 이름 열)
    ('편의_편의점.csv',   'conv',     '상호명'),
    ('편의_카페.csv',     'cafe',     '상호명'),
    ('편의_세탁소.csv',   'laundry',  '상호명'),
    ('편의_약국.csv',     'pharmacy', '상호명'),
]


class Command(BaseCommand):
    help = 'data/ 폴더의 편의시설 CSV(편의점 · 카페 · 세탁소 · 약국)를 Facility 표에 넣어요'

    def handle(self, *args, **options):
        data_dir = Path(settings.BASE_DIR) / 'data'
        total = 0
        for file, kind, name_col in FILES:
            path = data_dir / file
            if not path.exists():                       # CSV 가 없으면 같은 이름의 .json 을 찾음
                path = path.with_suffix('.json')
            if not path.exists():                       # 파일이 없으면 건너뛰고 알려 줌
                self.stdout.write(self.style.WARNING(f'{file} 파일이 없어서 건너뜀'))
                continue
            # 위도 · 경도 열 이름은 CSV 에 '위도' · '경도' 로 들어 있음 (data/편의데이터_출처.md 참고)
            total += Facility.load_csv(str(path), kind, lat='위도', lng='경도', name=name_col)
        self.stdout.write(self.style.SUCCESS(f'완료 : 시설 {total:,}건 저장'))
