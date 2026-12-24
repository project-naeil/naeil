/* =====================================================================
   내일의 집 - [공통] static/js/partner.js  [추가 2026-12-24]
   ---------------------------------------------------------------------
   제휴 · 유료 서비스 안내 창 (매물 상세 '계약 전에 한 번 더' · 자취 가이드 오른쪽 카드)
     <button data-partner="visit">  처럼 data-partner 만 붙이면 누를 때 창이 열림
   ★ 지금은 화면 확인용 예시 : 신청 · 결제 · 개인정보 저장이 없음
     실제로 붙일 때는 INFO 의 내용 대신 신청 폼(views.py + 모델)으로 바꾸기
===================================================================== */
(() => {
const INFO = {
  visit: ['제휴', '이 매물 방문 예약', '등록 중개사무소에 원하는 시간으로 방문을 예약하는 서비스예요. 예약 수수료는 없어요.',
    [['1', '원하는 날짜와 시간을 두 개까지 골라요'], ['2', '중개사무소가 가능한 시간을 확정해요'], ['3', '방문 전날 집 보러 가기 체크리스트를 다시 보여 드려요']]],
  report: ['유료', '등기부 정밀 리포트 3,900원', '계약 직전 최신 등기부 · 건축물대장 · 전세가율을 전문가가 한 번 더 확인하는 서비스예요. 가격은 예시예요.',
    [['1', '소유자 · 근저당 · 압류 · 신탁 여부'], ['2', '건축물대장의 용도와 위반건축물 표시'], ['3', '근저당과 보증금을 더한 금액의 시세 대비 비율']]],
  move: ['제휴', '이사 · 입주청소 견적 한 번에', '방 크기와 이사 날짜를 넣으면 이사 · 청소 · 인터넷 설치 견적을 나란히 비교하는 서비스예요.',
    [['1', '원룸인지 투룸인지, 짐의 양을 골라요'], ['2', '업체 세 곳의 견적을 같은 조건으로 비교해요'], ['3', '마음에 드는 업체에만 연락처를 전달해요']]],
  safe: ['유료', '매물 안심 리포트', '한 달 비용, 주변 환경, 계약 전 확인 항목을 문서 하나로 저장하는 기능이에요.',
    [['1', '월세 · 관리비 · 교통비를 합친 한 달 비용'], ['2', '귀갓길 안전과 생활 편의시설'], ['3', '등기 사전 분석과 내가 체크한 항목']]],
};
let dlg;
document.addEventListener('click', e => {
  const b = e.target.closest('[data-partner]'); if (!b) return;
  const [tag, title, desc, steps] = INFO[b.dataset.partner] || []; if (!title) return;
  if (!dlg) {
    dlg = document.createElement('dialog'); dlg.className = 'pt-dlg'; document.body.appendChild(dlg);
    dlg.addEventListener('click', ev => { if (ev.target === dlg || ev.target.closest('[data-close]')) dlg.close(); });
  }
  dlg.setAttribute('aria-label', title);
  dlg.innerHTML = `<div><span class="ne-bd warn">${tag}</span><h2>${title}</h2><p>${desc}</p><ol>${steps.map(([n, t]) => `<li><b>${n}</b>${t}</li>`).join('')}</ol>
    <p class="pt-note">아직 준비 중인 예시 화면이에요. 실제 신청이나 결제는 되지 않아요.</p><button type="button" class="ne-btn deep" data-close>닫기</button></div>`;
  dlg.showModal();
});
})();
