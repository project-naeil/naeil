/* =====================================================================
   내일의 집 - [공통 데이터] static/js/data.js
   ---------------------------------------------------------------------
   처음 naeil 프로젝트의 static/js/script.js(예시 데이터 부분) + static/js/data.js 를 합친 파일
   서울 전체 행정동 예시 점수 · 등급 · 순위를 계산해서 window.DR 로 공개함
     맞춤매물 지도(find.js) · 동네 성적표 · 비교 · 순위(compare.js) · 궁합테스트(recommend.js) · 데이터출처(etc.js) 가 모두 이 데이터를 씀
   ★ 불러오는 순서 : base.html 의 window.URLS → data.js → 카테고리 JS (각 html 의 {% block sub_js %} / {% block extra_js %})
   ★ 숫자는 전부 화면 구성용 예시 데이터. 진짜 데이터가 생기면 '3' 의 makeMetrics 함수만 바꾸면 됨
   ---------------------------------------------------------------------
   1. 7개 동 예시 점수 (regions) · 안심점수 계산 도우미   ← 원래 script.js 맨 위
   2. 서울 25개 구 · 전체 행정동 이름 (SEOUL_DONGS)        ← 원래 script.js '메인배너 동네 검색'
   3. 서울 전체 동 점수 · 등급 · 순위 (window.DR)           ← 원래 data.js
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
   1. 7개 동 예시 점수 + 안심점수 계산 도우미 (맞춤매물 지도 오른쪽 점수 패널이 씀)
===================================================================== */
// f : 안전·편의·뷰티 점수 / d : 점수 이유에 쓰는 상세 수치
// rent : 매물 종류별 시세 배율 (서울 평균 = 1) / subway : 가까운 역까지(m) / hospital : 반경 500m 병원·약국 수
const regions = [
  { name: '서울 관악구 신림동',   f: { 안전: 74, 편의: 88, 뷰티: 81 }, d: { cctv: 10, police: 420, lamp: 118, conv: 11, cafe: 18, laundry: 3, olive: 2, hair: 8, nail: 4 }, subway: 250, hospital: 12, rent: { 원룸: .82, 투룸: .9, 오피스텔: .85, 빌라: .88, 아파트: .95 } },
  { name: '서울 관악구 대학동',   f: { 안전: 82, 편의: 76, 뷰티: 68 }, d: { cctv: 14, police: 320, lamp: 142, conv: 7, cafe: 9, laundry: 3, olive: 0, hair: 5, nail: 2 }, subway: 650, hospital: 5, rent: { 원룸: .72, 투룸: .78, 오피스텔: .8, 빌라: .8, 아파트: .85 } },
  { name: '서울 마포구 서교동',   f: { 안전: 85, 편의: 93, 뷰티: 90 }, d: { cctv: 16, police: 300, lamp: 150, conv: 14, cafe: 32, laundry: 2, olive: 3, hair: 14, nail: 7 }, subway: 300, hospital: 14, rent: { 원룸: 1.18, 투룸: 1.12, 오피스텔: 1.15, 빌라: 1.1, 아파트: 1.2 } },
  { name: '서울 성동구 성수동',   f: { 안전: 76, 편의: 87, 뷰티: 92 }, d: { cctv: 11, police: 480, lamp: 120, conv: 10, cafe: 26, laundry: 2, olive: 3, hair: 12, nail: 8 }, subway: 350, hospital: 10, rent: { 원룸: 1.22, 투룸: 1.15, 오피스텔: 1.25, 빌라: 1.1, 아파트: 1.3 } },
  { name: '서울 동대문구 회기동', f: { 안전: 62, 편의: 80, 뷰티: 58 }, d: { cctv: 7, police: 650, lamp: 90, conv: 9, cafe: 12, laundry: 4, olive: 1, hair: 4, nail: 1 }, subway: 200, hospital: 9, rent: { 원룸: .8, 투룸: .85, 오피스텔: .82, 빌라: .85, 아파트: .9 } },
  { name: '서울 송파구 잠실동',   f: { 안전: 88, 편의: 91, 뷰티: 84 }, d: { cctv: 18, police: 280, lamp: 165, conv: 13, cafe: 20, laundry: 2, olive: 2, hair: 10, nail: 5 }, subway: 280, hospital: 16, rent: { 원룸: 1.3, 투룸: 1.25, 오피스텔: 1.2, 빌라: 1.15, 아파트: 1.6 } },
  { name: '서울 강서구 화곡동',   f: { 안전: 70, 편의: 78, 뷰티: 66 }, d: { cctv: 9, police: 520, lamp: 105, conv: 8, cafe: 10, laundry: 3, olive: 1, hair: 5, nail: 2 }, subway: 450, hospital: 8, rent: { 원룸: .78, 투룸: .82, 오피스텔: .8, 빌라: .78, 아파트: .85 } },
];
// 서울 평균 (예시) : 상세 수치 / 매물 종류별 보증금·월세(만원)
const AVG_D = { cctv: 11, police: 450, lamp: 120, conv: 9, cafe: 14, laundry: 2, olive: 1, hair: 7, nail: 3, subway: 400, hospital: 9 };
const AVG_RENT = { 원룸: [1000, 60], 투룸: [3000, 80], 오피스텔: [1500, 75], 빌라: [3000, 70], 아파트: [10000, 130] };
const PROP_LABEL = { 원룸: '원룸', 투룸: '투·쓰리룸', 오피스텔: '오피스텔', 빌라: '빌라', 아파트: '아파트' };
let curProp = '원룸';   // 선택한 매물 종류

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// [수정] 병원 · 약국은 실용 → 편의로 옮김 (대표님 의견 : 집값 · 교통이 아니라 생활 편의에 가까움)
// 실용성 = 시세(50%) + 역까지 거리(50%) — 매물 종류에 따라 시세 점수가 바뀜
function practical(r, prop = curProp) {
  const rentS = clamp(Math.round(75 + (1 - r.rent[prop]) * 80), 40, 98);
  const subS = clamp(Math.round(100 - (r.subway - 150) / 6), 40, 100);
  return Math.round(rentS * .5 + subS * .5);
}
// [추가] 편의 = 편의점 · 카페 · 세탁소 점수(80%) + 병원 · 약국(20%)
function convenience(r) {
  const hosS = clamp(Math.round(50 + r.hospital * 3.5), 40, 100);
  return Math.round(r.f.편의 * .8 + hosS * .2);
}
// 매물 종류별 시세 [보증금, 월세] (만원)
const rentOf = (r, prop = curProp) => {
  const [dep, mon] = AVG_RENT[prop];
  return [Math.round(dep * r.rent[prop] / 100) * 100, Math.round(mon * r.rent[prop])];
};
// 점수 4개 + 종합(평균) 다시 계산 (매물 종류를 바꾸면 실용성이 바뀜)
function refreshScores() {
  regions.forEach(r => {
    r.s = { ...r.f, 편의: convenience(r), 실용성: practical(r) };
    r.total = Math.round(FKEYS.reduce((a, k) => a + r.s[k], 0) / FKEYS.length);
  });
}
const FKEYS = ['안전', '편의', '실용성'];   // [수정] 뷰티 뺌 → 종합 = 안전 · 편의 · 실용 평균 (뷰티 점수 f.뷰티 는 데이터에만 남겨 둠)
// [추가] 화면에 보이는 항목 이름 (데이터 키 안전 · 편의 · 뷰티 · 실용성은 그대로 두고 보이는 이름만 바꿈)
//   ★ 이름을 바꾸려면 여기 name 만 고치기 → 오른쪽 점수 카드 · 막대 · '왜 이 점수일까요?' 에 같이 반영
//     (score.html 카드 안 글자는 처음 그려질 때 이 값으로 덮어씀)
const CAT = {
  안전: { name: '안전', icon: '🛡️' },
  편의: { name: '편의', icon: '🏪' },
  뷰티: { name: '뷰티', icon: '💄' },      // 화면에서는 안 씀
  실용성: { name: '실용', icon: '💰' },    // [수정] 서비스 기준 이름 : 안전 · 편의 · 실용
};
const catName = k => (CAT[k] ? CAT[k].name : k);

