# =====================================================================
# find/models.py : 🏠 동네찾기 DB 테이블
# ---------------------------------------------------------------------
#  Facility : CCTV · 가로등 · 편의점 · 카페 · 세탁소 · 약국 ... 의 위치(위도 · 경도)
#    → 맞춤매물 지도에서 누른 곳 반경 안 시설 개수를 셀 때 씀 (find/views.py 의 nearby)
#  처음 naeil 프로젝트 home/models.py 의 Facility 를 그대로 옮김 (앱 이름만 home → find)
#  CSV 넣기 : python manage.py load_facility   (find/management/commands/load_facility.py)
#  ★ 모델을 고치면 꼭 :  python manage.py makemigrations  →  python manage.py migrate
# =====================================================================
#  class 하나 = DB 표 하나, 필드 하나 = 열(컬럼) 하나  (오라클 SQL 의 CREATE TABLE 과 같은 역할)
#  ★ 여기를 고친 다음에는 터미널에서 꼭 2줄 실행해야 DB 에 반영돼요
#      python manage.py makemigrations find    ← 바뀐 설계도를 migrations 폴더에 기록
#      python manage.py migrate                ← 실제 DB(db.sqlite3) 에 표 만들기 · 고치기
from django.db import models
import csv   # CSV 읽기 (판다스 read_csv 대신 파이썬 기본 도구 사용 → 설치할 것 없음)


