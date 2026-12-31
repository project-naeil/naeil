/* =====================================================================
   app.js : 클릭 · 입력 처리와 시작
   버튼은 data-이름 으로 구분함.  예) <button data-like="집 번호"> → 아래 d.like
   ===================================================================== */
const refoc = q => {
  const e = document.querySelector(q);
  if (e) e.focus({ preventScroll: true });
};
const keep = f => {
  const y = scrollY;
  f();
  scrollTo(0, y);
};

const homeNow = () => HID.get(parse(here())[1]); // 지금 보는 매물 상세의 집
/* ---------- DB 에 올리는 것 (menu5_community/views.py · member/views.py) ---------- */
const add = d => post(url.talk + 'add/', d),
  addT = d => {
    const t = myDong();
    return add({ sido: t.sido, gu: t.gu, dong: t.dong, ...d });
  },
  edit = (key, d) => post(url.talk + 'edit/', { key, ...d }),
  mark = (kind, key) => post(url.talk + 'mark/', { kind, key });
const onoff = (l, k, on) => {
  const i = l.indexOf(k);
  if (on && i < 0) l.push(k);
  if (!on && i >= 0) l.splice(i, 1);
};
const consult = (d, msg) =>
  post(url.save + 'consult/', d).then(o => {
    if (!o) return;
    U().ct.unshift(o);
    closeS();
    toast(msg);
  });
const ask = q =>
  ready().then(() => {
    ASKL.push([q, ...askA(q)]);
    evB();
    const i = document.querySelector('#asf input');
    if (i) i.focus();
  }, bootFail);

