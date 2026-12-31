/* =====================================================================
   listing.js : 메뉴1 맞춤매물 (일반매물 · 청약주택 목록, 지도, 청약 공고 상세)
   ===================================================================== */
const LF0 = {
  tab: 0,
  mine: true,
  form: '',
  max: '',
  age: '',
  sort: '',
  sel: null,
  n: 30,
  view: 'list',
  ap: '',
  v: null,
  dong: null,
  good: '',
  st: 0,
  asi: '',
  aty: '',
  aso: '',
  fo: false,
};
let M = [],
  inV = [],
  agg = {};
const MAXO = {
    월세: [40, 50, 60, 80, 100],
    전세: [5000, 10000, 15000, 20000, 30000],
    매매: [10000, 20000, 30000, 50000],
  },
  amt = h => (KIND === '월세' ? h.rent : KIND === '전세' ? h.j : h.sp);
const mineOn = () => ME() && LF0.mine && KIND !== '매매' && LF0.dong === null;
function match() {
  const f = LF0,
    w = ME() && W(),
    pl = place(),
    t = pl && MT.to(pl),
    my = mineOn(),
    so = f.sort || (ME() ? 'fit' : 'one');
  M = H.filter(h => {
    if (
      (f.dong !== null && h.d.i !== f.dong) ||
      !has(h) ||
      (f.form && form(h, KIND) !== f.form) ||
      (f.max && amt(h) > +f.max) ||
      (f.age && !(h.built && 2026 - h.built <= +f.age)) ||
      (f.good && KIND === '월세' && !good(h))
    )
      return false;
    if (!my) return true;
    if (pl && (Math.abs(h.lat - pl.lat) > 1 || Math.abs(h.lng - pl.lng) > 1.2)) return false;
    return inMy(h, pl ? t.min(h) : null);
  });
  const K = {
    one: h => (area(h, KIND) >= 45 ? 1e6 : 0) - (KIND === '월세' ? h.wn : KIND === '전세' ? h.jn : h.sn),
    cnt: h => -(KIND === '월세' ? h.wn : KIND === '전세' ? h.jn : h.sn),
    cost: h => worth(h, KIND),
    size: h => -area(h, KIND),
    fit: h => {
      const far = pl && (Math.abs(h.lat - pl.lat) > 0.8 || Math.abs(h.lng - pl.lng) > 1);
      if (far) return 900;
      const v = KIND === '월세' ? fit(h, pl ? t.min(h) : 30, w) : safeP(h) + convP(h);
      return -v + (KIND === '월세' && h.built && (x => x && h.rent < x.v * 0.7)(fair(h)) ? 60 : 0);
    },
  }[so];
  const key = new Float64Array(H.length);
  M.forEach(h => (key[h.i] = K(h)));
  M.sort((a, b) => key[a.i] - key[b.i]);
  agg = { s: new Map(), g: new Map(), d: new Map() };
  for (const h of M)
    for (const [l, k, t] of [
      ['s', h.d.sido, h.d.sido],
      ['g', h.d.sido + h.d.gu, h.d.gu],
      ['d', h.d.i, h.d.dong],
    ]) {
      let e = agg[l].get(k);
      if (!e) agg[l].set(k, (e = { n: 0, a: 0, b: 0, t, hs: l === 'd' ? [] : null }));
      e.n++;
      e.a += h.lat;
      e.b += h.lng;
      if (e.hs) e.hs.push(h);
    }
  for (const l in agg)
    agg[l].forEach(e => {
      e.la = e.a / e.n;
      e.lo = e.b / e.n;
    });
}
const young = a => !!(a.who.youth || a.who.student === 'Y'),
  AWH = { youth: '청년', student: '대학생', couple: '신혼부부', senior: '고령자', low: '저소득', homeless: '무주택' },
  isSale = a => /분양/.test(a.ty),
  aty = a => a.ty.replace(/\(.*/, '').replace('일반 ', '');
const amin = s => {
    const m = String(s || '').match(/(?:([\d,]+)억)?\s*(?:([\d,.]+)만)?/);
    return m ? +(m[1] || '0').replace(/,/g, '') * 10000 + +(m[2] || '0').replace(/,/g, '') : 0;
  },
  amt0 = s => big(Math.round(amin(s))),
  many = s => (/~/.test(s || '') ? '부터' : '');
const aprice = a =>
    a.rent ? `월세 ${amt0(a.dep)}/${a.rm}${many(a.rent)}` : a.pr ? `분양 ${amt0(a.pr)}${many(a.pr)}` : '금액 공고 확인',
  apin = a =>
    a.rent
      ? `${amt0(a.dep)}/${a.rm}`
      : a.pr
        ? `분양 ${(v => (v >= 10000 ? (v / 10000).toFixed(1) + '억' : big(v)))(amin(a.pr))}`
        : aty(a);
function applies() {
  const F = LF0,
    S = {
      end: (a, b) => (a.end < b.end ? -1 : 1),
      cost: (a, b) => (a.rent ? a.rm : 1e6 + amin(a.pr || '99억')) - (b.rent ? b.rm : 1e6 + amin(b.pr || '99억')),
      cnt: (a, b) => (b.h || 0) - (a.h || 0),
    };
  return B.apply
    .filter(
      a =>
        dday(a.end) >= 0 &&
        (!F.ap || young(a)) &&
        (!F.asi || a.sido === F.asi) &&
        (!F.aty || (F.aty === 'sale') === isSale(a)),
    )
    .sort(S[F.aso || 'end']);
}
const thumb = h => `<span class="tm">${bld(h)}</span>`;
function listing(a, id) {
  const F = LF0;
  if (a === 'd' && D[+id]) {
    if (F.dong !== +id)
      Object.assign(F, {
        tab: 0,
        dong: +id,
        sel: null,
        mine: false,
        form: '',
        max: '',
        age: '',
        good: '',
        n: 30,
        v: { cx: D[+id].lng, cy: D[+id].lat, s: 24000 },
      });
  } else if (a !== undefined || (route === 'listing' && parse(here())[1] !== 'd')) {
    if (F.dong !== null) {
      F.dong = null;
      F.v = null;
      F.sel = null;
    }
  }
  if (!F.v) F.v = F.tab ? { ...KOREA } : myView();
  const nf = [F.age, F.good].filter(Boolean).length;
  $('app').innerHTML =
    `<div class="hm" data-view="${F.view}"><div class="bar"><button class="bk1" data-back>${ic('left', 18)}이전</button><div class="dual">${['일반매물', '청약주택'].map((t, i) => `<button data-tab="${i}" aria-pressed="${F.tab === i}">${t}</button>`).join('')}</div>
    <label class="srch">${ic('find', 18)}<input id="hq" type="search" placeholder="지역, 역, 학교" aria-label="지역, 역, 학교 이름"></label>
    <div class="flt">${
      F.tab
        ? `${sel('asi', '지역', [['', '전국'], ...SIDO.map(s => [s, s])], F.asi)}${sel(
            'aty',
            '공급',
            [
              ['', '임대·분양'],
              ['rent', '임대'],
              ['sale', '분양'],
            ],
            F.aty,
          )}${sel(
            'ap',
            '대상',
            [
              ['', '누구나'],
              ['young', '청년·대학생'],
            ],
            F.ap,
          )}`
        : `${sel('sido', '지역', [['', '전국'], ...SIDO.map(s => [s, s])], '')}${sel(
            'kind',
            '거래',
            ['월세', '전세', '매매'].map(k => [k, k]),
            KIND,
          )}${sel('form', '집 형태', [['', '집 형태'], ...FORMS.map(t => [t, t])], F.form)}${sel('max', '금액', [['', '금액'], ...MAXO[KIND].map(v => [v, `${big(v)}만 원 이하`.replace('억만', '억')])], F.max)}`
    }</div>
    ${
      F.tab
        ? ''
        : `<details class="fmo"${F.fo ? ' open' : ''}><summary class="${nf ? 'on' : ''}">${ic('filter', 17)}필터${nf ? ` ${nf}` : ''}</summary><div>${sel(
            'age',
            '지은 지',
            [
              ['', '지은 지 상관없음'],
              ['5', '5년 이내'],
              ['10', '10년 이내'],
              ['20', '20년 이내'],
            ],
            F.age,
          )}${
            KIND === '월세'
              ? sel(
                  'good',
                  '가격 기준',
                  [
                    ['', '가격 기준 없음'],
                    ['y', '조건 대비 싼 집만'],
                  ],
                  F.good,
                )
              : ''
          }<button class="btn ghost" data-std>내 예산 기준</button>${ME() ? '<button class="btn ghost" data-prof>내 조건 바꾸기</button>' : ''}</div></details>${ME() && KIND !== '매매' && F.dong === null ? `<button class="sw" data-mine role="switch" aria-checked="${F.mine}"><i></i>내 조건만</button>` : ''}`
    }</div>
  <section class="ls" id="ls"></section><div id="mp"></div><button class="tog btn" data-view>${F.view === 'map' ? '목록 보기' : '지도 보기'}</button></div>`;
  suggest($('hq'), x => MAP.to(x.lat, x.lng, x.z || 16000), true);
  const fm = document.querySelector('.fmo');
  if (fm) fm.ontoggle = () => (F.fo = fm.open);
  if (!F.tab) match();
  const pl = place();
  mountMap($('mp'), {
    v: F.v,
    home: () => (F.tab ? KOREA : myView()),
    marks: lmarks,
    moved: () => {
      F.v = { ...MAP.v };
      F.n = 30;
      llist(true);
    },
    legend: !F.tab && pl ? `<i></i><i></i><i></i> ${esc(pl.n)}까지 20분, 35분, 50분` : '',
    tint:
      !F.tab && pl
        ? () => {
            const f = MT.to(pl),
              dg = new Map();
            D.forEach(d => {
              if (Math.abs(d.lat - pl.lat) < 0.7 && Math.abs(d.lng - pl.lng) < 0.9) {
                const t = f.min(d);
                if (t <= 50) dg.set(d.i, t <= 20 ? '#8fd2b4' : t <= 35 ? '#bfe5d2' : '#e2f4eb');
              }
            });
            return { dg };
          }
        : null,
  });
  const n = document.createElement('div');
  n.id = 'mcnt';
  $('mp').append(n);
  llist(true);
  quick();
}
function lmarks(m) {
  const F = LF0,
    s = m.v.s;
  let h = '';
  if (F.tab) {
    const g = [];
    applies().forEach(a => {
      const x = m.X(a.lo),
        y = m.Y(a.la);
      if (x < -20 || y < 0 || x > m.w + 20 || y > m.h) return;
      const q = g.find(k => Math.abs(k.x - x) < 78 && Math.abs(k.y - y) < 30);
      q ? q.l.push(a) : g.push({ x, y, l: [a] });
    });
    return g
      .map(k => {
        const a = k.l[0],
          on = k.l.some(a => a.id === F.sel),
          st = `style="left:${k.x.toFixed(0)}px;top:${k.y.toFixed(0)}px"`;
        return k.l.length > 1 && s < 20000
          ? `<button class="mk cl${on ? ' on' : ''}" ${st} data-fly="${a.la},${a.lo},${s * 2.6}">${esc(a.gu || a.sido)}<b>${k.l.length}</b></button>`
          : `<button class="mk pin${on ? ' on' : ''}" ${st} data-ap="${esc(a.id)}">${esc(apin(a))}</button>`;
      })
      .join('');
  }
  if (s >= 20000) {
    const o = [],
      one = q => {
        const x = m.X(q.lng),
          y = m.Y(q.lat);
        if (
          x < 0 ||
          y < 20 ||
          x > m.w ||
          y > m.h ||
          o.length > 90 ||
          o.some(([u, v]) => Math.abs(u - x) < 64 && Math.abs(v - y) < 28)
        )
          return;
        o.push([x, y]);
        h += `<button class="mk pin${q.i === F.sel ? ' on' : ''}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px" data-open="${q.i}">${KIND === '월세' ? `${big(q.dep)}/${Math.round(q.rent)}` : (v => (v >= 10000 ? (v / 10000).toFixed(1) + '억' : big(v)))(amt(q))}</button>`;
      };
    if (F.sel !== null && has(H[F.sel])) one(H[F.sel]);
    agg.d.forEach(e => {
      if (m.vis(e.la, e.lo, 700)) e.hs.forEach(one);
    });
    return h;
  }
  const lv = s < 330 ? 's' : s < 4600 ? 'g' : 'd';
  h = spread([...agg[lv].values()], m, lv === 's')
    .slice(0, 90)
    .map(
      e =>
        `<button class="mk cl" style="left:${e.x.toFixed(0)}px;top:${e.y.toFixed(0)}px" data-fly="${e.la},${e.lo},${lv === 's' ? 1300 : lv === 'g' ? 6500 : 26000}">${esc(e.t)}<b>${e.n.toLocaleString()}</b></button>`,
    )
    .join('');
  const q = F.sel !== null && H[F.sel];
  if (q)
    h += `<span class="mk pin on" style="left:${m.X(q.lng).toFixed(0)}px;top:${m.Y(q.lat).toFixed(0)}px">${price(q)}</span>`;
  return h;
}
function llist(top) {
  const el = $('ls'),
    F = LF0;
  if (!el) return;
  let t,
    so,
    li,
    n = 0,
    more = '',
    src;
  if (F.tab) {
    const a = applies(),
      b = a.filter(x => MAP.vis(x.la, x.lo));
    n = b.length;
    t = '청약주택';
    so = sel(
      'aso',
      '순서',
      [
        ['end', '마감 빠른 순'],
        ['cost', '싼 순'],
        ['cnt', '세대 많은 순'],
      ],
      F.aso || 'end',
    );
    li = (b.length ? b : a).map(arow).join('') || '<li class="none"><b>조건에 맞는 공고가 없어요</b></li>';
    src = '금액과 자격은 신청 전에 공고 원문에서 확인하세요.';
  } else {
    inV = [];
    for (const h of M)
      if (MAP.vis(h.lat, h.lng)) {
        n++;
        if (inV.length < F.n) inV.push(h);
      }
    t = F.dong !== null ? `${esc(D[F.dong].dong)} 매물` : mineOn() ? '내 조건 매물' : '일반매물';
    so = sel(
      'sort',
      '순서',
      [
        ...(ME() ? [['fit', '맞춤순']] : []),
        ['one', '1인 집 먼저'],
        ['cnt', '계약 많은 순'],
        ['cost', '싼 순'],
        ['size', '넓은 순'],
      ],
      F.sort || (ME() ? 'fit' : 'one'),
    );
    li =
      inV.map(row).join('') ||
      `<li class="none"><b>이 지도 안에는 매물이 없어요</b><button class="btn ghost" ${M.length ? 'data-z="0">처음 위치로' : ME() ? 'data-prof>조건 바꾸기' : 'data-clear>필터 지우기'}</button></li>`;
    if (n > F.n) more = '<button class="btn ghost more" data-more>더 보기</button>';
    src = '최근 1년 실거래 자료예요. 그림은 집 정보로 그렸고 실제 사진이 아니에요.';
  }
  $('mcnt').innerHTML = `지도 안 매물 <b>${n.toLocaleString()}</b>`;
  el.innerHTML = `<div class="lh"><h1>${t}</h1>${so}</div><ul>${li}</ul>${more}<p class="src">${src}</p>`;
  el.scrollTop = top ? 0 : F.st;
  el.onscroll = () => {
    F.st = el.scrollTop;
  };
}
const lowT = h => {
  const m = market(h);
  return m && m.c === 'low' && !m.odd ? `<em>시세보다 ${big(Math.max(1, Math.round(-m.gap)))}만 원 싸요</em>` : '';
};
const row = h =>
  `<li class="rw${LF0.sel === h.i ? ' on' : ''}" data-row="${h.i}"><button data-open="${h.i}">${thumb(h)}<span><b>${price(h)}</b><small>${form(h)}, ${Math.round(area(h))}㎡${h.built ? `, ${h.built}년` : ''}</small><small>${esc(h.d.gu)} ${esc(h.d.dong)}</small>${lowT(h)}</span></button>${hrt(h)}</li>`;
const arow = a => {
  const d = dday(a.end);
  return `<li class="rw${LF0.sel === a.id ? ' on' : ''}"><button data-ap="${esc(a.id)}">${thumb(a)}<span><b>${esc(aprice(a))}</b><small>${esc(aty(a))}${a.ar ? `, ${esc(a.ar.split('~')[0].trim())}${many(a.ar)}` : ''}</small><small>${esc(a.w)}</small><em class="${d <= 3 ? 'hot' : ''}">${d ? `마감 ${d}일 전` : '오늘 마감'}</em></span></button></li>`;
};
/* ---------- 요약 카드 ---------- */
const mini = (n, p, c) =>
  `<div class="mn"><span>${n}</span><span class="tr ${c}"><i style="width:${Math.max(3, p)}%"></i></span><b>${lvl(p)}</b></div>`;
function quick() {
  const old = document.querySelector('.qc'),
    F = LF0;
  if (old) old.remove();
  document.querySelectorAll('.rw[data-row]').forEach(r => r.classList.toggle('on', +r.dataset.row === F.sel));
  if (F.sel === null) return;
  const e = document.createElement('section');
  e.className = 'qc';
  $('mp').append(e);
  if (F.tab) {
    const a = B.apply.find(x => x.id === F.sel);
    if (!a) return e.remove();
    e.innerHTML = `<div class="qi">${bld(a)}<button class="ib" data-close aria-label="닫기">${ic('x')}</button></div><h2>${esc(aprice(a))}</h2><p>${esc(a.w)}, ${esc(aty(a))}${a.h ? `, ${num(a.h)}세대` : ''}</p><p class="qv ${dday(a.end) <= 3 ? 'no' : 'ok'}">${esc(a.end)} 마감</p><a class="btn wide" href="${url.notice(a.id)}">자세히 보기</a>`;
    return;
  }
  const h = H[F.sel];
  e.innerHTML = `<div class="qi">${bld(h)}<button class="ib" data-close aria-label="닫기">${ic('x')}</button></div><div class="qh"><div><h2>${price(h)}</h2><p>${esc(h.d.gu)} ${esc(h.d.dong)}, ${form(h)} ${Math.round(area(h))}㎡</p></div>${hrt(h)}</div>${(w => (w ? `<p class="qv ${w.c}">${w.t}</p>` : ''))(verdict(h))}${mini('안전', safeP(h), 'safe')}${mini('편의', convP(h), 'conv')}<a class="btn wide" href="${url.home(h)}">자세히 보기</a>`;
}
/* ---------- 청약 공고 자세히 ---------- */
function applyV(id) {
  const a = B.apply.find(x => x.id === id);
  if (!a) {
    swap(url.apply);
    go();
    return;
  }
  const d = dday(a.end),
    on = Object.keys(AWH).filter(k => a.who[k]),
    ar = parseFloat(a.ar) || 0,
    nb = BYGU.get(a.sido + a.gu) || D.filter(x => x.sido === a.sido),
    vs =
      a.rent && ar
        ? nb
            .flatMap(x => x.homes)
            .filter(h => h.wn && h.rent > 0 && Math.abs(h.wa - ar) <= ar * 0.3)
            .map(eq)
        : [],
    md = vs.length > 7 ? med(vs) : null,
    me0 = a.rent ? a.rm + (amin(a.dep) * RATE) / 12 : 0,
    r = place() ? MT.to(place()).min({ lat: a.la, lng: a.lo }) : null;
  $('app').innerHTML =
    `<div class="pg dtl"><section class="t1"><div class="t1a"><div class="dimg">${bld(a)}</div><p>${esc(a.w)}</p><h1>${esc(aprice(a))}</h1><p class="st1">${esc(a.t)}</p><div class="act">${/^https:\/\//.test(a.url || '') ? `<a class="btn" href="${esc(a.url)}" target="_blank" rel="noopener">공고 원문 보기</a>` : ''}</div></div>
    <div class="t1b"><h2>신청할 수 있나요?</h2><ul class="cks">${on.map(k => `<li class="${a.who[k] === 'Y' ? 'y' : ''}">${ic(a.who[k] === 'Y' ? 'tick' : 'find', 17)}<span>${AWH[k]}</span><b>${a.who[k] === 'Y' ? '신청 대상' : '공고 확인'}</b></li>`).join('') || '<li><span></span><span>대상</span><b>공고 확인</b></li>'}</ul></div>
    <div class="t1c"><h2>${d ? `마감까지 ${d}일` : '오늘 마감이에요'}</h2><dl class="kv one">${[
      ['접수 시작', a.start || '공고 확인'],
      ['접수 마감', a.end],
      ['공급', a.h ? num(a.h) + '세대' : '공고 확인'],
      ['면적', a.ar || '공고 확인'],
      ...(a.rent
        ? [
            ['보증금', a.dep],
            ['월 임대료', a.rent],
          ]
        : [['분양가', a.pr || '공고 확인']]),
      ...(r !== null ? [[`${esc(place().n)}까지`, tTxt(r)]] : []),
    ]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`)
      .join('')}</dl></div></section>
  ${md ? `<h2 class="th">주변 월세와 비교</h2><section class="cd"><div class="cmp2"><span>이 공고</span><i class="me2" style="width:${lim((me0 / Math.max(me0, md)) * 100, 4, 100)}%"></i><b>${num(me0)}만</b><span>주변 중간</span><i style="width:${lim((md / Math.max(me0, md)) * 100, 4, 100)}%"></i><b>${num(md)}만</b></div><p class="sm">${esc(a.gu || a.sido)}에서 크기가 비슷한 집 ${vs.length.toLocaleString()}곳과 비교했어요. 보증금은 이자로 바꿔 더했어요.</p></section>` : ''}<p class="src">그림은 실제 사진이 아니에요. 금액이 여러 개면 가장 낮은 금액을 먼저 보여드려요.</p></div>`;
}
function openHome(i) {
  LF0.sel = i;
  quick();
  if (!MAP.vis(H[i].lat, H[i].lng)) MAP.to(H[i].lat, H[i].lng, 26000);
  else MAP.draw();
  if (slim() && LF0.view === 'list') {
    LF0.view = 'map';
    listing();
    MAP.to(H[i].lat, H[i].lng, Math.max(MAP.v.s, 26000));
  }
}

function hist(h, m) {
  const k = m.k,
    f = k === '월세' ? fair(h) : null,
    off = (h.dep * RATE) / 12,
    s = [...m.vs].sort((a, b) => a - b),
    hiV = Math.max(s[Math.floor(s.length * 0.96)], m.v) * 1.05,
    lo = Math.min(s[0], m.v),
    st = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000].find(x => (hiV - 0) / x <= 26) || 50000,
    n = Math.ceil(hiV / st) + 1,
    mx = n * st,
    bin = Array(n).fill(0);
  m.vs.forEach(x => bin[Math.min(n - 1, (x / st) | 0)]++);
  const w = 440,
    Hh = 168,
    Bb = 138,
    T0 = 34,
    X = q => (q / mx) * w,
    mb = Math.max(...bin),
    hx = X(m.v),
    r = hx > w * 0.62;
  let ax = '';
  const tk = [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000].find(x => mx / x <= 5);
  for (let q = 0; q <= mx; q += tk)
    ax += `<text x="${X(q)}" y="${Bb + 19}" text-anchor="${q ? 'middle' : 'start'}">${big(q)}${!q || (q >= 10000 && q % 10000 === 0) ? '' : '만'}</text>`;
  return `<svg viewBox="0 0 ${w} ${Hh}" class="hist" role="img" aria-label="비슷한 집 ${m.vs.length}곳의 ${k} 분포">${f ? `<rect class="ok" x="${X(f.lo + off)}" y="${T0 - 10}" width="${Math.max(0, Math.min(w, X(f.hi + off)) - X(f.lo + off))}" height="${Bb - T0 + 10}"/>` : ''}${bin.map((c, i) => (c ? `<rect class="b" x="${X(i * st) + 0.8}" y="${Bb - (c / mb) * (Bb - T0)}" width="${Math.max(1, X(st) - 1.6)}" height="${(c / mb) * (Bb - T0)}"/>` : '')).join('')}<line x1="0" x2="${w}" y1="${Bb}" y2="${Bb}"/>${ax}<line class="me" x1="${hx}" x2="${hx}" y1="12" y2="${Bb}"/><text class="met" x="${hx + (r ? -6 : 6)}" y="20" text-anchor="${r ? 'end' : 'start'}">이 집</text></svg><p class="sm">비슷한 집 ${Math.round((1 - m.cheap) * 100)}%가 이보다 싸거나 같아요.${f ? ` 색칠한 칸은 면적, 준공, 역 거리까지 넣어 계산한 적정 범위예요.` : ''}</p>`;
}
