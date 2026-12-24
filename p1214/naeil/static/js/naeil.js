/* =====================================================================
   내일의 집 - [공통 계산] static/js/naeil.js
   ---------------------------------------------------------------------
   맞춤매물 · 매물 상세 · 동네궁합테스트 결과 · 찜 목록이 같이 쓰는 데이터와 계산
   ※ static/js/data.js 다음에 불러와야 함 (window.DR 의 서울 전체 동 점수 · 시세를 씀)
   꺼내 쓰는 법 :  const { LISTINGS, profile, lCost } = window.NE;
   [수정 2026-12 · 3차] 타깃 = 전국 1인 20·30대 청년 (직장인 · 대학생)
     - 출근지 WORK → 기준점 PLACES (직장인 = 업무지구 / 대학생 = 대학교, 시도 포함)
     - 서울 밖 예시 동네 NATION (부산 · 대구 · 대전) 을 DONGS 에 붙임
   [수정 2026-12-24] 전국 기준 : nation.js 의 전국 행정동을 DONGS 에 붙이고, 회사 · 학교에서 60분 안 동네를 시도 구분 없이 비교 (around)
     - 생활 프로필 = 동네궁합테스트 답 + 생활맞춤 '기준점 설정' 에서 고친 값 (Store 의 prof)
   ★ 수정 포인트
     - 기준점 목록 (회사 · 학교) : PLACES (이름 · 시도 · 위도 · 경도)
     - 서울 밖 예시 동네        : NATION
     - 매물 (예시 22개)        : LISTINGS → 매물 모델(DB)을 만들면 JSON API 로 바꾸기
     - 출근 시간 · 교통비 계산 : trip() · fare() (지금은 직선거리로 추정, 나중에 길찾기 API 로 교체)
     - 등기 점수 규칙          : reg()
     - 테스트 질문 '나의 하루' : DQ  (성향 질문 MB_QS 는 예전 recommend.js 그대로 옮김)
===================================================================== */
(() => {
if (!window.DR) return;
const { DONGS, findDong, lim, esc } = window.DR;

/* ---------- 기준점 : 회사(업무지구) · 학교 ---------- */
// type : worker 직장인 / student 대학생   sido : 그 기준점이 있는 지역 → 그 지역 동네만 비교
// ★ 실제 서비스에서는 카카오맵 주소 검색으로 아무 곳이나 고르게 하면 됨 (지금은 예시 17곳)
const PLACES = [
  { id: 'gangnam', type: 'worker', n: '강남 · 역삼', sido: '서울', lat: 37.498, lng: 127.028 },
  { id: 'yeouido', type: 'worker', n: '여의도', sido: '서울', lat: 37.522, lng: 126.924 },
  { id: 'gwanghwamun', type: 'worker', n: '광화문 · 시청', sido: '서울', lat: 37.571, lng: 126.977 },
  { id: 'pangyo', type: 'worker', n: '판교', sido: '경기', lat: 37.395, lng: 127.111 },
  { id: 'guro', type: 'worker', n: '구로 · 가산', sido: '서울', lat: 37.482, lng: 126.882 },
  { id: 'magok', type: 'worker', n: '마곡', sido: '서울', lat: 37.560, lng: 126.825 },
  { id: 'seomyeon', type: 'worker', n: '부산 서면', sido: '부산', lat: 35.158, lng: 129.059 },
  { id: 'daegu', type: 'worker', n: '대구 동성로', sido: '대구', lat: 35.869, lng: 128.596 },
  { id: 'dunsan', type: 'worker', n: '대전 둔산', sido: '대전', lat: 36.351, lng: 127.379 },
  { id: 'snu', type: 'student', n: '서울대학교', sido: '서울', lat: 37.460, lng: 126.952 },
  { id: 'yonsei', type: 'student', n: '연세대학교', sido: '서울', lat: 37.566, lng: 126.938 },
  { id: 'korea', type: 'student', n: '고려대학교', sido: '서울', lat: 37.589, lng: 127.032 },
  { id: 'khu', type: 'student', n: '경희대학교', sido: '서울', lat: 37.596, lng: 127.052 },
  { id: 'pnu', type: 'student', n: '부산대학교', sido: '부산', lat: 35.233, lng: 129.079 },
  { id: 'pknu', type: 'student', n: '부경대학교', sido: '부산', lat: 35.134, lng: 129.103 },
  { id: 'knu', type: 'student', n: '경북대학교', sido: '대구', lat: 35.888, lng: 128.611 },
  { id: 'cnu', type: 'student', n: '충남대학교', sido: '대전', lat: 36.369, lng: 127.345 },
];
// [추가 2026-12-24] 'custom' = 생활맞춤 > 주소 검색으로 고른 곳 (Store 의 prof.custom · 구 중심 좌표로 추정)
// [추가 2026-12-24] 이름 검색으로 고를 수 있는 학교 · 회사 (static/js/places.js) : 자주 찾는 곳(PLACES)과 달리 버튼으로는 안 보임
const FINDER = [...PLACES, ...Object.entries(window.MORE_PLACES || {}).flatMap(([type, ls]) => ls.map(([n, sido, area, lat, lng, alias]) => ({ id: `${type}-${n}`, type, n, sido, area, lat, lng, alias })))];
const W = id => (id === 'custom' && window.Store && (Store.get().prof || {}).custom) || FINDER.find(w => w.id === id) || PLACES[0];
const placesOf = who => who === 'etc' ? PLACES : PLACES.filter(w => w.type === who);   // '그 외' 는 회사 · 학교 모두에서 고름
const WORK = PLACES;   // 예전 이름 (다른 파일에서 NE.WORK 를 써도 동작하게)
const WHO = { worker: '직장인', student: '대학생', etc: '그 외' };
const REGIONS = Object.keys(window.NATION_DONGS || { 서울: 1 });   // 전국 17개 시도
// 지하철 막차 (예시, 분) ★ 실제 노선 시간표로 바꾸기
const LAST = { 서울: 24 * 60, 부산: 23 * 60 + 30, 대구: 23 * 60 + 30, 대전: 23 * 60 + 30 };
const MODE = { pt: '대중교통', car: '자차', walk: '자전거 · 도보' };
const HOB = { gym: '헬스', park: '공원 산책', cafe: '카페', lib: '도서관' };

/* ---------- 동네궁합테스트 질문 ---------- */
// 1단계 '나의 하루' (생활패턴) 7개 : 앞 질문의 답(a)에 따라 문장 · 보기가 바뀜 (직장인 ↔ 대학생)
//   opts(a) → [[버튼 글자, 저장 값], …]   저장은 값 그대로 (예 : a.who = 'student', a.place = 'pnu')
const isSt = a => a.who === 'student';
const DQ = [
  { k: 'who', q: () => '지금 어떤 생활을 하고 있나요?', sub: () => '직장인은 회사, 대학생은 학교를 기준으로 동네를 찾아요', opts: () => [['직장인', 'worker'], ['대학생', 'student']] },
  { k: 'place', q: a => isSt(a) ? '다니는 학교는 어디인가요?' : '회사는 어디쯤인가요?', sub: () => '출퇴근 · 통학 시간과 교통비 계산에 써요', opts: a => PLACES.filter(w => w.type === (a.who || 'worker')).map(w => [w.n, w.id]) },
  { k: 'time', q: a => isSt(a) ? '첫 수업은 보통 몇 시인가요?' : '몇 시까지 출근해야 하나요?', sub: () => '하루 미리보기의 출발 시각을 정해요', opts: () => [['오전 8시', '08:00'], ['오전 9시', '09:00'], ['오전 10시', '10:00']] },
  { k: 'mode', q: () => '주로 어떻게 다닐 건가요?', sub: () => '수단에 따라 시간과 교통비가 달라져요', opts: () => [['대중교통', 'pt'], ['자차', 'car'], ['자전거 · 도보', 'walk']] },
  { k: 'late', q: a => isSt(a) ? '수업 · 알바로 밤 10시 넘어 귀가하는 날은요?' : '야근으로 밤 10시 넘어 퇴근하는 날은요?', sub: () => '많을수록 밤길 안전을 더 크게 봐요', opts: () => [['거의 없어요', '0'], ['주 1~2회', '1'], ['주 3회 이상', '3']] },
  { k: 'remote', q: a => isSt(a) ? '온라인 수업은요?' : '재택근무는요?', sub: () => '집에 있는 날이 많으면 생활 편의를 크게 봐요', opts: () => [['없어요', 0], ['주 1~2일', 2], ['주 3일 이상', 3]] },
  { k: 'hobby', q: () => '쉬는 날 가장 자주 하는 건?', sub: () => '취미에 맞는 동네 점수를 더 크게 봐요', opts: () => [['헬스', 'gym'], ['공원 산책', 'park'], ['카페', 'cafe'], ['도서관', 'lib'], ['딱히 없어요', '']] },
];
const LIFE_KEYS = DQ.map(q => q.k);
// 2단계 성향 질문 (예전 recommend.js 의 MB_QS 그대로) : [축, 질문, 왼쪽 답, 오른쪽 답]
const MB_QS = [
  ['H', '금요일 밤에 나는', '동네 술집 · 카페에서 사람 구경', '집에서 조용히 넷플릭스'],
  ['T', '약속이 생기면', '지하철 타고 어디든 간다', '동네 안에서 해결하는 게 좋다'],
  ['B', '집을 고를 때 더 중요한 건', '한 푼이라도 싼 월세', '조금 비싸도 살기 좋은 곳'],
  ['G', '주말 오후에 하고 싶은 건', '미용실 · 쇼핑으로 리프레시', '공원 산책으로 리프레시'],
  ['H', '집 앞 골목이', '북적북적 활기찬 게 좋다', '한적하고 조용한 게 좋다'],
  ['T', '출근길에 참을 수 있는 건', '사람 많은 지하철 30분', '마을버스 타고 20분'],
  ['B', '남는 돈이 생기면', '저축이 먼저', '생활 만족이 먼저'],
  ['G', '동네에 하나만 더 생긴다면', '올리브영', '큰 공원'],
];
const AX = { H: ['H', 'Q'], T: ['T', 'W'], B: ['B', 'P'], G: ['G', 'N'] };
const ADJ = { HT: '도심 효율', HW: '골목 탐험', QT: '칼퇴 귀가', QW: '동네 산책' };
const NOUN = { BG: '알뜰 멋쟁이', BN: '실속 자연인', PG: '관리왕', PN: '힐링 추구러' };
const DESC = {
  H: '사람 많고 활기찬 동네에서 에너지를 얻어요', Q: '조용하고 한적한 동네에서 쉬는 걸 좋아해요',
  T: '역 가까운 게 최우선, 어디든 빨리 가고 싶어요', W: '동네 안에서 걸어서 생활하는 걸 좋아해요',
  B: '같은 조건이면 무조건 싼 곳', P: '돈을 조금 더 내도 생활의 질이 중요해요',
  G: '꾸미고 관리하는 게 즐거워요', N: '자연 속에서 쉬는 게 진짜 휴식이에요',
};
const nameOf = code => `${ADJ[code[0] + code[1]]} ${NOUN[code[2] + code[3]]}`;

/* ---------- [추가 2026-12-24] 생활 취향 질문 3개 (동네궁합테스트 1단계) ----------
   PDF '생활 취향으로 시작하는 추천' : 취향 3개 + 생활 조건 7개 (예전 나의 하루 7 + 성향 8 을 줄임)
   opts 한 줄 = [버튼 글자, 사진 이름(static/images/life/○○.webp), 크게 볼 점수]   점수 키는 LBL 과 같음
   회사 · 학교 · 시각 · 수단은 '생활맞춤 > 기준점 설정' 에서 고른 값을 씀 */
const TASTE = [
  { q: '집에 돌아오는 길, 어떤 순간에 마음이 놓이나요?', opts: [['늦은 밤에도 골목이 환할 때', 'q1a', { safe: 2 }], ['집 가까이에 가게가 열려 있을 때', 'q1b', { conv: 2 }], ['역에서 금방 집에 도착할 때', 'q1c', { commute: 2 }]] },
  { q: '쉬는 날 오후, 어디에 있고 싶나요?', opts: [['나무가 많은 산책길', 'q2a', { green: 2 }], ['동네 카페 창가 자리', 'q2b', { conv: 1, beauty: 1 }], ['가볍게 땀 흘리는 운동 공간', 'q2c', { wellness: 2 }]] },
  { q: '월급이나 용돈이 남으면 어디에 쓰나요?', opts: [['월세를 아끼고 저축해요', 'q3a', { afford: 2 }], ['내 방을 마음에 들게 꾸며요', 'q3b', { total: 2 }], ['친구들을 불러 밥을 먹어요', 'q3c', { conv: 1, commute: 1 }]] },
];
// 테스트를 아직 안 했을 때 쓰는 예시 답 (화면 확인용 : 강남 출근 직장인)
const SAMPLE_ANS = { mode2: 'full', who: 'worker', place: 'gangnam', time: '09:00', mode: 'pt', late: '1', remote: 0, hobby: '', taste: [0, 0, 0], f: { night: 0, subway: 1, rent: 1, loud: 1, conv: 1, green: 1, pet: 1 } };

// 답 → 생활 프로필 { who, place, time, mode, late, remote, hobby[], code(MBTI) }
//   예전 방식(번호로 저장된 답)이면 생활패턴은 예시 값으로 채움
function profileOf(a) {
  const life = a.who ? a : SAMPLE_ANS;
  const p = { who: life.who, place: life.place, time: life.time, mode: life.mode, late: life.late, remote: +life.remote || 0, hobby: life.hobby ? [life.hobby] : [], code: '',
    taste: a.mode2 === 'filter' ? [] : a.taste || [], maxT: +a.maxT || 45, budget: +a.budget || 80 };   // maxT 편도 최대(분) · budget 월 주거 · 교통 예산(만원)
  if (p.who !== 'etc' && p.place !== 'custom' && W(p.place).type !== p.who) p.place = PLACES.find(w => w.type === p.who).id;
  if (a.mode2 === 'full' && a.mb && a.mb.length) {
    p.code = Object.keys(AX).map(ax => {
      const [x, y] = AX[ax], picks = MB_QS.map((q, i) => (q[0] === ax && a.mb[i] != null ? AX[ax][a.mb[i]] : null)).filter(Boolean);
      return picks.filter(c => c === x).length >= picks.filter(c => c === y).length ? x : y;
    }).join('');
  }
  return p;
}
// 지금 프로필 → { p, ans, sample }
//   ans  : 동네궁합테스트 답 (없으면 예시)
//   prof : 생활맞춤 '기준점 설정' 에서 고친 생활패턴 (테스트 답보다 우선)
function profile() {
  const st = window.Store ? Store.get() : {}, ans = st.ans || SAMPLE_ANS;
  return { p: profileOf({ ...ans, ...(st.prof || {}) }), ans, sample: !st.prof && !(st.ans && st.ans.who), noTest: !st.ans };   // sample 기준점 미설정 · noTest 테스트 전
}
// 기준점 설정에서 값 하나 바꾸기 (예 : setLife('place', 'pnu'))
function setLife(k, v) {
  Store.update(s => {
    const cur = profileOf({ ...(s.ans || SAMPLE_ANS), ...(s.prof || {}) });
    s.prof = { who: cur.who, place: cur.place, time: cur.time, mode: cur.mode, late: cur.late, remote: cur.remote, hobby: cur.hobby[0] || '', maxT: cur.maxT, budget: cur.budget, ...(s.prof || {}), [k]: v };
    if (k === 'who' && v !== 'etc' && s.prof.place !== 'custom' && W(s.prof.place).type !== v) s.prof.place = PLACES.find(w => w.type === v).id;
  });
}
const goWord = p => p.who === 'student' ? '통학' : p.who === 'etc' ? '이동' : '출근';
const regionOf = p => W(p.place).sido;
const profLine = p => `${WHO[p.who]} · ${W(p.place).n} ${p.time} · ${MODE[p.mode]}${p.remote ? ` · ${p.who === 'student' ? '온라인 수업' : '재택'} 주 ${p.remote}일` : ''}`;

/* ---------- 서울 밖 예시 동네 (부산 · 대구 · 대전) ----------
   data.js 는 서울 행정동만 있어서, 비슷한 서울 동네 점수를 본떠 만든 예시 동네를 붙임
   [시도, 구, 동, 위도, 경도, 월세 중간값(만원), 본뜬 서울 동]
   ★ 전국 데이터를 넣으면 이 표 대신 진짜 점수로 바꾸기 */
const NATION = [
  ['부산', '부산진구', '부전동', 35.158, 129.060, 42, '마포구 서교동'],
  ['부산', '금정구', '장전동', 35.231, 129.085, 35, '동대문구 회기동'],
  ['부산', '남구', '대연동', 35.134, 129.098, 38, '종로구 혜화동'],
  ['대전', '서구', '둔산동', 36.351, 127.385, 40, '노원구 공릉1동'],
  ['대전', '유성구', '궁동', 36.362, 127.346, 30, '관악구 대학동'],
  ['대구', '북구', '산격동', 35.892, 128.608, 31, '서대문구 신촌동'],
  ['대구', '중구', '동인동', 35.866, 128.603, 36, '종로구 혜화동'],
];
DONGS.forEach(d => { if (!d.sido) d.sido = '서울'; });
NATION.forEach(([sido, gu, dong, lat, lng, monthly, like]) => {
  const id = `${sido} ${gu} ${dong}`;
  if (DONGS.some(d => d.id === id)) return;
  const b = DONGS.find(d => d.id === like), c = JSON.parse(JSON.stringify(b));
  const cheaper = b.m.monthly - monthly;
  c.s.afford = lim(c.s.afford + cheaper, 0, 100);
  Object.assign(c, { id, gu, dong, sido, lat, lng, example: true });
  c.m.monthly = monthly; c.m.deposit = Math.round(c.m.deposit * monthly / b.m.monthly);
  DONGS.push(c);
});
// 전국 행정동 (nation.js) : 서울 말고는 점수 데이터가 없어서 비슷한 규모의 서울 동네 점수를 본뜬 예시
//   SIDO_P = 월세 · 전세 배율 (서울 = 1, 예시)  ★ 전국 실데이터를 넣으면 이 부분을 바꾸기
const SIDO_P = { 부산: .68, 대구: .6, 인천: .72, 광주: .55, 대전: .6, 울산: .58, 세종: .68, 경기: .82, 강원: .52, 충북: .5, 충남: .52, 전북: .48, 전남: .45, 경북: .47, 경남: .52, 제주: .68 };
const NO_MAP = { 성수동: '성수2가3동', 화곡동: '화곡1동', 잠실동: '잠실3동', 부전동: '부전1동', 장전동: '장전1동', 대연동: '대연1동', 둔산동: '둔산1동', 궁동: '온천2동', 산격동: '산격1동' };   // 행정동이 아닌 이름 → 지도 경계에서 묶을 행정동
const CENTER = {};   // 실제 행정동 가운데 좌표
(() => {
  const seoul = DONGS.filter(d => d.sido === '서울'), calm = seoul.filter(d => d.pct.conv > 65), had = new Set(DONGS.map(d => d.id));
  Object.entries(window.NATION_DONGS || {}).forEach(([sido, gus]) => Object.entries(gus).forEach(([gu, list]) => list.split(';').forEach(t => {
    const [dong, lat, lng] = t.split(','), at = { lat: +lat, lng: +lng };
    if (sido === '서울') { CENTER[`${gu} ${dong}`] = at; return; }
    const id = `${sido} ${gu} ${dong}`; if (had.has(id)) return;
    const h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 2147483647, 7), rural = /[읍면]$/.test(dong), from = rural ? calm : seoul, b = from[h % from.length], q = .88 + (h >> 5) % 25 / 100, f = SIDO_P[sido] * (rural ? .85 : 1);
    const monthly = Math.round(55 * f * q), s = { ...b.s, afford: lim(b.s.afford + Math.round((b.m.monthly - monthly) * .6), 0, 100) };
    DONGS.push({ ...b, id, sido, gu, dong, ...at, example: true, reg: undefined, s, m: { ...b.m, monthly, jeonse: Math.round(21000 * f * q / 100) * 100, deposit: Math.round(b.m.deposit * f / 10) * 10 } });
  })));
})();
const sidoOf = d => (d && d.sido) || '서울';
const dongsIn = sido => DONGS.filter(d => sidoOf(d) === sido);

/* ---------- 동네 좌표 (출근 시간 계산용) ---------- */
// 구 중심 좌표 (대략) + 동 이름으로 만든 작은 오차 → 동마다 조금씩 다른 위치
// ★ 행정동 중심 좌표 파일(공공데이터)을 구하면 DONG_C 에 채우거나 이 함수만 바꾸면 됨
const GU_C = {
  종로구: [37.594, 126.977], 중구: [37.560, 126.996], 용산구: [37.531, 126.981], 성동구: [37.551, 127.041], 광진구: [37.546, 127.086],
  동대문구: [37.581, 127.055], 중랑구: [37.598, 127.093], 성북구: [37.589, 127.017], 강북구: [37.640, 127.011], 도봉구: [37.669, 127.032],
  노원구: [37.652, 127.075], 은평구: [37.619, 126.927], 서대문구: [37.578, 126.937], 마포구: [37.560, 126.908], 양천구: [37.524, 126.856],
  강서구: [37.551, 126.849], 구로구: [37.494, 126.856], 금천구: [37.460, 126.900], 영등포구: [37.522, 126.910], 동작구: [37.498, 126.951],
  관악구: [37.467, 126.945], 서초구: [37.473, 127.031], 강남구: [37.496, 127.063], 송파구: [37.505, 127.115], 강동구: [37.550, 127.147],
};
const DONG_C = {};   // 매물이 있는 동은 매물 좌표로 채움 (아래 LISTINGS 다음)
const hashOf = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7);
function coordOf(d) {
  if (d.lat) return { lat: d.lat, lng: d.lng };
  if (DONG_C[d.id]) return DONG_C[d.id];
  if (CENTER[d.id]) return CENTER[d.id];   // [추가 2026-12-24] 실제 행정동 가운데 좌표 (nation.js)
  const c = GU_C[d.gu] || [37.55, 126.98], h = hashOf(d.id);
  return { lat: c[0] + ((h % 100) / 100 - 0.5) * 0.024, lng: c[1] + ((Math.floor(h / 100) % 100) / 100 - 0.5) * 0.03 };
}

