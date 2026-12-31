/* ===== dock.js : 오른쪽 위 테스트 카드 + 오른쪽 아래 버튼 (상담 내역 · 알림 · 무엇이든 물어보세요) =====
   다음 이벤트로 바꿀 때는 EVENT 만 고치면 됨. 기간이 지나면 카드는 저절로 사라짐
   AI 연결 자리 : askA(질문) 이 돌려주는 값만 서버 응답으로 바꾸면 됨 (키는 .env 의 OPENAI_API_KEY) */
const EVENT = {
  id: 'town-test-1',
  on: '2026-12-30',
  off: '2027-01-31',
  s: '7문항 · 1분 · 가입 없이',
  t: '나한테 맞는 동네<br>찾기 테스트',
  b: '테스트 시작',
  go: url.test,
  im: ['tree', 'house', 'metro'],
};
const evOn = () => {
  const t = today(),
    d = s => new Date(s + 'T00:00:00');
  return t >= d(EVENT.on) && t <= d(EVENT.off);
};
let EVC = null,
  ASK = false;
const ASKL = [];
function evB() {
  const e = $('ev');
  if (['quiz', 'join', 'login'].includes(route)) {
    e.innerHTML = '';
    ASK = false;
    return;
  }
  const ho = route === 'home',
    on = evOn(),
    open = on && !(EVC ?? (!ho || scrollY > 380 || innerWidth < 1100));
  e.className = ho ? 'ui ho' : 'ui';
  e.innerHTML = `${open ? `<aside class="evp" aria-label="이벤트"><button class="ib" data-evc aria-label="카드 접기">${ic('x', 15)}</button><a href="${EVENT.go}"><span class="ev3">${EVENT.im.map(c => `<i>${em(c)}</i>`).join('')}</span><small>${EVENT.s}</small><b>${EVENT.t}</b><span class="btn">${EVENT.b} ${ic('go', 15)}</span></a></aside>` : on && route !== 'listing' ? `<button class="evt" data-evo aria-label="동네 테스트 카드 열기">${ic('left', 14)}<b>테스트</b></button>` : ''}
  <div class="dock"><div>${on ? `<a class="dkb evm" href="${EVENT.go}" aria-label="동네 찾기 테스트">${ic('gift', 20)}</a>` : ''}<button class="dkb" data-dct aria-label="상담 내역">${ic('talk', 20)}</button><button class="dkb" data-dal aria-label="알림">${ic('ring', 20)}</button></div><button class="askb" data-ask aria-expanded="${ASK}">${ic('talk', 19)}<span>무엇이든 물어보세요</span></button></div>${ASK ? askP() : ''}`;
  if (ASK) {
    const l = document.querySelector('.asl');
    l.scrollTop = 1e6;
  }
}
let evS = false;
addEventListener(
  'scroll',
  () => {
    if (route !== 'home' || EVC !== null) return;
    const n = scrollY > 380;
    if (n !== evS) {
      evS = n;
      evB();
    }
  },
  { passive: true },
);
const AQ = [
  '안전 점수는 어떻게 나와요?',
  '관악구 월세 50만 원 이하',
  '전세사기는 어떻게 피해요?',
  '계약할 때 뭘 챙겨요?',
];
const askP = () =>
  `<section class="askp" role="dialog" aria-label="무엇이든 물어보세요"><div class="ash"><b>무엇이든 물어보세요</b><button class="ib" data-ask aria-label="닫기">${ic('x', 18)}</button></div><div class="asl"><p class="a">집, 동네, 계약에 대해 물어보세요.</p>${ASKL.map(([q, a, l]) => `<p class="q">${esc(q)}</p><p class="a">${a}${l ? `<a href="${l[1]}">${l[0]}</a>` : ''}</p>`).join('')}${ASKL.length ? '' : `<div class="asq">${AQ.map(q => `<button data-aq="${q}">${q}</button>`).join('')}</div>`}</div><form id="asf"><input name="q" maxlength="120" placeholder="예: 마포구 월세 60" aria-label="질문" autocomplete="off" required><button class="btn" aria-label="보내기">${ic('go', 18)}</button></form><small>AI를 연결하기 전이라 정해 둔 답만 나와요.</small></section>`;
