/* =====================================================================
   내일의 집 - [공통 계산] static/js/naeil.js
   ---------------------------------------------------------------------
   맞춤매물 · 매물 상세 · 동네궁합테스트 결과 · 찜 목록이 같이 쓰는 데이터와 계산
   ※ static/js/data.js 다음에 불러와야 함 (window.DR 의 전국 동 점수 · 시세를 씀)
   꺼내 쓰는 법 :  const { LISTINGS, profile, lCost } = window.NE;
   [수정 2026-12 · 3차] 타깃 = 전국 1인 20·30대 청년 (직장인 · 대학생)
     - 출근지 WORK → 기준점 PLACES (직장인 = 업무지구 / 대학생 = 대학교, 시도 포함)
   [수정 2026-12-24] 전국 기준 : nation.js 의 전국 행정동을 DONGS 에 붙이고, 회사 · 학교에서 60분 안 동네를 시도 구분 없이 비교 (around)
     - 생활 프로필 = 동네궁합테스트 답 + 생활맞춤 '기준점 설정' 에서 고친 값 (Store 의 prof)
   ★ 수정 포인트
     - 기준점 목록 (회사 · 학교) : PLACES (이름 · 시도 · 위도 · 경도)
     - 매물 · 동네 데이터      : DB 에 넣은 것만 보임 (find/models.py 의 Listing · DongStat). 예시 데이터는 없음
     - 출근 시간 · 교통비 계산 : trip() · fare() (지금은 직선거리로 추정, 나중에 길찾기 API 로 교체)
     - 등기 점수 규칙          : reg()
     - 테스트 질문 '나의 하루' : DQ  (성향 질문 MB_QS 는 예전 recommend.js 그대로 옮김)
===================================================================== */
(() => {
if (!window.DR) return;
const { DONGS, findDong, lim, esc, ok } = window.DR;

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
// 지하철 막차 (분, 예 : 서울: 24 * 60) ★ 실제 시간표를 넣으면 '22시 뒤 막차' 칸이 채워짐. 비어 있으면 '-'
const LAST = {};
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

/* ---------- [추가 2026-12-24] 집 구하기 질문 6개 (동네궁합테스트 1단계) ----------
   [수정 2026-12-24] 일반 취향 질문을 우리 서비스에 맞는 질문으로 바꿈 : 안심 귀가 · 생활 편의 · 비용 · 관리(뷰티 · 운동 · 반려동물) · 이동 · 청약
     q · 버튼 글자는 함수로 적으면 직장인 / 대학생에 따라 바뀜 (st = 대학생이면 true)
     사진 이름을 비워 두면('') 글자 버튼으로 나옴.  6번(청약)은 점수에 안 넣고 결과에 청약 안내를 보여 줄지만 정함
   PDF '생활 취향으로 시작하는 추천' : 취향 3개 + 생활 조건 7개 (예전 나의 하루 7 + 성향 8 을 줄임)
   opts 한 줄 = [버튼 글자, 사진 이름(static/images/life/○○.webp), 크게 볼 점수]   점수 키는 LBL 과 같음
   회사 · 학교 · 시각 · 수단은 '생활맞춤 > 기준점 설정' 에서 고른 값을 씀 */
const TASTE = [
  { q: st => `밤 11시, ${st ? '도서관에서 나와' : '야근을 마치고'} 집까지 걸어가요. 가장 먼저 챙기고 싶은 건?`, opts: [['CCTV가 많고 지구대가 가까운 길', 'q1a', { safe: 2 }], ['늦게까지 불 켜진 편의점', 'q1b', { conv: 2 }], ['역에서 집까지 짧은 거리', 'q1c', { commute: 2 }]] },
  { q: () => '이사한 첫 주말, 집 근처에 꼭 있었으면 하는 곳은?', opts: [['산책하기 좋은 공원', 'q2a', { wellness: 1, pet: 1 }], ['편하게 들를 카페와 세탁소', 'q2b', { conv: 2 }], ['바로 등록할 헬스장', 'q2c', { wellness: 2 }]] },
  { q: () => '마음에 드는 방 세 개 중 하나만 골라야 해요. 마지막에 보는 건?', opts: [['월세가 가장 낮은 방', 'q3a', { afford: 3 }], ['동네가 골고루 괜찮은 방', 'q3b', { total: 2 }], ['친구 만나러 나가기 편한 방', 'q3c', { commute: 1, conv: 1 }]] },
  { q: st => `${st ? '통학' : '출퇴근'}과 월세 중 하나를 양보한다면?`, opts: [[st => `${st ? '통학' : '출퇴근'}이 짧으면 월세를 더 낼 수 있어요`, '', { c: 2 }], ['조금 멀어도 월세를 아낄래요', '', { afford: 2 }], ['둘 다 적당한 곳이 좋아요', '', { c: 1, afford: 1 }]] },
  { q: () => '혼자 살면서 가장 자주 갈 것 같은 곳은?', opts: [['미용실 · 네일샵', '', { beauty: 2 }], ['병원 · 약국', '', { wellness: 1 }], ['동물병원 · 펫샵 (반려동물과 살아요)', '', { pet: 3 }], ['딱히 없어요', '', {}]] },
  { q: () => '행복주택 · 매입임대 같은 청약도 함께 볼까요?', opts: [['네, 신청할 수 있는 청약도 볼래요', '', {}], ['일반 전월세만 볼래요', '', {}]] },
];
const APPLY_Q = 5;                                                // 청약 질문 번호 (0부터). 답이 0 이면 결과에 청약 안내
const say = (v, st) => typeof v === 'function' ? v(st) : v;        // 직장인 · 대학생에 따라 바뀌는 글자
// 테스트를 아직 안 했을 때 쓰는 예시 답 (화면 확인용 : 강남 출근 직장인)
const SAMPLE_ANS = { mode2: 'full', who: 'worker', place: 'gangnam', time: '09:00', mode: 'pt', late: '1', remote: 0, hobby: '', taste: [0, 0, 0], f: { night: 0, subway: 1, rent: 1, loud: 1, conv: 1, green: 1, pet: 1 } };

// 답 → 생활 프로필 { who, place, time, mode, late, remote, hobby[], code(MBTI) }
//   예전 방식(번호로 저장된 답)이면 생활패턴은 예시 값으로 채움
function profileOf(a) {
  const life = a.who ? a : SAMPLE_ANS;
  const p = { who: life.who, place: life.place, time: life.time, mode: life.mode, late: life.late, remote: +life.remote || 0, hobby: life.hobby ? [life.hobby] : [], code: '',
    taste: a.mode2 === 'filter' ? [] : a.taste || [], maxT: +a.maxT || 45, budget: +a.budget || 80, daily: a.daily || {} };   // maxT 편도 최대(분) · budget 월 주거 · 교통 예산(만원) · daily 이동수단별 하루 비용(원)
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
    s.prof = { who: cur.who, place: cur.place, time: cur.time, mode: cur.mode, late: cur.late, remote: cur.remote, hobby: cur.hobby[0] || '', maxT: cur.maxT, budget: cur.budget, daily: cur.daily, ...(s.prof || {}), [k]: v };
    if (k === 'who' && v !== 'etc' && s.prof.place !== 'custom' && W(s.prof.place).type !== v) s.prof.place = PLACES.find(w => w.type === v).id;
  });
}
const goWord = p => p.who === 'student' ? '통학' : p.who === 'etc' ? '이동' : '출근';
const regionOf = p => W(p.place).sido;
const profLine = p => `${WHO[p.who]} · ${W(p.place).n} ${p.time} · ${MODE[p.mode]}${p.remote ? ` · ${p.who === 'student' ? '온라인 수업' : '재택'} 주 ${p.remote}일` : ''}`;

