/* =====================================================================
   내일의 집 - [🧭 생활맞춤] static/js/commute.js  [추가 2026-12 · 수정 2026-12-24 이름 '출퇴근 · 통학' → '생활맞춤']
   ---------------------------------------------------------------------
   commute/templates/commute_○○.html 의 <div id="cmBox" data-page="○○"> 를 채움
     base  1 기준점 설정 : 직장인 · 대학생 · 그 외 → 위치(목록 · 주소 검색) → 이동수단 · 생활 (+ 월 실수령액, 저장 안 함)
     dong  2 통근 동네   : 왼쪽 '나의 이동 조건' + 오른쪽 추천 요약 3개 · 시간과 비용 지도(dongmap.js) + 표 · 월 비용 막대 · 범위 그림
     value 3 가성비 비교 : 한 달 예산 슬라이더 · 원룸 / 오피스텔 → 비용 대비 만족도 그래프 + 예산 안 TOP 3
     near  4 근처 매물   : 30 · 45 · 60분 · 월세 50만 이하 · 방 유형 · (대학생) 단기 계약 → 매물 카드 → 매물 상세
   생활 프로필은 static/js/naeil.js 의 NE.profile() / NE.setLife() (Store 의 prof 에 저장)
   ※ data.js → naeil.js 다음에 불러와야 함
   ★ 수정 포인트
     - 통근 동네 범위 (분)            : MAX_MIN
     - 표에 처음 보여 줄 동네 수       : ROWS
     - 오피스텔 월세 차이 (만원, 예시) : OFFICE_PLUS
     - 관리비 (만원, 예시)             : naeil.js 의 scoreOf 안 '+ 7'
===================================================================== */
(() => {
if (!window.NE) return;
const NE = window.NE, { esc } = window.DR, box = document.getElementById('cmBox');
if (!box) return;
const page = box.dataset.page;
const MAX_MIN = 60, ROWS = 8, OFFICE_PLUS = 12;
const inc = +(new URLSearchParams(location.search).get('inc') || 0);   // 월 실수령액 (주소로만 받음, 저장 안 함)
const S = { q: '', nmin: 45, cheap: false, type: '전체', short: false, vb: 70, vt: '원룸', rows: ROWS, cards: 20 };
const enc = encodeURIComponent;
const mapLink = d => `${URLS.listing}?sido=${enc(NE.sidoOf(d))}&gu=${enc(d.gu)}&dong=${enc(d.dong)}`;
const guOf = d => NE.sidoOf(d) === '서울' ? d.gu : `${d.sido} ${d.gu}`;

/* ---------- 공통 ---------- */
const whoTabs = p => `<div class="ne-tabs cm-who" role="group" aria-label="생활 유형">${Object.entries(NE.WHO).map(([k, v]) => `<button class="ne-chip" data-who="${k}" aria-pressed="${p.who === k}">${v}</button>`).join('')}</div>`;
const sampleNote = sample => sample ? `<p class="cm-sample">아직 기준점을 고르지 않아서 예시 프로필(강남 출근 직장인)로 보여 드려요 · <a href="${URLS.cbase}">기준점 고르기</a></p>` : '';
const profBar = p => `<p class="ne-note cm-prof">${NE.profLine(p)} · <a href="${URLS.cbase}">기준 바꾸기</a></p>`;
// 기준점 지역의 동네 + 생활만족도 (60분 안만)
function rowsOf(p) {
  const w = NE.weightsOf(p);
  return NE.around(p).map(d => ({ d, ...NE.scoreOf(d, p, w), mg: NE.margin(NE.coordOf(d), p) })).filter(x => x.t <= MAX_MIN);
}
const nightTxt = (x, p) => p.who === 'student'
  ? `<span class="c-${x.d.s.safe >= 60 ? 'ok' : 'warn'}">${x.d.s.safe >= 60 ? '큰길 위주 안전' : '골목 주의'}</span>`
  : x.mg === null ? '-' : `<span class="c-${x.mg >= 60 ? 'ok' : 'warn'}">${NE.mm(Math.max(0, x.mg))}</span>`;
const dongLink = d => `<a href="${URLS.result}?dong=${encodeURIComponent(d.id)}">${esc(d.dong)}</a>`;

/* =====================================================================
   1. 기준점 설정
===================================================================== */
const spot = p => p.who === 'student' ? '학교' : p.who === 'etc' ? '자주 가는 곳' : '회사';
const chip = (k, v, n, on) => `<button class="ne-chip" data-life="${k}" data-v="${v}" aria-pressed="${on}">${n}</button>`;
const modeSel = p => `<select data-lifesel="mode" aria-label="이동수단">${Object.entries(NE.MODE).map(([k, v]) => `<option value="${k}"${p.mode === k ? ' selected' : ''}>${v}</option>`).join('')}</select>`;
function base() {
  const { p, sample } = NE.profile(), st = p.who === 'student', pl = NE.W(p.place);
  const ps = NE.placesOf(p.who);
  const step = (n, t, body) => `<section class="ne-card cm-step"><h2><i>${n}</i>${t}</h2>${body}</section>`;
  const life = (t, k, os) => `<div><b>${t}</b><div class="ne-tabs">${os.map(([v, n]) => chip(k, v, n, String(p[k]) === String(v))).join('')}</div></div>`;
  return `${step(1, '누구의 하루에 맞출까요?', whoTabs(p))}
  ${step(2, `${spot(p)} 위치`, `
    <div class="cm-addr"><label class="cm-search">${st ? '학교' : p.who === 'etc' ? '장소' : '업무지구'} 이름<input type="search" id="cmQ" value="${esc(S.q)}" placeholder="${st ? '예 : 백석예술대, ㅎㅇㄷ' : '예 : 삼성SDS, 판교'}"></label><button class="ne-btn" data-addr>주소로 찾기</button></div>
    <p class="cm-msg" id="cmMsg" role="status">${ps.some(w => w.id === p.place) ? '' : `선택한 곳 : <b>${esc(pl.n)}</b>${pl.addr || pl.area ? ` · ${esc(pl.addr || pl.area)}` : ''}`}</p>
    <p class="cm-cap">자주 찾는 ${st ? '학교' : p.who === 'etc' ? '장소' : '업무지구'}</p>
    <div class="ne-tabs">${ps.map(w => `<button class="ne-chip" data-place="${w.id}" aria-pressed="${p.place === w.id}">${w.n} <small>${w.sido}</small></button>`).join('')}</div>`)}
  ${step(3, '이동수단 · 생활', `<div class="cm-life">
      <div><b>이동수단</b>${modeSel(p)}</div>
      ${life(st ? '첫 수업 시각' : p.who === 'etc' ? '도착 시각' : '출근 시각', 'time', [['08:00', '오전 8시'], ['09:00', '오전 9시'], ['10:00', '오전 10시']])}
      ${life(st ? '수업 · 알바로 밤 10시 넘어 귀가' : p.who === 'etc' ? '밤 10시 넘어 귀가' : '야근으로 밤 10시 넘어 퇴근', 'late', [['0', '거의 없음'], ['1', '주 1~2회'], ['3', '주 3회 이상']])}
      ${life(st ? '온라인 수업' : p.who === 'etc' ? '집에 있는 날' : '재택근무', 'remote', [[0, '없음'], [2, '주 1~2일'], [3, '주 3일 이상']])}
      ${p.who !== 'worker' ? '' : `<label class="cm-search">월 실수령액 (선택, 만원)<input type="number" id="cmInc" min="0" step="10" value="${inc || ''}" placeholder="예 : 260"><small>통근 동네의 주거비 비율 계산에만 쓰고 저장하지 않아요</small></label>`}
    </div>`)}
  <section class="cm-next"><div><h2>${esc(pl.n)}까지 ${NE.MODE[p.mode]} 기준으로 동네를 찾아요</h2><p>${sample ? '아직 고르지 않아서 예시 조건이 들어 있어요. ' : ''}여기서 정한 내용은 맞춤매물 · 매물 상세 · 동네궁합 결과에도 그대로 쓰여요</p></div>
    <a class="ne-btn main big" id="cmGoDong" href="${URLS.cdong}${inc ? '?inc=' + inc : ''}">다음 : ${NE.goWord(p)} 시간 안 동네 보기</a></section>`;
}
// 주소로 찾기 : 카카오 우편번호 서비스 (키 없이 무료) → 동네 중심 좌표로 추정
function findAddr() {
  const say = t => { const m = document.getElementById('cmMsg'); if (m) m.textContent = t; };
  const run = () => new daum.Postcode({ oncomplete: r => {
    const sido = r.sido.slice(0, 2), c = window.DR.DONGS.filter(d => NE.sidoOf(d) === sido && (d.gu === r.sigungu || sido === '세종')), key = (r.hname || r.bname || '').replace(/[0-9·.\s]|동$/g, '');
    const d = c.find(x => x.dong === r.hname) || c.find(x => key && x.dong.replace(/[0-9·.\s]|동$/g, '') === key);
    if (!c.length) return say('이 주소의 위치를 찾지 못했어요. 목록에서 가까운 곳을 골라 주세요.');
    const at = d ? NE.coordOf(d) : (a => ({ lat: a.reduce((x, y) => x + y.lat, 0) / a.length, lng: a.reduce((x, y) => x + y.lng, 0) / a.length }))(c.map(NE.coordOf));   // 동을 못 찾으면 구 가운데
    NE.setLife('custom', { id: 'custom', type: '', sido, n: r.buildingName || `${r.sigungu} ${r.bname || ''}`.trim(), addr: `${r.zonecode} · ${r.roadAddress || r.address}`, lat: at.lat, lng: at.lng });
    NE.setLife('place', 'custom'); draw();
  } }).open();
  if (window.daum && daum.Postcode) return run();
  const s = document.createElement('script'); s.src = 'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
  s.onload = run; s.onerror = () => say('주소 검색을 불러오지 못했어요. 인터넷 연결을 확인하거나 목록에서 골라 주세요.'); document.head.appendChild(s);
}

/* =====================================================================
   2. 통근 동네 : 나의 이동 조건 + 추천 동네 · 비용 비교
===================================================================== */
const before = (t, m) => { const [h, mi] = t.split(':').map(Number), v = (h * 60 + mi - m + 1440) % 1440; return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };
function form(p) {
  const pl = NE.W(p.place), sel = (k, os) => `<select name="${k}">${os.map(([v, t]) => `<option value="${v}"${String(p[k]) === String(v) ? ' selected' : ''}>${t}</option>`).join('')}</select>`;
  return `<form class="ne-card cm-form" id="cmForm"><h2>나의 이동 조건</h2>
    <div class="cm-seg" role="group" aria-label="생활 유형">${['student', 'worker', 'etc'].map(k => `<button type="button" data-who="${k}" aria-pressed="${p.who === k}">${NE.WHO[k]}</button>`).join('')}</div>
    <label>${spot(p)} 위치<select name="place">${NE.placesOf(p.who).some(w => w.id === p.place) ? '' : `<option value="${esc(p.place)}" selected>${esc(pl.n)}</option>`}${NE.placesOf(p.who).map(w => `<option value="${w.id}"${p.place === w.id ? ' selected' : ''}>${w.n} (${w.sido})</option>`).join('')}</select></label>
    <button type="button" class="ne-link" data-addr>목록에 없으면 주소 검색</button><a class="ne-link cm-byname" href="${URLS.cbase}">이름으로 찾기</a><p class="cm-msg" id="cmMsg" role="status">${esc(pl.addr || '')}</p>
    <label>이동수단${sel('mode', Object.entries(NE.MODE))}</label>
    <div class="cm-pair"><label>도착 시각<input type="time" name="time" value="${p.time}" step="600" required></label><label>편도 최대${sel('maxT', [[30, '30분'], [45, '45분'], [60, '60분']])}</label></div>
    <label>월 주거 · 교통 예산 (만원)<input type="number" name="budget" min="20" max="300" step="1" value="${p.budget}" required></label>
    <button class="ne-btn main">맞춤 동네 분석하기</button>
    <p class="ne-note">등록한 이동 조건은 매물 상세와 동네궁합에도 적용돼요.</p></form>`;
}
let mapArg = null;   // 지도에 넘길 값 (그린 다음 draw() 가 static/js/dongmap.js 에 넘김)
function dong() {
  const { p, sample } = NE.profile(), st = p.who === 'student', pl = NE.W(p.place), go = NE.goWord(p);
  const all = rowsOf(p).filter(x => x.t <= p.maxT && x.cost <= p.budget).sort((a, b) => b.tot - a.tot), n = all.length, rows = all.slice(0, S.rows);
  const cond = `${NE.MODE[p.mode]} · ${p.time} 도착 · 편도 ${p.maxT}분 이내 · 월 ${p.budget}만원 이내`;
  mapArg = n ? { p, rows, all, link: d => `${URLS.result}?dong=${enc(d.id)}`, listLink: mapLink } : null;
  if (!n) return `<div class="cm-dash">${form(p)}<div class="ne-card ne-empty"><h2>조건에 맞는 동네가 없어요</h2><p>${cond}<br>편도 시간이나 예산을 조금 올려 보세요.</p></div></div>`;
  const fast = [...all].sort((a, b) => a.t - b.t)[0], cheap = [...all].sort((a, b) => a.cost - b.cost)[0], best = all[0], useInc = inc && p.who === 'worker';
  const top5 = all.slice(0, 5), full = Math.max(...top5.map(x => x.cost)) * 1.12, seg = (v, c) => `<i class="${c}" style="width:${(v / full * 100).toFixed(1)}%"></i>`;
  // 범위 그림 : 가운데 = 기준점, 원 = 30 · 45 · 60분, 점 = 동네 (방향은 실제 방향, 거리는 시간)
  const R = 96, cx = 120, cy = 108, all60 = rowsOf(p), ok = new Set(all.map(x => x.d.id));
  const pos = x => { const c = NE.coordOf(x.d), dx = (c.lng - pl.lng) * 88, dy = (c.lat - pl.lat) * 111, dist = Math.hypot(dx, dy) || 1, rr = Math.min(x.t, MAX_MIN) / MAX_MIN * R; return [cx + dx / dist * rr, cy - dy / dist * rr]; };
  const dots = all60.map(x => { const [a, b] = pos(x), on = ok.has(x.d.id); return `<circle cx="${a.toFixed(1)}" cy="${b.toFixed(1)}" r="${on ? 2.8 : 1.8}" fill="${on ? 'var(--main)' : '#c3ccc7'}"><title>${esc(x.d.dong)} ${x.t}분 · 월 ${x.cost}만</title></circle>`; }).join('');
  // 시간과 월세의 기울기 (10분 늘 때 월세 변화)
  const N = all60.length, mt = all60.reduce((a, x) => a + x.t, 0) / N, mr = all60.reduce((a, x) => a + x.rent, 0) / N;
  const cov = all60.reduce((a, x) => a + (x.t - mt) * (x.rent - mr), 0), vt = all60.reduce((a, x) => a + (x.t - mt) ** 2, 0), slope = vt ? cov / vt * 10 : 0;
  return `${sampleNote(sample)}<div class="cm-dash">${form(p)}<div class="cm-out">
    <section class="ne-card"><div class="dt-h"><h2>${esc(pl.n)} 기준 추천 동네</h2><span class="ne-bd ok">조건 충족 ${n}곳</span></div><p class="ne-mute">${cond}</p>
      <div class="cm-three"><div><span>가장 빠른 동네</span><b>${esc(fast.d.dong)} ${fast.t}분</b></div><div><span>가장 저렴한 동네</span><b>${esc(cheap.d.dong)} ${cheap.cost}만</b></div><div class="best"><span>추천 만족도</span><b>${esc(best.d.dong)} ${best.tot}점</b></div></div></section>
    <section class="ne-card"><div class="dt-h"><h2>시간과 비용 함께 비교</h2><span class="ne-mute">월 주거비 + 교통비</span></div>
      <div class="dm-map" id="cmMap" role="group" aria-label="추천 동네 지도"></div>
      <div class="ne-scroll"><table class="ws-table cm-table dm-table"><thead><tr><th class="no">순위</th><th>동네</th><th>편도</th><th>출발 시각</th><th>월 예상비용</th>${useInc ? '<th>주거비 비율</th>' : ''}<th>${st ? '밤 귀갓길' : '22시 뒤 막차'}</th><th>생활점수</th><th>매물</th></tr></thead>
      <tbody>${rows.map((x, i) => `<tr data-dong="${esc(x.d.id)}"><td class="no"><i>${i + 1}</i></td><td>${dongLink(x.d)}<small>${guOf(x.d)}</small></td><td>${x.t}분</td><td>약 ${before(p.time, x.t)}</td><td><b class="c-ok">${x.cost}만</b></td>${useInc ? `<td>${Math.round((x.rent + x.fee) / inc * 100)}%</td>` : ''}<td>${nightTxt(x, p)}</td><td>${x.tot}점</td><td><a class="cm-go" href="${mapLink(x.d)}">보기</a></td></tr>`).join('')}</tbody></table></div>
      ${n > rows.length ? `<button class="ne-btn cm-more" data-rows>동네 더 보기 (${rows.length} / ${n})</button>` : ''}</section>
    <section class="ne-card"><h2>월 예상 주거 · 교통비 구성</h2><p class="cm-legend"><span class="a">월세</span><span class="b">관리비</span><span class="c">교통비</span></p>
      ${top5.map(x => `<div class="cm-bar"><span>${esc(x.d.dong)}</span><div title="월세 ${x.rent}만 · 관리비 ${x.fee}만 · 교통비 ${x.fare}만">${seg(x.rent, 'a')}${seg(x.fee, 'b')}${seg(x.fare, 'c')}</div><b>${x.cost}만</b></div>`).join('')}
      <p class="ne-note">직선거리를 이용한 예시 추정치예요. 실제 길찾기 · 교통 상황은 반영하지 않아요. 월세는 동네 중간값, 관리비는 7만원으로 계산해요.</p></section>
    <section class="ne-card cm-range-card"><svg viewBox="0 0 240 216" role="img" aria-label="${esc(pl.n)}을 가운데 두고 30분, 45분, 60분 범위 안 동네"><circle cx="${cx}" cy="${cy}" r="${R}" fill="#f1f8f4"/><circle cx="${cx}" cy="${cy}" r="${R * .75}" fill="#e6f3ec"/><circle cx="${cx}" cy="${cy}" r="${R * .5}" fill="#d9ecdf"/>${dots}
      ${[[.5, '30분'], [.75, '45분'], [1, '60분']].map(([k, t]) => `<text x="${cx}" y="${cy - R * k + 11}" text-anchor="middle" font-size="9" font-weight="700" fill="#4c5a53" paint-order="stroke" stroke="#fff" stroke-width="3">${t}</text>`).join('')}<circle cx="${cx}" cy="${cy}" r="6" fill="#111" stroke="#fff" stroke-width="2"/></svg>
      <div><h2>${go}이 10분 늘면 월세는 평균 ${Math.abs(NE.r1(slope))}만원 ${slope <= 0 ? '줄어요' : '늘어요'}</h2><p class="ne-mute">${esc(pl.n)}에서 60분 안에 있는 ${N}곳을 비교했어요. 초록 점이 지금 조건에 맞는 동네예요.</p>
      <div class="cm-btns"><a class="ne-btn main" href="${URLS.cvalue}">가성비로 비교하기</a><a class="ne-btn" href="${URLS.cnear}">근처 매물 보기</a></div></div></section>
  </div></div>`;
}

/* =====================================================================
   3. 가성비 비교
   가성비 지수 = (생활만족도 ÷ 한 달 비용) ÷ 60분 안 동네 평균 × 100  → 100 = 평균, 120 = 같은 돈으로 20% 더 만족
===================================================================== */
function value() {
  const { p, sample } = NE.profile(), go = NE.goWord(p);
  return `${whoTabs(p)}${sampleNote(sample)}
  <section class="ne-card"><label class="cm-range"><b>한 달 예산</b><input type="range" id="cmVb" min="30" max="120" step="1" value="${S.vb}" aria-label="한 달 예산"><b id="cmVbo">${S.vb}만</b></label>
    <div class="ne-tabs" style="margin-top:12px">${['원룸', '오피스텔'].map(t => `<button class="ne-chip" data-vt="${t}" aria-pressed="${S.vt === t}">${t}</button>`).join('')}
      <span class="ne-bd soft">${esc(NE.W(p.place).n)} ${go} · ${NE.MODE[p.mode]}</span><span class="ne-bd soft">월세 + 관리비 + 교통비 기준</span><a class="ne-link" href="${URLS.cbase}">기준 바꾸기</a></div>
  </section>
  <div id="cmV">${vbox()}</div>`;
}
function vbox() {
  const { p } = NE.profile(), go = NE.goWord(p), plus = S.vt === '오피스텔' ? OFFICE_PLUS : 0, b = S.vb;
  const rows = rowsOf(p).map(x => ({ ...x, c: NE.r1(x.cost + plus) }));
  if (!rows.length) return `<div class="ne-card ne-empty"><p>${go} ${MAX_MIN}분 안에 동네가 없어요. 다른 기준점을 골라 보세요.</p></div>`;
  rows.forEach(x => x.k = x.tot / x.c);
  const avg = rows.reduce((a, x) => a + x.k, 0) / rows.length; rows.forEach(x => x.idx = Math.round(x.k / avg * 100));
  const inb = rows.filter(x => x.c <= b).sort((a, c) => c.idx - a.idx), top = inb.slice(0, 3), tn = top.map(x => x.d.id);
  // 그래프 범위 · 눈금
  const cs = rows.map(x => x.c), ss = rows.map(x => x.tot);
  const x0 = Math.floor(Math.min(...cs, b) / 10) * 10 - 5, x1 = Math.ceil(Math.max(...cs, b) / 10) * 10 + 5, y0 = Math.floor(Math.min(...ss) / 10) * 10 - 5, y1 = Math.ceil(Math.max(...ss) / 10) * 10 + 5;
  const W = 1000, H = 320, ml = 44, mr = 20, mt = 18, mb = 34, X = v => ml + (v - x0) / (x1 - x0) * (W - ml - mr), Y = v => mt + (y1 - v) / (y1 - y0) * (H - mt - mb);
  let g = '';
  for (let v = Math.ceil(x0 / 10) * 10; v <= x1; v += 10) g += `<line x1="${X(v)}" x2="${X(v)}" y1="${mt}" y2="${H - mb}" stroke="#e6ebe8"/><text x="${X(v)}" y="${H - mb + 18}" font-size="12" text-anchor="middle" fill="#8a948f">${v}만</text>`;
  for (let v = Math.ceil(y0 / 10) * 10; v <= y1; v += 10) g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e6ebe8"/><text x="${ml - 8}" y="${Y(v) + 4}" font-size="12" text-anchor="end" fill="#8a948f">${v}</text>`;
  // TOP 3 이름표 : 겹치면 위로 비켜서 + 점과 선으로 연결
  const lab = [], ly = {};
  top.forEach(x => { const lx = X(x.c) + 14; let y = Y(x.tot) - 14; while (lab.some(([a, c]) => Math.abs(a - lx) < 110 && Math.abs(c - y) < 20)) y -= 20; lab.push([lx, y]); ly[x.d.id] = [lx, y]; });
  const pts = rows.map(x => {
    const on = x.c <= b, t = tn.includes(x.d.id), cx = X(x.c).toFixed(1), cy = Y(x.tot).toFixed(1);
    return `<circle cx="${cx}" cy="${cy}" r="${t ? 8 : 4}" fill="${on ? 'var(--main)' : '#b8c2bd'}" opacity="${on ? (t ? 1 : .7) : .45}"><title>${esc(x.d.dong)} · 한 달 ${Math.round(x.c)}만 · 만족도 ${x.tot}점</title></circle>`
      + (t ? `<line x1="${cx}" y1="${cy}" x2="${ly[x.d.id][0] - 2}" y2="${ly[x.d.id][1] - 4}" stroke="#111"/><text x="${ly[x.d.id][0]}" y="${ly[x.d.id][1]}" font-size="14" font-weight="800" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="4">${tn.indexOf(x.d.id) + 1}. ${esc(x.d.dong)}</text>` : '');
  }).join('');
  const bx = X(NE.lim(b, x0, x1)), best = top[0], pricey = [...inb].sort((a, c) => c.c - a.c)[0];
  return `<section class="ne-card"><div class="dt-h"><h2>비용 대비 만족도</h2><span class="ne-note">왼쪽 위로 갈수록 가성비가 좋아요</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="cm-scatter" role="img" aria-label="한 달 비용과 생활만족도 그래프. 예산 ${b}만 원 안의 동네는 초록, 넘는 동네는 회색">${g}
      <line x1="${bx}" x2="${bx}" y1="${mt}" y2="${H - mb}" stroke="#ef6c00" stroke-width="2" stroke-dasharray="5 5"/><text x="${bx - 6}" y="${mt + 12}" font-size="13" font-weight="800" text-anchor="end" fill="#ef6c00">예산 ${b}만</text>
      ${pts}<text x="${W - mr}" y="${H - 2}" font-size="12" text-anchor="end" fill="#8a948f">한 달 비용 →</text><text x="4" y="${mt - 4}" font-size="12" fill="#8a948f">만족도</text></svg>
  </section>
  <section class="ne-card"><h2>예산 ${b}만 안에서 가성비 좋은 동네</h2>
    ${top.length ? `<div class="ne-scroll"><table class="ws-table cm-table cm-rank"><thead><tr><th></th><th>동네</th><th>${go}</th><th>한 달</th><th>만족도</th><th>가성비</th></tr></thead><tbody>
      ${top.map((x, i) => `<tr><td>${i + 1}</td><td>${dongLink(x.d)} <small class="ne-mute">${x.d.gu} · ${Math.round(b - x.c)}만 남음</small></td><td>${x.t}분</td><td>${Math.round(x.c)}만</td><td>${x.tot}점</td><td><b class="c-${x.idx >= 100 ? 'ok' : 'warn'}">${x.idx}</b></td></tr>`).join('')}</tbody></table></div>
      ${pricey && pricey !== best ? `<p class="cm-sum"><b>${esc(best.d.dong)}</b>은(는) 예산 안에서 가장 비싼 ${esc(pricey.d.dong)}보다 한 달 ${Math.round(pricey.c - best.c)}만 원(1년 ${Math.round((pricey.c - best.c) * 12)}만 원) 덜 들고, 만족도는 ${best.tot >= pricey.tot ? (best.tot - pricey.tot) + '점 더 높아요' : (pricey.tot - best.tot) + '점만 낮아요'}.</p>` : ''}
      <div class="cm-btns"><a class="ne-btn main" href="${mapLink(best.d)}">${esc(best.d.dong)} 매물 보기</a><span class="ne-note">동네 이름을 누르면 자취생활 미리보기로 이동해요</span></div>`
      : '<p class="ne-mute">예산 안에 들어오는 동네가 없어요. 예산을 올려 보세요.</p>'}
    <p class="ne-note">가성비 지수 100 = ${esc(NE.W(p.place).n)}까지 ${go} ${MAX_MIN}분 안 동네 평균 · 120이면 같은 돈으로 20% 더 만족 · 만족도는 내 생활패턴 가중치 점수 · 한 달 비용 = 동네 월세 중간값 + 관리비 7만${plus ? ` + 오피스텔 차이 ${OFFICE_PLUS}만` : ''} + 교통비 (예시)</p>
  </section>`;
}

/* =====================================================================
   4. 근처 매물
===================================================================== */
function near() {
  const { p, sample } = NE.profile(), st = p.who === 'student', go = NE.goWord(p), s = Store.get();
  const src = NE.allHomes();
  const ls = src.filter(l => NE.sameRegion(l, p) && NE.trip(l, p) <= S.nmin && (!S.cheap || (l.kind === '월세' && l.rent <= 50))
    && (S.type === '전체' || l.type === S.type) && (!S.short || l.tags.includes('단기'))).sort((a, b) => NE.trip(a, p) - NE.trip(b, p));
  return `${whoTabs(p)}${sampleNote(sample)}${profBar(p)}
  <div class="ne-tabs">${[30, 45, 60].map(v => `<button class="ne-chip" data-nmin="${v}" aria-pressed="${S.nmin === v}">${v}분 안</button>`).join('')}
    <button class="ne-chip" data-cheap aria-pressed="${S.cheap}">월세 50만 이하</button>
    ${['전체', '원룸', '투룸', '오피스텔', '빌라', '셰어하우스'].map(t => `<button class="ne-chip" data-ntype="${t}" aria-pressed="${S.type === t}">${t}</button>`).join('')}
    ${st ? `<button class="ne-chip" data-short aria-pressed="${S.short}">단기 계약 가능</button>` : ''}</div>
  <p class="cm-count">조건에 맞는 매물 <b>${ls.length.toLocaleString()}</b>건 · ${go} 시간이 짧은 순</p>
  ${ls.length ? `<div class="ws-grid cm-cards">${ls.slice(0, S.cards).map(l => {
    const on = s.cmp.includes(l.id), g = NE.reg(l);
    return `<section class="ne-card"><img src="${NE.photoOf(l)}" alt="" loading="lazy" width="666" height="372"><div class="dt-h"><h3><a href="${NE.detailUrl(l.id)}">${l.dong} ${l.type} · ${NE.price(l)}</a></h3><span class="ne-bd ${g.cls}">등기 ${g.s}점</span></div>
      <p class="ne-mute">${go} ${NE.trip(l, p)}분 · 한 달 약 ${Math.round(NE.lCost(l, p))}만 · ${l.st} 도보 ${l.walk}분${l.tags.length ? ' · ' + l.tags.map(NE.tagTxt).join(' · ') : ''}</p>
      <div class="ws-btns"><a class="ne-btn main" href="${NE.detailUrl(l.id)}">매물 보기</a><button class="ne-btn" data-add="${l.id}" aria-pressed="${on}">${on ? '담김' : '담기'}</button></div></section>`;
  }).join('')}</div>${ls.length > S.cards ? '<button class="ne-btn cm-more" data-cards>매물 더 보기</button>' : ''}` : '<div class="ne-card ne-empty"><p>조건에 맞는 매물이 없어요. 시간을 늘리거나 필터를 풀어 보세요.</p></div>'}
  <p class="ne-note">예시 매물이고 사진은 방 유형별 AI 예시 이미지예요 · 담기는 맞춤매물과 같은 찜 목록 > 비교함에 쌓여요</p>`;
}

/* ---------- 그리기 · 이벤트 ---------- */
const PAGES = { base, dong, value, near };
const draw = () => { box.innerHTML = (PAGES[page] || base)(); Store.stepName(); finder(); if (mapArg) { const m = document.getElementById('cmMap'); if (m) DongMap.mount(m, mapArg); } };

/* 학교 · 회사 이름 자동완성 (static/js/suggest.js + places.js) */
function finder() {
  const input = document.getElementById('cmQ'); if (!input) return;
  const who = NE.profile().p.who, KIND = { student: '학교', worker: '회사' };
  Suggest.attach(input, {
    empty: '예상되는 곳이 없어요. 오른쪽 주소로 찾기를 눌러 보세요.',
    find: q => NE.FINDER.filter(w => who === 'etc' || w.type === who)
      .map(w => ({ w, m: Math.min(...[w.n, ...(w.alias || '').split(' ').filter(Boolean)].map((n, k) => { const i = Suggest.match(q, n); return i < 0 ? 999 : i + (k ? 20 : 0); })) }))
      .filter(x => x.m < 999).sort((a, b) => a.m - b.m || a.w.n.length - b.w.n.length).slice(0, 8)
      .map(({ w }) => ({ id: w.id, t: w.n, s: `${w.sido}${w.area && w.area !== '세종시' ? ` ${w.area}` : ''}${who === 'etc' ? ` · ${KIND[w.type]}` : ''}` })),
    extra: kakaoFind,
    pick: x => {
      if (x.at) { NE.setLife('custom', x.at); NE.setLife('place', 'custom'); } else NE.setLife('place', x.id);
      S.q = x.t; draw();
    },
  });
}
// 카카오맵 키(.env 의 KAKAO_MAP_KEY)가 있으면 목록에 없는 곳도 장소 검색으로 찾아서 뒤에 붙임
const kakaoFind = q => new Promise(done => {
  if (!(window.kakao && kakao.maps) || q.length < 2) return done([]);
  kakao.maps.load(() => new kakao.maps.services.Places().keywordSearch(q, (rows, st) => done(st !== kakao.maps.services.Status.OK ? [] : rows.slice(0, 6).map(r => {
    const sido = r.address_name.slice(0, 2);
    return { t: r.place_name, s: r.road_address_name || r.address_name, at: { id: 'custom', type: '', sido, n: r.place_name, addr: r.road_address_name || r.address_name, lat: +r.y, lng: +r.x } };
  }))));
});

box.addEventListener('click', e => {
  const t = e.target.closest('[data-who],[data-place],[data-life],[data-vt],[data-nmin],[data-cheap],[data-ntype],[data-short],[data-add],[data-addr],[data-rows],[data-cards]');
  if (!t) return;
  if (t.hasAttribute('data-addr')) return findAddr();
  if (t.hasAttribute('data-rows')) S.rows += 20;
  else if (t.hasAttribute('data-cards')) S.cards += 20;
  else if (t.dataset.who) { NE.setLife('who', t.dataset.who); S.q = ''; }
  else if (t.dataset.place) NE.setLife('place', t.dataset.place);
  else if (t.dataset.life) NE.setLife(t.dataset.life, t.dataset.life === 'remote' ? +t.dataset.v : t.dataset.v);
  else if (t.dataset.vt) S.vt = t.dataset.vt;
  else if (t.dataset.nmin) S.nmin = +t.dataset.nmin;
  else if (t.hasAttribute('data-cheap')) S.cheap = !S.cheap;
  else if (t.dataset.ntype) S.type = t.dataset.ntype;
  else if (t.hasAttribute('data-short')) S.short = !S.short;
  else if (t.dataset.add) {
    const id = +t.dataset.add, s = Store.get();
    if (!s.cmp.includes(id) && s.cmp.length >= 3) { alert('비교함은 3개까지예요. 찜 목록 > 비교함에서 하나를 빼 주세요.'); return; }
    Store.update(x => Store.toggle(x.cmp, id));
  }
  draw();
});
box.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.lifesel) { NE.setLife(t.dataset.lifesel, t.value); draw(); }
  else if (t.id === 'cmQ') S.q = t.value;   // 여기서 draw() 하면 한글 조합이 끊김 → 목록은 suggest.js 가 바꿈
  else if (t.id === 'cmInc') { const v = +t.value; document.getElementById('cmGoDong').href = URLS.cdong + (v > 0 ? '?inc=' + v : ''); }
  else if (t.id === 'cmVb') { S.vb = +t.value; document.getElementById('cmVbo').textContent = t.value + '만'; document.getElementById('cmV').innerHTML = vbox(); }
});
// 통근 동네 '맞춤 동네 분석하기'
box.addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target);
  ['place', 'mode', 'time'].forEach(k => NE.setLife(k, f.get(k))); ['maxT', 'budget'].forEach(k => NE.setLife(k, +f.get(k)));
  S.rows = ROWS; draw();
  const h = box.querySelector('.cm-out h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); if (innerWidth < 1000) h.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
});
draw();
})();
