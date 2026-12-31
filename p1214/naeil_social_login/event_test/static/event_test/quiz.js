/* =====================================================================
   quiz.js : 이벤트 동네 찾기 테스트 (질문 7개 → 동네 추천). 메뉴에는 없고 dock.js 카드에서 들어옴
   ===================================================================== */
const QZ = { i: 0, a: {}, r: null };
const QS = [
  {
    k: 'way',
    q: '집에 돌아오는 길,\n언제 마음이 놓이나요?',
    im: [
      ['im-night', '골목이 환할 때', 'safe'],
      ['im-store', '늦게까지 연 가게가 보일 때', 'conv'],
      ['im-stn', '역에서 금방 도착할 때', 'c'],
    ],
  },
  {
    k: 'off',
    q: '쉬는 날\n어디에 있고 싶나요?',
    im: [
      ['im-park', '나무 많은 산책길', 'park'],
      ['im-cafe', '동네 카페 창가', 'conv'],
      ['im-gym', '운동하는 곳', 'well'],
    ],
  },
  {
    k: 'top',
    q: '하나만\n포기하지 않는다면?',
    im: [
      ['im-coin', '낮은 월세', 'cost'],
      ['im-lamp', '조용한 우리 집', 'quiet'],
      ['im-dinner', '맛있는 한 끼', 'conv'],
    ],
  },
  { k: 'pt', q: '매일 어디로\n다니나요?', pt: 1 },
  {
    k: 't',
    q: '편도 몇 분까지\n괜찮나요?',
    o: [
      [20, '20분'],
      [35, '35분'],
      [50, '50분'],
      [70, '70분'],
    ],
  },
  {
    k: 'cap',
    q: '한 달 월세는\n얼마까지 생각하나요?',
    o: [
      [35, '35만 원'],
      [50, '50만 원'],
      [65, '65만 원'],
      [85, '85만 원'],
      [120, '120만 원'],
    ],
  },
  {
    k: 'late',
    q: '밤 10시 넘어\n들어오는 날은?',
    o: [
      [0, '거의 없어요'],
      [1, '일주일에 하루 이틀'],
      [3, '사흘 넘게'],
    ],
  },
];
const QT = {
  safe: ['밤길 안심형', '환한 길이 1순위', 'moon'],
  conv: ['슬세권 생활형', '문 앞이 다 가게', 'shop'],
  c: ['5분 더 자는 형', '역이 가까워야 해요', 'metro'],
  park: ['초록 산책형', '걷기 좋은 길이 좋아요', 'tree'],
  well: ['운동 루틴형', '몸 챙기기 먼저', 'muscle'],
  cost: ['알뜰 저축형', '월세부터 아껴요', 'money'],
  quiet: ['조용한 집콕형', '집은 쉬는 곳이에요', 'sofa'],
};
function quizN() {
  return QS.filter(q => q.k !== 't' || (QZ.a.pt && QZ.a.pt.lat));
}
function quiz(a) {
  if (a === 'result' && QZ.r) return quizR();
  if (a) swap(url.test);
  const l = quizN(),
    q = l[QZ.i] || l[0],
    n = QZ.a.pt ? l.length : 7,
    me = place();
  $('app').innerHTML =
    `<div class="qz"><div class="qzh"><span class="tr"><i style="width:${((QZ.i + 1) / n) * 100}%"></i></span><b>${QZ.i + 1} / ${n}</b></div><h1>${q.q.replace('\n', '<br>')}</h1>${q.im ? `<div class="qim">${q.im.map(([c, t, v], i) => `<button data-qa="${i}" class="${QZ.a[q.k] === i ? 'on' : ''}"><span class="${c}"></span><b>${t}</b></button>`).join('')}</div>` : q.pt ? `<div class="qpt"><label>${ic('find', 22)}<input id="qpt" type="search" placeholder="회사, 학교, 역 이름" aria-label="다니는 곳"></label>${me ? `<button class="qo" data-qme>${esc(me.n)}</button>` : ''}<p>정해진 곳이 없다면 지역만 고르세요</p><div class="qsd">${SIDO.map(s => `<button data-qsd="${s}">${s}</button>`).join('')}</div></div>` : `<div class="qol">${q.o.map(([v, t]) => `<button class="qo${QZ.a[q.k] === v ? ' on' : ''}" data-qv="${v}">${t}</button>`).join('')}</div>`}${QZ.i ? `<button class="btn ghost qbk" data-qb>${ic('left', 17)}앞 질문</button>` : ''}</div>`;
  if (q.pt) suggest($('qpt'), x => qNext('pt', { n: x.n, lat: x.lat, lng: x.lng }), true);
}
function qNext(k, v) {
  QZ.a[k] = v;
  QZ.i++;
  if (QZ.i >= quizN().length) {
    QZ.r = qCalc();
    QZ.i = 0;
    move(url.result);
  } else {
    quiz();
    scrollTo(0, 0);
  }
}
function qCalc() {
  const A = QZ.a,
    pl = A.pt.lat ? A.pt : null,
    sd = A.pt.sido,
    w = { c: pl ? 3 : 0, cost: 2, safe: 1, conv: 1, well: 0.5, park: 0.3, quiet: 0 };
  ['way', 'off', 'top'].forEach((k, i) => {
    const v = QS.find(q => q.k === k).im[A[k]][2];
    w[v] = (w[v] || 0) + (i === 2 ? 5 : 3.5);
  });
  if (A.late === 1) w.safe += 1.5;
  if (A.late === 3) w.safe += 3.5;
  if (!pl) w.c = 0;
  const pk = v => {
      const s = [...v].sort((x, y) => x - y);
      return x => {
        let a = 0,
          b = s.length;
        while (a < b) {
          const m = (a + b) >> 1;
          s[m] < x ? (a = m + 1) : (b = m);
        }
        return a / Math.max(1, s.length - 1);
      };
    },
    all = poolOf(pl, sd),
    fp = pk(all.map(x => x.d.m.park || 0));
  all.forEach(x => {
    x.q = { ...x.v, park: fp(x.d.m.park || 0), quiet: 1 - x.v.conv };
  });
  const ok1 = all.filter(x => (!pl || x.t <= A.t) && x.d.m.monthly <= A.cap),
    us = ok1.length >= 3 ? ok1 : all.filter(x => x.d.m.monthly <= A.cap * 1.2),
    sum = Object.values(w).reduce((a, b) => a + b, 0),
    u = x => Object.keys(w).reduce((s, k) => s + w[k] * (x.q[k] ?? 0), 0) / sum,
    l = us.map(x => ({ x, u: u(x) })).sort((a, b) => b.u - a.u),
    o = [];
  for (const z of l) {
    if (o.length > 2) break;
    if (!o.some(y => y.x.d.gu === z.x.d.gu) || l.length < 12) o.push(z);
  }
  const ty = ['top', 'way', 'off'].map(k => QS.find(q => q.k === k).im[A[k]][2]),
    c = {};
  ty.forEach((t, i) => (c[t] = (c[t] || 0) + (i ? 1 : 1.5)));
  return {
    ty: Object.entries(c).sort((a, b) => b[1] - a[1])[0][0],
    l: o.map(z => ({ i: z.x.d.i, t: z.x.t, u: Math.round(z.u * 100) })),
    pl,
    wide: ok1.length < 3,
  };
}
const QF0 = {
  safe: d => `CCTV ${num(d.m.cctv)}대`,
  conv: d => `편의점 ${d.m.conv}곳, 카페 ${d.m.cafe}곳`,
  park: d => `공원 ${d.m.park}곳`,
  well: d => `헬스장 ${d.m.gym}곳`,
  cost: d => `월세 ${num(d.m.monthly)}만 원`,
  quiet: d => `주변 카페 ${d.m.cafe}곳`,
  c: d => (ok(d.m.subway) ? `역까지 ${num(d.m.subway)}m` : ''),
};
function quizR() {
  const r = QZ.r,
    T = QT[r.ty],
    M0 = ['way', 'off', 'top'].map(k => QS.find(q => q.k === k).im[QZ.a[k]]),
    l = r.l.map(x => ({ ...x, d: D[x.i] }));
  $('app').innerHTML =
    `<div class="qzr"><section class="qty"><span class="qic">${em(T[2])}</span><p>나의 동네 취향은</p><h1>${T[0]}</h1><p class="q2">${T[1]}</p><div class="qmi">${M0.map(([c]) => `<span class="${c}"></span>`).join('')}</div></section>${
      l.length
        ? `<h2>이런 동네는 어때요?</h2>${r.wide ? '<p class="sm ctr">딱 맞는 동네가 적어서 조건을 조금 넓혔어요.</p>' : ''}<ol class="qtw">${l
            .map(
              (x, i) =>
                `<li class="${i ? '' : 'top'}"><div class="mim ${M0[i % 3][0]}"><span>${i ? `${i + 1}위` : '가장 잘 맞아요'}</span></div><div><h3>${esc(x.d.dong)}<em>${x.u}점</em></h3><small>${esc(x.d.sido)} ${esc(x.d.gu)}</small><p>${[
                  r.pl ? `${esc(r.pl.n)}까지 ${x.t}분` : '',
                  r.ty === 'cost' ? '' : QF0.cost(x.d),
                  QF0[r.ty](x.d),
                ]
                  .filter(Boolean)
                  .map(t => `<span>${t}</span>`)
                  .join('')}</p><a class="btn" href="${url.dong(x.d)}">이 동네 매물 보기</a></div></li>`,
            )
            .join('')}</ol>`
        : '<div class="none"><b>맞는 동네를 찾지 못했어요</b><p>월세나 시간을 조금 넓혀 다시 해보세요.</p></div>'
    }<div class="act ctr2">${ME() ? '<button class="btn ghost" data-qsave>내 조건으로 저장</button>' : '<a class="btn ghost" href="${url.join}">가입하고 결과 저장</a>'}<button class="btn ghost" data-qre>다시 하기</button></div><p class="src ctr">사진은 취향을 나타내는 그림이고 그 동네 사진이 아니에요.</p></div>`;
}
