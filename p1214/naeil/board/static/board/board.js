/* 💬 소통창구 JS : 자주묻는질문 누르면 답변 펼치기 / 접기 */
document.querySelectorAll('.faq-item > button').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.parentElement;
    item.classList.toggle('open');
    btn.setAttribute('aria-expanded', item.classList.contains('open'));
  });
});
// 주소 끝이 #faq3 처럼 오면 그 질문을 펼쳐서 보여 줌 (메인 화면 FAQ 링크)
if (location.hash) {
  const t = document.querySelector(location.hash);
  if (t && t.classList.contains('faq-item')) t.classList.add('open');
}