/* ---------- 출근 시간 · 교통비 (직선거리로 추정) ---------- */
// 대중교통 = 15분(역까지 + 대기 + 역에서 회사) + 거리 × 2.6분 / 자차 = 8분 + 거리 × 4.2분 / 자전거 = 4분 + 거리 × 5.2분
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 88);
const days = p => (5 - p.remote) * 4.3;   // 한 달 출근일
const trip = (pt, p, m = p.mode) => { const k = km(pt, W(p.place)); return m === 'car' ? Math.round(8 + k * 4.2) : m === 'walk' ? Math.round(4 + k * 5.2) : Math.round(15 + k * 2.6); };
// 교통비 (만원) : 대중교통 = 기본요금 왕복 × 출근일 과 기후동행카드 중 싼 쪽 / 자차 = 유류비 + 주차비 10만 / 자전거 = 0
// ★ 요금은 예시 값 → 실제 요금으로 바꾸기 (FARE)
const FARE = { base: 0.155, pass: 6.2, fuel: 0.17, kmPerL: 12, parking: 10 };
const r1 = v => Math.round(v * 10) / 10;
const fare = (pt, p, m = p.mode) => {
  const k = km(pt, W(p.place)), n = days(p);
  if (m === 'walk') return 0;
  if (m === 'car') return r1(k * 2 * n / FARE.kmPerL * FARE.fuel + FARE.parking);
  return r1(Math.min(FARE.base * 2 * n, FARE.pass));
};
const walkMin = m => Math.max(1, Math.round(m / 67));   // 걸음 분속 67m (약 4km/h)
// 밤 10시에 회사 · 학교에서 출발했을 때 막차까지 남는 시간 (분, 대중교통만 · 아니면 null)
const margin = (pt, p) => p.mode !== 'pt' ? null : (LAST[regionOf(p)] || 23 * 60 + 30) - 22 * 60 - trip(pt, p);
const mm = v => v >= 60 ? `${Math.floor(v / 60)}시간${v % 60 ? ' ' + (v % 60) + '분' : ''}` : `${v}분`;

