/* =====================================================================
   core.js : 모든 화면이 같이 쓰는 계산 (회원 · 자료 읽기 · 이동 시간 · 시세 · 점수 · 그림)
   자료는 /common/data/ 에서 한 번만 받아 옴 (data 폴더의 CSV · JSON 을 common/data_pack.py 가 묶은 것)
   ===================================================================== */
const $ = id => document.getElementById(id),
  esc = s =>
    String(s ?? '').replace(
      /[&<>"']/g,
      c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );
const ok = v => v !== null && v !== undefined && !Number.isNaN(v),
  lim = (v, a, b) => Math.max(a, Math.min(b, v)),
  num = v => Math.round(v).toLocaleString('ko-KR');
const josa = (w, a, b) => {
  const e = String(w).slice(-1);
  if (/\d/.test(e)) return '013678'.includes(e) ? a : b;
  const c = String(w).charCodeAt(String(w).length - 1) - 0xac00;
  return c >= 0 && c <= 11171 ? (c % 28 ? a : b) : b;
};
const km = (a, b) => Math.hypot((a.lat - b.lat) * 111, (a.lng - b.lng) * 88.8);
const big = v => (v >= 10000 ? `${Math.floor(v / 10000)}억${v % 10000 ? ' ' + num(v % 10000) : ''}` : num(v));

const pyeong = a => (a / 3.306).toFixed(1),
  FEAT = {
    c: '짧은 이동',
    cost: '낮은 월세',
    safe: '밤길 안전',
    conv: '생활 편의',
    well: '운동과 병원',
    pet: '반려동물',
  };
const slim = () => innerWidth < 760;

/* ---------- 회원 : 가입할 때 넣은 조건이 모든 화면의 기준. 저장은 save.js 가 DB(member 앱)에 함 ---------- */
const ACC = JSON.parse($('me-data').textContent || 'null'); // 로그인한 회원의 정보 (로그인 전이면 null)
const mem = { me: ACC ? ACC.nick : null, posts: [], meets: [], outs: [], cm: {}, votes: {}, joins: {}, at: null }; // posts ~ at : 지금 보는 동네의 커뮤니티
const DEF = {
    who: 'worker',
    at: '09:00',
    out: '18:30',
    days: 5,
    cap: 60,
    dep: 1000,
    maxT: 45,
    sleep: 7,
    form: '원룸',
    late: '0',
    pet: false,
    picks: [],
    stage: 'find',
    pt: null,
    minC: 0,
  },
  NEWU = () => ({
    prof: {},
    likes: [],
    plans: [],
    fee: 7,
    util: 6,
    chk: {},
    seen: [],
    join: [],
    up: [],
    stamp: {},
    vote: {},
    months: {},
    opt: {},
    ct: [],
    loan: 0,
    rate: 4.5,
    std: { need: ['ac', 'wash', 'fridge', 'range'], price: {}, term: 24 },
  });
const USER = { ...NEWU(), ...ACC },
  ME = () => mem.me,
  U = () => USER,
  P = () => ({ ...DEF, ...U().prof }),
  place = () => P().pt,
  // 0 은 '상관없음' → 늘 통과
  inT = t => !P().maxT || t <= P().maxT,
  inDep = v => !P().dep || v <= P().dep,
  inCap = v => !P().cap || v <= P().cap;
const need = (why, next) => {
  if (ME()) return true;
  toast(why || '가입하면 쓸 수 있어요');
  move(url.join + '?next=' + encodeURIComponent(next || here()));
  return false;
};
let KIND = '월세';

/* ---------- 자료 : 전국 실거래 건물 전부 ---------- */
let B,
  D,
  H,
  HID,
  AN,
  PLACES,
  GU = {},
  BYGU = new Map();
const MK = [
    'cctv',
    'policeDist',
    'conv',
    'cafe',
    'laundry',
    'hospital',
    'gym',
    'park',
    'vet',
    'subway',
    'bus',
    'monthly',
    'deposit',
    'perM2',
  ],
  SK = ['safe', 'conv', 'commute', 'well', 'pet', 'total'];
const FK = ['cctv', 'conv', 'cafe', 'laundry', 'pharmacy', 'bus'],
  DK = ['police', 'conv', 'cafe', 'laundry', 'pharmacy'],
  TY = ['단독·다가구', '빌라', '아파트', '오피스텔'],
  FORMS = ['원룸', '투룸', '쓰리룸 이상', '오피스텔', '아파트'];
let QF, QP;
// 집 번호 : 주소 · 이름 · 종류로 만들어서, data 를 바꿔도 같은 건물이면 번호가 그대로 (찜이 유지됨)
function homeId(h) {
  const s = [h.d.sido, h.d.gu, h.d.dong, h.ad, h.nm, h.ty].join('|');
  let a = 0xdeadbeef,
    b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
class Home {
  // f : 반경 500m 개수, p : 가장 가까운 곳(m)
  get f() {
    const o = {};
    FK.forEach((k, j) => (o[k] = QF[j][this.i]));
    return o;
  }
  get p() {
    const o = {};
    DK.forEach((k, j) => (o[k] = QP[j][this.i]));
    return o;
  }
}
let DATA = null; // 자료 읽기는 한 번만 : ready().then(...)
const ready = () =>
  (DATA ||= load().catch(e => {
    DATA = null;
    throw e;
  }));
async function load() {
  const kk = kakaoLoad(), // map.js : 카카오맵 키가 있으면 같이 부름
    res = await fetch(url.data);
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || '자료를 받지 못했어요');
  const buf = new Uint8Array(await res.arrayBuffer());
  B = JSON.parse(
    buf[0] === 31 && buf[1] === 139
      ? await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text()
      : new TextDecoder().decode(buf),
  );
  AN = B.an;
  D = B.dongs.map(([sido, gu, dong, lat, lng, m, s], i) => ({
    i,
    sido,
    gu,
    dong,
    lat,
    lng,
    m: Object.fromEntries(MK.map((k, j) => [k, m[j]])),
    s: Object.fromEntries(SK.map((k, j) => [k, s[j]])),
    homes: [],
  }));
  const q = B.deals;
  QF = q.f.map(a => Int32Array.from(a));
  QP = q.p.map(a => Int32Array.from(a));
  H = q.d.map((d, i) => {
    const h = new Home();
    h.i = i;
    h.d = D[d];
    h.ty = TY[q.t[i]];
    h.nm = q.n[i];
    h.ad = q.a[i];
    h.lat = q.la[i] / 1e5;
    h.lng = q.lo[i] / 1e5;
    h.spot = q.s[i];
    h.built = q.b[i];
    h.wn = q.wn[i];
    h.dep = q.wd[i];
    h.rent = q.wr[i];
    h.wa = q.wa[i];
    h.jn = q.jn[i];
    h.j = q.jd[i];
    h.ja = q.ja[i];
    h.sn = q.sn[i];
    h.sp = q.sp[i];
    h.sa = q.sa[i];
    h.last = q.l[i] + 202500;
    h.d.homes.push(h);
    return h;
  });
  HID = new Map();
  H.forEach(h => {
    let k = homeId(h);
    while (HID.has(k)) k += 'x';
    h.id = k;
    HID.set(k, h);
  });
  PLACES = B.places.map(([n, type, sido, lat, lng, al]) => ({ n, type, sido, lat, lng, al }));
  D.forEach(d => {
    const k = d.sido + d.gu;
    BYGU.has(k) ? BYGU.get(k).push(d) : BYGU.set(k, [d]);
    if (ok(d.m.monthly)) (GU[k] ||= []).push(d.m.monthly);
  });
  Object.values(GU).forEach(a => a.sort((x, y) => x - y));
  D.forEach(d => {
    const a = GU[d.sido + d.gu];
    d.pub = ok(d.m.monthly) && d.m.monthly < a[a.length >> 1] * 0.6;
  });
  D.forEach((d, i) => {
    d.bk = B.bk[i].map(([n, a, lat, lng]) => ({ n, a, lat, lng }));
  });
  B.bk = null;
  metro();
  B.deals = null;
  await kk;
}
const has = (h, k = KIND) => (k === '월세' ? h.wn : k === '전세' ? h.jn : h.sn),
  kindOf = h => (has(h) ? KIND : h.wn ? '월세' : h.jn ? '전세' : '매매');
const area = (h, k = kindOf(h)) => (k === '월세' ? h.wa : k === '전세' ? h.ja : h.sa) || h.wa || h.ja || h.sa;
// 집 형태 : 방 개수 자료가 없어서 빌라 · 단독은 전용면적으로 나눔
const form = (h, k) =>
  h.ty === '오피스텔' || h.ty === '아파트' ? h.ty : area(h, k) < 33 ? '원룸' : area(h, k) < 60 ? '투룸' : '쓰리룸 이상';
const cls = h =>
  h.nm && !/^\S+(길|로)$/.test(h.nm)
    ? h.nm
    : h.spot === 2
      ? `${h.nm} ${h.ty}`
      : h.ad.startsWith(h.d.dong + ' ')
        ? h.ad.slice(h.d.dong.length + 1)
        : h.ad;

/* ---------- 대중교통 시간 (지하철역과 노선 위치로 계산한 추정치) ---------- */
let MT;
function metro() {
  const X = AN.STATIONS,
    S = X.st.map(([n, lat, lng, l], i) => ({ i, n, lat, lng, line: X.lines[l] })),
    G = S.map(() => []),
    WALK = k => (k * 1250) / 67,
    BUS = k => 7 + k * 3.6,
    ACC = k => (k < 0.9 ? WALK(k) : Math.min(WALK(k), BUS(k)));
  X.edges.forEach(([a, b]) => {
    const w = 0.6 + km(S[a], S[b]) * 1.35;
    G[a].push([b, w, 0]);
    G[b].push([a, w, 0]);
  });
  S.forEach((a, i) => {
    for (let j = i + 1; j < S.length; j++) {
      const b = S[j];
      if (Math.abs(a.lat - b.lat) > 0.006 || a.line === b.line) continue;
      const k = km(a, b);
      if (k < 0.25 || (a.n === b.n && k < 0.65)) {
        const w = 4 + k * 8;
        G[i].push([j, w, 1]);
        G[j].push([i, w, 1]);
      }
    }
  });
  const cell = new Map(),
    cs = 0.07,
    ck = (a, b) => a * 10000 + b;
  S.forEach(s => {
    const k = ck(Math.floor(s.lat / cs), Math.floor(s.lng / cs));
    cell.has(k) ? cell.get(k).push(s) : cell.set(k, [s]);
  });
  const near = (p, n = 6, max = 6) => {
    const a = Math.floor(p.lat / cs),
      b = Math.floor(p.lng / cs),
      o = [];
    for (let i = -1; i < 2; i++)
      for (let j = -1; j < 2; j++)
        for (const s of cell.get(ck(a + i, b + j)) || []) {
          const k = km(p, s);
          if (k <= max) {
            let t = o.length;
            while (t && o[t - 1][0] > k) t--;
            o.splice(t, 0, [k, s]);
            if (o.length > n) o.pop();
          }
        }
    return o;
  };
  const memo = new Map();
  function to(goal) {
    const key = goal.lat + ',' + goal.lng;
    if (memo.has(key)) return memo.get(key);
    const dist = Array(S.length).fill(1e9),
      next = Array(S.length).fill(null),
      heap = [];
    const push = (d, i) => {
      let k = heap.push([d, i]) - 1;
      while (k) {
        const q = (k - 1) >> 1;
        if (heap[q][0] <= heap[k][0]) break;
        [heap[q], heap[k]] = [heap[k], heap[q]];
        k = q;
      }
    };
    const pop = () => {
      const t = heap[0],
        e = heap.pop();
      if (heap.length) {
        heap[0] = e;
        let k = 0;
        for (;;) {
          let c = 2 * k + 1;
          if (c >= heap.length) break;
          if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
          if (heap[k][0] <= heap[c][0]) break;
          [heap[k], heap[c]] = [heap[c], heap[k]];
          k = c;
        }
      }
      return t;
    };
    near(goal).forEach(([k, s]) => {
      dist[s.i] = ACC(k);
      push(dist[s.i], s.i);
    });
    while (heap.length) {
      const [d, i] = pop();
      if (d > dist[i]) continue;
      G[i].forEach(([j, w, x]) => {
        const v = d + w;
        if (v < dist[j]) {
          dist[j] = v;
          next[j] = [i, w, x];
          push(v, j);
        }
      });
    }
    const fast = new Map(),
      first = home => {
        const k = km(home, goal);
        let best = { min: k < 1.6 ? WALK(k) : BUS(k * 1.15), by: k < 1.6 ? 'walk' : 'bus', at: null };
        near(home).forEach(([a, s]) => {
          const v = ACC(a) + 3 + dist[s.i];
          if (v < best.min && next[s.i]) best = { min: v, by: 'rail', at: s, acc: ACC(a), accKm: a };
        });
        best.km = k;
        return best;
      };
    const o = {
      min: home => {
        const hk = home.lat * 1e7 + home.lng;
        let v = fast.get(hk);
        if (v === undefined) fast.set(hk, (v = Math.max(1, Math.round(first(home).min))));
        return v;
      },
      full: home => {
        const best = first(home),
          r = { min: Math.max(1, Math.round(best.min)), by: best.by, km: best.km, legs: [] };
        if (best.at) {
          let i = best.at.i,
            leg = { line: S[i].line, from: S[i], to: S[i], n: 0, min: 0 };
          r.acc = Math.round(best.acc);
          r.accBy = (best.accKm * 1250) / 67 <= best.acc + 0.01 ? 'walk' : 'bus';
          while (next[i]) {
            const [j, w, x] = next[i];
            if (x) {
              if (leg.n) r.legs.push(leg);
              leg = { line: S[j].line, from: S[j], to: S[j], n: 0, min: 0 };
            } else {
              leg.to = S[j];
              leg.n++;
              leg.min += w;
            }
            i = j;
          }
          if (leg.n) r.legs.push(leg);
          const last = km(S[i], goal);
          r.out = Math.round(ACC(last));
          r.outBy = WALK(last) <= ACC(last) + 0.01 ? 'walk' : 'bus';
        }
        return r;
      },
    };
    memo.set(key, o);
    return o;
  }
  MT = { S, to, near, edges: X.edges };
}
const LINE = {
  '1호선': '#0052a4',
  '2호선': '#00a84d',
  '3호선': '#ef7c1c',
  '4호선': '#00a5de',
  '5호선': '#996cac',
  '6호선': '#cd7c2f',
  '7호선': '#747f00',
  '8호선': '#e6186c',
  '9호선': '#bdb092',
  신분당선: '#d4003b',
  수인분당선: '#f5a200',
  경의중앙선: '#77c4a3',
  공항철도: '#0090d2',
  경춘선: '#0c8e72',
  경강선: '#0054a6',
  서해선: '#81a914',
  신림선: '#6789ca',
  우이신설선: '#b0ce18',
  김포골드라인: '#a17800',
  '인천 1호선': '#7ca8d5',
  '인천 2호선': '#ed8b00',
  에버라인: '#12805a',
  의정부경전철: '#fda600',
};
const lineC = l => LINE[l] || LINE[(l.match(/\d호선/) || [])[0]] || '#5b7a99';
const T = x => (place() ? MT.to(place()).min(x) : null),
  stn = s => s.n.replace(/역$/, '') + '역';
const tTxt = t => (t > 120 ? '2시간 넘음' : t + '분');

/* ---------- 돈 ---------- */
const RATE = 0.045,
  won1 = v => Math.round(v * 10) / 10,
  ride = r => (r.by === 'walk' ? 0 : 1550 + Math.max(0, Math.ceil((r.km * 1.25 - 10) / 5)) * 100);
const price = (h, k = kindOf(h)) =>
  k === '월세' ? `월세 ${big(h.dep)}/${won1(h.rent)}` : k === '전세' ? `전세 ${big(h.j)}` : `매매 ${big(h.sp)}`;
const med = a => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[s.length >> 1] : null;
};
// 적정 월세 (다중 선형 회귀)
function fair(h) {
  const m = h.d.m,
    M = AN.MODEL;
  if (!h.wn || !ok(m.perM2) || !h.built || h.wa > 60 || h.wa < 10) return null;
  const x = [
      1,
      Math.log(h.wa),
      lim(2026 - h.built, 0, 50) / 10,
      ...M.types.map(t => +(t === h.ty)),
      Math.log(m.perM2),
      Math.log1p(ok(m.subway) ? m.subway : 20000),
    ],
    y = x.reduce((a, v, i) => a + v * M.w[i], 0),
    back = q => Math.exp(y + q) - (h.dep * RATE) / 12,
    v = back(0);
  return v <= 5 ? null : { v, lo: Math.max(0, back(M.q[1])), hi: back(M.q[2]), gap: h.rent - v };
}
// 주변 시세 : 같은 시군구 · 같은 종류 · 크기 25% 안의 집들과 비교. 월세는 보증금을 이자로 바꿔 더한 값
const worth = (h, k) => (k === '월세' ? h.rent + (h.dep * RATE) / 12 : k === '전세' ? h.j : h.sp),
  mkMemo = new Map();
