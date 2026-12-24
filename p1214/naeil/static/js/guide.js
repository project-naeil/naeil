/* =====================================================================
   내일의 집 - [📘 자취 가이드] static/js/guide.js
   ---------------------------------------------------------------------
   집 구하기 체크리스트 (checklist.html #gcBox) : 3단계 × 4개 + 지원 · 피해 대처, 체크한 내용은 Store.checks 에 저장
   전세 자가진단 (selfcheck.html #scBox)  : 보증금 · 시세 · 근저당 + 등기부 질문 4개 → 양호 / 주의 / 위험
   ★ 수정 포인트
     - 체크 항목 : STAGES  ([키, 제목, 설명]) → 나중에 관리자 페이지에서 고치려면 모델로 옮기기
     - 위험 기준 : RISK (70% 주의 · 90% 위험은 화면 확인용 예시 → 공식 기준으로 바꾸기)
===================================================================== */
(() => {
const $ = id => document.getElementById(id);

/* ---------- 1. 집 구하기 체크리스트 ([수정 2026-12-24] PDF '집 보러 가기 체크리스트' : 3단계 × 4개 = 12개 + 지원 · 피해 대처) ---------- */
const STAGES = [
  { n: '집 보러 가기', d: '계약하기 전 확인할 집 상태와 주변 환경', it: [['v1', '낮과 밤에 동네를 둘러보기', '역에서 집까지 실제로 걸어보고 조명과 주변 환경을 확인합니다.'], ['v2', '수압·배수·채광·환기 확인', '수도와 창문을 직접 확인하고 하자 여부를 기록합니다.'], ['v3', '관리비 포함 항목 확인', '인터넷·수도·전기 등 별도 지출 항목을 물어봅니다.'], ['v4', '주변 생활시설 확인', '편의점, 세탁소, 교통수단 등 필요한 시설을 확인합니다.']] },
  { n: '계약 전 확인', d: '도장을 찍기 전에 서류와 상대방을 확인하는 단계', it: [['c1', '계약 당일 등기부 다시 떼기', '그사이 근저당이나 소유자가 바뀌지 않았는지 확인합니다.'], ['c2', '임대인 신분증과 소유자 일치', '대리인이면 위임장과 인감증명서를 함께 확인합니다.'], ['c3', '보증금은 임대인 명의 계좌로', '다른 사람 명의 계좌를 안내받으면 계약을 멈춥니다.'], ['c4', '하자 수리 특약 넣기', '집을 볼 때 기록한 하자를 특약에 적습니다.']] },
  { n: '입주 준비', d: '이사 당일과 첫 주에 끝내야 할 일', it: [['m1', '전입신고와 확정일자', '대항력은 전입신고 다음 날부터 생기므로 잔금 당일 바로 신청합니다.'], ['m2', '전세보증금 반환보증 확인', 'HUG·SGI·HF 상품 중 가입할 수 있는 곳을 확인합니다.'], ['m3', '입주 상태 사진 남기기', '벽지·바닥·옵션 상태를 날짜가 보이게 찍어 둡니다.'], ['m4', '도어락 비밀번호 바꾸기', '이전 세입자가 알던 번호를 새 번호로 바꿉니다.']] },
];
const HELP = [['청년 지원', '월세 지원, 전월세 보증금 대출, 공공임대를 공식 사이트로 연결해요.', 'youth', '지원 제도 보기'], ['전세 자가진단', '보증금, 시세, 근저당을 넣으면 위험 신호를 알려 드려요.', 'selfcheck', '자가진단 하기'], ['피해 대처', '보증금을 돌려받지 못할 때 해야 할 일을 순서대로 안내해요.', 'damage', '대처 순서 보기']];
const gc = $('gcBox');
if (gc) {
  let stage = 0;
  const all = STAGES.flatMap(s => s.it), tabs = [...STAGES.map(s => s.n), '청년 지원·피해 대처'];
  function draw() {
    const ck = Store.get().checks, done = all.filter(i => ck[i[0]]).length, st = STAGES[stage], n = st ? st.it.filter(x => ck[x[0]]).length : 0;
    gc.innerHTML = `<div class="gc-tabs" role="group" aria-label="단계">${tabs.map((t, i) => `<button type="button" data-stage="${i}" aria-pressed="${stage === i}">${t}</button>`).join('')}</div>
    <div class="gc-grid"><div class="gc-main">
      ${st ? `<section class="ne-card"><div class="dt-h"><h2>${st.n}</h2><span class="ne-bd ${n === st.it.length ? 'ok' : 'soft'}" id="gcN">${n} / ${st.it.length}</span></div><p class="ne-mute">${st.d}</p>
        <div class="gc-list">${st.it.map(([k, t, d]) => `<label class="gc-item"><input type="checkbox" data-ck="${k}" ${ck[k] ? 'checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`).join('')}</div>
        <div class="gc-foot">${stage < 2 ? `<button type="button" class="ne-btn" data-stage="${stage + 1}">다음 : ${STAGES[stage + 1].n}</button>` : `<button type="button" class="ne-btn" data-stage="3">지원 제도도 확인하기</button>`}${done ? '<button type="button" class="ne-link" data-reset>체크 모두 지우기</button>' : ''}</div></section>`
      : `<section class="ne-card gc-help">${HELP.map(([t, d, u, b]) => `<div><div><h2>${t}</h2><p class="ne-mute">${d}</p></div><a class="ne-btn" href="${URLS[u]}">${b}</a></div>`).join('')}</section>`}
      <p class="gc-info">체크리스트는 일반적인 정보 확인용입니다. 계약 관련 실제 권리관계와 지원 자격은 별도로 확인해야 합니다.</p></div>
    <aside class="gc-side">
      <section class="ne-card"><h2>내 집 준비 현황</h2><div class="dt-h"><b class="gc-num">${done} / ${all.length}</b><span class="ne-mute">완료한 체크 항목</span></div><div class="ne-bar" role="progressbar" aria-label="완료한 체크 항목" aria-valuemin="0" aria-valuemax="${all.length}" aria-valuenow="${done}"><i style="width:${done / all.length * 100}%"></i></div><p class="ne-note">${done === all.length ? '모두 확인했어요. 새집에서 편안하게 지내세요.' : '체크한 항목은 이 브라우저에 저장돼요.'}</p></section>
      <section class="ne-card"><span class="ne-bd soft">제휴 서비스 · 광고</span><h2>입주 준비 비용 줄이기</h2><p class="ne-mute">이사·입주청소·인터넷 설치 견적을 비교하고 원하는 업체를 선택하세요.</p><button type="button" class="ne-btn soft" data-partner="move">제휴 견적 비교 체험</button><p class="ne-note">실제 신청·결제는 되지 않아요</p></section>
      <section class="ne-card"><span class="ne-bd ok">선택형 유료 서비스</span><h2>매물 안심 리포트</h2><p class="ne-mute">비용, 주변 환경, 계약 전 확인 항목을 한 문서로 저장하는 프리미엄 기능입니다.</p><button type="button" class="ne-btn" data-partner="safe">리포트 상품 확인</button></section>
    </aside></div>`;
  }
  gc.addEventListener('click', e => {
    const t = e.target.closest('[data-stage],[data-reset]'); if (!t) return;
    if (t.dataset.stage) stage = +t.dataset.stage; else Store.update(s => { s.checks = {}; });
    draw(); gc.querySelector(`.gc-tabs [data-stage="${stage}"]`).focus();
  });
  gc.addEventListener('change', e => { const k = e.target.dataset.ck; if (k) { Store.update(s => { s.checks[k] = e.target.checked; }); draw(); gc.querySelector(`[data-ck="${k}"]`).focus(); } });
  draw();
}

/* ---------- 2. 전세 자가진단 ---------- */
const RISK = { warn: 70, bad: 90 };
const sc = $('scBox');
if (sc) {
  const yn = { owner: 'y', bad: 'n', recent: 'n', ins: 'y' };
  sc.addEventListener('click', e => {
    const b = e.target.closest('[data-yn]'); if (!b) return;
    yn[b.dataset.yn] = b.dataset.v;
    b.parentElement.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    calc();
  });
  sc.addEventListener('input', calc);
  function calc() {
    const dep = +$('scDep').value, mkt = +$('scMkt').value, mort = +$('scMort').value, err = $('scErr'), res = $('scRes');
    if (!(mkt > 0) || dep < 0 || mort < 0 || $('scDep').value === '' || $('scMort').value === '') { err.textContent = '금액을 모두 0 이상으로, 시세는 0보다 크게 입력하세요'; res.innerHTML = ''; return; }
    err.textContent = '';
    const r1 = Math.round(dep / mkt * 100), r2 = Math.round((dep + mort) / mkt * 100);
    const flags = (yn.owner === 'n') + (yn.bad === 'y') + (yn.recent === 'y') + (yn.ins === 'n');
    const [lv, cls, msg] = flags || r2 >= RISK.bad ? ['위험', 'bad', flags ? '등기부에서 위험 신호가 확인돼요. 계약 전에 전문가 상담을 받아 보세요.' : '근저당과 보증금이 시세에 거의 다다라요. 경매가 되면 보증금을 다 돌려받기 어려울 수 있어요.']
      : r2 >= RISK.warn ? ['주의', 'warn', '시세가 떨어지면 위험해질 수 있어요. 반환보증 가입을 꼭 확인하세요.'] : ['양호', 'ok', '큰 위험 신호는 없어요. 계약 당일 등기부를 한 번 더 떼 보세요.'];
    res.innerHTML = `<h2>진단 결과</h2><div class="sc-res"><span class="ne-bd big ${cls}">${lv}</span><div><p>전세가율 <b>${r1}%</b> · (근저당 + 보증금) ÷ 시세 <b>${r2}%</b></p><p class="ne-mute">${msg}</p></div></div>
      <div class="ne-bar ${cls}"><i style="width:${Math.min(r2, 100)}%"></i></div>${flags ? `<p><a href="${URLS.damage}">문제가 생겼을 때 대처 방법 보기 →</a></p>` : ''}`;
  }
  calc();
}
})();
