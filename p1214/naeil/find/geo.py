# =====================================================================
# find/geo.py : 좌표(위도 · 경도) → 어느 행정동인지 찾기  (load_json 이 씀)
#   지도에 쓰는 동 경계 static/json/dong/01~17.json 을 그대로 씀 → 추가로 설치할 것 없음
# =====================================================================
import json
import math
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
