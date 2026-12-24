/* =====================================================================
   내일의 집 - [🏠 청약주택] static/js/apply.js   [추가 2026-12-24]
   ---------------------------------------------------------------------
   목록 (find/templates/apply.html)  : 유형 · 지역 · 검색 → 공고 카드, 나에게 맞는 청약 찾기, 절약 비교
   상세 (apply_detail.html)          : 동네 점수 · 반경 500m 시설
   데이터 : /find/api/apply/ (find/apply.py) · static/json/apply_save.json (load_home 이 만듦)
   ★ 수정 포인트 - 추천 규칙 : fit()      - 한 번에 보이는 카드 수 : N
===================================================================== */
(() => {
if (!window.DR) return;
const { DONGS, findDong, esc, ok, PARAM } = window.DR, $ = id => document.getElementById(id);

/* ---------- 동네 점수 : 안전 · 생활편의 · 교통 ---------- */
const SC = [['safe', '안전', 'M10 2l6.5 2.4v4.8c0 4-2.7 7.2-6.5 8.8-3.800-1.600-6.500-4.800-6.500-8.800V4.400zM7 10l2.200 2.200L13.200 8'], ['conv', '생활편의', 'M3 8.500 4.300 3.500h11.400L17 8.500M4.500 9v7.500h11V9M3 8.500a2.300 2.300 0 0 0 4.600 0 2.300 2.300 0 0 0 4.700 0 2.300 2.300 0 0 0 4.700 0'], ['commute', '교통', 'M5 3.500h10a1.500 1.500 0 0 1 1.500 1.500v9H3.500V5A1.500 1.500 0 0 1 5 3.500zM3.500 10h13M5.500 14v2.500M14.500 14v2.500M6.500 12h.01M13.500 12h.01']];
function scores(s) {      // 행정동을 알면 그 동 점수, 시군구까지만 알면 시군구 평균
  if (!s) return null;
  if (s.dong) { const d = findDong(s.gu, s.dong, s.sido); return d && { s: SC.map(([k]) => d.s[k]), at: `${s.gu} ${s.dong}` }; }
  const ds = DONGS.filter(d => d.sido === s.sido && d.gu === s.gu); if (!ds.length) return null;
  return { s: SC.map(([k]) => { const v = ds.map(d => d.s[k]).filter(ok); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; }), at: `${s.gu} 평균` };
}
const scoreHtml = s => { const r = scores(s); return `<ul class="ap-score" aria-label="동네 점수">${SC.map(([, t, p], i) => `<li><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="${p}" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>${t} <b>${r && ok(r.s[i]) ? r.s[i] + '점' : '-'}</b></li>`).join('')}${r ? `<li class="at">${esc(r.at)}</li>` : ''}</ul>`; };

/* ---------- 찜 (이 브라우저에 저장) ---------- */
const liked = id => Store.get().applies.includes(id);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-apply-like]'); if (!b) return;
  Store.update(s => Store.toggle(s.applies, b.dataset.applyLike)); paintLikes();
});
const paintLikes = () => document.querySelectorAll('[data-apply-like]').forEach(b => { const on = liked(b.dataset.applyLike); b.setAttribute('aria-pressed', on); if (b.classList.contains('ne-btn')) b.textContent = on ? '찜했어요' : '찜하기'; });
const HEART = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7.500-4.600-7.500-10A4.300 4.300 0 0 1 12 7.300 4.300 4.300 0 0 1 19.500 10c0 5.400-7.500 10-7.500 10z" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/></svg>';

