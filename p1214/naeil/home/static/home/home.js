/* =====================================================================
   home.js : 첫 화면의 움직임 (숫자 올라가기 · 나타나기 · 배너 검색)
   글자와 그림은 home/templates/home.html
   ===================================================================== */
function home() {
  const io = new IntersectionObserver(
    es =>
      es.forEach(en => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        en.target.classList.add('in');
        en.target.querySelectorAll('.count').forEach(el => {
          const to = +el.dataset.to,
            st = performance.now();
          if (calm.matches) {
            el.textContent = to.toLocaleString();
            return;
          }
          (function step(t) {
            const p = lim((t - st) / 1400, 0, 1);
            el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))).toLocaleString();
            if (p < 1) requestAnimationFrame(step);
          })(st);
        });
      }),
    { threshold: 0.15 },
  );
  $('app')
    .querySelectorAll('[data-reveal]')
    .forEach(el => io.observe(el));
  // 배너 검색 → 맞춤매물에 조건을 넣고 이동
  $('app').querySelector('.mb-search').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target),
      s = f.get('sido');
    boot('전국 실거래를 펼치는 중이에요');
    ready()
      .then(() => {
        KIND = f.get('kind') || '월세';
        Object.assign(LF0, {
          tab: 0,
          dong: null,
          si: s || '',
          ty: TY.includes(f.get('type')) ? f.get('type') : '',
          gz: GZ.includes(f.get('type')) ? f.get('type') : '',
          age: '',
          max: KIND === '월세' ? f.get('max') : '',
          mine: false,
          sel: null,
          sort: '',
          v: s ? sidoV(s) : { ...KOREA },
        });
        move(url.listing);
      })
      .catch(bootFail);
  };
}