function askA(q) {
  const c = clean(q),
    n = +(q.replace(/,/g, '').match(/(\d+)\s*만?/) || [])[1],
    g = [...BYGU.keys()]
      .map(k => BYGU.get(k)[0])
      .filter(d => d.gu && (c.includes(d.gu) || (d.gu.length > 2 && c.includes(d.gu.slice(0, -1)))))
      .sort(
        (a, b) => c.includes(b.sido) - c.includes(a.sido) || b.gu.length - a.gu.length || (a.sido === '서울' ? -1 : 1),
      )[0];
  if (g && n > 4) {
    const a = BYGU.get(g.sido + g.gu).flatMap(d => d.homes.filter(h => h.wn && h.rent > 0 && h.rent <= n)),
      m = new Map();
    a.forEach(h => m.set(h.d.dong, (m.get(h.d.dong) || 0) + 1));
    const t = [...m]
      .sort((x, y) => y[1] - x[1])
      .slice(0, 3)
      .map(x => x[0]);
    return [
      `${esc(g.sido)} ${esc(g.gu)}에서 월세 ${n}만 원 이하로 계약된 집은 <b>${num(a.length)}곳</b>이에요.${t.length ? ` ${t.map(esc).join(', ')}에 많아요.` : ''}`,
      ['예산으로 보기', bh(g.sido, g.gu)],
    ];
  }
  for (const [r, a, l] of [
    [
      /안전|점수|cctv|씨씨/i,
      '500m 안 CCTV 수와 가까운 지구대 거리를 같은 시도 집들과 견준 점수예요. 매물 상세에서는 생활 점수와 합쳐 통합 맞춤점수로 보여드려요.',
    ],
    [
      /사기|전세|근저당|등기/,
      '보증금과 근저당을 더한 돈이 집값의 70%를 넘으면 조심하세요. 계약하는 날 등기부를 다시 떼고, 반환보증에 가입되는지 먼저 확인하세요.',
      ['전세 위험 신호 보기', url.guide[1]],
    ],
    [
      /계약|챙|서류|이사|전입/,
      '계약 날에는 등기부, 임대인 신분증, 임대인 이름의 계좌를 확인하세요. 이사한 날 전입신고와 확정일자를 바로 받으세요.',
      ['집 구하는 순서 보기', url.guide[0]],
    ],
    [
      /지원|대출|청년/,
      '월세 지원, 보증금 대출, 공공임대가 있어요. 나이와 소득 조건은 해마다 바뀌어요.',
      ['청년 지원 보기', url.guide[2]],
    ],
    [/동네|추천|어디/, '7문항에 답하면 맞는 동네 세 곳을 찾아드려요.', ['테스트하기', url.test]],
    [
      /상담|중개|전화/,
      '매물 상세 아래쪽에서 가까운 중개사를 고르고 상담을 신청할 수 있어요. 전화는 안심번호로 연결돼요.',
      ['매물 보기', url.listing],
    ],
  ])
    if (r.test(q)) return [a, l];
  return ['아직 답을 준비하지 못한 질문이에요. AI를 연결하면 답할 수 있어요.'];
}
function alS() {
  const a = nearAp(place()),
    l = likes().length,
    o = [];
  if (a)
    o.push([
      `${esc(a.gu || a.sido)} ${esc(aty(a))}`,
      dday(a.end) ? `접수 마감 ${dday(a.end)}일 전이에요` : '오늘 접수를 마감해요',
      url.notice(a.id),
    ]);
  if (evOn()) o.push(['동네 찾기 테스트', `${+EVENT.off.slice(5, 7)}월 ${+EVENT.off.slice(8)}일까지 열려요`, EVENT.go]);
  if (l) o.push([`찜한 집 ${l}곳`, '나와 잘 맞는 순서로 볼 수 있어요', url.my]);
  sheet(
    '알림',
    `<ul class="all">${o.map(([a, b, c]) => `<li><a href="${c}"><b>${a}</b><small>${b}</small></a></li>`).join('')}</ul>`,
  );
}
function dctS() {
  const l = U().ct;
  sheet(
    '상담 내역',
    l.length
      ? `<ul class="ml">${l.map(c => `<li><span><b>${esc(c.b)}</b><small>${esc(c.d)}, ${esc(c.w)}, ${esc(c.t)}</small></span></li>`).join('')}</ul>`
      : `<div class="none"><b>신청한 상담이 없어요</b><p>매물 상세에서 가까운 중개사에게 신청할 수 있어요.</p></div>`,
  );
}

// 가까운 곳(120km 안)에서 마감이 빠른 청년 공고
const nearAp = p => {
  const a = B.apply.filter(x => dday(x.end) >= 0 && young(x)).sort((x, y) => (x.end < y.end ? -1 : 1));
  const d = x => km(p, { lat: x.la, lng: x.lo });
  return p ? a.find(x => d(x) < 40) || a.find(x => d(x) < 120) : a[0];
};
