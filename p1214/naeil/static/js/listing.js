/* =====================================================================
   내일의 집 - [🏠 맞춤매물] static/js/listing.js  (find/templates/listing.html)
   ---------------------------------------------------------------------
   [수정 2026-12-24] PDF '지도와 매물 목록' · '지역·거래 조건 고르기' 화면으로 바꿈
     왼쪽   : 검색 · 우편번호로 찾기 · 조건 버튼 4개(지역 / 전월세 / 매물 형식 / 비용) → 누르면 아래에 팝업
              + 매물 목록 (안전점수순) → '상세 보기' = 매물 상세
     오른쪽 : 서울 경계 지도 (static/json/seoul_map.json)
              서울 = 구별 매물 수 → 구를 누르면 동별 매물 수 → 동을 누르면 그 동 매물 가격 핀
     카카오맵 키(.env 의 KAKAO_MAP_KEY)가 있으면 오른쪽 위에 '거리 지도' 버튼이 생겨 실제 지도 위에서도 볼 수 있음
   매물은 static/js/naeil.js 의 NE.allSeoul() (예시 10,034건) + 서울 밖 예시 매물
   ※ data.js → naeil.js 다음에 불러와야 함
   ★ 수정 포인트
     - 목록에 한 번에 보여 줄 개수 : PAGE_N        - 가격 핀 개수 : PIN_N
     - 조건 팝업 내용              : POPS          - 정렬 기준    : SORTS
===================================================================== */
(() => {
if (!window.NE) return;
const NE = window.NE, { SEOUL, esc, PARAM } = { SEOUL: SEOUL_DONGS, ...window.DR }, $ = id => document.getElementById(id);
const listEl = $('lsList'), mapEl = $('lsMap');
if (!listEl) return;
const PAGE_N = 30, PIN_N = 24, SIDO = { 서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 대전: '대전광역시' };
const TYPES = ['원룸', '투룸', '오피스텔', '빌라', '셰어하우스'];
const COST_MAX = 200;   // 비용 슬라이더 오른쪽 끝 = 제한 없음

/* ---------- 조건 상태 ---------- */
const F0 = { sido: '서울', gu: '', dong: '', kind: '', type: '', max: COST_MAX, near: false, sort: 'safe' };
const F = { ...F0 };
let shown = PAGE_N, open = '', hot = null;   // open : 열린 팝업 이름 / hot : 목록과 지도에서 같이 강조하는 매물 id
const clean = s => s.replace(/[\s·,.]/g, '').replace(/^서울(특별시|시)?/, '');

// 검색어 → 지역 조건 (못 찾으면 false)
function goto(q) {
  const k = clean(q); if (!k) return false;
  const gu = Object.keys(SEOUL).find(g => k.includes(g) || k === g.slice(0, -1));
  const rest = gu ? k.replace(gu, '').replace(gu.slice(0, -1), '') : k;
  const all = window.DR.DONGS.filter(d => !gu || d.gu === gu), base = s => clean(s).replace(/[0-9]+(가|동)?/g, '').replace(/동$/, '');
  const hit = rest && (all.find(d => clean(d.dong) === rest) || all.find(d => clean(d.dong) === rest + '동') || (rest.length > 1 && all.find(d => base(d.dong) && base(d.dong) === base(rest))));
  if (rest && !hit) return false;
  Object.assign(F, { sido: hit ? NE.sidoOf(hit) : '서울', gu: hit ? hit.gu : gu, dong: hit ? NE.NO_MAP[hit.dong] || hit.dong : '' });
  return true;
}
if (PARAM.get('gu')) goto(PARAM.get('gu') + (PARAM.get('dong') || '')); else if (window.LS_Q) { if (!goto(window.LS_Q)) $('lsMsg').textContent = `'${window.LS_Q}' 동네를 찾지 못해서 서울 전체를 보여 드려요`; }

// 메인 배너에서 넘어온 조건 (?kind=월세&type=원룸&max=70)
if (['월세', '전세'].includes(PARAM.get('kind'))) F.kind = PARAM.get('kind');
if (TYPES.includes(PARAM.get('type'))) F.type = PARAM.get('type');
if (+PARAM.get('max') >= 40) F.max = Math.min(+PARAM.get('max'), COST_MAX);

/* ---------- 매물 고르기 ---------- */
const pool = () => F.sido === '서울' ? NE.allSeoul() : NE.LISTINGS.filter(l => l.sido === F.sido);
const safeOf = l => l.d ? l.d.s.safe : 0;
const mapDong = l => NE.NO_MAP[l.dong] || l.dong;          // 지도에서 묶을 행정동 이름
const SORTS = {
  safe: ['안전점수순', (l) => -safeOf(l)], cost: ['비용 낮은순', (l, p) => NE.lCost(l, p)],
  trip: ['이동 짧은순', (l, p) => NE.sameRegion(l, p) ? NE.trip(l, p) : 999], reg: ['등기점수순', l => -NE.reg(l).s],
};
// 지역을 뺀 조건 (구 · 동별 개수를 셀 때 같이 씀)
function byCond(p) {
  return pool().filter(l => (!F.kind || l.kind === F.kind) && (!F.type || l.type === F.type) && (F.max >= COST_MAX || NE.lCost(l, p) <= F.max)
    && (!F.near || (NE.sameRegion(l, p) && NE.trip(l, p) <= 40)));
}
let cache = {};
function compute() {
  const { p, sample } = NE.profile(), cond = byCond(p), key = SORTS[F.sort][1];
  const ls = cond.filter(l => (!F.gu || l.gu === F.gu) && (!F.dong || l.dong === F.dong || mapDong(l) === F.dong));
  const v = new Map(ls.map(l => [l, key(l, p)]));
  ls.sort((a, b) => v.get(a) - v.get(b));   // 점수가 같으면 원래 순서 그대로
  const gu = {}, dong = {};
  cond.forEach(l => { gu[l.gu] = (gu[l.gu] || 0) + 1; if (l.gu === F.gu) { const k = mapDong(l); dong[k] = (dong[k] || 0) + 1; } });
  cache = { p, sample, ls, gu, dong };
}

/* ---------- 왼쪽 : 조건 버튼 · 팝업 ---------- */
const opt = (v, t, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`;
let draft = {};   // 팝업에서 고르는 중인 값 ('적용하기' 를 눌러야 F 에 들어감)
const POPS = {
  region: ['지역', () => {
    const seoul = draft.sido === '서울', gus = seoul ? Object.keys(SEOUL) : [...new Set(NE.NATION.filter(n => n[0] === draft.sido).map(n => n[1]))];
    const ds = seoul ? (SEOUL[draft.gu] || '').split(' ').filter(d => d && !NE.NO_MAP[d]) : NE.NATION.filter(n => n[0] === draft.sido && n[1] === draft.gu).map(n => n[2]);
    return `<label>시·도<select data-d="sido">${Object.entries(SIDO).map(([k, t]) => opt(k, t, draft.sido)).join('')}</select></label>
      <label>구<select data-d="gu">${opt('', '전체', draft.gu)}${gus.map(g => opt(g, g, draft.gu)).join('')}</select></label>
      <label>행정동<select data-d="dong"${draft.gu ? '' : ' disabled'}>${opt('', draft.gu ? '전체' : '구를 먼저 고르세요', draft.dong)}${ds.map(d => opt(d, d, draft.dong)).join('')}</select></label>`;
  }],
  kind: ['전월세', () => `<label>거래 방식<select data-d="kind">${opt('', '전체', draft.kind)}${['월세', '전세'].map(t => opt(t, t, draft.kind)).join('')}</select></label>`],
  type: ['매물 형식', () => `<label>매물 형식<select data-d="type">${opt('', '전체', draft.type)}${TYPES.map(t => opt(t, t, draft.type)).join('')}</select></label>`],
  cost: ['비용', () => `<label>한 달 총비용 <b id="lsMaxOut">${costTxt(draft.max)}</b><input type="range" data-d="max" min="40" max="${COST_MAX}" step="5" value="${draft.max}"></label>
      <p class="lp-note">월세(전세는 이자 환산) + 관리비 + 교통비예요</p>
      <label class="lp-check"><input type="checkbox" data-d="near"${draft.near ? ' checked' : ''}> ${esc(NE.W(cache.p.place).n)}까지 40분 이내만</label>`],
};
const costTxt = v => v >= COST_MAX ? '제한 없음' : `${v}만원 이하`;
const label = {
  region: () => F.dong || F.gu || (F.sido === '서울' ? '지역' : F.sido), kind: () => F.kind || '전월세', type: () => F.type || '매물 형식',
  cost: () => F.max < COST_MAX ? `${F.max}만 이하` : F.near ? '40분 이내' : '비용',
};
const isOn = { region: () => F.gu || F.sido !== '서울', kind: () => F.kind, type: () => F.type, cost: () => F.max < COST_MAX || F.near };
function drawConds() {
  $('lsConds').innerHTML = Object.keys(POPS).map(k => `<button type="button" class="lp-cond${isOn[k]() ? ' has' : ''}" data-pop="${k}" aria-expanded="${open === k}" aria-controls="lsPop">${esc(label[k]())}<svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true"><path d="M1.5 3.2 5 6.8l3.5-3.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></button>`).join('');
}
function drawPop() {
  const el = $('lsPop'); el.hidden = !open;
  if (open) el.innerHTML = `${POPS[open][1]()}<div class="lp-pop-btns"><button type="button" class="ne-link" data-cancel>취소</button><button type="button" class="ne-btn deep" data-apply>적용하기</button></div>`;
}
function setPop(k) { open = open === k ? '' : k; draft = { ...F }; drawConds(); drawPop(); if (open) $('lsPop').querySelector('select,input').focus(); else if (k) document.querySelector(`[data-pop="${k}"]`)?.focus(); }

/* ---------- 왼쪽 : 목록 ---------- */
const price = l => l.kind === '전세' ? `전세 ${l.dep.toLocaleString()}` : `월세 ${l.dep.toLocaleString()} / ${l.rent}`;
const sCls = s => s >= 70 ? 'ok' : s >= 50 ? 'warn' : 'bad';
function drawList() {
  const { ls, p } = cache, where = F.dong || F.gu || F.sido;
  $('lsCount').innerHTML = `${esc(where)} <b>${ls.length.toLocaleString()}</b>건`;
  listEl.innerHTML = ls.slice(0, shown).map(l => { const s = safeOf(l); return `<li><a class="lp-item${hot === l.id ? ' on' : ''}" href="${NE.detailUrl(l.id)}" data-id="${l.id}">
      <span class="lp-where">${l.gu} ${esc(l.dong)} · ${l.type}</span><span class="lp-safe ${sCls(s)}">안전 ${s}</span>
      <strong>${price(l)}<small>만원</small></strong>
      <span class="lp-spec">${l.area}m² · ${l.floor < 0 ? '반지하' : l.floor + '층'} · 관리비 ${l.fee}만원${F.sort === 'cost' ? ` · 한 달 약 ${Math.round(NE.lCost(l, p))}만` : F.sort === 'trip' ? ` · ${NE.tripTxt(l, p)}` : F.sort === 'reg' ? ` · 등기 ${NE.reg(l).s}점` : ''}</span><span class="lp-go">상세 보기</span></a></li>`; }).join('')
    || `<li class="lp-empty"><b>조건에 맞는 매물이 없어요</b><span>비용을 올리거나 지역을 넓혀 보세요.</span><button type="button" class="ne-btn" data-reset>조건 초기화</button></li>`;
  $('lsMore').hidden = ls.length <= shown;
  $('lsMore').textContent = `매물 더 보기 (${Math.min(shown, ls.length)} / ${ls.length.toLocaleString()})`;
}

/* ---------- 오른쪽 : 지도 ----------
   좌표 : 경도 · 위도 → km 로 바꿔서(X, Y) 그린 뒤 view(가운데 x · y, 1km 당 px) 로 옮김 */
const X = lng => (lng - 126.986) * 88.2, Y = lat => (37.56 - lat) * 111;
const svg = $('lsSvg'), gAll = $('lsG'), labels = $('lsLabels');
let geo = null, view = { x: 0, y: 0, k: 20 }, target = null, anim = 0, kmap = null, overlays = [], street = false;
const path = rs => rs.map(r => 'M' + r.map(([a, b]) => `${X(a).toFixed(2)} ${Y(b).toFixed(2)}`).join('L') + 'Z').join('');
const boxOf = rs => { const xs = rs.flat().map(c => X(c[0])), ys = rs.flat().map(c => Y(c[1])); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
// 한강 (약식) : 서쪽 → 동쪽
const HAN = [[126.812, 37.586], [126.852, 37.572], [126.883, 37.556], [126.905, 37.545], [126.932, 37.534], [126.95, 37.519], [126.975, 37.51], [126.995, 37.514], [127.013, 37.53], [127.04, 37.536], [127.062, 37.527], [127.083, 37.521], [127.102, 37.527], [127.114, 37.543], [127.135, 37.558], [127.172, 37.574]];
const guSafe = g => window.DR.GU_STAT[g].s.safe;
function shade(s) { const t = NE.lim((s - 38) / 32, 0, 1); return `hsl(${150 - t * 4} ${42 + t * 14}% ${91 - t * 24}%)`; }   // 진할수록 안전점수가 높음

function drawShapes() {
  if (!geo || F.sido !== '서울') { gAll.innerHTML = ''; return; }
  const gu = Object.entries(geo.gu).map(([g, o]) => `<path class="mg${F.gu === g ? ' cur' : F.gu ? ' dimmed' : ''}" data-mgu="${g}" d="${path(o.r)}" style="fill:${F.gu ? '' : shade(guSafe(g))}"/>`).join('');
  const dong = !F.gu ? '' : Object.entries(geo.dong).filter(([k]) => k.startsWith(F.gu + ' ')).map(([k, o]) => { const n = k.slice(F.gu.length + 1), d = window.DR.findDong(F.gu, n); return `<path class="md${F.dong === n ? ' cur' : ''}" data-mdong="${n}" d="${path(o.r)}" style="fill:${shade(d.s.safe)}"/>`; }).join('');
  gAll.innerHTML = gu + dong + `<polyline class="han" points="${HAN.map(([a, b]) => `${X(a).toFixed(2)},${Y(b).toFixed(2)}`).join(' ')}"/>`;
}
// 이름표 (HTML 버튼 → 키보드로도 고를 수 있음)
function drawLabels() {
  let h = '';
  const tag = (lng, lat, cls, attr, html, aria) => `<button type="button" class="${cls}" ${attr} data-x="${X(lng)}" data-y="${Y(lat)}" aria-label="${aria}">${html}</button>`;
  if (F.sido !== '서울') h = cache.ls.map(l => tag(l.lng, l.lat, 'mpin' + (hot === l.id ? ' on' : ''), `data-pin="${l.id}"`, pinTxt(l), `${l.dong} ${l.type} ${price(l)}만원`)).join('');
  else if (!geo) return;
  else if (!F.gu) h = Object.entries(geo.gu).map(([g, o]) => tag(...o.c, 'mlb', `data-mgu="${g}"`, `${g}<b>${(cache.gu[g] || 0).toLocaleString()}</b>`, `${g} 매물 ${cache.gu[g] || 0}건`)).join('');
  else {
    h = Object.entries(geo.dong).filter(([k]) => k.startsWith(F.gu + ' ') && k.slice(F.gu.length + 1) !== F.dong).map(([k, o]) => { const n = k.slice(F.gu.length + 1); return tag(...o.c, 'mlb sm', `data-mdong="${n}"`, `${n}<b>${cache.dong[n] || 0}</b>`, `${n} 매물 ${cache.dong[n] || 0}건`); }).join('');
    if (F.dong) h += cache.ls.slice(0, PIN_N).map((l, i) => { const [a, b] = pinPos(l, i); return tag(a, b, 'mpin' + (hot === l.id ? ' on' : ''), `data-pin="${l.id}"`, pinTxt(l), `${l.type} ${price(l)}만원`); }).join('');
  }
  labels.innerHTML = h; hotArea = ''; place();
}
const pinTxt = l => l.kind === '전세' ? `전 ${NE.man(l.dep)}` : `${l.dep.toLocaleString()}/${l.rent}`;
// 가격 핀 자리 : 예시 매물은 정확한 주소가 없어서 동 경계 안에 고르게 흩어 놓음
let spots = { k: '', at: [] };
function pinPos(l, i) {
  const o = geo.dong[`${F.gu} ${F.dong}`]; if (!o) return [l.lng, l.lat];
  if (spots.k !== F.gu + F.dong) {
    const r = o.r[0], xs = r.map(c => c[0]), ys = r.map(c => c[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)], at = [];
    const inside = (x, y) => { let c = false; for (let a = 0, b = r.length - 1; a < r.length; b = a++) if ((r[a][1] > y) !== (r[b][1] > y) && x < (r[b][0] - r[a][0]) * (y - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) c = !c; return c; };
    for (let n = 4; n < 16 && at.length < PIN_N; n++) { at.length = 0; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { const x = x0 + (x1 - x0) * (b + (a % 2 ? .75 : .25)) / n, y = y1 - (y1 - y0) * (a + .5) / n; if (inside(x, y)) at.push([x, y]); } }
    spots = { k: F.gu + F.dong, at };
  }
  return spots.at[i * 7 % spots.at.length] || o.c;
}
function place() {
  const w = mapEl.clientWidth, h = mapEl.clientHeight;
  gAll.setAttribute('transform', `translate(${w / 2 - view.x * view.k} ${h / 2 - view.y * view.k}) scale(${view.k})`);
  labels.querySelectorAll('button').forEach(b => { b.style.transform = `translate(${(w / 2 + (b.dataset.x - view.x) * view.k).toFixed(1)}px, ${(h / 2 + (b.dataset.y - view.y) * view.k).toFixed(1)}px) translate(-50%, -50%)`; });
  labels.classList.toggle('tight', !F.gu && view.k < 15.5);
  const km = [10, 5, 2, 1, .5, .2].find(v => v * view.k <= 130) || .2;   // 축척 막대
  $('lsScale').style.width = km * view.k + 'px'; $('lsScale').textContent = km >= 1 ? `${km} km` : `${km * 1000} m`;
}
function moveTo(v, now) {
  cancelAnimationFrame(anim); target = v;
  if (now || matchMedia('(prefers-reduced-motion: reduce)').matches) { view = { ...v }; place(); return; }
  const a = { ...view }, t0 = performance.now();
  const step = t => { const e = Math.min((t - t0) / 420, 1), q = 1 - (1 - e) ** 3; view = { x: a.x + (v.x - a.x) * q, y: a.y + (v.y - a.y) * q, k: a.k * (v.k / a.k) ** q }; place(); if (e < 1) anim = requestAnimationFrame(step); };
  anim = requestAnimationFrame(step);
}
function fit(now) {
  const w = mapEl.clientWidth, h = mapEl.clientHeight; let b;
  if (F.sido !== '서울') { const ls = cache.ls.length ? cache.ls : pool(), xs = ls.map(l => X(l.lng)), ys = ls.map(l => Y(l.lat)); b = [Math.min(...xs) - 1.5, Math.min(...ys) - 1.5, Math.max(...xs) + 1.5, Math.max(...ys) + 1.5]; }
  else if (!geo) return;
  else b = F.dong && geo.dong[`${F.gu} ${F.dong}`] ? boxOf(geo.dong[`${F.gu} ${F.dong}`].r) : F.gu ? boxOf(geo.gu[F.gu].r) : boxOf(Object.values(geo.gu).flatMap(o => o.r));
  moveTo({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2, k: Math.min(w * .900 / (b[2] - b[0]), (h - 130) / (b[3] - b[1])) }, now);
}
const zoom = (f, px, py) => { const v = target && anim ? target : view, w = mapEl.clientWidth / 2, h = mapEl.clientHeight / 2, k = NE.lim(v.k * f, 8, 900), dx = (px ?? w) - w, dy = (py ?? h) - h; moveTo({ x: v.x + dx / v.k - dx / k, y: v.y + dy / v.k - dy / k, k }, px != null); };

/* ---------- 거리 지도 (카카오맵 키가 있을 때만) ---------- */
function drawStreet() {
  if (!street || !kmap) return;
  overlays.forEach(o => o.setMap(null));
  overlays = cache.ls.slice(0, 60).map(l => new kakao.maps.CustomOverlay({ map: kmap, position: new kakao.maps.LatLng(l.lat, l.lng), yAnchor: 1.2, content: `<a class="mpin st" href="${NE.detailUrl(l.id)}">${esc(l.dong)} ${pinTxt(l)}</a>` }));
  if (cache.ls.length) { const b = new kakao.maps.LatLngBounds(); cache.ls.slice(0, 60).forEach(l => b.extend(new kakao.maps.LatLng(l.lat, l.lng))); kmap.setBounds(b); }
}
if (window.kakao && kakao.maps) {
  $('lsStreet').hidden = false;
  $('lsStreet').addEventListener('click', () => {
    street = !street; $('lsStreet').textContent = street ? '경계 지도' : '거리 지도'; $('lsKakao').hidden = !street;
    if (street && !kmap) kakao.maps.load(() => { kmap = new kakao.maps.Map($('lsKakao'), { center: new kakao.maps.LatLng(37.54, 126.98), level: 8 }); drawStreet(); }); else drawStreet();
  });
}

/* ---------- 다시 그리기 ---------- */
function draw(refit) {
  shown = refit === 'more' ? shown : PAGE_N;
  compute(); drawConds(); drawList(); drawShapes(); drawLabels(); drawStreet();
  $('lsCrumb').innerHTML = `<button type="button" data-up="sido"${F.gu ? '' : ' aria-current="true"'}>${F.sido}</button>${F.gu ? `<i>›</i><button type="button" data-up="gu"${F.dong ? '' : ' aria-current="true"'}>${F.gu}</button>` : ''}${F.dong ? `<i>›</i><button type="button" aria-current="true">${esc(F.dong)}</button>` : ''}`;
  $('lsHint').textContent = F.sido !== '서울' ? '서울 밖은 예시 매물 위치만 보여 드려요' : !F.gu ? '구를 선택해 동별 매물을 확인하세요 · 예시 매물' : !F.dong ? '동을 선택하면 매물 가격이 보여요 · 예시 매물' : `안전점수순 매물 ${Math.min(PIN_N, cache.ls.length)}개 · 핀 위치는 예시예요`.replace('안전점수순', SORTS[F.sort][0]);
  $('lsProf').innerHTML = `비용은 ${cache.sample ? '예시' : '내'} 이동 조건(${esc(NE.W(cache.p.place).n)} · ${NE.MODE[cache.p.mode]}) 기준 · <a href="${URLS.cbase}">바꾸기</a>`;
  if (refit === true) { listEl.parentElement.scrollTop = 0; fit(); }
}

/* ---------- 이벤트 ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-pop],[data-cancel],[data-apply],[data-reset],[data-mgu],[data-mdong],[data-pin],[data-up],[data-zoom]');
  if (!t) { if (open && !e.target.closest('#lsPop')) setPop(''); return; }
  const d = t.dataset;
  if (d.pop) return setPop(d.pop);
  if (t.hasAttribute('data-cancel')) return setPop(open);
  if (t.hasAttribute('data-apply')) { Object.assign(F, draft); open = ''; drawPop(); $('lsMsg').textContent = ''; return draw(true); }
  if (t.hasAttribute('data-reset')) { Object.assign(F, F0); open = ''; drawPop(); $('lsQ').value = ''; $('lsMsg').textContent = ''; return draw(true); }
  if (d.zoom) return zoom(+d.zoom);
  if (moved) return;                       // 지도를 끌다가 놓은 경우는 선택하지 않음
  if (d.mgu) { Object.assign(F, { gu: d.mgu, dong: '' }); return draw(true); }
  if (d.mdong) { F.dong = d.mdong; return draw(true); }
  if (d.up === 'sido') { Object.assign(F, { gu: '', dong: '' }); return draw(true); }
  if (d.up === 'gu') { F.dong = ''; return draw(true); }
  if (d.pin) { location.href = NE.detailUrl(+d.pin); }
});
$('lsPop').addEventListener('input', e => {
  const k = e.target.dataset.d; if (!k) return;
  draft[k] = k === 'near' ? e.target.checked : k === 'max' ? +e.target.value : e.target.value;
  if (k === 'max') $('lsMaxOut').textContent = costTxt(draft.max);
  if (k === 'sido') { draft.gu = ''; draft.dong = ''; drawPop(); $('lsPop').querySelector('[data-d=gu]').focus(); }
  if (k === 'gu') { draft.dong = ''; drawPop(); $('lsPop').querySelector('[data-d=dong]').focus(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) setPop(open); });
$('lsSort').addEventListener('change', e => { F.sort = e.target.value; draw(); });
$('lsMore').addEventListener('click', () => { shown += PAGE_N; draw('more'); });
// 목록 ↔ 지도 핀 같이 강조
const heat = id => { if (hot === id) return; hot = id; document.querySelectorAll('[data-pin]').forEach(b => b.classList.toggle('on', +b.dataset.pin === id)); listEl.querySelectorAll('[data-id]').forEach(a => a.classList.toggle('on', +a.dataset.id === id)); };
listEl.addEventListener('pointerover', e => { const a = e.target.closest('[data-id]'); heat(a ? +a.dataset.id : null); });
labels.addEventListener('pointerover', e => { const a = e.target.closest('[data-pin]'); heat(a ? +a.dataset.pin : null); });

// 이름표 ↔ 지역 같이 반응 : 이름표에 올리면 그 구 · 동이, 지역에 올리면 이름표가 같이 바뀜
let hotArea = '';
const area = t => { const e = t && t.closest && t.closest('[data-mgu],[data-mdong]'); return !e ? '' : e.dataset.mdong ? `[data-mdong="${e.dataset.mdong}"]` : F.gu ? '' : `[data-mgu="${e.dataset.mgu}"]`; };
function lightArea(sel) {
  if (sel === hotArea) return; hotArea = sel;
  mapEl.querySelectorAll('.hot').forEach(e => e.classList.remove('hot'));
  if (sel) mapEl.querySelectorAll(sel).forEach(e => { e.classList.add('hot'); if (e.tagName === 'path') gAll.insertBefore(e, gAll.querySelector('.han')); });   // 테두리가 옆 지역에 가리지 않게 맨 위로
}
mapEl.addEventListener('pointerover', e => { if (!drag) lightArea(area(e.target)); });
mapEl.addEventListener('pointerleave', () => lightArea(''));
labels.addEventListener('focusin', e => lightArea(area(e.target)));
labels.addEventListener('focusout', () => lightArea(''));

/* 검색 · 우편번호 (카카오 우편번호 서비스 : 키 없이 무료) */
function postcode(q) {
  const run = () => new daum.Postcode({ oncomplete: r => {
    const names = [r.hname, r.bname, r.bname1].filter(Boolean);
    const ok = names.some(n => goto(`${r.sigungu} ${n}`)) || goto(r.sigungu || '');
    $('lsQ').value = r.roadAddress || r.address;
    $('lsMsg').textContent = !ok || !/^서울/.test(r.sido) && !NE.REGIONS.some(x => r.sido.startsWith(x)) ? '아직 이 지역 매물이 없어요. 서울 · 부산 · 대구 · 대전 주소로 찾아 주세요.' : `${r.zonecode} · ${F.gu} ${F.dong || '전체'} 매물이에요`;
    draw(true);
  } }).open(q ? { q } : {});
  if (window.daum && daum.Postcode) return run();
  const s = document.createElement('script'); s.src = 'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
  s.onload = run; s.onerror = () => { $('lsMsg').textContent = '주소 검색을 불러오지 못했어요. 인터넷 연결을 확인하거나 구 · 동 이름으로 찾아 보세요.'; };
  document.head.appendChild(s);
}
// 구 · 동 자동완성 (static/js/suggest.js)
const AREAS = [...Object.keys(SEOUL).map(gu => ({ t: gu, s: '서울', gu, dong: '', sido: '서울' })),
  ...window.DR.DONGS.filter(d => !NE.NO_MAP[d.dong]).map(d => ({ t: d.dong, s: `${NE.sidoOf(d)} ${d.gu}`, gu: d.gu, dong: d.dong, sido: NE.sidoOf(d) }))];
const cntOf = x => { const ls = x.sido === '서울' ? NE.allSeoul() : NE.LISTINGS.filter(l => l.sido === x.sido); return ls.filter(l => l.gu === x.gu && (!x.dong || mapDong(l) === x.dong)).length; };
const sug = Suggest.attach($('lsQ'), {
  empty: '예상되는 구 · 동이 없어요. 도로명 주소는 검색을 눌러 찾아요.',
  find: q => AREAS.map(x => { const a = Suggest.match(q, x.t), b = Suggest.match(q, `${x.gu} ${x.dong}`); return { x, m: a >= 0 ? a : b >= 0 ? 50 + b : -1 }; })
    .filter(o => o.m >= 0).sort((a, b) => a.m - b.m || !!a.x.dong - !!b.x.dong || a.x.t.localeCompare(b.x.t, 'ko', { numeric: true })).slice(0, 8)
    .map(({ x }) => ({ ...x, s: `${x.s} · 매물 ${cntOf(x)}건` })),
  pick: x => { Object.assign(F, { sido: x.sido, gu: x.gu, dong: x.dong }); $('lsMsg').textContent = ''; draw(true); },
});
$('lsZip').addEventListener('click', () => postcode(''));
$('lsForm').addEventListener('submit', e => {
  e.preventDefault(); sug.close(); const q = $('lsQ').value.trim(); if (!q) return $('lsQ').focus();
  if (goto(q)) { $('lsMsg').textContent = ''; draw(true); }
  else if (/(로|길)\s*\d*/.test(q)) postcode(q);      // 도로명 주소처럼 보이면 주소 검색으로
  else $('lsMsg').textContent = `'${q}'을(를) 찾지 못했어요. 구 · 동 이름(예 : 관악구 신림동)이나 도로명 주소로 찾아 보세요.`;
});

/* 지도 끌기 · 휠 확대 */
let drag = null, moved = false;
mapEl.addEventListener('pointerdown', e => { moved = false; if (e.target.closest('.mz,.mcrumb,#lsStreet,#lsKakao')) return; drag = { x: e.clientX, y: e.clientY, v: { ...view } }; });
addEventListener('pointermove', e => { if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (Math.abs(dx) + Math.abs(dy) > 6) moved = true; if (moved) { cancelAnimationFrame(anim); view = { ...view, x: drag.v.x - dx / view.k, y: drag.v.y - dy / view.k }; target = null; place(); } });
addEventListener('pointerup', () => { drag = null; }); addEventListener('pointercancel', () => { drag = null; });
mapEl.addEventListener('wheel', e => { if (street) return; e.preventDefault(); const r = mapEl.getBoundingClientRect(); zoom(e.deltaY < 0 ? 1.18 : 1 / 1.18, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
new ResizeObserver(() => { if (geo || F.sido !== '서울') fit(true); }).observe(mapEl);

$('lsSort').innerHTML = Object.entries(SORTS).map(([k, [t]]) => `<option value="${k}">${t}</option>`).join('');
draw();
fetch(URLS.seoulMap).then(r => r.json()).then(j => { geo = j; draw(); fit(true); }).catch(() => { $('lsHint').textContent = '지도를 불러오지 못했어요. 왼쪽 목록에서 찾아 보세요.'; });
})();
