/* =====================================================================
   router.js : 화면 이동
   메뉴를 누르면 주소만 바꾸고 화면을 다시 그림 → 전국 자료를 한 번만 받아서 빠르게 움직임
   주소를 직접 열거나 새로고침해도 같은 화면이 나옴 (주소는 각 앱의 urls.py 와 같음)
     url.home(h)       주소 만들기
     move(주소)        그 화면으로 이동        예) move(url.town)
     parse(주소)       주소 → [화면 이름, 값 ...]   '/listing/home/abc/' → ['detail', 'abc']
   ===================================================================== */
const enc = (...a) =>
  a
    .filter(Boolean)
    .map(x => encodeURIComponent(x) + '/')
    .join('');
const TABU = { all: 'story', out: 'room', meet: 'meet', shop: 'shop', buy: 'buy' },
  GUIDE = ['steps', 'danger', 'support', 'damage'];
const url = {
  index: '/',
  data: '/common/data/',
  listing: '/listing/',
  apply: '/listing/apply/',
  dong: d => '/listing/dong/' + enc(d.sido, d.gu, d.dong),
  home: h => `/listing/home/${h.id}/`,
  notice: id => '/listing/apply/' + enc(id),
  bill: (s, g, d) => '/bill/' + enc(s, g, d),
  town: '/town/',
  guide: GUIDE.map(x => `/guide/${x}/`),
  test: '/event/test/',
  result: '/event/test/result/',
  story: (tab, d) => `/community/${TABU[tab]}/` + (d ? enc(d.sido, d.gu, d.dong) : ''),
  post: key => `/community/post/${key}/`,
  write: '/community/write/',
  edit: key => `/community/edit/${key}/`,
  talk: '/community/api/',
  my: '/member/mypage/',
  join: '/member/join/',
  login: '/member/login/',
  save: '/member/api/',
};
const here = () => location.pathname;
const dongI = (s, g, d) => D && (BYGU.get(s + g) || []).find(x => x.dong === d)?.i;
function parse(path) {
  const [a, b, ...c] = path
    .split('/')
    .filter(Boolean)
    .map(x => {
      try {
        return decodeURIComponent(x);
      } catch (e) {
        return x;
      }
    });
  if (!a) return ['home'];
  if (a === 'listing')
    return b === 'home'
      ? ['detail', c[0]]
      : b === 'dong'
        ? ['listing', 'd', dongI(...c)]
        : b === 'apply'
          ? c[0]
            ? ['apply', c[0]]
            : ['listing', 'apply']
          : ['listing'];
  if (a === 'bill') return b === 'home' ? ['bill', 'h', c[0]] : ['bill', ...[b, ...c].filter(Boolean)];
  if (a === 'town') return ['town'];
  if (a === 'event') return c[0] ? ['quiz', 'result'] : ['quiz'];
  if (a === 'guide' && GUIDE.includes(b)) return ['guide', GUIDE.indexOf(b)];
  if (a === 'community' && b === 'post') return ['post', c[0]];
  if (a === 'community' && (b === 'write' || b === 'edit')) return ['write', ...(c[0] ? [c[0]] : [])];
  if (a === 'community')
    return ['story', Object.keys(TABU).find(k => TABU[k] === b) || 'all', ...(c.length > 2 ? [dongI(...c)] : [])];
  if (a === 'member' && b === 'mypage') return ['my', ...(c[0] === 'cost' ? ['std'] : c[0] ? [c[0]] : [])];
  return ['page']; // 고객센터 · 회원가입 · 로그인 · 약관 : 장고가 그대로 보여 주는 페이지
}

