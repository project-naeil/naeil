/* =====================================================================
   내일의 집 - [📄 ETC] static/js/etc.js
   데이터출처 페이지(etc/templates/data_source.html)의 '등급 기준표' · '점수 데이터 출처' 칸 채우기
   처음 naeil 프로젝트 static/js/read.js '2-5. 등급 체계 · 데이터 출처' 를 옮김
   ※ static/js/data.js 다음에 불러와야 함
   ★ 등급 기준(상위 몇 %) · 출처 목록 · 채점일은 data.js 의 GRADES · SOURCES · SCORED_AT 에서 바꾸기
===================================================================== */
(() => {
if (!window.DR) return;
const { byId, SCORED_AT, SOURCES, N, GRADES, badge } = window.DR;

// 등급 체계 표 (A+ ~ F) · 데이터 출처 목록
const gradeBox = byId('drGradeTable');
if (gradeBox) {
  let prev = 0;
  gradeBox.innerHTML = GRADES.map(([p, g]) => { const row = `<li>${badge(g)}<span>${prev ? `상위 ${prev}% ~ ` : ''}${p === 100 ? '나머지 (하위 10%)' : `상위 ${p}%`}</span><em>${Math.round(N * (p - prev) / 100)}개 동</em></li>`; prev = p; return row; }).join('');
  byId('drSources').innerHTML = SOURCES.map(s => `<li>${s}</li>`).join('') + `<li class="at">마지막 채점일 : ${SCORED_AT} (예시)</li>`;
}
})();
