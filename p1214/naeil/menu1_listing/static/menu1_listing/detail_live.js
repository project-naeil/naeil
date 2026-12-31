/* ===== detail_live.js : 이 집에서 살아보면 (매물 상세, 옵션 아래) =====
   집 구조 · 햇빛 · 이사하는 날까지 필요한 돈 · 동네 집 나이. 다른 화면에 없는 내용만 이 자리에서 바로 보여 줌 */
/* 집 구조 : 도면 자료가 없어서 구조(원룸 · 투룸 · 쓰리룸)마다 많이 쓰는 배치를 보여 줌.  [이름, 왼쪽, 위, 가로, 세로, 색] */
const PLAN = {
  원룸: {
    r: [
      ['방', 34, 0, 66, 64, '#fff6da'],
      ['욕실', 0, 0, 34, 24, '#d9ebf3'],
      ['주방', 0, 24, 34, 24, '#e4f3eb'],
      ['현관', 0, 48, 34, 16, '#e8ebe9'],
    ],
    w: [[100, 14, 100, 50]],
    d: [
      [34, 28, 34, 42],
      [12, 24, 24, 24],
      [10, 48, 24, 48],
      [0, 51, 0, 61],
    ],
  },
  투룸: {
    r: [
      ['방 1', 0, 0, 36, 36, '#fff6da'],
      ['욕실', 36, 0, 22, 22, '#d9ebf3'],
      ['', 36, 22, 22, 14, '#e4f3eb'],
      ['방 2', 58, 0, 42, 36, '#fff6da'],
      ['현관', 0, 36, 20, 28, '#e8ebe9'],
      ['거실·주방', 20, 36, 80, 28, '#e4f3eb'],
    ],
    w: [
      [8, 0, 28, 0],
      [68, 0, 90, 0],
      [44, 64, 84, 64],
    ],
    d: [
      [36, 24, 36, 34],
      [42, 22, 52, 22],
      [58, 24, 58, 34],
      [37, 36, 57, 36],
      [20, 44, 20, 56],
      [0, 44, 0, 56],
    ],
  },
  '쓰리룸 이상': {
    r: [
      ['방 1', 0, 0, 32, 32, '#fff6da'],
      ['욕실', 32, 0, 20, 20, '#d9ebf3'],
      ['', 32, 20, 20, 12, '#e4f3eb'],
      ['방 2', 52, 0, 48, 32, '#fff6da'],
      ['현관', 0, 32, 16, 32, '#e8ebe9'],
      ['거실·주방', 16, 32, 50, 32, '#e4f3eb'],
      ['방 3', 66, 32, 34, 32, '#fff6da'],
    ],
    w: [
      [6, 0, 24, 0],
      [64, 0, 90, 0],
      [26, 64, 56, 64],
      [100, 40, 100, 56],
    ],
    d: [
      [32, 21, 32, 30],
      [37, 20, 47, 20],
      [52, 21, 52, 30],
      [33, 32, 51, 32],
      [66, 40, 66, 52],
      [16, 42, 16, 54],
      [0, 42, 0, 54],
    ],
  },
};
function lvPlan(h) {
  const a = area(h),
    n = gz(h),
    p = PLAN[n],
    S = 4,
    ln = ([a, b, c, d], s) => `<path d="M${a * S} ${b * S}L${c * S} ${d * S}" ${s}/>`;
  return `<h3>${em('house')}집 구조</h3><p class="lvt"><b>${n}</b>, 전용 ${Math.round(a)}㎡ (${pyeong(a)}평)</p>
  <svg class="lvs" viewBox="-8 -8 416 272" role="img" aria-label="${n} 구조 그림 : ${p.r
    .map(x => x[0])
    .filter(Boolean)
    .join(
      ', ',
    )}">${p.r.map(([, x, y, w, k, c]) => `<rect x="${x * S}" y="${y * S}" width="${w * S}" height="${k * S}" fill="${c}" stroke="#4d5a52" stroke-width="4"/>`).join('')}<rect x="0" y="0" width="400" height="256" fill="none" stroke="#33403a" stroke-width="7"/>${p.d.map(q => ln(q, 'stroke="#fff" stroke-width="8"')).join('')}${p.w.map(q => ln(q, 'stroke="#33403a" stroke-width="9"') + ln(q, 'stroke="#a9d8ee" stroke-width="5"')).join('')}${p.r.map(([t, x, y, w, k]) => (t ? `<text x="${(x + w / 2) * S}" y="${(y + k / 2) * S + 6}" text-anchor="middle">${t}</text>` : '')).join('')}</svg>
  <p class="sm">도면이 없어서 ${n}에 많은 구조로 그렸어요. 하늘색은 창이에요.</p>`;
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
      const s = sunAt(h, d, DIR[1]);
      return { n, s, m: s.reduce((a, [x, y]) => a + y - x, 0) };
    }),
    X = t => ((t - 300) / 900) * 100;
  return `<h3>${em('sun')}햇빛이 드는 시간</h3><p class="lvt"><b>${DIR[0]}</b> <span class="ex">중개사 등록 예시</span></p>
  <div class="sun">${D3.map(x => `<div><span>${x.n}</span><i class="sb0">${x.s.map(([a, b]) => `<u style="left:${X(a).toFixed(1)}%;width:${(X(b) - X(a)).toFixed(1)}%"></u>`).join('')}</i><b>${x.m ? hm(Math.round(x.m / 10) * 10) : '없음'}</b></div>`).join('')}<div class="sax"><span></span><i>${[6, 9, 12, 15, 18].map(t => `<em style="left:${X(t * 60).toFixed(1)}%">${t}시</em>`).join('')}</i><b></b></div></div>`;
}
/* 이사하는 날까지 필요한 돈 : 계약금 10%, 나머지 보증금, 첫 달 월세, 중개보수
   중개보수 상한 = 공인중개사법 시행규칙 별표 1 · 2 (요율, 한도 만원). 요율이 바뀌면 FEE 만 고침 */
