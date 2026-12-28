# =====================================================================
# find/models.py : 🏠 동네찾기 DB 테이블
# ---------------------------------------------------------------------
#  Listing  : [추가 2026-12-24] 매물 (맨 아래)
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
from .importers import read_csv   # CSV · JSON 읽기 (판다스 read_csv 대신 직접 만든 도우미 → 설치할 것 없음)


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
        ('station', '지하철역'), ('bus', '버스정류장'),                              # 교통 [추가 2026-12-24]
    ]
    # CharField = 글자(VARCHAR) / FloatField = 소수(FLOAT) / PositiveIntegerField = 0 이상 정수
    # '종류' 처럼 첫 번째 글자는 관리자 페이지에 보이는 이름
    # db_index=True : 이 열로 검색을 빨리 하게 색인(INDEX) 만들기 → 위도·경도 범위 검색이 빨라짐
    kind = models.CharField('종류', max_length=20, choices=KINDS, db_index=True)
    name = models.CharField('이름·주소', max_length=200, blank=True)   # blank=True : 비워 둬도 됨
    lat = models.FloatField('위도', db_index=True)    # 예: 37.4842 (전국은 33 ~ 39)
    lng = models.FloatField('경도', db_index=True)    # 예: 126.9297 (전국은 124 ~ 132)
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
        rows = read_csv(path)   # CSV(utf-8 · cp949) · JSON 둘 다 읽음 (find/importers.py). 한 줄 = dict {'위도': '37.4', '경도': '126.9', ...}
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


# =====================================================================
# [추가 2026-12-24] 매물 표 : 맞춤매물 · 가성비 매물 · 매물 상세가 같이 씀
#  - 넣는 곳 : 관리자 페이지 /admin/ → 매물
#  - 한 건이라도 있으면 예시 매물은 모두 사라지고 여기 넣은 매물만 보임 (find/views.py 의 listings_js → static/js/naeil.js)
#  - 시도 · 구 · 동 이름은 static/js/nation.js 와 같아야 지도에 보임 (예 : 서울 / 관악구 / 신림동)
# =====================================================================
class Listing(models.Model):
    KIND = [(k, k) for k in ('월세', '전세')]
    TYPE = [(t, t) for t in ('원룸', '투룸', '오피스텔', '빌라', '셰어하우스')]

    sido = models.CharField('시도', max_length=10, default='서울')
    gu = models.CharField('시군구', max_length=30)
    dong = models.CharField('행정동', max_length=30)
    kind = models.CharField('거래', max_length=5, choices=KIND, default='월세')
    room_type = models.CharField('방 종류', max_length=10, choices=TYPE, default='원룸')
    deposit = models.PositiveIntegerField('보증금 (만원)')
    rent = models.PositiveIntegerField('월세 (만원)', default=0, help_text='전세면 0')
    fee = models.PositiveIntegerField('관리비 (만원)', default=0)
    area = models.PositiveIntegerField('면적 (㎡)')
    floor = models.SmallIntegerField('층', default=1, help_text='반지하는 -1')
    built = models.PositiveSmallIntegerField('준공 연도')
    station = models.CharField('가까운 역', max_length=30, blank=True)
    walk = models.PositiveSmallIntegerField('역까지 도보 (분)', default=0)
    lat = models.FloatField('위도', null=True, blank=True, help_text='비워 두면 동네 가운데에 표시')
    lng = models.FloatField('경도', null=True, blank=True)
    # 등기부 확인 결과 → 등기 점수 (naeil.js 의 reg)
    mortgage = models.PositiveIntegerField('근저당 (만원)', default=0)
    market = models.PositiveIntegerField('매매 시세 (만원)')
    owner_ok = models.BooleanField('소유자 확인됨', default=True)
    seized = models.BooleanField('압류 있음', default=False)
    trust = models.BooleanField('신탁 있음', default=False)
    recent = models.BooleanField('최근 소유자 바뀜', default=False)
    insurable = models.BooleanField('보증보험 가능', default=True)
    direction = models.CharField('방향', max_length=10, blank=True)
    road = models.PositiveIntegerField('큰길까지 (m)', default=0)
    options = models.CharField('보안 · 옵션', max_length=100, blank=True)
    note = models.CharField('메모', max_length=100, blank=True)
    short_term = models.BooleanField('단기 계약 가능', default=False)
    is_active = models.BooleanField('화면에 보이기', default=True)

    class Meta:
        verbose_name = verbose_name_plural = '매물'

    def __str__(self):
        return f'{self.sido} {self.gu} {self.dong} · {self.room_type} {self.deposit}/{self.rent}'

    def as_js(self):
        """static/js/naeil.js 의 매물 한 줄과 같은 모양"""
        tags = (['셰어'] if self.room_type == '셰어하우스' else []) + (['단기'] if self.short_term else [])
        return {'id': self.pk, 'sido': self.sido, 'gu': self.gu, 'dong': self.dong, 'kind': self.kind, 'type': self.room_type,
                'dep': self.deposit, 'rent': self.rent, 'fee': self.fee, 'area': self.area, 'floor': self.floor, 'built': self.built,
                'st': self.station or '가까운 역', 'walk': self.walk, 'lat': self.lat, 'lng': self.lng, 'mort': self.mortgage, 'market': self.market,
                'f': {'owner': self.owner_ok, 'seize': self.seized, 'trust': self.trust, 'recent': self.recent, 'ins': self.insurable},
                'dir': self.direction or '-', 'road': self.road, 'opt': self.options or '없음', 'note': self.note, 'tags': tags}


