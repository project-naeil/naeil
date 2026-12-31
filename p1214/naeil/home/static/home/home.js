/* =====================================================================
   home.js : 첫 화면의 움직임 (숫자 올라가기 · 나타나기 · 배너 검색)
   글자와 그림은 home/templates/home.html
   ===================================================================== */
// 배너 기차가 들어오고 나가는 자리를 지금 보이는 그림의 양 끝으로 맞춤 (화면 폭이 달라도 쉬는 시간이 딱 2초)
function trainEdge() {
  const t = document.querySelector('.trn'),
    box = document.querySelector('.mb-photo');
  if (!t || !box) return;
  const m = t.ownerSVGElement.getScreenCTM(),
    r = box.getBoundingClientRect(),
    x = v => (v - m.e) / m.a;
  t.style.setProperty('--t0', `${Math.floor(x(r.left) - 960)}px`);
  t.style.setProperty('--t1', `${Math.ceil(x(r.right) + 6)}px`);
}
addEventListener('resize', trainEdge);

function home() {
  trainEdge();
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
