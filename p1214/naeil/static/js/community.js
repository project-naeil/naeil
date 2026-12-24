/* =====================================================================
   내일의 집 - [💬 커뮤니티] static/js/community.js
   ---------------------------------------------------------------------
   자취생 공구 (groupbuy.html #gbBox) : 참여하기 → Store.gb 에 저장 (이 브라우저에만)
   우리동네 소식 (story.html 오른쪽 #nwBox) : 월을 고르면 그 달 소식 · [수정] 따로 있던 소식 페이지를 동네 이야기 안으로 합침
   학교 · 회사 글 (board.html #bdBox) : [추가] 기준점(대학 · 업무지구)별 방 · 글쓰기는 Store.bposts 에 저장 (이 브라우저에만)
   글 · 공구 · 소식은 DB 에서 꺼냄 (community/models.py) · 넣는 곳 : 관리자 페이지 /admin/
   ※ 동네 이야기(story.html)는 예전 동네커뮤니티 그대로 static/js/find.js 가 그림
===================================================================== */
(() => {
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

const DATA = id => { const e = $(id); return e ? JSON.parse(e.textContent) : null; };   // views.py 가 json_script 로 넘긴 DB 값
const GB = DATA('gbData') || [];
const gb = $('gbBox');
if (gb) {
  const draw = () => {
    const st = Store.get();
    gb.innerHTML = !GB.length ? '<div class="ne-card ne-empty"><h2>진행 중인 공구가 없어요</h2><p>새 공구가 열리면 여기에 보여 드려요.</p></div>' : `<div class="ws-grid">${GB.map(g => {
      const j = !!st.gb[g.id], n = g.have + (j ? 1 : 0);
      return `<section class="ne-card"><h3>${esc(g.t)}</h3><p class="ne-mute">${esc(g.place)} · ${g.price} · ${g.end} 마감</p>
        <div class="ne-bar"><i style="width:${Math.min(100, Math.round(n / g.need * 100))}%"></i></div>
        <div class="dt-h"><span>${n} / ${g.need}명${n >= g.need ? ' · 모집 완료' : ''}</span><button class="ne-btn${j ? '' : ' main'}" data-join="${g.id}" aria-pressed="${j}">${j ? '참여 취소' : '참여하기'}</button></div></section>`;
    }).join('')}</div>`;
  };
  gb.addEventListener('click', e => { const b = e.target.closest('[data-join]'); if (b) { Store.update(s => { s.gb[b.dataset.join] = !s.gb[b.dataset.join]; }); draw(); } });
  draw();
}

const NEWS = DATA('nwData') || {};
const nw = $('nwBox');
if (nw && !Object.keys(NEWS).length) nw.innerHTML = '<p class="ne-mute">아직 등록된 소식이 없어요.</p>';
else if (nw) {
  let month = Object.keys(NEWS)[0];
  const draw = () => {
    nw.innerHTML = `<label class="nw-sel">월 선택 <select id="nwMonth">${Object.keys(NEWS).map(m => `<option ${m === month ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <div class="nw-list">${NEWS[month].map(([d, t]) => `<div class="nw-item"><span class="ne-bd soft">${esc(d)}</span><span>${esc(t)}</span></div>`).join('')}</div>`;
  };
  nw.addEventListener('change', e => { if (e.target.id === 'nwMonth') { month = e.target.value; draw(); } });
  draw();
}

/* ---------- 학교 · 회사 글 ---------- */
// 기준점 id : 글 제목들 (DB)
const BOARD = DATA('bdData') || {};
const bd = $('bdBox');
if (bd && window.NE) {
  const NE = window.NE;
  let room = NE.profile().p.place;   // 처음 방 = 내 회사 · 학교
  const draw = () => {
    const pl = NE.W(room), mine = Store.get().bposts.filter(x => x.place === room);
    bd.innerHTML = `${Object.entries(NE.WHO).map(([k, v]) => `<div class="bd-row"><b>${v}</b><div class="ne-tabs">${NE.PLACES.filter(w => w.type === k).map(w => `<button class="ne-chip" data-room="${w.id}" aria-pressed="${room === w.id}">${w.n}</button>`).join('')}</div></div>`).join('')}
      <section class="ne-card"><h2>${esc(pl.n)} ${pl.type === 'student' ? '자취방' : '직장인 방'}</h2>
        ${[...mine.map(x => [x.t, '나 · 방금']), ...(BOARD[room] || []).map(t => [t, ''])].map(([t, by]) => `<div class="nw-item"><b>${esc(t)}</b><span class="ne-mute">${by}</span></div>`).join('') || '<p class="ne-mute">아직 글이 없어요.</p>'}
      </section>
      <form class="ne-card" id="bdForm" novalidate><h2>${esc(pl.n)} 방에 글쓰기</h2>
        <label class="cm-search">제목<input type="text" id="bdT" maxlength="60" placeholder="예 : 이 근처 단기 계약 되는 곳 있나요?"></label>
        <div class="cm-btns"><button class="ne-btn main" type="submit">올리기</button><span class="c-bad" id="bdErr" aria-live="polite"></span></div>
      </form><p class="ne-note">직접 쓴 글은 이 브라우저에만 남아요</p>`;
  };
  bd.addEventListener('click', e => { const b = e.target.closest('[data-room]'); if (b) { room = b.dataset.room; draw(); } });
  bd.addEventListener('input', e => { if (e.target.id === 'bdT') $('bdErr').textContent = ''; });
  bd.addEventListener('submit', e => {
    e.preventDefault();
    const t = $('bdT').value.trim();
    if (!t) { $('bdErr').textContent = '제목을 입력하세요'; $('bdT').focus(); return; }
    Store.update(s => s.bposts.unshift({ place: room, t }));
    draw();
  });
  draw();
}
})();