/* ---------- 클릭 · 입력 ---------- */
document.addEventListener('click', e => {
  const T0 = e.target;
  if (!T0.closest) return;
  if (T0 === $('sheet')) return closeS();
  const cir = T0.closest('circle[data-bd]');
  if (cir) {
    move(dh(D[+cir.dataset.bd]));
    return;
  }
  const nh = T0.closest('[data-nh]');
  if (nh) return move(url.home(HID.get(nh.dataset.nh))); // 매물 상세 가격 그래프의 점
  const dm = T0.closest('[data-drawer]');
  if (dm) return drawer(dm.dataset.drawer === '1');
  const a = T0.closest('a');
  if (a && a.hasAttribute('data-tobk')) {
    e.preventDefault();
    $('bks').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
    return;
  }
  if (a) {
    if (
      a.origin !== location.origin ||
      a.target ||
      e.ctrlKey ||
      e.metaKey ||
      e.shiftKey ||
      e.altKey ||
      a.hash ||
      a.hasAttribute('download') ||
      !/^https?:/.test(a.href)
    )
      return;
    // 회원가입 · 로그인 : 지금 보던 화면을 주소에 붙여서, 끝나면 그 화면으로 돌아오게 함
    if ([url.join, url.login].includes(a.pathname) && !a.search) {
      const z = [url.join, url.login].includes(here()) ? new URLSearchParams(location.search).get('next') : here();
      if (z) a.search = '?next=' + encodeURIComponent(z);
    }
    if (parse(a.pathname)[0] === 'page' || route === 'page') return;
    e.preventDefault();
    move(a.pathname + a.search);
    return;
  }
  const t = T0.closest('button');
  if (!t) return;
  const d = t.dataset,
    has0 = k => t.hasAttribute('data-' + k);
  if (d.like) {
    if (!need('가입하면 매물을 찜할 수 있어요')) return closeS();
    const i = d.like,
      l = U().likes,
      k = l.indexOf(i);
    k < 0 ? l.push(i) : l.splice(k, 1);
    save();
    head();
    document.querySelectorAll(`[data-like="${i}"]`).forEach(b => {
      b.classList.toggle('on', k < 0);
      b.setAttribute('aria-pressed', k < 0);
      b.innerHTML = ic('heart', 20, k < 0);
    });
    toast(k < 0 ? `찜했어요. 마이페이지에서 비교할 수 있어요` : '찜에서 뺐어요');
    if (route === 'my') keep(go);
    if (route === 'bill') receipt();
    return;
  }
  if (has0('x')) closeS();
  else if (has0('prof')) profS();
  else if (has0('dcat')) {
    const r = document.querySelector('.drawer'),
      q = t.parentNode,
      on = !q.classList.contains('open');
    r.querySelectorAll('.dr-cat').forEach(c => {
      c.classList.remove('open');
      c.firstElementChild.setAttribute('aria-expanded', 'false');
    });
    q.classList.toggle('open', on);
    t.setAttribute('aria-expanded', on);
  } else if (has0('std')) stdS();
  else if (has0('back')) goBack();
  else if (has0('logout')) logout();
  else if (d.tab) {
    LF0.tab = +d.tab;
    LF0.sel = null;
    LF0.v = null;
    LF0.dong = null;
    swap(LF0.tab ? url.apply : url.listing);
    listing();
  } else if (has0('mine')) {
    LF0.mine = !LF0.mine;
    LF0.v = { ...MAP.v };
    listing();
  } else if (has0('clear')) {
    Object.assign(LF0, { si: '', ty: '', gz: '', max: '', age: '', mine: false });
    listing();
  } else if (d.sort) {
    LF0.sort = d.sort;
    LF0.n = 30;
    match();
    llist(true);
  } else if (d.apf) {
    LF0.ap = d.apf;
    LF0.sel = null;
    quick();
    MAP.draw();
    llist(true);
  } else if (has0('more')) {
    LF0.n += 30;
    llist();
  } else if (has0('close')) {
    LF0.sel = null;
    quick();
    MAP.draw();
    document.querySelectorAll('.ap.on').forEach(x => x.classList.remove('on'));
  } else if (d.ap) {
    LF0.sel = d.ap;
    const x = B.apply.find(x => x.id === d.ap);
    quick();
    if (!MAP.vis(x.la, x.lo)) MAP.to(x.la, x.lo, Math.max(MAP.v.s, 1500));
    else MAP.draw();
    llist();
  } else if (d.open) openHome(+d.open);
  else if (d.fly) {
    const [la, lo, s] = d.fly.split(',').map(Number);
    MAP.to(la, lo, s);
  } else if (d.z) {
    if (MAP) MAP.zoom(+d.z);
  } else if (has0('view')) {
    LF0.view = LF0.view === 'map' ? 'list' : 'map';
    LF0.v = { ...MAP.v };
    listing();
  } else if (d.bform) {
    BF.form = d.bform;
    BF.h = null;
    keep(go);
  } else if (d.bv) {
    BF.view = d.bv;
    keep(go);
  } else if (d.bso) {
    BF.so = d.bso;
    bside();
  } else if (has0('bmore')) {
    const y = document.querySelector('#bs .bh').scrollTop;
    BF.n += 20;
    bside();
    document.querySelector('#bs .bh').scrollTop = y;
  } else if (d.rc) {
    const y0 = (document.querySelector('#bs .bh') || {}).scrollTop;
    BF.h = +d.rc;
    bside();
    if (y0) document.querySelector('#bs .bh').scrollTop = y0;
    if (MAP) MAP.draw();
    receipt();
    const r = $('rc').getBoundingClientRect();
    if (r.top > innerHeight * 0.7)
      $('rc').scrollIntoView({ behavior: calm.matches ? 'auto' : 'smooth', block: 'start' });
  } else if (has0('plan')) {
    if (!need('가입하면 예산안을 저장할 수 있어요')) return;
    const u = U(),
      q = { form: BF.form, dep: BF.dep, cap: BF.cap, s: BF.s, g: BF.g, loan: u.loan, rate: u.rate };
    if (u.plans.some(x => JSON.stringify(x) === JSON.stringify(q))) return toast('이미 저장한 예산안이에요');
    u.plans = [...u.plans, q].slice(-5);
    save();
    bsum();
    toast('예산안을 저장했어요');
  } else if (d.pload) {
    const q = U().plans[+d.pload],
      l = bh(q.s, q.g);
    Object.assign(BF, { form: q.form, dep: q.dep, cap: q.cap, d: null, h: null });
    U().loan = q.loan;
    U().rate = q.rate;
    save();
    move(l);
  } else if (d.pdel) {
    U().plans.splice(+d.pdel, 1);
    save();
    route === 'my' ? keep(go) : bsum();
  } else if (d.st) {
    const [k, v] = d.st.split(',');
    U()[k] = lim(U()[k] + +v, 0, 50);
    save();
    keep(() => bredo());
    const q = document.querySelector(`[data-st="${d.st}"]`);
    if (q) q.focus({ preventScroll: true });
  } else if (d.dex) {
    DV.sc = d.dex;
    const q = document.activeElement === t;
    $('reg').innerHTML = regBox(homeNow());
    if (q) {
      const n = document.querySelector(`[data-dex="${d.dex}"]`);
      if (n) n.focus({ preventScroll: true });
    }
  } else if (d.ct) ctS(DV.bl[+d.ct], `${price(homeNow())}, ${homeNow().d.dong}`);
  else if (d.ctx) {
    post(url.save + 'consult/', { delete: +d.ctx }).then(o => {
      if (!o) return;
      U().ct = U().ct.filter(c => c.id !== +d.ctx);
      keep(go);
    });
  } else if (has0('evc')) {
    EVC = true;
    evB();
  } else if (has0('evo')) {
    EVC = false;
    evB();
  } else if (has0('ask')) {
    ASK = !ASK;
    evB();
    const q = document.querySelector(ASK ? '#asf input' : '.askb');
    if (q) q.focus();
    if (ASK) ready().catch(() => {});
  } else if (d.aq) {
    ask(d.aq);
  } else if (has0('dct')) dctS();
  else if (has0('dal')) ready().then(alS, bootFail);
  else if (d.copy) {
    const ok1 = () => toast('번호를 복사했어요');
    navigator.clipboard ? navigator.clipboard.writeText(d.copy).then(ok1, () => toast(d.copy)) : toast(d.copy);
  } else if (d.qa) {
    const l = quizN();
    qNext(l[QZ.i].k, +d.qa);
  } else if (d.qv) qNext(quizN()[QZ.i].k, +d.qv);
  else if (d.qsd) qNext('pt', { sido: d.qsd });
  else if (has0('qme')) qNext('pt', place());
  else if (has0('qb')) {
    QZ.i = Math.max(0, QZ.i - 1);
    quiz();
  } else if (has0('qre')) {
    Object.assign(QZ, { i: 0, a: {}, r: null });
    move(url.test);
  } else if (has0('qsave')) {
    const A = QZ.a,
      p = {};
    if (A.pt.lat) {
      p.pt = A.pt;
      p.maxT = [20, 35, 45, 60, 80].find(v => v >= A.t) || 60;
    }
    p.cap = A.cap;
    p.late = String(A.late);
    p.picks = [...new Set(['way', 'off', 'top'].map(k => QS.find(q => q.k === k).im[A[k]][2]).filter(k => FEAT[k]))];
    Object.assign(U().prof, p);
    reset();
    save();
    toast('내 조건에 저장했어요');
    move(url.town);
  } else if (d.ok0 !== undefined && d.osw) {
    CT.ok = d.osw;
    keep(go);
  } else if (d.olink) outLink(+d.olink);
  else if (d.onew) outNew(d.onew);
  else if (d.td) {
    TF.sel = +d.td;
    keep(townRec);
  } else if (d.stg) {
    CT.stage = d.stg;
    if (ME()) {
      U().prof.stage = d.stg;
      save();
    }
    keep(go);
  } else if (has0('tag')) {
    CT.tag = d.tag;
    keep(go);
  } else if (has0('write')) {
    CT.wt = d.write;
    if (need('가입하면 글을 쓸 수 있어요', url.write)) move(url.write);
  } else if (d.pdl || d.cdl || d.tdl) {
    // 지우기 : 한 번 더 눌러야 지워짐
    if (!t.dataset.sure) {
      t.dataset.sure = 1;
      t.textContent = '정말 삭제할까요?';
      setTimeout(() => {
        delete t.dataset.sure;
        t.textContent = '삭제';
      }, 4000);
      return;
    }
    const key = d.pdl || d.tdl;
    post(url.talk + 'delete/', d.cdl ? { kind: 'comment', id: +d.cdl } : { kind: 'item', key }).then(o => {
      if (!o) return;
      const dn = myDong();
      mem.at = null;
      toast('삭제했어요');
      d.pdl ? (swap(url.story('all', dn)), go()) : keep(go);
    });
  } else if (d.ted) editS(d.ted);
  else if (d.up) {
    if (!need('가입하면 누를 수 있어요')) return closeS();
    mark('vote', d.up).then(o => {
      if (!o) return;
      onoff(U().up, d.up, o.on);
      mem.votes[d.up] = o.n;
      keep(go);
    });
  } else if (d.join) {
    if (!need('가입하면 참여할 수 있어요')) return;
    mark('join', d.join).then(o => {
      if (!o) return;
      onoff(U().join, d.join, o.on);
      mem.joins[d.join] = o.n;
      keep(go);
      toast(o.on ? '참여했어요' : '참여를 취소했어요');
    });
  } else if (d.stamp) {
    if (!need('가입하면 도장을 모을 수 있어요')) return;
    mark('stamp', d.stamp).then(o => {
      if (!o) return;
      U().stamp[d.stamp] = o.n;
      keep(go);
      toast(o.n ? `도장 ${o.n}개를 모았어요` : '혜택을 받았어요 (예시)');
    });
  } else if (d.ad) adS(d.ad);
  else if (has0('mkmeet')) {
    if (need('가입하면 모임을 만들 수 있어요')) meetS();
  }
});
document.addEventListener('submit', e => {
  const f = new FormData(e.target),
    id = e.target.id;
  if (id === 'cmf') {
    e.preventDefault();
    if (!need('가입하면 답글을 쓸 수 있어요')) return;
    const k = e.target.dataset.id,
      t = f.get('t').trim();
    if (!t) return;
    add({ kind: 'comment', key: k, t }).then(o => {
      if (!o) return;
      (mem.cm[k] ||= []).push([mem.me, t, o.id]);
      keep(go);
    });
  }
  if (id === 'wf') {
    e.preventDefault();
    const t = f.get('t').trim(),
      b = f.get('b').trim(),
      key = e.target.dataset.id,
      g = f.get('g');
    if (!t || !b) return toast('제목과 내용을 적어주세요');
    (key ? edit(key, { g, t, b }) : addT({ kind: 'post', g, t, b })).then(o => {
      if (!o) return;
      mem.at = null;
      CT.tag = '';
      CT.wt = '';
      swap(url.post(o.id)); // 이전 버튼을 눌러도 글쓰기 화면으로 돌아가지 않게
      go();
      scrollTo(0, 0);
      toast(key ? '글을 고쳤어요' : '글을 올렸어요');
    });
  }
  if (id === 'asf') {
    e.preventDefault();
    const q = f.get('q').trim();
    if (!q) return;
    ask(q);
  }
  if (id === 'ctf') {
    e.preventDefault();
    consult(Object.fromEntries(f), '상담 신청을 마이페이지에 저장했어요');
  }
  if (id === 'onf') {
    e.preventDefault();
    const key = e.target.dataset.id,
      v = {
        k: f.get('k'),
        f: f.get('form'),
        dep: +f.get('dep'),
        rent: +f.get('rent'),
        dt: f.get('dt'),
        mo: +f.get('mo'),
        y: f.get('y').trim(),
      };
    (key ? edit(key, v) : addT({ kind: 'room', ...v })).then(o => {
      if (!o) return;
      mem.at = null;
      closeS();
      go();
      toast(key ? '고쳤어요' : '올렸어요. 맞는 사람이 있으면 위에 보여요');
    });
  }
  if (id === 'olf') {
    e.preventDefault();
    consult({ b: f.get('b'), t: f.get('t'), w: '집 내놔요 연결', d: '날짜 협의' }, '중개사 연결 신청을 저장했어요');
  }
  if (id === 'stf') {
    e.preventDefault();
    const u = U(),
      ns = f.getAll('need');
    if (!ns.length) return toast('필요한 옵션을 하나 이상 골라주세요');
    u.std = {
      need: ns,
      price: Object.fromEntries(Object.keys(OPT).map(k => [k, Math.max(0, +f.get('p_' + k) || 0)])),
      term: +f.get('term'),
    };
    u.fee = +f.get('fee') || 0;
    u.util = +f.get('util') || 0;
    u.loan = +f.get('loan') || 0;
    u.rate = +f.get('rate') || 0;
    save();
    closeS();
    keep(go);
    toast('새 기준으로 다시 계산했어요');
  }
  if (id === 'mkf') {
    e.preventDefault();
    const key = e.target.dataset.id,
      v = { t: f.get('t'), d: f.get('d'), p: f.get('p'), m: +f.get('m') };
    (key ? edit(key, v) : addT({ kind: 'meet', ...v })).then(o => {
      if (!o) return;
      if (!key) U().join.push(o.id);
      mem.at = null;
      closeS();
      go();
      toast(key ? '모임을 고쳤어요' : '모임을 만들었어요');
    });
  }
});
document.addEventListener('change', e => {
  const t = e.target,
    d = t.dataset;
  if (t.id === 'tsido') {
    TF.sido = t.value;
    TF.v = null;
    TF.sel = null;
    townRec();
    return;
  }
  if (d.f) {
    if (d.f === 'sido') {
      const v = t.value ? sidoV(t.value) : { ...KOREA };
      if (LF0.dong !== null) {
        LF0.dong = null;
        swap(url.listing);
      }
      Object.assign(LF0, { si: t.value, v, sel: null, n: 30 });
      if (t.value) LF0.mine = false; // 다니는 곳에서 먼 지역도 볼 수 있게
      listing();
      refoc('[data-f=sido]');
      return;
    }
    if (d.f === 'kind') {
      KIND = t.value;
      LF0.max = '';
      LF0.sel = null;
    } else LF0[d.f] = t.value;
    if (d.f === 'asi') {
      LF0.v = t.value ? sidoV(t.value) : { ...KOREA };
      LF0.sel = null;
      listing();
      return;
    }
    LF0.n = 30;
    LF0.v = { ...MAP.v };
    listing();
    const q = document.querySelector(`[data-f="${d.f}"]`);
    if (q) q.focus({ preventScroll: true });
  } else if (t.name === 'w' && t.form && t.form.id === 'ctf') {
    const c = t.value === '전화 상담';
    $('tel').hidden = !c;
    $('ctv').hidden = c;
  } else if (t.id === 'bs1') move(bh(t.value));
  else if (t.id === 'bs2') move(bh(BF.s, t.value));
  else if (t.id === 'bs3') move(bh(BF.s, BF.g, t.value));
  else if (/^b(dep|cap|loan|rate)n?$/.test(t.id)) keep(() => bredo());
});
document.addEventListener('input', e => {
  const t = e.target,
    d = t.dataset;
  if (t.id === 'bloan') {
    U().loan = lim(+t.value || 0, 0, 100000);
    save();
    bint();
  } else if (t.id === 'brate') {
    U().rate = lim(+t.value || 0, 0, 20);
    save();
    bint();
  } else if (t.id === 'bdep') {
    BF.dep = DEPS[Math.min(DEPS.length - 1, Math.round(t.value / 2))];
    $('bdepn').value = BF.dep;
    bint();
  } else if (t.id === 'bdepn') {
    BF.dep = lim(+t.value || 0, 0, 30000);
    $('bdep').value = depI(BF.dep);
    bint();
  } else if (t.id === 'bcapn') {
    BF.cap = lim(+t.value || 0, 0, 500);
    $('bcap').value = BF.cap;
  } else if (t.id === 'bcap') {
    BF.cap = +t.value;
    $('bcapn').value = t.value;
  } else if (d.rv) {
    const [k, i] = d.rv.split(',');
    RS[k][+i] = +t.value;
    rvc();
  }
});
let rz;
addEventListener('resize', () => {
  clearTimeout(rz);
  rz = setTimeout(() => {
    if (MAP) MAP.draw();
  }, 120);
});

/* ---------- 시작 ---------- */
if (['home', 'guide', 'page'].includes(parse(here())[0])) SHOWN = here(); // 장고가 이미 그려 준 화면은 다시 받지 않음
go();
if (parse(here())[0] !== 'page') addEventListener('load', () => setTimeout(() => ready().catch(() => {}), 300)); // 홈을 보는 동안 전국 자료를 미리 받아 둠