const url = (x, hash = '') => `${URLS.apply}${x.id.split('/').map(encodeURIComponent).join('/')}/${hash}`;
const WHO = { youth: '청년', student: '대학생', couple: '신혼부부', senior: '고령자', low: '저소득층' };
function card(x, why) {
  const who = Object.keys(WHO).filter(k => x.who[k]).map(k => WHO[k]);
  const facts = [x.homes && `${x.st === 'place' ? '' : '공급 '}${x.homes.toLocaleString()}세대`, x.area && `전용 ${x.area}`, who.length && who.join(' · ')].filter(Boolean);
  const cost = x.price ? `분양가 ${x.price}` : [x.dep && `보증금 ${x.dep}`, x.rent && `월 ${x.rent}`].filter(Boolean).join(' · ');
  return `<li class="ne-card ap-card">
    <a class="ap-photo" href="${url(x)}" tabindex="-1" aria-hidden="true"><img src="${URLS.img}${x.photo}.webp" alt="" width="397" height="263" loading="lazy"><small>AI 예시 이미지</small></a>
    <div class="ap-body">
      <p class="ne-badges"><span class="ap-st ${x.st}">${esc(x.stText)}</span><span class="ne-bd soft">${esc(x.type)}</span>${x.agency ? `<span class="ne-bd soft">${esc(x.agency)}</span>` : ''}</p>
      <h3><a href="${url(x)}">${esc(x.title)}</a></h3>
      <p class="ap-where">${esc(x.where)}</p>
      ${facts.length ? `<p class="ap-facts">${facts.map(t => `<span>${esc(t)}</span>`).join('')}</p>` : ''}
      ${cost ? `<p class="ap-cost">${esc(cost)}</p>` : ''}
      ${why && why.length ? `<p class="ne-badges">${why.map(t => `<span class="ne-bd ok">${t}</span>`).join('')}</p>` : ''}
    </div>
    ${x.st === 'place' ? '' : `<button type="button" class="ap-like" data-apply-like="${esc(x.id)}" aria-pressed="${liked(x.id)}" aria-label="${esc(x.title)} 찜하기">${HEART}</button>`}
    <div class="ap-foot">${scoreHtml(x.spot)}<div class="ap-go">${x.st === 'place' ? '' : `<a class="ne-btn" href="${url(x, '#eligible')}">신청자격 확인</a>`}<a class="ne-btn main" href="${url(x)}">상세정보 보기</a></div></div></li>`;
}

