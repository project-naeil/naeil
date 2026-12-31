/* =====================================================================
   town.js : 메뉴3 동네궁합 (내 조건을 모두 채운 동네 5곳)
   ===================================================================== */
const TF = { sel: null, hard: [] };
const sidoT = () => TF.sido || '서울';
let poolMemo = { k: '' };
const pool = () => poolOf(place(), sidoT());
function poolOf(pl, sd) {
  const k = pl ? pl.lat + ',' + pl.lng : sd;
  if (poolMemo.k === k) return poolMemo.a;
  const f = pl && MT.to(pl),
    a = D.filter(
      d =>
        ok(d.m.monthly) &&
        !d.pub &&
        (pl ? Math.abs(d.lat - pl.lat) < 0.9 && Math.abs(d.lng - pl.lng) < 1.1 : d.sido === sd) &&
        ['safe', 'conv', 'well', 'pet'].every(k => ok(d.s[k])),
    )
      .map(d => ({ d, t: pl ? f.min(d) : 0, v: {} }))
      .filter(x => x.t <= 80);
  const G = {
    c: x => -x.t,
    cost: x => -x.d.m.monthly,
    safe: x => x.d.s.safe,
    conv: x => x.d.s.conv,
    well: x => x.d.s.well,
    pet: x => x.d.s.pet,
  };
  for (const k in G) {
    const s = a.map(G[k]).sort((x, y) => x - y),
      lo = new Map(),
      hi = new Map();
    s.forEach((v, i) => {
      if (!lo.has(v)) lo.set(v, i);
      hi.set(v, i);
    });
    a.forEach(x => {
      const v = G[k](x);
      x.v[k] = (lo.get(v) + hi.get(v)) / 2 / Math.max(1, a.length - 1);
    });
  }
  poolMemo = { k, a };
  return a;
}
const util = (x, w) => {
  let a = 0,
    b = 0;
  for (const k in w) {
    a += w[k] * x.v[k];
    b += w[k];
  }
  return a / b;
};
const FACT = {
  c: x => `${esc(place().n)}까지 ${x.t}분`,
  cost: x => `월세 중간값 ${num(x.d.m.monthly)}만 원`,
  safe: x => `CCTV ${num(x.d.m.cctv)}대, 지구대 ${num(x.d.m.policeDist)}m`,
  conv: x => `편의점 ${x.d.m.conv}곳, 카페 ${x.d.m.cafe}곳`,
  well: x => `병원 ${x.d.m.hospital}곳, 헬스장 ${x.d.m.gym}곳`,
  pet: x => `동물병원 ${x.d.m.vet}곳, 공원 ${x.d.m.park}곳`,
};
function conds() {
  const p = P(),
    o = [
      ...(place() && p.maxT ? [[`이동 ${p.maxT}분 안`, x => x.t <= p.maxT, FACT.c]] : []),
      ...(p.cap ? [[`월세 ${p.cap}만 원 이하`, x => x.d.m.monthly <= p.cap, FACT.cost]] : []),
    ];
  if (p.form)
    o.push([
      `${p.form} 매물 있음`,
      x => x.d.homes.some(h => h.wn && inCap(h.rent) && inDep(h.dep) && form(h, '월세') === p.form),
      x =>
        `${p.form} ${x.d.homes.filter(h => h.wn && inCap(h.rent) && inDep(h.dep) && form(h, '월세') === p.form).length}곳`,
    ]);
  if (p.late !== '0' && !TF.hard.includes('safe')) o.push(['밤길 평균 이상', x => x.v.safe >= 0.5, FACT.safe]);
  if (p.pet && !TF.hard.includes('pet')) o.push(['동물병원 있음', x => x.d.m.vet > 0, FACT.pet]);
  TF.hard.forEach(k => o.push([`${FEAT[k]} 상위 30%`, x => x.v[k] >= 0.7, FACT[k]]));
  return o;
}
function town() {
  if (!ME()) {
    $('app').innerHTML = gate(
      '동네궁합',
      '나와 잘 맞는 동네 5곳을 찾아드려요.',
      ['다니는 곳까지 시간', '감당할 수 있는 월세', '밤길과 생활 편의'],
      '마이페이지에서 조건을 설정하면 나에게 맞는 동네를 추천해 드려요.',
    );
    return;
  }
  $('app').innerHTML =
    `<div class="pg town"><div class="hd"><h1><em>${esc(mem.me)}님</em>과 잘 맞는 동네 5곳</h1><button class="btn ghost" data-prof>${ic('filter', 17)}조건 바꾸기</button></div><div id="tb"></div></div>`;
  townRec();
}
function townFit(a) {
  if (!a.length) return place() ? { cx: place().lng, cy: place().lat, s: 1700 } : sidoV(sidoT());
  const p = [...a.map(x => x.d), ...(place() ? [place()] : [])],
    la = p.map(d => d.lat),
    lo = p.map(d => d.lng),
    w = Math.max(...lo) - Math.min(...lo) + 0.05,
    h = Math.max(...la) - Math.min(...la) + 0.06;
  return {
    cx: (Math.max(...lo) + Math.min(...lo)) / 2,
    cy: (Math.max(...la) + Math.min(...la)) / 2,
    s: Math.min((($('tmap').clientWidth || 900) * 0.8) / w, 330 / h / 1.255, 9000),
  };
}
function townRec() {
  const w = W(),
    cs = conds();
  let a = pool();
  const fn = [];
  cs.forEach(([n, f]) => {
    a = a.filter(f);
    fn.push([n, a.length]);
  });
  a.forEach(x => (x.u = util(x, w)));
  a.sort((x, y) => y.u - x.u);
  a = a.slice(0, 5);
  const s = a.find(x => x.d.i === TF.sel) || a[0] || null,
    p = P(),
    cntH = x =>
      x.d.homes.filter(h => h.wn && inCap(h.rent) && inDep(h.dep) && (!p.form || form(h, '월세') === p.form)).length;
  $('tb').innerHTML =
    `<div class="tcd">${place() ? '' : `<select id="tsido" aria-label="찾을 지역">${SIDO.map(s => `<option${s === sidoT() ? ' selected' : ''}>${s}</option>`).join('')}</select>`}<p>${[
      place() ? `${esc(place().n)}${p.maxT ? ` ${p.maxT}분 안` : ''}` : '',
      p.cap ? `월세 ${p.cap}만 원까지` : '월세 상관없음',
      p.dep ? `보증금 ${big(p.dep)}만 원까지` : '보증금 상관없음',
      p.form,
      ...(p.picks || []).map(k => FEAT[k]),
    ]
      .filter(Boolean)
      .map(x => `<span>${x}</span>`)
      .join('')}</p></div>
  ${s ? `<div id="tmap"></div><ol class="t5">${a.map((x, i) => `<li class="${x === s ? 'on' : ''}"><button data-td="${x.d.i}" aria-pressed="${x === s}"><span class="rkb">${i ? i + 1 : em('crown')}</span><span class="tn"><b>${esc(x.d.dong)}</b><small>${esc(x.d.gu)}</small></span><span class="sc0"><b>${Math.round(x.u * 100)}</b>점</span></button><ul>${place() ? `<li>${ic('life', 18)}${x.t}분</li>` : ''}<li>${ic('bill', 18)}월 ${num(x.d.m.monthly)}만</li><li>${ic('home', 18)}매물 ${cntH(x)}</li></ul><a class="btn" href="${url.dong(x.d)}">매물 보기</a></li>`).join('')}</ol>` : `<div class="none cd"><b>조건을 모두 채우는 동네가 없어요</b><p>${esc((fn.find(x => !x[1]) || ['조건'])[0])} 조건을 넓혀 보세요.</p><button class="btn" data-prof>조건 바꾸기</button></div>`}`;
  if (s)
    mountMap($('tmap'), {
      v: TF.v || townFit(a),
      home: () => townFit(a),
      moved: () => (TF.v = { ...MAP.v }),
      pick: () => s.d,
      tap: d => {
        if (a.some(x => x.d === d)) {
          TF.sel = d.i;
          townRec();
        }
      },
      tint: () => {
        const dg = new Map();
        a.forEach(x => dg.set(x.d.i, x === s ? '#0f6446' : '#ffd75e'));
        return { dg };
      },
      marks: m =>
        a
          .map((x, i) => [x, i])
          .sort((q, r) => (q[0] === s) - (r[0] === s))
          .map(
            ([x, i]) =>
              `<button class="mk nm${x === s ? ' on' : ''}" style="left:${m.at(x.d.lat, x.d.lng)[0].toFixed(0)}px;top:${m.at(x.d.lat, x.d.lng)[1].toFixed(0)}px" data-td="${x.d.i}" aria-label="${i + 1}위 ${esc(x.d.dong)}">${i + 1}</button>`,
          )
          .join(''),
    });
}
