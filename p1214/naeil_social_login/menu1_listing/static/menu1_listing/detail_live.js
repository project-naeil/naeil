/* ===== live.js : 이 집에서 살아보면 (매물 상세, 옵션 아래) =====
   방 크기 · 햇빛 · 보증금과 월세 · 동네 집 나이. 다른 화면에 없는 내용만 이 자리에서 바로 보여 줌 */
const LVX = { f: ['bed', 'desk', 'closet'], w: 180, dep: null, id: null };
// 가구 : 이름, 가로 m, 세로 m, 색
const FUR = {
  bed: ['침대', 1.1, 2, '#bfe3cf'],
  big: ['큰 침대', 1.5, 2, '#bfe3cf'],
  closet: ['옷장', 1.2, 0.6, '#ffe29a'],
  sofa: ['소파', 1.6, 0.8, '#f3d3a6'],
  desk: ['책상', 1.2, 0.6, '#ffe29a'],
  table: ['식탁', 0.8, 0.8, '#fff0c2'],
};
function roomOf(h) {
  const a = area(h),
    one = form(h) === '원룸' || a < 40;
  const r = one ? Math.max(5, a * 0.68) : lim(a * 0.26, 8, 16);
  return { a, one, r, w: Math.sqrt(r * 1.3), d: Math.sqrt(r / 1.3) };
}
// 큰 것부터 벽을 따라 빈자리에 놓기 (문 앞 90cm 는 비움)
function place0(R, ks) {
  const door = { x: R.w - 0.9, y: R.d - 0.9, w: 0.9, h: 0.9 },
    put = [],
    no = [],
    hit = (a, b) =>
      a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;
  [...ks]
    .sort((a, b) => FUR[b][1] * FUR[b][2] - FUR[a][1] * FUR[a][2])
    .forEach(k => {
      const [, a, b] = FUR[k];
      let best = null;
      for (const [w, h] of [
        [b, a],
        [a, b],
      ])
        for (let x = 0; x <= R.w - w + 0.001; x += 0.05)
          for (let y = 0; y <= R.d - h + 0.001; y += 0.05) {
            const wall = (x < 0.03) + (y < 0.03) + (x > R.w - w - 0.05) + (y > R.d - h - 0.05);
            if (!wall) continue;
            const q = { x, y, w, h, k };
            if (hit(q, door) || put.some(p => hit(p, q))) continue;
            const s = -wall * 10 + x + y * 1.4;
            if (!best || s < best.s) best = { ...q, s };
          }
      best ? put.push(best) : no.push(k);
    });
  return { put, no, free: 1 - put.reduce((s, p) => s + p.w * p.h, 0) / (R.w * R.d) };
}
function lvRoom(h) {
  const R = roomOf(h),
    { put, no, free } = place0(R, LVX.f),
    S = 100,
    m = 26,
    W = R.w * S,
    Hh = R.d * S;
  return `<h3>${em('sofa')}가구를 놓아 보세요</h3><p class="lvt">${no.length ? `<b class="bad">${no.map(k => FUR[k][0]).join(', ')}</b>은 놓을 자리가 없어요` : `바닥이 <b>${Math.round(free * 100)}%</b> 남아요${free < 0.5 ? '. 조금 좁아요' : ''}`}</p>
  <svg class="lvs" viewBox="${-m} ${-m} ${(W + m * 2).toFixed(0)} ${(Hh + m * 2).toFixed(0)}" role="img" aria-label="방 가로 ${R.w.toFixed(1)}미터, 세로 ${R.d.toFixed(1)}미터에 가구를 놓은 그림"><rect width="${W}" height="${Hh}" fill="#fffdf4" stroke="#4d5a52" stroke-width="6"/><path d="M${W * 0.3} 0H${W * 0.7}" stroke="#a9cfe0" stroke-width="7"/><path d="M${W} ${Hh - 80}V${Hh}" stroke="#fff" stroke-width="8"/><path d="M${W - 80} ${Hh}A80 80 0 0 1 ${W} ${Hh - 80}" fill="none" stroke="#9aa79f" stroke-width="2" stroke-dasharray="5 4"/>${put.map(p => `<g><rect x="${(p.x * S + 3).toFixed(0)}" y="${(p.y * S + 3).toFixed(0)}" width="${(p.w * S - 6).toFixed(0)}" height="${(p.h * S - 6).toFixed(0)}" rx="3" fill="${FUR[p.k][3]}" stroke="#6b786f" stroke-width="1.5"/><text x="${((p.x + p.w / 2) * S).toFixed(0)}" y="${((p.y + p.h / 2) * S + 5).toFixed(0)}" text-anchor="middle">${FUR[p.k][0]}</text></g>`).join('')}<text x="${W / 2}" y="${Hh + 21}" text-anchor="middle" class="d">${R.w.toFixed(1)}m</text><text x="${W * 0.5}" y="-10" text-anchor="middle" class="d">창</text></svg>
  <div class="cps0">${Object.entries(FUR)
    .map(([k, v]) => `<button data-fur="${k}" aria-pressed="${LVX.f.includes(k)}">${v[0]}</button>`)
    .join(
      '',
    )}</div><p class="sm">${R.one ? `전용 ${Math.round(R.a)}㎡에서 욕실과 주방을 뺀 방을 ${R.r.toFixed(1)}㎡로 어림했어요.` : `전용 ${Math.round(R.a)}㎡ 집의 방 하나를 ${R.r.toFixed(1)}㎡로 어림했어요.`} 실제 구조와 달라요.</p>`;
}
/* 햇빛 : 위도와 경도로 해의 높이와 방향을 계산. 해가 10도보다 높고 창 정면에서 80도 안이면 드는 것으로 봄 */
function sunAt(h, day, face) {
  const r = Math.PI / 180,
    B = (2 * Math.PI * (day - 81)) / 364,
    eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B),
    dc = 23.45 * Math.sin((2 * Math.PI * (284 + day)) / 365) * r,
    la = h.lat * r,
    o = [];
  for (let t = 300; t <= 1200; t += 5) {
    const H = ((t + eot + 4 * (h.lng - 135)) / 4 - 180) * r,
      al = Math.asin(Math.sin(la) * Math.sin(dc) + Math.cos(la) * Math.cos(dc) * Math.cos(H)),
      az = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(la) - Math.tan(dc) * Math.cos(la)) / r + 180 + 360) % 360,
      df = Math.abs(((az - face + 540) % 360) - 180);
    if (al > 10 * r && df < 80) {
      const l = o[o.length - 1];
      l && l[1] === t - 5 ? (l[1] = t) : o.push([t, t]);
    }
  }
  return o;
}
const hm = m => `${Math.floor(m / 60)}시간${m % 60 ? ` ${Math.round(m % 60)}분` : ''}`;
function lvSun(h) {
  const D3 = [
      ['여름', 172],
      ['봄·가을', 80],
      ['겨울', 355],
    ].map(([n, d]) => {
      const s = sunAt(h, d, LVX.w);
      return { n, s, m: s.reduce((a, [x, y]) => a + y - x, 0) };
    }),
    X = t => ((t - 300) / 900) * 100,
    w = D3[2];
  return `<h3>${em('sun')}햇빛이 드는 시간</h3><p class="lvt">겨울에는 하루 <b>${w.m ? hm(Math.round(w.m / 10) * 10) : '0시간'}</b>${w.m >= 360 ? ' 들어요' : w.m ? ' 들어요. 낮에도 불을 켤 수 있어요' : ', 해가 직접 들지 않아요'}</p>${seg(
    [
      [180, '남향'],
      [90, '동향'],
      [270, '서향'],
      [0, '북향'],
    ],
    LVX.w,
    'sun',
  )}
  <div class="sun">${D3.map(x => `<div><span>${x.n}</span><i class="sb0">${x.s.map(([a, b]) => `<u style="left:${X(a).toFixed(1)}%;width:${(X(b) - X(a)).toFixed(1)}%"></u>`).join('')}</i><b>${x.m ? hm(Math.round(x.m / 10) * 10) : '없음'}</b></div>`).join('')}<div class="sax"><span></span><i>${[6, 9, 12, 15, 18].map(t => `<em style="left:${X(t * 60).toFixed(1)}%">${t}시</em>`).join('')}</i><b></b></div></div><p class="sm">이 집의 위치로 해의 움직임을 계산했어요. 앞 건물 그늘은 넣지 않았으니 낮에 직접 확인하세요.</p>`;
}
/* 보증금 ↔ 월세 : 법정 전환율 상한 = 한국은행 기준금리 3.25%(2026-11-26) + 2%p. 기준금리가 바뀌면 BASE 만 고침 */
const BASE = 3.25,
  CONV = Math.min(10, BASE + 2) / 100;
