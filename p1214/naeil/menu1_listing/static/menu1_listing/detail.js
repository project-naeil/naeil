/* =====================================================================
   detail.js : 메뉴1 매물 상세 (사진 · 요약 → 통합 맞춤점수 → 주변 집과 가격 비교 → 중개사가 등록한 정보 → 살아보면 → 중개사 · AI 요약)
   중개사 이름 · 주소 · 위치는 data/03_중개사.csv
   ★ 옵션 · 관리비 · 입주 · 방향 · 중개사별 조건은 업체 등록 전이라 모두 같은 예시 (regBox · offers · sopt)
   전세사기 위험도는 집마다 실거래로 계산 (riskOf)
   ===================================================================== */
function brokers(d) {
  const o = [];
  for (const q of BYGU.get(d.sido + d.gu)) for (const b of q.bk) o.push(b);
  return o;
}
const DV = { bi: null };
/* ---------- 통합 맞춤점수 : 안전 점수와 생활 점수를 섞은 값 (0~100, 50이 그 시도의 가운데) ----------
   안전 = 500m 안 CCTV 수와 지구대 거리,  생활 = 500m 안 편의점 · 세탁소 · 약국 · 카페 수 (core.js 의 safeP · convP)
   로그인 전에는 반씩, 회원은 내 조건에 따라 안전 30~70%  */
const GR = v => (v >= 70 ? ['ok', '좋음'] : v >= 40 ? ['mid', '보통'] : ['no', '아쉬움']);
function mixW() {
  if (!ME()) return [50, '안전과 생활을 반씩 넣어 계산했어요.'];
  const p = P(),
    w = lim(
      50 +
        (p.late === '3' ? 20 : p.late === '1' ? 10 : 0) +
        (p.picks.includes('safe') ? 10 : 0) -
        (p.picks.includes('conv') ? 10 : 0),
      30,
      70,
    );
  return [
    w,
    w > 50
      ? `내 조건에 맞춰 안전을 더 크게 봤어요 (안전 ${w}%, 생활 ${100 - w}%).`
      : w < 50
        ? `내 조건에 맞춰 생활을 더 크게 봤어요 (안전 ${w}%, 생활 ${100 - w}%).`
        : '내 조건에 맞춰 안전과 생활을 반씩 넣었어요.',
  ];
}
const mixP = (h, w = mixW()[0]) => Math.round((safeP(h) * w + convP(h) * (100 - w)) / 100),
  walkM = m => Math.max(1, Math.round((m * 1.25) / 67)),
  distT = m => (m >= 9999 ? '10km 밖' : m >= 1000 ? (m / 1000).toFixed(1) + 'km' : m < 30 ? '바로 앞' : num(m) + 'm');
