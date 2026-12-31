/* =====================================================================
   my.js : 마이페이지 (가장 잘 맞는 집이 맨 위 → 찜한 집 → 내 조건 · 비용 기준 · 상담 · 예산안 → 조건 질문)
   ===================================================================== */
const MY = { all: false };
// 잘 맞는 점수 : 생활 점수(이동 · 비용 · 안전 · 편의) 절반 + 내 기준을 채운 비율 절반
function mfit(h) {
  const c = checks(h),
    k = kindOf(h),
    t = T(h),
    a = k === '월세' ? fit(h, t ?? 30, W()) : (safeP(h) + convP(h)) / 2;
  return Math.round(c && c.m ? a * 0.5 + (c.n / c.m) * 50 : a);
}
const lcs = h => [
  ['bill', real(h) === null ? price(h) : `월 ${num(real(h))}만`, '한 달 비용'],
  ['shield', `${safeP(h)}점`, '안전'],
  ['shop', `${convP(h)}점`, '편의'],
  ...(place() ? [['life', tTxt(T(h)), '이동']] : [['home', `${Math.round(area(h))}㎡`, '크기']]),
];
const ring = v => `<span class="ring0" style="--v:${v}"><b>${v}</b><small>점</small></span>`;
function likeT() {
  const l = likes();
  if (!l.length)
    return `<div class="none cd"><b>아직 찜한 집이 없어요</b><a class="btn" href="${url.listing}">집 보러 가기</a></div>`;
  const a = l.map(h => ({ h, v: mfit(h) })).sort((x, y) => y.v - x.v),
    [b, ...o] = a,
    w = verdict(b.h),
    c = checks(b.h);
  return `<article class="best"><a class="bp" href="${url.home(b.h)}">${bld(b.h)}<span>${em('crown')}가장 잘 맞는 집</span></a><div class="bi"><div class="bt"><div><h2>${price(b.h)}</h2><p>${esc(b.h.d.gu)} ${esc(b.h.d.dong)}, ${form(b.h)}</p></div>${ring(b.v)}</div><ul class="dk4">${lcs(
    b.h,
  )
    .map(([i, v, n]) => `<li>${ic(i, 22)}<b>${v}</b><small>${n}</small></li>`)
    .join(
      '',
    )}</ul>${w ? `<p class="qv ${w.c}">${w.t}</p>` : ''}${c ? `<div class="fitl">${c.o.map(([n, y]) => `<span class="${y ? 'y' : 'n'}">${ic(y ? 'tick' : 'x', 15)}${n}</span>`).join('')}</div>` : ''}<div class="act"><a class="btn" href="${url.home(b.h)}">자세히 보기</a>${hrt(b.h)}</div></div></article>
  ${
    o.length
      ? `<ol class="lks">${o
          .map(
            ({ h, v }, i) =>
              `<li><a href="${url.home(h)}"><span class="tm">${bld(h)}<i>${i + 2}</i></span><span class="lk1"><b>${price(h)}</b><small>${esc(h.d.gu)} ${esc(h.d.dong)}</small></span><span class="lk3">${lcs(
                h,
              )
                .map(([i, v]) => `<span>${ic(i, 17)}${v}</span>`)
                .join('')}</span>${ring(v)}</a>${hrt(h)}</li>`,
          )
          .join('')}</ol>`
      : ''
  }`;
}
const vdB = h => {
  const w = verdict(h);
  return w
    ? `<p class="vd ${w.c}">${w.t}</p><p class="sm">${w.d}</p>`
    : '<p class="sm">비슷한 집이 적어서 시세와 비교하지 못했어요.</p>';
};
const MINC = [
    [0, '상관없음'],
    [6, '6개월부터'],
    [12, '1년부터'],
    [24, '2년부터'],
  ],
  mincT = v => (MINC.find(x => x[0] === +v) || MINC[0])[1];
function my(a) {
  if (!ME()) {
    $('app').innerHTML = gate('마이페이지', '찜한 집 중 나와 가장 잘 맞는 집을 찾아드려요.', [
      '찜한 집 점수로 비교하기',
      '내 조건 언제든 바꾸기',
    ]);
    return;
  }
  const u = U(),
    p = P(),
    n = likes().length,
    tl = (t, v, i) => `<li>${ic(i, 20)}<span><small>${t}</small><b>${v}</b></span></li>`;
  $('app').innerHTML =
    `<div class="pg my2"><div class="hd"><h1>${esc(mem.me)}님이 찜한 집 <em>${n}</em></h1></div><div id="lkt">${likeT()}</div>
  <section class="cd mc0"><div class="mch"><h2>내 조건</h2><button class="btn ghost" data-prof>수정</button></div><ul class="mcl">${tl('다니는 곳', p.pt ? `${esc(p.pt.n)}${p.maxT ? `, ${p.maxT}분 안` : ''}` : '없음', 'town')}${tl('예산', `보증금 ${p.dep ? big(p.dep) : '상관없음'}, 월세 ${p.cap ? p.cap + '만' : '상관없음'}`, 'bill')}${tl('집 형태', p.form || '상관없음', 'home')}${tl('최소 계약 기간', mincT(p.minC || 0), 'cal')}</ul></section>
  <section class="cd mc0"><div class="mch"><h2>한 달 비용 기준</h2><button class="btn ghost" data-std>수정</button></div><ul class="mcl">${tl('관리비와 공과금', `월 ${u.fee + u.util}만`, 'bill')}${tl('대출', u.loan ? `${big(u.loan)}만, 연 ${u.rate}%` : '없음', 'won')}${tl('필요한 옵션', u.std.need.filter(k => OPT[k]).map(k => OPT[k][0]).join(', ') || '없음', 'doc')}${tl('살 기간', `${u.std.term / 12}년`, 'cal')}</ul></section>
  ${u.ct && u.ct.length ? `<section class="cd mc0"><div class="mch"><h2>상담 신청</h2></div><ul class="ml">${u.ct.map((c, i) => `<li><span><b>${esc(c.b)}</b><small>${esc(c.d)}, ${esc(c.w)}, ${esc(c.t)}</small></span><button class="ib" data-ctx="${c.id}" aria-label="신청 지우기">${ic('x', 16)}</button></li>`).join('')}</ul></section>` : ''}
  ${u.plans.length ? `<section class="cd mc0"><div class="mch"><h2>저장한 예산안</h2></div><ul class="ml">${u.plans.map((q, i) => `<li><button data-pload="${i}"><b>${esc(planT(q))}</b></button><button class="ib" data-pdel="${i}" aria-label="예산안 지우기">${ic('x', 16)}</button></li>`).join('')}</ul></section>` : ''}${FCARDS(p)}<button class="lk lo0" data-logout>로그아웃</button></div>`;
  bindQ();
  if (a === 'info') profS();
  if (a === 'std') stdS();
}
