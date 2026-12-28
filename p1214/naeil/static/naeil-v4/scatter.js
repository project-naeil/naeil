// naeil 원본 commute.js 분포도
function scatter(rows,b){
 const NE={lim:(v,min,max)=>Math.min(max,Math.max(min,v))}
 const inb=rows.filter(r=>r.c<=b).sort((a,b)=>b.tot/b.c-a.tot/a.c),top=inb.slice(0,3),tn=top.map(r=>r.d.id)
  // 그래프 범위 · 눈금
  const cs = rows.map(x => x.c), ss = rows.map(x => x.tot);
  const x0 = Math.floor(Math.min(...cs, b) / 10) * 10 - 5, x1 = Math.ceil(Math.max(...cs, b) / 10) * 10 + 5, y0 = Math.floor(Math.min(...ss) / 10) * 10 - 5, y1 = Math.ceil(Math.max(...ss) / 10) * 10 + 5;
  const W = 1000, H = 320, ml = 44, mr = 20, mt = 18, mb = 34, X = v => ml + (v - x0) / (x1 - x0) * (W - ml - mr), Y = v => mt + (y1 - v) / (y1 - y0) * (H - mt - mb);
  let g = '';
  for (let v = Math.ceil(x0 / 10) * 10; v <= x1; v += 10) g += `<line x1="${X(v)}" x2="${X(v)}" y1="${mt}" y2="${H - mb}" stroke="#e6ebe8"/><text x="${X(v)}" y="${H - mb + 18}" font-size="12" text-anchor="middle" fill="#8a948f">${v}만</text>`;
  for (let v = Math.ceil(y0 / 10) * 10; v <= y1; v += 10) g += `<line x1="${ml}" x2="${W - mr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#e6ebe8"/><text x="${ml - 8}" y="${Y(v) + 4}" font-size="12" text-anchor="end" fill="#8a948f">${v}</text>`;
  // TOP 3 이름표 : 겹치면 위로 비켜서 + 점과 선으로 연결
  const lab = [], ly = {};
  top.forEach(x => { const lx = X(x.c) + 14; let y = Y(x.tot) - 14; while (lab.some(([a, c]) => Math.abs(a - lx) < 110 && Math.abs(c - y) < 20)) y -= 20; lab.push([lx, y]); ly[x.d.id] = [lx, y]; });
  const pts = rows.map(x => {
    const on = x.c <= b, t = tn.includes(x.d.id), cx = X(x.c).toFixed(1), cy = Y(x.tot).toFixed(1);
    return `<circle cx="${cx}" cy="${cy}" r="${t ? 8 : 4}" fill="${on ? 'var(--main)' : '#b8c2bd'}" opacity="${on ? (t ? 1 : .7) : .45}"><title>${esc(x.d.dong)} · 한 달 ${Math.round(x.c)}만 · 만족도 ${x.tot}점</title></circle>`
      + (t ? `<line x1="${cx}" y1="${cy}" x2="${ly[x.d.id][0] - 2}" y2="${ly[x.d.id][1] - 4}" stroke="#111"/><text x="${ly[x.d.id][0]}" y="${ly[x.d.id][1]}" font-size="14" font-weight="800" fill="#111" paint-order="stroke" stroke="#fff" stroke-width="4">${tn.indexOf(x.d.id) + 1}. ${esc(x.d.dong)}</text>` : '');
  }).join('');
  const bx = X(NE.lim(b, x0, x1)), best = top[0], pricey = [...inb].sort((a, c) => c.c - a.c)[0];
  return `<section class="ne-card"><div class="dt-h"><h2>비용 대비 만족도</h2><span class="ne-note">왼쪽 위로 갈수록 가성비가 좋아요</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="cm-scatter" role="img" aria-label="한 달 비용과 생활만족도 그래프. 예산 ${b}만 원 안의 동네는 초록, 넘는 동네는 회색">${g}
      <line x1="${bx}" x2="${bx}" y1="${mt}" y2="${H - mb}" stroke="#ef6c00" stroke-width="2" stroke-dasharray="5 5"/><text x="${bx - 6}" y="${mt + 12}" font-size="13" font-weight="800" text-anchor="end" fill="#ef6c00">예산 ${b}만</text>
      ${pts}<text x="${W - mr}" y="${H - 2}" font-size="12" text-anchor="end" fill="#8a948f">한 달 비용 →</text><text x="4" y="${mt - 4}" font-size="12" fill="#8a948f">만족도</text></svg></section>`
}