/* ---------- 생활만족도 : 가중치 · 점수 (동네궁합테스트 결과 · 생활맞춤 페이지가 같이 씀) ---------- */
// scoreOf(d, p, w) → { t 편도 분, sc 항목별 점수, tot 생활만족도, cost 한 달 생활비(월세 중간값 + 관리비 7만 + 교통비) }
// 유형별 크게 볼 점수 (예전 그대로) / commute 는 '내 출근지까지 시간' 점수(c)로 봄
const WEIGHT = { H: { conv: 2 }, Q: { safe: 2 }, T: { c: 2 }, W: { conv: 1, green: 1 }, B: { afford: 2 }, P: { total: 2 }, G: { beauty: 2 }, N: { green: 2, pet: 1 } };
const LBL = { c: '이동 시간', commute: '역세권', safe: '안심 귀가', conv: '슬세권', afford: '가성비', beauty: '뷰티', wellness: '자기관리', green: '숲세권', pet: '반려동물', total: '종합' };
// 생활패턴 → 가중치 ★ 숫자를 바꾸면 결과 순위가 바뀜
function weightsOf(p) {
  const w = { c: 3, safe: 2, conv: 2 };
  if (p.late === '3') w.safe += 2; else if (p.late === '1') w.safe += 1;
  if (p.remote >= 3) { w.c -= 2; w.conv += 1; }
  if (p.who === 'student') w.afford = (w.afford || 0) + 1;   // 대학생은 가성비를 조금 더 크게
  const HOBBY_W = { gym: { wellness: 1.5 }, park: { green: 1.5 }, cafe: { conv: 1 }, lib: { wellness: 1 } };   // 쉬는 날 취미 → 볼 점수
  Object.entries(HOBBY_W[p.hobby[0]] || {}).forEach(([k, v]) => w[k] = (w[k] || 0) + v);
  // 생활 취향 3문항 → 고른 답의 점수를 더함
  (p.taste || []).forEach((k, i) => Object.entries(TASTE[i]?.opts[k]?.[2] || {}).forEach(([a, v]) => w[a] = (w[a] || 0) + v));
  [...(p.code || '')].forEach(c => Object.entries(WEIGHT[c]).forEach(([k, v]) => w[k] = (w[k] || 0) + v));
  return w;
}
function scoreOf(d, p, w) {
  const pt = coordOf(d), t = trip(pt, p);
  const sc = { c: lim(Math.round(100 * (1 - (t - 15) / 75)), 0, 100) };
  Object.keys(w).forEach(k => { if (k !== 'c') sc[k] = d.s[k]; });
  const sum = Object.values(w).reduce((a, b) => a + b, 0);
  return { t, sc, rent: d.m.monthly, fee: 7, fare: fare(pt, p), tot: Math.round(Object.entries(w).reduce((a, [k, v]) => a + v * sc[k], 0) / sum), cost: r1(d.m.monthly + 7 + fare(pt, p)) };
}