// 점수 색 : 80점 이상 좋음(초록) / 70~79 보통(노랑) / 70 미만 나쁨(빨강)
const GOOD = '#16a34a', MID = '#f5b301', BAD = '#ef4444';
const color = s => s >= 80 ? GOOD : s >= 70 ? MID : BAD;
const gradeOf = s => s >= 80 ? ['좋음', '#e8f7ee', '#15803d'] : s >= 70 ? ['보통', '#fff6dc', '#b07d00'] : ['주의', '#feecec', '#dc2626'];
// [수정] '나쁨' → '주의' (지도 범례와 같은 말로)
refreshScores();


/* =====================================================================
   2. 서울 25개 구 · 전체 행정동 이름 (구 : '동 동 동 ...' 띄어쓰기로 구분)
===================================================================== */
const SEOUL_DONGS = {
  '종로구': '사직동 삼청동 부암동 평창동 무악동 교남동 가회동 종로1·2·3·4가동 종로5·6가동 이화동 창신1동 창신2동 창신3동 숭인1동 숭인2동 청운효자동 혜화동',
  '중구': '소공동 회현동 명동 필동 장충동 광희동 을지로동 신당5동 황학동 중림동 신당동 다산동 약수동 청구동 동화동',
  '용산구': '후암동 용산2가동 남영동 원효로2동 효창동 용문동 이촌1동 이촌2동 이태원1동 이태원2동 서빙고동 보광동 청파동 원효로1동 한강로동 한남동',
  '성동구': '왕십리2동 마장동 사근동 행당1동 행당2동 응봉동 금호1가동 금호4가동 성수1가1동 성수1가2동 성수2가1동 성수2가3동 송정동 용답동 왕십리도선동 금호2·3가동 옥수동 성수동',
  '광진구': '화양동 군자동 중곡1동 중곡2동 중곡3동 중곡4동 능동 구의1동 구의2동 구의3동 광장동 자양1동 자양2동 자양3동 자양4동',
  '동대문구': '회기동 휘경1동 휘경2동 청량리동 용신동 제기동 전농1동 전농2동 답십리2동 장안1동 장안2동 이문1동 이문2동 답십리1동',
  '중랑구': '면목2동 면목4동 면목5동 면목7동 상봉1동 상봉2동 중화1동 중화2동 묵1동 묵2동 망우3동 신내1동 신내2동 면목본동 면목3·8동 망우본동',
  '성북구': '돈암1동 돈암2동 안암동 보문동 정릉1동 정릉2동 정릉3동 정릉4동 길음1동 길음2동 월곡1동 월곡2동 장위1동 장위2동 장위3동 성북동 삼선동 동선동 종암동 석관동',
  '강북구': '번1동 번2동 번3동 수유1동 수유2동 수유3동 삼양동 미아동 송중동 송천동 삼각산동 우이동 인수동',
  '도봉구': '쌍문1동 쌍문2동 쌍문3동 쌍문4동 방학1동 방학2동 방학3동 창1동 창2동 창3동 창4동 창5동 도봉1동 도봉2동',
  '노원구': '월계1동 월계2동 월계3동 공릉2동 하계1동 하계2동 중계본동 중계1동 중계4동 상계1동 상계2동 상계5동 상계8동 상계9동 상계10동 상계3·4동 상계6·7동 중계2·3동 공릉1동',
  '은평구': '녹번동 불광1동 갈현1동 갈현2동 구산동 대조동 응암1동 응암2동 신사1동 신사2동 증산동 수색동 진관동 불광2동 응암3동 역촌동',
  '서대문구': '천연동 홍제1동 홍제3동 홍제2동 홍은1동 홍은2동 남가좌1동 남가좌2동 북가좌1동 북가좌2동 충현동 북아현동 신촌동 연희동',
  '마포구': '용강동 대흥동 염리동 신수동 서교동 합정동 망원1동 망원2동 연남동 성산1동 성산2동 상암동 도화동 서강동 공덕동 아현동',
  '양천구': '목1동 목2동 목3동 목4동 신월1동 신월2동 신월3동 신월4동 신월5동 신월6동 신월7동 신정1동 신정2동 신정3동 신정6동 신정7동 목5동 신정4동',
  '강서구': '염창동 등촌1동 등촌2동 등촌3동 화곡본동 화곡2동 화곡3동 화곡4동 화곡6동 화곡8동 가양1동 가양2동 가양3동 발산1동 공항동 방화1동 방화2동 방화3동 화곡1동 우장산동 화곡동',
  '구로구': '신도림동 구로1동 구로3동 구로4동 구로5동 고척1동 고척2동 개봉2동 개봉3동 오류1동 항동 수궁동 가리봉동 구로2동 개봉1동 오류2동',
  '금천구': '가산동 독산1동 독산2동 독산3동 독산4동 시흥1동 시흥2동 시흥3동 시흥4동 시흥5동',
  '영등포구': '여의동 당산1동 당산2동 양평1동 양평2동 신길1동 신길3동 신길4동 신길5동 신길6동 신길7동 대림1동 대림2동 대림3동 영등포본동 영등포동 도림동 문래동',
  '동작구': '노량진2동 상도1동 상도2동 상도3동 상도4동 사당1동 사당3동 사당4동 사당5동 대방동 신대방1동 신대방2동 흑석동 노량진1동 사당2동',
  '관악구': '보라매동 청림동 행운동 낙성대동 중앙동 인헌동 남현동 서원동 신원동 서림동 신사동 신림동 난향동 조원동 대학동 은천동 성현동 청룡동 난곡동 삼성동 미성동',
  '서초구': '서초1동 서초2동 서초3동 서초4동 잠원동 반포본동 반포1동 반포2동 반포3동 반포4동 방배본동 방배1동 방배2동 방배3동 방배4동 양재1동 양재2동 내곡동',
  '강남구': '신사동 논현1동 논현2동 삼성1동 삼성2동 대치1동 대치4동 역삼1동 역삼2동 도곡1동 도곡2동 개포1동 개포4동 일원본동 일원1동 개포3동 수서동 세곡동 압구정동 청담동 대치2동 개포2동',
  '송파구': '풍납1동 풍납2동 거여1동 거여2동 마천1동 마천2동 방이1동 방이2동 오륜동 오금동 송파1동 송파2동 석촌동 삼전동 가락본동 가락1동 가락2동 문정1동 문정2동 잠실본동 잠실4동 잠실6동 잠실7동 잠실2동 잠실3동 장지동 위례동 잠실동',
  '강동구': '상일제2동 상일제1동 명일1동 명일2동 고덕1동 고덕2동 암사2동 암사3동 천호1동 천호3동 성내1동 성내2동 성내3동 둔촌1동 둔촌2동 암사1동 천호2동 길동 강일동',
};