function market(h) {
  const k = kindOf(h),
    id = k + h.i;
  if (mkMemo.has(id)) return mkMemo.get(id);
  const a = area(h, k),
    v = worth(h, k),
    vs = [],
    bs = [];
  for (const d of BYGU.get(h.d.sido + h.d.gu))
    for (const x of d.homes)
      if (x.ty === h.ty && has(x, k) && Math.abs(area(x, k) - a) <= a * 0.25 && (k !== '월세' || x.rent > 0)) {
        vs.push(worth(x, k));
        if (x.built) bs.push(x.built);
      }
  let o = null;
  if (vs.length >= 8) {
    const m = med(vs),
      g = v - m,
      r = g / m;
    o = {
      k,
      v,
      vs,
      built: med(bs),
      med: m,
      gap: g,
      r,
      cheap: vs.filter(x => x > v).length / vs.length,
      t:
        Math.abs(r) < 0.05
          ? '주변 시세와 비슷해요'
          : `주변보다 ${big(Math.max(1, Math.round(Math.abs(g))))}만 원 ${g < 0 ? '저렴해요' : '비싸요'}`,
      c: Math.abs(r) < 0.05 ? 'same' : g < 0 ? 'low' : 'high',
      odd: r < -0.45,
    };
  }
  mkMemo.set(id, o);
  return o;
}
// 반경 500m 시설이 그 시도 건물 중 어디쯤인지 0(적음) ~ 100(많음 · 가까움)
function pct(k, v, sido) {
  const q = (AN.REF[sido] || AN.REF['서울'])[k];
  if (!q) return null;
  let i = 0;
  while (i < 20 && q[i + 1] <= v) i++;
  const st = i >= 20 ? 0 : (v - q[i]) / (q[i + 1] - q[i] || 1),
    p = v <= q[0] ? 0 : Math.min(100, (i + lim(st, 0, 1)) * 5);
  return Math.round(k === 'police' ? 100 - p : p);
}
const safeP = h => Math.round((pct('cctv', h.f.cctv, h.d.sido) + pct('police', h.p.police, h.d.sido)) / 2),
  convP = h =>
    Math.round(['conv', 'laundry', 'pharmacy', 'cafe'].reduce((a, k) => a + pct(k, h.f[k], h.d.sido), 0) / 4);
