/* =====================================================================
   design.js : 슬라이더 채운 색 · 가격 그래프의 말풍선 (모양은 css/design.css)
   ===================================================================== */
{
  const fill = r => r.style.setProperty('--p', `${((r.value - r.min) / (r.max - r.min || 1)) * 100}%`);
  const all = () => document.querySelectorAll('.ui input[type="range"]').forEach(fill);
  document.addEventListener('input', e => (e.target.type === 'range' ? fill(e.target) : e.target.type === 'number' && all()));
  document.addEventListener('change', all);
  new MutationObserver(all).observe(document.getElementById('app'), { childList: true, subtree: true });
  all();

  // 가격 그래프의 점에 마우스를 올리면 가격과 거리를 바로 보여 줌 (글자는 svg 의 title 에서 옮김)
  const tip = document.createElement('div');
  tip.id = 'ctip';
  tip.setAttribute('role', 'status');
  document.body.append(tip);
  document.addEventListener('pointerover', e => {
    const m = e.target.closest?.('.nbg [data-nh]');
    if (!m) return tip.classList.remove('on');
    const t = m.querySelector('title');
    if (t) {
      m.dataset.tip = t.textContent;
      m.setAttribute('aria-label', t.textContent);
      t.remove();
    }
    const [a, b] = [m.dataset.tip.slice(0, m.dataset.tip.lastIndexOf(',')), m.dataset.tip.slice(m.dataset.tip.lastIndexOf(',') + 1)],
      r = m.getBoundingClientRect();
    tip.replaceChildren(Object.assign(document.createElement('b'), { textContent: a }), Object.assign(document.createElement('span'), { textContent: b.trim() }));
    tip.style.left = `${Math.min(innerWidth - 90, Math.max(90, r.x + r.width / 2))}px`;
    tip.style.top = `${r.y - 10}px`;
    tip.classList.add('on');
  });
  addEventListener('scroll', () => tip.classList.remove('on'), { passive: true });
}