/* ---------- 목록 ---------- */
if ($('apCards')) {
  const N = 6, F = { view: 'open', group: '', sido: '', q: '' };
  const SUB = { open: '지금 신청할 수 있거나 곧 접수를 시작하는 공고예요. 청년 · 대학생 대상을 먼저 보여 드려요.', past: '접수가 끝난 공고예요. 다음 모집을 준비할 때 조건을 참고하세요.', place: '이미 지어진 공공임대 단지예요. 빈 집이 나오면 예비입주자를 모집해요.' };
  let all = [], page = 1, shown = N, my = null, seq = 0;    // my : '나에게 맞는 청약 찾기' 답
  const api = p => fetch(`${URLS.applyApi}?${new URLSearchParams(p)}`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); });

  // 추천 규칙 : null = 맞지 않음, 아니면 이유 목록 (공고 자료에 적힌 대상 · 지역 · 월임대료만 봄)
  function fit(x) {
    const w = x.who, why = [], only = ['couple', 'senior', 'low'].some(k => w[k]);      // 신혼 · 고령 · 저소득 대상이라고 적힌 공고
    if (my.sido && x.sido !== my.sido) return null;
    if (my.own && w.homeless && !x.extra.includes('유주택자')) return null;
    if (my.who === 'student' && w.student) why.push('대학생 대상'); else if (w.youth) why.push('청년 대상'); else if (only) return null; else if (w.student) return null;
    if (my.pay && x.rentMin != null) { const top = (my.pay >= 999 ? 400 : my.pay) * .3; if (x.rentMin > top) return null; why.push('월임대료가 소득의 30% 이하'); }
    if (my.sido) why.push('희망 지역');
    return why;
  }
  const local = () => all.filter(x => (!F.group || x.group === F.group) && (!F.sido || x.sido === F.sido) && F.q.split(/\s+/).every(w => (x.title + x.where + x.agency).includes(w)))
    .map(x => ({ x, why: my ? fit(x) : [] })).filter(o => o.why).sort((a, b) => my ? b.why.length - a.why.length : 0);
  function draw() {
    const open = F.view === 'open', ls = open ? local() : all.map(x => ({ x, why: [] })), total = open ? ls.length : draw.total, vis = open ? ls.slice(0, shown) : ls;
    $('apSub').textContent = SUB[F.view];
    document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === F.view));
    document.querySelectorAll('[data-group]').forEach(b => b.setAttribute('aria-pressed', b.dataset.group === F.group));
    $('apFit').hidden = !(my && open);
    if (my && open) $('apFit').innerHTML = `내 조건에 맞는 공고 <b>${total}건</b>이에요 <button type="button" class="ne-link" data-clear>추천 조건 지우기</button>`;
    $('apCards').innerHTML = vis.map(o => card(o.x, o.why)).join('') || `<li class="ne-card ne-empty"><h2>조건에 맞는 ${F.view === 'place' ? '단지' : '공고'}가 없어요</h2><p>${F.view === 'open' ? '지역을 전국으로 넓히거나, 공공임대 단지에서 다음 모집을 기다릴 곳을 찾아 보세요.' : '지역이나 유형을 바꿔 보세요.'}</p><button type="button" class="ne-btn" data-clear>조건 지우기</button></li>`;
    $('apMore').hidden = vis.length >= total; $('apMore').textContent = `더 보기 (${vis.length} / ${total.toLocaleString()})`;
  }
  async function load(more) {
    const n = ++seq;
    if (F.view === 'open' && all.length && all.view === 'open') return draw();
    page = more ? page + 1 : 1;
    try {
      const r = await api(F.view === 'open' ? { view: 'open' } : { ...F, page });
      if (n !== seq) return;                       // 그사이 다른 조건을 눌렀으면 버림
      all = more ? [...all, ...r.items] : r.items; all.view = F.view; draw.total = r.total; draw();
    } catch (e) { if (n === seq) $('apCards').innerHTML = '<li class="ne-card ne-empty"><h2>공고를 불러오지 못했어요</h2><p>잠시 뒤 새로고침해 주세요.</p></li>'; }
  }
  const go = o => { Object.assign(F, o); shown = N; load(); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-view],[data-group],[data-clear]'); if (!b) return;
    if (b.dataset.view) return go({ view: b.dataset.view });
    if ('group' in b.dataset) return go({ group: b.dataset.group });
    my = null; $('apSido').value = $('apQ').value = ''; go({ group: '', sido: '', q: '' });
  });
  $('apMore').onclick = () => { if (F.view === 'open') { shown += N; draw(); } else load(true); };
  $('apSido').onchange = e => go({ sido: e.target.value });
  let wait; $('apQ').oninput = e => { clearTimeout(wait); wait = setTimeout(() => go({ q: e.target.value.trim() }), 250); };
  $('apForm').onsubmit = e => { e.preventDefault(); go({ q: $('apQ').value.trim() }); };

  /* 나에게 맞는 청약 찾기 */
  const form = $('apMatch'), who = (Store.get().prof || {}).who;
  if (who) form.elements.who.value = who;                   // 생활맞춤에서 고른 직장인 · 대학생
  form.addEventListener('submit', e => {
    e.preventDefault(); const d = new FormData(form);
    my = { age: d.get('age'), who: d.get('who'), own: d.get('own'), pay: +d.get('pay'), sido: d.get('sido') };
    $('apSido').value = $('apQ').value = ''; go({ view: 'open', group: '', sido: '', q: '' }); $('apList').scrollIntoView({ behavior: 'smooth' });
  });

  /* 얼마나 절약할 수 있을까요 : 실거래 원룸 월세 ↔ 공공임대 월임대료 (둘 다 40㎡ 이하 중간값) */
  let save = {};
  function drawSave() {
    const s = form.elements.sido, v = save[s.value || '전국'], at = s.value ? s.selectedOptions[0].text : '전국';
    if (!v || !v.rent || !v.pub) { $('apSave').innerHTML = `<p class="ne-mute">${esc(at)}은 비교할 자료가 아직 없어요</p>`; return; }
    const m = v.rent - v.pub, w = x => Math.round(x / Math.max(v.rent, v.pub) * 100);
    $('apSave').innerHTML = `<p class="ap-big">${esc(at)} 월세 <b>${v.rent}만원</b> 대신 <b>${v.pub}만원</b></p>
      <dl class="ap-bars"><div><dt>일반 원룸</dt><dd><i style="width:${w(v.rent)}%"></i><b>${v.rent}만원</b></dd></div><div class="on"><dt>공공임대</dt><dd><i style="width:${w(v.pub)}%"></i><b>${v.pub}만원</b></dd></div></dl>
      <div class="ap-diff"><div><span>월 절약금액</span><b>${m}만원</b></div><div><span>연간 절약금액</span><b>${m * 12}만원</b></div></div>
      <p class="ne-note">40㎡ 이하 중간값이에요. 보증금은 일반 원룸 ${v.dep.toLocaleString()}만원, 공공임대 ${v.pubDep.toLocaleString()}만원으로 달라요. 최근 1년 월세 실거래 ${v.n.toLocaleString()}건과 공공임대 주택형 ${v.pubN.toLocaleString()}개를 비교했어요.</p>`;
  }
  form.elements.sido.addEventListener('change', drawSave);
  fetch(`${URLS.geo}apply_save.json`).then(r => r.json()).then(j => { save = j; drawSave(); }).catch(drawSave);

  if ([...$('apSido').options].some(o => o.value && o.value === PARAM.get('sido'))) { F.sido = $('apSido').value = PARAM.get('sido'); form.elements.sido.value = F.sido; }
  load();
}

