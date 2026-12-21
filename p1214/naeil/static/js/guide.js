/* =====================================================================
   내일의 집 - [📘 자취 가이드] static/js/guide.js
   ---------------------------------------------------------------------
   계약·입주 체크 (checklist.html #gcBox) : 4단계 체크리스트, 체크한 내용은 Store.checks 에 저장
   전세 자가진단 (selfcheck.html #scBox)  : 보증금 · 시세 · 근저당 + 등기부 질문 4개 → 양호 / 주의 / 위험
   ★ 수정 포인트
     - 체크 항목 : STAGES  ([키, 제목, 설명, 필수/권장]) → 나중에 관리자 페이지에서 고치려면 모델로 옮기기
     - 위험 기준 : RISK (70% 주의 · 90% 위험은 화면 확인용 예시 → 공식 기준으로 바꾸기)
===================================================================== */
(() => {
const $ = id => document.getElementById(id);

/* ---------- 1. 계약·입주 체크 ---------- */
const STAGES = [
  { n: '집 보기 전', it: [['s1a', '등기 분석 점수 확인', '매물 상세의 등기부 사전 분석에서 위험 신호가 없는지 봐요', '필수'], ['s1b', '시세 대비 가격', '같은 동 평균보다 지나치게 싸면 이유를 물어보세요', '필수'], ['s1c', '반지하 · 침수 위험', '층 정보와 침수 이력이 있는 지역인지 확인해요', '필수'], ['s1d', '관리비 포함 항목', '수도, 인터넷, 청소비 중 무엇이 포함인지 물어봐요', '권장']] },
  { n: '현장 체크', it: [['s2a', '수압 · 온수', '변기 물을 내리면서 세면대와 샤워기를 같이 틀어 보세요', '필수'], ['s2b', '곰팡이 · 결로', '창틀, 붙박이장 뒤, 욕실 천장을 확인해요', '필수'], ['s2c', '방음 · 소음', '창문을 닫고 저녁에 한 번 더 들어 보세요', '필수'], ['s2d', '보안', '공동현관 잠금, 도어락, 저층이면 방범창', '필수'], ['s2e', '채광 · 환기', '낮에 방문해서 해가 드는지 봐요', '권장'], ['s2f', '옵션 작동', '에어컨, 세탁기, 보일러를 직접 켜 봐요', '권장'], ['s2g', '하자 사진 남기기', '벽지 얼룩, 바닥 흠집을 날짜가 보이게 찍어 둬요', '권장']] },
  { n: '계약할 때', it: [['s3a', '계약 당일 등기부 다시 떼기', '그사이 근저당이나 소유자가 바뀌지 않았는지 봐요', '필수'], ['s3b', '임대인 신분증과 소유자 일치', '대리인이면 위임장과 인감증명서를 확인해요', '필수'], ['s3c', '보증금은 임대인 명의 계좌로', '다른 사람 명의 계좌라면 계약을 멈춰요', '필수'], ['s3d', '하자 수리 특약 넣기', '현장에서 찍은 하자를 특약에 적어요', '권장']] },
  { n: '입주 당일', it: [['s4a', '전입신고 + 확정일자', '대항력은 전입신고 다음 날부터 생겨서 잔금 당일 바로 해요', '필수'], ['s4b', '전세보증금 반환보증 가입', 'HUG · SGI · HF 상품 중 가입 가능한 곳을 확인해요', '필수'], ['s4c', '도어락 비밀번호 바꾸기', '이전 세입자가 알던 번호를 바꿔요', '권장']] },
];
const gc = $('gcBox');
if (gc) {
  let stage = 0;
  const all = STAGES.flatMap(s => s.it);
  function draw() {
    const ck = Store.get().checks, done = all.filter(i => ck[i[0]]).length, st = STAGES[stage];
    gc.innerHTML = `<div class="ne-card"><div class="dt-h"><b>전체 진행</b><span>${done} / ${all.length}</span></div><div class="ne-bar"><i style="width:${Math.round(done / all.length * 100)}%"></i></div></div>
      <div class="ne-tabs" role="group" aria-label="단계">${STAGES.map((s, i) => `<button class="ne-chip" data-stage="${i}" aria-pressed="${stage === i}">${i + 1} ${s.n} · ${s.it.filter(x => ck[x[0]]).length}/${s.it.length}</button>`).join('')}</div>
      <section class="ne-card"><h2>${stage + 1}. ${st.n}</h2>${st.it.map(([k, t, d, lv]) => `<label class="gc-item"><input type="checkbox" data-ck="${k}" ${ck[k] ? 'checked' : ''}><span><b>${t}</b><small>${d}</small></span><em class="ne-bd ${lv === '필수' ? 'bad' : 'soft'}">${lv}</em></label>`).join('')}</section>
      <div class="ws-btns">${stage > 0 ? `<button class="ne-btn" data-stage="${stage - 1}">이전 단계</button>` : ''}${stage < 3 ? `<button class="ne-btn main" data-stage="${stage + 1}">다음 단계</button>` : `<a class="ne-btn main" href="${URLS.selfcheck}">전세라면 자가진단도 해 보세요</a>`}<button class="ne-btn" data-reset>처음부터 다시</button></div>`;
  }
  gc.addEventListener('click', e => {
    const t = e.target.closest('[data-stage],[data-reset]'); if (!t) return;
    if (t.dataset.stage) stage = +t.dataset.stage; else Store.update(s => { s.checks = {}; });
    draw();
  });
  gc.addEventListener('change', e => { const k = e.target.dataset.ck; if (k) { Store.update(s => { s.checks[k] = e.target.checked; }); draw(); } });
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
