/* =====================================================================
   bill.js : 메뉴2 한 달 영수증 (시 → 구 → 동 순서로 좁히는 예산별 생활지도)
   주소 : /bill/  /bill/서울/  /bill/서울/관악구/  /bill/서울/관악구/신림동/   집에서 올 때 /bill/home/번호/
   ===================================================================== */
const BF = { form: null, dep: null, cap: null, s: '', g: '', d: null, view: 'map', h: null, n: 8, so: 'n' };
const inB = h => h.wn && h.rent > 0 && form(h, '월세') === BF.form && h.dep <= BF.dep && tot(h) <= BF.cap,
  LV = () => (BF.d !== null ? 'home' : BF.g ? 'dong' : BF.s ? 'gu' : 'sido'),
  UN = { sido: '시·도', gu: '시·군·구', dong: '동' };
const bh = (...a) => url.bill(...a),
  dh = d => bh(d.sido, d.gu, d.dong);
function sat(d) {
  const w = W(),
    v = {
      safe: d.s.safe,
      conv: d.s.conv,
      well: d.s.well,
      pet: d.s.pet,
      c: place() ? lim(100 - (MT.to(place()).min(d) - 10) * 1.5, 0, 100) : d.s.commute,
    };
  let a = 0,
    b = 0;
  for (const k in v)
    if (ok(v[k]) && w[k]) {
      a += w[k] * v[k];
      b += w[k];
    }
  return b ? a / b : null;
}
let BD = new Map(),
  UL = [],
  AV = {};
// 색 : 평균보다 7% 넘게 싸면 초록, 비싸면 주황, 그 사이는 노랑. 안전 · 편의는 평균에서 5점
const GC = { g: '#8bcfb0', y: '#ffd75e', r: '#f0a68c', n: '#e7eae8' },
  gM = v => (!ok(v) ? 'n' : v < AV.m * 0.93 ? 'g' : v > AV.m * 1.07 ? 'r' : 'y'),
  gS = (v, a) => (!ok(v) || !ok(a) ? 'n' : v >= a + 5 ? 'g' : v <= a - 5 ? 'r' : 'y'),
  GT0 = { g: '좋음', y: '평균', r: '아쉬움', n: '' },
  gp = (g, t, k) => `<span class="gp ${g}">${t}${k ? `<small>${k}</small>` : ''}</span>`;
function budget() {
  BD = new Map();
  const F = BF,
    lv = LV(),
    g = new Map();
  D.forEach(d => {
    if ((F.s && d.sido !== F.s) || (F.g && d.gu !== F.g)) return;
    const a = d.homes.filter(h => h.wn && h.rent > 0 && form(h, '월세') === F.form);
    if (!a.length) return;
    const i = a.filter(inB);
    BD.set(d.i, { d, n: a.length, i, r: i.length / a.length, a, m: med(a.map(tot)), u: a.length > 2 ? sat(d) : null });
  });
  const uk = lv === 'sido' ? d => d.sido : lv === 'gu' ? d => d.gu : d => d.i;
  BD.forEach(e => {
    const k = uk(e.d);
    let o = g.get(k);
    if (!o)
      g.set(
        k,
        (o = {
          t: lv === 'sido' ? e.d.sido : lv === 'gu' ? e.d.gu : e.d.dong,
          d: e.d,
          n: 0,
          k: 0,
          v: [],
          s: 0,
          c: 0,
          sn: 0,
          la: 0,
          lo: 0,
          q: 0,
        }),
      );
    o.n += e.i.length;
    o.k += e.n;
    for (const h of e.a) o.v.push(tot(h));
    if (ok(e.d.s.safe)) {
      o.s += e.d.s.safe;
      o.c += e.d.s.conv;
      o.sn++;
    }
    o.la += e.d.lat;
    o.lo += e.d.lng;
    o.q++;
  });
  UL = [...g.values()].map(o => ({
    ...o,
    m: med(o.v),
    r: o.n / o.k,
    s: o.sn ? Math.round(o.s / o.sn) : null,
    c: o.sn ? Math.round(o.c / o.sn) : null,
    la: o.la / o.q,
    lo: o.lo / o.q,
    v: null,
    href: lv === 'sido' ? bh(o.t) : lv === 'gu' ? bh(F.s, o.t) : dh(o.d),
  }));
  const mean = k => {
    const a = UL.map(x => x[k]).filter(ok);
    return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  };
  AV = { m: med([...BD.values()].flatMap(e => e.a.map(tot))) || 1, s: mean('s'), c: mean('c') };
}
const DEPS = [
    0, 100, 200, 300, 500, 700, 1000, 1500, 2000, 2500, 3000, 4000, 5000, 6000, 7000, 8000, 10000, 12000, 15000, 20000,
    30000,
  ],
  depI = v => {
    let b = 0;
    DEPS.forEach((x, i) => {
      if (Math.abs(x - v) < Math.abs(DEPS[b] - v)) b = i;
    });
    return b * 2;
  };