# =====================================================================
# [추가] 시설 위치 표 : 안전 · 편의 · 뷰티 시설 (CCTV, 가로등, 경찰서, 편의점 ...)
#  - 맞춤매물 지도에서 지도를 누르면, 누른 곳 반경 안에 있는 시설 개수를 이 표에서 셈 (find/views.py 의 nearby)
#  - 데이터 넣는 법 : python manage.py load_facility (data/ 의 CSV 4개를 한 번에), 관리자 페이지(/admin/)에서 직접, 또는 아래 load_csv
#  - SQL 로 보면 :  CREATE TABLE find_facility (id, kind VARCHAR(20), name VARCHAR(200), lat FLOAT, lng FLOAT, qty INT)
# =====================================================================
class Facility(models.Model):
    # 종류 목록 : ('DB 에 저장되는 값', '화면에 보이는 이름')
    # ★ 종류를 추가하려면 여기 한 줄 추가 → static/js/find.js 의 CATS 에도 같은 값(d: '○○')으로 카드 추가
    #   (kind 값은 영어 짧게 : JS 쪽에서도 이 값으로 찾음)
    # [추가] 편의(conv · cafe · laundry) 데이터 출처 : 소상공인시장진흥공단_상가(상권)정보_20260930 (공공데이터포털 15083033)
    #        공식 파일 다운로드 → 서울 CSV 에서 상권업종소분류명(편의점 / 카페 / 세탁소 · 셀프 빨래방)으로 걸러냄 (스크래핑 아님)
    #        자세한 출처 · 가공 방법 · 넣는 명령 : data/편의데이터_출처.md
    KINDS = [
        ('cctv', 'CCTV'), ('lamp', '가로등·보안등'), ('police', '경찰서·지구대'),   # 안전
        ('conv', '편의점'), ('cafe', '카페'), ('laundry', '세탁소'),               # 편의
        ('pharmacy', '약국'),                                                      # 편의 [추가] 병원 · 약국은 편의로 (data/편의_약국.csv)
        ('olive', '드럭스토어'), ('hair', '미용실'), ('nail', '네일샵'),            # 뷰티
    ]
    # CharField = 글자(VARCHAR) / FloatField = 소수(FLOAT) / PositiveIntegerField = 0 이상 정수
    # '종류' 처럼 첫 번째 글자는 관리자 페이지에 보이는 이름
    # db_index=True : 이 열로 검색을 빨리 하게 색인(INDEX) 만들기 → 위도·경도 범위 검색이 빨라짐
    kind = models.CharField('종류', max_length=20, choices=KINDS, db_index=True)
    name = models.CharField('이름·주소', max_length=200, blank=True)   # blank=True : 비워 둬도 됨
    lat = models.FloatField('위도', db_index=True)    # 예: 37.4842 (서울은 37.4 ~ 37.7)
    lng = models.FloatField('경도', db_index=True)    # 예: 126.9297 (서울은 126.8 ~ 127.2)
    qty = models.PositiveIntegerField('개수', default=1)   # CCTV처럼 한 위치에 여러 대가 있을 때 (카메라 대수)

    class Meta:
        verbose_name = verbose_name_plural = '시설 위치'   # 관리자 페이지 메뉴에 보이는 이름

    # 관리자 페이지 · 셸에서 이 데이터를 출력할 때 보이는 모양  예) [CCTV] 신림동 123
    def __str__(self):
        return f'[{self.get_kind_display()}] {self.name}'

    # =================================================================
    # [추가] CSV 파일을 한 번에 DB로 넣기
    # -----------------------------------------------------------------
    # 사용 예 (터미널, manage.py 있는 폴더에서) :
    #   python manage.py shell -c "from find.models import Facility; Facility.load_csv('data/cctv.csv', 'cctv', lat='WGS84위도', lng='WGS84경도', name='안심 주소', qty='CCTV 수량')"
    #   → lat / lng / name / qty 에는 CSV 맨 윗줄(열 이름)을 그대로 적으면 됨
    #   → 같은 종류(kind) 데이터는 지우고 새로 넣음 (clear=False 로 주면 이어서 추가)
    #
    # 판다스로 미리 정리하고 싶다면 (수업에서 한 방식) :
    #   df = pd.read_csv('원본.csv', encoding='cp949')
    #   df = df[['위도', '경도', '주소']].dropna()          # 필요한 열만, 빈 값 빼기
    #   df.to_csv('data/cctv.csv', index=False, encoding='utf-8-sig')   # 저장 → 이 파일을 load_csv 로 넣기
    # =================================================================
    @classmethod   # 표 전체에 대한 함수라서 classmethod (cls = Facility 자기 자신)
    def load_csv(cls, path, kind, lat='위도', lng='경도', name=None, qty=None, clear=True):
        if kind not in dict(cls.KINDS):
            raise ValueError(f'kind 는 {list(dict(cls.KINDS))} 중 하나여야 해요')
        # 공공데이터 CSV는 utf-8 또는 cp949(엑셀 저장) 두 가지가 많아서 둘 다 시도
        for enc in ('utf-8-sig', 'cp949'):
            try:
                with open(path, encoding=enc, newline='') as f:
                    rows = list(csv.DictReader(f))   # 한 줄 = dict {'위도': '37.4', '경도': '126.9', ...}  (판다스 행 하나와 비슷)
                break
            except UnicodeDecodeError:
                continue
        objs, skip = [], 0
        for row in rows:
            try:
                la, ln = float(row[lat]), float(row[lng])
                n = int(float(row[qty])) if qty and row.get(qty) else 1
            except (KeyError, TypeError, ValueError):   # 열 이름이 틀렸거나 숫자가 아닌 줄은 건너뜀
                skip += 1
                continue
            if not (33 < la < 39 and 124 < ln < 132):   # 한국 밖 좌표(빈 값, 0 등)는 건너뜀
                skip += 1
                continue
            # cls(...) = Facility(...) : 아직 DB 에 저장 안 된 데이터 한 줄 만들기
            objs.append(cls(kind=kind, lat=la, lng=ln, qty=max(n, 1), name=(row.get(name) or '')[:200] if name else ''))
        if clear:
            cls.objects.filter(kind=kind).delete()       # = DELETE FROM find_facility WHERE kind = 'cctv'
        cls.objects.bulk_create(objs, batch_size=2000)   # = INSERT 를 2000줄씩 묶어서 한 번에 (하나씩 save() 보다 훨씬 빠름)
        print(f'{kind} : {len(objs)}건 저장 / {skip}건 건너뜀 (좌표 없음)')
        return len(objs)
