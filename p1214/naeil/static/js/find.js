/* =====================================================================
   내일의 집 - [🏠 동네찾기] static/js/find.js
   ---------------------------------------------------------------------
   처음 naeil 프로젝트 코드를 옮겨 온 파일 (주석의 [수정] · [추가] 는 처음 프로젝트 때 기록)
     1. 오른쪽 안심점수 패널      ← script.js '3. 안심점수'                      → find/templates/listing.html
     2. 맞춤매물 지도 페이지      ← score.html 맨 아래 <script>                  → find/templates/listing.html
     3. 동네커뮤니티 글 걸러 보기 ← script.js '5. 커뮤니티' + community.html <script> → find/templates/community.html
     4. 서울 동네 가이드          ← read.js '2-4' · '10. 가이드 기사'            → community.html · find/templates/guide.html
   ※ static/js/data.js 다음에 불러와야 함 (regions · SEOUL_DONGS · window.DR 을 씀)
   ※ 각 기능은 그 페이지에 해당 id 가 있을 때만 실행 → 다른 페이지에서는 그냥 건너뜀
   ※ 주소는 base.html 의 window.URLS 에서 꺼내 씀 (예: URLS.nearby = /find/api/nearby/)
===================================================================== */
const URLS = window.URLS || {};

/* =====================================================================
   1. 오른쪽 안심점수 패널 (그래프 + 이유 박스 + 항목 카드)
   (() => { ... })(); 로 감싸서 이 안의 이름(AVG, TABS ...)이 다른 코드와 겹치지 않게 함
   밖에서 쓰는 함수는 window.setScoreTarget 하나 (2번 지도 코드가 부름)
===================================================================== */
(() => {
/* ===== 3. 안심점수 (서브페이지): 매물 종류 + 그래프 + 이유 박스 + 내 기준/종합 + 항목 카드 ===== */
// [수정] 이름 맞춤점수 → 안심점수 / 탭 6개 + 체크박스 → '내 기준 · 종합' 2개 + 항목 카드 4개 (score.html 설명 참고)
const AVG = { total: 78, 안전: 75, 편의: 84, 뷰티: 77, 실용성: 75 };   // 서울 평균 점수 (예시)
AVG.total = Math.round(FKEYS.reduce((a, k) => a + AVG[k], 0) / FKEYS.length);   // [수정] 종합 평균도 세 항목 평균으로   // 서울 평균 점수 (예시)
const TABS = {
  custom: { label: '내 기준 점수', title: '내 기준 점수' },
  total: { label: '종합 안심점수', title: '종합 안심점수', desc: '안전 · 편의 · 실용 세 점수를 합쳐 계산한 동네의 종합 점수예요. 막대를 누르면 자세히 볼 수 있어요.' },
  안전: { label: '안전', title: '밤길이 안전할까?', desc: 'CCTV와 파출소, 가로등이 얼마나 가깝고 많은지 개수와 거리로 계산해요.', chips: ['CCTV', '파출소·지구대', '가로등·보안등'] },
  편의: { label: '편의', title: '생활이 편할까?', desc: '편의점과 카페, 코인세탁, 병원·약국처럼 자주 가는 곳이 걸어서 닿는지 확인해요.', chips: ['편의점', '카페', '코인세탁', '병원·약국'] },
  뷰티: { label: '뷰티', title: '뷰티 매장이 가까울까?', desc: '올리브영, 미용실, 네일샵까지 걸어서 갈 수 있는지 살펴봐요.', chips: ['올리브영', '미용실', '네일샵'] },
  실용성: { label: '실용', title: '집값 · 교통은 괜찮을까?', desc: '선택한 매물 종류의 시세(월세 · 전세 · 보증금)와 지하철역 거리로 계산해요.', chips: ['매물 시세', '지하철역'] },
};

// 점수 이유 : 항목마다 서울 평균과 비교한 상세 수치 (more = 많을수록 좋음)
function detailRows(r, k) {
  const d = r.d, A = AVG_D;
  const row = (label, v, avg, unit, more = true) => {
    const good = more ? v >= avg : v <= avg;
    const word = more ? (v >= avg ? '많아요' : '적어요') : (v <= avg ? '가까워요' : '멀어요');
    return { good, text: `${label} <b>${v.toLocaleString()}${unit}</b> · 서울 평균(${avg.toLocaleString()}${unit})보다 ${word}` };
  };
  if (k === '안전') return [row('CCTV', d.cctv, A.cctv, '대'), row('지구대·파출소', d.police, A.police, 'm', false), row('가로등·보안등', d.lamp, A.lamp, '개')];
  if (k === '편의') return [row('편의점', d.conv, A.conv, '곳'), row('카페', d.cafe, A.cafe, '곳'), row('코인세탁', d.laundry, A.laundry, '곳'), row('병원·약국', r.hospital, AVG_D.hospital, '곳')];   // [수정] 병원·약국 → 편의
  if (k === '뷰티') return [row('올리브영', d.olive, A.olive, '곳'), row('미용실', d.hair, A.hair, '곳'), row('네일샵', d.nail, A.nail, '곳')];
  // 실용성 : 매물 종류에 따라 시세가 바뀜 ([추가] 매물을 고른 경우엔 그 매물의 보증금 · 월세)
  const prop = r.own ? r.own.type : curProp;
  const [dep, mon] = r.own ? [r.own.dep, r.own.mon] : rentOf(r), [aDep, aMon] = AVG_RENT[prop];
  const cheap = mon <= aMon;
  return [
    { good: cheap, text: `${PROP_LABEL[prop]} ${r.own ? '이 매물' : '시세'} <b>${dep.toLocaleString()} / ${mon}만원</b> · 서울 평균(${aDep.toLocaleString()} / ${aMon}만원)보다 ${cheap ? '저렴해요' : '비싸요'}` },
    row('지하철역', r.subway, AVG_D.subway, 'm', false),
  ];
}

const arc = $('arc');
if (arc) {
  const numEl = $('num'), panel = $('spPanel');
  const pickBoxes = document.querySelectorAll('#catTiles input');   // [수정] 체크박스가 항목 카드 안으로 옮겨짐
  const tabEls = document.querySelectorAll('#scoreTabs [data-tab], #catTiles [data-tab]');   // [수정] 위 2개 버튼 + 항목 카드 4개
  document.querySelectorAll('#catTiles [data-n]').forEach(b => b.textContent = catName(b.dataset.n));
  document.querySelectorAll('#catTiles .cat-chk').forEach(l => l.addEventListener('click', e => e.stopPropagation()));   // ✓ 누를 때 카드(자세히)는 안 눌리게
  const C = 565.5;
  let curIdx = 0, curTab = 'custom', shownNum = 0, numTarget = 0, started = false;
  let curR = regions[0];   // [추가] 지금 점수를 보여 주는 대상 (7개 동 regions 하나 · 다른 동네 · 고른 매물)

  // 체크된 항목 / 평균 계산
  const picked = () => [...pickBoxes].filter(b => b.checked).map(b => b.value);
  const avgOf = (obj, keys) => Math.round(keys.reduce((s, k) => s + obj[k], 0) / keys.length);

  function animateNum() {
    if (shownNum === numTarget) return;
    const diff = numTarget - shownNum;
    shownNum += Math.sign(diff) * Math.max(1, Math.floor(Math.abs(diff) / 8));
    numEl.textContent = shownNum;
    requestAnimationFrame(animateNum);
  }
  // 막대 색도 점수 등급 색(초록/노랑/빨강)으로
  const barRow = (name, v, c, key = '') =>
    `<div class="factor" ${key ? `data-go="${key}"` : ''}><span>${catName(name)}</span><div class="track"><i data-w="${v}" style="background:${c}"></i></div><b>${v}</b></div>`;

  // 오른쪽 이유 박스 : 짧게 3줄만
  function renderReason(r, v, keys) {
    $('reasonTitle').textContent = `왜 ${v}점일까요?`;
    const pickRow = (k, good) => detailRows(r, k).find(x => x.good === good) || detailRows(r, k)[0];
    const short = x => x.text.split(' · ')[0];   // "CCTV 10대" 부분만
    let lines;
    if (keys.length > 1) {
      const sorted = [...keys].sort((a, b) => r.s[b] - r.s[a]);
      const best = sorted[0], worst = sorted[sorted.length - 1];
      const avg = Math.round(keys.reduce((s, k) => s + AVG[k], 0) / keys.length), diff = v - avg;
      lines = [
        { cls: 'up', text: `<b>${catName(best)} ${r.s[best]}점</b> · ${short(pickRow(best, true))}` },
        { cls: 'down', text: `<b>${catName(worst)} ${r.s[worst]}점</b> · ${short(pickRow(worst, false))}` },
        { cls: diff >= 0 ? 'up' : 'down', text: `서울 평균보다 <b>${Math.abs(diff)}점 ${diff >= 0 ? '높아요' : '낮아요'}</b>` },
      ];
    } else {
      lines = detailRows(r, keys[0]).map(x => ({ cls: x.good ? 'up' : 'down', text: short(x) }));
    }
    $('reasonList').innerHTML = lines.map(x => `<li class="${x.cls}">${x.text}</li>`).join('');
  }

  function renderScore() {
    const r = curR, t = TABS[curTab], keys = picked();
    const v = curTab === 'custom' ? avgOf(r.s, keys) : curTab === 'total' ? r.total : r.s[curTab];
    const c = color(v);
    const reasonKeys = curTab === 'custom' ? keys : curTab === 'total' ? FKEYS : [curTab];

    // 그래프
    arc.style.strokeDashoffset = C - C * v / 100;
    arc.style.stroke = c;
    numTarget = v; animateNum();
    $('numLabel').textContent = t.label;
    const [g, bg, fg] = gradeOf(v);
    const gEl = $('spGrade');
    gEl.textContent = g; gEl.style.background = bg; gEl.style.color = fg;

    // 탭 상태
    tabEls.forEach(b => b.classList.toggle('on', b.dataset.tab === curTab));
    // [추가] 항목 카드 점수 · 색
    document.querySelectorAll('#catTiles [data-s]').forEach(e => { const s = r.s[e.dataset.s]; e.textContent = s; e.style.color = color(s); });

    // 이유 박스 + 아래 설명 패널 (살짝 페이드)
    const box = $('reasonBox');
    panel.classList.add('fade'); box.classList.add('fade');
    setTimeout(() => {
      renderReason(r, v, reasonKeys);
      if (curTab === 'custom') {
        panel.innerHTML = `<h3>${t.title}</h3><p>✓ 한 <b>${keys.map(catName).join(' · ')}</b> 점수만 평균 내서 계산했어요. 항목 카드의 ✓ 를 바꾸면 바로 다시 계산돼요.</p>
          <div class="sp-bars">${keys.map(k => barRow(k, r.s[k], color(r.s[k]), k)).join('')}</div>
          <div class="compare">${barRow('이 동네', v, c)}${barRow('서울 평균', avgOf(AVG, keys), '#c5ccd3')}</div>`;
      } else if (curTab === 'total') {
        panel.innerHTML = `<h3>${t.title}</h3><p>${t.desc}</p>
          <div class="sp-bars">${FKEYS.map(k => barRow(k, r.s[k], color(r.s[k]), k)).join('')}</div>
          <div class="compare">${barRow('이 동네', v, c)}${barRow('서울 평균', AVG.total, '#c5ccd3')}</div>`;
      } else {
        panel.innerHTML = `<h3>${t.title}</h3><p>${t.desc}</p>
          <div class="compare">${barRow('이 동네', v, c)}${barRow('서울 평균', AVG[curTab], '#c5ccd3')}</div>
          <div class="chips">${t.chips.map(x => `<span>${x}</span>`).join('')}</div>`;
      }
      panel.querySelectorAll('[data-go]').forEach(el => el.onclick = () => { curTab = el.dataset.go; renderScore(); });
      panel.classList.remove('fade'); box.classList.remove('fade');
      requestAnimationFrame(() => panel.querySelectorAll('.track i').forEach(i => i.style.width = i.dataset.w + '%'));
    }, started ? 180 : 0);
    started = true;
  }
  function setRegion(i, render = true) {
    curIdx = i; curR = regions[i];
    const [gu, dong] = regions[i].name.replace('서울 ', '').split(' ');
    $('spLoc').innerHTML = `${dong}<small>서울 ${gu}</small>`;
    $('spSelect').value = i;
    if (render) renderScore();
  }
  tabEls.forEach(b => b.onclick = () => { curTab = b.dataset.tab; renderScore(); });
  $('spSelect').onchange = e => setRegion(+e.target.value);

  // 매물 종류 : 바꾸면 실용성 점수와 랭킹이 다시 계산됨
  document.querySelectorAll('#propGroup input').forEach(rd => rd.onchange = () => {
    curProp = rd.value;
    refreshScores();
    renderScore();
    if (window.renderRank) window.renderRank();
  });

  // 맞춤 체크박스 : 여러 개 선택 가능, 최소 1개는 남김
  pickBoxes.forEach(box => box.onchange = () => {
    if (!picked().length) {
      box.checked = true;
      $('pickHint').classList.add('show');
      setTimeout(() => $('pickHint').classList.remove('show'), 1600);
      return;
    }
    curTab = 'custom'; renderScore();
  });

  // [추가] 안심점수 지도 페이지에서 고른 동네 · 매물의 점수를 보여 줄 때 씀 (score.html 의 dongTarget · listingTarget)
  //   r : regions 한 줄과 같은 모양 { f, d, subway, hospital, rent, s, total, own(매물이면 그 매물) }
  window.setScoreTarget = (r, title, sub) => {
    curR = r;
    $('spLoc').innerHTML = `${title}<small>${sub}</small>`;
    renderScore();
  };

  // 랭킹에서 동네를 누르면 위 안심점수로 이동
  window.showRegion = i => {
    setRegion(i);
    document.querySelector('.score-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  // 처음 보여 줄 동네 (지도 쪽 selectDong 이 곧바로 진짜 동네로 바꿔 줌)
  setRegion(0, false);

  // 화면에 처음 보일 때 그래프 채우기
  new IntersectionObserver((e, o) => { if (e[0].isIntersecting) { renderScore(); o.disconnect(); } }, { threshold: .25 })
    .observe(document.querySelector('.score-panel'));
}
})();

/* =====================================================================
   2. 맞춤매물 지도 페이지 : 왼쪽(지역 선택 · 주변 시설 · 매물) + 가운데 지도
   (처음 프로젝트 score.html 맨 아래 <script> 를 그대로 옮김)
===================================================================== */
// [수정] 전체 흐름
//   1) 왼쪽에서 서울 → 구 → 동을 고르면 지도가 그 동네로 이동하고 매물 목록이 나옴
//   2) 지도를 누르거나 매물을 고르면, 그 위치 반경 안 CCTV · 가로등 ... 개수를 DB(find/views.py 의 nearby)에서 받아 왼쪽 카드에 보여줌
//   3) 점수 데이터가 있는 동네면 오른쪽 맞춤점수 패널도 같이 바뀜
//
// JS ↔ 파이썬 읽는 법 (자세한 표는 static/js/data.js 맨 위)
//   const x = 1           → x = 1 (다시 못 바꾸는 변수)   /  let x = 1 → 바꿀 수 있는 변수
//   id => document.getElementById(id)  → lambda id: ... (화살표 함수)
//   `반경 ${r}m`          → f'반경 {r}m'   (백틱 ` 글자 = f-string)
//   el('mplList').innerHTML = '<li>…</li>'  → 그 id 칸 안에 HTML 을 통째로 넣기
//   arr.map(x => …).join('')  → ''.join([... for x in arr])  (목록으로 HTML 여러 줄 만들기)
//
// ★ 자주 고치는 곳
//   - 왼쪽 카드 종류(안전 · 편의 · 실용 탭) : CATS (실용은 renderPractical)
//   - 반경 버튼(300m · 500m · 1km)          : 위 HTML 의 id="radGroup" 버튼 (data-r 값이 m)
//   - 예시 매물 → 진짜 매물 DB 로 바꾸기     : listingsOf 함수
addEventListener('load', () => {   // 페이지(카카오 지도 포함)를 다 불러온 다음에 실행
  if (typeof regions === 'undefined' || !document.getElementById('mpMap')) return;   // 지도 페이지가 아니면 건너뜀
  // [수정] 예전엔 카카오 지도가 없으면(키가 없거나 막힘) 여기서 멈춰서 지역 · 매물 선택이 하나도 안 됐음
  //   → 지도만 빼고 나머지(서울 → 구 → 동 → 매물 → 점수)는 그대로 되게, 아무 일도 안 하는 '빈 지도'로 바꿔 끼움
  const NO_MAP = !(window.kakao && kakao.maps && kakao.maps.Map);
  if (NO_MAP) {
    function Noop() {}
    Noop.prototype = { setMap() {}, setPosition() {}, setRadius() {}, setZIndex() {}, setContent(c) { this.c = c; }, getContent() { return this.c || document.createElement('div'); },
      setLevel(l) { this.l = l; }, getLevel() { return this.l || 5; }, panTo() {}, setCenter() {}, relayout() {}, addControl() {} };
    function Overlay(o) { this.c = o && o.content; }
    Overlay.prototype = Noop.prototype;
    window.kakao = { maps: { LatLng: function (a, b) { this.a = a; this.b = b; }, Map: Noop, CustomOverlay: Overlay, Circle: Noop, ZoomControl: Noop,
      ControlPosition: {}, event: { addListener() {} } } };
    document.getElementById('mpMap').innerHTML = '<div class="no-map"><b>🗺️ 지도를 불러오지 못했어요</b>' +
      '<span>.env 의 KAKAO_MAP_KEY 가 비었거나, 카카오 개발자 사이트에 이 주소(예: http://127.0.0.1:8000)가 등록 안 됐을 때 그래요.</span>' +
      '<span>지역 고르기 · 매물 목록 · 점수는 그대로 쓸 수 있어요.</span></div>';
  }
  const el = id => document.getElementById(id);
  const LL = p => new kakao.maps.LatLng(p[0], p[1]);   // [위도, 경도] → 카카오 좌표

  // 점수 데이터가 있는 동네 중심 좌표 (나머지 동은 카카오 주소 검색으로 찾음)
  const CENTER = {
    신림동: [37.4842, 126.9297], 대학동: [37.4700, 126.9375], 서교동: [37.5550, 126.9228], 성수동: [37.5440, 127.0530],
    회기동: [37.5920, 127.0540], 잠실동: [37.5141, 127.0853], 화곡동: [37.5422, 126.8469],
  };
  // 왼쪽 탭별 시설 종류 (d : DB 의 kind 값과 같아야 함 → find/models.py Facility.KINDS)
  //   label 카드 이름 / unit 단위 / icon 아이콘 / color · bg 핀 색 · 아이콘 배경색 / dist: true 면 '개수' 대신 '가장 가까운 거리'를 보여줌
  //   ★ 카드 추가 : find/models.py KINDS 에 ('gym', '헬스장') 추가 → 여기 원하는 탭에 { d: 'gym', label: '헬스장', unit: '곳', ... } 한 줄 추가
  const CATS = {
    안전: [
      { d: 'cctv',   label: 'CCTV',          unit: '대', icon: '📹', color: '#6366f1', bg: '#eef0ff' },
      { d: 'lamp',   label: '가로등·보안등',  unit: '개', icon: '💡', color: '#f5b301', bg: '#fff6dc' },
      { d: 'police', label: '경찰서·지구대', unit: 'm',  icon: '🚓', color: '#2563eb', bg: '#e6f0fd', dist: true },
    ],
    편의: [
      { d: 'conv',    label: '편의점', unit: '곳', icon: '🏪', color: '#14b8a6', bg: '#e6f8f5' },
      { d: 'cafe',    label: '카페',   unit: '곳', icon: '☕', color: '#a16207', bg: '#fbf3e4' },
      { d: 'laundry', label: '세탁소', unit: '곳', icon: '🧺', color: '#0ea5e9', bg: '#e5f5fd' },
      { d: 'pharmacy', label: '약국',  unit: '곳', icon: '💊', color: '#e11d48', bg: '#feecef' },   // [추가] 병원 · 약국은 편의로 (data/편의_약국.csv)
    ],
    // [수정] 뷰티 탭(드럭스토어 · 미용실 · 네일샵) 삭제 → 안전 · 편의 · 실용 세 가지로
    //   실용은 DB 시설 개수가 아니라 고른 동네 · 매물의 시세 · 역 거리로 보여 줌 (아래 renderPractical)
    실용: [],
  };
  const MAX_FAC_PIN = 400;   // 지도에 찍는 시설 핀 최대 개수 (CCTV처럼 많은 건 가까운 순으로 일부만)
  const scoreColor = s => s >= 80 ? '#16a34a' : s >= 70 ? '#f5b301' : '#ef4444';
  const dongOf = r => r.name.split(' ')[2];
  const guOf = r => r.name.split(' ')[1];
  const regionIdx = (gu, dong) => regions.findIndex(r => r.name === `서울 ${gu} ${dong}`);
  const radLabel = m => m >= 1000 ? m / 1000 + 'km' : m + 'm';
  const distM = (a, b) => Math.round(Math.hypot((a[0] - b[0]) * 111000, (a[1] - b[1]) * 88000));
  let overlayHit = 0;   // 지도 위 핀을 누를 때는 '지도 클릭'으로 치지 않으려고 시간 기록
  const guard = div => div.addEventListener('mousedown', () => overlayHit = Date.now());

  /* ---------- 지역 데이터 (script.js 의 SEOUL_DONGS : 서울 25개 구 · 전체 행정동) ---------- */
  const GUS = Object.keys(SEOUL_DONGS);
  const DONGS = Object.fromEntries(GUS.map(g => [g, SEOUL_DONGS[g].split(' ')]));
  const ALL = GUS.flatMap(g => DONGS[g].map(d => [g, d]));
  // 같은 동네면 항상 같은 예시 매물이 나오도록 이름으로 시드 만들기
  const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483647, 7);
  const seeded = seed => () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const listCount = (g, d) => 12 + hash(g + d) % 25;             // 동네별 예시 매물 수
  // [수정] guCount(구 전체 매물 수)는 매물 종류 필터를 반영하도록 아래 '좁히기 메뉴' 쪽으로 옮김

  /* ---------- 예시 매물 만들기 (나중에 매물 DB가 생기면 이 함수만 교체) ---------- */
  // 지금은 동 이름으로 랜덤 시드를 만들어서 '항상 같은' 가짜 매물을 만들어요 (random.seed 와 같은 원리)
  // 진짜 매물을 쓰려면 : views.py 에 매물 JSON API 를 만들고(nearby 처럼), 여기서 fetch 로 받아 같은 모양으로 돌려주면 됨
  //   돌려줄 모양 : [{ id, type: '원룸', p: [위도, 경도], dep: 보증금(만원), mon: 월세(만원), size: 면적(㎡), floor: 층 }, ...]
  const TYPES = [['원룸', .4], ['오피스텔', .2], ['투룸', .15], ['빌라', .15], ['아파트', .1]];
  const AREA = { 원룸: [16, 26], 오피스텔: [20, 33], 투룸: [33, 50], 빌라: [30, 60], 아파트: [59, 85] };
  function listingsOf(g, d, c) {
    const rnd = seeded(hash(g + d)), reg = regions[regionIdx(g, d)], base = .75 + rnd() * .55;
    return Array.from({ length: listCount(g, d) }, (_, id) => {
      let x = rnd();
      const type = (TYPES.find(([, w]) => (x -= w) < 0) || TYPES[0])[0];
      const mul = (reg ? reg.rent[type] : base) * (.85 + rnd() * .3);
      const [aDep, aMon] = AVG_RENT[type];
      const [a0, a1] = AREA[type];
      const ang = rnd() * Math.PI * 2, rad = 80 + rnd() * 600;
      const p = [c[0] + Math.sin(ang) * rad / 111000, c[1] + Math.cos(ang) * rad / 88000];
      return {
        id, type, p,
        dep: Math.max(100, Math.round(aDep * mul / 100) * 100), mon: Math.round(aMon * mul),
        size: Math.round(a0 + rnd() * (a1 - a0)), floor: 1 + Math.floor(rnd() * (type === '아파트' ? 20 : 5)),
      };
    });
  }

  /* ---------- 동네 중심 좌표 찾기 (카카오 주소 검색 → 주민센터 검색 → 구 중심) ---------- */
  const geocoder = kakao.maps.services ? new kakao.maps.services.Geocoder() : null;
  const places = kakao.maps.services ? new kakao.maps.services.Places() : null;
  const centerCache = {};
  function findCenter(g, d) {
    const key = g + ' ' + d;
    if (regionIdx(g, d) >= 0 && CENTER[d]) return Promise.resolve(CENTER[d]);
    if (centerCache[key]) return Promise.resolve(centerCache[key]);
    const OK = kakao.maps.services && kakao.maps.services.Status.OK;
    const done = (res, p) => res(centerCache[key] = p);
    return new Promise(res => {
      // [수정] 카카오 주소 검색을 못 쓰면 구 중심 근처로 (동 이름으로 조금씩 흩어 놓음)
      const near = () => { const b = GU_CENTER[g] || [37.5665, 126.9780], k = hash(d); return [b[0] + ((k % 97) / 97 - .5) * .02, b[1] + (((k / 97 | 0) % 89) / 89 - .5) * .025]; };
      if (!geocoder) return res(centerCache[key] = near());
      geocoder.addressSearch(`서울 ${key}`, (out, st) => {
        if (st === OK) return done(res, [+out[0].y, +out[0].x]);
        places.keywordSearch(`서울 ${key} 주민센터`, (out2, st2) => {    // 예: 종로1·2·3·4가동 처럼 주소로 안 찾아지는 동
          if (st2 === OK) return done(res, [+out2[0].y, +out2[0].x]);
          geocoder.addressSearch(`서울 ${g}`, (out3, st3) => done(res, st3 === OK ? [+out3[0].y, +out3[0].x] : [37.5665, 126.9780]));
        });
      });
    });
  }

  /* ---------- 지도 ---------- */
  const map = new kakao.maps.Map(el('mpMap'), { center: LL(CENTER.신림동), level: 5 });
  map.addControl(new kakao.maps.ZoomControl(), kakao.maps.ControlPosition.RIGHT);
  // [수정] 확대 · 축소 버튼 TOPLEFT → RIGHT (왼쪽 위는 좁히기 메뉴 자리)
  const popup = new kakao.maps.CustomOverlay({ yAnchor: 1, zIndex: 2000 });   // 말풍선 1개를 돌려 씀
  const ptDiv = document.createElement('div'); ptDiv.className = 'pt-pin';
  const ptMarker = new kakao.maps.CustomOverlay({ content: ptDiv, zIndex: 1500 });   // [추가] 지금 개수를 세는 위치
  const ring = new kakao.maps.Circle({ strokeColor: '#1fae66', strokeWeight: 2, fillColor: '#1fae66', fillOpacity: .07 });   // 반경 원

  // 상태값
  const cur = { gu: '', dong: '', center: null, list: [] };
  let selId = null, curIdx = -1, selToken = 0;
  let pt = null, ptLabel = '', radius = 500, nb = null, ctrl = null;
  let curCat = '안전';
  const onTypes = new Set();   // [수정] 지도에 핀을 켠 시설 종류들 (카드마다 따로 켜고 끔 · 처음엔 비어 있음 = 핀 없음)
  let facPins = [], homePins = {};

  function openPop(html, p) {
    popup.setContent(`<div class="fac-pop">${html}</div>`);
    popup.setPosition(LL(p));
    popup.setMap(map);
  }

  // 동네 점수 마커 (점수 데이터가 있는 동네만, 누르면 그 동네 선택)
  const dongPins = regions.map(r => new kakao.maps.CustomOverlay({ map: map, position: LL(CENTER[dongOf(r)]), xAnchor: 0, yAnchor: 0, zIndex: 1000 }));
  function drawDongPins() {
    dongPins.forEach((m, i) => {
      const r = regions[i], s = r.total;
      const div = document.createElement('div');
      div.className = 'dong-pin' + (i === curIdx ? ' on' : '');
      div.innerHTML = `<b style="background:${scoreColor(s)}">${s}</b>${dongOf(r)}`;
      guard(div);
      div.onclick = () => selectDong(guOf(r), dongOf(r));
      m.setContent(div);
    });
  }

  /* ---------- ① [수정] 지도 왼쪽 위 좁히기 메뉴 : 서울 → 구 → 동 → 매물 종류 ---------- */
  // 단계(stage) : 'seoul' 서울 전체(구별 매물 수 동그라미) → 'gu' 구 하나(동별 매물 수 동그라미) → 'dong' 동네(매물 가격 핀)
  // listType : 매물 종류 필터 ('' = 전체). 고르면 지도 숫자 · 목록 · 가격 핀이 모두 그 종류만 세요
  // ★ 구 동그라미 자리를 옮기려면 GU_CENTER 좌표만 바꾸기 (구청 근처 좌표)
  const GU_CENTER = {
    종로구: [37.5730, 126.9794], 중구: [37.5641, 126.9979], 용산구: [37.5324, 126.9900], 성동구: [37.5634, 127.0369], 광진구: [37.5385, 127.0823],
    동대문구: [37.5744, 127.0396], 중랑구: [37.6063, 127.0927], 성북구: [37.5894, 127.0167], 강북구: [37.6396, 127.0257], 도봉구: [37.6688, 127.0471],
    노원구: [37.6542, 127.0568], 은평구: [37.6027, 126.9291], 서대문구: [37.5791, 126.9368], 마포구: [37.5663, 126.9019], 양천구: [37.5170, 126.8664],
    강서구: [37.5509, 126.8495], 구로구: [37.4954, 126.8874], 금천구: [37.4569, 126.8955], 영등포구: [37.5264, 126.8962], 동작구: [37.5124, 126.9393],
    관악구: [37.4784, 126.9516], 서초구: [37.4837, 127.0324], 강남구: [37.5172, 127.0473], 송파구: [37.5145, 127.1059], 강동구: [37.5301, 127.1238],
  };
  const SEOUL_CENTER = [37.5565, 126.9900];
  const TYPE_KEYS = Object.keys(PROP_LABEL);   // 원룸 · 투룸 · 오피스텔 · 빌라 · 아파트
  let stage = 'dong', listType = '', dropLv = '';
  let areaPins = [], areaToken = 0;

  // 동네별 매물 종류 개수 (위치와 상관없어서 좌표 [0, 0] 으로 예시 매물을 만들어 셈 → 한 번 센 건 저장)
  const cntCache = {};
  function countOf(g, d, t = listType) {
    const key = g + ' ' + d;
    if (!cntCache[key]) {
      const c = { '': 0 }; TYPE_KEYS.forEach(k => c[k] = 0);
      listingsOf(g, d, [0, 0]).forEach(x => { c[x.type]++; c['']++; });
      cntCache[key] = c;
    }
    return cntCache[key][t];
  }
  const guCount = (g, t = listType) => DONGS[g].reduce((a, d) => a + countOf(g, d, t), 0);
  const seoulCount = (t = listType) => GUS.reduce((a, g) => a + guCount(g, t), 0);
  const scopeCount = t => cur.dong ? countOf(cur.gu, cur.dong, t) : cur.gu ? guCount(cur.gu, t) : seoulCount(t);
  const n = v => v.toLocaleString();

  // 메뉴 버튼 글자 · 왼쪽 위 경로 맞추기
  function renderPath() {
    el('mfGu').textContent = cur.gu || '전체';
    el('mfDong').textContent = cur.dong || (cur.gu ? '전체' : '-');
    el('mfBtnDong').disabled = !cur.gu;
    el('mfType').textContent = listType ? PROP_LABEL[listType] : '전체';
    el('mplType').textContent = (listType ? PROP_LABEL[listType] : '전체') + ' ▾';
    el('rgPath').innerHTML = cur.dong ? `<small>서울 › ${cur.gu}</small><b>${cur.dong}</b>` : cur.gu ? `<small>서울</small><b>${cur.gu}</b>` : '<small>지역</small><b>서울 전체</b>';
    el('rgReport').hidden = !cur.dong;   // 성적표는 동을 골랐을 때만
    el('mplName').textContent = cur.dong || cur.gu || '서울';
    el('selGu').value = cur.gu; fillDongSelect();   // [추가] 왼쪽 선택 상자도 맞춤
  }

  // 지도 위 구 · 동 동그라미 (이름 + 매물 수, 누르면 한 단계 좁혀짐)
  function clearArea() { areaPins.forEach(o => o.setMap(null)); areaPins = []; areaToken++; }
  function areaPin(p, name, cnt, onclick, cls = '') {
    const div = document.createElement('div');
    div.className = 'area-pin ' + cls;
    div.innerHTML = `<b>${name}</b><span>${n(cnt)}</span>`;
    guard(div);
    div.onclick = onclick;
    areaPins.push(new kakao.maps.CustomOverlay({ map: map, position: LL(p), content: div, xAnchor: .5, yAnchor: .5, zIndex: 1200 }));
  }
  // 동네 단계에서 쓰던 것(매물 핀 · 누른 위치 · 반경 원 · 시설 핀 · 점수 마커) 치우기
  function clearDongStage() {
    selToken++; selId = null;
    Object.values(homePins).forEach(o => o.setMap(null)); homePins = {};
    facPins.forEach(o => o.setMap(null)); facPins = [];
    popup.setMap(null); ptMarker.setMap(null); ring.setMap(null);
    if (ctrl) ctrl.abort();
    pt = null; nb = null;
    el('nbTitle').textContent = '지도를 눌러 보세요';
    el('mpChip').textContent = '📍 지도를 누르면 그 주변 시설을 세어 드려요';
    renderNearby();
  }
  const showDongPins = on => dongPins.forEach(m => m.setMap(on ? map : null));

  // 서울 전체 : 구별 매물 수 동그라미
  function goSeoul(move = true) {
    stage = 'seoul'; cur.gu = ''; cur.dong = '';
    clearDongStage(); clearArea(); showDongPins(false);
    if (move) { map.setLevel(9); map.setCenter(LL(SEOUL_CENTER)); }
    GUS.forEach(g => areaPin(GU_CENTER[g], g, guCount(g), () => goGu(g)));
    renderPath(); renderAreaList();
  }
  // 구 하나 : 동별 매물 수 동그라미 (동 위치는 카카오 주소 검색으로 하나씩 찾아서 찾는 대로 찍음)
  async function goGu(g, move = true) {
    stage = 'gu'; cur.gu = g; cur.dong = '';
    clearDongStage(); clearArea(); showDongPins(false);
    if (move) { map.setLevel(7); map.setCenter(LL(GU_CENTER[g])); }
    renderPath(); renderAreaList();
    const token = areaToken;
    for (const d of DONGS[g]) {
      const c = await findCenter(g, d);
      if (token !== areaToken) return;          // 그 사이 다른 곳을 골랐으면 그만
      areaPin(c, d, countOf(g, d), () => selectDong(g, d), 'dong');
    }
  }
  // 서울 · 구 단계일 때 왼쪽 목록 = 구 목록 / 동 목록
  function renderAreaList() {
    const items = stage === 'seoul' ? GUS.map(g => [g, guCount(g), () => goGu(g)])
      : DONGS[cur.gu].map(d => [d, countOf(cur.gu, d), () => selectDong(cur.gu, d)]);
    el('mplCount').textContent = n(items.reduce((a, x) => a + x[1], 0)) + '개';
    el('mplList').innerHTML = `<li class="mpl-hint">${stage === 'seoul' ? '구를 고르면 동네별 매물 수가 나와요' : '동네를 고르면 매물이 지도에 나와요'}</li>` +
      items.map(([name, cnt], i) => `<li data-i="${i}" class="area"><b>${name}</b><span class="go">${n(cnt)}개 ›</span></li>`).join('');
    el('mplList').querySelectorAll('li[data-i]').forEach(li => li.onclick = items[+li.dataset.i][2]);
  }

  // 매물 종류 바꾸기 (지도 '매물' 메뉴 · 왼쪽 목록 버튼)
  function setType(t) {
    listType = t;
    // 오른쪽 점수 패널의 매물 종류도 같이 맞춤 (실용성 점수의 시세 기준)
    const rd = t && document.querySelector(`#propGroup input[value="${t}"]`);
    if (rd && !rd.checked) { rd.checked = true; rd.dispatchEvent(new Event('change', { bubbles: true })); }
    renderPath();
    if (stage === 'dong') renderListings(); else if (stage === 'seoul') goSeoul(false); else goGu(cur.gu, false);
  }

  // 드롭다운 열기 (lv : sido 지역 / gu 구 / dong 동 / type 매물 종류)
  function openDrop(lv) {
    const box = el('mfDrop');
    if (dropLv === lv) return closeDrop();
    dropLv = lv; box.hidden = false;
    el('mpFilter').querySelectorAll('.mf-btn').forEach(b => b.classList.toggle('on', b.dataset.lv === lv));
    const btn = (attrs, name, cnt, on) => `<button ${attrs} class="${on ? 'on' : ''}"><span>${name}</span><small>${cnt}</small></button>`;
    if (lv === 'sido') {
      box.innerHTML = `<h4>지역</h4><div class="mf-grid">${btn('data-v="서울"', '서울 전체', n(seoulCount()), !cur.gu)}
        <button disabled><span>경기</span><small>준비 중</small></button><button disabled><span>인천</span><small>준비 중</small></button></div>`;
      box.querySelector('[data-v]').onclick = () => { closeDrop(); goSeoul(); };
    } else if (lv === 'gu') {
      box.innerHTML = `<h4>서울 구 고르기 <small>(매물 수)</small></h4><div class="mf-grid">${btn('data-v=""', '서울 전체', n(seoulCount()), !cur.gu)}${GUS.map(g => btn(`data-v="${g}"`, g, n(guCount(g)), g === cur.gu)).join('')}</div>`;
      box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { closeDrop(); b.dataset.v ? goGu(b.dataset.v) : goSeoul(); });
    } else if (lv === 'dong') {
      box.innerHTML = `<h4>${cur.gu} 동 고르기</h4><input type="text" id="mfSearch" placeholder="동 이름 입력 (예: 서교동) · 서울 전체에서 찾아요" /><div class="mf-grid two" id="mfDongs"></div>`;
      const draw = () => {
        const q = el('mfSearch').value.replace(/\s/g, '');
        const items = q ? ALL.filter(([g, d]) => (g + d).includes(q)) : [['', '전체'], ...DONGS[cur.gu].map(d => [cur.gu, d])];
        el('mfDongs').innerHTML = items.length ? items.map(([g, d]) => g ? btn(`data-g="${g}" data-d="${d}"`, d, (q ? g + ' ' : '') + n(countOf(g, d)), g === cur.gu && d === cur.dong)
          : btn('data-g=""', `${cur.gu} 전체`, n(guCount(cur.gu)), !cur.dong)).join('') : '<p class="mf-none">검색 결과가 없어요</p>';
        el('mfDongs').querySelectorAll('button').forEach(b => b.onclick = () => { closeDrop(); b.dataset.g ? selectDong(b.dataset.g, b.dataset.d) : goGu(cur.gu); });
      };
      el('mfSearch').addEventListener('input', draw); draw(); el('mfSearch').focus();
    } else {
      box.innerHTML = `<h4>매물 종류 <small>(${cur.dong || cur.gu || '서울'} 매물 수)</small></h4><div class="mf-grid">${btn('data-v=""', '전체', n(scopeCount('')), !listType)}${TYPE_KEYS.map(t => btn(`data-v="${t}"`, PROP_LABEL[t], n(scopeCount(t)), t === listType)).join('')}</div>`;
      box.querySelectorAll('[data-v]').forEach(b => b.onclick = () => { closeDrop(); setType(b.dataset.v); });
    }
  }
  function closeDrop() {
    dropLv = ''; el('mfDrop').hidden = true;
    el('mpFilter').querySelectorAll('.mf-btn').forEach(b => b.classList.remove('on'));
  }
  el('mpFilter').querySelectorAll('.mf-btn').forEach(b => b.onclick = e => { e.stopPropagation(); openDrop(b.dataset.lv); });
  el('mfDrop').addEventListener('click', e => e.stopPropagation());
  document.addEventListener('click', () => dropLv && closeDrop());   // 메뉴 밖을 누르면 닫힘

  // [추가] 왼쪽 선택 상자 (서울 → 구 → 동)
  el('selGu').innerHTML = '<option value="">구 선택 (서울 전체)</option>' + GUS.map(g => `<option value="${g}">${g}</option>`).join('');
  function fillDongSelect() {
    el('selDong').disabled = !cur.gu;
    el('selDong').innerHTML = !cur.gu ? '<option value="">먼저 구를 고르세요</option>'
      : `<option value="">동 선택 (${cur.gu} 전체)</option>` + DONGS[cur.gu].map(d => `<option value="${d}">${d}</option>`).join('');
    el('selDong').value = cur.dong || '';
  }
  el('selSido').onchange = () => goSeoul();
  el('selGu').onchange = e => e.target.value ? goGu(e.target.value) : goSeoul();
  el('selDong').onchange = e => e.target.value ? selectDong(cur.gu, e.target.value) : goGu(cur.gu);

  /* ---------- [추가] 오른쪽 점수 : 동네 점수 / 고른 매물 점수 ---------- */
  //  점수 계산 재료 : 7개 동은 script.js regions, 나머지 동은 data.js 의 예시 수치(window.DR)
  //  매물 점수 = 그 동네의 안전 · 편의 + 그 매물의 보증금 · 월세로 다시 계산한 집값·교통
  //  ★ 진짜 매물 · 시설 데이터가 생기면 dongTarget(동네 재료) · listingTarget(매물 재료)만 바꾸면 됨
  const avgScore = s => Math.round(FKEYS.reduce((a, k) => a + s[k], 0) / FKEYS.length);
  function dongTarget(g, d) {
    const i = regionIdx(g, d);
    if (i >= 0) return regions[i];
    const D = window.DR && DR.findDong(g, d);
    if (!D) return regions[0];
    const m = D.m, A = DR.AVG_M, sc = k => Math.max(0, Math.round(m[k] / A[k] * AVG_D[k]));   // 동 전체 개수 → 화면 기준(서울 평균 맞춤)으로 환산
    const r = {
      name: `서울 ${g} ${d}`, f: { 안전: D.s.safe, 편의: D.s.conv, 뷰티: D.s.beauty },
      d: { cctv: sc('cctv'), police: m.policeDist, lamp: sc('lamp'), conv: sc('conv'), cafe: sc('cafe'), laundry: sc('laundry'), olive: sc('olive'), hair: sc('hair'), nail: sc('nail') },
      subway: m.subway, hospital: sc('hospital'), rent: Object.fromEntries(TYPE_KEYS.map(t => [t, +(m.monthly / 55).toFixed(2)])),
    };
    r.s = { ...r.f, 편의: convenience(r), 실용성: practical(r) }; r.total = avgScore(r.s);
    return r;
  }
  function listingTarget(base, x) {
    const r = { ...base, own: x, rent: { ...base.rent, [x.type]: x.mon / AVG_RENT[x.type][1] } };
    r.s = { ...base.f, 편의: convenience(r), 실용성: practical(r, x.type) }; r.total = avgScore(r.s);
    return r;
  }
  let scoreR = null;   // 지금 오른쪽에 보이는 점수 대상 (실용 탭 카드도 이걸 씀)
  function showDongScore() {
    if (!cur.dong || !window.setScoreTarget) return;
    scoreR = dongTarget(cur.gu, cur.dong);
    setScoreTarget(scoreR, cur.dong, `서울 ${cur.gu} · 동네 전체`);
    if (curCat === '실용') renderPractical();
  }
  function showListingScore(x) {
    if (!window.setScoreTarget) return;
    scoreR = listingTarget(dongTarget(cur.gu, cur.dong), x);
    if (curCat === '실용') renderPractical();
    setScoreTarget(scoreR, `${PROP_LABEL[x.type]} ${x.dep.toLocaleString()}/${x.mon}`,
      `${cur.dong} · ${x.floor}층 · ${x.size}㎡ <span class="sp-own">고른 매물 점수</span>`);
  }
  el('mplType').onclick = e => { e.stopPropagation(); openDrop('type'); };

  // 동네 고르기 (왼쪽 목록 / 지도 점수 마커 / 오른쪽 셀렉트 / 처음 들어올 때)
  async function selectDong(g, d, { fromSelect = false } = {}) {
    // [수정] 좁히기 메뉴 '동' 단계로 들어감 (구 · 동 동그라미는 치우고 점수 마커는 다시 보임)
    stage = 'dong'; clearArea(); showDongPins(true);
    Object.assign(cur, { gu: g, dong: d }); selId = null;
    renderPath();
    el('rgReport').href = `${URLS.dongView}?gu=${encodeURIComponent(g)}&dong=${encodeURIComponent(d)}`;   // 동네 성적표 링크 (compare 앱 · 주소는 base.html 의 window.URLS)

    // [수정] 오른쪽 점수 패널 = 이 동네 점수 (예전엔 7개 동만 나왔음 → 이제 서울 모든 동)
    curIdx = regionIdx(g, d);
    drawDongPins();
    showDongScore();

    const token = ++selToken;
    el('mplList').innerHTML = '<li class="mpl-none">동네 위치를 찾는 중…</li>';
    const c = await findCenter(g, d);
    if (token !== selToken) return;                 // 그 사이 다른 동네를 눌렀으면 무시
    cur.center = c; cur.list = listingsOf(g, d, c);
    map.setLevel(5); map.panTo(LL(c));
    renderListings();
    setPoint(c, `${d} 중심`);
  }

  /* ---------- ② 매물 목록 + 지도 가격 핀 ---------- */
  function renderListings() {
    // [수정] '○○만' 체크박스 대신 좁히기 메뉴의 매물 종류(listType)로 거름
    const items = cur.list.filter(x => !listType || x.type === listType).sort((a, b) => distM(cur.center, a.p) - distM(cur.center, b.p));
    el('mplCount').textContent = items.length + '개';
    el('mplList').innerHTML = items.length ? items.map(x => `<li data-id="${x.id}" class="${x.id === selId ? 'on' : ''}">
        <span class="ty">${PROP_LABEL[x.type]}</span>
        <div><b>${x.dep.toLocaleString()} / ${x.mon}만원</b><small>${x.floor}층 · ${x.size}㎡ · 동네 중심에서 ${distM(cur.center, x.p)}m</small></div>
        <span class="go">주변 보기 ›</span></li>`).join('')
      : `<li class="mpl-none">이 동네에는 ${PROP_LABEL[listType]} 예시 매물이 없어요</li>`;
    el('mplList').querySelectorAll('li[data-id]').forEach(li => li.onclick = () => pickListing(+li.dataset.id, true));

    Object.values(homePins).forEach(o => o.setMap(null)); homePins = {};
    items.forEach(x => {
      const div = document.createElement('div');
      div.className = 'home-pin' + (x.id === selId ? ' on' : '');
      div.textContent = `${x.dep >= 10000 ? (x.dep / 10000).toFixed(1) + '억' : x.dep.toLocaleString()}/${x.mon}`;
      guard(div);
      div.onclick = () => pickListing(x.id, false);
      homePins[x.id] = new kakao.maps.CustomOverlay({ map: map, position: LL(x.p), content: div, xAnchor: .5, yAnchor: 1, zIndex: x.id === selId ? 1400 : 1100 });
    });
  }
  // 매물 고르기 → 그 집 위치 기준으로 주변 시설 개수 다시 세기
  function pickListing(id, fromList) {
    const x = cur.list.find(v => v.id === id);
    if (!x) return;
    selId = id;
    el('mplList').querySelectorAll('li[data-id]').forEach(li => li.classList.toggle('on', +li.dataset.id === id));
    Object.entries(homePins).forEach(([k, o]) => { o.getContent().classList.toggle('on', +k === id); o.setZIndex(+k === id ? 1400 : 1100); });
    if (!fromList) {
      const li = el('mplList').querySelector(`li[data-id="${id}"]`);
      if (li) li.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    if (map.getLevel() > 4) map.setLevel(4);
    map.panTo(LL(x.p));
    setPoint(x.p, `${PROP_LABEL[x.type]} ${x.dep.toLocaleString()}/${x.mon} 주변`);
    showListingScore(x);   // [추가] 고른 매물의 점수를 오른쪽에
    openPop(`<b>${PROP_LABEL[x.type]} · ${x.dep.toLocaleString()} / ${x.mon}만원</b><br>${x.floor}층 · ${x.size}㎡ · 예시 매물`, x.p);
  }

  /* ---------- ③ 누른 위치 주변 시설 개수 (DB) ---------- */
  async function setPoint(p, label) {
    pt = p; ptLabel = label;
    ptMarker.setPosition(LL(p)); ptMarker.setMap(map);
    ring.setPosition(LL(p)); ring.setRadius(radius); ring.setMap(map);
    el('mpChip').textContent = `📍 ${label} · 반경 ${radLabel(radius)}`;
    el('nbTitle').textContent = label;
    nb = null; renderNearby();
    if (ctrl) ctrl.abort();
    ctrl = new AbortController();
    try {
      // fetch = 파이썬 requests.get 과 같은 역할 : 우리 Django 서버(views.py 의 nearby)에 물어보고 JSON 을 받아옴
      // await = 답이 올 때까지 기다림 /  res.json() = response.json()
      // 주소는 base.html 의 window.URLS.nearby (= {% url 'find:nearby' %} = /find/api/nearby/)
      const res = await fetch(`${URLS.nearby}?lat=${p[0].toFixed(6)}&lng=${p[1].toFixed(6)}&r=${radius}`, { signal: ctrl.signal });
      if (!res.ok) throw new Error(res.status);
      nb = await res.json();
    } catch (e) {
      if (e.name === 'AbortError') return;         // 더 새로운 요청이 있으면 이건 버림
      nb = { error: true };
    }
    renderNearby();
  }

  // 받아온 JSON(nb) 으로 왼쪽 카드 3개를 다시 그리기 + 지도에 시설 핀 찍기
  // [추가] 실용 탭 카드 : 고른 매물(없으면 동네)의 월세 · 전세 · 역 거리 (병원 · 약국은 편의 탭으로 옮김)
  function renderPractical() {
    facPins.forEach(o => o.setMap(null)); facPins = [];
    const r = scoreR, D = cur.dong && window.DR && DR.findDong(cur.gu, cur.dong);
    const note = el('nbNote'); note.classList.remove('warn');
    if (!r || !cur.dong) { el('mplSum').innerHTML = '<p class="mpl-none">동을 고르면 시세 · 교통 정보가 나와요</p>'; note.textContent = ''; return; }
    const x = r.own, [dep, mon] = x ? [x.dep, x.mon] : rentOf(r);
    const card = (icon, bg, label, sub, v, unit) => `<div class="mpl-card"><span class="ic" style="background:${bg}">${icon}</span><span><b>${label}</b><small>${sub}</small></span><strong>${v}<em>${unit}</em></strong></div>`;
    const avg = AVG_RENT[x ? x.type : curProp];
    el('mplSum').innerHTML = [
      card('💰', '#e8f7ee', x ? '이 매물 월세' : `${PROP_LABEL[curProp]} 월세 시세`, `보증금 ${dep.toLocaleString()}만원 · 서울 평균 ${avg[1]}만원`, mon, '만원'),
      D ? card('🏠', '#e6f0fd', '전세 시세', '동네 전세 중간값', (D.m.jeonse / 10000).toFixed(1), '억') : '',
      card('🚇', '#f1edfe', '지하철역까지', `걸어서 약 ${Math.max(1, Math.round(r.subway / 80))}분`, r.subway.toLocaleString(), 'm'),
    ].join('');
    note.textContent = '실용 정보는 시세 · 교통 예시 데이터예요. 매물을 고르면 그 매물 기준으로 바뀌어요.';
  }

  function renderNearby() {
    if (curCat === '실용') return renderPractical();   // [추가]
    const types = CATS[curCat], R = radLabel(radius);
    el('mplSum').innerHTML = types.map(t => {
      const k = nb && nb.kinds && nb.kinds[t.d];
      let v = '-', unit = '', sub = !pt ? '지도를 누르면 세어 드려요' : nb ? '데이터 없음' : '불러오는 중…';   // [수정] 위치를 안 고른 상태 문구 추가
      if (k && t.dist) {                            // 경찰서 · 지구대 : 가장 가까운 곳까지 거리
        v = k.nearest == null ? '2km+' : k.nearest.toLocaleString(); unit = k.nearest == null ? '' : 'm';
        sub = `가장 가까운 곳 · 반경 ${R} 안 ${k.places}곳`;
      } else if (k) {
        v = k.count.toLocaleString(); unit = t.unit;
        sub = k.count !== k.places ? `반경 ${R} 안 · ${k.places}곳에 설치` : `반경 ${R} 안`;
      }
      return `<button class="mpl-card${onTypes.has(t.d) ? ' on' : ''}" data-d="${t.d}" aria-pressed="${onTypes.has(t.d)}">
        <span class="ic" style="background:${t.bg}">${t.icon}</span>
        <span><b>${t.label}</b><small>${sub}</small></span>
        <strong>${v}<em>${unit}</em></strong></button>`;
    }).join('');
    el('mplSum').querySelectorAll('.mpl-card').forEach(b => b.onclick = () => {
      // [수정] 누르면 그 시설 핀이 켜지고, 한 번 더 누르면 그 시설 핀만 꺼짐 (다른 카드는 그대로)
      const d = b.dataset.d;
      onTypes.has(d) ? onTypes.delete(d) : onTypes.add(d);
      renderNearby();
    });

    const note = el('nbNote');
    note.classList.toggle('warn', !!(nb && (nb.error || nb.db_empty)));
    note.textContent = !pt ? '구 · 동 단계에서도 지도를 누르면 그 위치 기준으로 세어요.' : !nb ? '' : nb.error ? '시설 정보를 불러오지 못했어요. 서버(/find/api/nearby/)를 확인해 주세요.'
      : nb.db_empty ? '아직 DB에 시설 데이터가 없어요. 터미널에서 python manage.py load_facility 를 실행하면 개수가 나와요.'
      : '지도에서 다른 곳을 누르거나 매물을 고르면 그 위치 기준으로 다시 세요. 카드를 누르면 그 시설 핀이 지도에 켜지고, 한 번 더 누르면 꺼져요.';

    // 지도 시설 핀 (지금 탭 + 고른 카드만)
    facPins.forEach(o => o.setMap(null)); facPins = [];
    if (!nb || !nb.kinds) return;
    let left = MAX_FAC_PIN;
    types.filter(t => onTypes.has(t.d)).forEach(t => {   // 켠 카드의 시설만
      (nb.kinds[t.d].points || []).slice(0, Math.max(left, 0)).forEach(([la, ln, name, dist]) => {
        const div = document.createElement('div');
        div.className = 'fac-pin sm';
        div.style.background = t.color;
        div.innerHTML = `<span>${t.icon}</span>`;
        guard(div);
        div.onclick = () => openPop(`<b>${t.label}</b>${name ? '<br>' + name : ''}<br>여기서 ${dist}m`, [la, ln]);
        facPins.push(new kakao.maps.CustomOverlay({ map: map, position: LL([la, ln]), content: div, xAnchor: .5, yAnchor: 1 }));
        left--;
      });
    });
  }

  // 지도 아무 곳이나 누르면 → 그 위치 기준으로 개수 세기
  kakao.maps.event.addListener(map, 'click', e => {
    if (Date.now() - overlayHit < 400) return;      // 핀을 누른 거면 무시
    popup.setMap(null);
    selId = null;
    el('mplList').querySelectorAll('li.on').forEach(li => li.classList.remove('on'));
    Object.values(homePins).forEach(o => o.getContent().classList.remove('on'));
    setPoint([e.latLng.getLat(), e.latLng.getLng()], '선택한 위치');
  });
  // 반경 바꾸기
  el('radGroup').querySelectorAll('button').forEach(b => b.onclick = () => {
    el('radGroup').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    radius = +b.dataset.r;
    if (pt) setPoint(pt, ptLabel);
  });
  // 안전 · 편의 · 실용 탭
  el('mplTabs').querySelectorAll('button').forEach(b => b.onclick = () => {
    el('mplTabs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    curCat = b.dataset.c; onTypes.clear(); renderNearby();   // 탭을 바꾸면 켠 핀은 모두 끔
  });

  // [수정] 오른쪽 7개 동 셀렉트는 숨김 (왼쪽 선택 상자 · 지도에서 고름)
  // 매물 종류를 바꾸면 종합점수(마커 숫자)와 '○○만' 필터가 바뀜
  // [수정] 좁히기 메뉴에서 매물 종류를 골라 둔 상태면 메뉴도 같이 바뀜
  document.querySelectorAll('#propGroup input').forEach(x => x.addEventListener('change', () => setTimeout(() => {
    if (listType && listType !== curProp) { listType = curProp; renderPath(); }
    drawDongPins();
    if (stage === 'dong') { renderListings(); const x = cur.list.find(v => v.id === selId); x ? showListingScore(x) : showDongScore(); }
  }, 50)));

  // 처음 들어올 때 보여 줄 동네
  //   ?gu=관악구&dong=신림동 (동네 성적표 · 비교에서 넘어올 때)
  //   ?q=신림동             (메인 화면 검색창 · #해시태그에서 넘어올 때, find/views.py 가 q 를 넘겨 줌)
  //   ?region=번호           (처음 프로젝트 방식, 7개 동 regions 번호)
  //   아무것도 없으면 신림동
  const P = new URLSearchParams(location.search);
  const qWord = (P.get('q') || '').replace(/\s|서울/g, '');
  const hit = P.get('gu') && DONGS[P.get('gu')] && DONGS[P.get('gu')].includes(P.get('dong')) ? [P.get('gu'), P.get('dong')]
    : qWord ? (ALL.find(([g, d]) => d === qWord || g + d === qWord) || ALL.find(([g, d]) => (g + d).includes(qWord)))
    : null;
  const r0 = regions[+P.get('region')] || regions[0];
  if (qWord && !hit) el('nbNote').textContent = `'${P.get('q')}' 동네를 찾지 못해서 신림동을 보여 드려요.`;
  hit ? selectDong(hit[0], hit[1], { fromSelect: true }) : selectDong(guOf(r0), dongOf(r0), { fromSelect: true });
  setTimeout(() => { map.relayout(); if (cur.center) map.setCenter(LL(cur.center)); }, 200);
});

/* =====================================================================
   3. 동네커뮤니티 : 분류 탭 + 구 · 동 · 키워드로 글 걸러 보기
===================================================================== */
(() => {
/* ===== 5. 커뮤니티 : 분류 탭 ===== */
const commTabs = document.querySelectorAll('#commTabs button');
if (commTabs.length) {
  const posts = document.querySelectorAll('#postList .post');
  commTabs.forEach(btn => btn.onclick = () => {
    commTabs.forEach(b => b.classList.toggle('on', b === btn));
    let n = 0;
    posts.forEach(p => {
      const show = btn.dataset.cat === 'all' || p.dataset.cat === btn.dataset.cat;
      p.style.display = show ? '' : 'none';
      if (show) p.querySelector('.no').textContent = ++n;
    });
    $('postEmpty').style.display = n ? 'none' : 'block';
  });
  if ($('writeBtn')) $('writeBtn').onclick = () => {
    $('writeHint').classList.add('show');
    setTimeout(() => $('writeHint').classList.remove('show'), 1800);
  };
}
})();

/* ===== 커뮤니티 : 구 · 동 · 카테고리 · 키워드로 글 걸러 보기 ===== */
addEventListener('load', () => {
  const GU = ['강남구','강동구','강북구','강서구','관악구','광진구','구로구','금천구','노원구','도봉구','동대문구','동작구','마포구',
              '서대문구','서초구','성동구','성북구','송파구','양천구','영등포구','용산구','은평구','종로구','중구','중랑구'];
  const posts = [...document.querySelectorAll('#postList .post')];
  if (!document.getElementById('postList')) return;   // 커뮤니티 페이지가 아니면 건너뜀 (글이 0개여도 구 목록 · 안내는 보여 줌)
  const empty = document.getElementById('postEmpty');
  const guSel = document.getElementById('guSel'), dongSel = document.getElementById('dongSel');

  // 글의 "관악구 신림동" 글자에서 구 · 동 읽기
  posts.forEach(p => {
    const m = (p.querySelector('.cat2')?.textContent || '').match(/(\S+구)\s+(\S+동)/);
    p.dataset.gu = m ? m[1] : '';
    p.dataset.dong = m ? m[2] : '';
  });

  const q = new URLSearchParams(location.search);   // /community/?gu=관악구&dong=신림동 으로도 열 수 있음
  let curGu = q.get('gu') || 'all', curDong = q.get('dong') || 'all', curKw = null;

  // 구 목록 채우기 (글 개수 같이 표시)
  guSel.innerHTML = '<option value="all">서울 전체</option>' + GU.map(g => {
    const n = posts.filter(p => p.dataset.gu === g).length;
    return `<option value="${g}">${g}${n ? ` (${n})` : ''}</option>`;
  }).join('');
  guSel.value = curGu;

  // 동 목록 채우기 (선택한 구에 글이 있는 동만)
  function fillDong() {
    const dongs = [...new Set(posts.filter(p => p.dataset.gu === curGu).map(p => p.dataset.dong))];
    dongSel.innerHTML = '<option value="all">동 전체</option>' + dongs.map(d => `<option value="${d}">${d}</option>`).join('');
    dongSel.disabled = curGu === 'all';
    if (!dongs.includes(curDong)) curDong = 'all';
    dongSel.value = curDong;
  }
  const inArea = p => (curGu === 'all' || p.dataset.gu === curGu) && (curDong === 'all' || p.dataset.dong === curDong);

  // 글 걸러 보기 (구 · 동 + 카테고리 + 키워드)
  function apply() {
    const catBtn = document.querySelector('#commTabs button.on');
    const cat = catBtn ? catBtn.dataset.cat : 'all';
    let n = 0;
    posts.forEach(p => {
      const ok = inArea(p)
        && (cat === 'all' || p.dataset.cat === cat)
        && (!curKw || p.dataset.kw.split(',').includes(curKw));
      p.style.display = ok ? '' : 'none';
      if (ok) n++;
    });
    if (empty) empty.style.display = n ? 'none' : 'block';
    drawSum(); drawKw();
  }

  // 선택한 지역 요약 한 줄
  function drawSum() {
    const box = document.getElementById('dongSum');
    if (curGu === 'all') { box.style.display = 'none'; return; }
    const cnt = posts.filter(inArea).length;
    const name = curDong === 'all' ? curGu : `${curGu} ${curDong}`;
    const r = curDong !== 'all' && typeof regions !== 'undefined' ? regions.find(x => x.name.includes(curDong)) : null;
    box.style.display = '';
    const mapHref = curDong === 'all' ? `${URLS.listing}?q=${encodeURIComponent(curGu)}` : `${URLS.listing}?gu=${encodeURIComponent(curGu)}&dong=${encodeURIComponent(curDong)}`;   // 맞춤매물 지도로
    box.innerHTML = `<b>${name}</b>${r ? ` · 안심점수 <em>${r.total}</em>` : ''} · 글 ${cnt}개 <a href="${mapHref}">지도에서 보기 ›</a>`;
  }

  // 인기 키워드 순위 (선택한 지역 기준)
  function drawKw() {
    const cnt = {};
    posts.filter(inArea).forEach(p => (p.dataset.kw || '').split(',').filter(Boolean).forEach(k => cnt[k] = (cnt[k] || 0) + 1));
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const list = document.getElementById('kwList');
    list.innerHTML = top.map(([k, c], i) =>
      `<li class="${k === curKw ? 'on' : ''}" data-kw="${k}"><span class="rk">${i + 1}</span>#${k}<small>${c}건</small></li>`
    ).join('') || '<li class="none">아직 이 지역 글이 없어요</li>';
    list.querySelectorAll('li[data-kw]').forEach(li => li.onclick = () => {
      curKw = curKw === li.dataset.kw ? null : li.dataset.kw;   // 한 번 더 누르면 해제
      apply();
    });
  }

  guSel.onchange = () => { curGu = guSel.value; curDong = 'all'; curKw = null; fillDong(); apply(); };
  dongSel.onchange = () => { curDong = dongSel.value; curKw = null; apply(); };
  // 기존 카테고리 탭(script.js)이 동작한 다음에 지역 · 키워드 조건도 같이 적용
  document.querySelectorAll('#commTabs button').forEach(b => b.addEventListener('click', () => setTimeout(apply, 0)));

  fillDong();
  apply();
});

/* =====================================================================
   4. 서울 동네 가이드 : 커뮤니티 아래 기사 카드 목록 + 기사 페이지 (/find/guide/?t=safe)
===================================================================== */
(() => {
if (!window.DR) return;
const { byId, PARAM, esc, josa, SCORED_AT, TH, N, RANKED, badge, dongUrl, themeUrl, notice } = window.DR;

// 2-4. 서울 동네 가이드 (기사 카드)
const GUIDE_K = ['safe', 'conv', 'commute', 'afford', 'beauty'];   // 기사로 만들 테마 (data.js THEMES 의 k 값) ★ 추가 · 삭제 · 순서 변경
const guideList = byId('drGuideList');
if (guideList) guideList.innerHTML = GUIDE_K.map(k => {
  const t = TH[k], top = RANKED[k][0];
  return `<a class="guide-card" href="${URLS.guide}?t=${k}" style="--tc:${t.c};--tb:${t.bg}">
    <span class="gc-ic">${t.icon}</span><small>2026 서울 TOP 10</small><b>${t.name.replace('동네', '동네 TOP 10')}</b>
    <p>1위는 ${top.gu} ${esc(top.dong)}. ${t.crit} 기준으로 골랐어요.</p></a>`;
}).join('');

/* =====================================================================
   10. 가이드 기사 (/find/guide/ 목록 · /find/guide/?t=safe 기사) : 데이터로 자동 작성되는 TOP 10 글
===================================================================== */
const gdBox = byId('gdBox');
if (gdBox) {
  const t = TH[PARAM.get('t')];
  if (!t || !GUIDE_K.includes(t.k)) {
    gdBox.innerHTML = `<div class="center"><span class="eyebrow">서울 동네 가이드</span><h1 class="dr-title">데이터로 고른<br/><em>2026 서울 동네 TOP 10</em></h1>
      <p class="dr-desc">테마별로 ${N}개 동을 채점해서 상위 10곳을 골랐어요.</p></div>
      <div class="guide-grid" id="drGuideList2">${GUIDE_K.map(k => { const x = TH[k], a = RANKED[k][0];
        return `<a class="guide-card" href="${URLS.guide}?t=${k}" style="--tc:${x.c};--tb:${x.bg}"><span class="gc-ic">${x.icon}</span><small>2026 서울 TOP 10</small><b>${x.name.replace('동네', '동네 TOP 10')}</b><p>1위는 ${a.gu} ${esc(a.dong)}. ${x.crit} 기준으로 골랐어요.</p></a>`; }).join('')}</div>`;
  } else {
    document.title = `2026 서울 ${t.name} TOP 10 | 내일의 집`;
    const top = RANKED[t.k].slice(0, 10);   // 1~10위 (RANKED[t.k][0:10])
    const cnt = {}; top.forEach(d => cnt[d.gu] = (cnt[d.gu] || 0) + 1);
    const [mg, mc] = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    const others = GUIDE_K.filter(k => k !== t.k);
    gdBox.innerHTML = `<article class="article" style="--tc:${t.c};--tb:${t.bg}">
      <p class="rp-loc"><a href="${URLS.guide}">서울 동네 가이드</a></p>
      <h1>2026 서울 ${t.name} TOP 10</h1>
      <p class="ar-lead">${t.desc} 서울 ${N}개 행정동을 같은 기준으로 채점해서 상위 10곳을 골랐어요. ${mg}${josa(mg, '이', '가')} ${mc}곳으로 가장 많이 들었어요.</p>
      <div class="ar-crit"><b>📐 이렇게 골랐어요</b><ul>${t.w.map(([n, w]) => `<li>${n} <em>${w}%</em></li>`).join('')}</ul></div>
      <ol class="ar-list">${top.map((d, i) => `<li><span class="no">${i + 1}</span><div>
        <h3><a href="${dongUrl(d)}">${d.gu} ${esc(d.dong)}</a> ${badge(d.grade.total)}</h3>
        <p>${esc(d.nick)}. ${t.key(d)}, ${t.short} 점수 ${d.s[t.k]}점으로 서울 ${i + 1}위예요. 종합으로는 ${d.rank.total}위이고, 월세 중간값은 ${d.m.monthly}만원이에요.</p></div></li>`).join('')}</ol>
      <div class="ar-faq"><h3>💬 자주 묻는 질문</h3>
        <details class="faq"><summary>순위는 얼마나 자주 바뀌나요?</summary><p>공공데이터가 갱신될 때마다 다시 채점해요. 마지막 채점일은 ${SCORED_AT}이에요.</p></details>
        <details class="faq"><summary>점수에 빠진 건 없나요?</summary><p>시설의 수와 밀도만 봐요. 시설의 품질, 실제 범죄 발생, 소득, 집값 상승률은 넣지 않았어요.</p></details></div>
      <div class="ar-cta"><a class="dr-btn" href="${themeUrl(t.k)}">전체 순위 보기 ›</a><a class="dr-btn" href="${URLS.match}">나한테 맞는 동네 추천받기 ›</a></div>
      <h3 class="rp-h" style="margin-top:30px">다른 가이드</h3>
      <div class="guide-grid sm">${others.map(k => `<a class="guide-card" href="${URLS.guide}?t=${k}" style="--tc:${TH[k].c};--tb:${TH[k].bg}"><span class="gc-ic">${TH[k].icon}</span><b>${TH[k].name} TOP 10</b></a>`).join('')}</div>
      ${notice}</article>`;
  }
}
})();