function bill(a, b, c) {
  const p = P(),
    F = BF,
    u = U();
  if (F.form === null) Object.assign(F, { form: p.form || '원룸', dep: p.dep, cap: p.cap + HC() });
  if (a === 'h' && HID.get(b)) {
    const h = HID.get(b);
    F.h = h.i;
    F.s = h.d.sido;
    F.g = h.d.gu;
    F.d = h.d.i;
  } else {
    F.s = SIDO.includes(a) ? a : '';
    F.g = F.s && b && BYGU.has(a + b) ? b : '';
    const x = F.g && c && BYGU.get(a + b).find(d => d.dong === c);
    const nd = x ? x.i : null;
    if (nd !== F.d) F.n = 8;
    F.d = nd;
    if (nd === null) F.h = null;
  }
  const lv = LV(),
    ds = s => [...new Set(D.filter(d => d.sido === s).map(d => d.gu))].sort((x, y) => x.localeCompare(y, 'ko')),
    pick = (id, n, o, v, dis) =>
      `<label><span>${n}</span><select id="${id}"${dis ? ' disabled' : ''}><option value="">${id === 'bs1' ? '전국' : '전체'}</option>${o.map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></label>`;
  $('app').innerHTML =
    `<div class="pg bill"><div class="hd"><div><h1><em>내 예산이면</em> 어디에서 살 수 있을까요?</h1></div></div>
  <section class="bc2"><div class="bf"><span>집 형태</span><div class="cps0">${FORMS.map(f => `<button data-bform="${f}" aria-pressed="${f === F.form}">${f}</button>`).join('')}</div></div>
    <div class="bcr">${[
      ['bdep', '보증금', F.dep, 0, 40, 1, depI(F.dep), 30000, 10],
      ['bcap', '한 달 주거비', F.cap, 20, 200, 5, F.cap, 500, 1],
    ]
      .map(
        ([k, n, v, mn, mx, st, rv, top, sp]) =>
          `<div class="rg"><label for="${k}n">${n}</label><span class="inp"><input type="number" id="${k}n" min="0" max="${top}" step="${sp}" value="${v}" inputmode="numeric">만 원까지</span><input type="range" id="${k}" min="${mn}" max="${mx}" step="${st}" value="${rv}" aria-label="${n} 조절"></div>`,
      )
      .join('')}</div>
    <div class="bci"><label><span>보증금 중 대출받을 돈</span><span class="inp"><input type="number" id="bloan" min="0" max="100000" step="10" value="${u.loan}" inputmode="numeric">만 원</span></label><label><span>대출 이자</span><span class="inp">연 <input type="number" id="brate" min="0" max="20" step="0.1" value="${u.rate}" inputmode="decimal">%</span></label><p id="bint"></p></div>
    <div class="bcs">${pick('bs1', '시·도', SIDO, F.s)}${pick('bs2', '시·군·구', F.s ? ds(F.s) : [], F.g, !F.s)}${pick(
      'bs3',
      '동',
      F.g
        ? BYGU.get(F.s + F.g)
            .map(d => d.dong)
            .sort((x, y) => x.localeCompare(y, 'ko'))
        : [],
      F.d !== null ? D[F.d].dong : '',
      !F.g,
    )}</div></section>
  <div class="bsum" id="bsum"></div>
  <section class="bm"><div class="bmv"><div class="bmh"><h2>예산별 생활지도 <small>${lv === 'home' ? '동네 안의 집' : UN[lv] + ' 단위'}</small></h2>${seg(
    [
      ['map', '지도'],
      ['dot', '분포도'],
    ],
    F.view,
    'bv',
  )}</div><div id="bmap"></div></div><aside id="bs"></aside></section><section id="rc"></section></div>`;
  bredo(true);
}
function bredo(map) {
  budget();
  bint();
  bsum();
  map || !MAP || BF.view !== 'map' ? bview() : MAP.reset();
  bside();
  receipt();
}
const bint = () => {
  const u = U(),
    v = loanI(BF.dep),
    e = $('bint');
  if (e)
    e.innerHTML =
      u.loan > 0
        ? `보증금이 ${big(BF.dep)}만 원이면 이자는 한 달 <b>${m1(v)}만 원</b>이에요. 주거비에 더해 계산해요.`
        : '전부 내 돈으로 내면 0을 두세요.';
};
function bsum() {
  const F = BF,
    n = UL.reduce((x, y) => x + y.n, 0),
    pl = U().plans,
    w = F.d !== null ? D[F.d].dong : F.g || F.s || '전국',
    k = F.d !== null ? BD.get(F.d) : null;
  $('bsum').innerHTML =
    `<p><b>${esc(w)} ${F.form}</b> ${(k ? k.i.length : F.d !== null ? 0 : n).toLocaleString()}곳이 예산 안에 들어와요. <small>한 달 주거비 = 월세 + 관리비 ${U().fee}만 + 공과금 ${U().util}만${U().loan ? ' + 보증금 이자' : ''} <button class="lk" data-std>기준 바꾸기</button></small></p><button class="btn" data-plan>${ic('plus', 16)}이 예산안 저장</button>${pl.length ? `<div class="pls"><span>저장한 예산안</span>${pl.map((q, i) => `<span class="pl1"><button data-pload="${i}">${esc(planT(q))}</button><button data-pdel="${i}" aria-label="예산안 지우기">${ic('x', 14)}</button></span>`).join('')}</div>` : ''}`;
}
const planT = q => `${q.g || q.s || '전국'} ${q.form} ${big(q.dep)}/${q.cap}만`;
function bviewV() {
  const F = BF;
  if (F.d !== null) return { cx: D[F.d].lng, cy: D[F.d].lat, s: 24000 };
  if (!F.s) return KOREA;
  const a = D.filter(d => d.sido === F.s && (!F.g || d.gu === F.g)),
    g = k => {
      const v = a.map(d => d[k]).sort((x, y) => x - y);
      return [v[0], v[v.length - 1]];
    },
    [a1, a2] = g('lat'),
    [b1, b2] = g('lng'),
    pad = F.g ? 0.03 : 0.08;
  return { cx: (b1 + b2) / 2, cy: (a1 + a2) / 2, s: Math.min(620 / (b2 - b1 + pad), 420 / (a2 - a1 + pad) / 1.255) };
}
function bview() {
  const el = $('bmap'),
    F = BF,
    lv = LV();
  el.className = '';
  el.innerHTML = '';
  if (F.view === 'map')
    mountMap(el, {
      v: bviewV(),
      home: bviewV,
      pick: () => (F.d !== null ? D[F.d] : null),
      tap: d => {
        move(lv === 'sido' ? bh(d.sido) : lv === 'gu' && d.sido === F.s ? bh(d.sido, d.gu) : dh(d));
      },
      legend: `<i style="background:${GC.g}"></i>저렴한 편<i style="background:${GC.y}"></i>평균<i style="background:${GC.r}"></i>비싼 편`,
      tint: () => {
        const dg = new Map(),
          gu = new Map(),
          q = {};
        if (lv === 'sido' || lv === 'gu') {
          const t = new Map(UL.map(x => [x.t, GC[gM(x.m)]]));
          BD.forEach((e, i) => {
            const c = t.get(lv === 'sido' ? e.d.sido : e.d.gu);
            dg.set(i, c);
            gu.set(e.d.sido + e.d.gu, c);
          });
        } else
          BD.forEach((e, i) => {
            dg.set(i, GC[gM(e.m)]);
            (q[e.d.sido + e.d.gu] ||= []).push(e.m);
          });
        for (const k in q) gu.set(k, GC[gM(med(q[k]))]);
        return { dg, gu };
      },
      marks: m => {
        if (F.d !== null) {
          const e = BD.get(F.d),
            o = [];
          return e
            ? e.i
                .map(h => {
                  const [x, y] = m.at(h.lat, h.lng);
                  if (
                    x < 0 ||
                    y < 14 ||
                    x > m.w ||
                    y > m.h ||
                    (h.i !== F.h && o.some(([a, b]) => Math.abs(a - x) < 66 && Math.abs(b - y) < 28))
                  )
                    return '';
                  o.push([x, y]);
                  return `<button class="mk pin${h.i === F.h ? ' on' : ''}" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px" data-rc="${h.i}">${big(h.dep)}/${Math.round(h.rent)}</button>`;
                })
                .join('')
            : '';
        }
        const hr = new Map(UL.map(x => [x.t, x.href]));
        return spread(
          UL.filter(x => x.n).map(x => ({ t: x.t, t0: x.t, n: x.n, la: x.la, lo: x.lo })),
          m,
          lv === 'sido',
        )
          .slice(0, 60)
          .map(
            e =>
              `<a class="mk cl" style="left:${e.x.toFixed(0)}px;top:${e.y.toFixed(0)}px" href="${hr.get(e.t0)}">${esc(e.t)}<b>${e.n.toLocaleString()}</b></a>`,
          )
          .join('');
      },
    });
  else {
    MAP = null;
    el.className = 'sc';
    el.innerHTML = bscat();
  }
}
function bscat() {
  const rows = [...BD.values()].filter(e => ok(e.u));
  if (rows.length < 2) return '<div class="none"><b>이 지역에는 자료가 부족해요</b></div>';
  const b = BF.cap,
    cs = rows.map(x => x.m).sort((x, y) => x - y),
    x0 = Math.floor(Math.min(cs[0], b) / 10) * 10 - 5,
    x1 = Math.ceil(Math.max(cs[Math.floor(cs.length * 0.97)], b) / 10) * 10 + 8,
    ss = rows.map(x => x.u),
    y0 = Math.max(0, Math.floor(Math.min(...ss) / 10) * 10 - 4),
    y1 = Math.ceil(Math.max(...ss) / 10) * 10 + 4,
    Wd = slim() ? 400 : 720,
    Hh = slim() ? 400 : 500,
    ml = 34,
    mr = 14,
    mt = 26,
    mb = 38,
    X = v => ml + ((v - x0) / (x1 - x0)) * (Wd - ml - mr),
    Y = v => mt + ((y1 - v) / (y1 - y0)) * (Hh - mt - mb),
    sx = [10, 20, 50].find(s => (x1 - x0) / s <= (slim() ? 5 : 11)) || 100;
  let g = '';
  for (let v = Math.ceil(x0 / sx) * sx; v <= x1; v += sx)
    g += `<line x1="${X(v)}" x2="${X(v)}" y1="${mt}" y2="${Hh - mb}"/><text x="${X(v)}" y="${Hh - mb + 20}" text-anchor="middle">${v}만</text>`;
  for (let v = Math.ceil(y0 / 20) * 20; v <= y1; v += 20)
    g += `<line x1="${ml}" x2="${Wd - mr}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${ml - 7}" y="${Y(v) + 4}" text-anchor="end">${v}</text>`;
  const mxn = Math.max(...rows.map(r => r.n)),
    R = n => 3 + Math.sqrt(n / mxn) * 9,
    top = rows
      .filter(r => r.m <= b && r.i.length > 2)
      .sort((x, y) => y.u - x.u)
      .slice(0, 3),
    cur = BF.d !== null && BD.get(BF.d),
    hi = cur && ok(cur.u) && !top.includes(cur) ? [...top, cur] : top,
    lab = [];
  const nm = hi
    .map(x => {
      const lx = X(x.m),
        r = lx > Wd * 0.72,
        x2 = lx + (r ? -14 : 14);
      let y = Y(x.u) - 8,
        n = 0;
      while (lab.some(q => Math.abs(q - y) < 19) && n++ < 9) y += 19;
      lab.push(y);
      return `<line class="ld" x1="${lx}" y1="${Y(x.u)}" x2="${x2}" y2="${y - 4}"/><text class="nm" x="${x2}" y="${y}" text-anchor="${r ? 'end' : 'start'}">${esc(x.d.dong)}</text>`;
    })
    .join('');
  return `<svg viewBox="0 0 ${Wd} ${Hh}" class="scat" role="img" aria-label="한 달 주거비와 생활 만족도 분포도, 동네 ${rows.length}곳"><g class="gd">${g}</g>${rows
    .filter(x => x.m <= x1 && !hi.includes(x))
    .map(
      x =>
        `<circle data-bd="${x.d.i}" cx="${X(x.m).toFixed(1)}" cy="${Y(x.u).toFixed(1)}" r="${R(x.n).toFixed(1)}" class="${x.m <= b ? 'in' : ''}"><title>${esc(x.d.gu)} ${esc(x.d.dong)}, 한 달 ${num(x.m)}만</title></circle>`,
    )
    .join(
      '',
    )}<line class="cap" x1="${X(b)}" x2="${X(b)}" y1="${mt}" y2="${Hh - mb}"/><text class="capt" x="${X(b) + 6}" y="${mt + 12}">내 예산 ${b}만</text>${nm}${hi.map(x => `<circle data-bd="${x.d.i}" cx="${X(x.m)}" cy="${Y(x.u)}" r="${x === cur ? 11 : 8}" class="in t${x === cur ? ' cur' : ''}"/>`).join('')}<text x="4" y="14">생활 만족도</text><text x="${Wd - mr}" y="${Hh - mb - 8}" text-anchor="end">한 달 주거비 →</text></svg><p class="sm">동그라미 하나가 동네 하나예요. 왼쪽 위일수록 같은 돈으로 더 만족스러워요.</p>`;
}
function bside() {
  const el = $('bs'),
    F = BF,
    lv = LV();
  if (lv !== 'home') {
    const S = {
        n: (a, b) => b.n - a.n,
        m: (a, b) => a.m - b.m,
        s: (a, b) => (b.s ?? -1) - (a.s ?? -1),
        c: (a, b) => (b.c ?? -1) - (a.c ?? -1),
      },
      l = [...UL].sort(S[F.so]);
    el.innerHTML = `<div class="glg"><span class="gp g">평균보다 좋음</span><span class="gp y">평균</span><span class="gp r">평균보다 아쉬움</span></div><div class="uth"><h3>${F.g || F.s || '전국'} ${UN[lv]}별로 보기</h3>${seg(
      [
        ['n', '집 많은 순'],
        ['m', '저렴한 순'],
        ['s', '안전한 순'],
        ['c', '편한 순'],
      ],
      F.so,
      'bso',
    )}</div>${l.length ? `<div class="utw"><table class="ut"><thead><tr><th>${UN[lv]}</th><th>한 달 비용</th><th>안전</th><th>편의</th><th>매물 수</th></tr></thead><tbody>${l.map(x => `<tr><th scope="row"><a href="${x.href}">${esc(x.t)}</a></th><td>${gp(gM(x.m), num(x.m) + '만')}</td><td>${gp(gS(x.s, AV.s), x.s ?? '-')}</td><td>${gp(gS(x.c, AV.c), x.c ?? '-')}</td><td><b>${x.n.toLocaleString()}</b></td></tr>`).join('')}</tbody></table></div><p class="sm">이 지역 평균: 한 달 ${num(AV.m)}만 원, 안전 ${num(AV.s || 0)}점, 편의 ${num(AV.c || 0)}점</p>` : '<div class="none"><b>이 형태의 집 자료가 없어요</b><p>다른 집 형태로 바꿔 보세요.</p></div>'}`;
    return;
  }
  const d = D[F.d],
    e = BD.get(F.d),
    hs = e ? [...e.i].sort((a, b) => safeP(b) + convP(b) - safeP(a) - convP(a)) : [],
    x = UL.find(x => x.d === d);
  el.innerHTML = `<h3>${esc(d.gu)} ${esc(d.dong)}</h3>${e ? `<dl class="dq"><div><dt>매물 수</dt><dd>${e.i.length}곳 <small>/ ${e.n}곳</small></dd></div><div><dt>한 달 중간값</dt><dd>${gp(gM(e.m), num(e.m) + '만')}</dd></div><div><dt>안전</dt><dd>${gp(gS(x.s, AV.s), x.s ?? '-')}</dd></div><div><dt>편의</dt><dd>${gp(gS(x.c, AV.c), x.c ?? '-')}</dd></div></dl>` : ''}<ul class="bh">${
    hs
      .slice(0, F.n)
      .map(
        h =>
          `<li${F.h === h.i ? ' class="on"' : ''}><button data-rc="${h.i}"><b>${price(h, '월세')}</b><small>한 달 ${num(tot(h))}만, ${esc(cls(h))}, ${h.wa}㎡</small></button>${hrt(h)}</li>`,
      )
      .join('') || '<li class="none"><p>예산 안에 드는 집이 없어요. 보증금이나 주거비를 조금 올려 보세요.</p></li>'
  }${hs.length > F.n ? '<li class="mo0"><button class="btn ghost wide" data-bmore>더 보기</button></li>' : ''}</ul><div class="act"><a class="btn ghost" href="${url.dong(d)}">이 동네 매물 보기</a><a class="lk" href="${url.story('all', d)}">동네이야기</a></div>`;
}
function receipt() {
  const el = $('rc'),
    h = BF.h !== null && H[BF.h];
  if (!el) return;
  if (!h) {
    el.innerHTML = '<p class="rc0">동네까지 들어가서 집을 고르면 한 달 영수증이 나와요.</p>';
    return;
  }
  const u = U(),
    p = P(),
    k = h.wn ? '월세' : h.jn ? '전세' : null;
  if (!k) {
    el.innerHTML = '<p class="rc0">매매만 있는 집이라 영수증을 만들지 않았어요.</p>';
    return;
  }
  const r = place() ? MT.to(place()).full(h) : null,
    bus = r && r.min <= 120 ? (ride(r) * 2 * p.days * 52) / 12 / 10000 : 0,
    dp = k === '월세' ? h.dep : h.j,
    loan = loanI(dp),
    q = opts(h),
    rent = k === '월세' ? h.rent : 0,
    s = rent + u.fee + u.util + bus + loan + q.miss,
    ln = (n, v, x) => `<div class="ln"><span>${n}${x ? `<small>${x}</small>` : ''}</span><b>${m1(v)}만</b></div>`;
  const step = (kk, n, v, x) =>
      `<div class="stw"><span>${n}<small>${x}</small></span><span class="st"><button data-st="${kk},-1" aria-label="${n} 줄이기">${ic('minus', 15)}</button><b>${v}만</b><button data-st="${kk},1" aria-label="${n} 늘리기">${ic('plus', 15)}</button></span></div>`,
    my = likes()
      .filter(x => x.wn && x !== h)
      .slice(-4),
    all = [h, ...my]
      .filter(x => x.wn)
      .map(x => ({ x, s: real(x) }))
      .sort((a, b) => a.s - b.s),
    mx = Math.max(...all.map(a => a.s), 1);
  el.innerHTML = `<div class="bg"><section class="tk"><div class="tkh"><b>한 달 영수증</b><span>${esc(h.d.gu)} ${esc(h.d.dong)} ${esc(cls(h))}</span></div>${rent ? ln('월세', rent) : ''}${ln('보증금 이자', loan, u.loan ? `${big(Math.min(u.loan, dp))}만 원 대출, 연 ${u.rate}%` : '대출이 없어서 0원이에요')}${step('fee', '관리비', u.fee, '집에 맞게 고쳐 주세요')}${step('util', '공과금', u.util, '전기, 가스, 인터넷')}${q.nm ? ln('없는 옵션', q.miss, `${q.nm}개를 새로 사서 ${std().term / 12}년 쓸 때`) : ''}${r ? ln('교통비', bus, r.min > 120 ? '너무 멀어서 뺐어요' : `${esc(place().n)} 왕복, 주 ${p.days}일`) : ''}<div class="sum"><span>합계</span><b>${num(s)}만 원</b></div><p class="say">${rent ? `월세보다 <b>${num(s - rent)}만 원</b> 더 나가요. ` : ''}1년이면 <b>${big(Math.round(s * 12))}만 원</b>이에요.</p></section>
  <div class="rcr"><section class="cd rch"><div class="rcp">${bld(h)}</div><div class="rci"><div class="dh"><h2>${price(h)}</h2>${hrt(h)}</div><p>${esc(h.d.gu)} ${esc(h.d.dong)} ${esc(cls(h))}</p><p>${form(h)}, ${Math.round(area(h))}㎡${h.built ? `, ${h.built}년 준공` : ''}</p><a class="btn" href="${url.home(h)}">매물 보러가기</a></div></section><section class="cd"><h2>옵션 <small class="ex">업체 등록 예시</small></h2>${optRow(h)}${all.length > 1 ? `<h2 class="mt">찜한 집과 견주면</h2>${all.map(a => `<a class="cmp${a.x === h ? ' on' : ''}" href="${url.home(a.x)}"><span><b>${esc(a.x.d.dong)}</b><small>${esc(cls(a.x))}</small></span><span class="bk"><i class="rent" style="width:${(a.x.rent / mx) * 100}%"></i><i class="fee" style="width:${((a.s - a.x.rent) / mx) * 100}%"></i></span><b>${num(a.s)}만</b></a>`).join('')}<div class="key"><span><i class="rent"></i>월세</span><span><i class="fee"></i>그 밖의 비용</span></div>` : '<p class="sm mt">하트로 집을 더 찜하면 여기에서 나란히 비교할 수 있어요.</p>'}</section></div></div>`;
}
