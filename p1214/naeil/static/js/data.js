/* =====================================================================
   내일의 집 - [공통 데이터] static/js/data.js
   ---------------------------------------------------------------------
   처음 naeil 프로젝트의 static/js/script.js + static/js/data.js 를 합친 파일
   전국 행정동 점수 · 등급 · 순위를 DB 값으로 계산해서 window.DR 로 공개함
     맞춤매물 지도(find.js) · 동네 성적표 · 비교 · 순위(compare.js) · 궁합테스트(recommend.js) · 데이터출처(etc.js) 가 모두 이 데이터를 씀
   ★ 불러오는 순서 : base.html 의 window.URLS → listings.js(DB) → nation.js(전국 동 이름) → data.js → 카테고리 JS (각 html 의 {% block sub_js %} / {% block extra_js %})
   ★ [수정 2026-12-24] 예시 숫자를 모두 지움. DB(DongStat)에 넣은 값만 쓰고, 비어 있으면 화면도 비어 있음
   ---------------------------------------------------------------------
   ★ [수정 2026-12-24] 서울 기준 → 전국 기준. 동네 이름은 nation.js 의 NATION_DONGS 를 씀 (서울만 적어 둔 SEOUL_DONGS 는 뺌)
   3. 전국 동 점수 · 등급 · 순위 (window.DR)           ← 원래 data.js
   ---------------------------------------------------------------------
   ★ JS ↔ 파이썬 비교표 (이 프로젝트 JS 파일을 읽을 때 참고)
     JS                                   파이썬
     const x = 1 / let x = 1              x = 1   (const 는 다시 못 바꿈, let 은 바꿀 수 있음)
     [1, 2, 3]  /  { a: 1, b: 2 }         list  /  dict  (JS 에서는 '배열' · '객체'라고 부름)
     d.gu  또는  d['gu']                  d['gu']  (객체는 점으로도 꺼낼 수 있음)
     x => x * 2                           lambda x: x * 2   (화살표 함수)
     function f(a) { return a; }          def f(a): return a
     `${name}동`                          f'{name}동'   (백틱 ` 글자 = f-string)
     arr.map(x => x * 2)                  [x * 2 for x in arr]
     arr.filter(x => x > 0)               [x for x in arr if x > 0]
     arr.sort((a, b) => b.s - a.s)        sorted(arr, key=lambda d: d.s, reverse=True)
     arr.find(x => x.id === 3)            next(x for x in arr if x.id == 3)
     arr.slice(0, 3)                      arr[0:3]
     arr.reduce((a, b) => a + b, 0)       sum(arr)
     arr.join('')                         ''.join(arr)
     a === b  /  a !== b                  a == b  /  a != b
     조건 ? 참일때 : 거짓일때              참일때 if 조건 else 거짓일때
     // 한 줄 주석 (여러 줄은 슬래시+별표로 열고 닫기)   # 주석
   ★ 화면(HTML) 다루기 : 웹 스크래핑(BeautifulSoup)과 같은 감각
     document.getElementById('rpBox')     soup.find(id='rpBox')        (이 프로젝트에서는 짧게 byId('rpBox'))
     document.querySelector('.tile')      soup.select_one('.tile')
     el.innerHTML = '<b>글자</b>'          그 태그 안 HTML 을 통째로 바꿔 넣기
     el.onclick = () => { ... }           클릭했을 때 실행할 함수 연결
     el.classList.add('on')               class 에 'on' 추가 (CSS 의 .on 스타일이 적용됨)
   ★ (() => { ... })();  : 파일 전체를 함수 하나로 감싸서 바로 실행 → 다른 파일과 변수 이름이 겹치지 않게 함
===================================================================== */
const $ = id => document.getElementById(id);   // $('arc') = document.getElementById('arc')