const topTxt = p => (p >= 50 ? `상위 ${Math.max(1, 100 - p)}%` : `하위 ${Math.max(1, p)}%`),
  lvl = p => (p >= 70 ? '좋은 편' : p >= 40 ? '보통' : '아쉬운 편');

/* ---------- 나와 맞는지 : 가입할 때 넣은 생활 → 비중 ---------- */
function W() {
  if (U().learn) return { ...U().learn };
  const p = P(),
    w = { c: 4, cost: 4, safe: 1, conv: 2, well: 1, pet: p.pet ? 4 : 0 };
  if (p.who === 'student') w.c = 5;
  if (p.who === 'etc') {
    w.cost = 6;
    w.c = 2;
  }
  if (p.days <= 2 && (p.days || place())) {
    w.c = 1;
    w.conv = 4;
    w.well = 3;
  }
  if (p.late === '1') w.safe = 3;
  if (p.late === '3') w.safe = 5;
  p.picks.forEach(k => (w[k] += 4));
  return w;
}
const eq = h => h.rent + (h.dep * RATE) / 12;
function fit(h, t, w) {
  const p = P(),
    v = {
      c: lim(100 - (t - 10) * 1.5, 0, 100),
      cost: lim(115 - (80 * eq(h)) / (p.cap || DEF.cap), 0, 100),
      safe: safeP(h),
      conv: convP(h),
      well: h.d.s.well ?? 50,
      pet: h.d.s.pet ?? 50,
    };
  let a = 0,
    b = 0;
  for (const k in w) {
    a += w[k] * v[k];
    b += w[k];
  }
  return a / b;
}
// 내 기준 하나하나를 통과했는지 → 매물 카드 · 상세의 '나와 맞나요'
function checks(h) {
  const p = P(),
    k = kindOf(h),
    t = T(h),
    o = [];
  if (!ME()) return null;
  if (place() && p.maxT) o.push(['이동', t <= p.maxT, `${esc(place().n)}까지 ${tTxt(t)}`, `${p.maxT}분 안`]);
  if (k === '월세') {
    if (p.cap) o.push(['월세', h.rent <= p.cap, `${won1(h.rent)}만 원`, `${p.cap}만 원 이하`]);
    if (p.dep) o.push(['보증금', h.dep <= p.dep, `${big(h.dep)}만 원`, `${big(p.dep)}만 원 이하`]);
  } else if (k === '전세' && p.dep) o.push(['전세금', h.j <= p.dep, `${big(h.j)}만 원`, `${big(p.dep)}만 원 이하`]);
  if (p.form) o.push(['집 형태', form(h) === p.form, form(h), p.form]);
  if (p.late !== '0') o.push(['밤길', safeP(h) >= 50, `안전 ${topTxt(safeP(h))}`, '지역 평균 이상']);
  if (p.pet) o.push(['반려동물', (h.d.m.vet || 0) > 0, `동네 동물병원 ${h.d.m.vet || 0}곳`, '동물병원 있음']);
  return { o, n: o.filter(x => x[1]).length, m: o.length };
}
const inMy = (h, t = T(h)) => {
  const p = P();
  return (
    (!place() || inT(t)) &&
    (KIND === '월세' ? inCap(h.rent) && inDep(h.dep) : KIND === '전세' ? inDep(h.j) : true) &&
    (!p.form || form(h) === p.form)
  );
};
// 집을 두 문장으로
function tale(h) {
  const st = MT.near(h, 1)[0],
    a = area(h),
    sp = safeP(h),
    cp = convP(h),
    s = [];
  s.push(`${h.built ? `${h.built}년에 지은 ` : ''}${form(h)}, 전용 ${a}㎡(${pyeong(a)}평)예요.`);
  s.push(
    st && st[0] < 1.6
      ? `${stn(st[1])}까지 걸어서 ${Math.max(1, Math.round((st[0] * 1250) / 67))}분이고, `
      : `지하철역은 멀고, 500m 안에 버스 정류장이 ${h.f.bus}곳 있어요. `,
  );
  s.push(
    h.f.conv
      ? `편의점은 걸어서 ${Math.max(1, Math.round((h.p.conv * 1.25) / 67))}분 거리예요.`
      : '500m 안에는 편의점이 없어요.',
  );
  s.push(
    sp >= 65 && cp >= 65
      ? ' 밤길과 생활 편의가 모두 좋은 편이에요.'
      : sp >= 65
        ? ' 밤길은 좋은 편인데 가게는 많지 않아요.'
        : cp >= 65
          ? ' 가게는 많은데 밤길은 한번 걸어보는 게 좋아요.'
          : '',
  );
  return s.join(' ').replace(/  +/g, ' ');
}
const likes = () =>
  U()
    .likes.map(k => HID.get(k))
    .filter(Boolean);