/* =====================================================================
   3. 서울 전체 행정동 예시 점수 · 등급 · 순위  →  window.DR
   (아래부터는 처음 프로젝트 data.js 그대로 + 주소 도우미만 window.URLS 로 바꿈)
===================================================================== */
(() => {
if (typeof SEOUL_DONGS === 'undefined') return;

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
const SCORED_AT = '2026년 12월 4일';   // 채점일 (예시) ★ 여기만 바꾸면 모든 페이지 채점일이 바뀜
// 데이터 출처 목록 ★ 메인 '채점 기준' · 순위 페이지에 같이 보임 → 한 줄씩 추가 · 수정
const SOURCES = ['서울 열린데이터광장 (CCTV · 보안등 · 공원)', '공공데이터포털 (경찰관서 · 지하철역)', '소상공인시장진흥공단 상가정보 (편의점 · 카페 · 미용실 등)', '국토교통부 전월세 실거래가', '카카오맵 (위치 · 주소 검색)'];

/* =====================================================================
   0. 서울 427개 행정동 예시 데이터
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
    crit: 'CCTV · 가로등 · 지구대 거리', line: '밤늦게 들어와도 마음 놓이는 동네',
    desc: 'CCTV와 가로등이 촘촘하고 지구대가 가까울수록 높아요. 밤늦게 혼자 귀가하는 1인 가구가 기준이에요.',
    w: [['CCTV 밀도', 45], ['가로등·보안등 밀도', 30], ['지구대까지 거리', 25]], key: d => `CCTV ${fmt(d.m.cctv)}대` },
  { k: 'conv', name: '나가면 다 있는 동네', short: '슬세권', icon: '🏪', c: '#14b8a6', bg: '#e6f8f5', ours: true,
    crit: '편의점 · 카페 · 세탁소', line: '슬리퍼 신고 다 해결되는 동네',
    desc: '편의점 · 카페 · 세탁소가 걸어서 닿는 거리에 많을수록 높아요.',
    w: [['편의점 밀도', 45], ['카페 밀도', 30], ['세탁소 밀도', 25]], key: d => `편의점 ${d.m.conv}곳` },
  { k: 'beauty', name: '꾸미기 좋은 동네', short: '뷰티', icon: '💄', c: '#ec4899', bg: '#fdeaf4', ours: true,
    crit: '드럭스토어 · 미용실 · 네일샵', line: '퇴근길에 관리까지 끝내는 동네',
    desc: '드럭스토어 · 미용실 · 네일샵이 가까이 많을수록 높아요.',
    w: [['드럭스토어 밀도', 35], ['미용실 밀도', 40], ['네일샵 밀도', 25]], key: d => `미용실 ${d.m.hair}곳` },
  { k: 'commute', name: '역세권 출퇴근 동네', short: '출퇴근', icon: '🚇', c: '#7c3aed', bg: '#f1edfe', ours: true,
    crit: '지하철역 수 · 역까지 거리', line: '아침 10분이 여유로운 동네',
    desc: '동 안에 지하철역이 많고, 가장 가까운 역까지 짧을수록 높아요.',
    w: [['가장 가까운 역까지 거리', 60], ['동 안 지하철역 수', 40]], key: d => d.m.stations ? `지하철역 ${d.m.stations}개` : `역까지 ${fmt(d.m.subway)}m` },
  { k: 'afford', name: '주거비 가성비 동네', short: '가성비', icon: '💰', c: '#16a34a', bg: '#e8f7ee', ours: true,
    crit: '월세 · 전세 대비 생활 인프라', line: '같은 돈으로 더 누리는 동네',
    desc: '월세 · 전세가 싸면서 생활 인프라(편의 · 교통)는 괜찮을수록 높아요.',
    w: [['월세 중간값 (쌀수록)', 50], ['전세 중간값 (쌀수록)', 20], ['편의 · 교통 인프라', 30]], key: d => `월세 ${d.m.monthly}만원` },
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
const TK = THEMES.map(t => t.k);
const SUBK = TK.filter(k => k !== 'total');

// 동네 시설 (성적표 '걸어서 닿는 것들' · 비교 '시설 수' 표) : [makeMetrics 의 키, 이름, 단위, 아이콘]
const FAC = [
  ['cctv', 'CCTV', '대', '📹'], ['lamp', '가로등·보안등', '개', '💡'], ['conv', '편의점', '곳', '🏪'], ['cafe', '카페', '곳', '☕'],
  ['laundry', '세탁소', '곳', '🧺'], ['olive', '드럭스토어', '곳', '💄'], ['hair', '미용실', '곳', '✂️'], ['nail', '네일샵', '곳', '💅'],
  ['hospital', '병원·의원', '곳', '🏥'], ['gym', '헬스장', '곳', '🏋️'], ['park', '공원', '곳', '🌳'], ['vet', '동물병원', '곳', '🐾'], ['petshop', '펫샵·용품', '곳', '🦴'],
];

// 구별 성향 (예시) : [안전, 편의, 뷰티, 교통, 집값, 녹지]  -1 ~ 1
// 예시 데이터를 그럴듯하게 만들려고 넣은 값 (진짜 데이터를 쓰면 필요 없음)
const GU_P = {
  종로구: [.3, .8, .3, .8, .3, .4], 중구: [.4, 1, .5, 1, .4, 0], 용산구: [.1, .4, .4, .5, .8, .3], 성동구: [0, .5, .6, .4, .6, .2],
  광진구: [0, .5, .5, .4, .3, .2], 동대문구: [-.1, .3, 0, .4, -.2, -.2], 중랑구: [-.2, -.2, -.4, -.2, -.6, .2], 성북구: [-.1, 0, -.2, .1, -.3, .4],
  강북구: [-.2, -.3, -.4, -.3, -.8, .6], 도봉구: [-.1, -.4, -.5, -.3, -.8, .7], 노원구: [.2, -.1, -.3, -.1, -.5, .5], 은평구: [0, -.2, -.3, -.2, -.4, .6],
  서대문구: [0, .2, .1, .1, -.1, .3], 마포구: [.1, .7, .7, .5, .4, .1], 양천구: [.7, .1, 0, -.1, .1, .2], 강서구: [0, -.1, -.2, 0, -.3, .3],
  구로구: [0, 0, -.2, .2, -.4, -.2], 금천구: [-.1, -.1, -.3, 0, -.5, -.3], 영등포구: [.1, .4, .3, .6, .2, 0], 동작구: [0, .1, 0, .3, 0, .3],
  관악구: [0, .3, .1, .1, -.4, .3], 서초구: [.3, .4, .6, .4, 1, .5], 강남구: [.4, .8, 1, .6, 1, .1], 송파구: [.3, .4, .5, .3, .7, .6], 강동구: [.1, 0, 0, 0, .3, .4],
};
const hashOf = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7) || 1;
const rngOf = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;

// =====================================================================
// ★★ 동네 하나의 시설 수 · 시세 만들기 (진짜 데이터가 생기면 이 함수만 교체) ★★
// ---------------------------------------------------------------------
//  지금 : 동 이름으로 랜덤 시드를 만들어서 '항상 같은' 가짜 숫자를 만듦 (random.seed 와 같은 원리)
//  나중 : 판다스로 동별 집계표를 만든 뒤 JSON 으로 저장해서 쓰면 됨 (수업에서 한 방식)
//     df = pd.read_csv('CCTV.csv')                                 # 공공데이터
//     cnt = df.groupby(['구', '동'])['카메라대수'].sum()            # 동별 CCTV 대수
//     ... 다른 시설도 같은 방식 → 하나로 합쳐서 df_dong.to_json('static/data/dongs.json', orient='records', force_ascii=False)
//  그다음 이 함수가 그 JSON 의 한 줄을 아래와 같은 모양(m)으로 돌려주면 다른 기능은 그대로 동작해요
//     area 면적(km²) · pop 인구 · cctv · lamp · policeDist(지구대까지 m) · conv · cafe · laundry · olive · hair · nail
//     hospital · gym · park · green(녹지 %) · vet · petshop · stations(지하철역 수) · subway(역까지 m)
//     jeonse 전세 중간값(만원) · monthly 월세 중간값(만원) · deposit 월세 보증금 평균(만원) · perM2 ㎡당 월세(만원)
// =====================================================================
function makeMetrics(gu, dong) {
  const r = rngOf(hashOf(gu + dong)), n = () => r() + r() - 1, p = GU_P[gu] || [0, 0, 0, 0, 0, 0];
  const area = +(0.35 + r() * 1.5 + (p[5] > .4 ? r() * 2 : 0)).toFixed(2);
  const k = (base, f) => Math.max(0, Math.round(area * base * Math.max(.12, 1 + f)));
  const m = {
    area, pop: Math.round(9000 + r() * 32000),
    cctv: k(70, .45 * p[0] + .35 * n()), lamp: k(260, .35 * p[0] + .3 * n()),
    policeDist: Math.round(lim(250 + r() * 900 - 250 * p[0], 80, 1600)),
    conv: k(22, .6 * p[1] + .35 * n()), cafe: k(38, .8 * p[1] + .45 * n()), laundry: k(5, .3 * p[1] + .4 * n()),
    olive: k(1.6, .9 * p[2] + .5 * n()), hair: k(14, .6 * p[2] + .4 * n()), nail: k(5, .9 * p[2] + .5 * n()),
    hospital: k(20, .5 * p[1] + .4 * n()), gym: k(5, .5 * p[2] + .4 * n()),
    park: k(2.2, .7 * p[5] + .5 * n()), green: Math.round(lim(12 + 22 * p[5] + 12 * n(), 2, 60)),
    vet: k(1.5, .3 * p[5] + .3 * p[4] + .5 * n()), petshop: k(1.8, .4 * p[1] + .5 * n()),
    stations: r() < .42 + .4 * p[3] ? 1 + Math.floor(r() * 2.3) : 0,
  };
  m.subway = m.stations ? Math.round(120 + r() * 380) : Math.round(lim(550 + r() * 1100 - 200 * p[3], 450, 2200));
  const pr = 1 + .33 * p[4] + .12 * n();
  m.jeonse = Math.round(21000 * pr / 100) * 100;     // 전세 보증금 중간값 (만원)
  m.monthly = Math.round(55 * pr);                    // 월세 중간값 (만원)
  m.deposit = Math.round(3600 * (1 + .25 * p[4] + .15 * n()) / 10) * 10;   // 월세 보증금 평균 (만원)
  m.perM2 = +(3.1 * pr).toFixed(1);                   // ㎡당 월세 (만원)
  return m;
}

// DONGS : 동네 목록 (판다스 DataFrame 의 행 하나 = 동네 하나라고 생각하면 됨)
//   { id: '관악구 신림동', gu, dong, m: 시설·시세 수치, s: 테마별 점수, rank: 테마별 서울 순위, pct: 상위 몇 %, grade: 등급 }
const DONGS = [];
Object.entries(SEOUL_DONGS).forEach(([gu, list]) => list.split(' ').forEach(dong => {
  const m = makeMetrics(gu, dong);
  // 점수 데이터가 이미 있는 7개 동(script.js regions)은 그 값과 맞춤
  const reg = regions.find(x => x.name === `서울 ${gu} ${dong}`);
  if (reg) { m.subway = reg.subway; m.monthly = Math.round(55 * reg.rent.원룸); m.jeonse = Math.round(21000 * reg.rent.빌라 / 100) * 100; }
  DONGS.push({ id: `${gu} ${dong}`, gu, dong, m, reg, s: {}, rank: {}, pct: {}, grade: {} });
}));
const N = DONGS.length;

// =====================================================================
// 점수 계산 : 표준화(z-score) → 가중합 → 0~100 점수  (머신러닝 수업의 StandardScaler 와 같은 원리)
//   z = (값 - 평균) / 표준편차   → 단위가 다른 값(CCTV 대수, 거리 m, 월세 만원)을 같은 기준으로 맞춤
//   판다스로 쓰면 : (df['cctv'] - df['cctv'].mean()) / df['cctv'].std()
//   점수 = 50 + 16 × z  → 서울 평균 동네가 50점, 5 ~ 99 사이로 자름
//   거리 · 월세처럼 '작을수록 좋은 값'은 앞에 - 를 붙여서 계산 (d => -d.m.subway)
//   ★ 가중치를 바꾸려면 아래 RAW.○○ 줄의 숫자(.45, .3 ...)를 바꾸기 (합이 1 이 되게). THEMES 의 w 는 화면 표시용이라 같이 맞춰 주기
// =====================================================================
const zs = arr => { const mean = arr.reduce((a, b) => a + b, 0) / arr.length, sd = Math.sqrt(arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length) || 1; return arr.map(v => (v - mean) / sd); };
const Z = f => zs(DONGS.map(f));
const den = k => d => d.m[k] / d.m.area;   // 밀도 = 개수 ÷ 면적 (동이 크면 개수가 많은 게 당연해서 면적으로 나눔)
const mix = parts => DONGS.map((_, i) => parts.reduce((a, [w, z]) => a + w * z[i], 0));
const toScore = raw => zs(raw).map(v => lim(Math.round(50 + 16 * v), 5, 99));
const RAW = {};
RAW.safe = mix([[.45, Z(den('cctv'))], [.3, Z(den('lamp'))], [.25, Z(d => -d.m.policeDist)]]);
RAW.conv = mix([[.45, Z(den('conv'))], [.3, Z(den('cafe'))], [.25, Z(den('laundry'))]]);
RAW.beauty = mix([[.35, Z(den('olive'))], [.4, Z(den('hair'))], [.25, Z(den('nail'))]]);
RAW.commute = mix([[.6, Z(d => -d.m.subway)], [.4, Z(d => d.m.stations)]]);
RAW.afford = mix([[.5, Z(d => -d.m.monthly)], [.2, Z(d => -d.m.jeonse)], [.15, zs(RAW.conv)], [.15, zs(RAW.commute)]]);
RAW.wellness = mix([[.4, Z(den('gym'))], [.35, Z(den('hospital'))], [.25, Z(d => d.m.park)]]);
RAW.green = mix([[.5, Z(d => d.m.park)], [.5, Z(d => d.m.green)]]);
RAW.pet = mix([[.45, Z(den('vet'))], [.3, Z(den('petshop'))], [.25, Z(d => d.m.park)]]);
SUBK.forEach(k => toScore(RAW[k]).forEach((v, i) => DONGS[i].s[k] = v));
// 종합 점수 가중치 (합 1) ★ 1인 가구 기준으로 안심 귀가를 가장 크게 둠
const TW = { safe: .25, conv: .15, commute: .15, afford: .15, beauty: .1, wellness: .1, green: .05, pet: .05 };
toScore(DONGS.map(d => SUBK.reduce((a, k) => a + TW[k] * d.s[k], 0))).forEach((v, i) => DONGS[i].s.total = v);
// 7개 동은 기존 점수(안전 · 편의 · 뷰티 · 종합)를 그대로 씀
DONGS.forEach(d => { if (d.reg) Object.assign(d.s, { safe: d.reg.f.안전, conv: d.reg.f.편의, beauty: d.reg.f.뷰티, total: d.reg.total }); });

// 등급 : 서울 전체 동 중 백분위 (상위 3% A+ / 10% A / 25% B+ / 40% B / 60% C+ / 75% C / 90% D / 나머지 F)
//   판다스로 쓰면 : df['pct'] = df['score'].rank(ascending=False, pct=True) * 100
//   ★ 등급 기준을 바꾸려면 GRADES 의 숫자만 바꾸기 (메인 '등급 체계' 표도 자동으로 바뀜)
const GRADES = [[3, 'A+'], [10, 'A'], [25, 'B+'], [40, 'B'], [60, 'C+'], [75, 'C'], [90, 'D'], [100, 'F']];
const gradeAt = pct => GRADES.find(([p]) => pct <= p)[1];
const GCLS = { 'A+': 'ap', A: 'a', 'B+': 'bp', B: 'b', 'C+': 'cp', C: 'c', D: 'd', F: 'f' };
const badge = g => `<span class="gr gr-${GCLS[g]}">${g}</span>`;
// RANKED['safe'] = 안심 귀가 점수 높은 순으로 정렬한 동네 목록 (순위 페이지 · 1등 카드에 씀)
const RANKED = {};
TK.forEach(k => {
  RANKED[k] = [...DONGS].sort((a, b) => b.s[k] - a.s[k] || a.m.area - b.m.area);
  RANKED[k].forEach((d, i) => { d.rank[k] = i + 1; d.pct[k] = Math.max(1, Math.ceil((i + 1) / N * 100)); d.grade[k] = gradeAt(d.pct[k]); });
});
// 시설 수 서울 내 백분위 (많을수록 상위)
const FAC_PCT = {};
FAC.forEach(([k]) => {
  const sorted = DONGS.map(d => d.m[k]).sort((a, b) => b - a);
  FAC_PCT[k] = v => Math.max(1, Math.ceil((sorted.indexOf(v) + 1) / N * 100));
});
const AVG_M = Object.fromEntries(Object.keys(DONGS[0].m).map(k => [k, DONGS.reduce((a, d) => a + d.m[k], 0) / N]));
const topPct = (k, v, lowGood) => { const arr = DONGS.map(d => d.m[k]); const better = arr.filter(x => lowGood ? x < v : x > v).length; return Math.max(1, Math.ceil((better + 1) / N * 100)); };
const priceWord = (k, v) => { const p = topPct(k, v, true); return p <= 30 ? '서울에서 저렴한 편' : p >= 70 ? '서울에서 비싼 편' : '서울 평균쯤'; };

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
DONGS.forEach(d => {
  d.tags = SUBK.filter(k => d.pct[k] <= 10).map(k => TAG[k]);
  if (FAC_PCT.cafe(d.m.cafe) <= 7) d.tags.push('카페거리');
  if (FAC_PCT.hospital(d.m.hospital) <= 7) d.tags.push('의료특화');
  if (d.pct.total <= 5) d.tags.push('만능동네');
  const best = [...SUBK].sort((a, b) => d.pct[a] - d.pct[b])[0];
  d.best = best;
  d.worst = [...SUBK].sort((a, b) => d.pct[b] - d.pct[a])[0];
  d.nick = d.pct.total <= 5 ? '빠지는 게 하나도 없는 동네' : NICK[best];
});

// 구 통계 (테마별 동 평균 점수 · 25개 구 중 순위)
//   판다스로 쓰면 : df.groupby('gu')[['safe', 'conv', ...]].mean()
const GUS = Object.keys(SEOUL_DONGS);
const GU_STAT = Object.fromEntries(GUS.map(g => {
  const ds = DONGS.filter(d => d.gu === g);
  const s = Object.fromEntries(TK.map(k => [k, +(ds.reduce((a, d) => a + d.s[k], 0) / ds.length).toFixed(1)]));
  const m = { monthly: Math.round(ds.reduce((a, d) => a + d.m.monthly, 0) / ds.length), jeonse: Math.round(ds.reduce((a, d) => a + d.m.jeonse, 0) / ds.length / 100) * 100 };
  return [g, { gu: g, ds, s, m, rank: {} }];
}));
TK.forEach(k => [...GUS].sort((a, b) => GU_STAT[b].s[k] - GU_STAT[a].s[k]).forEach((g, i) => GU_STAT[g].rank[k] = i + 1));

// 주소 : 직접 적지 않고 base.html 의 window.URLS (Django {% url %} 로 만든 주소)를 씀
//   → naeil/urls.py · 각 앱 urls.py 에서 주소를 바꿔도 JS 를 안 고쳐도 됨
const U = window.URLS || {};
const dongUrl = d => `${U.dongView}?gu=${enc(d.gu)}&dong=${enc(d.dong)}`;        // 동네 성적표   (compare 앱)
const guUrl = g => `${U.guView}?name=${enc(g)}`;                                   // 구 상세       (compare 앱)
const themeUrl = k => `${U.theme}?t=${k}`;                                          // 테마 전체 순위 (compare 앱)
const cmpUrl = (a, b) => `${U.dong}?a=${enc(a.id)}${b ? '&b=' + enc(b.id) : ''}`; // 동별비교       (compare 앱)
const guCmpUrl = (a, b) => `${U.gu}?a=${enc(a)}${b ? '&b=' + enc(b) : ''}`;       // 구별비교       (compare 앱)
const mapUrl = d => `${U.listing}?gu=${enc(d.gu)}&dong=${enc(d.dong)}`;           // 맞춤매물 지도  (find 앱)
const findDong = (gu, dong) => DONGS.find(d => d.gu === gu && d.dong === dong);
const findId = id => DONGS.find(d => d.id === id);
const dongLink = d => `<a href="${dongUrl(d)}" class="dl">${esc(d.dong)}</a>`;
const oursTag = t => t.ours ? '' : '<span class="new-data" title="우리 데이터 영역(안전·편의·뷰티·실용성) 밖이라 새로 모아야 해요">새 데이터 필요</span>';
const notice = `<p class="dr-note">* 화면 구성용 예시 데이터예요 (서울 ${N}개 행정동, 채점일 ${SCORED_AT}).</p>`;
// 점수 → 지도 색 (연한 색 → 테마 색)
const shade = (hex, t) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return `rgb(${c.map(v => Math.round(245 + (v - 245) * t)).join(',')})`; };

// 카테고리별 JS 에서 꺼내 쓸 수 있게 공개 (파이썬의 'from data import byId, DONGS ...' 같은 역할)
//   다른 파일에서는 const { byId, DONGS } = window.DR; 로 필요한 것만 꺼냄
window.DR = { byId, PARAM, esc, fmt, lim, enc, won, walk, josa, SCORED_AT, SOURCES, THEMES, TH, TK, SUBK, FAC, DONGS, N, RANKED, GRADES, GCLS, badge, FAC_PCT, AVG_M, topPct, priceWord, ADVICE, GUS, GU_STAT, dongUrl, guUrl, themeUrl, cmpUrl, guCmpUrl, mapUrl, findDong, findId, oursTag, notice, shade };
})();
