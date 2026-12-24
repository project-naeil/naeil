/* =====================================================================
   내일의 집 - [🏠 맞춤매물] static/js/listing.js  (find/templates/listing.html)
   ---------------------------------------------------------------------
   [수정 2026-12-24] PDF '지도와 매물 목록' · '지역·거래 조건 고르기' 화면으로 바꿈
     왼쪽   : 검색 · 우편번호로 찾기 · 조건 버튼 4개(지역 / 전월세 / 매물 형식 / 비용) → 누르면 아래에 팝업
              + 매물 목록 (안전점수순) → '상세 보기' = 매물 상세
     오른쪽 : 전국 경계 지도 (첫 화면 = 전국)
              시·도 → 시·군·구 → 동 순서로 누르면 매물 수가 보이고, 동까지 고르면 매물 가격 핀
              경계 : static/json/korea_sido.json · korea_gu.json · dong/01~17.json (필요할 때만 불러옴)
     카카오맵 키(.env 의 KAKAO_MAP_KEY)가 있으면 오른쪽 위에 '거리 지도' 버튼이 생겨 실제 지도 위에서도 볼 수 있음
   매물은 static/js/naeil.js 의 NE.allHomes() (DB 에 넣은 것만)
   [추가 2026-12-24] 실거래 건물(국토교통부, 최근 1년)도 같은 목록 · 지도에 보임 → /find/api/deals/ (find/views.py). 청약 자료와 주소가 같으면 (청약) 배지
   ※ data.js → naeil.js 다음에 불러와야 함
   ★ 수정 포인트
     - 목록에 한 번에 보여 줄 개수 : PAGE_N        - 가격 핀 개수 : PIN_N
     - 조건 팝업 내용              : POPS          - 정렬 기준    : SORTS
===================================================================== */
(() => {
if (!window.NE) return;
const NE = window.NE, { esc, PARAM } = window.DR, $ = id => document.getElementById(id);
const listEl = $('lsList'), mapEl = $('lsMap');
if (!listEl) return;
const PAGE_N = 30, PIN_N = 24, GEO = window.NATION_DONGS;   // { 시도: { 시군구: '동,위도,경도;…' } }
const SIDO = { 서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 광주: '광주광역시', 대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시', 경기: '경기도', 강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도', 전남: '전라남도', 경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도' };
const SIDO_NO = window.NATION_DONGS;   // 시도 순서 = dong/01.json ~ 17.json 순서
const gusOf = s => Object.keys(GEO[s] || {}), dongNames = (s, g) => ((GEO[s] || {})[g] || '').split(';').filter(Boolean).map(t => t.split(',')[0]);
const TYPES = ['원룸', '투룸', '오피스텔', '빌라', '단독·다가구', '아파트', '셰어하우스'];   // 실거래의 원룸 = 40㎡ 이하, 투룸 = 40㎡ 초과
const COST_MAX = 200;   // 비용 슬라이더 오른쪽 끝 = 제한 없음

/* ---------- 조건 상태 ---------- */
const F0 = { sido: '', gu: '', dong: '', kind: '', type: '', max: COST_MAX, near: false, ap: false, sort: NE.allHomes().length ? 'safe' : 'many' };   // ap : 청약만
const F = { ...F0 };
let shown = PAGE_N, open = '', hot = null;   // open : 열린 팝업 이름 / hot : 목록과 지도에서 같이 강조하는 매물 id
const clean = s => s.replace(/[\s·,.]/g, '');

// 검색어 → 지역 조건 (못 찾으면 false)   예 : '관악구 신림동' '수원 영통' '부산' '해운대구'
const GUS = Object.keys(GEO).flatMap(s => gusOf(s).map(g => ({ s, g, k: clean(g) })));
function goto(q) {
  let k = clean(q); if (!k) return false;
  const long = Object.keys(SIDO).find(s => k.startsWith(SIDO[s])), short = long || Object.keys(SIDO).find(s => k.startsWith(s) && !GUS.some(x => k.startsWith(x.k) && x.s !== s));
  if (short) k = k.slice((long ? SIDO[long] : short).length).replace(/^(특별자치[시도]|특별시|광역시|[시도])/, '');
  if (short && !k) { Object.assign(F, { sido: short, gu: '', dong: '' }); return true; }
  // 시군구 : 이름이 그대로 들어 있거나(수원시영통구), 끝 글자를 뺀 이름으로 시작(관악 · 해운대)
  const cand = GUS.filter(x => !short || x.s === short).map(x => { const tail = x.k.replace(/^.+시(?=.+구$)/, ''); return { ...x, hit: [x.k, tail, tail.slice(0, -1)].find((n, i) => n.length > 1 && (i < 2 ? k.startsWith(n) : k === n)) }; }).filter(x => x.hit).sort((a, b) => b.hit.length - a.hit.length);
  const base = s => clean(s).replace(/[0-9]+(가|동)?/g, '').replace(/[동읍면]$/, ''), all = window.DR.DONGS.filter(d => !short || NE.sidoOf(d) === short);
  const dongIn = (ls, r) => ls.find(d => clean(d.dong) === r) || ls.find(d => clean(d.dong) === r + '동') || (r.length > 1 && ls.find(d => base(d.dong) && base(d.dong) === base(r)));
  for (const c of cand) {
    const rest = k.slice(c.hit.length), d = rest && dongIn(all.filter(x => NE.sidoOf(x) === c.s && x.gu === c.g), rest);
    if (!rest || d) { Object.assign(F, { sido: c.s, gu: c.g, dong: d ? NE.NO_MAP[d.dong] || d.dong : '' }); return true; }
  }
  const d = dongIn(all, k); if (!d) {
    // '수원 영통' '천안 신방동' 처럼 띄어 쓴 말이 모두 들어 있는 곳 (시군구 먼저, 그다음 동)
    const ws = q.trim().split(/\s+/).map(clean), has = t => ws.every(w => t.includes(w));
    const g = GUS.filter(x => has(SIDO[x.s] + x.k)), n = g.length ? null : window.DR.DONGS.find(x => has(SIDO[NE.sidoOf(x)] + clean(x.gu) + clean(x.dong)));
    if (g.length === 1) { Object.assign(F, { sido: g[0].s, gu: g[0].g, dong: '' }); return true; }
    if (g.length && g.every(x => x.s === g[0].s)) { Object.assign(F, { sido: g[0].s, gu: '', dong: '' }); return true; }   // '수원' → 구가 여러 개라 경기도 지도에서 고르게
    if (!n) return false;
    Object.assign(F, { sido: NE.sidoOf(n), gu: n.gu, dong: NE.NO_MAP[n.dong] || n.dong }); return true;
  }
  Object.assign(F, { sido: NE.sidoOf(d), gu: d.gu, dong: NE.NO_MAP[d.dong] || d.dong }); return true;
}
if (PARAM.get('gu') || SIDO[PARAM.get('sido')]) goto((PARAM.get('sido') || '') + (PARAM.get('gu') || '') + (PARAM.get('dong') || ''));
else if (window.LS_Q && !goto(window.LS_Q)) $('lsMsg').textContent = `'${window.LS_Q}' 동네를 찾지 못해서 전국을 보여 드려요`;

// 메인 배너에서 넘어온 조건 (?kind=월세&type=원룸&max=70)
if (['월세', '전세'].includes(PARAM.get('kind'))) F.kind = PARAM.get('kind');
if (TYPES.includes(PARAM.get('type'))) F.type = PARAM.get('type');
if (+PARAM.get('max') >= 40) F.max = Math.min(+PARAM.get('max'), COST_MAX);

/* ---------- 매물 고르기 ---------- */
const pool = NE.allHomes;
const safeOf = l => l.d ? l.d.s.safe ?? null : null;   // 안전 점수가 없으면 null
const mapDong = l => NE.NO_MAP[l.dong] || l.dong;          // 지도에서 묶을 행정동 이름
const SORTS = {
  safe: ['안전점수순', (l) => -(safeOf(l) ?? -1)], cost: ['비용 낮은순', (l, p) => NE.lCost(l, p)],
  trip: ['이동 짧은순', (l, p) => NE.sameRegion(l, p) ? NE.trip(l, p) : 999], reg: ['등기점수순', l => -NE.reg(l).s],
  many: ['실거래 많은순', () => 0], fresh: ['최근 계약순', () => 0],
};
if (!pool().length) ['safe', 'trip', 'reg'].forEach(k => delete SORTS[k]);   // 등록 매물이 없으면 실거래에 쓰는 정렬만
// 지역을 뺀 조건 (구 · 동별 개수를 셀 때 같이 씀)
function byCond(p) {
  return pool().filter(l => !F.ap && (!F.kind || l.kind === F.kind) && (!F.type || l.type === F.type) && (F.max >= COST_MAX || NE.lCost(l, p) <= F.max)
    && (!F.near || (NE.sameRegion(l, p) && NE.trip(l, p) <= 40)));
}
let cache = {};
/* ---------- 실거래 건물 : 조건이 바뀔 때마다 서버에서 받아 옴 ---------- */
let deal = { total: 0, counts: {}, items: [], page: 1, key: '' }, openDeal = null, dealSeq = 0;
const dealOff = () => F.type === '셰어하우스' || F.near;       // 실거래에 없는 조건
async function loadDeals(more) {
  const o = { sido: F.sido, gu: F.gu, dong: F.dong, kind: F.kind, type: F.type, max: F.max < COST_MAX ? F.max : '', apply: F.ap ? 1 : '', sort: { cost: 'cost', fresh: 'new' }[F.sort] || 'many' }, key = JSON.stringify(o);
  if (dealOff()) { deal = { total: 0, counts: {}, items: [], page: 1, key: '' }; return; }
  if (!more && deal.key === key) return;
  const n = ++dealSeq, page = more ? deal.page + 1 : 1;
  if (!more) { deal = { ...deal, key, items: [], wait: true }; openDeal = null; }
  try {
    const r = await fetch(`${URLS.deals}?${new URLSearchParams({ ...o, page })}`).then(x => { if (!x.ok) throw Error(x.status); return x.json(); });
    if (n !== dealSeq) return;                    // 그사이 조건이 또 바뀌었으면 버림
    deal = { total: r.total, counts: r.counts, items: more ? [...deal.items, ...r.items] : r.items, page, key };
  } catch (e) { if (n !== dealSeq) return; deal = { total: 0, counts: {}, items: [], page: 1, key: '', fail: true }; }
  drawList(); drawLabels();
}
const wPrice = x => `월세 ${x.w_dep.toLocaleString()} / ${x.w_rent}`, jPrice = x => `전세 ${x.j_dep.toLocaleString()}`;
const byW = x => x.w_n && (F.kind === '월세' || (F.kind !== '전세' && (F.max >= COST_MAX || x.w_rent <= F.max)));   // 월세를 앞에 보여 줄지
const ym = s => `${s.slice(0, 4)}.${s.slice(4)}`;
function dealItem(x) {
  const w = byW(x), on = openDeal === x.id;
  return `<li><button type="button" class="lp-item lp-deal${hot === `d${x.id}` ? ' on' : ''}" data-deal="${x.id}" data-id="d${x.id}" aria-expanded="${on}">
      <span class="lp-where">${F.sido ? '' : x.sido + ' '}${x.gu} ${esc(x.dong)} · ${x.type}</span><span class="bt">${x.apply ? '<span class="lp-bd ap">(청약)</span>' : ''}<span class="lp-bd">실거래</span></span>
      <strong>${w ? wPrice(x) : jPrice(x)}<small>만원</small></strong>
      <span class="lp-spec">${esc(x.name)} · ${w ? x.w_area : x.j_area}m² · 최근 1년 ${w ? x.w_n : x.j_n}건</span><span class="lp-go">${on ? '접기' : '자세히'}</span></button>${on ? dealMore(x) : ''}</li>`;
}
function dealMore(x) {
  const rows = [['주소', esc(x.address)], x.w_n && [`월세 (${x.w_n.toLocaleString()}건)`, `${x.w_dep.toLocaleString()} / ${x.w_rent}만원 · ${x.w_area}m²`], x.j_n && [`전세 (${x.j_n.toLocaleString()}건)`, `${NE.man(x.j_dep)} · ${x.j_area}m²`],
    x.s_n && [`매매 (${x.s_n.toLocaleString()}건)`, NE.man(x.s_price)], x.built && ['건축', `${x.built}년`], ['마지막 계약', ym(x.last)], x.apply && ['청약 유형', esc(x.apply)]].filter(Boolean);
  return `<div class="lp-more-info"><dl class="ne-rows">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
    ${x.spot === '정확' ? '' : `<p class="ne-note">지도 위치는 ${{ 근처: '같은 길의 가까운 건물', 길: '같은 길의 가운데', 동: '동네 가운데' }[x.spot]} 기준이에요</p>`}${x.apply ? `<a class="ne-btn main" href="${URLS.apply}place/${x.place}/">청약 정보 보기</a>` : ''}</div>`;
}
const cntAt = (own, k) => (own[k] || 0) + (deal.counts[k] || 0), anyHome = () => pool().length || deal.total || deal.wait;
function compute() {
  const { p, sample } = NE.profile(), cond = byCond(p), key = SORTS[F.sort][1];
  const ls = cond.filter(l => (!F.sido || l.sido === F.sido) && (!F.gu || l.gu === F.gu) && (!F.dong || l.dong === F.dong || mapDong(l) === F.dong));
  const v = new Map(ls.map(l => [l, key(l, p)]));
  ls.sort((a, b) => v.get(a) - v.get(b));   // 점수가 같으면 원래 순서 그대로
  const sido = {}, gu = {}, dong = {};
  cond.forEach(l => { sido[l.sido] = (sido[l.sido] || 0) + 1; if (l.sido !== F.sido) return; gu[l.gu] = (gu[l.gu] || 0) + 1; if (l.gu === F.gu) { const k = mapDong(l); dong[k] = (dong[k] || 0) + 1; } });
  cache = { p, sample, ls, sido, gu, dong };
}

/* ---------- 왼쪽 : 조건 버튼 · 팝업 ---------- */
const opt = (v, t, cur) => `<option value="${v}"${v === cur ? ' selected' : ''}>${t}</option>`;
let draft = {};   // 팝업에서 고르는 중인 값 ('적용하기' 를 눌러야 F 에 들어감)
const POPS = {
  region: ['지역', () => {
    return `<label>시·도<select data-d="sido">${opt('', '전국', draft.sido)}${Object.entries(SIDO).map(([k, t]) => opt(k, t, draft.sido)).join('')}</select></label>
      <label>시·군·구<select data-d="gu"${draft.sido ? '' : ' disabled'}>${opt('', draft.sido ? '전체' : '시·도를 먼저 고르세요', draft.gu)}${gusOf(draft.sido).map(g => opt(g, g, draft.gu)).join('')}</select></label>
      <label>행정동<select data-d="dong"${draft.gu ? '' : ' disabled'}>${opt('', draft.gu ? '전체' : '시·군·구를 먼저 고르세요', draft.dong)}${dongNames(draft.sido, draft.gu).map(d => opt(d, d, draft.dong)).join('')}</select></label>`;
  }],
  kind: ['전월세', () => `<label>거래 방식<select data-d="kind">${opt('', '전체', draft.kind)}${['월세', '전세'].map(t => opt(t, t, draft.kind)).join('')}</select></label>`],
  type: ['매물 형식', () => `<label>매물 형식<select data-d="type">${opt('', '전체', draft.type)}${TYPES.map(t => opt(t, t, draft.type)).join('')}</select></label>
      <label class="lp-check"><input type="checkbox" data-d="ap"${draft.ap ? ' checked' : ''}> 청약으로 들어갈 수 있는 곳만</label>`],
  cost: ['비용', () => `<label>한 달 총비용 <b id="lsMaxOut">${costTxt(draft.max)}</b><input type="range" data-d="max" min="40" max="${COST_MAX}" step="5" value="${draft.max}"></label>
      <p class="lp-note">월세(전세는 이자 환산) + 관리비 + 교통비예요</p>
      <label class="lp-check"><input type="checkbox" data-d="near"${draft.near ? ' checked' : ''}> ${esc(NE.W(cache.p.place).n)}까지 40분 이내만</label>`],
};
const costTxt = v => v >= COST_MAX ? '제한 없음' : `${v}만원 이하`;
const label = {
  region: () => F.dong || F.gu.replace(/^.+시 /, '') || F.sido || '지역', kind: () => F.kind || '전월세', type: () => F.type || (F.ap ? '청약만' : '매물 형식'),
  cost: () => F.max < COST_MAX ? `${F.max}만 이하` : F.near ? '40분 이내' : '비용',
};
const isOn = { region: () => F.sido, kind: () => F.kind, type: () => F.type || F.ap, cost: () => F.max < COST_MAX || F.near };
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
  const { ls, p } = cache, where = F.dong || F.gu || F.sido || '전국';
  const homes = pool().length ? `매물 <b>${ls.length.toLocaleString()}</b> · ` : '';
  $('lsCount').innerHTML = `${esc(where)} ${homes}실거래 <b>${deal.wait ? '…' : deal.total.toLocaleString()}</b>곳`; $('lsTip').hidden = !deal.items.length;
  listEl.innerHTML = ls.slice(0, shown).map(l => { const s = safeOf(l); return `<li><a class="lp-item${hot === String(l.id) ? ' on' : ''}" href="${NE.detailUrl(l.id)}" data-id="${l.id}">
      <span class="lp-where">${F.sido ? '' : l.sido + ' '}${l.gu} ${esc(l.dong)} · ${l.type}</span>${s === null ? '' : `<span class="lp-safe ${sCls(s)}">안전 ${s}</span>`}
      <strong>${price(l)}<small>만원</small></strong>
      <span class="lp-spec">${l.area}m² · ${l.floor < 0 ? '반지하' : l.floor + '층'} · 관리비 ${l.fee}만원${F.sort === 'cost' ? ` · 한 달 약 ${Math.round(NE.lCost(l, p))}만` : F.sort === 'trip' ? ` · ${NE.tripTxt(l, p)}` : F.sort === 'reg' ? ` · 등기 ${NE.reg(l).s}점` : ''}</span><span class="lp-go">상세 보기</span></a></li>`; }).join('') + (ls.length > shown ? '' : deal.items.map(dealItem).join(''))
    || (deal.wait ? '<li class="lp-empty"><span>실거래를 불러오고 있어요</span></li>' : deal.fail ? '<li class="lp-empty"><b>실거래를 불러오지 못했어요</b><span>잠시 뒤 새로고침해 주세요.</span></li>' : '') || (!pool().length && !deal.key ? '<li class="lp-empty"><b>아직 등록된 매물이 없어요</b><span>매물이 올라오면 여기와 지도에 함께 보여 드려요.</span></li>' : '') || `<li class="lp-empty"><b>조건에 맞는 매물이 없어요</b><span>비용을 올리거나 지역을 넓혀 보세요.</span><button type="button" class="ne-btn" data-reset>조건 초기화</button></li>`;
  const left = ls.length > shown;
  $('lsMore').hidden = !left && deal.items.length >= deal.total;
  $('lsMore').textContent = left ? `매물 더 보기 (${shown} / ${ls.length.toLocaleString()})` : `실거래 더 보기 (${deal.items.length} / ${deal.total.toLocaleString()})`;
}

/* ---------- 오른쪽 : 지도 ----------
   좌표 : 경도 · 위도 → km 로 바꿔서(X, Y) 그린 뒤 view(가운데 x · y, 1km 당 px) 로 옮김 */
const X = lng => (lng - 126.986) * 88.2, Y = lat => (37.56 - lat) * 111;
const svg = $('lsSvg'), gAll = $('lsG'), labels = $('lsLabels');
const G = { sido: null, gu: null, dong: {} };   // 불러온 경계 (dong 은 시도별)
const load = f => fetch(URLS.geo + f).then(x => { if (!x.ok) throw Error(f); return x.json(); });
let geo = null, view = { x: 0, y: 0, k: 20 }, target = null, anim = 0, kmap = null, overlays = [], street = false;
const path = rs => rs.map(r => 'M' + r.map(([a, b]) => `${X(a).toFixed(2)} ${Y(b).toFixed(2)}`).join('L') + 'Z').join('');
const boxOf = rs => { const xs = rs.flat().map(c => X(c[0])), ys = rs.flat().map(c => Y(c[1])); return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]; };
// 한강 (약식) : 서쪽 → 동쪽
const HAN = [[126.812, 37.586], [126.852, 37.572], [126.883, 37.556], [126.905, 37.545], [126.932, 37.534], [126.95, 37.519], [126.975, 37.51], [126.995, 37.514], [127.013, 37.53], [127.04, 37.536], [127.062, 37.527], [127.083, 37.521], [127.102, 37.527], [127.114, 37.543], [127.135, 37.558], [127.172, 37.574]];
// 지역 평균 안전점수 → 색 (지금 보이는 지역들 사이에서 진할수록 높음)
const meanOf = {}; { const n = {}; window.DR.DONGS.forEach(d => { [NE.sidoOf(d), `${NE.sidoOf(d)}|${d.gu}`].forEach(k => { if (d.s.safe == null) return; meanOf[k] = (meanOf[k] || 0) + d.s.safe; n[k] = (n[k] || 0) + 1; }); }); Object.keys(n).forEach(k => { meanOf[k] /= n[k]; }); }
$('lsKey').hidden = !Object.keys(meanOf).length;   // 안전 점수가 하나도 없으면 색 설명을 숨김
const dongSafe = (() => { const m = new Map(window.DR.DONGS.map(d => [`${NE.sidoOf(d)}|${d.gu}|${d.dong}`, d.s.safe])); return (s, g, d) => m.get(`${s}|${g}|${d}`) ?? null; })();
const toner = all => { const vs = all.filter(v => v != null); if (!vs.length) return () => 'hsl(149 46% 86%)';   // 점수가 없으면 한 가지 색
  const lo = Math.min(...vs), hi = Math.max(...vs); return v => { const t = v != null && hi > lo ? (v - lo) / (hi - lo) : .4; return `hsl(${150 - t * 4} ${42 + t * 14}% ${91 - t * 24}%)`; }; };
const dongGeo = () => Object.entries(G.dong[F.sido] || {}).filter(([k]) => k.startsWith(F.gu + '|')).map(([k, o]) => [k.slice(F.gu.length + 1), o]);
const guGeo = () => Object.entries(G.gu || {}).filter(([k]) => k.startsWith(F.sido + '|')).map(([k, o]) => [k.slice(F.sido.length + 1), o]);

function drawShapes() {
  if (!G.sido) { gAll.innerHTML = ''; return; }
  const sd = Object.entries(G.sido), t0 = toner(sd.map(([k]) => meanOf[k]));
  let h = sd.map(([k, o]) => k === F.sido && G.gu ? '' : `<path class="mg${F.sido ? ' dimmed' : ''}" data-msido="${k}" d="${path(o.r)}" style="fill:${F.sido ? '' : t0(meanOf[k])}"/>`).join('');
  if (F.sido) { const ls = guGeo(), t1 = toner(ls.map(([g]) => meanOf[`${F.sido}|${g}`])); h += ls.map(([g, o]) => `<path class="mg${F.gu === g ? ' cur' : F.gu ? ' dimmed' : ''}" data-mgu="${g}" d="${path(o.r)}" style="fill:${F.gu ? '' : t1(meanOf[`${F.sido}|${g}`])}"/>`).join(''); }
  if (F.gu) { const ls = dongGeo(), t2 = toner(ls.map(([d]) => dongSafe(F.sido, F.gu, d))); h += `<g class="mo">${ls.map(([, o]) => `<path d="${path(o.r)}"/>`).join('')}</g>` + ls.map(([d, o]) => `<path class="md${F.dong === d ? ' cur' : ''}" data-mdong="${d}" d="${path(o.r)}" style="fill:${t2(dongSafe(F.sido, F.gu, d))}"/>`).join(''); }
  if (F.sido === '서울') h += `<polyline class="han" points="${HAN.map(([a, b]) => `${X(a).toFixed(2)},${Y(b).toFixed(2)}`).join(' ')}"/>`;
  gAll.innerHTML = h;
}
const AT = { 경기: [127.33, 37.2], 인천: [126.5, 37.5], 충남: [126.75, 36.5], 경북: [128.75, 36.35], 전남: [126.85, 34.85] };   // 시도 이름표 자리 (가운데가 다른 시도와 겹치는 곳만)
// 이름표 (HTML 버튼 → 키보드로도 고를 수 있음)
function drawLabels() {
  let h = '';
  const tag = (lng, lat, cls, attr, html, aria) => `<button type="button" class="${cls}" ${attr} data-x="${X(lng)}" data-y="${Y(lat)}" aria-label="${aria}">${html}</button>`;
  const lb = (cls, attr, n, o, c) => tag(...(AT[n] && attr === 'msido' ? AT[n] : o.c), cls, `data-${attr}="${n}"`, `${n.replace(/^.+시 /, '')}${anyHome() ? `<b>${deal.wait ? '…' : c.toLocaleString()}</b>` : ''}`, anyHome() ? `${n} ${c}곳` : n);
  if (!F.sido) h = Object.entries(G.sido || {}).map(([n, o]) => lb('mlb', 'msido', n, o, cntAt(cache.sido, n))).join('');
  else if (!F.gu) h = guGeo().map(([n, o]) => lb('mlb', 'mgu', n, o, cntAt(cache.gu, n))).join('');
  else {
    h = dongGeo().filter(([n]) => n !== F.dong).map(([n, o]) => lb('mlb sm', 'mdong', n, o, cntAt(cache.dong, n))).join('');
    if (F.dong) h += cache.ls.slice(0, PIN_N).map((l, i) => { const [a, b] = pinPos(l); return tag(a, b, 'mpin' + (hot === String(l.id) ? ' on' : ''), `data-pin="${l.id}"`, pinTxt(l), `${l.type} ${price(l)}만원`); }).join('') + deal.items.filter(x => x.spot !== '동').slice(0, Math.max(0, PIN_N - cache.ls.length)).map(x => tag(x.lng, x.lat, `mpin${x.apply ? ' ap' : ''}${hot === `d${x.id}` ? ' on' : ''}`, `data-pin="d${x.id}"`, byW(x) ? `${x.w_dep.toLocaleString()}/${x.w_rent}` : `전 ${NE.man(x.j_dep)}`, `실거래 ${esc(x.name)} ${byW(x) ? wPrice(x) : jPrice(x)}만원`)).join('');
  }
  labels.innerHTML = h; hotArea = ''; place();
}
const pinTxt = l => l.kind === '전세' ? `전 ${NE.man(l.dep)}` : `${l.dep.toLocaleString()}/${l.rent}`;
const pinPos = l => [l.lng, l.lat];   // 매물 좌표 (비워 둔 매물은 동 가운데)
function place() {
  const w = mapEl.clientWidth, h = mapEl.clientHeight;
  gAll.setAttribute('transform', `translate(${w / 2 - view.x * view.k} ${h / 2 - view.y * view.k}) scale(${view.k})`);
  const tight = labels.children.length > 24 || (w < 560 && !F.gu); if (tight !== labels.classList.contains('tight')) { labels.classList.toggle('tight', tight); [...labels.children].forEach(b => { b._w = 0; }); }
  // 이름표가 겹치면 서로 조금씩 밀어냄 (가격 핀은 그대로)
  const bs = [...labels.children], at = bs.map(b => { if (!b._w) { b._w = b.offsetWidth; b._h = b.offsetHeight; } return { b, x: w / 2 + (b.dataset.x - view.x) * view.k, y: h / 2 + (b.dataset.y - view.y) * view.k, w: b._w + 3, h: b._h + 3, m: b.className.startsWith('mlb') }; });
  const mv = at.filter(o => o.m);
  for (let n = 0; n < 24; n++) { let hit = false; for (let i = 0; i < mv.length; i++) for (let j = i + 1; j < mv.length; j++) {
    const p = mv[i], q = mv[j], dx = q.x - p.x, dy = q.y - p.y, ox = (p.w + q.w) / 2 - Math.abs(dx), oy = (p.h + q.h) / 2 - Math.abs(dy);
    if (ox > 0 && oy > 0) { hit = true; if (ox < oy) { const s = (dx < 0 ? -1 : 1) * ox / 2; p.x -= s; q.x += s; } else { const s = (dy < 0 ? -1 : 1) * oy / 2; p.y -= s; q.y += s; } }
  } if (!hit) break; }
  at.forEach(o => { o.b.style.transform = `translate(${o.x.toFixed(1)}px, ${o.y.toFixed(1)}px) translate(-50%, -50%)`; });
  const km = [200, 100, 50, 20, 10, 5, 2, 1, .5, .2].find(v => v * view.k <= 130) || .2;   // 축척 막대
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
  const w = mapEl.clientWidth, h = mapEl.clientHeight, big = o => o.r.slice(0, 1); if (!G.sido) return;
  const d = F.dong && (G.dong[F.sido] || {})[`${F.gu}|${F.dong}`], g = F.gu && (G.gu || {})[`${F.sido}|${F.gu}`];
  const b = boxOf(d ? big(d) : g ? big(g) : F.sido ? big(G.sido[F.sido]) : Object.values(G.sido).flatMap(big));   // 가장 큰 땅 기준 (먼 섬 때문에 작아지지 않게)
  const k = Math.min(w * .9 / (b[2] - b[0]), (h - 150) / (b[3] - b[1]));
  moveTo({ x: (b[0] + b[2]) / 2, y: (b[1] + b[3]) / 2 + 26 / k, k }, now);   // 아래 안내 글 자리만큼 위로
}
const zoom = (f, px, py) => { const v = target && anim ? target : view, w = mapEl.clientWidth / 2, h = mapEl.clientHeight / 2, k = NE.lim(v.k * f, .6, 900), dx = (px ?? w) - w, dy = (py ?? h) - h; moveTo({ x: v.x + dx / v.k - dx / k, y: v.y + dy / v.k - dy / k, k }, px != null); };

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
  compute(); loadDeals(); drawConds(); drawList(); drawShapes(); drawLabels(); drawStreet();
  const crumb = [['', '전국'], ['sido', F.sido], ['gu', F.gu], ['dong', F.dong]].filter(([, t]) => t);
  $('lsCrumb').innerHTML = crumb.map(([k, t], i) => `<button type="button" data-up="${k}"${i === crumb.length - 1 ? ' aria-current="true"' : ''}>${esc(t)}</button>`).join('<i>›</i>');
  $('lsHint').textContent = !F.sido ? '시·도를 선택해 매물을 확인하세요' : !F.gu ? '시·군·구를 선택하면 동별로 볼 수 있어요' : !F.dong ? '동을 선택하면 건물별 가격이 보여요' : `${SORTS[F.sort][0]}으로 ${PIN_N}곳까지 가격을 보여 드려요`;
  $('lsProf').innerHTML = `비용은 ${cache.sample ? '예시' : '내'} 이동 조건(${esc(NE.W(cache.p.place).n)} · ${NE.MODE[cache.p.mode]}) 기준 · <a href="${URLS.cbase}">바꾸기</a>`;
  if (refit === true) { listEl.parentElement.scrollTop = 0; fit(); }
  need();
}
// 지금 단계에 필요한 경계가 없으면 불러와서 다시 그림
const wait = {};
function need() {
  const want = [['sido', !G.sido, 'korea_sido.json'], ['gu', F.sido && !G.gu, 'korea_gu.json'], [`dong${F.sido}`, F.gu && !G.dong[F.sido], `dong/${String(Object.keys(SIDO_NO).indexOf(F.sido) + 1).padStart(2, '0')}.json`]];
  want.forEach(([k, on, f]) => {
    if (!on || wait[k]) return; wait[k] = true; const s = F.sido;
    load(f).then(j => { if (k === 'sido') G.sido = j.at; else if (k === 'gu') G.gu = j.at; else G.dong[s] = j; const first = !geo; geo = G.sido; drawShapes(); drawLabels(); fit(first); })
      .catch(() => { wait[k] = false; $('lsHint').textContent = '지도를 불러오지 못했어요. 왼쪽 목록에서 찾아 보세요.'; });
  });
}