function safeT(h) {
  const c = pct('cctv', h.f.cctv, h.d.sido),
    m = h.p.police;
  return `방범 카메라가 ${c >= 60 ? '많은 편이고' : c >= 40 ? '다른 동네만큼 있고' : '적은 편이고'}, 지구대는 ${m <= 1000 ? `걸어서 ${walkM(m)}분 거리예요` : `${distT(m)} 떨어져 있어요`}.${safeP(h) < 40 ? ' 계약하기 전에 밤길을 한번 걸어 보세요.' : ''}`;
}
const LIFE = [
  ['shop', '편의점', 'conv'],
  ['wash', '세탁소', 'laundry'],
  ['cross', '약국', 'pharmacy'],
  ['cafe', '카페', 'cafe'],
];
function lifeT(h) {
  const no = LIFE.filter(x => !h.f[x[2]]).map(x => x[1]);
  return no.length
    ? `500m 안에 ${no.join(', ')}${josa(no[no.length - 1], '이', '가')} 없어요. ${h.f.conv ? `편의점은 걸어서 ${walkM(h.p.conv)}분이에요.` : '장은 미리 봐 두는 게 편해요.'}`
    : `편의점, 세탁소, 약국, 카페가 모두 500m 안에 있어요. 편의점은 걸어서 ${walkM(h.p.conv)}분이에요.`;
}
function fitBox(h) {
  const [w, wt] = mixW(),
    v = mixP(h, w),
    s = h.d.sido,
    nb = h.d.homes.filter((_, i, a) => i % Math.ceil(a.length / 80) === 0).map(x => mixP(x, w)),
    da = Math.round(nb.reduce((a, b) => a + b, 0) / nb.length),
    row = (n, i, p, t) =>
      `<div class="fbr"><span class="sic">${ic(i, 24)}</span><div><p><b>${n}</b><em class="${GR(p)[0]}">${p}점 <small>${GR(p)[1]}</small></em></p><span class="tr ${GR(p)[0]}"><i style="width:${Math.max(2, p)}%"></i></span><p class="fbt">${t}</p></div></div>`;
  return `<section class="cd fbx"><div class="fb0"><h2>통합 맞춤점수</h2><svg class="fbg ${GR(v)[0]}" viewBox="0 0 120 120" role="img" aria-label="통합 맞춤점수 ${v}점"><circle cx="60" cy="60" r="50"/><circle class="v" cx="60" cy="60" r="50" pathLength="100" stroke-dasharray="${v} 100" transform="rotate(-90 60 60)"/><text x="60" y="68" text-anchor="middle">${v}</text><text class="u" x="60" y="86" text-anchor="middle">100점 만점</text></svg><p class="fbv ${GR(v)[0]}">${GR(v)[1]}</p></div>
  <div class="fb1"><p class="fbs">안전하게 다니고 편하게 지내기에 <b>${v >= 70 ? '좋은 집이에요' : v >= 40 ? '보통인 집이에요' : '아쉬운 점이 있는 집이에요'}</b>. ${esc(s)} 집들의 가운데가 50점이에요. ${wt}</p>${row('안전', 'shield', safeP(h), safeT(h))}${row('생활', 'life', convP(h), lifeT(h))}<ul class="lif">${LIFE.map(([i, n, k]) => `<li>${ic(i, 22)}<span>${n}</span><b>${num(h.f[k])}곳</b><small>${h.p[k] >= 9999 ? '10km 안에 없어요' : `가까운 곳 ${distT(h.p[k])}`}</small></li>`).join('')}</ul></div>
  <div class="fb2"><h3>다른 집과 비교</h3>${[
    ['이 집', v, 1],
    [`${esc(h.d.dong)} 평균`, da],
    [`${esc(s)} 평균`, 50],
  ]
    .map(
      ([n, p, o]) =>
        `<div class="fbc${o ? ' me' : ''}"><span>${n}</span><i><u style="width:${Math.max(3, p)}%"></u></i><b>${p}</b></div>`,
    )
    .join(
      '',
    )}<ul class="lgd"><li><i class="ok"></i>70점부터 좋음</li><li><i class="mid"></i>40~69점 보통</li><li><i class="no"></i>39점까지 아쉬움</li></ul></div></section>`;
}
/* ---------- 가격 : 가까운 비슷한 집을 거리 · 가격으로 한 그래프에 보여 줌 ---------- */
function nearBy(h, k) {
  const a = area(h, k),
    all = [];
  for (const d of D)
    if (Math.abs(d.lat - h.lat) < 0.08 && Math.abs(d.lng - h.lng) < 0.1)
      for (const x of d.homes)
        if (
          x !== h &&
          x.ty === h.ty &&
          has(x, k) &&
          (k !== '월세' || x.rent > 0) &&
          Math.abs(area(x, k) - a) <= a * 0.25 &&
          !(x.ad === h.ad && x.nm === h.nm)
        ) {
          const m = km(x, h) * 1000;
          if (m <= 5000) all.push({ x, m });
        }
  all.sort((p, q) => p.m - q.m);
  const R = [500, 1000, 2000, 3000, 5000].find(r => all.filter(o => o.m <= r).length >= 12) || 5000;
  return { R, l: all.filter(o => o.m <= R).slice(0, 160) };
}
function priceBox(h) {
  const k = kindOf(h),
    { R, l } = nearBy(h, k),
    v = worth(h, k),
    head = vdB(h);
  if (l.length < 3)
    return `<section class="cd prb"><h2>가격</h2><div id="ov">${head}</div><p class="sm">5km 안에 크기가 비슷한 ${esc(h.ty)} 자료가 적어서 그래프를 만들지 못했어요.</p></section>`;
  const pick = l.slice(0, 4),
    ys = l.map(o => worth(o.x, k)).sort((a, b) => a - b),
    hi = Math.max(ys[Math.floor(ys.length * 0.96)], v, ...pick.map(o => worth(o.x, k))) * 1.08,
    lo = Math.min(ys[0], v) * 0.86,
    st =
      [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000, 100000].find(
        s => (hi - lo) / s <= 5,
      ) || 200000,
    Wd = slim() ? 380 : 1080,
    Hh = slim() ? 330 : 340,
    ml = slim() ? 46 : 66,
    mr = 16,
    mt = 20,
    mb = 40,
    x0 = ml + 34,
    X = m => x0 + 26 + (m / R) * (Wd - mr - x0 - 40),
    Y = q => mt + ((hi - Math.min(q, hi)) / (hi - lo)) * (Hh - mt - mb),
    df = o => {
      const g = Math.round(worth(o.x, k) - v);
      return Math.abs(g) < 1
        ? '이 집과 비슷해요'
        : `이 집보다 ${big(Math.abs(g))}만 원 ${g < 0 ? '저렴해요' : '비싸요'}`;
    };
  let g = '';
  for (let q = Math.ceil(lo / st) * st; q <= hi; q += st)
    g += `<line x1="${ml}" x2="${Wd - mr}" y1="${Y(q)}" y2="${Y(q)}"/><text x="${ml - 8}" y="${Y(q) + 4}" text-anchor="end">${big(q)}${q >= 10000 && q % 10000 === 0 ? '' : '만'}</text>`;
  for (let i = 1; i <= (slim() ? 2 : 4); i++) {
    const m = (R / (slim() ? 2 : 4)) * i;
    g += `<text x="${X(m)}" y="${Hh - mb + 22}" text-anchor="${i === (slim() ? 2 : 4) ? 'end' : 'middle'}">${m >= 1000 ? m / 1000 + 'km' : m + 'm'}</text>`;
  }
  const dot = (o, i) => {
      const c = worth(o.x, k);
      return `<circle data-nh="${o.x.id}" class="${c < v ? 'lo' : 'up'}" cx="${X(o.m).toFixed(1)}" cy="${Y(c).toFixed(1)}" r="${slim() ? 5 : 6}"><title>${esc(price(o.x, k))}, ${distT(o.m)}</title></circle>`;
    },
    ps = [];
  const nums = pick
    .map((o, i) => {
      const c = worth(o.x, k);
      let x = X(o.m),
        y = Y(c),
        n = 0;
      while (ps.some(([a, b]) => Math.hypot(a - x, b - y) < 24) && n++ < 12) x += 13;
      ps.push([x, y]);
      return `<g data-nh="${o.x.id}" class="nn ${c < v ? 'lo' : 'up'}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="12"/><text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle">${i + 1}</text><title>${esc(price(o.x, k))}, ${distT(o.m)}</title></g>`;
    })
    .join('');
  const cheap = l.filter(o => worth(o.x, k) < v).length;
  return `<section class="cd prb"><h2>가격</h2><div id="ov">${head}</div>
  <p class="prs0">${R >= 1000 ? R / 1000 + 'km' : R + 'm'} 안의 비슷한 ${esc(h.ty)} ${l.length}곳 가운데 <b>${cheap}곳</b>이 이 집보다 저렴해요.</p>
  <svg class="nbg" viewBox="0 0 ${Wd} ${Hh}" role="img" aria-label="이 집과 주변 비슷한 집 ${l.length}곳의 거리와 가격"><rect class="zl" x="${ml}" y="${Y(v)}" width="${Wd - mr - ml}" height="${Hh - mb - Y(v)}"/><g class="gd">${g}</g><line class="bs" x1="${ml}" x2="${Wd - mr}" y1="${Hh - mb}" y2="${Hh - mb}"/><text class="axt" x="${x0}" y="${Hh - mb + 22}" text-anchor="middle">이 집</text>${l.slice(4).map(dot).join('')}<line class="mel" x1="${ml}" x2="${Wd - mr}" y1="${Y(v)}" y2="${Y(v)}"/>${nums}<g class="tag"><rect x="${x0 - 32}" y="${Y(v) - 48}" width="64" height="26" rx="13"/><text x="${x0}" y="${Y(v) - 30}" text-anchor="middle">${big(Math.round(v))}만</text></g><circle class="mec" cx="${x0}" cy="${Y(v)}" r="13"/><path class="meh" transform="translate(${x0 - 8} ${Y(v) - 8}) scale(.67)" d="M3 11 12 3l9 8v10h-7v-7h-4v7H3Z"/></svg>
  <ul class="lgd row"><li><i class="me"></i>이 집</li><li><i class="ok"></i>이 집보다 저렴</li><li><i class="gy"></i>이 집보다 비쌈</li><li class="t">오른쪽으로 갈수록 이 집에서 멀어요${k === '월세' ? '. 월세에 보증금 이자(연 4.5%)를 더한 값이에요' : ''}</li></ul>
  <h3>가장 가까운 집</h3><ol class="nbl">${pick.map((o, i) => `<li><a href="${url.home(o.x)}"><span class="tm">${bld(o.x)}<b class="${worth(o.x, k) < v ? 'lo' : 'up'}">${i + 1}</b></span><span><b>${price(o.x, k)}</b><small>${distT(o.m)}, ${Math.round(area(o.x, k))}㎡${o.x.built ? `, ${o.x.built}년` : ''}</small><small class="df ${worth(o.x, k) < v ? 'lo' : 'up'}">${df(o)}</small></span></a></li>`).join('')}</ol></section>`;
}
/* ---------- 중개사가 알려주는 정보 ---------- */
const DIR = ['남향', 180]; // 방향 : 중개사가 등록하면 그 값으로 바꿈. 남향 180, 동향 90, 서향 270, 북향 0
/* 전세사기 위험도 : 이 집의 보증금 ÷ 이 집의 추정 집값
   집값은 실거래로 추정 : 이 건물의 매매 기록 → 같은 시군구 → 같은 시도의 같은 종류 · 비슷한 크기 집의 ㎡당 중간값
   근저당 · 소유자 · 위반건축물은 가진 자료가 없어서 점수에 넣지 않고 '확인하세요' 로 알려 줌 */