/* ---------- 여러 화면이 같이 쓰는 조각 ---------- */
const PATH = {
  heart: 'M20.8 4.9a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.3a5.5 5.5 0 0 0 0-7.8Z',
  x: 'm6 6 12 12M6 18 18 6',
  warn: 'M12 3.500 2.500 20h19ZM12 9.500v5M12 17.300h.01',
  down: 'm6 9 6 6 6-6',
  find: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 5 5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  play: 'M7 4v16l13-8Z',
  stop: 'M8 5v14M16 5v14',
  back: 'M9 7 4 12l5 5M4 12h11a5 5 0 0 1 0 10h-2',
  tick: 'm5 12 5 5L20 7',
  home: 'M3 11 12 3l9 8v10h-7v-7h-4v7H3Z',
  town: 'M12 21s8-6 8-12a8 8 0 1 0-16 0c0 6 8 12 8 12Zm0-9a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
  bill: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2ZM9 8h6M9 12h6',
  life: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm0-16v6l4 2',
  menu: 'M4 7h16M4 12h16M4 17h16',
  guide: 'M4 5h6a3 3 0 0 1 2 1 3 3 0 0 1 2-1h6v14h-6a3 3 0 0 0-2 1 3 3 0 0 0-2-1H4ZM12 6v14',
  talk: 'M4 5h16v11H11l-5 4v-4H4Z',
  shop: 'M4 10v10h16V10M3 10l2-6h14l2 6a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0ZM10 20v-5h4v5',
  cart: 'M3 4h3l2 11h10l2-8H7M9 20h.1M17 20h.1',
  people: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm8 0a3 3 0 1 0 0-6M2 20c0-4 3-6 6-6s6 2 6 6M16 14c3 0 6 2 6 6',
  shield: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6Z',
  go: 'm9 6 6 6-6 6',
  left: 'm15 6-6 6 6 6',
  cam: 'M3 8l12-3 2 6-12 3ZM5 14v5M17 9l4-1M3 19h6',
  gift: 'M4 11h16v9H4ZM3 7h18v4H3ZM12 7v13M12 7c-5 0-5-4-3-4s3 4 3 4 1-4 3-4 2 4-3 4',
  key: 'M14 10a4 4 0 1 1-3 3l-7 7v-3h3v-3h3l1-1M15 8h.1',
  swap: 'M4 8h15l-4-4M20 16H5l4 4',
  bell: 'M4 12h3l2 6 4-14 2 8h5',
  ring: 'M6 17V11a6 6 0 0 1 12 0v6l2 2H4ZM10 21h4',
  phone: 'M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2Z',
  copy: 'M8 8h12v12H8ZM16 8V4H4v12h4',
  moon: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10Z',
  gym: 'M3 10v4M6 7v10M18 7v10M21 10v4M6 12h12',
  paw: 'M12 20c-4 0-6-2-6-4s3-5 6-5 6 3 6 5-2 4-6 4ZM5 9h.1M9 5h.1M15 5h.1M19 9h.1',
  filter: 'M4 7h16M7 12h10M10 17h4',
  cup: 'M7 4h10v6a5 5 0 0 1-10 0ZM7 6H3v1a4 4 0 0 0 4 4M17 6h4v1a4 4 0 0 1-4 4M12 15v5M8 20h8',
};
/* 두 색 아이콘 (그린 선 + 옐로우 · 민트 채움). 20px 이상으로 부르면 이 그림을 씀 */
const DUO = {
  train:
    '<rect class="g" x="7" y="3.500" width="18" height="20" rx="3.500"/><rect class="w" x="10" y="9" width="12" height="6"/><path d="M16 9v6M13 6.300h6M11.500 23.500 8.500 28.500M20.500 23.500l3 5M10 26.200h12"/><circle class="y" cx="11.800" cy="19" r="1.500"/><circle class="y" cx="20.200" cy="19" r="1.500"/>',
  home: '<path class="y" d="M7 14v13.500h18V14L16 6.500Z"/><path class="w" d="M13 27.500v-7.500h6v7.500"/><path d="M4 16 16 5.500 28 16"/>',
  town: '<path class="y" d="M16 28.500s9.500-8 9.500-15.500a9.500 9.500 0 0 0-19 0c0 7.500 9.500 15.500 9.500 15.500Z"/><circle class="w" cx="16" cy="13" r="3.600"/>',
  bill: '<path class="w" d="M7.500 4h17v24l-2.900-2.200-2.800 2.200-2.800-2.200-2.800 2.200-2.800-2.200L7.500 28Z"/><path d="M12 10h8M12 14.500h8"/><path class="y" d="M12 18.500h8v3h-8Z"/>',
  life: '<circle class="y" cx="16" cy="16" r="11.500"/><path d="M16 9v7.200l4.800 2.800"/>',
  shop: '<path class="w" d="M6.500 14v13.500h19V14"/><path class="y" d="M5 11.500 7.500 5h17l2.500 6.500a3.700 3.700 0 0 1-7.300 0 3.700 3.700 0 0 1-7.400 0 3.700 3.700 0 0 1-7.300 0Z"/><path class="g" d="M13 27.500v-7h6v7"/>',
  tick: '<rect class="y" x="4.500" y="4.500" width="23" height="23" rx="3"/><path d="m10 16.500 4.200 4.200L22.500 12"/>',
  shield:
    '<path class="g" d="M16 3.500 26.500 7.500v8c0 6.800-4.500 11-10.500 13-6-2-10.500-6.200-10.500-13v-8Z"/><path class="y" d="M16 9l1.900 4 4.300.500-3.200 3 .9 4.300L16 18.700l-3.900 2.100.9-4.300-3.200-3 4.300-.500Z"/>',
  cam: '<path class="y" d="M4.500 10.500 21 6l2.700 8.700L7.200 19.200Z"/><path class="g" d="m23 10.500 4.500-1.300 1 3.700-4.500 1.200"/><path d="M9.500 18.600v7M5 25.600h9"/><circle class="w" cx="18.300" cy="11.700" r="1.600"/>',
  cross: '<path class="y" d="M12 5h8v7h7v8h-7v7h-8v-7H5v-8h7Z"/>',
  cafe: '<path class="y" d="M6 12h16v8a7 7 0 0 1-7 7h-2a7 7 0 0 1-7-7Z"/><path d="M22 14.500h2a3 3 0 0 1 0 6.500h-2.300M11 4.500v3.500M16.500 4.500v3.500"/>',
  wash: '<rect class="g" x="6" y="4" width="20" height="24" rx="2.500"/><circle class="w" cx="16" cy="18" r="6"/><path class="y" d="M10.400 18.500c2-1.500 3.700 1.500 5.600 0s3.600-1.500 5.600 0a6 6 0 0 1-11.200 0Z"/><path d="M10 8h3M20.500 8h1.500"/>',
  cal: '<rect class="w" x="5" y="6.500" width="22" height="21" rx="2.500"/><path class="y" d="M5 13V9a2.500 2.500 0 0 1 2.500-2.500h17A2.500 2.500 0 0 1 27 9v4Z"/><path d="M11 4v5M21 4v5M12 20.500l3 3 5-5.500"/>',
  doc: '<path class="w" d="M8 4h11l6 6v18H8Z"/><path class="y" d="M19 4v6h6"/><path d="M12 15h9M12 19h9M12 23h5"/>',
  won: '<circle class="y" cx="16" cy="16" r="11.500"/><path d="m10 12 3 9 3-8 3 8 3-9M9 16h14"/>',
  gift: '<path class="y" d="M6 14h20v13.500H6Z"/><path class="g" d="M4.500 9.500h23V14h-23Z"/><path d="M16 9.500v18M16 9.500c-7 0-7-5.500-4.200-5.500s4.200 5.500 4.200 5.500 1.400-5.500 4.200-5.500S23 9.500 16 9.500"/>',
  talk: '<path class="y" d="M4.500 6h23v15.500h-12L9 27v-5.500H4.500Z"/><path d="M11 13.700h.1M16 13.700h.1M21 13.700h.1" stroke-width="3"/>',
  ring: '<path class="y" d="M8 22v-8a8 8 0 0 1 16 0v8l2.500 2.500h-21Z"/><path d="M13 27.500a3.200 3.200 0 0 0 6 0M16 6V4"/>',
  key: '<circle class="y" cx="11" cy="21" r="6"/><path d="m15.500 16.500 11-11M22 10l4 4M18.500 13.500l3 3"/>',
};
const ic = (k, s = 20, f) =>
  s >= 20 && DUO[k] && !f
    ? `<svg class="duo" aria-hidden="true" width="${Math.round(s * 1.35)}" height="${Math.round(s * 1.35)}" viewBox="0 0 32 32">${DUO[k]}</svg>`
    : `<svg aria-hidden="true" width="${s}" height="${s}" viewBox="0 0 24 24" fill="${f ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${PATH[k]}"/></svg>`;