/* ---------- 이벤트 ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-pop],[data-cancel],[data-apply],[data-reset],[data-msido],[data-mgu],[data-mdong],[data-pin],[data-up],[data-zoom]');
  const dl = e.target.closest('[data-deal]');
  if (dl) { const id = +dl.dataset.deal; openDeal = openDeal === id ? null : id; drawList(); listEl.querySelector(`[data-deal="${id}"]`)?.focus(); return; }
  if (!t) { if (open && !e.target.closest('#lsPop')) setPop(''); return; }
  const d = t.dataset;
  if (d.pop) return setPop(d.pop);
  if (t.hasAttribute('data-cancel')) return setPop(open);
  if (t.hasAttribute('data-apply')) { Object.assign(F, draft); open = ''; drawPop(); $('lsMsg').textContent = ''; return draw(true); }
  if (t.hasAttribute('data-reset')) { Object.assign(F, F0); open = ''; drawPop(); $('lsQ').value = ''; $('lsMsg').textContent = ''; return draw(true); }
  if (d.zoom) return zoom(+d.zoom);
  if (moved) return;                       // 지도를 끌다가 놓은 경우는 선택하지 않음
  if (d.msido) { Object.assign(F, { sido: d.msido, gu: '', dong: '' }); return draw(true); }
  if (d.mgu) { Object.assign(F, { gu: d.mgu, dong: '' }); return draw(true); }
  if (d.mdong) { F.dong = d.mdong; return draw(true); }
  if (d.up === '') { Object.assign(F, { sido: '', gu: '', dong: '' }); return draw(true); }
  if (d.up === 'sido') { Object.assign(F, { gu: '', dong: '' }); return draw(true); }
  if (d.up === 'gu') { F.dong = ''; return draw(true); }
  if (d.pin && d.pin[0] === 'd') { openDeal = +d.pin.slice(1); hot = d.pin; drawList(); return listEl.querySelector(`[data-deal="${openDeal}"]`)?.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  if (d.pin) { location.href = NE.detailUrl(+d.pin); }
});
$('lsPop').addEventListener('input', e => {
  const k = e.target.dataset.d; if (!k) return;
  draft[k] = k === 'near' || k === 'ap' ? e.target.checked : k === 'max' ? +e.target.value : e.target.value;
  if (k === 'max') $('lsMaxOut').textContent = costTxt(draft.max);
  if (k === 'sido') { draft.gu = ''; draft.dong = ''; drawPop(); $('lsPop').querySelector('[data-d=gu]').focus(); }
  if (k === 'gu') { draft.dong = ''; drawPop(); $('lsPop').querySelector('[data-d=dong]').focus(); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && open) setPop(open); });
$('lsSort').addEventListener('change', e => { F.sort = e.target.value; draw(); });
$('lsMore').addEventListener('click', () => { if (cache.ls.length <= shown) return loadDeals(true); shown += PAGE_N; draw('more'); });
// 목록 ↔ 지도 핀 같이 강조
const heat = id => { if (hot === id) return; hot = id; document.querySelectorAll('[data-pin]').forEach(b => b.classList.toggle('on', b.dataset.pin === id)); listEl.querySelectorAll('[data-id]').forEach(a => a.classList.toggle('on', a.dataset.id === id)); };
listEl.addEventListener('pointerover', e => { const a = e.target.closest('[data-id]'); heat(a ? a.dataset.id : null); });
labels.addEventListener('pointerover', e => { const a = e.target.closest('[data-pin]'); heat(a ? a.dataset.pin : null); });

// 이름표 ↔ 지역 같이 반응 : 이름표에 올리면 그 구 · 동이, 지역에 올리면 이름표가 같이 바뀜
let hotArea = '';
const area = t => { const e = t && t.closest && t.closest('[data-msido],[data-mgu],[data-mdong]'); return !e ? '' : e.dataset.msido ? (F.sido ? '' : `[data-msido="${e.dataset.msido}"]`) : e.dataset.mdong ? `[data-mdong="${e.dataset.mdong}"]` : F.gu ? '' : `[data-mgu="${e.dataset.mgu}"]`; };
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
    const sd = r.sido.slice(0, 2), at = sd === '세종' ? '세종세종시' : `${sd}${r.sigungu}`, ok = names.some(n => goto(`${at}${n}`)) || goto(at);
    $('lsQ').value = r.roadAddress || r.address;
    $('lsMsg').textContent = ok ? `${r.zonecode} · ${F.gu} ${F.dong || '전체'} 매물이에요` : '이 주소의 동네를 찾지 못했어요. 구 · 동 이름으로 찾아 보세요.';
    draw(true);
  } }).open(q ? { q } : {});
  if (window.daum && daum.Postcode) return run();
  const s = document.createElement('script'); s.src = 'https://t1.daumcdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
  s.onload = run; s.onerror = () => { $('lsMsg').textContent = '주소 검색을 불러오지 못했어요. 인터넷 연결을 확인하거나 구 · 동 이름으로 찾아 보세요.'; };
  document.head.appendChild(s);
}
// 구 · 동 자동완성 (static/js/suggest.js)
const AREAS = [...Object.entries(SIDO).map(([k, t]) => ({ t, s: '전국', sido: k, gu: '', dong: '', lv: 0 })), ...GUS.map(x => ({ t: x.g, s: x.s, sido: x.s, gu: x.g, dong: '', lv: 1 })),
  ...window.DR.DONGS.filter(d => !NE.NO_MAP[d.dong]).map(d => ({ t: d.dong, s: `${NE.sidoOf(d)} ${d.gu}`, gu: d.gu, dong: d.dong, sido: NE.sidoOf(d), lv: 2 }))];
const CNT = {}; NE.allHomes().forEach(l => [l.sido, `${l.sido}|${l.gu}`, `${l.sido}|${l.gu}|${mapDong(l)}`].forEach(k => { CNT[k] = (CNT[k] || 0) + 1; }));
const cntOf = x => (CNT[[x.sido, x.gu, x.dong].filter(Boolean).join('|')] || 0).toLocaleString();
const sug = Suggest.attach($('lsQ'), {
  empty: '예상되는 지역이 없어요. 도로명 주소는 검색을 눌러 찾아요.',
  find: q => AREAS.map(x => { const a = Suggest.match(q, x.t), b = x.lv ? Suggest.match(q, `${x.sido} ${x.gu} ${x.dong}`) : Suggest.match(q, x.sido); return { x, m: a >= 0 ? a : b >= 0 ? 50 + b : -1 }; })
    .filter(o => o.m >= 0).sort((a, b) => a.m - b.m || a.x.lv - b.x.lv || a.x.t.localeCompare(b.x.t, 'ko', { numeric: true })).slice(0, 8)
    .map(({ x }) => ({ ...x, s: `${x.s}${pool().length ? ` · 매물 ${cntOf(x)}건` : ''}` })),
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
new ResizeObserver(() => { if (geo) fit(true); }).observe(mapEl);

$('lsSort').innerHTML = Object.entries(SORTS).map(([k, [t]]) => `<option value="${k}"${k === F.sort ? ' selected' : ''}>${t}</option>`).join('');
draw();
})();
