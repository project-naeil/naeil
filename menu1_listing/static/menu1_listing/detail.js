/* =====================================================================
   detail.js : 메뉴1 매물 상세 (사진 · 요약 → 안전 점수 이유 → 가격 → 중개사가 등록한 정보 → 중개사 · AI 요약)
   중개사 이름 · 주소 · 위치는 data/03_중개사.csv
   ★ 등기 · 근저당 · 옵션 · 중개사별 조건은 업체 등록 전이라 모두 같은 예시 (DEX · offers · sopt)
   ===================================================================== */
function brokers(d) {
  const o = [];
  for (const q of BYGU.get(d.sido + d.gu)) for (const b of q.bk) o.push(b);
  return o;
}
const DV = { sc: 'ok', bi: null };
/* ---------- 안전 점수 : CCTV 순위와 지구대 거리 순위의 평균 ---------- */
function safeWhy(h) {
  const s = h.d.sido,
    c = pct('cctv', h.f.cctv, s),
    p = pct('police', h.p.police, s),
    v = safeP(h),
    nb = h.d.homes.filter((_, i, a) => i % Math.ceil(a.length / 80) === 0).map(safeP),
    da = Math.round(nb.reduce((a, b) => a + b, 0) / nb.length),
    w = q => (q >= 75 ? '아주 좋음' : q >= 50 ? '좋음' : q >= 30 ? '보통' : '낮음');
  return {
    v,
    c,
    p,
    da,
    k: v >= 70 ? ['ok', '안전한 편'] : v >= 40 ? ['mid', '보통'] : ['no', '살펴볼 곳'],
    rs: [
      [
        'cam',
        'CCTV',
        `${num(h.f.cctv)}대`,
        c,
        `500m 안에 ${num(h.f.cctv)}대가 있어요. ${s}에서 ${topTxt(c)}예요.`,
        w(c),
      ],
      [
        'shield',
        '지구대·파출소',
        h.p.police >= 9999 ? '10km 밖' : h.p.police >= 1000 ? (h.p.police / 1000).toFixed(1) + 'km' : `${h.p.police}m`,
        p,
        `${h.p.police <= 800 ? `걸어서 ${Math.max(1, Math.round((h.p.police * 1.25) / 67))}분 거리예요.` : '걸어가기에는 멀어요.'} ${s}에서 ${topTxt(p)}예요.`,
        w(p),
      ],
    ],
  };
}
const gauge = (v, c) =>
  `<svg class="gau ${c}" viewBox="0 0 200 122" role="img" aria-label="안전 점수 ${v}점"><path d="M20 108a80 80 0 0 1 160 0"/><path class="p" pathLength="100" stroke-dasharray="${v} 100" d="M20 108a80 80 0 0 1 160 0"/><path class="p2" pathLength="100" stroke-dasharray="0 ${Math.max(0, v - 7)} ${Math.min(7, v)} 100" d="M20 108a80 80 0 0 1 160 0"/><path class="sh" d="M100 34l15 5v11c0 9-7 15-15 18-8-3-15-9-15-18V39Z"/><path class="gtk" d="m93 50 5 5 9-10"/><text x="100" y="110" text-anchor="middle">${v}</text></svg>`;