/* ---------- 매물 (예시 22개 : 서울 15 · 부산 3 · 대구 2 · 대전 2) ---------- */
// gu · dong 은 data.js 의 서울 행정동 이름, 또는 위 NATION 의 동 이름과 같아야 함 (동네 점수 · 시세를 찾음)
// sido : 서울 밖 매물만 적기 / tags : '단기' 단기 계약 가능, '셰어' 셰어하우스
// dep 보증금 · rent 월세 · fee 관리비 (만원) / mort 근저당 · market 매매 시세 (만원) / f 등기부 확인 결과
const F0 = { owner: true, seize: false, trust: false, recent: false, ins: true };
const LISTINGS = [
  { id: 1, gu: '관악구', dong: '신림동', kind: '월세', type: '원룸', dep: 500, rent: 45, fee: 7, area: 23, floor: 3, built: 2016, st: '신림역', walk: 6, lat: 37.4846, lng: 126.9293, mort: 12000, market: 32000, f: F0, note: '역에서 오르막길', dir: '남향', road: 50, opt: '도어락 · CCTV' },
  { id: 2, gu: '관악구', dong: '신림동', kind: '월세', type: '원룸', dep: 1000, rent: 42, fee: 6, area: 20, floor: 2, built: 2006, st: '신림역', walk: 11, lat: 37.4872, lng: 126.9255, mort: 8000, market: 26000, f: F0, dir: '동향', road: 200, opt: '도어락' },
  { id: 3, gu: '관악구', dong: '청룡동', kind: '월세', type: '원룸', dep: 300, rent: 52, fee: 8, area: 26, floor: 5, built: 2019, st: '서울대입구역', walk: 4, lat: 37.4790, lng: 126.9530, mort: 0, market: 30000, f: F0, dir: '남향', road: 120, opt: '도어락 · 공동현관' },
  { id: 4, gu: '마포구', dong: '망원1동', kind: '월세', type: '원룸', dep: 1000, rent: 58, fee: 8, area: 24, floor: 4, built: 2015, st: '망원역', walk: 7, lat: 37.5560, lng: 126.9030, mort: 10000, market: 35000, f: F0, dir: '남동향', road: 300, opt: '도어락 · CCTV' },
  { id: 5, gu: '성동구', dong: '성수동', kind: '월세', type: '오피스텔', dep: 1000, rent: 72, fee: 12, area: 27, floor: 9, built: 2021, st: '성수역', walk: 5, lat: 37.5446, lng: 127.0560, mort: 0, market: 38000, f: F0, dir: '서향', road: 40, opt: '경비실 · CCTV' },
  { id: 6, gu: '동대문구', dong: '회기동', kind: '월세', type: '원룸', dep: 500, rent: 40, fee: 5, area: 19, floor: -1, built: 1998, st: '회기역', walk: 8, lat: 37.5895, lng: 127.0575, mort: 15000, market: 24000, f: { ...F0, recent: true }, dir: '북향', road: 150, opt: '없음' },
  { id: 7, gu: '강서구', dong: '화곡동', kind: '전세', type: '투룸', dep: 18000, rent: 0, fee: 6, area: 38, floor: 3, built: 2012, st: '화곡역', walk: 9, lat: 37.5413, lng: 126.8400, mort: 9000, market: 24000, f: { ...F0, ins: false }, dir: '남향', road: 250, opt: '도어락' },
  { id: 8, gu: '동작구', dong: '상도1동', kind: '월세', type: '원룸', dep: 1000, rent: 46, fee: 7, area: 22, floor: 2, built: 2010, st: '장승배기역', walk: 6, lat: 37.5040, lng: 126.9405, mort: 6000, market: 27000, f: F0, dir: '남서향', road: 180, opt: '도어락' },
  { id: 9, gu: '노원구', dong: '공릉1동', kind: '월세', type: '원룸', dep: 500, rent: 38, fee: 6, area: 21, floor: 3, built: 2013, st: '공릉역', walk: 5, lat: 37.6255, lng: 127.0730, mort: 5000, market: 25000, f: F0, dir: '동향', road: 90, opt: '도어락 · 공동현관' },
  { id: 10, gu: '종로구', dong: '혜화동', kind: '전세', type: '원룸', dep: 14000, rent: 0, fee: 7, area: 23, floor: 4, built: 2017, st: '혜화역', walk: 6, lat: 37.5862, lng: 127.0018, mort: 0, market: 22000, f: F0, dir: '남향', road: 220, opt: '도어락 · CCTV' },
  { id: 11, gu: '송파구', dong: '잠실동', kind: '월세', type: '오피스텔', dep: 2000, rent: 85, fee: 14, area: 30, floor: 12, built: 2020, st: '잠실새내역', walk: 4, lat: 37.5085, lng: 127.0830, mort: 0, market: 52000, f: F0, dir: '남향', road: 60, opt: '경비실 · CCTV' },
  { id: 12, gu: '관악구', dong: '대학동', kind: '월세', type: '원룸', dep: 300, rent: 39, fee: 6, area: 18, floor: 2, built: 2008, st: '신림역', walk: 14, lat: 37.4700, lng: 126.9370, mort: 4000, market: 21000, f: F0, note: '역까지 버스 이용', dir: '남향', road: 400, opt: '도어락', tags: ['단기'] },
  { id: 13, gu: '성북구', dong: '안암동', kind: '월세', type: '원룸', dep: 300, rent: 45, fee: 6, area: 17, floor: 3, built: 2012, st: '안암역', walk: 4, lat: 37.5862, lng: 127.0290, mort: 3000, market: 22000, f: F0, dir: '동향', road: 150, opt: '도어락', tags: ['단기'] },
  { id: 14, gu: '서대문구', dong: '신촌동', kind: '월세', type: '원룸', dep: 1000, rent: 55, fee: 7, area: 20, floor: 4, built: 2017, st: '신촌역', walk: 6, lat: 37.5592, lng: 126.9370, mort: 9000, market: 33000, f: F0, dir: '남향', road: 80, opt: '도어락 · CCTV' },
  { id: 15, gu: '서대문구', dong: '신촌동', kind: '월세', type: '셰어하우스', dep: 100, rent: 38, fee: 5, area: 12, floor: 2, built: 2010, st: '신촌역', walk: 8, lat: 37.5610, lng: 126.9395, mort: 0, market: 40000, f: F0, dir: '서향', road: 200, opt: '공용 주방 · 세탁기', tags: ['셰어', '단기'] },
  { id: 16, sido: '부산', gu: '부산진구', dong: '부전동', kind: '월세', type: '오피스텔', dep: 1000, rent: 48, fee: 10, area: 25, floor: 11, built: 2020, st: '서면역', walk: 3, lat: 35.1580, lng: 129.0600, mort: 0, market: 28000, f: F0, dir: '남향', road: 40, opt: '경비실 · CCTV' },
  { id: 17, sido: '부산', gu: '금정구', dong: '장전동', kind: '월세', type: '원룸', dep: 200, rent: 32, fee: 4, area: 18, floor: 3, built: 2014, st: '부산대역', walk: 7, lat: 35.2310, lng: 129.0850, mort: 4000, market: 18000, f: F0, dir: '동향', road: 120, opt: '도어락', tags: ['단기'] },
  { id: 18, sido: '부산', gu: '남구', dong: '대연동', kind: '월세', type: '원룸', dep: 300, rent: 36, fee: 5, area: 19, floor: 4, built: 2015, st: '대연역', walk: 5, lat: 35.1340, lng: 129.0980, mort: 5000, market: 20000, f: F0, dir: '남향', road: 150, opt: '도어락 · 공동현관', tags: ['단기'] },
  { id: 19, sido: '대전', gu: '서구', dong: '둔산동', kind: '월세', type: '원룸', dep: 500, rent: 38, fee: 6, area: 22, floor: 4, built: 2016, st: '시청역', walk: 6, lat: 36.3510, lng: 127.3850, mort: 6000, market: 21000, f: F0, dir: '남향', road: 90, opt: '도어락' },
  { id: 20, sido: '대전', gu: '유성구', dong: '궁동', kind: '월세', type: '원룸', dep: 200, rent: 29, fee: 4, area: 17, floor: 2, built: 2011, st: '월드컵경기장역', walk: 12, lat: 36.3620, lng: 127.3460, mort: 3000, market: 15000, f: F0, note: '학교까지 도보 통학', dir: '동향', road: 300, opt: '도어락', tags: ['단기'] },
  { id: 21, sido: '대구', gu: '북구', dong: '산격동', kind: '월세', type: '원룸', dep: 300, rent: 30, fee: 4, area: 19, floor: 3, built: 2013, st: '버스 정류장', walk: 3, lat: 35.8920, lng: 128.6080, mort: 4000, market: 16000, f: F0, note: '지하철 대신 버스 통학', dir: '남동향', road: 250, opt: '도어락', tags: ['단기'] },
  { id: 23, gu: '양천구', dong: '목3동', kind: '전세', type: '빌라', dep: 23200, rent: 0, fee: 5, area: 49, floor: 1, built: 2014, st: '가까운 역', walk: 9, lat: 37.5460, lng: 126.8640, mort: 0, market: 34000, f: F0, dir: '남향', road: 160, opt: '도어락 · 공동현관' },
  { id: 24, gu: '양천구', dong: '목3동', kind: '월세', type: '원룸', dep: 800, rent: 51, fee: 6, area: 19, floor: 3, built: 2017, st: '가까운 역', walk: 7, lat: 37.5472, lng: 126.8655, mort: 5000, market: 26000, f: F0, dir: '남동향', road: 210, opt: '도어락 · CCTV' },
  { id: 25, gu: '양천구', dong: '목3동', kind: '월세', type: '빌라', dep: 2800, rent: 64, fee: 7, area: 59, floor: 5, built: 2016, st: '가까운 역', walk: 10, lat: 37.5452, lng: 126.8662, mort: 7000, market: 38000, f: F0, dir: '남향', road: 90, opt: '도어락' },
  { id: 26, gu: '양천구', dong: '목3동', kind: '월세', type: '빌라', dep: 2700, rent: 62, fee: 8, area: 59, floor: 2, built: 2011, st: '가까운 역', walk: 8, lat: 37.5480, lng: 126.8632, mort: 9000, market: 36000, f: F0, dir: '동향', road: 130, opt: '도어락' },
  { id: 27, gu: '양천구', dong: '목3동', kind: '전세', type: '투룸', dep: 26400, rent: 0, fee: 6, area: 43, floor: 4, built: 2018, st: '가까운 역', walk: 6, lat: 37.5466, lng: 126.8622, mort: 0, market: 39000, f: F0, dir: '남향', road: 240, opt: '도어락 · CCTV' },
  { id: 22, sido: '대구', gu: '중구', dong: '동인동', kind: '전세', type: '원룸', dep: 9000, rent: 0, fee: 5, area: 22, floor: 5, built: 2018, st: '중앙로역', walk: 6, lat: 35.8660, lng: 128.6030, mort: 0, market: 15000, f: F0, dir: '남향', road: 100, opt: '도어락 · CCTV' },
];
LISTINGS.forEach(l => { l.sido = l.sido || '서울'; l.tags = l.tags || []; const d = l.sido === '서울' ? findDong(l.gu, l.dong) : DONGS.find(x => x.id === `${l.sido} ${l.gu} ${l.dong}`); l.d = d; if (d && !DONG_C[d.id]) DONG_C[d.id] = { lat: l.lat, lng: l.lng }; });