/* ---------- 상세 : 위치별 동네 점수 + 반경 500m 시설 ---------- */
if ($('apPlaces')) {
  const ps = JSON.parse($('apPlaceData').textContent), seen = new Set();
  const ls = ps.filter(p => { const k = p.address || p.name; return !seen.has(k) && seen.add(k); }).slice(0, 12);
  $('apPlaces').innerHTML = ls.map((p, i) => `<div class="ap-place"><b>${esc(p.address || p.name)}</b>${scoreHtml(p.spot)}<p class="ne-mute" id="apNear${i}">${p.exact ? '주변 시설을 찾고 있어요' : '정확한 주소가 공개되지 않아 주변 시설은 보여 드리지 않아요'}</p></div>`).join('') || '<p class="ne-mute">위치 자료가 없어요. 공고문에서 확인하세요.</p>';
  const m = v => v == null ? '2km 안에 없음' : `${v.toLocaleString()}m`;
  ls.forEach((p, i) => p.exact && fetch(`${URLS.nearby}?lat=${p.lat}&lng=${p.lng}&r=500`).then(r => r.json()).then(({ db_empty, kinds: k }) => {
    $(`apNear${i}`).innerHTML = db_empty ? '주변 시설 자료를 준비하고 있어요' : `지하철역 ${m(k.station.nearest)} · 지구대 · 경찰서 ${m(k.police.nearest)} <br>반경 500m : 버스정류장 ${k.bus.places}곳 · CCTV ${k.cctv.count.toLocaleString()}대 · 편의점 ${k.conv.places}곳 · 세탁소 ${k.laundry.places}곳 · 약국 ${k.pharmacy.places}곳 · 카페 ${k.cafe.places}곳`;
  }).catch(() => { $(`apNear${i}`).textContent = '주변 시설을 불러오지 못했어요'; }));
  paintLikes();
}

/* ---------- 찜 목록 페이지 : 찜한 청약 ---------- */
if ($('wsApplies')) {
  const ids = Store.get().applies;
  if (ids.length) fetch(`${URLS.applyApi}?${new URLSearchParams({ ids: ids.join(',') })}`).then(r => r.json()).then(r => { $('wsApplies').innerHTML = `<h2>찜한 청약</h2><ul class="ap-cards">${r.items.map(x => card(x)).join('')}</ul>`; });
}
})();
