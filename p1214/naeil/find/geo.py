# =====================================================================
# find/geo.py : 좌표(위도 · 경도) → 어느 행정동인지 찾기  (load_json 이 씀)
#   지도에 쓰는 동 경계 static/json/dong/01~17.json 을 그대로 씀 → 추가로 설치할 것 없음
# =====================================================================
import json
import math
import re
from statistics import median
from collections import defaultdict
from pathlib import Path
from django.conf import settings

SIDO = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주']   # 파일 번호 순서
CELL = 0.02      # 약 2km 칸. 칸마다 걸치는 동만 적어 두고 그 동만 검사 (3,554개를 다 보면 느림)


def distance_m(la1, ln1, la2, ln2):
    p1, p2 = math.radians(la1), math.radians(la2)
    a = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(math.radians(ln2 - ln1) / 2) ** 2
    return 6371000 * 2 * math.asin(math.sqrt(a))


def _inside(ring, x, y):
    """점에서 오른쪽으로 선을 그어 경계와 만난 횟수가 홀수면 안쪽"""
    hit, (x1, y1) = False, ring[-1]
    for x2, y2 in ring:
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            hit = not hit
        x1, y1 = x2, y2
    return hit


class DongMap:
    def __init__(self):
        self.center = {}                      # (시도, 시군구, 행정동) → (위도, 경도)
        self.cells = defaultdict(list)        # 칸 → [(동, 경계), …]
        self.cache = {}
        for i, sido in enumerate(SIDO, 1):
            path = Path(settings.BASE_DIR) / 'static' / 'json' / 'dong' / f'{i:02d}.json'
            for key, o in json.loads(path.read_text(encoding='utf-8')).items():
                dong = (sido, *key.split('|'))
                self.center[dong] = (o['c'][1], o['c'][0])
                for ring in o['r']:
                    xs, ys = [p[0] for p in ring], [p[1] for p in ring]
                    for cx in range(int(min(xs) / CELL), int(max(xs) / CELL) + 1):
                        for cy in range(int(min(ys) / CELL), int(max(ys) / CELL) + 1):
                            self.cells[cx, cy].append((dong, ring))

    def find(self, lat, lng):
        """좌표가 들어 있는 동. 바다 등 경계 밖이면 None"""
        key = (lat, lng)
        if key not in self.cache:
            self.cache[key] = next((d for d, ring in self.cells.get((int(lng / CELL), int(lat / CELL)), ()) if _inside(ring, lng, lat)), None)
        return self.cache[key]


class Nearest:
    """가장 가까운 시설까지 거리(m). 0.1도(약 10km) 칸으로 나눠 가까운 칸부터 찾음"""
    def __init__(self, points):
        self.g = defaultdict(list)
        for la, ln in points:
            self.g[int(la * 10), int(ln * 10)].append((la, ln))

    def m(self, la, ln):
        a, b, best = int(la * 10), int(ln * 10), None
        for r in range(1, 40):
            ps = [p for i in range(a - r, a + r + 1) for j in range(b - r, b + r + 1) for p in self.g.get((i, j), ())]
            if ps:
                best = min(distance_m(la, ln, *p) for p in ps)
                if best <= r * 8500:          # 아직 안 본 칸에는 이보다 가까운 곳이 없음
                    return best
        return best


# =====================================================================
# 주소 → 좌표 : 통합데이터(상가 · 병원 · CCTV)의 주소와 좌표로 만든 사전.  실거래가처럼 좌표가 없는 자료에 씀
#   정확 : 같은 건물번호 · 지번 / 근처 : 같은 길에서 번호가 20 안쪽으로 가까운 건물 (약 200m 안)
#   길   : 건물번호가 없는 자료 (단독 · 다가구) → 그 길 가운데 / 동 : 법정동 가운데
# =====================================================================
ROAD = re.compile(r'^(\S+?[로길])\s*(?:지하\s*)?(\d+)(?:-(\d+))?(?!\S*길)')
LOT = re.compile(r'(\S+(?:동|리|가|읍|면))\s+(\d+)(?:-(\d+))?(?:\s|$|번지|,|\()')


def clean(s):
    return re.sub(r'\s+', ' ', s or '').strip().replace('세종특별자치시 세종시', '세종특별자치시')      # 세종은 시군구가 없음


class AddressBook:
    def __init__(self):
        self.road, self.lot, self.mid = defaultdict(dict), defaultdict(dict), {}
        self.gus = set()

    def key(self, gu, addr):
        """'서울특별시 종로구' + '… 송월길 130' → ('road', ('서울특별시 종로구', '송월길'), (130, 0))"""
        gu, a = clean(gu), clean(addr)
        if not gu or not a.startswith(gu):
            return None
        t = re.sub(r'^\S+[읍면]\s+(?=\S+[로길]\s*\d)', '', a[len(gu):].strip())
        m = ROAD.match(t)
        if m:
            return 'road', (gu, m[1]), (int(m[2]), int(m[3] or 0))
        m = LOT.search(t)
        return ('lot', (gu, m[1]), (int(m[2]), int(m[3] or 0))) if m else None

    def add(self, gu, addr, la, ln):
        k = self.key(gu, addr)
        if k:
            getattr(self, k[0])[k[1]].setdefault(k[2], (la, ln))
            self.gus.add(k[1][0])

    def split(self, area):
        """'경기도 수원시 권선구 세류동' → ('경기도 수원시 권선구', '세류동')"""
        t = clean(area).split(' ')
        for n in (3, 2, 1):
            if ' '.join(t[:n]) in self.gus:
                return ' '.join(t[:n]), t[-1]
        return None, t[-1]

    def center(self, kind, k):
        if (kind, k) not in self.mid:
            ps = list(getattr(self, kind).get(k, {}).values())
            wide = max(p[0] for p in ps) - min(p[0] for p in ps) if ps else 0
            self.mid[kind, k] = (median(p[0] for p in ps), median(p[1] for p in ps)) if ps and (kind == 'lot' or wide < .012) else None   # 1.3km 보다 긴 길은 가운데가 의미 없음
        return self.mid[kind, k]

    def find(self, area, lot, road):
        """(좌표, 정확도)"""
        gu, dong = self.split(area)
        if not gu:
            return None, ''
        m = re.match(r'^(\S+?[로길])\s*(\d+)?(?:-(\d+))?$', clean(road))
        close = None
        if m and m[2]:
            nums, b, s = self.road.get((gu, m[1]), {}), int(m[2]), int(m[3] or 0)
            if (b, s) in nums:
                return nums[b, s], '정확'
            near = [k for k in nums if abs(k[0] - b) <= 20 and k[0] % 2 == b % 2]    # 홀수 · 짝수 = 길의 같은 쪽
            if near:
                close = nums[min(near, key=lambda k: (abs(k[0] - b), abs(k[1] - s)))]
        n = re.match(r'^(\d+)(?:-(\d+))?$', clean(lot))
        if n:
            nums, b, s = self.lot.get((gu, dong), {}), int(n[1]), int(n[2] or 0)
            if (b, s) in nums:
                return nums[b, s], '정확'
            same = [k for k in nums if k[0] == b]
            if same and not close:
                close = nums[min(same, key=lambda k: abs(k[1] - s))]
        if close:
            return close, '근처'
        c = m and self.center('road', (gu, m[1]))
        if c:
            return c, '길'
        c = self.center('lot', (gu, dong))
        return c, '동' if c else ''