const em = k => `<i class="em e-${k}" aria-hidden="true"></i>`;
const hrt = h => {
  const on = U().likes.includes(h.id);
  return `<button class="hrt${on ? ' on' : ''}" data-like="${h.id}" aria-pressed="${on}" aria-label="${esc(h.d.dong)} ${esc(cls(h))} 찜 ${on ? '빼기' : '하기'}">${ic('heart', 20, on)}</button>`;
};
const roomSq = (a, s = 68) => {
  const k = lim(Math.sqrt(a / 85), 0.34, 1) * s;
  return `<span class="sq" style="width:${s}px;height:${s}px"><i style="width:${k.toFixed(0)}px;height:${k.toFixed(0)}px"></i><b>${Math.round(a)}㎡</b></span>`;
};
const seg = (a, on, key) =>
  `<div class="seg" role="group">${a.map(([v, t]) => `<button data-${key}="${v}" aria-pressed="${String(v) === String(on)}">${t}</button>`).join('')}</div>`;
const sel = (k, n, o, v) =>
  `<label class="sel${v && k !== 'kind' ? ' on' : ''}"><select data-f="${k}" aria-label="${n}">${o.map(([a, b]) => `<option value="${a}"${String(a) === String(v) ? ' selected' : ''}>${b}</option>`).join('')}</select>${ic('down', 14)}</label>`;