/* ---------- 중개사가 등록할 정보 (예시 세 가지) ---------- */
const DEX = {
  ok: ['낮을 때', 0.02, { own: 1, ill: 0, ins: 1 }],
  mid: ['주의할 때', 0.8, { own: 1, ill: 0, ins: 1 }],
  no: ['위험할 때', 0.96, { own: 1, ill: 1, ins: 0 }],
};
function exInfo(h) {
  const k = kindOf(h),
    dep = k === '월세' ? h.dep : k === '전세' ? h.j : 0,
    V = Math.max(20000, Math.ceil((dep * 1.6) / 1000) * 1000),
    [, t, f] = DEX[DV.sc],
    mo = t < 0.1 ? 400 : Math.max(0, Math.round((V * t - dep) / 100) * 100),
    r = Math.round(((dep + mo) / V) * 100),
    bad = !f.own || f.ill || !f.ins;
  return {
    dep,
    V,
    mo,
    r,
    f,
    lv:
      bad || r >= 90
        ? ['no', '높음', '계약 전에 전문가 상담이 필요해요']
        : r >= 70
          ? ['mid', '주의', '반환보증 가입을 먼저 확인하세요']
          : ['ok', '낮음', '계약 당일 등기부를 한 번 더 확인하세요'],
  };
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
  const e = exInfo(h),
    j = jrate(h),
    T3 = P().minC || 0,
    bar = (v, c) => `<i class="${c}" style="width:${Math.min(100, (v / e.V) * 100).toFixed(1)}%"></i>`;
  return `<div class="exb"><span>${ic('find', 16)}이 칸의 내용은 모두 화면 예시예요. 이 건물의 실제 정보가 아니에요.</span>${seg(
    Object.entries(DEX).map(([k, v]) => [k, v[0]]),
    DV.sc,
    'dex',
  )}</div>
  <div class="risk ${e.lv[0]}"><div class="rk1"><small>전세사기 위험도</small><b>${e.lv[1]}</b><p>${e.lv[2]}</p><div class="rlv">${['ok', 'mid', 'no'].map(k => `<i class="${k}${k === e.lv[0] ? ' on' : ''}"></i>`).join('')}</div></div>
    <div class="rk2"><h3>집값에서 먼저 나갈 돈 <b>${e.r}%</b></h3><div class="stk">${bar(e.mo, 'mgb')}${bar(e.dep, 'dpb')}<u style="left:70%"></u></div><div class="key"><span><i class="mgb"></i>근저당 ${big(e.mo)}만</span><span><i class="dpb"></i>내 보증금 ${big(e.dep)}만</span><span><i></i>집값 ${big(e.V)}만</span></div><p class="sm">70%를 넘으면 경매 때 보증금을 다 못 받을 수 있어요.${j ? ` 이 지역 실거래 전세가율은 <b>${j.r}%</b>예요.` : ''}</p></div>
    <ul class="rk3">${[
      [e.f.own, '소유자와 임대인 같음', '소유자와 임대인 다름'],
      [!e.f.ill, '위반건축물 아님', '위반건축물'],
      [e.f.ins, '전세보증보험 가능', '전세보증보험 불가'],
    ]
      .map(([y, a, b]) => `<li class="${y ? 'y' : 'n'}">${ic(y ? 'tick' : 'x', 18)}${y ? a : b}</li>`)
      .join('')}</ul></div>
  <dl class="fac">${[
    ['bill', '관리비', '월 7만 원', '수도, 인터넷 포함'],
    ['cal', '입주', '바로 가능', ''],
    ['doc', '최소 계약', '1년', T3 ? (T3 >= 12 ? '내 조건과 맞아요' : '내 조건보다 길어요') : ''],
    ['home', '방향·층', '남향, 3층', ''],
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
  return `<div class="ai"><div class="aih"><span>${em('bulb')}AI 요약</span><small class="ex">예시</small></div><p class="ai1">${k === '월세' ? `<b>${lo.n} 중개사</b>가 한 달 ${w(lo.t)} 원으로 가장 낮아요.` : `<b>${lo.n} 중개사</b>가 ${w(lo.p)} 원으로 가장 낮아요.`}</p><ul><li>${k === '월세' && lp !== lo ? `월세만 보면 ${lp.n}가 싸지만 관리비가 ${lp.f}만 원이라 합치면 비싸요.` : `가장 비싼 곳과 ${w(hi.t - lo.t)} 원 차이예요.`}</li><li>바로 들어갈 수 있는 곳은 A뿐이에요.</li><li>C는 세탁기가 없다고 적혀 있어요. 방문할 때 확인하세요.</li></ul></div>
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
  const k = kindOf(h),
    m = market(h),
    c = checks(h),
    s = h.d.sido,
    w = verdict(h),
    r = place() ? MT.to(place()).full(h) : null,
    st = MT.near(h, 1)[0],
    S = safeWhy(h),
    cp = convP(h);
  $('app').innerHTML =
    `<div class="pg dtl2"><section class="d64"><div class="dpic">${bld(h).replace('-40 4 200 80', '16 -20 104 104')}<span>그림은 집 정보로 그렸어요</span></div><div class="dinf"><p>${esc(s)} ${esc(h.d.gu)} ${esc(h.d.dong)}</p><h1>${price(h)}</h1><p class="dn">${esc(cls(h))}</p>
    <ul class="dk4">${[['home', form(h), `${Math.round(area(h))}㎡`], ['cal', h.built ? `${h.built}년` : '자료 없음', '준공'], ['train', st ? stn(st[1]) : '역 없음', st ? `${num(st[0] * 1000)}m` : '6km 안'], r ? ['life', tTxt(r.min), `${esc(place().n)}까지`] : ['shop', `${h.f.conv}곳`, '500m 안 편의점']].map(([i, a, b]) => `<li>${ic(i, 22)}<b>${a}</b><small>${b}</small></li>`).join('')}</ul>
    ${w ? `<p class="qv ${w.c}">${w.t}</p>` : ''}${c ? `<div class="fitl">${c.o.map(([n, y]) => `<span class="${y ? 'y' : 'n'}">${ic(y ? 'tick' : 'x', 15)}${n}</span>`).join('')}</div>` : ''}<div class="act"><a class="btn" href="#bk" data-tobk>중개사 상담</a>${hrt(h)}</div></div></section>
  <section class="cd saf"><div class="sg0"><h2>안전 점수</h2>${gauge(S.v, S.k[0])}<p class="vd ${S.k[0]}">${S.k[1]}</p></div><div class="sr"><h2>왜 ${S.v}점일까요?</h2>${S.rs.map(([i, n, v, q, t, g]) => `<div class="srw"><span class="sic">${ic(i, 24)}</span><div><p><b>${n} ${v}</b><em>${q}점</em></p><span class="tr"><i style="width:${Math.max(2, q)}%"></i><u style="left:50%"></u></span><small>${t}</small></div></div>`).join('')}<p class="eqn">(${S.c} + ${S.p}) ÷ 2 = <b>${S.v}점</b></p></div>
    <div class="sc3"><h3>견줘 보면</h3>${[
      ['이 집', S.v, 1],
      [`${esc(h.d.dong)} 평균`, S.da],
      [`${s} 평균`, 50],
    ]
      .map(
        ([n, v, o]) =>
          `<div class="${o ? 'mine' : ''}"><b>${v}</b><i style="height:${Math.max(6, v * 1.2)}px"></i><span>${n}</span></div>`,
      )
      .join('')}</div></section>
  <section class="d2"><div class="cd"><h2>가격</h2>${m ? `<div id="ov">${vdB(h)}</div>${hist(h, m)}` : '<p class="sm">비슷한 집이 적어서 비교하지 못했어요.</p>'}</div><div class="cd"><h2>생활 <em>${esc(s)} ${topTxt(cp)}</em></h2><ul class="lif">${[
    ['shop', '편의점', h.f.conv, h.p.conv],
    ['wash', '세탁소', h.f.laundry, h.p.laundry],
    ['cross', '약국', h.f.pharmacy, h.p.pharmacy],
    ['cafe', '카페', h.f.cafe, h.p.cafe],
  ]
    .map(
      ([i, n, v, p]) =>
        `<li>${ic(i, 22)}<b>${num(v)}곳</b><span>${n}</span><small>${p >= 9999 ? '멀어요' : `가까운 곳 ${num(p)}m`}</small></li>`,
    )
    .join(
      '',
    )}</ul>${r && r.legs.length ? `<h3>${esc(place().n)}까지 ${tTxt(r.min)}</h3><ol class="lgs"><li>${stn(r.legs[0].from)}까지 ${r.accBy === 'walk' ? '걷기' : '버스'} ${r.acc}분</li>${r.legs.map(l => `<li style="--l:${lineC(l.line)}">${esc(l.line)} ${stn(l.from)} → ${stn(l.to)}</li>`).join('')}<li>${r.outBy === 'walk' ? '걷기' : '버스'} ${r.out}분</li></ol>` : ''}</div></section>
  <section class="cd reg"><h2>중개사가 알려주는 정보</h2><div id="reg">${regBox(h)}</div></section>
  ${liveBox(h)}
  <section class="d2 bks" id="bks"><div class="cd"><h2>가까운 중개사</h2>${bkBox(h)}</div><div class="cd"><h2>같은 집, 한눈에 비교</h2>${aiBox(h)}</div></section></div>`;
}
