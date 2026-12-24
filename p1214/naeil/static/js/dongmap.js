/* =====================================================================
   내일의 집 - [🧭 생활맞춤] static/js/dongmap.js  [추가 2026-12-24]
   ---------------------------------------------------------------------
   통근 · 통학 동네의 '시간과 비용 함께 비교' 지도 (commute.js 의 dong() 이 부름)
     검은 핀 = 회사 · 학교, 번호 핀 = 아래 표의 순위, 초록 지역 = 조건에 맞는 동네(진할수록 생활점수 높음)
     점선 원 = 편도 최대 시간 (직선거리로 추정 : naeil.js 의 trip 과 같은 식)
     지도 핀 · 지역 ↔ 표의 줄이 같이 반응하고, 누르면 왼쪽 아래 카드에 요약이 고정됨
   경계 : 전국. 조건에 맞는 동네가 있는 시도의 동 경계(static/json/dong/)만 불러오고 나머지는 시도 모양으로 보임
   첫 화면은 추천 동네에 맞추고, 오른쪽 위 '전국' 을 누르면 전국이 보임
   ★ 수정 포인트 : 카드 내용 → card() / 지역 색 → tone()
===================================================================== */
(() => {
if (!window.NE) return;
const NE = window.NE, { esc } = window.DR;
const X = lng => (lng - 126.986) * 88.2, Y = lat => (37.56 - lat) * 111;   // 경도 · 위도 → km
const path = rs => rs.map(r => 'M' + r.map(([a, b]) => `${X(a).toFixed(2)} ${Y(b).toFixed(2)}`).join('L') + 'Z').join('');
const keep = {};            // 다시 그려도 보던 위치 · 고른 동네 유지 { key, view, sel }
const NO = Object.keys(window.NATION_DONGS), G = { sido: null, gu: null, dong: {} }, wait = {};   // 불러온 경계
const load = (k, f, put) => { if (wait[k]) return wait[k]; return wait[k] = fetch(URLS.geo + f).then(r => r.json()).then(put); };
const idGeo = (s, k) => { const [g, d] = k.split('|'); return s === '서울' ? `${g} ${d}` : `${s} ${g} ${d}`; };   // 경계 이름 → naeil.js 동네 id

function mount(el, { p, rows, all, link, listLink, sel }) {
  const pl = NE.W(p.place), go = NE.goWord(p);
  const key = [p.place, pl.lat, p.mode, p.maxT, p.budget, p.time].join();
  if (keep.key !== key) Object.assign(keep, { key, view: null, sel: rows.some(x => x.d.id === sel) ? sel : rows[0].d.id });   // sel : 주소의 ?dong= 으로 고른 동네
  const by = new Map(all.map((x, i) => [x.d.id, { ...x, no: i + 1, at: NE.coordOf(x.d) }]));
  const scored = all.some(x => x.tot !== null), sv = x => scored ? x.tot ?? 0 : -x.t;   // 점수가 없으면 가까울수록 진하게
  const lo = Math.min(...all.map(sv)), hi = Math.max(...all.map(sv), lo + 1);
  const tone = s => { const t = (s - lo) / (hi - lo); return `hsl(${150 - t * 4} ${40 + t * 16}% ${88 - t * 30}%)`; };
  const reach = Math.max(0, p.mode === 'car' ? (p.maxT - 8) / 4.2 : p.mode === 'walk' ? (p.maxT - 4) / 5.2 : (p.maxT - 15) / 2.6);
  const sidos = [...new Set(all.map(x => NE.sidoOf(x.d)))];
  el.innerHTML = `<svg aria-hidden="true"><g></g></svg><div class="dm-pins"></div>
    <div class="mz"><button type="button" data-dz="1.5" aria-label="지도 확대">+</button><button type="button" data-dz="0.667" aria-label="지도 축소">−</button><button type="button" data-dz="0" aria-label="처음 위치로" title="처음 위치로"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button><button type="button" class="kr" data-dz="kr">전국</button></div>
    <div class="dm-key"><span><i class="me"></i>${esc(pl.n)}</span><span><i class="ring"></i>편도 ${p.maxT}분</span><span><i class="tone"></i>${scored ? '생활점수' : '가까울수록 진하게'}</span></div>
    <div class="dm-card" aria-live="polite"></div><p class="msrc">통계청 SGIS · vuski/admdongkor CC BY 4.0 · 경계 단순화</p>`;
  const g = el.querySelector('svg g'), pins = el.querySelector('.dm-pins'), box = el.querySelector('.dm-card');
  let v = keep.view, hot = '';

  function shapes() {
    let h = '';
    if (G.sido) h += Object.entries(G.sido).map(([k, o]) => G.dong[k] && sidos.includes(k) ? '' : `<path class="far" d="${path(o.r)}"/>`).join('');
    sidos.filter(k => G.dong[k]).forEach(k => { h += Object.entries(G.dong[k]).map(([n, o]) => { const id = idGeo(k, n), x = by.get(id); return `<path class="${x ? 'in' : 'out'}"${x ? ` data-dong="${esc(id)}" style="fill:${tone(sv(x))}"` : ''} d="${path(o.r)}"/>`; }).join(''); });
    if (G.gu) h += Object.entries(G.gu).filter(([k]) => sidos.includes(k.split('|')[0])).map(([, o]) => `<path class="gu" d="${path(o.r)}"/>`).join('');
    g.innerHTML = h + `<circle class="reach" cx="${X(pl.lng)}" cy="${Y(pl.lat)}" r="${reach}"/>`;
  }
  pins.innerHTML = rows.map(x => `<button type="button" class="dm-pin" data-dong="${esc(x.d.id)}" aria-label="${by.get(x.d.id).no}위 ${esc(x.d.dong)} 편도 ${x.t}분${x.cost === null ? '' : ` 월 ${x.cost}만원`}">${by.get(x.d.id).no}</button>`).join('') + `<span class="dm-me">${esc(pl.n)}</span>`;

  function place() {
    const w = el.clientWidth, h = el.clientHeight, P = (a) => [w / 2 + (X(a.lng) - v.x) * v.k, h / 2 + (Y(a.lat) - v.y) * v.k];
    g.setAttribute('transform', `translate(${w / 2 - v.x * v.k} ${h / 2 - v.y * v.k}) scale(${v.k})`);
    const me = P(pl), bs = [...pins.querySelectorAll('.dm-pin')], at = bs.map(b => P(by.get(b.dataset.dong).at));
    // 핀이 겹치면 서로 조금씩 밀어냄
    for (let n = 0; n < 30; n++) for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) { const dx = at[j][0] - at[i][0], dy = at[j][1] - at[i][1], d = Math.hypot(dx, dy); if (d < 27) { const m = (27 - d) / 2, ux = d ? dx / d : Math.cos(i + j), uy = d ? dy / d : Math.sin(i + j); at[i][0] -= ux * m; at[i][1] -= uy * m; at[j][0] += ux * m; at[j][1] += uy * m; } }
    }
    bs.forEach((b, i) => { b.style.transform = `translate(${at[i][0].toFixed(1)}px, ${at[i][1].toFixed(1)}px) translate(-50%, -50%)`; });
    pins.querySelector('.dm-me').style.transform = `translate(${me[0].toFixed(1)}px, ${me[1].toFixed(1)}px) translate(-50%, -100%)`;
    keep.view = v;
  }
  function fit() {
    const w = el.clientWidth, h = el.clientHeight, pts = [pl, ...rows.map(x => by.get(x.d.id).at)], xs = pts.map(a => X(a.lng)), ys = pts.map(a => Y(a.lat));
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    v = { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: NE.lim(Math.min((w - 130) / Math.max(x1 - x0, 1), (h - 180) / Math.max(y1 - y0, 1)), 10, 90) };
    v.y += 34 / v.k; place();   // 왼쪽 아래 카드 자리만큼 위로
  }
  function card(id) {
    const x = by.get(id); if (!x) return;
    box.innerHTML = `<div><b>${x.no}. ${esc(x.d.dong)}</b><small>${NE.sidoOf(x.d) === '서울' ? '' : x.d.sido + ' '}${x.d.gu}</small></div><dl><div><dt>편도 ${go}</dt><dd>${x.t}분</dd></div><div><dt>월 예상비용</dt><dd>${NE.nz(x.cost, '만')}</dd></div><div><dt>생활점수</dt><dd>${NE.nz(x.tot, '점')}</dd></div></dl><p><a href="${listLink(x.d)}">매물 보기</a><a href="${link(x.d)}">자취생활 미리보기</a></p>`;
  }
  const table = el.closest('.ne-card');
  const each = (id, fn) => { if (id) table.querySelectorAll('[data-dong]').forEach(e => { if (e.dataset.dong === id) fn(e); }); };
  function light(id) {
    if (id === hot) return; each(hot, e => e.classList.remove('hot')); hot = id;
    each(id, e => { e.classList.add('hot'); if (e.tagName === 'path') g.insertBefore(e, g.querySelector('.gu')); }); card(id || keep.sel);
  }
  function select(id) { each(keep.sel, e => e.classList.remove('sel')); keep.sel = id; each(id, e => e.classList.add('sel')); card(id); }

  // 이벤트 : 표의 줄(tr[data-dong]) · 핀 · 지역이 모두 data-dong 으로 연결됨
  const idOf = t => t.closest && t.closest('[data-dong]')?.dataset.dong || '';
  let drag = null, moved = false;
  table.onpointerover = e => { if (!drag) light(idOf(e.target)); }; table.onpointerleave = () => light('');
  table.onfocusin = e => light(idOf(e.target));
  table.onclick = e => {
    const z = e.target.closest('[data-dz]');
    if (z && z.dataset.dz === 'kr') { v = { x: 82, y: 187, k: Math.min(el.clientHeight / 650, el.clientWidth / 420) }; return place(); }
    if (z) { +z.dataset.dz ? (v = { ...v, k: NE.lim(v.k * z.dataset.dz, .6, 260) }, place()) : fit(); return; }
    if (moved || e.target.closest('a')) return;
    const id = idOf(e.target); if (id) select(id);
  };
  el.onpointerdown = e => { moved = false; if (!e.target.closest('.mz,.dm-card')) drag = { x: e.clientX, y: e.clientY, v }; };
  el.onpointermove = e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!moved && Math.abs(dx) + Math.abs(dy) > 6) { moved = true; el.setPointerCapture(e.pointerId); } if (moved) { v = { ...v, x: drag.v.x - dx / v.k, y: drag.v.y - dy / v.k }; place(); } };
  el.onpointerup = el.onpointercancel = () => { drag = null; };

  shapes(); v ? place() : fit(); select(by.has(keep.sel) ? keep.sel : rows[0].d.id);
  let w0 = el.clientWidth; new ResizeObserver(() => { if (el.isConnected && el.clientWidth !== w0) { w0 = el.clientWidth; fit(); } }).observe(el);
  const again = () => { if (el.isConnected) { shapes(); select(keep.sel); } };   // 경계를 못 불러와도 핀은 그대로 보임
  Promise.all([G.sido || load('sido', 'korea_sido.json', j => { G.sido = j.at; }), G.gu || load('gu', 'korea_gu.json', j => { G.gu = j.at; }),
    ...sidos.map(k => G.dong[k] || load(k, `dong/${String(NO.indexOf(k) + 1).padStart(2, '0')}.json`, j => { G.dong[k] = j; }))]).then(again).catch(again);
}
window.DongMap = { mount };
})();
