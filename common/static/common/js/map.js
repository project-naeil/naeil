/* ===== map.js : 전국 지도 (행정동 경계 · 지하철 노선). 맞춤매물 · 예산별 생활지도 · 동네궁합이 같이 씀 =====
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
function mountMap(host, o) {
  if (!geo) mkGeo();
  host.classList.add('mp');
  host.innerHTML = `<canvas></canvas><div class="mks"></div><div class="zm"><button data-z="1.8" aria-label="지도 확대">${ic('plus', 18)}</button><button data-z=".55" aria-label="지도 축소">${ic('minus', 18)}</button><button data-z="0" aria-label="처음 위치로">${ic('back', 18)}</button></div>${o.legend ? `<div class="lg">${o.legend}</div>` : ''}`;
  const cv = host.firstChild,
    el = host.children[1],
    m = { v: { ...o.v }, w: 0, h: 0, o };
  let raf = 0,
    lt = 0;
  m.X = x => (x - m.v.cx) * m.v.s + m.w / 2;
  m.Y = y => m.h / 2 - (y - m.v.cy) * m.v.s * 1.255;
  m.vis = (la, lo, p = 0) => {
    const x = m.X(lo),
      y = m.Y(la);
    return x > -p && x < m.w + p && y > -p && y < m.h + p;
  };
  m.draw = () => {
    const r = Math.min(2, devicePixelRatio || 1),
      v = m.v,
      s = v.s;
    m.w = host.clientWidth || innerWidth;
    m.h = host.clientHeight || 500;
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
    c.fillStyle = '#dbe8f1';
    c.fillRect(0, 0, cv.width, cv.height);
    c.setTransform(s * r, 0, 0, -s * 1.255 * r, (m.w / 2 - v.cx * s) * r, (m.h / 2 + v.cy * s * 1.255) * r);
    c.lineJoin = 'round';
    c.fillStyle = '#f5f6f3';
    geo.gu.forEach(g => {
      if (inb(g)) c.fill(g.p, 'evenodd');
    });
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
    if (s > 7000) {
      const seen = [];
      MT.S.forEach(q => {
        const x = m.X(q.lng),
          y = m.Y(q.lat);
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
      const x = m.X(p.lng),
        y = m.Y(p.lat);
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
  m.paint = l => {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(m.draw);
    if (l && o.moved) {
      clearTimeout(lt);
      lt = setTimeout(o.moved, 170);
    }
  };
  m.to = (lat, lng, s) => {
    Object.assign(m.v, { cy: lat, cx: lng, s: s || m.v.s });
    m.draw();
    if (o.moved) o.moved();
  };
  m.zoom = (k, x = m.w / 2, y = m.h / 2) => {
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
  const pt = new Map();
  let mv = 0,
    d0 = 0;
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
        lat = m.v.cy - (e.clientY - r.top - m.h / 2) / m.v.s / 1.255,
        c = cv.getContext('2d');
      c.setTransform(1, 0, 0, 1, 0, 0);
      const g = geo.dg.find(
        g => g.q && lng > g.a && lng < g.c && lat > g.b && lat < g.d && c.isPointInPath(g.p, lng, lat, 'evenodd'),
      );
      if (g) o.tap(g.q);
    }
    pt.delete(e.pointerId);
    d0 = 0;
  };
  host.onpointercancel = e => {
    pt.delete(e.pointerId);
  };
  m.reset = () => {
    m.t = null;
    m.draw();
  };
  MAP = m;
  m.draw();
  return m;
}
// 글자가 겹치면 큰 쪽으로 합치고 '외'를 붙임. 시도 이름은 합치지 않고 옆으로 비켜 놓음
const spread = (a, m, sido) => {
  const o = [],
    dx = 86,
    dy = 31,
    p = place(),
    fx = p ? m.X(p.lng) : -999,
    fy = p ? m.Y(p.lat) - 24 : -999;
  if (sido) {
    const hit = (x, y) => o.some(k => Math.abs(k.x - x) < 92 && Math.abs(k.y - y) < 27);
    [...a]
      .sort((x, y) => y.la - x.la)
      .forEach(e => {
        let x = m.X(e.lo),
          y = m.Y(e.la),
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
    const x = m.X(e.lo);
    let y = m.Y(e.la);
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
  return p ? { cx: p.lng, cy: p.lat, s: P().maxT <= 35 ? 3000 : 1900 } : KOREA;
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