function swp(h) {
  const k = kindOf(h),
    d0 = k === '월세' ? h.dep : h.j,
    r0 = k === '월세' ? h.rent : 0,
    mx = k === '월세' ? d0 + Math.min((r0 * 12) / CONV, Math.max(5000, d0)) : d0,
    top = Math.max(100, Math.floor(mx / 100) * 100);
  return { k, d0, r0, top, at: d => Math.max(0, r0 + ((d0 - d) * CONV) / 12) };
}
function lvSwapO(h) {
  const s = swp(h),
    d = LVX.dep ?? s.d0,
    r = s.at(d),
    df = r - s.r0;
  return `보증금 <b>${big(d)}만</b>이면 월세 <b>${m1(r)}만 원</b>${Math.abs(df) >= 0.1 ? `<small>지금보다 한 달 ${m1(Math.abs(df))}만 ${df < 0 ? '적어요' : '많아요'}</small>` : '<small>지금 조건이에요</small>'}`;
}
function lvSwapG(h) {
  const s = swp(h),
    d = LVX.dep ?? s.d0,
    W = 400,
    Hh = 150,
    y1 = Math.max(s.at(0), 1) * 1.12,
    X = v => 12 + (v / s.top) * (W - 24),
    Y = v => Hh - 24 - (v / y1) * (Hh - 42);
  return `<svg class="lvs" viewBox="0 0 ${W} ${Hh}" role="img" aria-label="보증금에 따른 월세 그래프"><path d="M${X(0)} ${Y(0)}L${X(0)} ${Y(s.at(0))} ${X(s.top)} ${Y(s.at(s.top))} ${X(s.top)} ${Y(0)}Z" fill="#dff2e8"/><path d="M${X(0)} ${Y(s.at(0))}L${X(s.top)} ${Y(s.at(s.top))}" stroke="#12704e" stroke-width="3"/><path d="M12 ${Y(0)}H${W - 12}" stroke="#c9cfca"/><path d="M${X(s.d0)} ${Y(0)}V${Y(s.r0)}" stroke="#8a938e" stroke-dasharray="4 3"/><circle cx="${X(d)}" cy="${Y(s.at(d))}" r="8" fill="#12704e" stroke="#fff" stroke-width="3"/><text x="12" y="${Hh - 6}" class="d">0</text><text x="${W - 12}" y="${Hh - 6}" text-anchor="end" class="d">보증금 ${big(s.top)}만</text></svg>`;
}
function lvSwap(h) {
  const s = swp(h),
    up =
      s.k === '월세'
        ? `2년 뒤 갱신요구권을 쓰면 월세는 최대 <b>${m1(s.r0 * 1.05)}만 원</b>까지만 올라요 (5% 상한).`
        : `2년 뒤 갱신요구권을 쓰면 전세금은 최대 <b>${big(Math.round(s.d0 * 1.05))}만 원</b>까지만 올라요 (5% 상한).`;
  return `<h3>${em('money')}보증금을 바꾸면 월세는?</h3><p class="lvt" id="swo">${lvSwapO(h)}</p><div id="swg">${lvSwapG(h)}</div><input type="range" class="swr" data-swp min="0" max="${s.top}" step="100" value="${LVX.dep ?? s.d0}" aria-label="보증금"><p class="lvn">${up}</p><p class="sm">법정 전환율 상한 연 ${(CONV * 100).toFixed(2)}%로 계산했어요. 실제 조건은 집주인과 정해요.</p>`;
}
function lvAge(h) {
  const a = h.d.homes.map(x => x.built).filter(y => y > 1950);
  if (!h.built || a.length < 10) return '';
  const B0 = [
      ['~89', 0, 1989],
      ['90년대', 1990, 1999],
      ['00~04', 2000, 2004],
      ['05~09', 2005, 2009],
      ['10~14', 2010, 2014],
      ['15~19', 2015, 2019],
      ['20~', 2020, 2100],
    ],
    n = B0.map(([t, p, q]) => ({ t, n: a.filter(y => y >= p && y <= q).length, me: h.built >= p && h.built <= q })),
    mx = Math.max(...n.map(x => x.n)),
    nw = Math.round((a.filter(y => y > h.built).length / a.length) * 100);
  return `<h3>${em('building')}이 동네 집들은 언제 지었을까</h3><p class="lvt">${esc(h.d.dong)} 집 ${num(a.length)}곳 중 <b>${nw < 50 ? `새 집 쪽에서 ${Math.max(1, nw)}%` : `오래된 쪽에서 ${Math.max(1, 100 - nw)}%`}</b> 안에 들어요</p><div class="age">${n.map(x => `<div class="${x.me ? 'on' : ''}"><b>${x.n}</b><i style="height:${Math.max(2, (x.n / mx) * 118).toFixed(0)}px"></i><span>${x.t}</span></div>`).join('')}</div><p class="sm">색이 진한 칸이 이 집(${h.built}년)이에요. ${2026 - h.built >= 25 ? '오래된 집은 수압, 배관, 창틀을 먼저 보세요.' : 2026 - h.built <= 5 ? '새 집은 하자 보수 기간이 남았는지 물어보세요.' : '벽지와 보일러를 바꾼 해를 물어보세요.'}</p>`;
}
function liveBox(h) {
  if (LVX.id !== h.i) Object.assign(LVX, { id: h.i, dep: null, w: 180 });
  const k = kindOf(h),
    l = [
      ['room', lvRoom(h)],
      ['sun', lvSun(h)],
      ...(k === '매매' ? [] : [['swap', lvSwap(h)]]),
      ['age', lvAge(h)],
    ].filter(x => x[1]);
  return `<section class="cd live"><h2>이 집에서 살아보면</h2><div class="lvg">${l.map(([k, v]) => `<div id="lv-${k}">${v}</div>`).join('')}</div></section>`;
}
const lvH = () => H[LVX.id];