const FEE = {
  rent: [
    [5000, 0.005, 20],
    [10000, 0.004, 30],
    [60000, 0.003],
    [120000, 0.004],
    [150000, 0.005],
    [Infinity, 0.006],
  ],
  sale: [
    [5000, 0.006, 25],
    [20000, 0.005, 80],
    [90000, 0.004],
    [120000, 0.005],
    [150000, 0.006],
    [Infinity, 0.007],
  ],
};
function brokerFee(h, k) {
  let v = k === '월세' ? h.dep + h.rent * 100 : k === '전세' ? h.j : h.sp;
  if (k === '월세' && v < 5000) v = h.dep + h.rent * 70;
  if (h.ty === '오피스텔') return v * (area(h, k) > 85 ? 0.009 : k === '매매' ? 0.005 : 0.004);
  const [, r, mx] = FEE[k === '매매' ? 'sale' : 'rent'].find(x => v < x[0]);
  return Math.min(v * r, mx || Infinity);
}
function lvCash(h) {
  const k = kindOf(h),
    dp = k === '월세' ? h.dep : k === '전세' ? h.j : h.sp,
    n = k === '매매' ? '집값' : k === '전세' ? '전세금' : '보증금',
    fee = brokerFee(h, k),
    d1 = Math.round(dp * 0.1),
    d2 = dp - d1 + (k === '월세' ? h.rent : 0) + fee,
    w = v => `${v < 100 ? m1(v) : big(Math.round(v))}만`,
    li = (t, v) => `<li><span>${t}</span><b>${w(v)}</b></li>`;
  return `<h3>${em('key')}이사하는 날까지 필요한 돈</h3><p class="lvt">모두 <b>${big(Math.round(d1 + d2))}만 원</b>이에요</p>
  <ol class="csh"><li><em>계약하는 날</em><b>${big(d1)}만 원</b><ul>${li(`계약금 (${n}의 10%)`, d1)}</ul></li><li><em>이사하는 날</em><b>${big(Math.round(d2))}만 원</b><ul>${li(`남은 ${n}`, dp - d1)}${k === '월세' ? li('첫 달 월세', h.rent) : ''}${li('중개보수 (상한)', fee)}</ul></li></ol>
  <p class="sm">중개보수는 법에서 정한 상한이라 더 낮게 협의할 수 있어요. 부가세와 이사 비용${k === '매매' ? ', 취득세' : ''}는 빼고 계산했어요.</p>`;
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
const liveBox = h =>
  `<section class="cd live"><h2>이 집에서 살아보면</h2><div class="lvg">${[lvPlan, lvSun, lvCash, lvAge]
    .map(f => f(h))
    .filter(Boolean)
    .map(x => `<div>${x}</div>`)
    .join('')}</div></section>`;