const mkChip = h => {
    const m = market(h);
    if (!m) return '';
    const w = m.c === 'low' && !m.odd ? reasons(h, m)[0] : null;
    return `<em class="mk1 ${m.c}">${m.t}</em>${m.odd ? '<em>공공임대 확인</em>' : w ? `<em>${w[0]}</em>` : ''}`;
  },
  fitChip = h => {
    const c = checks(h);
    return c && c.m ? `<em class="ft1${c.n === c.m ? ' all' : ''}">내 기준 ${c.m}개 중 ${c.n}개</em>` : '';
  };
const SIDO = [
  '서울',
  '경기',
  '인천',
  '부산',
  '대구',
  '광주',
  '대전',
  '울산',
  '세종',
  '강원',
  '충북',
  '충남',
  '전북',
  '전남',
  '경북',
  '경남',
  '제주',
];
const today = () => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  },
  dday = s => Math.round((new Date(s + 'T00:00:00') - today()) / 864e5);
const FONT = 'Pretendard,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR","Noto Sans CJK KR",sans-serif';
let toastT;
function toast(s) {
  const e = $('toast');
  e.textContent = s;
  e.classList.add('on');
  clearTimeout(toastT);
  toastT = setTimeout(() => e.classList.remove('on'), 2600);
}
// 이름으로 고르는 칸 : 학교 · 회사 · 역 · 동네
const clean = s => s.replace(/[\s·,.]/g, '');
function lookup(q, dong = true) {
  const c = clean(q);
  if (!c) return [];
  const seen = new Set();
  const a = PLACES.filter(p => clean(p.n).includes(c) || p.al.split(' ').some(x => x && x.startsWith(c)))
    .slice(0, 5)
    .map(p => ({ t: p.n, s: p.type === 'student' ? '학교' : '업무지구', p }));
  const b = MT.S.filter(s => {
    const n = stn(s);
    if (!clean(n).startsWith(c) || seen.has(n)) return false;
    seen.add(n);
    return true;
  })
    .slice(0, 4)
    .map(s => ({ t: stn(s), s: '역', p: { n: stn(s), lat: s.lat, lng: s.lng } }));
  const g = dong
    ? [
        ...new Set(
          D.filter(d => clean(d.gu).startsWith(c) || clean(d.sido + d.gu).startsWith(c)).map(d => d.sido + '|' + d.gu),
        ),
      ]
        .slice(0, 3)
        .map(k => {
          const [s, u] = k.split('|'),
            f = D.filter(d => d.sido === s && d.gu === u);
          return {
            t: `${s} ${u}`,
            s: '시·군·구',
            p: {
              n: u,
              z: 5200,
              lat: f.reduce((a, d) => a + d.lat, 0) / f.length,
              lng: f.reduce((a, d) => a + d.lng, 0) / f.length,
            },
          };
        })
    : [];
  const e =
    c.length > 1
      ? D.filter(d => clean(d.dong).startsWith(c) || clean(d.gu + d.dong).startsWith(c))
          .sort((x, y) => y.homes.length - x.homes.length)
          .slice(0, 5)
          .map(d => ({ t: `${d.sido} ${d.gu} ${d.dong}`, s: '동네', p: { n: d.dong, lat: d.lat, lng: d.lng, d } }))
      : [];
  return [...a, ...b, ...g, ...e].slice(0, 9);
}
function suggest(inp, on, dong) {
  const box = document.createElement('ul');
  box.className = 'sug';
  box.hidden = true;
  inp.parentNode.classList.add('sugw');
  inp.after(box);
  inp.autocomplete = 'off';
  inp.setAttribute('role', 'combobox');
  inp.setAttribute('aria-expanded', 'false');
  let ls = [],
    at = -1;
  const show = () => {
    box.innerHTML =
      ls
        .map((x, i) => `<li class="${i === at ? 'on' : ''}" data-s="${i}"><b>${esc(x.t)}</b><small>${x.s}</small></li>`)
        .join('') || '<li class="no">찾는 곳이 없어요. 학교, 회사, 역, 동네 이름으로 찾아보세요.</li>';
    box.hidden = !inp.value.trim();
    inp.setAttribute('aria-expanded', String(!box.hidden));
  };
  const go = i => {
    if (!ls[i]) return;
    inp.value = ls[i].t;
    box.hidden = true;
    on(ls[i].p, ls[i].t);
  };
  inp.addEventListener('focus', () => inp.select());
  inp.addEventListener('input', () => {
    ls = lookup(inp.value, dong);
    at = ls.length ? 0 : -1;
    show();
  });
  inp.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      at = lim(at + (e.key === 'ArrowDown' ? 1 : -1), 0, ls.length - 1);
      show();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!box.hidden) go(Math.max(0, at));
    } else if (e.key === 'Escape') box.hidden = true;
  });
  box.addEventListener('mousedown', e => {
    const l = e.target.closest('[data-s]');
    if (l) {
      e.preventDefault();
      go(+l.dataset.s);
    }
  });
  inp.addEventListener('blur', () => (box.hidden = true));
}