/* ---------- [추가 2026-12-24] 서울 전체 예시 매물 10,034건 ----------
   맞춤매물 지도에서 구 · 동별 매물 수를 보여 주려고 규칙으로 만든 예시 (위 LISTINGS 의 서울 매물 포함)
   같은 번호는 항상 같은 매물 (동 이름과 순서로 시드를 정함) · 시세는 data.js 의 동 월세 · 전세 중간값 기준
   ★ 매물 모델(DB)을 만들면 allSeoul() 을 JSON API 로 바꾸기 / 구별 개수는 GU_CNT */
const GU_CNT = { 종로구: 395, 중구: 329, 용산구: 369, 성동구: 433, 광진구: 393, 동대문구: 347, 중랑구: 411, 성북구: 444, 강북구: 306, 도봉구: 291, 노원구: 435, 은평구: 356, 서대문구: 315, 마포구: 384, 양천구: 419, 강서구: 450, 구로구: 369, 금천구: 240, 영등포구: 403, 동작구: 366, 관악구: 496, 서초구: 424, 강남구: 596, 송파구: 638, 강동구: 425 };
let ALL = null;
function allSeoul() {
  if (ALL) return ALL;
  ALL = LISTINGS.filter(l => l.sido === '서울');
  let id = 1000;
  Object.entries(GU_CNT).forEach(([gu, cnt]) => {
    const ds = DONGS.filter(d => d.gu === gu && d.sido === '서울' && !NO_MAP[d.dong]);
    let seed = hashOf(gu + '매물') || 1; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let n = cnt - ALL.filter(l => l.gu === gu).length; n > 0; n--) {
      const d = ds[Math.floor(r() * ds.length)], c = coordOf(d), t = r();
      const [type, a0, a1, k] = t < .46 ? ['원룸', 16, 27, 1] : t < .66 ? ['오피스텔', 20, 33, 1.25] : t < .84 ? ['빌라', 36, 60, 1.18] : ['투룸', 32, 48, 1.3];
      const q = .86 + r() * .3, je = r() < .3, area = Math.round(a0 + r() * (a1 - a0)), jeonse = Math.round(d.m.jeonse * k * q * .85 / 100) * 100;
      const dep = je ? jeonse : [300, 500, 800, 1000, 1000, 2000, 3000][Math.floor(r() * 7)], market = Math.round(jeonse * (1.25 + r() * .5) / 100) * 100;
      const l = { id: ++id, sido: '서울', gu, dong: d.dong, kind: je ? '전세' : '월세', type, dep, rent: je ? 0 : Math.round(d.m.monthly * k * q - (dep - 1000) * .0045), fee: 4 + Math.floor(r() * (type === '오피스텔' ? 9 : 5)), area,
        floor: r() < .04 ? -1 : 1 + Math.floor(r() * (type === '오피스텔' ? 14 : 5)), built: 1995 + Math.floor(r() * 30), st: '가까운 역', walk: Math.max(2, Math.round(d.m.subway / 67 + (r() - .5) * 5)),
        lat: c.lat + (r() - .5) * .008, lng: c.lng + (r() - .5) * .01, mort: r() < .45 ? 0 : Math.round(market * r() * .3 / 100) * 100, market, f: { ...F0, recent: r() < .04, ins: r() > .06 },
        dir: ['남향', '남동향', '동향', '서향', '북향'][Math.floor(r() * 5)], road: 30 + Math.floor(r() * 37) * 10, opt: ['도어락', '도어락 · CCTV', '도어락 · 공동현관', '없음'][Math.floor(r() * 4)], tags: r() < .05 ? ['단기'] : [], d };
      ALL.push(l);
    }
  });
  return ALL;
}
// 전국 예시 매물 : 서울 10,034건 + 다른 시도는 동마다 3~13건 (번호는 20001 부터)
let NATION_L = null;
function allHomes() {
  if (NATION_L) return NATION_L;
  NATION_L = [...allSeoul(), ...LISTINGS.filter(l => l.sido !== '서울')];
  let id = 20000;
  DONGS.forEach(d => {
    if (d.sido === '서울' || NO_MAP[d.dong]) return;
    let seed = hashOf(d.id + '매물') || 1; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let n = 3 + Math.floor(r() * 11); n > 0; n--) {
      const t = r(), [type, a0, a1, k] = t < .46 ? ['원룸', 16, 27, 1] : t < .62 ? ['오피스텔', 20, 33, 1.25] : t < .82 ? ['빌라', 36, 60, 1.18] : ['투룸', 32, 48, 1.3];
      const q = .86 + r() * .3, je = r() < .3, jeonse = Math.round(d.m.jeonse * k * q * .85 / 100) * 100, dep = je ? jeonse : [200, 300, 500, 500, 1000, 1000, 2000][Math.floor(r() * 7)], market = Math.round(jeonse * (1.25 + r() * .5) / 100) * 100;
      NATION_L.push({ id: ++id, sido: d.sido, gu: d.gu, dong: d.dong, kind: je ? '전세' : '월세', type, dep, rent: je ? 0 : Math.max(12, Math.round(d.m.monthly * k * q - (dep - 500) * .0045)), fee: 3 + Math.floor(r() * (type === '오피스텔' ? 8 : 4)), area: Math.round(a0 + r() * (a1 - a0)),
        floor: r() < .03 ? -1 : 1 + Math.floor(r() * (type === '오피스텔' ? 14 : 5)), built: 1995 + Math.floor(r() * 30), st: '가까운 정류장', walk: 2 + Math.floor(r() * 9), lat: d.lat + (r() - .5) * .008, lng: d.lng + (r() - .5) * .01,
        mort: r() < .45 ? 0 : Math.round(market * r() * .3 / 100) * 100, market, f: { ...F0, recent: r() < .04, ins: r() > .06 }, dir: ['남향', '남동향', '동향', '서향', '북향'][Math.floor(r() * 5)], road: 30 + Math.floor(r() * 37) * 10, opt: ['도어락', '도어락 · CCTV', '도어락 · 공동현관', '없음'][Math.floor(r() * 4)], tags: r() < .05 ? ['단기'] : [], d });
    }
  });
  return NATION_L;
}
const L = id => LISTINGS.find(l => l.id === +id) || (+id > 1000 ? allSeoul().find(l => l.id === +id) : undefined) || (+id > 20000 ? allHomes().find(l => l.id === +id) : undefined);