/* ---------- 동네 : 전국 행정동 (data.js 가 nation.js 로 만든 목록) ---------- */
const NO_MAP = {};      // 행정동이 아닌 이름 → 지도에서 묶을 행정동 (지금은 없음)
const sidoOf = d => (d && d.sido) || '서울';
const dongsIn = sido => DONGS.filter(d => sidoOf(d) === sido);

/* ---------- 동네 좌표 (출근 시간 계산용) ---------- */
// 실제 행정동 가운데 좌표 (nation.js)
const coordOf = d => ({ lat: d.lat, lng: d.lng });

/* ---------- 출근 시간 · 교통비 (직선거리로 추정) ---------- */
// 대중교통 = 15분(역까지 + 대기 + 역에서 회사) + 거리 × 2.6분 / 자차 = 8분 + 거리 × 4.2분 / 자전거 = 4분 + 거리 × 5.2분
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 88);
const days = p => (5 - p.remote) * 4.3;   // 한 달 출근일
const trip = (pt, p, m = p.mode) => { const k = km(pt, W(p.place)); return m === 'car' ? Math.round(8 + k * 4.2) : m === 'walk' ? Math.round(4 + k * 5.2) : Math.round(15 + k * 2.6); };
// 교통비 (만원) : 대중교통 = 기본요금 왕복 × 출근일 과 기후동행카드 중 싼 쪽 (기후동행카드는 서울로 다닐 때만) / 자차 = 유류비 + 주차비 10만 / 자전거 = 0
// ★ 요금은 예시 값 → 실제 요금으로 바꾸기 (FARE)
const FARE = { base: 0.155, pass: 6.2, fuel: 0.17, kmPerL: 12, parking: 10 };
const r1 = v => Math.round(v * 10) / 10;
const estFare = (pt, p, m = p.mode) => {   // 거리로 추정한 한 달 교통비
  const k = km(pt, W(p.place)), n = days(p);
  if (m === 'walk') return 0;
  if (m === 'car') return r1(k * 2 * n / FARE.kmPerL * FARE.fuel + FARE.parking);
  return r1(W(p.place).sido === '서울' ? Math.min(FARE.base * 2 * n, FARE.pass) : FARE.base * 2 * n);
};
// 한 달 교통비 : 이동수단별 하루 비용(원)을 입력했으면 그 값 × 한 달 이동일, 비워 뒀으면 거리로 추정
const fare = (pt, p, m = p.mode) => p.daily && p.daily[m] != null ? r1(p.daily[m] * days(p) / 10000) : estFare(pt, p, m);
const walkMin = m => Math.max(1, Math.round(m / 67));   // 걸음 분속 67m (약 4km/h)
// 밤 10시에 회사 · 학교에서 출발했을 때 막차까지 남는 시간 (분, 대중교통만 · 아니면 null)
const margin = (pt, p) => p.mode !== 'pt' || !LAST[regionOf(p)] ? null : LAST[regionOf(p)] - 22 * 60 - trip(pt, p);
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
//   데이터가 없는 값은 null : sc 는 점수가 있는 항목만, tot 는 점수가 하나도 없으면 null, cost 는 월세가 없으면 null
function scoreOf(d, p, w) {
  const pt = coordOf(d), t = trip(pt, p), sc = { c: lim(Math.round(100 * (1 - (t - 15) / 75)), 0, 100) };
  Object.keys(w).forEach(k => { if (k !== 'c' && ok(d.s[k])) sc[k] = d.s[k]; });
  const ks = Object.keys(sc), sum = ks.reduce((a, k) => a + (w[k] || 0), 0), rent = ok(d.m.monthly) ? Math.round(d.m.monthly) : null, fee = ok(d.m.fee) ? r1(d.m.fee) : 0, f = fare(pt, p);
  return { t, sc, rent, fee, fare: f, tot: ks.length > 1 && sum ? Math.round(ks.reduce((a, k) => a + (w[k] || 0) * sc[k], 0) / sum) : null, cost: rent === null ? null : r1(rent + fee + f) };
}
const byBest = (a, b) => (b.tot ?? -1) - (a.tot ?? -1) || a.t - b.t;   // 점수 높은 순, 점수가 없으면 가까운 순
const nz = (v, unit = '') => v == null ? '-' : v + unit;                  // 값이 없으면 '-'