/* ---------- 화면 그리기 ---------- */
// 주소의 첫 이름 → 그리는 함수. 그릴 때 전국 자료가 필요함
const R = () => ({
  listing: (a, b) => {
    const t = a === 'apply' ? 1 : 0;
    if (LF0.tab !== t) {
      LF0.tab = t;
      LF0.v = null;
      LF0.sel = null;
    }
    listing(a, b);
  },
  detail,
  bill,
  quiz,
  my,
  town,
  apply: applyV,
  story,
  post: postV,
  write: writeV,
});
const TITLE = {
  listing: '맞춤매물',
  detail: '매물 상세',
  apply: '청약 공고',
  bill: '한 달 영수증',
  quiz: '동네 찾기 테스트',
  town: '동네궁합',
  guide: '자취 가이드',
  story: '커뮤니티',
  post: '커뮤니티',
  write: '글쓰기',
  my: '마이페이지',
};
let SHOWN = null,
  TURN = 0; // SHOWN : 장고가 만든 화면 중 지금 보이는 주소
const boot = t => {
  const e = $('boot');
  e.hidden = !t;
  if (t) e.innerHTML = `<b>${t}</b>`;
};
const bootFail = e => {
  console.error(e);
  const m = $('boot');
  m.hidden = false;
  m.innerHTML = `<b>자료를 열지 못했어요</b><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">다시 열기</button>`;
};
async function go() {
  const path = here(),
    [r, ...z] = parse(path),
    me = ++TURN;
  MAP = null;
  route = r;
  if (r === 'page') {
    if (path === url.join) {
      bkBar();
      $('bk').hidden = false;
    }
    head();
    evB();
    return;
  }
  if (r === 'home' || r === 'guide') {
    // 장고가 만든 화면 : 가운데(#app)만 받아서 바꿈
    if (SHOWN !== path) {
      const t = await fetch(path)
        .then(x => (x.ok ? x.text() : Promise.reject(x)))
        .catch(() => null);
      if (me !== TURN) return;
      if (t === null) {
        location.reload();
        return;
      }
      $('app').innerHTML = new DOMParser().parseFromString(t, 'text/html').getElementById('app').innerHTML;
      SHOWN = path;
    }
  } else {
    // 자바스크립트가 그리는 화면 : 전국 자료를 먼저 읽음
    if (!D) {
      boot('전국 실거래를 펼치는 중이에요');
      try {
        await ready();
      } catch (e) {
        return bootFail(e);
      }
      if (me !== TURN) return;
      return go();
    }
    SHOWN = null;
  }
  boot('');
  head();
  $('app').className = r === 'home' ? 'hb' : 'ui';
  $('bk').hidden = r === 'home' || r === 'listing';
  $('foot').hidden = r === 'listing';
  if (r === 'home') home();
  else if (r !== 'guide') R()[r](...z);
  if (me !== TURN) return;
  if (r !== 'home' && r !== 'listing') bkBar();
  EVC = null;
  evS = false;
  if (innerWidth < 760) ASK = false;
  evB();
  document.title = (TITLE[r] ? TITLE[r] + ' | ' : '') + '내일의 집';
}

/* ---------- 이동 · 뒤로 가기 (보던 자리 기억) ---------- */
let HI = 0,
  UPN = false,
  last = here();
const SCR = {};
history.scrollRestoration = 'manual';
if (history.state && typeof history.state.i === 'number') HI = history.state.i;
else history.replaceState({ i: 0 }, '');
function move(u) {
  if (u === here()) {
    closeS();
    go();
    return;
  }
  HI++;
  history.pushState({ i: HI }, '', u);
  moved(false);
}
const swap = u => {
  history.replaceState({ i: HI }, '', u);
  last = here();
};
addEventListener('popstate', e => {
  const i = e.state && typeof e.state.i === 'number' ? e.state.i : 0,
    b = i < HI;
  HI = i;
  moved(b);
});
async function moved(bk) {
  closeS();
  if (parse(here())[0] === 'page') {
    location.reload();
    return;
  }
  const up = bk || UPN,
    y0 = SCR[here()],
    same = last.split('/')[1] === here().split('/')[1] && /^\/(community|guide|bill)/.test(last),
    y = scrollY,
    p = here();
  UPN = false;
  last = p;
  await go();
  if (here() === p) scrollTo({ top: up ? y0 || 0 : same ? y : 0, behavior: 'instant' });
}
addEventListener(
  'scroll',
  () => {
    SCR[last] = scrollY;
  },
  { passive: true },
);
