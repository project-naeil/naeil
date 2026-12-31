/* ===== money.js : 예산 기준 (시세만 싼 집과 진짜 싼 집을 가름) =====
   옵션은 업체가 매물을 올릴 때 등록함. 없는 옵션 값을 한 달 비용으로 바꿔 더함 */
const OPT = {
  ac: ['에어컨', 60],
  wash: ['세탁기', 35],
  fridge: ['냉장고', 30],
  range: ['가스·인덕션레인지', 15],
  bed: ['침대', 25],
  desk: ['책상과 의자', 12],
  closet: ['옷장', 15],
};
const std = () => U().std,
  optP = k => std().price[k] ?? OPT[k][1],
  optC = k => optP(k) / std().term,
  HC = () => U().fee + U().util,
  loanI = v => (Math.min(U().loan || 0, v) * (U().rate || 0)) / 1200;
const tot = h => h.rent + HC() + loanI(h.dep),
  m1 = v => (Math.round(v * 10) / 10).toLocaleString('ko-KR');
function opts(h) {
  const o = sopt(h),
    r = { miss: 0, unk: 0, nu: 0, nm: 0, n: std().need.length, o };
  std().need.forEach(k => {
    if (o[k] === 0) {
      r.miss += optC(k);
      r.nm++;
    } else if (o[k] !== 1) {
      r.unk += optC(k);
      r.nu++;
    }
  });
  return r;
}
const real = h => {
  const k = kindOf(h);
  return k === '매매' ? null : (k === '월세' ? h.rent + loanI(h.dep) : loanI(h.j)) + HC() + opts(h).miss;
};
// 싼 이유 : 같은 조건의 집들보다 처지는 점
function reasons(h, m = market(h)) {
  const o = [],
    st = MT.near(h, 1)[0];
  if (m && m.built && h.built && h.built <= m.built - 8)
    o.push([
      `${m.built - h.built}년 더 오래된 집`,
      `비슷한 집의 가운데가 ${m.built}년인데 이 집은 ${h.built}년에 지었어요`,
    ]);
  if (!st || st[0] > 1.6)
    o.push(['역이 멀어요', st ? `${stn(st[1])}까지 ${st[0].toFixed(1)}km예요` : '6km 안에 지하철역이 없어요']);
  if (convP(h) < 35) o.push(['가게가 적어요', `편의가 ${topTxt(convP(h))}예요`]);
  if (safeP(h) < 35) o.push(['밤길을 확인하세요', `안전이 ${topTxt(safeP(h))}예요`]);
  return o;
}
function verdict(h) {
  const m = market(h);
  if (!m) return null;
  const q = opts(h),
    u = m.k === '월세' ? 1 : std().term,
    per = m.k === '월세' ? '한 달 ' : '',
    save = m.med - m.v,
    net = save - q.miss * u,
    worst = net - q.unk * u,
    w = v => `${per}${big(Math.max(1, Math.round(Math.abs(v))))}만 원`;
  if (m.odd)
    return {
      c: 'mid',
      t: '너무 싸서 확인이 필요해요',
      d: `주변보다 ${w(save)} 저렴해요. 공공임대이거나 특별한 계약일 수 있어요.`,
    };
  if (m.c === 'low') {
    if (net <= 0)
      return {
        c: 'no',
        t: '저렴해 보이지만 그렇지 않아요',
        d: `시세는 ${w(save)} 싼데, 없는 옵션을 채우면 오히려 ${w(net)} 더 들어요.`,
      };
    if (!q.nu)
      return {
        c: 'ok',
        t: `옵션까지 넣어도 ${w(net)} 저렴해요`,
        d: q.nm ? `없는 옵션 ${q.nm}개 값을 더한 결과예요.` : '필요한 옵션이 모두 있어요.',
      };
    if (worst > 0)
      return {
        c: 'ok',
        t: '옵션이 없어도 저렴한 집이에요',
        d: `지금 ${w(net)} 저렴하고, 확인 안 한 옵션이 모두 없어도 ${w(worst)} 저렴해요.`,
      };
    return {
      c: 'mid',
      t: '아직 싸다고 말하기 일러요',
      d: `시세는 ${w(save)} 싸지만, 확인 안 한 옵션 ${q.nu}개가 모두 없으면 ${w(worst)} 더 들어요.`,
    };
  }
  if (m.c === 'same')
    return {
      c: q.nm ? 'no' : 'mid',
      t: q.nm ? `옵션을 채우면 ${w(net)} ${net < 0 ? '비싸요' : '저렴해요'}` : '주변 시세와 비슷해요',
      d: q.nm
        ? `시세는 비슷한데 없는 옵션 ${q.nm}개 값이 더 들어요.`
        : q.nu
          ? '옵션이 다 있다면 손해 보지 않는 가격이에요.'
          : '필요한 옵션이 모두 있으니 손해 보지 않는 가격이에요.',
    };
  return {
    c: 'no',
    t: `주변보다 ${w(net)} 비싸요`,
    d: q.nu
      ? '새 집이거나 옵션이 많아서일 수 있으니 확인해 보세요.'
      : q.nm
        ? `없는 옵션 ${q.nm}개 값까지 더한 결과예요.`
        : '필요한 옵션은 모두 있어요.',
  };
}
// 크기 · 연식 · 건물 종류 · 역 거리까지 넣은 적정 월세보다 5% 넘게 싼 집
const good = h => {
  const f = fair(h);
  return !!f && h.rent < f.v * 0.95 && h.rent > f.v * 0.6;
};
const optRow = h => {
  const o = sopt(h);
  return `<ul class="ops" aria-label="업체가 등록한 옵션">${Object.keys(OPT)
    .map(
      k =>
        `<li class="${o[k] ? 'y' : 'n'}">${ic(o[k] ? 'tick' : 'x', 15)}${OPT[k][0]}<span class="blind0">${o[k] ? '있음' : '없음'}</span></li>`,
    )
    .join('')}</ul>`;
};
const stdF = () => {
  const s = std(),
    u = U();
  return `<form id="stf" class="fm1"><fieldset><legend>나에게 꼭 필요한 옵션과 새로 살 때 가격 <small>만 원, 바꿀 수 있어요</small></legend><div class="stg">${Object.entries(
    OPT,
  )
    .map(
      ([k, [n]]) =>
        `<div><label class="ck0"><input type="checkbox" name="need" value="${k}"${s.need.includes(k) ? ' checked' : ''}>${n}</label><input type="number" name="p_${k}" min="0" max="500" value="${optP(k)}" aria-label="${n} 가격"></div>`,
    )
    .join('')}</div></fieldset><div class="fr2"><label>살 기간<select name="term">${[
    [12, '1년'],
    [24, '2년'],
    [48, '4년'],
  ]
    .map(([v, t]) => `<option value="${v}"${v === s.term ? ' selected' : ''}>${t}</option>`)
    .join(
      '',
    )}</select></label><label>관리비 (만 원)<input type="number" name="fee" min="0" max="100" value="${u.fee}"></label><label>공과금 (만 원)<input type="number" name="util" min="0" max="100" value="${u.util}"></label><label>보증금 중 대출 (만 원)<input type="number" name="loan" min="0" max="100000" step="10" value="${u.loan}"></label><label>대출 이자 (연 %)<input type="number" name="rate" min="0" max="20" step="0.1" value="${u.rate}"></label></div><button class="btn wide">이 기준으로 계산하기</button><p class="sm">옵션 가격은 처음에 넣어 둔 가정값이에요. 없는 옵션은 새로 산다고 보고, 가격을 살 기간으로 나눠 한 달 비용에 더해요.</p></form>`;
};
const stdS = () => sheet('내 예산 기준', stdF());
