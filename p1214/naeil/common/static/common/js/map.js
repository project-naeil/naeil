/* ===== map.js : 전국 지도. 맞춤매물 · 예산별 생활지도 · 동네궁합이 같이 씀 =====
   .env 의 KAKAO_MAP_KEY 에 카카오맵 JavaScript 키를 넣으면 바탕이 카카오맵으로 바뀜 (매물 버튼과 동네 색은 그대로)
   키가 없거나 카카오맵이 열리지 않으면 직접 그린 지도(행정동 경계 · 지하철 노선)를 씀
   mountMap(칸, { v 처음 위치, tint() 동네 색, marks(m) 위에 올릴 버튼 html, moved() 움직인 뒤 }) */
let geo = null,
  MAP = null;
const HAN = [
  [126.812, 37.586],
  [126.852, 37.572],
  [126.883, 37.556],
  [126.905, 37.545],
  [126.932, 37.534],
  [126.95, 37.519],
  [126.975, 37.51],
  [126.995, 37.514],
  [127.013, 37.53],
  [127.04, 37.536],
  [127.062, 37.527],
  [127.083, 37.521],
  [127.102, 37.527],
  [127.114, 37.543],
  [127.135, 37.558],
  [127.172, 37.574],
];
/* ---------- 카카오맵 ---------- */
let KK = null; // 카카오맵을 쓸 수 있으면 kakao.maps
// SDK 는 한 번만 부름. 5초 안에 안 열리면 직접 그린 지도로 (키가 틀리거나 도메인을 등록하지 않았을 때)
const kakaoLoad = () =>
  new Promise(done => {
    const key = document.body.dataset.kakao;
    if (!key || KK) return done();
    const fail = why => {
      console.warn('카카오맵을 열지 못해서 기본 지도를 씁니다 :', why);
      done();
    };
    const t = setTimeout(() => fail('시간 초과'), 5000),
      s = document.createElement('script');
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(key)}&autoload=false`;
    s.onerror = () => {
      clearTimeout(t);
      fail('키와 JavaScript SDK 도메인을 확인해 주세요');
    };
    s.onload = () =>
      kakao.maps.load(() => {
        clearTimeout(t);
        KK = kakao.maps;
        done();
      });
    document.head.append(s);
  });
// 우리 지도의 크기 s (경도 1도 = s 픽셀) ↔ 카카오맵 단계 1~13 (3단계에서 1픽셀 = 1m)
const kLevel = s => lim(Math.round(3 + Math.log2(88800 / s)), 1, 13);

const KOREA = { cx: 127.75, cy: 35.83, s: 104 };
function mkGeo() {
  const f = (rs, o) => {
      const p = new Path2D();
      let a = 999,
        b = 999,
        c = -999,
        d = -999;
      rs.forEach(r => {
        r.forEach(([x, y], i) => {
          i ? p.lineTo(x, y) : p.moveTo(x, y);
          a = Math.min(a, x);
          c = Math.max(c, x);
          b = Math.min(b, y);
          d = Math.max(d, y);
        });
        p.closePath();
      });
      return { p, a, b, c, d, ...o };
    },
    dm = new Map(D.map(d => [d.sido + '|' + d.gu + '|' + d.dong, d]));
  geo = {
    gu: Object.entries(B.gu).map(([k, o]) => f(o.r, { k: k.replace('|', '') })),
    sd: Object.entries(B.sd).map(([k, o]) => f(o.r, { k })),
    dg: Object.entries(B.dg).flatMap(([s, o]) => Object.entries(o).map(([k, r]) => f(r, { q: dm.get(s + '|' + k) }))),
  };
}
/* 지도의 이전 버튼 : 보던 위치를 차례로 적어 두고(VH.a) 하나씩 되돌아감. 동네를 눌러 주소가 바뀐 것도 되돌림 */
const VH = { r: '', a: [] };
let VBACK = null; // 주소가 바뀌며 새로 그려질 지도가 이어받을 위치
const sameV = (a, b) =>
  Math.abs(a.cx - b.cx) * a.s < 3 && Math.abs(a.cy - b.cy) * a.s < 3 && Math.abs(a.s / b.s - 1) < 0.02;
function mountMap(host, o) {
  if (!geo) mkGeo();
  host.classList.add('mp');
  host.classList.toggle('kko', !!KK);
  host.innerHTML = `${KK ? '<div class="kk"></div>' : ''}<canvas></canvas><div class="mks"></div><div class="zm"><button data-z="1.8" aria-label="지도 확대">${ic('plus', 18)}</button><button data-z=".55" aria-label="지도 축소">${ic('minus', 18)}</button><button data-mback aria-label="바로 전 지도로" title="바로 전 지도로">${ic('back', 18)}</button></div>${o.legend ? `<div class="lg">${o.legend}</div>` : ''}`;
  const cv = host.querySelector('canvas'),
    el = host.querySelector('.mks'),
    v0 = VBACK || o.v,
    m = { v: { ...v0 }, w: 0, h: 0, o };
  let raf = 0,
    lt = 0;
  // 위도 · 경도 → 화면 위치 [x, y]
  m.at = (la, lo) => {
    if (!m.k) return [(lo - m.v.cx) * m.v.s + m.w / 2, m.h / 2 - (la - m.v.cy) * m.v.s * 1.255];
    const q = m.k.getProjection().containerPointFromCoords(new KK.LatLng(la, lo));
    return [q.x, q.y];
  };
  m.vis = (la, lo, p = 0) => {
    const x = (lo - m.v.cx) * m.v.s + m.w / 2,
      y = m.h / 2 - (la - m.v.cy) * m.v.s * 1.255;
    return x > -p && x < m.w + p && y > -p && y < m.h + p;
  };
  if (KK) {
    m.w = host.clientWidth || innerWidth;
    m.h = host.clientHeight || 500;
    m.k = new KK.Map(host.querySelector('.kk'), { center: new KK.LatLng(v0.cy, v0.cx), level: kLevel(v0.s) });
    m.k.setMaxLevel(13);
    m.sync = () => {
      const c = m.k.getCenter(),
        b = m.k.getBounds();
      m.v = {
        cx: c.getLng(),
        cy: c.getLat(),
        s: m.w / Math.max(1e-6, b.getNorthEast().getLng() - b.getSouthWest().getLng()),
      };
    };
    const mvd = () => {
      m.sync();
      m.paint(true);
    };
    ['center_changed', 'zoom_changed', 'bounds_changed'].forEach(n => KK.event.addListener(m.k, n, mvd));
    KK.event.addListener(m.k, 'click', e => o.tap && m.tapAt(e.latLng.getLat(), e.latLng.getLng()));
  }
  m.draw = () => {
    const r = Math.min(2, devicePixelRatio || 1),
      w0 = m.w,
      h0 = m.h;
    m.w = host.clientWidth || innerWidth;
    m.h = host.clientHeight || 500;
    if (m.k) {
      if (w0 !== m.w || h0 !== m.h) m.k.relayout();
      m.sync();
    }
    const v = m.v,
      s = v.s;
    if (cv.width !== Math.round(m.w * r) || cv.height !== Math.round(m.h * r)) {
      cv.width = m.w * r;
      cv.height = m.h * r;
      cv.style.width = m.w + 'px';
      cv.style.height = m.h + 'px';
    }
    const c = cv.getContext('2d'),
      px = q => q / s,
      W2 = m.w / 2 / s,
      H2 = m.h / 2 / s / 1.255,
      inb = g => g.c > v.cx - W2 && g.a < v.cx + W2 && g.d > v.cy - H2 && g.b < v.cy + H2;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (m.k) {
      // 카카오맵 위에 겹쳐 그릴 수 있게 가운데 근처의 세 점으로 좌표를 맞춤
      c.clearRect(0, 0, cv.width, cv.height);
      const d = W2 / 2,
        p = m.at(v.cy, v.cx),
        q = m.at(v.cy, v.cx + d),
        u = m.at(v.cy + d, v.cx),
        [ax, ay, bx, by] = [(q[0] - p[0]) / d, (q[1] - p[1]) / d, (u[0] - p[0]) / d, (u[1] - p[1]) / d];
      c.setTransform(
        ax * r,
        ay * r,
        bx * r,
        by * r,
        (p[0] - ax * v.cx - bx * v.cy) * r,
        (p[1] - ay * v.cx - by * v.cy) * r,
      );
      c.lineJoin = 'round';
      c.globalAlpha = 0.42;
    } else {
      c.fillStyle = '#dbe8f1';
      c.fillRect(0, 0, cv.width, cv.height);
      c.setTransform(s * r, 0, 0, -s * 1.255 * r, (m.w / 2 - v.cx * s) * r, (m.h / 2 + v.cy * s * 1.255) * r);
      c.lineJoin = 'round';
      c.fillStyle = '#f5f6f3';
      geo.gu.forEach(g => {
        if (inb(g)) c.fill(g.p, 'evenodd');
      });
    }
    m.t ||= o.tint ? o.tint() : null;
    const T1 = m.t;
    if (T1) {
      if (s < 560 && T1.gu)
        geo.gu.forEach(g => {
          const q = T1.gu.get(g.k);
          if (q && inb(g)) {
            c.fillStyle = q;
            c.fill(g.p, 'evenodd');
          }
        });
      else if (T1.dg)
        geo.dg.forEach(g => {
          const q = g.q && T1.dg.get(g.q.i);
          if (q && inb(g)) {
            c.fillStyle = q;
            c.fill(g.p, 'evenodd');
          }
        });
    }
    c.globalAlpha = 1;
    if (!m.k) {
      if (s > 2600) {
        c.lineWidth = px(0.8);
        c.strokeStyle = '#ccd4df';
        geo.dg.forEach(g => {
          if (inb(g)) c.stroke(g.p);
        });
      }
      if (s > 200) {
        c.lineWidth = px(s > 2600 ? 1.6 : 0.9);
        c.strokeStyle = s > 2600 ? '#a3afc0' : '#c3ccd8';
        geo.gu.forEach(g => {
          if (inb(g)) c.stroke(g.p);
        });
      }
      c.lineWidth = px(1.4);
      c.strokeStyle = '#93a1b5';
      geo.sd.forEach(g => {
        if (inb(g)) c.stroke(g.p);
      });
      if (s > 1000) {
        c.lineCap = 'round';
        c.strokeStyle = '#a9d2ec';
        c.lineWidth = 0.0085;
        c.beginPath();
        HAN.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
        c.stroke();
      }
      if (s > 900) {
        const S = MT.S,
          by = {};
        c.globalAlpha = s > 5000 ? 0.8 : 0.42;
        c.lineWidth = px(s > 9000 ? 4 : 1.8);
        MT.edges.forEach(([a, b]) => (by[S[a].line] ||= []).push([S[a], S[b]]));
        for (const l in by) {
          c.strokeStyle = lineC(l);
          c.beginPath();
          by[l].forEach(([a, b]) => {
            c.moveTo(a.lng, a.lat);
            c.lineTo(b.lng, b.lat);
          });
          c.stroke();
        }
        c.globalAlpha = 1;
      }
    }
    if (o.pick && o.pick()) {
      const g = geo.dg.find(g => g.q === o.pick());
      if (g) {
        c.lineWidth = px(3);
        c.strokeStyle = '#16291f';
        c.stroke(g.p);
      }
    }
    c.setTransform(r, 0, 0, r, 0, 0);
    c.textAlign = 'center';
    if (s > 7000 && !m.k) {
      const seen = [];
      MT.S.forEach(q => {
        const [x, y] = m.at(q.lat, q.lng);
        if (x < -20 || y < -20 || x > m.w + 20 || y > m.h + 20) return;
        c.fillStyle = '#fff';
        c.strokeStyle = lineC(q.line);
        c.lineWidth = 2;
        c.beginPath();
        c.arc(x, y, s > 14000 ? 5 : 3.2, 0, 7);
        c.fill();
        c.stroke();
        if (s > 10000 && !seen.some(([a, b]) => Math.abs(a - x) < 58 && Math.abs(b - y) < 18)) {
          seen.push([x, y]);
          c.font = '600 12px ' + FONT;
          c.lineWidth = 3.5;
          c.strokeStyle = '#fff';
          c.strokeText(stn(q), x, y + 19);
          c.fillStyle = '#42526b';
          c.fillText(stn(q), x, y + 19);
        }
      });
    }
    const p = place();
    let flag = '';
    if (p && m.vis(p.lat, p.lng)) {
      const [x, y] = m.at(p.lat, p.lng);
      c.fillStyle = '#16291f';
      c.beginPath();
      c.arc(x, y, 7, 0, 7);
      c.fill();
      c.fillStyle = '#fff';
      c.beginPath();
      c.arc(x, y, 2.6, 0, 7);
      c.fill();
      flag = `<span class="flag" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px">${esc(p.n)}</span>`;
    }
    el.innerHTML = (o.marks ? o.marks(m) : '') + flag;
  };
  // 움직임이 멈추면 지금 위치를 적어 둠
  let ht;
  const later = () => {
    clearTimeout(ht);
    ht = setTimeout(m.note, 300);
  };
  m.note = () => {
    clearTimeout(ht);
    const p = VH.a.at(-1);
    if (MAP !== m || !host.isConnected || (p && p.u === here() && sameV(p.v, m.v))) return;
    VH.a.push({ u: here(), v: { ...m.v } });
    if (VH.a.length > 40) VH.a.shift();
  };
  m.prev = () => {
    m.note();
    if (VH.a.length < 2) {
      VH.a = [];
      return o.up ? o.up() : m.zoom(0);
    }
    VH.a.pop();
    const p = VH.a.at(-1);
    if (p.u === here()) return m.to(p.v.cy, p.v.cx, p.v.s);
    VH.a.pop();
    VBACK = p.v;
    move(p.u);
  };
  m.paint = l => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(m.draw);
    if (l) later();
    if (l && o.moved) {
      clearTimeout(lt);
      lt = setTimeout(o.moved, 170);
    }
  };
  m.to = (lat, lng, s) => {
    if (m.k) {
      if (s) m.k.setLevel(kLevel(s));
      m.k.setCenter(new KK.LatLng(lat, lng));
    } else Object.assign(m.v, { cy: lat, cx: lng, s: s || m.v.s });
    m.draw();
    later();
    if (o.moved) o.moved();
  };
  m.zoom = (k, x = m.w / 2, y = m.h / 2) => {
    if (m.k) {
      const h = typeof o.home === 'function' ? o.home() : o.v;
      return k ? m.k.setLevel(lim(m.k.getLevel() + (k > 1 ? -1 : 1), 1, 13)) : m.to(h.cy, h.cx, h.s);
    }
    if (!k) Object.assign(m.v, typeof o.home === 'function' ? o.home() : o.v);
    else {
      const n = lim(m.v.s * k, 90, 90000),
        r = n / m.v.s;
      m.v.cx += ((x - m.w / 2) / m.v.s) * (1 - 1 / r);
      m.v.cy -= ((y - m.h / 2) / m.v.s / 1.255) * (1 - 1 / r);
      m.v.s = n;
    }
    m.paint(true);
  };
  // 누른 곳이 어느 동네인지
  m.tapAt = (lat, lng) => {
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    const g = geo.dg.find(
      g => g.q && lng > g.a && lng < g.c && lat > g.b && lat < g.d && c.isPointInPath(g.p, lng, lat, 'evenodd'),
    );
    if (g) o.tap(g.q);
  };
  const pt = new Map();
  let mv = 0,
    d0 = 0;
  // 직접 그린 지도의 끌기 · 확대 (카카오맵은 스스로 함)
  host.onwheel = host.onpointerdown = host.onpointermove = host.onpointerup = host.onpointercancel = null;
  if (!m.k) {
    host.onwheel = e => {
      e.preventDefault();
      const r = host.getBoundingClientRect();
      m.zoom(Math.exp(-lim(e.deltaY, -80, 80) * 0.004), e.clientX - r.left, e.clientY - r.top);
    };
    host.onpointerdown = e => {
      if (e.target.closest('.zm,.qc')) return;
      pt.set(e.pointerId, [e.clientX, e.clientY]);
      mv = 0;
      d0 = 0;
    };
    host.onpointermove = e => {
      const a = pt.get(e.pointerId);
      if (!a) return;
      const dx = e.clientX - a[0],
        dy = e.clientY - a[1];
      if (pt.size === 1) {
        mv += Math.abs(dx) + Math.abs(dy);
        if (mv < 5) return;
        try {
          host.setPointerCapture(e.pointerId);
        } catch (x) {}
        m.v.cx -= dx / m.v.s;
        m.v.cy += dy / m.v.s / 1.255;
      }
      pt.set(e.pointerId, [e.clientX, e.clientY]);
      if (pt.size === 2) {
        const [p, q] = [...pt.values()],
          d = Math.hypot(p[0] - q[0], p[1] - q[1]),
          r = host.getBoundingClientRect();
        if (d0) m.zoom(d / d0, (p[0] + q[0]) / 2 - r.left, (p[1] + q[1]) / 2 - r.top);
        d0 = d;
      }
      m.paint(true);
    };
    host.onpointerup = e => {
      if (pt.has(e.pointerId) && mv < 5 && o.tap && !e.target.closest('button')) {
        const r = host.getBoundingClientRect(),
          lng = m.v.cx + (e.clientX - r.left - m.w / 2) / m.v.s,
          lat = m.v.cy - (e.clientY - r.top - m.h / 2) / m.v.s / 1.255;
        m.tapAt(lat, lng);
      }
      pt.delete(e.pointerId);
      d0 = 0;
    };
    host.onpointercancel = e => {
      pt.delete(e.pointerId);
    };
  }
  m.reset = () => {
    m.t = null;
    m.draw();
  };
  MAP = m;
  m.draw();
  if (VH.r !== route) Object.assign(VH, { r: route, a: [] });
  m.note();
  if (VBACK && o.moved) setTimeout(o.moved);
  VBACK = null;
  return m;
}
// 글자가 겹치면 큰 쪽으로 합치고 '외'를 붙임. 시도 이름은 합치지 않고 옆으로 비켜 놓음
const spread = (a, m, sido) => {
  const o = [],
    dx = 86,
    dy = 31,
    p = place(),
    pf = p ? m.at(p.lat, p.lng) : [-999, -975],
    fx = pf[0],
    fy = pf[1] - 24;
  if (sido) {
    const hit = (x, y) => o.some(k => Math.abs(k.x - x) < 92 && Math.abs(k.y - y) < 27);
    [...a]
      .sort((x, y) => y.la - x.la)
      .forEach(e => {
        let [x, y] = m.at(e.la, e.lo),
          b = [x, y];
        for (let r = 0; r < 14 && hit(...b); r++)
          for (const [i, j] of [
            [0, 1],
            [1, 0],
            [-1, 0],
            [0, -1],
            [1, 1],
            [-1, 1],
          ]) {
            b = [x + i * r * 14, y + j * r * 14];
            if (!hit(...b)) break;
          }
        if (b[0] > 0 && b[0] < m.w && b[1] > 0 && b[1] < m.h) o.push({ ...e, x: b[0], y: b[1] });
      });
    return o;
  }
  a.sort((x, y) => y.n - x.n).forEach(e => {
    let [x, y] = m.at(e.la, e.lo);
    if (Math.abs(x - fx) < 92 && Math.abs(y - fy) < 27) y = y < fy ? fy - 28 : fy + 52;
    if (x < -20 || y < -20 || x > m.w + 20 || y > m.h + 20) return;
    const q = o.find(k => Math.abs(k.x - x) < dx && Math.abs(k.y - y) < dy);
    if (q) {
      q.n += e.n;
      if (!/ 외$/.test(q.t)) q.t += ' 외';
    } else o.push({ ...e, x, y });
  });
  return o;
};
const myView = () => {
  const p = place();
  return p ? { cx: p.lng, cy: p.lat, s: (P().maxT || DEF.maxT) <= 35 ? 3000 : 1900 } : KOREA;
};

// 시도 하나가 다 보이게
const sidoV = s => {
  const a = D.filter(d => d.sido === s),
    la = a.map(d => d.lat),
    lo = a.map(d => d.lng),
    a1 = Math.min(...la),
    a2 = Math.max(...la),
    b1 = Math.min(...lo),
    b2 = Math.max(...lo);
  return { cx: (b1 + b2) / 2, cy: (a1 + a2) / 2, s: Math.min(820 / (b2 - b1 + 0.06), 640 / (a2 - a1 + 0.06) / 1.255) };
};