# =====================================================================
# [추가 2026-12-24] 동네 데이터 표 : 행정동 하나 = 한 줄 (시설 수 · 시세 · 점수)
#  - 빈 칸(null) = 아직 데이터 없음 → 화면에는 '-' 로 보임. 0 은 '0개' 라는 뜻이라 빈 칸과 다름
#  - 넣는 법 : python manage.py load_dong 동네데이터.csv   /   상가 CSV 는 python manage.py count_dong
#  - COLS : (CSV 열 이름, 필드 이름, 자바스크립트 이름)  ★ 열을 추가하면 아래 필드 · data.js 의 RECIPE 도 같이
# =====================================================================
class DongStat(models.Model):
    COLS = [
        ('면적_km2', 'area', 'area'), ('인구', 'pop', 'pop'),
        ('CCTV', 'cctv', 'cctv'), ('가로등_보안등', 'lamp', 'lamp'), ('지구대거리_m', 'police_dist', 'policeDist'),
        ('편의점', 'conv', 'conv'), ('카페', 'cafe', 'cafe'), ('세탁소', 'laundry', 'laundry'),
        ('드럭스토어', 'olive', 'olive'), ('미용실', 'hair', 'hair'), ('네일샵', 'nail', 'nail'),
        ('병원_의원', 'hospital', 'hospital'), ('헬스장', 'gym', 'gym'), ('공원', 'park', 'park'), ('녹지비율_퍼센트', 'green', 'green'),
        ('동물병원', 'vet', 'vet'), ('펫샵', 'petshop', 'petshop'),
        ('지하철역수', 'stations', 'stations'), ('역까지거리_m', 'subway', 'subway'), ('버스정류장', 'bus', 'bus'),
        ('전세중간값_만원', 'jeonse', 'jeonse'), ('월세중간값_만원', 'monthly', 'monthly'), ('월세보증금평균_만원', 'deposit', 'deposit'),
        ('제곱미터당월세_만원', 'per_m2', 'perM2'), ('관리비평균_만원', 'fee', 'fee'),
        # 점수를 직접 계산했으면 여기에 (0~100). 비워 두면 위 값으로 화면에서 계산 (static/js/data.js)
        ('점수_안심귀가', 's_safe', 's_safe'), ('점수_슬세권', 's_conv', 's_conv'), ('점수_뷰티', 's_beauty', 's_beauty'), ('점수_역세권', 's_commute', 's_commute'),
        ('점수_가성비', 's_afford', 's_afford'), ('점수_자기관리', 's_wellness', 's_wellness'), ('점수_숲세권', 's_green', 's_green'), ('점수_반려동물', 's_pet', 's_pet'), ('점수_종합', 's_total', 's_total'),
    ]
    code = models.CharField('행정동코드', max_length=10, unique=True)   # 10자리 (예 : 1162069500)
    sido = models.CharField('시도', max_length=10)
    gu = models.CharField('시군구', max_length=30)
    dong = models.CharField('행정동', max_length=30)
    # 숫자 열은 모두 소수 칸(FloatField) · 비워 둘 수 있음
    area = models.FloatField('면적 (km²)', null=True, blank=True)
    pop = models.FloatField('인구', null=True, blank=True)
    cctv = models.FloatField('CCTV (대)', null=True, blank=True)
    lamp = models.FloatField('가로등 · 보안등', null=True, blank=True)
    police_dist = models.FloatField('지구대까지 (m)', null=True, blank=True)
    conv = models.FloatField('편의점', null=True, blank=True)
    cafe = models.FloatField('카페', null=True, blank=True)
    laundry = models.FloatField('세탁소', null=True, blank=True)
    olive = models.FloatField('드럭스토어', null=True, blank=True)
    hair = models.FloatField('미용실', null=True, blank=True)
    nail = models.FloatField('네일샵', null=True, blank=True)
    hospital = models.FloatField('병원 · 의원', null=True, blank=True)
    gym = models.FloatField('헬스장', null=True, blank=True)
    park = models.FloatField('공원', null=True, blank=True)
    green = models.FloatField('녹지 비율 (%)', null=True, blank=True)
    vet = models.FloatField('동물병원', null=True, blank=True)
    petshop = models.FloatField('펫샵', null=True, blank=True)
    stations = models.FloatField('지하철역 수', null=True, blank=True)
    subway = models.FloatField('가까운 역까지 (m)', null=True, blank=True)
    bus = models.FloatField('버스정류장', null=True, blank=True)
    jeonse = models.FloatField('전세 중간값 (만원)', null=True, blank=True)
    monthly = models.FloatField('월세 중간값 (만원)', null=True, blank=True)
    deposit = models.FloatField('월세 보증금 평균 (만원)', null=True, blank=True)
    per_m2 = models.FloatField('㎡당 월세 (만원)', null=True, blank=True)
    fee = models.FloatField('관리비 평균 (만원)', null=True, blank=True)
    s_safe = models.FloatField('점수 안심 귀가', null=True, blank=True)
    s_conv = models.FloatField('점수 슬세권', null=True, blank=True)
    s_beauty = models.FloatField('점수 뷰티', null=True, blank=True)
    s_commute = models.FloatField('점수 역세권', null=True, blank=True)
    s_afford = models.FloatField('점수 가성비', null=True, blank=True)
    s_wellness = models.FloatField('점수 자기관리', null=True, blank=True)
    s_green = models.FloatField('점수 숲세권', null=True, blank=True)
    s_pet = models.FloatField('점수 반려동물', null=True, blank=True)
    s_total = models.FloatField('점수 종합', null=True, blank=True)
    updated_at = models.DateTimeField('고친 때', auto_now=True)

    class Meta:
        ordering = ['code']
        verbose_name = verbose_name_plural = '동네 데이터'

    def __str__(self):
        return f'{self.sido} {self.gu} {self.dong}'


