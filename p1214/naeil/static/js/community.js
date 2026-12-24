/* =====================================================================
   내일의 집 - [💬 커뮤니티] static/js/community.js
   ---------------------------------------------------------------------
   자취생 공구 (groupbuy.html #gbBox) : 참여하기 → Store.gb 에 저장 (이 브라우저에만)
   우리동네 소식 (story.html 오른쪽 #nwBox) : 월을 고르면 그 달 소식 · [수정] 따로 있던 소식 페이지를 동네 이야기 안으로 합침
   학교 · 회사 글 (board.html #bdBox) : [추가] 기준점(대학 · 업무지구)별 방 · 글쓰기는 Store.bposts 에 저장 (이 브라우저에만)
   ★ 지금은 예시 데이터 (GB · NEWS) → 게시판처럼 모델을 만들면 board 앱의 Question 처럼 DB 에서 꺼내기
   ※ 동네 이야기(story.html)는 예전 동네커뮤니티 그대로 static/js/find.js 가 그림
===================================================================== */
(() => {
const $ = id => document.getElementById(id);

const GB = [
  { id: 'g1', t: '생수 2L 24병 나눠 사기', place: '신림역 2번 출구', need: 5, have: 3, price: '1인 4,200원', end: '12월 24일' },
  { id: 'g2', t: '휴지 30롤 반띵', place: '청룡동 주민센터 앞', need: 2, have: 1, price: '1인 9,900원', end: '12월 23일' },
  { id: 'g3', t: '김장김치 10kg 소분', place: '망원시장 입구', need: 6, have: 4, price: '1인 12,000원', end: '12월 27일' },
];
const gb = $('gbBox');
if (gb) {
  const draw = () => {
    const st = Store.get();
    gb.innerHTML = `<div class="ws-grid">${GB.map(g => {
      const j = !!st.gb[g.id], n = g.have + (j ? 1 : 0);
      return `<section class="ne-card"><h3>${g.t}</h3><p class="ne-mute">${g.place} · ${g.price} · ${g.end} 마감</p>
        <div class="ne-bar"><i style="width:${Math.min(100, Math.round(n / g.need * 100))}%"></i></div>
        <div class="dt-h"><span>${n} / ${g.need}명${n >= g.need ? ' · 모집 완료' : ''}</span><button class="ne-btn${j ? '' : ' main'}" data-join="${g.id}" aria-pressed="${j}">${j ? '참여 취소' : '참여하기'}</button></div></section>`;
    }).join('')}</div><p class="ne-note">예시 공구예요</p>`;
  };
  gb.addEventListener('click', e => { const b = e.target.closest('[data-join]'); if (b) { Store.update(s => { s.gb[b.dataset.join] = !s.gb[b.dataset.join]; }); draw(); } });
  draw();
}

const NEWS = {
  '2026-12': [['신림동', '신림역 주변 보안등 120개 LED로 교체 완료'], ['부전동', '서면역 지하상가 심야 안심 귀갓길 안내 시작'], ['둔산동', '공영주차장 거주자 우선 배정 신청 시작']],
  '2026-11': [['성수동', '성수역 3번 출구 에스컬레이터 공사 마무리'], ['회기동', '회기역 앞 안심귀갓길 표지 새로 설치'], ['공릉1동', '공릉동 도서관 평일 22시까지 연장 운영']],
};
const nw = $('nwBox');
if (nw) {
  let month = Object.keys(NEWS)[0];
  const draw = () => {
    nw.innerHTML = `<label class="nw-sel">월 선택 <select id="nwMonth">${Object.keys(NEWS).map(m => `<option ${m === month ? 'selected' : ''}>${m}</option>`).join('')}</select></label>
      <div class="nw-list">${NEWS[month].map(([d, t]) => `<div class="nw-item"><span class="ne-bd soft">${d}</span><span>${t}</span></div>`).join('')}</div><p class="ne-note">예시 소식이에요</p>`;
  };
  nw.addEventListener('change', e => { if (e.target.id === 'nwMonth') { month = e.target.value; draw(); } });
  draw();
}

/* ---------- 학교 · 회사 글 ---------- */
// 기준점 id : 예시 글 제목들 ★ 게시판 모델을 만들면 DB 에서 꺼내기
const BOARD = {
  gangnam: ['강남 출근인데 봉천 vs 신림 어디가 나아요?', '역삼 야근러, 막차 놓치면 택시비 얼마 나와요?', '2호선 출근길 덜 붐비는 시간대 공유해요'],
  yeouido: ['여의도 출근, 신길동 자취 후기', '9호선 급행 타기 좋은 동네 추천'], gwanghwamun: ['광화문 출근 혜화동 자취 어때요?'], pangyo: ['판교 출근, 서울 vs 성남 어디 살아요?'],
  guro: ['가산 출근인데 신림 괜찮을까요?'], magok: ['마곡 출근, 화곡동 원룸 후기'], seomyeon: ['서면 출근, 부전동 오피스텔 후기', '부산 지하철 막차 몇 시까지예요?'],
  daegu: ['동성로 출근인데 동인동 어때요?'], dunsan: ['둔산 출근, 궁동 vs 둔산동'],
  snu: ['서울대 근처 대학동 vs 봉천동', '셔틀 타기 좋은 동네 추천해요', '신입생 자취방 계약 시기 언제가 좋아요?'], yonsei: ['신촌 셰어하우스 살아 본 후기', '연대 근처 단기 계약 되는 곳'],
  korea: ['안암 원룸 월세 시세 공유해요', '고대 앞 밤길 어때요?'], khu: ['회기 반지하 주의하세요', '경희대 근처 공구 같이 해요'], pnu: ['장전동 원룸 첫 자취 후기', '부산대 앞 단기 계약 되는 곳'],
  pknu: ['대연동 자취 6개월 후기'], knu: ['경북대 근처 버스 통학 할 만해요?'], cnu: ['궁동 원룸 월세 시세', '충남대 도보 통학 되는 동네'],
};
const bd = $('bdBox');
if (bd && window.NE) {
  const NE = window.NE, esc = window.DR.esc;
  let room = NE.profile().p.place;   // 처음 방 = 내 회사 · 학교
  const draw = () => {
    const pl = NE.W(room), mine = Store.get().bposts.filter(x => x.place === room);
    bd.innerHTML = `${Object.entries(NE.WHO).map(([k, v]) => `<div class="bd-row"><b>${v}</b><div class="ne-tabs">${NE.PLACES.filter(w => w.type === k).map(w => `<button class="ne-chip" data-room="${w.id}" aria-pressed="${room === w.id}">${w.n}</button>`).join('')}</div></div>`).join('')}
      <section class="ne-card"><h2>${esc(pl.n)} ${pl.type === 'student' ? '자취방' : '직장인 방'}</h2>
        ${[...mine.map(x => [x.t, '나 · 방금']), ...(BOARD[room] || []).map(t => [t, '예시 글'])].map(([t, by]) => `<div class="nw-item"><b>${esc(t)}</b><span class="ne-mute">${by}</span></div>`).join('') || '<p class="ne-mute">아직 글이 없어요.</p>'}
      </section>
      <form class="ne-card" id="bdForm" novalidate><h2>${esc(pl.n)} 방에 글쓰기</h2>
        <label class="cm-search">제목<input type="text" id="bdT" maxlength="60" placeholder="예 : 이 근처 단기 계약 되는 곳 있나요?"></label>
        <div class="cm-btns"><button class="ne-btn main" type="submit">올리기</button><span class="c-bad" id="bdErr" aria-live="polite"></span></div>
      </form><p class="ne-note">예시 글이에요 · 직접 쓴 글은 이 브라우저에만 남아요</p>`;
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
