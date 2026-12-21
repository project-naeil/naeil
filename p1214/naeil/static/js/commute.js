/* =====================================================================
   내일의 집 - [🚇 출퇴근 · 통학] static/js/commute.js  [추가 2026-12]
   ---------------------------------------------------------------------
   commute/templates/commute_○○.html 의 <div id="cmBox" data-page="○○"> 를 채움
     base  기준점 찾기 : 직장인 · 대학생 탭 → 회사 · 학교 고르기 → 출근 시각 · 수단 · 야근 · 재택 (+ 월 실수령액, 저장 안 함)
     dong  통근 동네   : 30 · 45 · 60분 범위 그림 + 동네 표(시간 · 막차 여유 / 귀갓길 · 월세 · 주거비 비율 · 점수) + 한 줄 분석
     value 가성비 동네 : 한 달 예산 슬라이더 · 원룸 / 오피스텔 → 비용 대비 만족도 그래프 + 예산 안 TOP 3
     near  근처 매물   : 30 · 45 · 60분 · 월세 50만 이하 · 방 유형 · (대학생) 단기 계약 → 매물 카드 → 매물 상세
   생활 프로필은 static/js/naeil.js 의 NE.profile() / NE.setLife() (Store 의 prof 에 저장)
   ※ data.js → naeil.js 다음에 불러와야 함
   ★ 수정 포인트
     - 통근 동네 범위 (분)            : MAX_MIN
     - 표에 보여 줄 동네 수           : ROWS
     - 오피스텔 월세 차이 (만원, 예시) : OFFICE_PLUS
     - 관리비 (만원, 예시)             : naeil.js 의 scoreOf 안 '+ 7'
===================================================================== */
(() => {
if (!window.NE) return;
const NE = window.NE, { esc } = window.DR, box = document.getElementById('cmBox');
if (!box) return;
const page = box.dataset.page;
const MAX_MIN = 60, ROWS = 15, OFFICE_PLUS = 12;
const inc = +(new URLSearchParams(location.search).get('inc') || 0);   // 월 실수령액 (주소로만 받음, 저장 안 함)
const S = { q: '', nmin: 45, cheap: false, type: '전체', short: false, vb: 70, vt: '원룸' };
const LATE = { 0: '거의 없음', 1: '주 1~2회', 3: '주 3회 이상' };

/* ---------- 공통 ---------- */
const whoTabs = p => `<div class="ne-tabs cm-who" role="group" aria-label="직장인 · 대학생">${Object.entries(NE.WHO).map(([k, v]) => `<button class="ne-chip" data-who="${k}" aria-pressed="${p.who === k}">${v}</button>`).join('')}</div>`;
const sampleNote = sample => sample ? `<p class="cm-sample">아직 기준점을 고르지 않아서 예시 프로필(강남 출근 직장인)로 보여 드려요 · <a href="${URLS.cbase}">기준점 고르기</a></p>` : '';
const profBar = p => `<p class="ne-note cm-prof">${NE.profLine(p)} · <a href="${URLS.cbase}">기준 바꾸기</a></p>`;
// 기준점 지역의 동네 + 생활만족도 (60분 안만)
function rowsOf(p) {
  const w = NE.weightsOf(p);
  return NE.dongsIn(NE.regionOf(p)).map(d => ({ d, ...NE.scoreOf(d, p, w), mg: NE.margin(NE.coordOf(d), p) })).filter(x => x.t <= MAX_MIN);
}
const nightTxt = (x, p) => p.who === 'student'
  ? `<span class="c-${x.d.s.safe >= 60 ? 'ok' : 'warn'}">${x.d.s.safe >= 60 ? '큰길 위주 안전' : '골목 주의'}</span>`
  : x.mg === null ? '-' : `<span class="c-${x.mg >= 60 ? 'ok' : 'warn'}">${NE.mm(Math.max(0, x.mg))}</span>`;
const dongLink = d => `<a href="${URLS.result}?dong=${encodeURIComponent(d.id)}">${esc(d.dong)}</a>`;

/* =====================================================================
   1. 기준점 찾기
===================================================================== */
function base() {
  const { p, sample } = NE.profile(), st = p.who === 'student', q = S.q.trim();
  const ps = NE.PLACES.filter(w => w.type === p.who && (!q || w.n.includes(q) || w.sido.includes(q)));
  const LIFE = [
    ['time', st ? '첫 수업' : '출근 시각', [['08:00', '오전 8시'], ['09:00', '오전 9시'], ['10:00', '오전 10시']]],
    ['mode', '수단', Object.entries(NE.MODE)],
    ['late', st ? '수업 · 알바로 밤 10시 넘어 귀가' : '야근으로 밤 10시 넘어 퇴근', [['0', '거의 없음'], ['1', '주 1~2회'], ['3', '주 3회 이상']]],
    ['remote', st ? '온라인 수업' : '재택근무', [[0, '없음'], [2, '주 1~2일'], [3, '주 3일 이상']]],
  ];
  return `${whoTabs(p)}${sampleNote(sample)}
  <section class="ne-card"><h2>${st ? '학교 고르기' : '회사 위치 고르기'}</h2>
    <label class="cm-search">${st ? '대학 이름 검색' : '업무지구 검색'}<input type="search" id="cmQ" value="${esc(S.q)}" placeholder="${st ? '예 : 부산대' : '예 : 판교'}"></label>
    <div class="ne-tabs" style="margin-top:14px">${ps.length ? ps.map(w => `<button class="ne-chip" data-place="${w.id}" aria-pressed="${p.place === w.id}">${w.n} <small class="ne-mute">${w.sido}</small></button>`).join('')
      : '<span class="ne-mute">찾는 곳이 없어요. 실제 서비스에서는 카카오맵 주소 검색으로 어디든 고를 수 있어요.</span>'}</div>
  </section>
  <section class="ne-card"><h2>${st ? '수업 · 생활' : '출퇴근 · 생활'}</h2>
    <div class="cm-life">${LIFE.map(([k, t, os]) => `<div><b>${t}</b><div class="ne-tabs">${os.map(([v, n]) => `<button class="ne-chip" data-life="${k}" data-v="${v}" aria-pressed="${String(p[k]) === String(v)}">${n}</button>`).join('')}</div></div>`).join('')}
      ${st ? '' : `<label class="cm-search">월 실수령액 (선택, 만원)<input type="number" id="cmInc" min="0" step="10" value="${inc || ''}" placeholder="예 : 260"><small class="ne-mute">통근 동네의 주거비 비율 계산에만 쓰고 저장하지 않아요</small></label>`}
    </div>
  </section>
  <div class="cm-btns"><a class="ne-btn main" id="cmGoDong" href="${URLS.cdong}${inc ? '?inc=' + inc : ''}">통근 동네 보기</a><a class="ne-btn" href="${URLS.cvalue}">가성비 동네</a><a class="ne-btn" href="${URLS.cnear}">근처 매물</a></div>`;
}

/* =====================================================================
   2. 통근 동네
===================================================================== */
function dong() {
  const { p, sample } = NE.profile(), st = p.who === 'student', pl = NE.W(p.place), go = NE.goWord(p);
  const all = rowsOf(p).sort((a, b) => b.tot - a.tot), rows = all.slice(0, ROWS), n = all.length;
  if (!n) return `${whoTabs(p)}${profBar(p)}<div class="ne-card ne-empty"><p>${go} ${MAX_MIN}분 안에 동네가 없어요. 다른 기준점을 골라 보세요.</p><a class="ne-btn main" href="${URLS.cbase}">기준점 바꾸기</a></div>`;
  // 한 줄 분석 : 시간과 월세의 기울기 (10분 늘 때 월세 변화)
  const mt = all.reduce((a, x) => a + x.t, 0) / n, mr = all.reduce((a, x) => a + x.d.m.monthly, 0) / n;
  const cov = all.reduce((a, x) => a + (x.t - mt) * (x.d.m.monthly - mr), 0), vt = all.reduce((a, x) => a + (x.t - mt) ** 2, 0), slope = vt ? cov / vt * 10 : 0;
  const fast = [...all].sort((a, b) => a.t - b.t)[0], cheap = [...all].sort((a, b) => a.d.m.monthly - b.d.m.monthly)[0];
  // 범위 그림 : 가운데 = 기준점, 원 = 30 · 45 · 60분, 점 = 동네 (방향은 실제 방향, 거리는 시간)
  const R = 96, cx = 120, cy = 110, top3 = rows.slice(0, 3).map(x => x.d.id);
  const pos = x => { const c = NE.coordOf(x.d), dx = (c.lng - pl.lng) * 88, dy = (c.lat - pl.lat) * 111, dist = Math.hypot(dx, dy) || 1, rr = Math.min(x.t, MAX_MIN) / MAX_MIN * R; return [cx + dx / dist * rr, cy - dy / dist * rr]; };
  const dots = all.filter(x => !top3.includes(x.d.id)).map(x => {
    const [X, Y] = pos(x), col = x.tot >= 70 ? 'var(--ok)' : x.tot >= 55 ? '#e7a100' : '#b8c2bd';
    return `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="2.6" fill="${col}" opacity=".8"><title>${esc(x.d.dong)} ${x.t}분 · ${x.tot}점</title></circle>`;
  }).join('');
  // 상위 3곳 : 위에 크게 + 이름표 (겹치면 아래로 비켜서, 선으로 연결)
  const lab = [], tops = rows.slice(0, 3).map((x, i) => {
    const [X, Y] = pos(x); let lx = Math.min(X + 10, 190), ly = Y - 8;
    while (lab.some(([a, b]) => Math.abs(a - lx) < 55 && Math.abs(b - ly) < 13)) ly += 13;
    lab.push([lx, ly]);
    return `<circle cx="${X.toFixed(1)}" cy="${Y.toFixed(1)}" r="5" fill="var(--main)" stroke="#fff" stroke-width="1.5"><title>${esc(x.d.dong)} ${x.t}분 · ${x.tot}점</title></circle><line x1="${X.toFixed(1)}" y1="${Y.toFixed(1)}" x2="${lx - 1}" y2="${ly - 3}" stroke="#111" stroke-width=".7"/><text x="${lx}" y="${ly}" font-size="10" font-weight="800" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="3">${i + 1}. ${esc(x.d.dong)}</text>`;
  }).join('');
  return `${whoTabs(p)}${sampleNote(sample)}${profBar(p)}
  <div class="cm-two">
    <section class="ne-card"><h2>${esc(pl.n)} 기준 ${go} 범위</h2>
      <svg viewBox="0 0 240 220" class="cm-ring" role="img" aria-label="${esc(pl.n)}을 가운데 두고 30분, 45분, 60분 범위와 동네 점">
        <circle cx="${cx}" cy="${cy}" r="${R}" fill="#eef7f1" stroke="#d6e6dc"/><circle cx="${cx}" cy="${cy}" r="${R * .75}" fill="none" stroke="#cfdcd4" stroke-dasharray="3 3"/><circle cx="${cx}" cy="${cy}" r="${R * .5}" fill="none" stroke="#cfdcd4" stroke-dasharray="3 3"/>
        ${[[.5, '30분'], [.75, '45분'], [1, '60분']].map(([k, t]) => `<text x="${cx}" y="${cy - R * k + 12}" text-anchor="middle" font-size="9" fill="#8a948f">${t}</text>`).join('')}
        ${dots}<circle cx="${cx}" cy="${cy}" r="6" fill="#111"/>${tops}</svg>
      <p class="ne-note">가운데 = ${esc(pl.n)} · 점 색 = 내 생활만족도 (초록 높음) · 이름은 상위 3곳 · 거리는 직선거리로 추정한 시간</p>
    </section>
    <section class="ne-card"><h2>${go} ${MAX_MIN}분 안 동네 ${n}곳 <small class="ne-mute">상위 ${rows.length}곳</small></h2>
      <div class="ne-scroll"><table class="ws-table cm-table"><thead><tr><th>동네</th><th>${go}</th><th>${st ? '밤 11시 귀갓길' : '22시 퇴근 막차'}</th><th>월세</th>${inc && !st ? '<th>주거비</th>' : ''}<th>점수</th></tr></thead>
      <tbody>${rows.map(x => `<tr><td>${dongLink(x.d)} <small class="ne-mute">${x.d.gu}</small></td><td>${x.t}분</td><td>${nightTxt(x, p)}</td><td>${x.d.m.monthly}만</td>${inc && !st ? `<td>${Math.round(x.d.m.monthly / inc * 100)}%</td>` : ''}<td><b>${x.tot}</b></td></tr>`).join('')}</tbody></table></div>
      <p class="ne-note">동네 이름을 누르면 자취생활 미리보기로 이동해요${inc && !st ? ` · 주거비 = 월세 ÷ 실수령액 ${inc}만` : ''}</p>
    </section>
  </div>
  ${n > 1 ? `<section class="ne-card cm-insight"><b>${go}이 10분 늘면 월세는 평균 ${Math.abs(NE.r1(slope))}만 원 ${slope <= 0 ? '줄어요' : '늘어요'}</b>
    <p class="ne-mute">${esc(pl.n)} 기준 ${n}곳으로 계산 · 가장 빠른 ${esc(fast.d.dong)}(${fast.t}분 · ${fast.d.m.monthly}만)${fast !== cheap ? `과 가장 싼 ${esc(cheap.d.dong)}(${cheap.t}분 · ${cheap.d.m.monthly}만)은 ${cheap.t - fast.t}분 차이에 월 ${fast.d.m.monthly - cheap.d.m.monthly}만 원 차이예요` : '이 가장 싼 동네이기도 해요'}</p></section>` : ''}
  <div class="cm-btns"><a class="ne-btn main" href="${URLS.cvalue}">가성비로 비교</a><a class="ne-btn" href="${URLS.cnear}">근처 매물 보기</a></div>`;
}

/* =====================================================================
   3. 가성비 동네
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
  const { p } = NE.profile(), go = NE.goWord(p), plus = S.vt === '오피스텔' ? OFFICE_PLUS : 0, b = S.vb, R = NE.regionOf(p);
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
      <div class="cm-btns"><a class="ne-btn main" href="${URLS.listing}?q=${encodeURIComponent(best.d.dong)}">${esc(best.d.dong)} 매물 보기</a><span class="ne-note">동네 이름을 누르면 자취생활 미리보기로 이동해요</span></div>`
      : '<p class="ne-mute">예산 안에 들어오는 동네가 없어요. 예산을 올려 보세요.</p>'}
    <p class="ne-note">가성비 지수 100 = ${R} ${go} ${MAX_MIN}분 안 동네 평균 · 120이면 같은 돈으로 20% 더 만족 · 만족도는 내 생활패턴 가중치 점수 · 한 달 비용 = 동네 월세 중간값 + 관리비 7만${plus ? ` + 오피스텔 차이 ${OFFICE_PLUS}만` : ''} + 교통비 (예시)</p>
  </section>`;
}

/* =====================================================================
   4. 근처 매물
===================================================================== */
function near() {
  const { p, sample } = NE.profile(), st = p.who === 'student', go = NE.goWord(p), s = Store.get();
  const ls = NE.LISTINGS.filter(l => NE.sameRegion(l, p) && NE.trip(l, p) <= S.nmin && (!S.cheap || (l.kind === '월세' && l.rent <= 50))
    && (S.type === '전체' || l.type === S.type) && (!S.short || l.tags.includes('단기'))).sort((a, b) => NE.trip(a, p) - NE.trip(b, p));
  return `${whoTabs(p)}${sampleNote(sample)}${profBar(p)}
  <div class="ne-tabs">${[30, 45, 60].map(v => `<button class="ne-chip" data-nmin="${v}" aria-pressed="${S.nmin === v}">${v}분 안</button>`).join('')}
    <button class="ne-chip" data-cheap aria-pressed="${S.cheap}">월세 50만 이하</button>
    ${['전체', '원룸', '오피스텔', '셰어하우스'].map(t => `<button class="ne-chip" data-ntype="${t}" aria-pressed="${S.type === t}">${t}</button>`).join('')}
    ${st ? `<button class="ne-chip" data-short aria-pressed="${S.short}">단기 계약 가능</button>` : ''}</div>
  ${ls.length ? `<div class="ws-grid" style="margin-top:16px">${ls.map(l => {
    const on = s.cmp.includes(l.id), g = NE.reg(l);
    return `<section class="ne-card"><div class="dt-h"><h3><a href="${NE.detailUrl(l.id)}">${l.dong} ${l.type} · ${NE.price(l)}</a></h3><span class="ne-bd ${g.cls}">등기 ${g.s}점</span></div>
      <p class="ne-mute">${go} ${NE.trip(l, p)}분 · 한 달 약 ${Math.round(NE.lCost(l, p))}만 · ${l.st} 도보 ${l.walk}분${l.tags.length ? ' · ' + l.tags.map(NE.tagTxt).join(' · ') : ''}</p>
      <div class="ws-btns"><a class="ne-btn main" href="${NE.detailUrl(l.id)}">매물 보기</a><button class="ne-btn" data-add="${l.id}" aria-pressed="${on}">${on ? '담김' : '담기'}</button></div></section>`;
  }).join('')}</div>` : '<div class="ne-card ne-empty" style="margin-top:16px"><p>조건에 맞는 매물이 없어요. 시간을 늘리거나 필터를 풀어 보세요.</p></div>'}
  <p class="ne-note">예시 매물이에요 · 담기는 맞춤매물과 같은 찜 목록 > 비교함에 쌓여요</p>`;
}

/* ---------- 그리기 · 이벤트 ---------- */
const PAGES = { base, dong, value, near };
const draw = () => { box.innerHTML = (PAGES[page] || base)(); };

box.addEventListener('click', e => {
  const t = e.target.closest('[data-who],[data-place],[data-life],[data-vt],[data-nmin],[data-cheap],[data-ntype],[data-short],[data-add]');
  if (!t) return;
  if (t.dataset.who) { NE.setLife('who', t.dataset.who); S.q = ''; }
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
  if (t.id === 'cmQ') { S.q = t.value; const pos = t.selectionStart; draw(); const n = document.getElementById('cmQ'); n.focus(); n.setSelectionRange(pos, pos); }
  else if (t.id === 'cmInc') { const v = +t.value; document.getElementById('cmGoDong').href = URLS.cdong + (v > 0 ? '?inc=' + v : ''); }
  else if (t.id === 'cmVb') { S.vb = +t.value; document.getElementById('cmVbo').textContent = t.value + '만'; document.getElementById('cmV').innerHTML = vbox(); }
});
draw();
})();
