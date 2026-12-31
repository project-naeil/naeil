/* =====================================================================
   header.js : 헤더 · 오른쪽 전체 메뉴 · 이전 버튼
   메뉴 글자는 common/templates/base.html, 메뉴 목록은 common/context_processors.py 의 MENU
   ===================================================================== */
let route = 'home',
  DRW = false;
// 지금 메뉴에 초록 표시, 로그인한 회원 닉네임 맞추기
const MKEY = {
  listing: 'listing',
  detail: 'listing',
  apply: 'listing',
  bill: 'bill',
  town: 'town',
  guide: 'guide',
  story: 'community',
  post: 'community',
  write: 'community',
  my: 'member',
};
function head() {
  if (route !== 'page') {
    document.body.dataset.p = route;
    document.querySelectorAll('.gnb a').forEach(a => {
      const on = a.dataset.m === MKEY[route];
      a.classList.toggle('active', on);
      on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    });
  }
  // 하단 약관 링크 : 지금 보는 것만 흰색
  document
    .querySelectorAll('.ft-policy a')
    .forEach(a =>
      a.pathname === location.pathname ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'),
    );
  document.querySelectorAll('[data-nick]').forEach(e => (e.textContent = mem.me));
  document.querySelector('#header').classList.toggle('scrolled', scrollY > 20);
  if (DRW) drawer(false);
}
function drawer(on) {
  const q = s => document.querySelector(s);
  DRW = on;
  q('.drawer').classList.toggle('open', on);
  q('.dim').classList.toggle('open', on);
  q('.drawer').setAttribute('aria-hidden', !on);
  q('.menu-btn').setAttribute('aria-expanded', on);
  document.body.style.overflow = on ? 'hidden' : '';
}
addEventListener('scroll', () => document.querySelector('#header').classList.toggle('scrolled', scrollY > 20), {
  passive: true,
});
addEventListener('keydown', e => {
  if (e.key === 'Escape' && DRW) drawer(false);
});
const calm = matchMedia('(prefers-reduced-motion:reduce)');

/* ---------- 이전 버튼 : 폴더처럼 한 단계 위로 (홈 › 맞춤매물 › 매물 상세) ---------- */
const GT = ['집 구하는 순서', '전세 위험 신호', '청년 지원', '피해 대처'];
function trail() {
  const z = parse(here()),
    t = [['홈', url.index]],
    L = ['맞춤매물', url.listing],
    A = ['청약주택', url.apply],
    dg = LF0.dong !== null && [`${D[LF0.dong].dong} 매물`, url.dong(D[LF0.dong])];
  ({
    listing: () => {
      t.push(L);
      if (LF0.tab) t.push(A);
      else if (dg) t.push(dg);
    },
    detail: () => {
      t.push(L);
      if (dg) t.push(dg);
      t.push(['매물 상세', here()]);
    },
    apply: () => t.push(L, A, ['공고 상세', here()]),
    bill: () => {
      t.push(['한 달 영수증', url.bill()]);
      if (BF.s) t.push([BF.s, bh(BF.s)]);
      if (BF.g) t.push([BF.g, bh(BF.s, BF.g)]);
      if (BF.d !== null) t.push([D[BF.d].dong, dh(D[BF.d])]);
    },
    quiz: () => {
      t.push(['동네 취향 테스트', url.test]);
      if (z[1]) t.push(['결과', here()]);
    },
    town: () => t.push(['동네궁합', url.town]),
    guide: () => {
      t.push(['자취 가이드', url.guide[0]]);
      if (+z[1]) t.push([GT[+z[1]], here()]);
    },
    story: () => {
      t.push(['커뮤니티', url.story('all')]);
      const n = { out: '집 내놔요', meet: '모임', shop: '동네가게', buy: '같이 사기' }[z[1]];
      if (n) t.push([n, here()]);
    },
    post: () => {
      const p = findP(z[1]);
      t.push(['커뮤니티', url.story('all')], ['동네이야기', url.story('all', myDong())], [p ? p.g : '글', here()]);
    },
    write: () => {
      t.push(['커뮤니티', url.story('all')]);
      z[1]
        ? t.push(['글', url.post(z[1])], ['글 고치기', here()])
        : t.push(['동네이야기', url.story('all', myDong())], ['글쓰기', here()]);
    },
    join: () => t.push(['회원가입', url.join]),
    my: () => {
      t.push(['마이페이지', url.my]);
      const n = { info: '내 조건', std: '한 달 비용 기준' }[z[1]];
      if (n) t.push([n, here()]);
    },
  })[here() === url.join ? 'join' : route]?.();
  return t;
}
function goBack() {
  const t = trail(),
    h = (t[t.length - 2] || t[0])[1];
  UPN = true;
  if (h === here()) go();
  else move(h);
}
const bkBar = () => {
  const t = trail();
  $('bk').innerHTML =
    `<button data-back>${ic('left', 18)}이전</button><nav class="crumb" aria-label="현재 위치">${t.map(([n, l], i) => (i === t.length - 1 ? `<b aria-current="page">${esc(n)}</b>` : `<a href="${l}">${esc(n)}</a>`)).join(ic('go', 13))}</nav>`;
};
// 로그인 전에 보여 주는 안내
const gate = (t, d, ls, note = '') =>
  `<div class="pg"><section class="gate"><h1>${t}</h1><p>${d}</p><ul>${ls.map(x => `<li>${ic('tick', 18)}${x}</li>`).join('')}</ul><div class="act"><a class="btn" href="${url.login}">로그인</a><a class="btn ghost" href="${url.join}">회원가입</a></div>${note ? `<p class="gnt">${note}</p>` : ''}</section></div>`;