/* =====================================================================
   3. 전국 행정동 점수 · 등급 · 순위  →  window.DR
   (아래부터는 처음 프로젝트 data.js 그대로 + 주소 도우미만 window.URLS 로 바꿈)
===================================================================== */
(() => {
if (!window.NATION_DONGS) return;   // nation.js 를 먼저 불러와야 함

/* ---------- 작은 도우미 (다른 파일에서도 DR 로 꺼내 씀) ---------- */
const byId = id => document.getElementById(id);
const PARAM = new URLSearchParams(location.search);   // 페이지 주소 만들기 (home/urls.py 의 path 와 같아야 함) ? 뒤 값 읽기 : PARAM.get('gu') ≈ Django 의 request.GET.get('gu')
// esc : 글자 안의 < > & 같은 기호를 HTML 에서 안전하게 바꿈 (이름에 기호가 있어도 화면이 안 깨지게)
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = n => Math.round(n).toLocaleString();   // 12345 → '12,345' (f'{n:,}')
const lim = (v, a, b) => Math.max(a, Math.min(b, v));   // v 를 a ~ b 사이로 자르기
const enc = encodeURIComponent;   // 주소에 한글 넣을 때 변환 (관악구 → %EA%B4%80...)
// 만원 → '1억 9,000만원' / '4,900만원'
const won = man => man >= 10000 ? `${Math.floor(man / 10000)}억${man % 10000 ? ' ' + fmt(man % 10000) : ''}만원` : `${fmt(man)}만원`;
// 걸음 환산 (분속 80m)
const walk = m => { const s = Math.round(m / 80 * 60); return s >= 60 ? `${Math.floor(s / 60)}분${s % 60 ? ' ' + (s % 60) + '초' : ''}` : `${s}초`; };
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return c >= 0 && c % 28 ? a : b; };   // 받침 있으면 a
// 데이터 출처 목록 ★ 메인 '채점 기준' · 순위 페이지에 같이 보임 → 한 줄씩 추가 · 수정
const SOURCES = ['전국 CCTV · 가로등 · 보안등 정보 표준데이터 (공공데이터포털)', '경찰청 지구대 · 파출소 · 경찰서 주소 현황', '소상공인시장진흥공단 상가(상권)정보 (편의점 · 카페 · 세탁소 · 미용실 · 네일샵 · 헬스장 등)', '건강보험심사평가원 요양기관 개설 현황 (병원 · 약국)', '전국 도시공원 표준데이터 · 전체 도시철도역사 정보 · 국토교통부 전국 버스정류장 위치정보', '국토교통부 실거래가 (최근 1년 신규 전월세 계약 · 60㎡ 이하)'];

/* =====================================================================
   0. 테마 · 점수
===================================================================== */
// 테마 9개 (ours:false = 동네랭킹에는 있지만 우리 데이터 영역(안전·편의·뷰티·실용성) 밖이라 새로 모아야 하는 것)
// ★ 테마 하나 = { } 한 덩어리 (파이썬 dict 하나). 글자 · 색을 바꾸면 안심순위 · 순위 · 성적표 · 비교 등 모든 페이지에 같이 반영
//   k     : 주소에 쓰는 영어 이름 (/ranking/theme/?t=safe) → 바꾸면 RAW 계산 줄 · TW 가중치도 같이 바꿔야 함
//   name  : 카드 · 순위 제목         short : 짧은 이름 (표 · 버튼)       icon : 이모지
//   c · bg: 테마 색 · 연한 배경색    crit  : 카드 위 작은 기준 글자     line : 1등 카드 한 줄 문구
//   desc  : 순위 페이지 설명         w     : 채점 기준 [이름, 가중치%] (화면 표시용 → 실제 계산은 아래 RAW 줄)
//   key   : 카드 오른쪽 대표 수치 글자를 만드는 함수 (d = 동네 하나)
//   테마를 빼려면 : 여기서 { } 한 덩어리 지우기 + 아래 RAW.○○ 줄 · TW 의 ○○ 지우기
const THEMES = [
  { k: 'safe', name: '혼자 살기 안심인 동네', short: '안심 귀가', icon: '🛡️', c: '#2563eb', bg: '#e6f0fd', ours: true,
    crit: 'CCTV · 지구대 거리', line: '밤늦게 들어와도 마음 놓이는 동네',
    desc: 'CCTV가 촘촘하고 지구대가 가까울수록 높아요. 밤늦게 혼자 귀가하는 1인 가구가 기준이에요.',
    w: [['CCTV 밀도', 65], ['지구대까지 거리', 35]], key: d => `CCTV ${fmt(d.m.cctv)}대` },
  { k: 'conv', name: '나가면 다 있는 동네', short: '슬세권', icon: '🏪', c: '#14b8a6', bg: '#e6f8f5', ours: true,
    crit: '편의점 · 카페 · 세탁소', line: '슬리퍼 신고 다 해결되는 동네',
    desc: '편의점 · 카페 · 세탁소가 걸어서 닿는 거리에 많을수록 높아요.',
    w: [['편의점 밀도', 45], ['카페 밀도', 30], ['세탁소 밀도', 25]], key: d => `편의점 ${d.m.conv}곳` },
  { k: 'beauty', name: '꾸미기 좋은 동네', short: '뷰티', icon: '💄', c: '#ec4899', bg: '#fdeaf4', ours: true,
    crit: '미용실 · 네일샵', line: '퇴근길에 관리까지 끝내는 동네',
    desc: '미용실 · 네일샵이 가까이 많을수록 높아요.',
    w: [['미용실 밀도', 60], ['네일샵 밀도', 40]], key: d => `미용실 ${d.m.hair}곳` },
  { k: 'commute', name: '역세권 출퇴근 동네', short: '출퇴근', icon: '🚇', c: '#7c3aed', bg: '#f1edfe', ours: true,
    crit: '지하철역 · 버스정류장', line: '아침 10분이 여유로운 동네',
    desc: '가장 가까운 지하철역까지 짧고, 동 안에 역과 버스정류장이 많을수록 높아요.',
    w: [['가장 가까운 역까지 거리', 50], ['버스정류장 밀도', 30], ['동 안 지하철역 수', 20]], key: d => d.m.stations ? `지하철역 ${d.m.stations}개` : `역까지 ${fmt(d.m.subway)}m` },
  { k: 'afford', name: '주거비 가성비 동네', short: '가성비', icon: '💰', c: '#16a34a', bg: '#e8f7ee', ours: true,
    crit: '월세 대비 생활 인프라', line: '같은 돈으로 더 누리는 동네',
    desc: '월세가 싸면서 생활 인프라(편의 · 교통)는 괜찮을수록 높아요.',
    w: [['월세 중간값 (쌀수록)', 70], ['편의 · 교통 인프라', 30]], key: d => `월세 ${d.m.monthly}만원` },
  { k: 'wellness', name: '갓생 살기 좋은 동네', short: '자기관리', icon: '🏃', c: '#ea580c', bg: '#fff0e6', ours: false,
    crit: '헬스장 · 병원 · 공원', line: '운동하고 병원 가기 편한 동네',
    desc: '헬스장 · 병원 · 공원이 가까이 많을수록 높아요.',
    w: [['헬스장 밀도', 40], ['병원·의원 밀도', 35], ['공원 수', 25]], key: d => `헬스장 ${d.m.gym}곳` },
  { k: 'green', name: '산책 나가기 좋은 동네', short: '숲세권', icon: '🌳', c: '#65a30d', bg: '#f0f7e4', ours: false,
    crit: '공원 수 · 녹지 비율', line: '저녁 산책이 즐거운 동네',
    desc: '도시공원이 많고 동 면적 중 녹지 비율이 높을수록 높아요.',
    w: [['공원 수', 50], ['녹지 비율', 50]], key: d => `녹지 ${d.m.green}%` },
  { k: 'pet', name: '반려동물과 살기 좋은 동네', short: '반려동물', icon: '🐶', c: '#a16207', bg: '#fbf3e4', ours: false,
    crit: '동물병원 · 펫샵 · 공원', line: '반려동물과 함께 걷기 좋은 동네',
    desc: '동물병원 · 펫샵이 가깝고 산책할 공원이 많을수록 높아요.',
    w: [['동물병원 밀도', 45], ['펫샵·용품 밀도', 30], ['공원 수', 25]], key: d => `동물병원 ${d.m.vet}곳` },
  { k: 'total', name: '종합 살기 좋은 동네', short: '종합', icon: '🏆', c: '#0f7f49', bg: '#e8f6ee', ours: true,
    crit: '8개 테마 종합', line: '어느 하나 빠지지 않는 동네',
    desc: '8개 테마 점수를 가중 평균했어요. 1인 가구에게 중요한 안심 귀가 비중이 가장 커요.',
    w: [['안심 귀가', 25], ['슬세권', 15], ['출퇴근', 15], ['가성비', 15], ['뷰티', 10], ['자기관리', 10], ['숲세권', 5], ['반려동물', 5]], key: d => `종합 ${d.s.total}점` },
];
const TH = Object.fromEntries(THEMES.map(t => [t.k, t]));
const ALL_TK = THEMES.map(t => t.k);
const SUBK = ALL_TK.filter(k => k !== 'total');

// 동네 시설 (성적표 '걸어서 닿는 것들' · 비교 '시설 수' 표) : [DongStat 의 자바스크립트 이름, 이름, 단위, 아이콘]
const ALL_FAC = [
  ['cctv', 'CCTV', '대', '📹'], ['lamp', '가로등·보안등', '개', '💡'], ['conv', '편의점', '곳', '🏪'], ['cafe', '카페', '곳', '☕'],
  ['laundry', '세탁소', '곳', '🧺'], ['olive', '드럭스토어', '곳', '💄'], ['hair', '미용실', '곳', '✂️'], ['nail', '네일샵', '곳', '💅'],
  ['hospital', '병원·의원', '곳', '🏥'], ['gym', '헬스장', '곳', '🏋️'], ['park', '공원', '곳', '🌳'], ['vet', '동물병원', '곳', '🐾'], ['petshop', '펫샵·용품', '곳', '🦴'],
];

const hashOf = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;

// =====================================================================
// ★★ 동네 데이터 : DB(find/models.py 의 DongStat)에서 옴. 빈 칸은 값이 없는 것(undefined) → 화면에는 '-' ★★
//   넣는 법 : python manage.py load_dong · count_dong (README 의 'DB 에 넣을 칸')
//   window.DB_DONG = { '서울|관악구|신림동': { conv: 77, monthly: 48, … }, … }  ← find/views.py 의 listings_js
// =====================================================================
const DB = window.DB_DONG || {};
const metricsOf = (sido, gu, dong) => ({ ...(DB[`${sido}|${gu}|${dong}`] || {}) });

// DONGS : 동네 목록 (판다스 DataFrame 의 행 하나 = 동네 하나라고 생각하면 됨)
//   { id: '관악구 신림동'(서울) · '부산 해운대구 우1동'(그 밖), sido: '서울', gk: '서울 관악구', lat, lng, gu, dong, m: 시설·시세 수치, s: 테마별 점수, rank: 테마별 전국 순위, pct: 상위 몇 %, grade: 등급 }
const DONGS = [];
Object.entries(window.NATION_DONGS).forEach(([sido, gus]) => Object.entries(gus).forEach(([gu, list]) => list.split(';').forEach(t => {
  const [dong, lat, lng] = t.split(',');
  DONGS.push({ id: sido === '서울' ? `${gu} ${dong}` : `${sido} ${gu} ${dong}`, sido, gu, gk: `${sido} ${gu}`, dong, lat: +lat, lng: +lng, m: metricsOf(sido, gu, dong), s: {}, rank: {}, pct: {}, grade: {} });
})));

// =====================================================================
// 점수 계산 : 표준화(z-score) → 가중합 → 0~100 점수  (머신러닝 수업의 StandardScaler 와 같은 원리)
//   z = (값 - 평균) / 표준편차   → 단위가 다른 값(CCTV 대수, 거리 m, 월세 만원)을 같은 기준으로 맞춤
//   ★ [추가] 전국은 도시와 시골 차이가 아주 커서(역까지 300m ~ 수십 km) 거리 · 밀도는 로그(np.log1p)로 줄인 다음 계산
//      안 줄이면 먼 지역 몇 곳 때문에 '역까지 200m' 와 '1,500m' 가 거의 같은 점수가 됨
//   점수 = 50 + 16 × z  → 평균 동네가 50점, 5 ~ 99 사이로 자름 / 거리 · 월세처럼 '작을수록 좋은 값'은 neg
//   ★ 재료가 하나라도 빈 동네는 그 테마 점수를 만들지 않음 (빈 칸을 0 으로 치지 않음)
//   ★ DB 에 점수 열(점수_안심귀가 …)을 직접 넣었으면 계산하지 않고 그 값을 씀
//   ★ 가중치를 바꾸려면 RECIPE 의 숫자 (합이 1 이 되게). THEMES 의 w 는 화면 표시용이라 같이 맞춰 주기
// =====================================================================
const val = k => d => d.m[k], neg = k => d => d.m[k] == null ? null : -d.m[k];
const far = k => d => d.m[k] == null ? null : -Math.log1p(d.m[k]);                       // 거리(m) : 가까울수록 좋음
const den = k => d => d.m[k] == null || !d.m.area ? null : Math.log1p(d.m[k] / d.m.area);   // 밀도 = 개수 ÷ 면적 (동이 크면 개수가 많은 게 당연해서 면적으로 나눔)
// [2026-12-24] 가로등 · 보안등은 자료가 있는 시군구가 적고, 드럭스토어는 자료가 없어서 점수에서 뺌 (넣으면 대부분의 동네가 점수를 못 받음). 전세는 거래가 적은 동이 많아 가성비 점수에서 뺌
//   전국 자료를 채우면 되돌리기 → safe : cctv .45, den('lamp') .3, policeDist .25  /  beauty : den('olive') .35, hair .4, nail .25  (THEMES 의 w · crit · desc 도)
const RECIPE = {
  safe: [[.65, den('cctv')], [.35, far('policeDist')]],
  conv: [[.45, den('conv')], [.3, den('cafe')], [.25, den('laundry')]],
  beauty: [[.6, den('hair')], [.4, den('nail')]],
  commute: [[.5, far('subway')], [.2, val('stations')], [.3, den('bus')]],
  afford: [[.7, neg('monthly')], [.15, d => d.s.conv], [.15, d => d.s.commute]],   // 편의 · 역세권 점수를 먼저 계산한 다음
  wellness: [[.4, den('gym')], [.35, den('hospital')], [.25, val('park')]],
  green: [[.5, val('park')], [.5, val('green')]],
  pet: [[.45, den('vet')], [.3, den('petshop')], [.25, val('park')]],
};
// 종합 점수 가중치 (합 1) ★ 1인 가구 기준으로 안심 귀가를 가장 크게 둠 (점수가 있는 테마끼리 다시 나눔)
const TW = { safe: .25, conv: .15, commute: .15, afford: .15, beauty: .1, wellness: .1, green: .05, pet: .05 };
const ok = v => v != null && Number.isFinite(v);
// rows 에 점수를 매김. base = 평균 · 표준편차를 구할 동네들 (전국 모든 동네)
function scoreAll(rows, base) {
  const fit = f => { const a = base.map(f).filter(ok); if (a.length < 2) return null; const mean = a.reduce((x, y) => x + y, 0) / a.length, sd = Math.sqrt(a.reduce((x, y) => x + (y - mean) ** 2, 0) / a.length) || 1; return v => (v - mean) / sd; };
  const all = [...new Set([...base, ...rows])];
  Object.entries(RECIPE).forEach(([k, parts]) => {
    const fs = parts.map(([, f]) => fit(f)), raw = new Map();
    if (fs.every(Boolean)) all.forEach(d => { const vs = parts.map(([, f]) => f(d)); if (vs.every(ok)) raw.set(d, vs.reduce((a, v, i) => a + parts[i][0] * fs[i](v), 0)); });
    const z = fit(d => raw.get(d));
    all.forEach(d => { const own = d.m[`s_${k}`]; if (ok(own)) d.s[k] = Math.round(own); else if (z && raw.has(d)) d.s[k] = lim(Math.round(50 + 16 * z(raw.get(d))), 5, 99); });
  });
  const on = SUBK.filter(k => base.some(d => ok(d.s[k])));   // 점수가 있는 테마
  all.forEach(d => { const own = d.m.s_total; if (ok(own)) d.s.total = Math.round(own); else if (on.length && on.every(k => ok(d.s[k]))) d.s.total = Math.round(on.reduce((a, k) => a + TW[k] * d.s[k], 0) / on.reduce((a, k) => a + TW[k], 0)); });
}
scoreAll(DONGS, DONGS);

// 화면에 보여 줄 것 : 데이터가 있는 테마 · 시설만 (FULL = 그 테마 점수가 모두 있는 동네 → 순위 · 비교 페이지에 나옴)
const TK = ALL_TK.filter(k => DONGS.some(d => ok(d.s[k]))), SUBK_ON = TK.filter(k => k !== 'total');
const FULL = SUBK_ON.length ? DONGS.filter(d => TK.every(k => ok(d.s[k]))) : [];
const FAC = ALL_FAC.filter(([k]) => FULL.length && FULL.every(d => ok(d.m[k])));
const N = FULL.length, ready = N > 0;
const hasM = k => ready && FULL.every(d => ok(d.m[k]));       // 이 수치가 모든 동네에 있는지
const EMPTY = (title, text, link = '') => `<div class="ne-card ne-empty data-empty"><h2>${title}</h2><p>${text}</p>${link}</div>`;

// 등급 : 전국 동 중 백분위 (상위 3% A+ / 10% A / 25% B+ / 40% B / 60% C+ / 75% C / 90% D / 나머지 F)
//   판다스로 쓰면 : df['pct'] = df['score'].rank(ascending=False, pct=True) * 100
//   ★ 등급 기준을 바꾸려면 GRADES 의 숫자만 바꾸기 (메인 '등급 체계' 표도 자동으로 바뀜)
const GRADES = [[3, 'A+'], [10, 'A'], [25, 'B+'], [40, 'B'], [60, 'C+'], [75, 'C'], [90, 'D'], [100, 'F']];
const gradeAt = pct => GRADES.find(([p]) => pct <= p)[1];
const GCLS = { 'A+': 'ap', A: 'a', 'B+': 'bp', B: 'b', 'C+': 'cp', C: 'c', D: 'd', F: 'f' };
const badge = g => `<span class="gr gr-${GCLS[g]}">${g}</span>`;
// RANKED['safe'] = 안심 귀가 점수 높은 순으로 정렬한 동네 목록 (순위 페이지 · 1등 카드에 씀)
const RANKED = {};
TK.forEach(k => {
  RANKED[k] = [...FULL].sort((a, b) => b.s[k] - a.s[k] || (a.m.area || 0) - (b.m.area || 0));
  RANKED[k].forEach((d, i) => { d.rank[k] = i + 1; d.pct[k] = Math.max(1, Math.ceil((i + 1) / N * 100)); d.grade[k] = gradeAt(d.pct[k]); });
});
// 시설 수 전국 백분위 (많을수록 상위)
const FAC_PCT = {};
FAC.forEach(([k]) => {
  const sorted = FULL.map(d => d.m[k]).sort((a, b) => b - a);
  FAC_PCT[k] = v => Math.max(1, Math.ceil((sorted.indexOf(v) + 1) / N * 100));
});
const topPct = (k, v, lowGood) => { const arr = FULL.map(d => d.m[k]).filter(ok); const better = arr.filter(x => lowGood ? x < v : x > v).length; return Math.max(1, Math.ceil((better + 1) / (arr.length || 1) * 100)); };
const priceWord = (k, v) => { const p = topPct(k, v, true); return p <= 30 ? '전국에서 저렴한 편' : p >= 70 ? '전국에서 비싼 편' : '전국 평균쯤'; };

// 태그 · 별명 · 선생님 한마디
const TAG = { safe: '안심귀가', conv: '슬세권', beauty: '뷰티거리', commute: '역세권', afford: '가성비', wellness: '갓생', green: '숲세권', pet: '펫프렌들리' };
const NICK = { safe: '밤길도 든든한 동네', conv: '슬리퍼로 다 되는 동네', beauty: '꾸미기 좋은 동네', commute: '출근길이 짧은 동네', afford: '지갑이 웃는 동네', wellness: '갓생러의 동네', green: '산책러의 동네', pet: '댕댕이가 좋아하는 동네' };
const ADVICE = {
  safe: '밤에는 큰길 위주로 다니고, 집 앞 골목의 가로등과 CCTV를 직접 확인해 보세요.',
  conv: '생필품은 몰아서 사거나 배달을 같이 쓰는 걸 권해요.',
  beauty: '미용실 · 드럭스토어는 옆 동네까지 넓혀서 찾아보세요.',
  commute: '버스 노선과 출퇴근 시간대 소요 시간을 꼭 확인하세요.',
  afford: '예산이 빠듯하면 같은 구의 옆 동네 시세도 비교해 보세요.',
  wellness: '헬스장 · 병원이 먼 편이라 운동 루틴은 집 근처 공원으로 잡아 보세요.',
  green: '공원이 적은 편이라 산책은 가까운 하천길을 찾아보세요.',
  pet: '동물병원이 먼 편이라 24시 병원 위치를 미리 알아 두세요.',
};
FULL.forEach(d => {
  d.tags = SUBK_ON.filter(k => d.pct[k] <= 10).map(k => TAG[k]);
  if (FAC_PCT.cafe && FAC_PCT.cafe(d.m.cafe) <= 7) d.tags.push('카페거리');
  if (FAC_PCT.hospital && FAC_PCT.hospital(d.m.hospital) <= 7) d.tags.push('의료특화');
  if (d.pct.total <= 5) d.tags.push('만능동네');
  const best = [...SUBK_ON].sort((a, b) => d.pct[a] - d.pct[b])[0];
  d.best = best;
  d.worst = [...SUBK_ON].sort((a, b) => d.pct[b] - d.pct[a])[0];
  d.nick = d.pct.total <= 5 ? '빠지는 게 하나도 없는 동네' : NICK[best];
});

// 구 통계 (테마별 동 평균 점수 · 전국 시·군·구 중 순위)  이름이 같은 구(부산 중구 · 대구 중구)가 있어서 '서울 중구' 처럼 시도를 붙여 구분
//   판다스로 쓰면 : df.groupby(['sido', 'gu'])[['safe', 'conv', ...]].mean()
const BY_GU = {}; FULL.forEach(d => (BY_GU[d.gk] = BY_GU[d.gk] || []).push(d));
const GUS = Object.keys(BY_GU);
const GU_STAT = Object.fromEntries(GUS.map(g => {
  const ds = BY_GU[g], mean = k => ds.reduce((a, d) => a + d.m[k], 0) / ds.length;
  const s = Object.fromEntries(TK.map(k => [k, +(ds.reduce((a, d) => a + d.s[k], 0) / ds.length).toFixed(1)]));
  const m = { monthly: hasM('monthly') ? Math.round(mean('monthly')) : null, jeonse: hasM('jeonse') ? Math.round(mean('jeonse') / 100) * 100 : null };
  return [g, { gu: g, sido: ds[0].sido, ds, s, m, rank: {} }];
}));
TK.forEach(k => [...GUS].sort((a, b) => GU_STAT[b].s[k] - GU_STAT[a].s[k]).forEach((g, i) => GU_STAT[g].rank[k] = i + 1));

// 주소 : 직접 적지 않고 base.html 의 window.URLS (Django {% url %} 로 만든 주소)를 씀
//   → naeil/urls.py · 각 앱 urls.py 에서 주소를 바꿔도 JS 를 안 고쳐도 됨
const U = window.URLS || {};
const dongUrl = d => `${U.dongView}?sido=${enc(d.sido)}&gu=${enc(d.gu)}&dong=${enc(d.dong)}`;        // 동네 성적표   (compare 앱)
const guUrl = g => `${U.guView}?name=${enc(g)}`;                                   // 구 상세       (compare 앱)
const themeUrl = k => `${U.theme}?t=${k}`;                                          // 테마 전체 순위 (compare 앱)
const cmpUrl = (a, b) => `${U.dong}?a=${enc(a.id)}${b ? '&b=' + enc(b.id) : ''}`; // 동별비교       (compare 앱)
const guCmpUrl = (a, b) => `${U.gu}?a=${enc(a)}${b ? '&b=' + enc(b) : ''}`;       // 구별비교       (compare 앱)
const mapUrl = d => `${U.listing}?sido=${enc(d.sido)}&gu=${enc(d.gu)}&dong=${enc(d.dong)}`;           // 맞춤매물 지도  (find 앱)
const findDong = (gu, dong, sido) => DONGS.find(d => d.gu === gu && d.dong === dong && (!sido || d.sido === sido));
const findId = id => { const k = String(id).trim().replace(/^서울 /, ''); return DONGS.find(d => d.id === k); };   // '관악구 신림동' · '서울 관악구 신림동' 둘 다 됨
// 구 이름 → 'GU_STAT 열쇠' : '관악구' 처럼 시도가 없으면 처음 나오는 곳 (예전 주소 ?name=마포구 도 그대로 열림)
const guKey = g => !g ? '' : GU_STAT[g] ? g : GUS.find(k => k.endsWith(' ' + g)) || '';
// 구 고르기 <option> 들 (시도별로 묶음)
const guOptions = keys => [...new Set(keys.map(k => k.split(' ')[0]))].map(s => `<optgroup label="${s}">${keys.filter(k => k.startsWith(s + ' ')).map(k => `<option value="${k}">${k}</option>`).join('')}</optgroup>`).join('');
const dongLink = d => `<a href="${dongUrl(d)}" class="dl">${esc(d.dong)}</a>`;
const oursTag = () => '';   // 데이터가 있는 테마만 보여 주므로 '새 데이터 필요' 표시는 이제 안 씀
const notice = `<p class="dr-note">* 전국 ${fmt(N)}개 행정동 기준이에요. 점수는 평균 동네가 50점이 되도록 맞췄어요.</p>`;
// 점수 → 지도 색 (연한 색 → 테마 색)
const shade = (hex, t) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return `rgb(${c.map(v => Math.round(245 + (v - 245) * t)).join(',')})`; };

// 카테고리별 JS 에서 꺼내 쓸 수 있게 공개 (파이썬의 'from data import byId, DONGS ...' 같은 역할)
//   다른 파일에서는 const { byId, DONGS } = window.DR; 로 필요한 것만 꺼냄
window.DR = { byId, PARAM, esc, fmt, lim, enc, won, walk, josa, ok, EMPTY, ready, hasM, scoreAll, metricsOf, FULL, SOURCES, THEMES: THEMES.filter(t => TK.includes(t.k)), TH, TK, SUBK: SUBK_ON, FAC, DONGS, N, RANKED, GRADES, GCLS, badge, FAC_PCT, topPct, priceWord, ADVICE, GUS, GU_STAT, dongUrl, guUrl, themeUrl, cmpUrl, guCmpUrl, mapUrl, findDong, findId, guKey, guOptions, oursTag, notice, shade };
})();