/* ---------- 매물 (DB) ---------- */
// 넣는 곳 : 관리자 페이지 /admin/ → 매물, 또는 python manage.py load_listing 매물.csv  (find/models.py 의 Listing)
// 한 줄 : { id, sido, gu, dong, kind, type, dep 보증금, rent 월세, fee 관리비(만원), area, floor, built, st 역, walk, lat, lng, mort 근저당, market 시세, f 등기 확인, dir, road, opt, tags }
const LISTINGS = (window.DB_LISTINGS || []).map(l => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, typeof v === 'string' ? v.replace(/[<>]/g, '') : v])));   // 꺾쇠는 빼서 화면이 깨지지 않게
LISTINGS.forEach(l => { l.d = DONGS.find(d => sidoOf(d) === l.sido && d.gu === l.gu && d.dong === l.dong); if (l.d && l.lat == null) Object.assign(l, coordOf(l.d)); });
const HOMES = LISTINGS.filter(l => l.d || console.warn(`매물 ${l.id} : '${l.sido} ${l.gu} ${l.dong}' 동네를 찾지 못해 뺐어요`));
const allHomes = () => HOMES;
// [추가 2026-12-24] 실거래 건물 · 청약(상세 페이지의 dtItem) → 매물 한 줄과 같은 모양. 자료에 없는 값은 null → 화면에 '-'
//   pi 위치 번호 · ui 주택형(거래) 번호.  행정동을 모르고 시군구만 알면 그 시군구 동네들의 평균을 씀 (d.avg)
const mean = vs => { const a = vs.filter(ok); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
function areaOf(sido, gu) {
  const ds = DONGS.filter(d => sidoOf(d) === sido && (d.gu === gu || d.gu.startsWith(gu + ' '))); if (!gu || !ds.length) return null;
  const all = k => Object.fromEntries([...new Set(ds.flatMap(d => Object.keys(d[k])))].map(n => [n, mean(ds.map(d => d[k][n]))]));
  const s = all('s'); Object.keys(s).forEach(k => { s[k] = s[k] == null ? null : Math.round(s[k]); });
  return { id: '', avg: true, sido, gu, dong: '', gk: `${sido} ${gu}`, lat: mean(ds.map(d => d.lat)), lng: mean(ds.map(d => d.lng)), s, m: all('m'), pct: {}, grade: {}, rank: {} };
}
function wrap(x, pi = 0, ui = 0) {
  const pl = x.places[pi] || x.places[0], u = pl.units[ui] || pl.units[0] || {}, d = (pl.dong && DONGS.find(a => sidoOf(a) === pl.sido && a.gu === pl.gu && a.dong === pl.dong)) || areaOf(pl.sido, pl.gu);
  const at = pl.lat != null ? pl : d ? coordOf(d) : { lat: null, lng: null }, far = d && d.m.subway;
  return { id: x.id, x, pl, u, src: x.src, d, sido: pl.sido || '', gu: pl.gu || '', dong: pl.dong || pl.gu || x.where || '', kind: u.kind || '', type: x.type, title: x.title, url: x.url, dep: u.dep ?? null, rent: u.rent ?? null, fee: null, area: u.area ?? null,
    floor: null, built: x.built ?? null, st: '가까운 역', walk: ok(far) ? walkMin(far) : null, lat: at.lat, lng: at.lng, mort: null, market: null, f: {}, dir: null, road: null, opt: null, note: '', tags: [] };
}
const saved = id => { const it = ((window.Store ? Store.get() : {}).items || {})[id]; return it ? { ...wrap(it.x, it.pi, it.ui), ...(it.st ? { st: it.st, walk: it.walk } : {}) } : null; };   // 찜 · 비교에 담을 때 저장해 둔 실거래 · 청약
const L = id => HOMES.find(l => l.id === +id) || saved(id);

/* ---------- 매물 계산 ---------- */
const man = v => v >= 10000 ? (v % 10000 ? r1(v / 10000) + '억' : v / 10000 + '억') : v.toLocaleString() + '만';
const price = l => l.dep == null ? '금액은 공고문 확인' : `${/분양|매매/.test(l.kind) ? l.kind + ' ' : ''}${man(r1(l.dep))}${l.rent ? ' / ' + l.rent : ''}`;
// 전세는 보증금을 연 4.5%(예시) 이자로 바꿔서 월 비용처럼 비교
const eqRent = l => l.kind === '전세' ? r1(l.dep * 0.045 / 12) : l.kind === '월세' ? l.rent : null;      // 분양 · 매매 · 금액 모름은 null
const lCost = (l, p, m) => eqRent(l) == null ? null : r1(eqRent(l) + (l.fee || 0) + (l.src && !sameRegion(l, p) ? 0 : fare(l, p, m)));
// 같은 동 월세 중간값(data.js 의 m.monthly)과 차이 (전세는 null)
const gapOf = l => l.kind === '월세' && l.d && ok(l.d.m.monthly) ? Math.round(l.rent - l.d.m.monthly) : null;
// 등기 점수 : 100점에서 시작해서 위험 신호마다 감점 ★ 규칙은 팀에서 정해서 바꾸기
function reg(l) {
  if (!l.market) return { ratio: null, s: null, cls: 'none', lv: '자료 없음' };   // 등기 자료가 없는 실거래 · 청약
  const ratio = Math.round((l.mort + l.dep) / l.market * 100);
  let s = 100;
  if (l.mort > 0) s -= 8;
  if (ratio >= 90) s -= 40; else if (ratio >= 70) s -= 20;
  if (!l.f.owner) s -= 30; if (l.f.seize) s -= 30; if (l.f.trust) s -= 30; if (l.f.recent) s -= 10; if (!l.f.ins) s -= 10;
  s = Math.max(0, s);
  return { ratio, s, cls: s >= 85 ? 'ok' : s >= 65 ? 'warn' : 'bad', lv: s >= 85 ? '안심' : s >= 65 ? '주의' : '위험' };
}
const detailUrl = id => (saved(id) || {}).url || (window.URLS && URLS.detail ? URLS.detail.replace(/\/0\/$/, `/${id}/`) : `/find/listing/${id}/`);
// 배지 HTML
const gapBadge = l => { const g = gapOf(l); return g === null ? '' : g <= -2 ? `<span class="ne-bd ok">시세보다 ${-g}만 저렴</span>` : g >= 5 ? `<span class="ne-bd warn">시세보다 ${g}만 비쌈</span>` : '<span class="ne-bd soft">시세 수준</span>'; };
// 매물까지 출근 · 통학 시간 글자 (다른 지역 매물이면 시간 대신 지역 이름)
const sameRegion = (l, p) => l.lat != null && km(l, W(p.place)) <= 40;   // 회사 · 학교에서 40km 안이면 이동 시간 · 교통비를 계산 (시도가 달라도 됨)
// 회사 · 학교에서 60분 안 동네 (전국, 시도 구분 없음)
const around = p => {
  const ls = DONGS.filter(d => trip(coordOf(d), p) <= 60);
  return ls.length > 4 ? ls : [...DONGS].sort((a, b) => trip(coordOf(a), p) - trip(coordOf(b), p)).slice(0, 20);   // 외진 곳이면 가까운 20곳
};
const tripTxt = (l, p) => sameRegion(l, p) ? `${goWord(p)} ${trip(l, p)}분` : `${l.sido} 매물`;
const photoOf = l => `${(window.URLS || {}).img || ''}${{ 원룸: 'room_one', 오피스텔: 'room_officetel', 셰어하우스: 'room_share' }[l.type] || 'room_two'}.webp`;   // 방 유형별 예시 사진 (AI 로 만든 이미지)
const tagTxt = t => t === '셰어' ? '셰어하우스' : '단기 계약 가능';
const regBadge = l => { const g = reg(l); return g.s == null ? `<span class="ne-bd ${l.src === 'apply' ? 'ok' : 'soft'}">${l.src === 'apply' ? '청약' : '실거래'}</span>` : `<span class="ne-bd ${g.cls}">등기 ${g.lv} ${g.s}점</span>`; };

window.NE = { wrap, areaOf, say, APPLY_Q, around, allHomes, byBest, nz, FINDER, TASTE, placesOf, NO_MAP, photoOf, WEIGHT, LBL, weightsOf, scoreOf, WORK, PLACES, W, WHO, REGIONS, LAST, MODE, HOB, DQ, LIFE_KEYS, MB_QS, AX, DESC, nameOf, SAMPLE_ANS, profileOf, profile, setLife, goWord, regionOf, profLine, days, estFare, sidoOf, dongsIn, margin, mm, sameRegion, tripTxt, tagTxt, coordOf, km, trip, fare, walkMin, r1, LISTINGS, L, man, price, eqRent, lCost, gapOf, reg, detailUrl, gapBadge, regBadge, lim };
})();