# =====================================================================
# [추가 2026-12-24] 실거래 건물 표 : 건물 하나 = 한 줄 (국토교통부 실거래가, 최근 1년 · 모든 면적 · 갱신 계약 포함)
#  - 맞춤매물 목록에 '실거래' 로 보임. 지금 나와 있는 매물이 아니라 실제로 계약된 금액의 중간값
#  - apply : 청약(공공임대 등) 자료에 같은 주소가 있으면 주택유형이 들어감 → 화면에 청약 배지
#  - 넣는 법 : python manage.py load_home  → load_data
# =====================================================================
class Deal(models.Model):
    COLS = ['type', 'name', 'sido', 'gu', 'dong', 'address', 'lat', 'lng', 'spot', 'built', 'w_n', 'w_dep', 'w_rent', 'w_area',
            'j_n', 'j_dep', 'j_area', 's_n', 's_price', 's_area', 's_x', 's_xprice', 'last', 'apply', 'place']
    type = models.CharField('종류', max_length=10)
    name = models.CharField('건물 이름', max_length=80)
    sido = models.CharField('시도', max_length=10)
    gu = models.CharField('시군구', max_length=30)
    dong = models.CharField('행정동', max_length=30)
    address = models.CharField('주소', max_length=120)
    lat = models.FloatField('위도')
    lng = models.FloatField('경도')
    spot = models.CharField('위치 정확도', max_length=5)            # 정확 / 근처 / 길 / 동 (find/geo.py 의 AddressBook)
    built = models.PositiveSmallIntegerField('건축 연도', null=True)
    w_n = models.PositiveIntegerField('월세 계약 수', default=0)
    w_dep = models.PositiveIntegerField('월세 보증금 중간값 (만원)', null=True)
    w_rent = models.PositiveIntegerField('월세 중간값 (만원)', null=True)
    w_area = models.FloatField('월세 면적 중간값 (㎡)', null=True)
    j_n = models.PositiveIntegerField('전세 계약 수', default=0)
    j_dep = models.PositiveIntegerField('전세 중간값 (만원)', null=True)
    j_area = models.FloatField('전세 면적 중간값 (㎡)', null=True)
    s_n = models.PositiveIntegerField('매매 계약 수', default=0)
    s_price = models.PositiveIntegerField('매매 중간값 (만원)', null=True)
    s_area = models.FloatField('매매 면적 중간값 (㎡)', null=True)
    s_x = models.PositiveIntegerField('취소된 매매 수', default=0)
    s_xprice = models.PositiveIntegerField('취소된 매매 중간값 (만원)', null=True)
    last = models.CharField('마지막 계약', max_length=6)
    apply = models.CharField('청약 주택유형', max_length=30, blank=True)
    place = models.CharField('청약 위치ID', max_length=12, blank=True)

    class Meta:
        verbose_name = verbose_name_plural = '실거래 건물'
        indexes = [models.Index(fields=['sido', 'gu', 'dong'])]

    def __str__(self):
        return f'[{self.type}] {self.name}'


