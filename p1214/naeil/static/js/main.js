/* =====================================================================
   내일의 집 - [메인] JS : home/templates/index.html 에서만 불러옴
   1. 동네 슬라이드 배너 : 동네 하나씩 ‹ › 로 넘기기
   2. 숫자 · 막대 움직임
   [data-reveal] 영역이 화면에 보이면 (common.js 의 'reveal' 이벤트)
     - .count  : 0 부터 data-to 숫자까지 올라감
     - .bar i  : 막대가 data-w % 만큼 늘어남
===================================================================== */

/* ---------- 1. 동네 슬라이드 배너 ----------
   .ds (동네 화면) 하나에만 .on 을 붙여서 보이게 함
   ‹ › 버튼 · 키보드 ← → · 휴대폰 좌우 밀기 · 7초마다 자동 (글자 · 넘기기에 마우스를 올리면 멈춤) */
(() => {
  const hero = document.getElementById('hero');
  const slides = [...document.querySelectorAll('.ds')];
  const line = hero && hero.querySelector('.ds-line');      // 진행 막대
  if (!hero || !slides.length) return;
  const DUR = 7000;                                   // 한 동네 보여 주는 시간 (ms)
  hero.style.setProperty('--dur', DUR / 1000 + 's');  // 진행 막대 차오르는 시간도 같이
  let cur = 0, timer = null;

  function show(i) {
    cur = (i + slides.length) % slides.length;
    slides.forEach((s, k) => { s.classList.toggle('on', k === cur); s.setAttribute('aria-hidden', k !== cur); });
    if (line) { line.classList.remove('on'); void line.offsetWidth; line.classList.add('on'); }   // offsetWidth : 막대 애니메이션을 처음부터 다시 시작시키는 요령
    const n = document.getElementById('dsCur'); if (n) n.textContent = String(cur + 1).padStart(2, '0');
  }
  const play = () => { clearInterval(timer); timer = setInterval(() => show(cur + 1), DUR); hero.classList.remove('paused'); };
  const pause = () => { clearInterval(timer); hero.classList.add('paused'); };
  const go = i => { show(i); play(); };                  // 직접 넘기면 자동 넘김 시간을 처음부터 다시

  document.getElementById('dsNext').onclick = () => go(cur + 1);
  document.getElementById('dsPrev').onclick = () => go(cur - 1);
  document.addEventListener('keydown', e => {
    if (window.scrollY > window.innerHeight * .5 || (e.target.closest && e.target.closest('input, textarea'))) return;   // 배너가 보일 때만
    if (e.key === 'ArrowRight') go(cur + 1);
    if (e.key === 'ArrowLeft') go(cur - 1);
  });
  // 동네 글자 · 넘기기 위에 마우스가 있으면 멈춤 (읽는 중에 넘어가지 않게)
  hero.querySelectorAll('.ds-inner, .ds-pager').forEach(el => { el.addEventListener('mouseenter', pause); el.addEventListener('mouseleave', play); });
  // 휴대폰 : 좌우로 밀면 넘기기
  let x0 = null;
  hero.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
  hero.addEventListener('touchend', e => {
    if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) go(cur + (dx < 0 ? 1 : -1));
  });
  show(0); play();
})();

/* ---------- 2. 숫자 · 막대 ---------- */
function countUp(el) {
  const to = +el.dataset.to, start = performance.now(), dur = 1400;
  (function step(t) {
    const p = Math.min((t - start) / dur, 1), v = Math.round(to * (1 - Math.pow(1 - p, 3)));
    el.textContent = v.toLocaleString(); if (p < 1) requestAnimationFrame(step);
  })(start);
}
document.addEventListener('reveal', e => {
  e.target.querySelectorAll('.count').forEach(countUp);
  e.target.querySelectorAll('.bar i').forEach(i => i.style.width = i.dataset.w + '%');
});