function houseV(h) {
  const a = area(h);
  if (!a) return null;
  if (h.sn && h.sa) return { v: (h.sp / h.sa) * a, by: '이 건물의 매매 기록' };
  for (const [l, by] of [
    [BYGU.get(h.d.sido + h.d.gu), `${h.d.gu || h.d.sido} 비슷한 집의 매매 기록`],
    [D.filter(d => d.sido === h.d.sido), `${h.d.sido} 비슷한 집의 매매 기록`],
  ]) {
    const p = [];
    for (const d of l)
      for (const x of d.homes) if (x.sn && x.sa && x.ty === h.ty && Math.abs(x.sa - a) <= a * 0.4) p.push(x.sp / x.sa);
    if (p.length > 4) return { v: med(p) * a, by: `${by} ${p.length.toLocaleString()}건` };
  }
  return null;
}
function riskOf(h) {
  const k = kindOf(h),
    dep = k === '월세' ? h.dep : k === '전세' ? h.j : null,
    q = dep === null ? null : houseV(h),
    r = q ? Math.max(dep ? 1 : 0, Math.round((dep / q.v) * 100)) : null,
    many = h.ty === '단독·다가구'; // 한 건물에 세입자가 여럿이라 다른 사람 보증금이 먼저일 수 있음
  const lv =
    dep === null
      ? ['ok', '해당 없음', '매매라서 떼일 보증금이 없어요']
      : r === null
        ? ['mid', '확인 필요', '비슷한 집의 매매 기록이 적어서 계산하지 못했어요']
        : r >= 90
          ? ['no', '높음', '보증금이 집값과 비슷해요. 계약 전에 전문가와 상담하세요']
          : r >= 70
            ? ['mid', '주의', '보증금이 집값에 비해 많아요. 반환보증부터 확인하세요']
            : many
              ? ['mid', '주의', '다른 세입자의 보증금이 얼마인지 먼저 확인하세요']
              : ['ok', '낮음', '집값에 비해 보증금이 적은 편이에요'];
  return { k, dep, q, r, many, lv };
}
function jrate(h) {
  const a = [],
    b = [];
  for (const d of BYGU.get(h.d.sido + h.d.gu))
    for (const x of d.homes)
      if (x.ty === h.ty && Math.abs(area(x) - area(h)) <= area(h) * 0.3) {
        if (x.jn && x.ja) a.push(x.j / x.ja);
        if (x.sn && x.sa) b.push(x.sp / x.sa);
      }
  return a.length > 7 && b.length > 7 ? { r: Math.round((med(a) / med(b)) * 100), n: a.length, m: b.length } : null;
}
function regBox(h) {
  const e = riskOf(h),
    j = e.k === '전세' ? jrate(h) : null,
    T3 = P().minC || 0,
    chk = [
      ...(e.r === null ? [] : [[e.r <= 90, '전세보증보험 집값 기준 안', '전세보증보험 가입이 어려울 수 있어요']]),
      ...(e.many ? [[0, '', '다른 세입자 보증금을 확인하세요']] : []),
      [0, '', '등기부에서 근저당을 확인하세요'],
      [0, '', '소유자와 임대인이 같은지 확인하세요'],
      [0, '', '건축물대장에서 위반건축물을 확인하세요'],
    ];
  return `<div class="risk ${e.lv[0]}"><div class="rk1"><small>이 집의 전세사기 위험도</small><b>${e.lv[1]}</b><p>${e.lv[2]}</p>${e.dep === null || e.r === null ? '' : `<div class="rlv">${['ok', 'mid', 'no'].map(k => `<i class="${k}${k === e.lv[0] ? ' on' : ''}"></i>`).join('')}</div>`}</div>
    <div class="rk2">${
      e.r === null
        ? `<h3>${e.dep === null ? '보증금이 없는 거래예요' : `내 보증금 ${big(e.dep)}만 원`}</h3><p class="sm">${e.dep === null ? '전세나 월세로 바꾸면 위험도를 볼 수 있어요.' : '주변 매매가를 중개사에게 물어보고 보증금과 비교하세요.'}</p>`
        : `<h3>집값 가운데 내 보증금 <b>${e.r}%</b></h3><div class="stk"><i class="dpb" style="width:${Math.min(100, e.r)}%"></i><u style="left:70%"></u></div><div class="key"><span><i class="dpb"></i>내 보증금 ${big(e.dep)}만</span><span><i class="ln70"></i>70% 주의선</span></div><p class="sm">집값은 ${esc(e.q.by)}으로 추정했어요. 70%를 넘으면 경매 때 보증금을 다 못 받을 수 있어요. 근저당은 아직 반영하지 못했어요.${j ? ` 이 지역의 평균 전세가율은 <b>${j.r}%</b>예요.` : ''}</p>`
    }</div>
    <ul class="rk3">${chk.map(([y, a, b]) => `<li class="${y ? 'y' : 'n'}">${ic(y ? 'tick' : 'warn', 19)}${y ? a : b}</li>`).join('')}</ul></div>
  <p class="sm exn">${ic('find', 16)}아래 관리비, 입주, 최소 계약, 방향, 옵션은 업체 등록 전이라 화면 예시예요.</p>
  <dl class="fac">${[
    ['bill', '관리비', '월 7만 원', '수도, 인터넷 포함'],
    ['cal', '입주', '바로 가능', ''],
    ['doc', '최소 계약', '1년', T3 ? (T3 >= 12 ? '내 조건과 맞아요' : '내 조건보다 길어요') : ''],
    ['home', '방향·층', `${DIR[0]}, 3층`, ''],
  ]
    .map(([i, a, b, c]) => `<div>${ic(i, 22)}<dt>${a}</dt><dd>${b}${c ? `<small>${c}</small>` : ''}</dd></div>`)
    .join('')}</dl><h3 class="oh">옵션</h3>${optRow(h)}`;
}
/* ---------- 같은 집을 올린 중개사 합치기 + 요약 ---------- */
function offers(h) {
  const k = kindOf(h),
    v = k === '월세' ? h.rent : k === '전세' ? h.j : h.sp,
    st = k === '월세' ? 2 : Math.max(100, Math.round((v * 0.02) / 100) * 100);
  return [
    ['A', v, 7, '바로', 1, 5],
    ['B', v + st, 5, '1월 15일', 1, 6],
    ['C', Math.max(1, v - (k === '월세' ? 1 : st / 2)), 10, '2월 1일', 0, 4],
  ].map(([n, p, f, d, w, o]) => ({ n, p, f, d, w, o, t: k === '월세' ? p + f : p }));
}
function aiBox(h) {
  const k = kindOf(h),
    o = offers(h),
    lo = [...o].sort((a, b) => a.t - b.t)[0],
    hi = [...o].sort((a, b) => b.t - a.t)[0],
    lp = [...o].sort((a, b) => a.p - b.p)[0],
    w = v => `${big(Math.round(v))}만`;
  return `<div class="ai"><div class="aih"><span>${em('bulb')}AI 요약</span><small class="ex">예시</small></div><p class="ai1">${k === '월세' ? `<b>${lo.n} 중개사</b>가 한 달 ${w(lo.t)} 원으로 가장 낮아요.` : `<b>${lo.n} 중개사</b>가 ${w(lo.p)} 원으로 가장 낮아요.`}</p><ul><li>${k === '월세' && lp !== lo ? `월세만 보면 ${lp.n}가 저렴하지만 관리비가 ${lp.f}만 원이라 합치면 비싸요.` : `가장 비싼 곳과 ${w(hi.t - lo.t)} 원 차이예요.`}</li><li>바로 들어갈 수 있는 곳은 A뿐이에요.</li><li>C는 세탁기가 없다고 적혀 있어요. 방문할 때 확인하세요.</li></ul></div>
  <div class="ofw"><table class="of"><thead><tr><th>중개사</th><th>${k === '월세' ? '월세' : '금액'}</th><th>관리비</th><th>입주</th><th>세탁기</th></tr></thead><tbody>${o.map(x => `<tr class="${x === lo ? 'on' : ''}"><th>${x.n}</th><td><b>${w(x.p)}</b></td><td>${x.f}만</td><td>${x.d}</td><td>${x.w ? '있음' : '없음'}</td></tr>`).join('')}</tbody></table></div>`;
}
function bkBox(h) {
  const l = brokers(h.d)
    .map(b => ({ b, m: Math.round(km(b, h) * 1000) }))
    .sort((a, b) => a.m - b.m)
    .slice(0, 5);
  DV.bl = l.map(x => x.b);
  return l.length
    ? `<ul class="bkl">${l.map(({ b, m }, i) => `<li><span class="bkn">${ic('shop', 22)}</span><span><b>${esc(b.n)}</b><small>${m >= 1000 ? (m / 1000).toFixed(1) + 'km' : m + 'm'}, ${esc(b.a)}</small></span><button class="btn" data-ct="${i}">상담 신청</button></li>`).join('')}</ul><p class="sm">가까운 중개사무소예요. 이 집을 중개하는 곳인지는 상담할 때 확인하세요.</p>`
    : '<p class="sm">이 동네에는 등록된 중개사무소 자료가 없어요.</p>';
}
// 안심번호 : 0507 가상번호 서비스를 붙이면 중개사마다 받은 번호로 바꿈. 지금은 연결되지 않는 예시 번호
const SAFE = '0507-0000-0000';
function ctS(b, t, id) {
  if (!need('가입하면 상담을 신청할 수 있어요')) return;
  sheet(
    '상담 신청',
    `<div class="ctb">${ic('shop', 26)}<span><b>${esc(b.n)}</b><small>${esc(b.a)}</small></span></div><p class="sm">${esc(t)}</p><form id="ctf" class="fm1"><fieldset><legend>무엇이 필요한가요?</legend><div class="cps0">${['집 보러 가기', '전화 상담', '계약 문의'].map((x, i) => `<label><input type="radio" name="w" value="${x}"${i ? '' : ' checked'}><span>${x}</span></label>`).join('')}</div></fieldset><div class="tel" id="tel" hidden><small>안심번호</small><b>${SAFE}</b><a class="btn wide" href="tel:${SAFE.replace(/-/g, '')}">${ic('phone', 19)}전화하기</a><button type="button" class="btn ghost wide" data-copy="${SAFE}">${ic('copy', 17)}번호 복사</button><p class="sm">내 번호와 중개사의 개인번호는 서로에게 보이지 않아요.</p><p class="sm">지금은 화면 확인용 번호라 실제로 연결되지 않아요.</p></div><div id="ctv"><label>원하는 날<input type="date" name="d" min="${dplus(0)}" value="${dplus(3)}" required></label><label>남길 말<textarea name="m" rows="3" maxlength="200" placeholder="등기부등본을 함께 보고 싶어요"></textarea></label><input type="hidden" name="b" value="${esc(b.n)}"><input type="hidden" name="t" value="${esc(t)}"><button class="btn wide">신청하기</button><p class="sm">아직 실제 중개사무소에는 전달되지 않고 마이페이지에만 저장돼요.</p></div></form>`,
  );
}
function detail(id) {
  const h = HID.get(id);
  if (!h) {
    toast('지금 자료에는 없는 집이에요');
    swap(url.listing);
    go();
    return;
  }
  const c = checks(h),
    s = h.d.sido,
    w = verdict(h),
    r = place() ? MT.to(place()).full(h) : null,
    st = MT.near(h, 1)[0];
  $('app').innerHTML =
    `<div class="pg dtl2"><section class="d64"><div class="dpic">${bld(h).replace('-40 4 200 80', '16 -20 104 104')}<span>그림은 집 정보로 그렸어요</span></div><div class="dinf"><p>${esc(s)} ${esc(h.d.gu)} ${esc(h.d.dong)}</p><div class="dh"><h1>${price(h)}</h1>${hrt(h)}</div><p class="dn">${esc(cls(h))}</p>
    <ul class="dk4">${[['home', form(h), `${Math.round(area(h))}㎡`], ['cal', h.built ? `${h.built}년` : '자료 없음', '준공'], ['train', st ? stn(st[1]) : '역 없음', st ? `${num(st[0] * 1000)}m` : '6km 안'], r ? ['life', tTxt(r.min), `${esc(place().n)}까지`] : ['shop', `${h.f.conv}곳`, '500m 안 편의점']].map(([i, a, b]) => `<li>${ic(i, 22)}<b>${a}</b><small>${b}</small></li>`).join('')}</ul>
    <div class="dft"><div>${w ? `<p class="qv ${w.c}">${w.t}</p>` : ''}${c ? `<div class="fitl">${c.o.map(([n, y]) => `<span class="${y ? 'y' : 'n'}">${ic(y ? 'tick' : 'x', 15)}${n}</span>`).join('')}</div>` : ''}</div><a class="btn" href="#bk" data-tobk>중개사 상담</a></div></div></section>
  ${fitBox(h)}
  ${priceBox(h)}
  ${r && r.legs.length ? `<section class="cd way"><h2>${esc(place().n)}까지 <em>${tTxt(r.min)}</em></h2><ol class="lgs"><li>${stn(r.legs[0].from)}까지 ${r.accBy === 'walk' ? '걷기' : '버스'} ${r.acc}분</li>${r.legs.map(l => `<li style="--l:${lineC(l.line)}">${esc(l.line)} ${stn(l.from)} → ${stn(l.to)}</li>`).join('')}<li>${r.outBy === 'walk' ? '걷기' : '버스'} ${r.out}분</li></ol></section>` : ''}
  <section class="cd reg"><h2>중개사가 알려주는 정보</h2><div id="reg">${regBox(h)}</div></section>
  ${liveBox(h)}
  <section class="d2 bks" id="bks"><div class="cd"><h2>가까운 중개사</h2>${bkBox(h)}</div><div class="cd"><h2>같은 집, 한눈에 비교</h2>${aiBox(h)}</div></section></div>`;
}
