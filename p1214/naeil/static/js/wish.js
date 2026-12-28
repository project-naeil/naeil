/* =====================================================================
   내일의 집 - [♡ 찜 목록] static/js/wish.js
   ---------------------------------------------------------------------
   찜한 매물 (wish_likes.html #wsLikes) · 비교함 (wish_compare.html #wsCompare) · 비교 기록 (wish_history.html #wsHistory)
   값은 static/js/store.js 의 Store (브라우저 localStorage)
     likes : 찜한 매물 id  /  cmp : 비교함 id (최대 3개)  /  hist : [{ t: '2026-12-21 15:40', ids: [1, 3] }]
   비교함에 2개 이상 담긴 상태로 비교함 페이지를 열면 비교 기록에 자동으로 남음 (같은 묶음은 한 번만)
   ※ data.js → naeil.js 다음에 불러와야 함
===================================================================== */
(() => {
if (!window.NE) return;
const NE = window.NE, $ = id => document.getElementById(id), esc = window.DR.esc;
const now = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())} ${z(d.getHours())}:${z(d.getMinutes())}`; };
const empty = (msg) => `<div class="ne-card ne-empty"><p>${msg}</p><a class="ne-btn main" href="${URLS.listing}">매물 보러 가기</a></div>`;

/* ---------- 찜한 매물 ---------- */
const likesBox = $('wsLikes');
function drawLikes() {
  const { p } = NE.profile(), st = Store.get(), ls = st.likes.map(NE.L).filter(Boolean);
  likesBox.innerHTML = ls.length ? `<div class="ws-grid">${ls.map(l => {
    const on = st.cmp.includes(l.id);
    return `<section class="ne-card"><div class="dt-h"><h3>${l.src ? esc(l.title) : `${l.dong} ${l.type}`} · ${NE.price(l)}</h3>${NE.regBadge(l)}</div>
      <p class="ne-mute">${l.sido} ${NE.lCost(l, p) == null ? '' : ` · 한 달 약 ${Math.round(NE.lCost(l, p))}만`} · ${NE.tripTxt(l, p)} ${l.walk == null ? '' : ` · ${l.st} 도보 ${l.walk}분`}</p>
      <div class="ws-btns"><a class="ne-btn main" href="${NE.detailUrl(l.id)}">매물 보기</a><button class="ne-btn" data-add="${l.id}" aria-pressed="${on}">${on ? '비교함에서 빼기' : '비교함에 담기'}</button><button class="ne-btn" data-like="${l.id}">찜 해제</button></div></section>`;
  }).join('')}</div>` : empty('찜한 매물이 없어요. 맞춤매물에서 마음에 드는 매물을 찜해 보세요.');
}

/* ---------- 비교함 ---------- */
const cmpBox = $('wsCompare');
let tab = 'item';
function drawCompare() {
  const { p } = NE.profile(), st = Store.get(), ls = st.cmp.map(NE.L).filter(Boolean);
  if (!ls.length) { cmpBox.innerHTML = empty('비교함이 비어 있어요. 맞춤매물에서 "담기"를 눌러 보세요.'); return; }
  // 비교 기록 남기기 (2개 이상 · 같은 묶음이 바로 앞 기록과 다를 때만)
  if (ls.length >= 2) {
    const key = [...st.cmp].map(String).sort().join(), last = st.hist[0];
    if (!last || [...last.ids].map(String).sort().join() !== key) Store.update(s => s.hist.unshift({ t: now(), ids: [...s.cmp] }));
  }
  let h = `<div class="ne-tabs" role="group" aria-label="비교 기준">${[['item', '매물 비교'], ['dong', '동별 비교']].map(([k, v]) => `<button class="ne-chip" data-tab="${k}" aria-pressed="${tab === k}">${v}</button>`).join('')}</div>`;
  if (tab === 'item') {
    const rows = [['한 달 총비용', l => NE.lCost(l, p), 'min', v => Math.round(v) + '만'], ['보증금 (분양 · 매매는 집값)', l => l.dep, 'min', NE.man], [`편도 ${NE.goWord(p)}`, l => NE.sameRegion(l, p) ? NE.trip(l, p) : 999, 'min', v => v === 999 ? '다른 지역' : v + '분'],
      ['역까지 도보', l => l.walk, 'min', v => v + '분'], ['면적', l => l.area, 'max', v => v + '㎡'], ['등기 점수', l => NE.reg(l).s, 'max', v => v + '점']];
    const cs = ls.map(l => NE.lCost(l, p)), all = cs.every(v => v != null), mi = Math.min(...cs), mx = Math.max(...cs), best = ls[cs.indexOf(mi)];
    h += `<div class="ne-card"><div class="ne-scroll"><table class="ws-table"><thead><tr><th>항목</th>${ls.map(l => `<th><a href="${NE.detailUrl(l.id)}">${l.src ? esc(l.title) : `${l.dong} ${l.type}`}</a></th>`).join('')}</tr></thead><tbody>
      ${rows.map(([n, fn, b, fm]) => { const vs = ls.map(fn), has = vs.filter(v => v != null), t = b === 'min' ? Math.min(...has) : Math.max(...has); return `<tr><td>${n}</td>${vs.map(v => `<td class="${ls.length > 1 && v === t ? 'best' : ''}">${v == null ? '-' : fm(v)}</td>`).join('')}</tr>`; }).join('')}
      <tr><td></td>${ls.map(l => `<td><button class="ne-btn sm" data-add="${l.id}">빼기</button></td>`).join('')}</tr></tbody></table></div>
      ${ls.length > 1 && !all ? '' : ls.length > 1 ? `<p class="ws-sum"><b>${best.src ? esc(best.title) : `${best.dong} ${best.type}`}</b>${window.DR.josa(best.src ? best.title : best.type, '이', '가')} 한 달 ${Math.round(mx - mi)}만 원, 1년 ${Math.round((mx - mi) * 12)}만 원 덜 들어요.</p>` : '<p class="ne-note">매물을 하나 더 담으면 차이를 알려 드려요.</p>'}</div>`;
  } else {
    const ds = [...new Set(ls.map(l => l.d).filter(d => d && !d.avg))];
    const KS = [['safe', '안심 귀가'], ['conv', '슬세권'], ['commute', '교통'], ['afford', '가성비'], ['green', '숲세권']];
    h += `<div class="ws-grid">${ds.map(d => `<section class="ne-card"><h3>${NE.sidoOf(d)} ${d.gu} ${esc(d.dong)}</h3>
      <div class="ne-mets two"><div><span>종합 점수</span><b>${NE.nz(d.s.total, '점')}</b></div><div><span>월세 중간값</span><b>${d.m.monthly == null ? '-' : Math.round(d.m.monthly) + '만'}</b></div></div>
      ${KS.map(([k, n]) => `<div class="rs-bar"><span>${n}</span><div><i style="width:${d.s[k] || 0}%"></i></div><b>${NE.nz(d.s[k])}</b></div>`).join('')}
      <p class="ne-note">${d.pct.total ? `전국 상위 ${d.pct.total}% · 등급 ${d.grade.total}` : d.s.total == null ? '동네 점수를 준비하고 있어요' : ''}</p></section>`).join('')}</div>`;
  }
  cmpBox.innerHTML = h;
}

/* ---------- 비교 기록 ---------- */
const histBox = $('wsHistory');
function drawHistory() {
  const st = Store.get();
  histBox.innerHTML = st.hist.length ? `<div class="ne-card">${st.hist.map((x, i) => {
    const ls = x.ids.map(NE.L).filter(Boolean);
    return `<div class="ws-hist"><div><small class="ne-mute">${esc(x.t)}</small><b>${ls.map(l => l.src ? esc(l.title) : `${l.dong} ${l.type}`).join(' vs ')}</b></div>
      <span class="ws-btns"><button class="ne-btn" data-redo="${i}">다시 비교</button><button class="ne-btn" data-hdel="${i}">삭제</button></span></div>`;
  }).join('')}</div>` : empty('아직 비교 기록이 없어요. 비교함에 매물을 2개 이상 담고 비교해 보세요.');
}

const idOf = v => /^\d+$/.test(v) ? +v : v;     // 등록 매물은 숫자, 실거래 · 청약은 'deal-3' 같은 글자
const draw = () => { if (likesBox) drawLikes(); if (cmpBox) drawCompare(); if (histBox) drawHistory(); };
document.addEventListener('click', e => {
  const t = e.target.closest('[data-add],[data-like],[data-tab],[data-redo],[data-hdel]');
  if (!t) return;
  if (t.dataset.add) {
    const id = idOf(t.dataset.add), st = Store.get();
    if (!st.cmp.includes(id) && st.cmp.length >= 3) { alert('비교함은 3개까지예요. 비교함에서 하나를 빼 주세요.'); return; }
    Store.update(s => Store.toggle(s.cmp, id));
  } else if (t.dataset.like) Store.update(s => Store.toggle(s.likes, idOf(t.dataset.like)));
  else if (t.dataset.tab) tab = t.dataset.tab;
  else if (t.dataset.redo) { Store.update(s => { s.cmp = [...s.hist[+t.dataset.redo].ids]; }); location.href = URLS.compare; return; }
  else if (t.dataset.hdel) Store.update(s => s.hist.splice(+t.dataset.hdel, 1));
  draw();
});
draw();
})();