# =====================================================================
# [추가 2026-12-24] 청약 표 3개 : 팀의 청약_컬럼설계.csv 그대로 (공고 1 : 위치 여러 개, 위치 1 : 주택형 여러 개)
#  - COLS : (자료의 열 이름, 필드 이름).  금액은 만원, 면적은 ㎡
#  - 접수 상태는 저장하지 않고 화면을 열 때 날짜로 계산 (find/apply.py 의 status)
# =====================================================================
def _t(name, n=60, **k):
    return models.CharField(name, max_length=n, blank=True, **k)


def _n(name):
    return models.FloatField(name, null=True, blank=True)


def _d(name):
    return models.DateField(name, null=True, blank=True)


class ApplyNotice(models.Model):
    COLS = [('공고ID', 'id'), ('묶음ID', 'bundle'), ('공고명', 'title'), ('공급구분', 'supply'), ('주택유형', 'type'), ('건물유형', 'building'), ('공급기관', 'agency'), ('시도', 'sido'), ('시군구', 'gu'),
            ('대상_청년', 'youth'), ('대상_대학생', 'student'), ('대상_신혼부부', 'couple'), ('대상_고령자', 'senior'), ('대상_저소득층', 'low'), ('대상_무주택자', 'homeless'),
            ('입주대상_원문', 'target'), ('특이조건', 'extra'), ('모집방식', 'method'), ('공고일', 'posted'), ('접수시작일', 'start'), ('접수마감일', 'end'), ('당첨발표일', 'result'), ('입주예정월', 'move_in'),
            ('수집당시상태', 'was'), ('공급세대수', 'homes'), ('전용면적_최소', 'area_min'), ('전용면적_최대', 'area_max'), ('보증금_최저', 'dep_min'), ('보증금_최고', 'dep_max'),
            ('월임대료_최저', 'rent_min'), ('월임대료_최고', 'rent_max'), ('분양가_최저', 'price_min'), ('분양가_최고', 'price_max'), ('임대조건', 'terms'), ('임대기간', 'period'), ('문의처', 'tel'),
            ('공고URL', 'url'), ('출처', 'source'), ('수집일', 'collected')]
    id = models.CharField('공고ID', max_length=60, primary_key=True)
    bundle, title, supply, type = _t('묶음ID'), _t('공고명', 300), _t('공급구분', 10), _t('주택유형', 40)
    building, agency, sido, gu = _t('건물유형', 40), _t('공급기관', 300), _t('시도', 20), _t('시군구', 300)
    youth, student, couple, senior, low, homeless = _t('청년', 5), _t('대학생', 5), _t('신혼부부', 5), _t('고령자', 5), _t('저소득층', 5), _t('무주택자', 5)
    target, extra, method = _t('입주대상', 200), _t('특이조건', 200), _t('모집방식', 20)
    posted, start, end, result = _d('공고일'), _d('접수시작일'), _d('접수마감일'), _d('당첨발표일')
    move_in, was = _t('입주예정월', 20), _t('수집당시상태', 30)
    homes, area_min, area_max = _n('공급세대수'), _n('면적 최소'), _n('면적 최대')
    dep_min, dep_max, rent_min, rent_max, price_min, price_max = _n('보증금 최저'), _n('보증금 최고'), _n('월임대료 최저'), _n('월임대료 최고'), _n('분양가 최저'), _n('분양가 최고')
    terms, period = models.TextField('임대조건', blank=True), models.TextField('임대기간', blank=True)
    tel, url, source, collected = _t('문의처', 200), _t('공고URL', 500), _t('출처', 60), _d('수집일')

    class Meta:
        verbose_name = verbose_name_plural = '청약 공고'

    def __str__(self):
        return self.title