/* ---------- 매물 계산 ---------- */
const man = v => v >= 10000 ? (v % 10000 ? r1(v / 10000) + '억' : v / 10000 + '억') : v.toLocaleString() + '만';
const price = l => `${man(l.dep)}${l.rent ? ' / ' + l.rent : ''}`;
// 전세는 보증금을 연 4.5%(예시) 이자로 바꿔서 월 비용처럼 비교
const eqRent = l => l.kind === '전세' ? r1(l.dep * 0.045 / 12) : l.rent;
const lCost = (l, p, m) => r1(eqRent(l) + l.fee + fare(l, p, m));
// 같은 동 월세 중간값(data.js 의 m.monthly)과 차이 (전세는 null)
const gapOf = l => l.kind === '월세' && l.d ? l.rent - l.d.m.monthly : null;
// 등기 점수 : 100점에서 시작해서 위험 신호마다 감점 ★ 규칙은 팀에서 정해서 바꾸기
function reg(l) {
  const ratio = Math.round((l.mort + l.dep) / l.market * 100);
  let s = 100;
  if (l.mort > 0) s -= 8;
  if (ratio >= 90) s -= 40; else if (ratio >= 70) s -= 20;
  if (!l.f.owner) s -= 30; if (l.f.seize) s -= 30; if (l.f.trust) s -= 30; if (l.f.recent) s -= 10; if (!l.f.ins) s -= 10;
  s = Math.max(0, s);
  return { ratio, s, cls: s >= 85 ? 'ok' : s >= 65 ? 'warn' : 'bad', lv: s >= 85 ? '안심' : s >= 65 ? '주의' : '위험' };
}
const detailUrl = id => (window.URLS && URLS.detail ? URLS.detail.replace(/\/0\/$/, `/${id}/`) : `/find/listing/${id}/`);
// 배지 HTML
const gapBadge = l => { const g = gapOf(l); return g === null ? '' : g <= -2 ? `<span class="ne-bd ok">시세보다 ${-g}만 저렴</span>` : g >= 5 ? `<span class="ne-bd warn">시세보다 ${g}만 비쌈</span>` : '<span class="ne-bd soft">시세 수준</span>'; };
// 매물까지 출근 · 통학 시간 글자 (다른 지역 매물이면 시간 대신 지역 이름)
const sameRegion = (l, p) => km(l, W(p.place)) <= 40;   // 회사 · 학교에서 40km 안이면 이동 시간 · 교통비를 계산 (시도가 달라도 됨)
// 회사 · 학교에서 60분 안 동네 (전국, 시도 구분 없음)
const around = p => {
  const ls = DONGS.filter(d => trip(coordOf(d), p) <= 60);
  return ls.length > 4 ? ls : [...DONGS].sort((a, b) => trip(coordOf(a), p) - trip(coordOf(b), p)).slice(0, 20);   // 외진 곳이면 가까운 20곳
};
const tripTxt = (l, p) => sameRegion(l, p) ? `${goWord(p)} ${trip(l, p)}분` : `${l.sido} 매물`;
const photoOf = l => `${(window.URLS || {}).img || ''}${{ 원룸: 'room_one', 오피스텔: 'room_officetel', 셰어하우스: 'room_share' }[l.type] || 'room_two'}.webp`;   // 방 유형별 예시 사진 (AI 로 만든 이미지)
const tagTxt = t => t === '셰어' ? '셰어하우스' : '단기 계약 가능';
const regBadge = l => { const g = reg(l); return `<span class="ne-bd ${g.cls}">등기 ${g.lv} ${g.s}점</span>`; };

window.NE = { around, allHomes, FINDER, TASTE, placesOf, allSeoul, NO_MAP, GU_C, photoOf, WEIGHT, LBL, weightsOf, scoreOf, WORK, PLACES, W, WHO, REGIONS, LAST, MODE, HOB, DQ, LIFE_KEYS, MB_QS, AX, DESC, nameOf, SAMPLE_ANS, profileOf, profile, setLife, goWord, regionOf, profLine, NATION, sidoOf, dongsIn, margin, mm, sameRegion, tripTxt, tagTxt, coordOf, km, trip, fare, walkMin, r1, LISTINGS, L, man, price, eqRent, lCost, gapOf, reg, detailUrl, gapBadge, regBadge, lim };
})();