/* ---------- 업체 등록 옵션 : 실제로는 중개업체가 매물을 올릴 때 넣는 값. 지금은 등록 전이라 화면 확인용 예시 ---------- */
const rnd = (i, k) => {
  let x = ((i + 1) * 2654435761 + k * 40503) >>> 0;
  x ^= x >>> 15;
  x = Math.imul(x, 2246822519) >>> 0;
  x ^= x >>> 13;
  return (x >>> 0) / 4294967296;
};
function sopt(h) {
  const p = h.ty === '오피스텔' ? 0.95 : h.built >= 2010 ? 0.85 : 0.62,
    o = {};
  Object.keys(OPT).forEach((k, i) => (o[k] = +(rnd(h.i, i) < (i < 4 ? p : p - 0.3))));
  return o;
}
/* ---------- 집 그림 : 사진이 아니라 자료로 그림. 종류 · 지은 해 · 안전(가로등 수) · 편의(가게) · 역 거리 ---------- */
function bld(h, night) {
  const A = !h.d,
    t = A ? '아파트' : h.ty,
    y = A ? 2024 : h.built || 2000,
    r = k => rnd(A ? [...h.id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 99991 : h.i, k),
    s = A ? 2 : Math.round(safeP(h) / 34),
    c = A ? 1 : convP(h) > 50,
    st = A ? 0 : (q => q && q[0] < 0.8)(MT.near(h, 1)[0]);
  const [w0, w1] = A
      ? [
          ['#f4f6f4', '#d6ddcc'],
          ['#e9e2d6', '#cdbfa8'],
          ['#d9e6df', '#a9c7b6'],
          ['#e3e3e6', '#bfc2c8'],
        ][(r(21) * 4) | 0]
      : y < 1996
        ? ['#b06a4c', '#96563b']
        : y < 2008
          ? ['#cfa986', '#b58e6b']
          : y < 2018
            ? ['#d9ddd9', '#b9c0bb']
            : ['#f4f6f4', '#d6ddcc'],
    sky = night ? '#143524' : ['#e4f4ec', '#fff5d2', '#dceeee'][(r(20) * 3) | 0],
    lit = night ? '#ffe08a' : '#fff6d6',
    off = night ? '#2b4a3a' : '#8fb3a5';
  let g = '';
  const win = (x, y0, W, Hh, nx, ny, ww, hh) => {
    let o = '';
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < ny; j++)
        o += `<rect x="${(x + (W / nx) * (i + 0.5) - ww / 2).toFixed(1)}" y="${(y0 + (Hh / ny) * (j + 0.5) - hh / 2).toFixed(1)}" width="${ww}" height="${hh}" fill="${r(30 + i * 9 + j) < 0.5 ? lit : off}"/>`;
    return o;
  };
  if (t === '아파트')
    g =
      A && r(22) < 0.4
        ? `<rect x="30" y="12" width="26" height="66" fill="${w0}"/>${win(31, 14, 24, 60, 3, 10, 5, 3.4)}<rect x="60" y="20" width="26" height="58" fill="${w1}"/>${win(61, 22, 24, 52, 3, 9, 5, 3.4)}`
        : `<rect x="26" y="16" width="30" height="62" fill="${w0}"/><rect x="26" y="16" width="5" height="62" fill="${w1}"/>${win(31, 18, 25, 56, 3, 9, 5, 3.6)}<rect x="62" y="24" width="34" height="54" fill="${w0}"/><rect x="62" y="24" width="5" height="54" fill="#12805a"/>${win(67, 26, 29, 48, 3, 8, 6, 3.6)}`;
  else if (t === '오피스텔')
    g = `<rect x="42" y="10" width="36" height="68" fill="${w0}"/><rect x="42" y="10" width="36" height="4" fill="#0f6446"/>${win(43, 15, 34, 54, 4, 9, 6.4, 4)}<rect x="42" y="70" width="36" height="8" fill="${w1}"/>`;
  else if (t === '빌라')
    g = `<rect x="32" y="28" width="54" height="42" fill="${w0}"/><rect x="30" y="25" width="58" height="4" fill="${w1}"/>${win(33, 29, 52, 40, 3, 3, 11, 7)}<path d="M36 70v8M58 70v8M82 70v8" stroke="${w1}" stroke-width="3"/><rect x="62" y="69" width="12" height="9" fill="${w1}"/>`;
  else
    g = `<rect x="34" y="40" width="50" height="38" fill="${w0}"/><path d="M30 41 59 22l29 19Z" fill="${y < 2008 ? '#6d4a3a' : '#0f6446'}"/>${win(35, 42, 48, 22, 3, 1, 10, 9)}<rect x="53" y="62" width="12" height="16" fill="${w1}"/>${win(35, 62, 15, 14, 1, 1, 9, 8)}`;
  const lamp = x =>
    `<path d="M${x} 78V56h5" fill="none" stroke="${night ? '#6f8d7d' : '#7d8a83'}" stroke-width="1.6"/><circle cx="${x + 6}" cy="57" r="2.4" fill="#ffc91f"/>${night ? `<path d="M${x + 6} 58 ${x} 78h12Z" fill="#ffc91f" opacity=".18"/>` : ''}`;
  return `<svg class="bld" viewBox="-40 4 200 80" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect x="-60" y="-60" width="240" height="150" fill="${sky}"/>${night ? '<circle cx="101" cy="15" r="6" fill="#f4f1d6"/>' : ''}<path d="M-60 60q34-14 60 0 20-12 42-3t40-4 38 4q34-12 60 3v25H-60Z" fill="${night ? '#0e2a1c' : '#bfe3cf'}"/>${st ? `<path d="M-60 50h240" stroke="${night ? '#3c6350' : '#9db5a8'}" stroke-width="2"/><rect x="88" y="42" width="30" height="7" rx="1.500" fill="#12805a"/><rect x="88" y="47.200" width="30" height="1.800" fill="#ffc91f"/><path d="M92 45h22" stroke="#fff" stroke-width="2" stroke-dasharray="4 2"/>` : ''}<rect x="-60" y="78" width="240" height="12" fill="${night ? '#1d2f26' : '#dfe4e0'}"/>${g}${c ? `<rect x="90" y="62" width="22" height="16" fill="#fff"/><path d="M89 62h24l-2 5H91Z" fill="#ffc91f"/><rect x="93" y="69" width="10" height="7" fill="${lit}"/>` : `<circle cx="101" cy="68" r="8" fill="#3fa47c"/><path d="M101 70v8" stroke="#6d4a3a" stroke-width="2"/>`}${[8, 20, 104].slice(0, s).map(lamp).join('')}</svg>`;
}
