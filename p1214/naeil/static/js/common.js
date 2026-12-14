/* =====================================================================
   내일의 집 - [공통] JS : 모든 페이지 (base.html 맨 아래에서 불러옴)
   1. 헤더 : 스크롤하면 흰 배경
   2. 햄버거 → 오른쪽 전체 메뉴 열기 / 닫기
   3. 전체 메뉴 카테고리 펼치기 / 접기
   4. 스크롤하면 [data-reveal] 요소가 아래에서 올라오며 등장
===================================================================== */

// 1. 헤더
const header = document.getElementById('header');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 20);
window.addEventListener('scroll', onScroll); onScroll();

// 2. 오른쪽 전체 메뉴
const drawer = document.getElementById('drawer');
const dim = document.getElementById('dim');
const menuBtn = document.getElementById('menuBtn');
function setMenu(open) {
  drawer.classList.toggle('open', open);
  dim.classList.toggle('open', open);
  drawer.setAttribute('aria-hidden', !open);
  menuBtn.setAttribute('aria-expanded', open);
  document.body.style.overflow = open ? 'hidden' : '';
}
menuBtn.addEventListener('click', () => setMenu(true));
document.getElementById('menuClose').addEventListener('click', () => setMenu(false));
dim.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

// 3. 카테고리 펼치기 (하나 열면 나머지는 닫힘)
document.querySelectorAll('.dr-cat > button').forEach(btn => {
  btn.addEventListener('click', () => {
    const cat = btn.parentElement, willOpen = !cat.classList.contains('open');
    document.querySelectorAll('.dr-cat').forEach(c => { c.classList.remove('open'); c.firstElementChild.setAttribute('aria-expanded', 'false'); });
    cat.classList.toggle('open', willOpen); btn.setAttribute('aria-expanded', willOpen);
  });
});

// 4. 스크롤 등장 : 화면에 보이면 class="in" 을 붙이고, 'reveal' 이벤트를 보냄 (main.js 가 받아서 숫자 · 막대 애니메이션)
const io = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    en.target.dispatchEvent(new CustomEvent('reveal', { bubbles: true }));
    io.unobserve(en.target);
  });
}, { threshold: .15 });
document.querySelectorAll('[data-reveal]').forEach(el => io.observe(el));

/* ===== TOP 버튼 ===== */
const topBtn = document.getElementById('topBtn');
if (topBtn) {
  topBtn.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  addEventListener('scroll', () => topBtn.classList.toggle('show', scrollY > 500));
}