class ApplyPlace(models.Model):
    COLS = [('위치ID', 'id'), ('공고ID', 'notice_id'), ('이름', 'name'), ('주택유형', 'type'), ('시도', 'sido'), ('시군구', 'gu'), ('읍면동', 'emd'), ('주소', 'address'), ('위도', 'lat'), ('경도', 'lng'), ('위치정확도', 'spot'),
            ('총세대수', 'homes'), ('준공_최초입주', 'built'), ('난방', 'heating'), ('승강기', 'elevator'), ('주차대수', 'parking'), ('교통', 'transit'), ('운영_공급기관', 'agency'), ('홈페이지', 'url'), ('출처', 'source'),
            ('_시도', 'd_sido'), ('_시군구', 'd_gu'), ('_행정동', 'd_dong')]     # _ 로 시작하는 3개는 load_home 이 좌표로 찾은 행정동 (동네 점수와 잇는 용도)
    id = models.CharField('위치ID', max_length=12, primary_key=True)
    notice = models.ForeignKey(ApplyNotice, models.CASCADE, null=True, related_name='places', verbose_name='공고')    # 비어 있으면 공고 없는 기존 단지
    name, type, sido, gu, emd, address = _t('이름', 300), _t('주택유형', 40), _t('시도', 20), _t('시군구', 60), _t('읍면동', 40), _t('주소', 300)
    lat, lng, spot = _n('위도'), _n('경도'), _t('위치정확도', 10)
    homes, built, heating, elevator, parking = _n('총세대수'), _t('준공', 20), _t('난방', 30), _t('승강기', 20), _n('주차대수')
    transit, agency, url, source = _t('교통', 200), _t('운영기관', 200), _t('홈페이지', 300), _t('출처', 60)
    d_sido, d_gu, d_dong = _t('동네 시도', 10), _t('동네 시군구', 30), _t('동네 행정동', 30)

    class Meta:
        verbose_name = verbose_name_plural = '청약 위치'

    def __str__(self):
        return self.name


class ApplyUnit(models.Model):
    COLS = [('주택형ID', 'id'), ('위치ID', 'place_id'), ('주택형', 'name'), ('전용면적', 'area'), ('공급세대수', 'homes'), ('보증금', 'dep'), ('월임대료', 'rent'), ('분양가', 'price')]
    id = models.CharField('주택형ID', max_length=12, primary_key=True)
    place = models.ForeignKey(ApplyPlace, models.CASCADE, related_name='units', verbose_name='위치')
    name = _t('주택형', 60)
    area, homes, dep, rent, price = _n('전용면적'), _n('공급세대수'), _n('보증금'), _n('월임대료'), _n('분양가')

    class Meta:
        verbose_name = verbose_name_plural = '청약 주택형'
