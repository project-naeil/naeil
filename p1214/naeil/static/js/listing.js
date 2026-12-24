/* =====================================================================
   내일의 집 - [🏠 맞춤매물] static/js/listing.js  (find/templates/listing.html)
   ---------------------------------------------------------------------
   지도가 메인 + 왼쪽 패널
     · 처음 : 조건에 맞는 매물 목록
     · 지도 핀이나 목록을 누르면 : 패널이 매물 요약 팝업으로 바뀜 → '매물 보기' = 상세 페이지 / '담기' = 비교함 / '찜'
     · 오른쪽 아래 '비교하기' → 찜 목록 > 비교함
   카카오맵 키(.env 의 KAKAO_MAP_KEY)가 있으면 진짜 지도 위에 핀, 없으면 회색 판 위에 대략적인 위치로 핀
   [수정 2026-12 · 3차] 지역 칩(전국 · 서울 · 부산 · 대구 · 대전) · 셰어하우스, 다른 지역 매물은 출근 · 통학 시간 대신 지역 이름
   ※ data.js → naeil.js 다음에 불러와야 함
===================================================================== */
(() => {
if (!window.NE) return;
const NE = window.NE, $ = id => document.getElementById(id);
const side = $('lsSide'), mapEl = $('lsMap');
if (!side) return;

// 필터 상태 (?q=동네이름 으로 들어오면 그 동네만)
const F = { reg: null, kind: '전체', type: '전체', q: (window.LS_Q || '').trim(), max: 80, near: false, sort: 'cost' };
// 처음 지역 = 내 회사 · 학교가 있는 지역 (?q=동네 로 들어오면 그 동네의 지역)
{ const hit = F.q && NE.LISTINGS.find(l => l.dong.includes(F.q) || F.q.includes(l.dong.replace(/\d/g, ''))); F.reg = hit ? hit.sido : NE.regionOf(NE.profile().p); }
// 지역별 지도 범위 (키가 없을 때 대체 핀 · 카카오맵 중심)  [남, 북, 서, 동]
const BOX = { 전국: [34.9, 37.8, 126.6, 129.4], 서울: [37.45, 37.64, 126.83, 127.10], 부산: [35.10, 35.26, 129.00, 129.14], 대구: [35.84, 35.92, 128.56, 128.65], 대전: [36.32, 36.39, 127.32, 127.41] };
if (F.q) F.max = 120;
let sel = null;   // 지금 팝업으로 보고 있는 매물 id

function filtered() {
  const { p } = NE.profile();
  const ls = NE.LISTINGS.filter(l => (F.reg === '전국' || l.sido === F.reg) && (F.kind === '전체' || l.kind === F.kind) && (F.type === '전체' || l.type === F.type)
    && (!F.q || l.dong.includes(F.q) || l.gu.includes(F.q) || F.q.includes(l.dong.replace(/\d/g, '')))
    && NE.lCost(l, p) <= F.max && (!F.near || (NE.sameRegion(l, p) && NE.trip(l, p) <= 40)));
  const key = { cost: l => NE.lCost(l, p), trip: l => NE.sameRegion(l, p) ? NE.trip(l, p) : 999, reg: l => -NE.reg(l).s }[F.sort];
  return ls.sort((a, b) => key(a) - key(b));
}

// 목록 카드 한 장
function card(l, p, st) {
  const g = NE.reg(l), on = st.cmp.includes(l.id);
  return `<button class="ls-card${sel === l.id ? ' on' : ''}" data-sel="${l.id}">
    <b>${l.kind} ${NE.price(l)}</b>
    <span class="ne-mute">${l.sido} ${l.gu} ${l.dong} · ${l.type} · ${l.st} ${l.walk}분</span>
    <span><b>한 달 약 ${Math.round(NE.lCost(l, p))}만</b> · ${NE.tripTxt(l, p)} · <em class="c-${g.cls}">등기 ${g.s}점</em>${on ? ' · 담김' : ''}</span>
  </button>`;
}
// 매물 요약 팝업
function pop(l, p, st) {
  const on = st.cmp.includes(l.id), lk = st.likes.includes(l.id);
  return `<button class="ne-link" data-unsel>‹ 목록으로</button>
    <div class="ne-photo">${l.type} 사진</div>
    <h2 class="ls-pop-t">${l.kind} ${NE.price(l)}</h2>
    <p class="ne-mute">${l.sido} ${l.gu} ${l.dong} · ${l.type} · ${l.area}㎡ · ${l.floor < 0 ? '반지하' : l.floor + '층'}</p>
    <div class="ne-badges">${NE.regBadge(l)}${NE.gapBadge(l)}${l.floor < 0 ? '<span class="ne-bd bad">반지하</span>' : ''}${l.note ? `<span class="ne-bd warn">${l.note}</span>` : ''}</div>
    <dl class="ne-rows">
      <div><dt>한 달 총비용</dt><dd>약 ${Math.round(NE.lCost(l, p))}만</dd></div>
      <div><dt>편도 ${NE.goWord(p)} (${NE.W(p.place).n})</dt><dd>${NE.sameRegion(l, p) ? `약 ${NE.trip(l, p)}분` : '다른 지역'}</dd></div>
      <div><dt>${l.st}까지</dt><dd>도보 ${l.walk}분</dd></div>
      <div><dt>관리비</dt><dd>${l.fee}만</dd></div>
    </dl>
    <div class="ls-pop-btns">
      <a class="ne-btn main" href="${NE.detailUrl(l.id)}">매물 보기</a>
      <button class="ne-btn" data-add="${l.id}" aria-pressed="${on}">${on ? '담김' : '담기'}</button>
      <button class="ne-btn" data-like="${l.id}" aria-pressed="${lk}">${lk ? '찜함' : '찜'}</button>
    </div>`;
}

/* ---------- 지도 ---------- */
let kmap = null, overlays = [];
const useKakao = !!(window.kakao && kakao.maps);
function initMap() {
  if (!useKakao) {   // 키가 있는데 못 불러온 경우 (인터넷 · 도메인 등록 문제) → 대체 핀
    if (window.LS_KEY) $('lsLbl').textContent = '카카오맵을 불러오지 못해서 대략적인 위치로 보여 줘요 (카카오 개발자 사이트 → 플랫폼 → Web 에 주소 등록 확인)';
    return;
  }
  kakao.maps.load(() => {
    kmap = new kakao.maps.Map(mapEl, { center: new kakao.maps.LatLng(37.54, 126.98), level: 8 });
    { const [a, b, c, d] = BOX[F.reg]; kmap.setBounds(new kakao.maps.LatLngBounds(new kakao.maps.LatLng(a, c), new kakao.maps.LatLng(b, d))); }
    mapEl.classList.add('kakao');
    $('lsPins').hidden = true; $('lsLbl').hidden = true;   // 진짜 지도가 뜨면 대체 핀 · 안내 숨기기
    draw();
  });
}
function pinHtml(l, p) { return `<button class="ls-pin${sel === l.id ? ' on' : ''}" data-sel="${l.id}" aria-label="${l.dong} ${l.type} 매물">${l.dong.replace(/\d/g, '')} ${l.rent ? l.rent + '만' : NE.man(l.dep)}</button>`; }
function drawPins(ls, p) {
  const w = NE.W(p.place), showW = F.reg === '전국' || w.sido === F.reg;
  if (kmap) {   // 카카오맵 : CustomOverlay 로 가격 핀
    overlays.forEach(o => o.setMap(null));
    overlays = ls.map(l => new kakao.maps.CustomOverlay({ map: kmap, position: new kakao.maps.LatLng(l.lat, l.lng), content: pinHtml(l, p), yAnchor: 1.2 }));
    if (showW) overlays.push(new kakao.maps.CustomOverlay({ map: kmap, position: new kakao.maps.LatLng(w.lat, w.lng), content: `<span class="ls-pin work">${w.n}</span>`, yAnchor: 1.2 }));
    return;
  }
  // 키가 없을 때 : 지역 범위(BOX)를 % 로 바꿔서 대략적인 위치에 핀 (겹치면 아래로 비켜서)
  const [s0, n0, w0, e0] = BOX[F.reg], X = g => NE.lim((g - w0) / (e0 - w0) * 100, 0, 100), Y = a => NE.lim((n0 - a) / (n0 - s0) * 100, 0, 100), placed = [];
  if (F.reg === '전국') {   // 전국 : 지역마다 핀 하나 ('서울 매물 15개') → 누르면 그 지역으로
    const C = { 서울: [37.55, 126.98], 부산: [35.17, 129.07], 대구: [35.87, 128.60], 대전: [36.35, 127.38] };
    $('lsPins').innerHTML = NE.REGIONS.map(r => [r, ls.filter(l => l.sido === r).length]).filter(([, n]) => n)
      .map(([r, n]) => `<button class="ls-pin" data-reg="${r}" style="left:${X(C[r][1])}%;top:${Y(C[r][0])}%">${r} 매물 ${n}개</button>`).join('');
    return;
  }
  $('lsPins').innerHTML = ls.map(l => {
    let x = X(l.lng), y = Y(l.lat);
    for (let n = 0; n < 12 && placed.some(([a, b]) => Math.abs(a - x) < 12 && Math.abs(b - y) < 6); n++) y += 6;
    placed.push([x, y]);
    return pinHtml(l, p).replace('<button', `<button style="left:${x}%;top:${Math.min(y, 100)}%"`);
  }).join('') + (showW ? `<span class="ls-pin work" style="left:${X(w.lng)}%;top:${Y(w.lat)}%">${w.n}</span>` : '');
}

function draw() {
  const { p, sample } = NE.profile(), st = Store.get(), ls = filtered();
  if (sel && !ls.some(l => l.id === sel)) sel = null;
  side.innerHTML = sel ? pop(NE.L(sel), p, st) : `<div class="ls-head"><b>${F.reg} 매물 ${ls.length}개${F.q ? ` · ${F.q}` : ''}</b>
    <select id="lsSort" aria-label="정렬"><option value="cost"${F.sort === 'cost' ? ' selected' : ''}>비용 낮은 순</option><option value="trip"${F.sort === 'trip' ? ' selected' : ''}>${NE.goWord(p)} 짧은 순</option><option value="reg"${F.sort === 'reg' ? ' selected' : ''}>등기 점수 순</option></select></div>
    ${ls.length ? ls.map(l => card(l, p, st)).join('') : '<p class="ne-mute">조건에 맞는 매물이 없어요. 비용을 올리거나 필터를 풀어 보세요.</p>'}
    ${F.q ? '<button class="ne-link" data-clearq>전체 동네 보기</button>' : ''}`;
  drawPins(ls, p);
  if (kmap && sel) { const l = NE.L(sel); kmap.panTo(new kakao.maps.LatLng(l.lat, l.lng)); }
  document.querySelectorAll('[data-reg]').forEach(b => b.setAttribute('aria-pressed', b.dataset.reg === F.reg));
  $('lsTray').textContent = st.cmp.length ? `비교함 ${st.cmp.length}개 담김` : '담기를 누르면 비교함에 쌓여요';
  $('lsProf').innerHTML = `한 달 비용 · ${NE.goWord(p)} 시간은 ${sample ? '예시 프로필' : '내 생활 프로필'}(${NE.profLine(p)}) 기준이에요 · 다른 지역 매물은 교통비를 빼고 계산해요 · <a href="${URLS.cbase}">회사 · 학교 바꾸기</a>`;
}

/* ---------- 이벤트 ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-sel],[data-unsel],[data-add],[data-like],[data-reg],[data-kind],[data-type],[data-clearq]');
  if (!t) return;
  if (t.dataset.sel) sel = +t.dataset.sel;
  else if (t.hasAttribute('data-unsel')) sel = null;
  else if (t.dataset.add) {
    const id = +t.dataset.add, st = Store.get();
    if (!st.cmp.includes(id) && st.cmp.length >= 3) { $('lsTray').textContent = '비교함은 3개까지예요. 하나를 빼고 담아 주세요'; return; }
    Store.update(s => Store.toggle(s.cmp, id));
  } else if (t.dataset.like) Store.update(s => Store.toggle(s.likes, +t.dataset.like));
  else if (t.dataset.reg) { F.reg = t.dataset.reg; sel = null; if (kmap) { const [a, b, c, d] = BOX[F.reg]; kmap.setBounds(new kakao.maps.LatLngBounds(new kakao.maps.LatLng(a, c), new kakao.maps.LatLng(b, d))); } }
  else if (t.dataset.kind) { F.kind = t.dataset.kind; document.querySelectorAll('[data-kind]').forEach(b => b.setAttribute('aria-pressed', b === t)); }
  else if (t.dataset.type) { F.type = t.dataset.type; document.querySelectorAll('[data-type]').forEach(b => b.setAttribute('aria-pressed', b === t)); }
  else if (t.hasAttribute('data-clearq')) F.q = '';
  draw();
});
$('lsMax').addEventListener('input', e => { F.max = +e.target.value; $('lsMaxOut').textContent = `${F.max}만 이하`; draw(); });
$('lsNear').addEventListener('change', e => { F.near = e.target.checked; draw(); });
document.addEventListener('change', e => { if (e.target.id === 'lsSort') { F.sort = e.target.value; draw(); } });
if (F.q) { $('lsMax').value = 100; $('lsMaxOut').textContent = '100만 이하'; F.max = 100; }

initMap();
draw();
})();
