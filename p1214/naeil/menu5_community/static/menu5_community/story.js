/* =====================================================================
   story.js : 메뉴5 커뮤니티 (동네이야기 · 집 내놔요 · 모임 · 동네가게 · 같이 사기)
   SEED · MEET · SHOP · BUY 는 모양을 보여 주려고 넣은 예시. 회원이 올린 것은 DB 에서 읽어서 그 위에 보여 줌
   동네 숫자(집, 월세, 가게 수)는 실제 자료
   ===================================================================== */
const CT = { d: null, tab: 'all', tag: '', stage: null, wt: '' }; // wt : 이번 주 질문에서 넘어온 제목
const TAGS = ['동네후기', '질문', '자취팁', '긴급'],
  STG = { find: '집 구하는 중', move: '이사 앞둠', live: '살고 있어요' };
const SEED = [
  {
    id: 's1',
    g: '동네후기',
    w: '사회초년생',
    t: '퇴근하고 역에서 집까지, 세 가지 길을 걸어봤어요',
    b: '큰길은 3분 더 걸리지만 가게 불이 늦게까지 켜져 있어요. 골목길은 빠른데 비 오는 날 미끄러워요. 처음이라면 큰길을 추천해요.',
    up: 24,
    c: [
      ['교대근무', '밤 12시 넘어서는 큰길도 조용한가요?'],
      ['사회초년생', '편의점 두 곳이 새벽까지 열어요.'],
    ],
  },
  {
    id: 's2',
    g: '질문',
    w: '취업준비생',
    t: '여섯 달만 살 수 있는 단기 계약, 어떻게 구하셨어요?',
    b: '시험 일정 때문에 1년 계약이 부담돼요. 중개사무소에 어떻게 말하면 좋을지 궁금해요.',
    up: 11,
    c: [['복학생', '방학 앞두고 학생들이 내놓는 방을 넘겨받았어요.']],
  },
  {
    id: 's3',
    g: '자취팁',
    w: '고양이 보호자',
    t: '방묘창을 못 없이 다는 방법',
    b: '압축봉 두 개와 네트로 만들었고, 나갈 때 원상복구가 필요 없었어요. 창틀 폭을 먼저 재보세요.',
    up: 38,
    c: [['고양이 보호자', '사진처럼 하니까 10분 만에 됐어요!']],
  },
  {
    id: 's4',
    g: '긴급',
    w: '교대근무',
    t: '오늘 밤 이 길 가로등이 꺼져 있어요',
    b: '역 뒤쪽 계단길이에요. 구청에 신고했고 처리되면 답글로 알려드릴게요.',
    up: 52,
    c: [['이웃', '방금 지나왔는데 아직 꺼져 있어요. 돌아가세요.']],
  },
  {
    id: 's5',
    g: '동네후기',
    w: '재택근무',
    t: '낮에 노트북 펴도 눈치 안 보이는 곳',
    b: '평일 오전이 제일 한가해요. 콘센트 자리는 창가 쪽에 있어요.',
    up: 19,
    c: [],
  },
  {
    id: 's6',
    g: '자취팁',
    w: '복학생',
    t: '겨울 가스비 아낀 방법 정리',
    b: '외출할 때 끄지 말고 온도만 낮추기, 창문에 뽁뽁이, 문틈막이. 이 세 가지로 지난달보다 줄었어요.',
    up: 45,
    c: [['취업준비생', '문틈막이는 어디서 샀어요?']],
  },
];
const MEET = [
  {
    id: 'm1',
    i: 'talk',
    t: '금요일 한 끼, 같이 먹어요',
    w: '혼자 저녁 먹는 직장인',
    d: '매주 금 19:30',
    p: '동네 식당',
    n: 4,
    m: 6,
    why: '메뉴는 돌아가며 정해요',
  },
  {
    id: 'm2',
    i: 'shield',
    t: '밤 11시, 역에서 같이 걸어요',
    w: '늦게 퇴근하는 사람',
    d: '평일 23:00',
    p: '역 출구',
    n: 3,
    m: 8,
    why: '같은 방향끼리 큰길로 걸어요',
  },
  {
    id: 'm3',
    i: 'life',
    t: '목요일 낮 카페 작업',
    w: '집에서 일하는 사람',
    d: '매주 목 13:00',
    p: '동네 카페',
    n: 5,
    m: 6,
    why: '두 시간 집중, 30분 수다',
  },
  {
    id: 'm4',
    i: 'heart',
    t: '고양이 돌봄 품앗이',
    w: '반려동물과 사는 사람',
    d: '여행 가는 날',
    p: '서로의 집',
    n: 7,
    m: 12,
    why: '첫 만남은 밖에서 먼저 해요',
  },
  {
    id: 'm5',
    i: 'guide',
    t: '자소서 읽어주기 스터디',
    w: '취업 준비하는 사람',
    d: '매주 화 10:00',
    p: '도서관',
    n: 4,
    m: 5,
    why: '서로 한 장씩 읽고 말해줘요',
  },
  {
    id: 'm6',
    i: 'cart',
    t: '이사철 짐 나르고 나눔장터',
    w: '이사하는 사람',
    d: '2월 마지막 토',
    p: '공원 앞',
    n: 11,
    m: 30,
    why: '버릴 가구를 다음 사람에게',
  },
];
const SHOP = [
  { id: 'p1', n: '분식집', o: '1인 세트 1,000원 할인', c: '평일 15~17시', s: 3 },
  { id: 'p2', n: '카페', o: '모임으로 오면 음료 10% 할인', c: '모임 화면을 보여주세요', s: 5 },
  { id: 'p3', n: '세탁소', o: '이불 빨래 2채째 반값', c: '이사 첫 달', s: 2 },
  { id: 'p4', n: '동물병원', o: '첫 방문 상담 할인', c: '동네 인증 이웃', s: 1 },
];
const BUY = [
  { id: 'b1', t: '생수 2L 24병 나누기', p: 4900, n: 3, m: 4, d: 2, w: '세탁소 앞' },
  { id: 'b2', t: '쓰레기봉투 20장씩', p: 3200, n: 5, m: 5, d: 1, w: '편의점 앞' },
  { id: 'b3', t: '냉동 도시락 20개', p: 16500, n: 2, m: 4, d: 4, w: '공동현관' },
  { id: 'b4', t: '고양이 모래 4포', p: 7800, n: 1, m: 4, d: 6, w: '공원 앞' },
];
const WQ = [
  '이 동네의 가장 큰 장점은?',
  '우리 동네에서 밤늦게까지 여는 곳은?',
  '이사 올 때 가장 필요했던 물건은?',
  '혼자 먹기 좋은 메뉴 하나만 꼽는다면?',
];
const POSTS = d => [
    ...mem.posts,
    ...SEED.map((p, i) => ({ ...p, ex: 1, k: (i * 7 + d.i) % 11 })).sort((a, b) => a.k - b.k),
  ],
  cms = p => [...(p.c || []), ...(mem.cm[p.id] || [])],
  upN = p => (p.up || 0) + (mem.votes[p.id] || 0),
  findP = id => mem.posts.find(p => p.id === id) || SEED.find(p => p.id === id);
const myDong = () => {
  if (CT.d !== null) return D[CT.d];
  const l = likes();
  if (l.length) return l[l.length - 1].d;
  const pl = place();
  if (pl) return D.reduce((a, b) => (km(a, pl) < km(b, pl) ? a : b));
  return D.find(d => d.gu === '관악구' && d.dong === '신림동') || D[0];
};
// 회원이 올린 글 · 모임 · 집을 DB 에서 읽기 (menu5_community/views.py 의 api_list)
async function townTalk(d) {
  if (mem.at !== d.i) Object.assign(mem, { at: d.i, posts: [], meets: [], outs: [], cm: {}, votes: {}, joins: {} });
  try {
    const r = await fetch(`${url.talk}list/?${new URLSearchParams({ sido: d.sido, gu: d.gu, dong: d.dong })}`),
      q = await r.json();
    if (mem.at !== d.i) return;
    Object.assign(mem, {
      posts: q.posts,
      meets: q.meets,
      outs: q.outs,
      cm: q.comments,
      votes: q.votes,
      joins: q.joins,
    });
  } catch (e) {
    toast('동네 글을 불러오지 못했어요');
    return;
  }
  if (['story', 'post', 'write'].includes(route) && CT.d === d.i) keep(go);
}
function story(tab, di) {
  CT.tab = ['out', 'meet', 'shop', 'buy'].includes(tab) ? tab : 'all';
  if (di !== undefined && D[+di]) CT.d = +di;
  const d = myDong();
  CT.d = d.i;
  if (mem.at !== d.i) townTalk(d);
  const L = k => url.story(k, d);
  const body = { all: storyAll, out: storyOut, meet: storyMeet, shop: storyShop, buy: storyBuy }[CT.tab](d);
  $('app').innerHTML =
    `<div class="pg story"><div class="sthd"><h1><em>${esc(d.dong)}</em> 이야기</h1><label class="dsel">${ic('find', 18)}<input id="sd" type="search" value="${esc(d.gu)} ${esc(d.dong)}" aria-label="동네 바꾸기"></label><button class="btn" data-write>글쓰기</button></div>
  <nav class="tabs">${[
    ['all', '이야기'],
    ['out', '집 내놔요'],
    ['meet', '모임'],
    ['shop', '동네가게'],
    ['buy', '같이 사기'],
  ]
    .map(([k, n]) => `<a href="${L(k)}"${k === CT.tab ? ' aria-current="page"' : ''}>${n}</a>`)
    .join(
      '',
    )}</nav>${body}<p class="src">회원이 올린 글, 모임, 집은 맨 위에 보여요. 나머지 글과 모임, 가게, 같이 사기는 예시예요.</p></div>`;
  suggest(
    $('sd'),
    x => {
      const q = x.d || D.reduce((a, b) => (km(a, x) < km(b, x) ? a : b));
      move(url.story(CT.tab, q));
    },
    true,
  );
}
const MIM = { m1: 'im-dinner', m2: 'im-night', m3: 'im-cafe', m4: 'im-lamp', m5: 'im-note', m6: 'im-park' },
  SIM = { p1: 'im-dinner', p2: 'im-cafe', p3: 'im-store', p4: 'im-lamp' };
const TGE = { 동네후기: 'house', 질문: 'ask', 자취팁: 'bulb', 긴급: 'siren' },
  BYE = { b1: 'water', b2: 'trash', b3: 'bento', b4: 'cat' };
function storyAll(d) {
  const l = POSTS(d)
      .filter(p => !CT.tag || p.g === CT.tag)
      .sort((a, b) => (b.g === '긴급') - (a.g === '긴급')),
    wk = Math.floor(Date.now() / 6048e5) % 4;
  return `<div class="gg"><section><div class="tgx" role="group" aria-label="글 종류">${['', ...TAGS].map(t => `<button data-tag="${t}" aria-pressed="${t === CT.tag}">${t || '전체'}</button>`).join('')}</div><ul class="bd">${l.map(p => `<li><a href="${url.post(p.id)}"><i class="${p.g === '긴급' ? 'hot' : ''}">${em(TGE[p.g] || 'talk')}${p.g}</i><span><b>${esc(p.t)}</b><small>${esc(p.b)}</small></span><em>답글 ${cms(p).length}<br>도움 ${upN(p)}</em></a></li>`).join('') || '<li class="none"><b>아직 글이 없어요</b></li>'}</ul></section>
  <aside><h2>${em('ask')}이번 주 질문</h2><p>${WQ[wk]}</p><button class="btn ghost" data-write="${esc(WQ[wk])}">답하기</button><h2>${em('hands')}곧 열리는 모임</h2>${MEET.slice(
    0,
    2,
  )
    .map(m => `<a href="${url.story('meet', d)}"><b>${esc(m.t)}</b><small>${esc(m.d)}, ${esc(m.p)}</small></a>`)
    .join('')}${adBox()}</aside></div>`;
}
// 광고 자리 : 광고가 정해지면 AD0 에 { img: '그림 주소', url: '연결할 주소', t: '설명' } 을 넣음
const AD0 = null,
  adBox = () =>
    AD0
      ? `<a class="adb" href="${esc(AD0.url)}" target="_blank" rel="noopener sponsored"><small>광고</small><img src="${esc(AD0.img)}" alt="${esc(AD0.t)}"></a>`
      : `<div class="adb"><small>광고</small><b>광고 자리</b><span>동네 가게나 이사 업체를 소개하는 곳이에요</span><a class="btn ghost" href="/board/support/">광고 문의</a></div>`;
// 내가 올린 것에만 보이는 버튼
const mineB = x =>
  x.me
    ? `<span class="mnb"><button data-ted="${x.id}">수정</button><button data-tdl="${x.id}">삭제</button></span>`
    : '';
const rowL = (im, t, s, n, b, c = '') =>
  `<li class="${c}">${im ? (im.startsWith('e-') ? `<span class="rie">${em(im.slice(2))}</span>` : `<span class="rim ${im}"></span>`) : ''}<div><b>${t}</b><small>${s}</small></div><span class="rn">${n}</span>${b}</li>`;
/* ---------- 집 내놔요 : 빨리 나가야 하는 사람 ↔ 빨리 들어가야 하는 사람 → 맞으면 중개사 연결 ---------- */
const dplus = n => {
    const t = today();
    t.setDate(t.getDate() + n);
    return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
  },
  dkr = s => {
    const [, m, d] = s.split('-').map(Number);
    return `${m}월 ${d}일`;
  };
function outs(d) {
  const m = Math.round(ok(d.m.monthly) ? d.m.monthly : 45);
  return [
    ...mem.outs,
    {
      id: 'x1',
      k: 'out',
      f: '원룸',
      dep: 500,
      rent: m - 3,
      dt: dplus(9),
      mo: 5,
      y: '이직으로 이사',
      w: '사회초년생',
      ex: 1,
    },
    {
      id: 'x2',
      k: 'out',
      f: '오피스텔',
      dep: 1000,
      rent: m + 9,
      dt: dplus(24),
      mo: 11,
      y: '본가로 이사',
      w: '취업준비생',
      ex: 1,
    },
    { id: 'x3', k: 'out', f: '원룸', dep: 300, rent: m - 8, dt: dplus(4), mo: 3, y: '교환학생', w: '복학생', ex: 1 },
    { id: 'y1', k: 'in', f: '원룸', dep: 500, rent: m, dt: dplus(14), mo: 4, y: '첫 출근', w: '사회초년생', ex: 1 },
    { id: 'y2', k: 'in', f: '원룸', dep: 1000, rent: m + 4, dt: dplus(7), mo: 3, y: '단기 근무', w: '재택근무', ex: 1 },
    {
      id: 'y3',
      k: 'in',
      f: '오피스텔',
      dep: 1000,
      rent: m + 5,
      dt: dplus(30),
      mo: 6,
      y: '계약 만료',
      w: '교대근무',
      ex: 1,
    },
  ];
}
// 들어올 사람 : 월세 · 보증금은 낼 수 있는 가장 큰 값, 날짜는 늦어도 들어가야 하는 날, 개월은 살고 싶은 가장 짧은 기간
function pairs(l) {
  const o = l.filter(x => x.k === 'out'),
    n = l.filter(x => x.k === 'in'),
    used = new Set(),
    r = [];
  o.forEach(a => {
    const b = n
      .filter(
        b =>
          !used.has(b.id) &&
          b.w !== a.w &&
          a.f === b.f &&
          a.rent <= b.rent &&
          a.dep <= b.dep &&
          a.dt <= b.dt &&
          a.mo >= b.mo,
      )
      .sort((p, q) => (p.dt < q.dt ? -1 : 1))[0];
    if (b) {
      used.add(b.id);
      r.push([a, b]);
    }
  });
  return r;
}
const ocd = x =>
  `<article class="oc ${x.k}"><span class="ot">${x.k === 'out' ? '나가요' : '들어가요'}</span><b>${esc(x.f)} ${big(x.dep)}/${x.rent}</b><small>${dkr(x.dt)}${x.k === 'out' ? '부터' : '까지'}, ${x.mo}개월${x.k === 'out' ? ' 남음' : ' 넘게'}<br>${esc(x.w)}, ${esc(x.y)}</small></article>`;
function storyOut(d) {
  const l = outs(d),
    p = (CT.pr = pairs(l)),
    t = CT.ok || 'out',
    m = l.filter(x => x.k === t);
  return `<div class="mth"><p>급하게 나가는 사람과 들어올 사람을 잇고, 계약은 중개사가 해요.</p><div class="act"><button class="btn" data-onew="out">집 내놓기</button><button class="btn ghost" data-onew="in">급하게 구하기</button></div></div>
  <h2 class="gh2">조건이 맞는 짝 <em>${p.length}</em></h2>${p.length ? `<div class="prs">${p.map(([a, b], i) => `<section>${ocd(a)}<span class="psw">${ic('swap', 22)}</span>${ocd(b)}<button class="btn" data-olink="${i}">중개사 연결하기</button></section>`).join('')}</div>` : '<div class="none"><b>아직 맞는 짝이 없어요</b></div>'}
  <div class="tgx tg2" role="group">${[
    ['out', '나가는 집'],
    ['in', '구하는 사람'],
  ]
    .map(
      ([k, n]) =>
        `<button data-osw="${k}" data-ok0 aria-pressed="${k === t}">${n} ${l.filter(x => x.k === k).length}</button>`,
    )
    .join(
      '',
    )}</div><ul class="rwl ocs">${m.map(x => rowL(x.k === 'out' ? 'e-key' : 'e-box', `${esc(x.f)} ${big(x.dep)}/${x.rent}`, `${esc(x.w)}, ${esc(x.y)}`, `${dkr(x.dt)}${x.k === 'out' ? '부터' : '까지'}<small>${x.mo}개월${x.k === 'out' ? ' 남음' : ' 넘게'}</small>`, mineB(x), x.k)).join('')}</ul>`;
}
function outLink(i) {
  if (!need('가입하면 중개사를 연결할 수 있어요')) return;
  const [a, b] = CT.pr[i],
    d = myDong(),
    l = [...d.bk].sort((x, y) => km(x, d) - km(y, d)).slice(0, 3);
  sheet(
    '중개사 연결',
    `<div class="prs one"><section>${ocd(a)}<span class="psw">${ic('swap', 24)}</span>${ocd(b)}</section></div>${l.length ? `<form id="olf" class="fm1"><label class="ck0"><input type="checkbox" required>집주인이 새 세입자를 받는 데 동의했어요</label><fieldset><legend>어느 중개사에게 맡길까요?</legend>${l.map((x, i) => `<label class="rb0"><input type="radio" name="b" value="${esc(x.n)}"${i ? '' : ' checked'}><span><b>${esc(x.n)}</b><small>${esc(x.a)}</small></span></label>`).join('')}</fieldset><input type="hidden" name="t" value="${esc(d.dong)} ${esc(a.f)} ${big(a.dep)}/${a.rent}"><button class="btn wide">연결 신청하기</button><p class="sm">집주인 동의 없이 넘기면 계약이 해지될 수 있어요. 중개보수를 누가 낼지도 미리 정하세요.</p><p class="sm">아직 실제 중개사무소에는 전달되지 않고 마이페이지에만 저장돼요.</p></form>` : '<p class="sm">이 동네에는 중개사무소 자료가 없어요.</p>'}`,
  );
}
function outNew(k, x) {
  if (!need('가입하면 올릴 수 있어요')) return;
  const o = k === 'out',
    v = x || { f: FORMS[0], dep: 500, rent: 50, dt: dplus(14), mo: 6, y: '' };
  sheet(
    x ? '고치기' : o ? '집 내놓기' : '급하게 구하기',
    `<form id="onf" class="fm1" data-id="${x ? x.id : ''}"><input type="hidden" name="k" value="${k}"><fieldset><legend>집 형태</legend><div class="cps0">${FORMS.map(f => `<label><input type="radio" name="form" value="${f}"${f === v.f ? ' checked' : ''}><span>${f}</span></label>`).join('')}</div></fieldset><div class="fr2"><label>보증금 (만 원${o ? '' : '까지'})<input type="number" name="dep" min="0" max="100000" value="${v.dep}" required></label><label>월세 (만 원${o ? '' : '까지'})<input type="number" name="rent" min="1" max="1000" value="${v.rent}" required></label><label>${o ? '나가는 날' : '늦어도 들어갈 날'}<input type="date" name="dt"${x ? '' : ` min="${dplus(0)}"`} value="${v.dt}" required></label><label>${o ? '남은 계약 (개월)' : '최소 살 기간 (개월)'}<input type="number" name="mo" min="1" max="48" value="${v.mo}" required></label></div><label>이유<input name="y" maxlength="20" required placeholder="${o ? '이직으로 이사' : '첫 출근'}" value="${esc(v.y)}"></label><button class="btn wide">${x ? '저장하기' : '올리기'}</button></form>`,
  );
}
const storyMeet = d =>
  `<div class="mth"><p>같은 동네 사람끼리 만나요.</p><button class="btn" data-mkmeet>모임 만들기</button></div><ul class="rwl">${[
    ...mem.meets,
    ...MEET,
  ]
    .map(m => {
      const on = U().join.includes(m.id);
      return rowL(
        MIM[m.id] || 'im-park',
        esc(m.t),
        `${esc(m.d)}, ${esc(m.p)}`,
        `${m.n + (mem.joins[m.id] || 0)}/${m.m}명`,
        `${mineB(m)}<button class="btn${on ? ' ghost' : ''}" data-join="${m.id}">${on ? '참여 취소' : '참여하기'}</button>`,
      );
    })
    .join('')}</ul>`;
const storyShop = d =>
  `<div class="mth"><p>도장 3개를 모으면 혜택을 받아요.</p><button class="btn ghost" data-ad="shop">사장님 가게 등록</button></div><ul class="rwl">${SHOP.map(
    s => {
      const n = U().stamp[s.id] || 0;
      return rowL(
        SIM[s.id],
        s.o,
        `${s.n}, ${s.c}`,
        `도장 ${n}/3`,
        `<button class="btn${n > 2 ? '' : ' ghost'}" data-stamp="${s.id}">${n > 2 ? '혜택 받기' : '도장 찍기'}</button>`,
      );
    },
  ).join('')}</ul>`;
const storyBuy = d =>
  `<div class="mth"><p>많이 사서 나누면 더 저렴해요.</p><button class="btn" data-ad="buy">같이 살 사람 모으기</button></div><ul class="rwl">${BUY.map(
    b => {
      const on = U().join.includes(b.id),
        n = Math.min(b.m, b.n + (mem.joins[b.id] || 0)),
        full = !on && n >= b.m;
      return rowL(
        'e-' + (BYE[b.id] || 'box'),
        b.t,
        `${b.d}일 남음, ${b.w}`,
        `${b.p.toLocaleString()}원<small>${n}/${b.m}명</small>`,
        `<button class="btn${on ? ' ghost' : ''}" data-join="${b.id}"${full ? ' disabled' : ''}>${full ? '마감' : on ? '참여 취소' : '참여하기'}</button>`,
      );
    },
  ).join('')}</ul>`;
/* ---------- 글 하나 보기 : /community/post/p-12/ (예시 글은 s1, s2 ...) ---------- */
// 주소로 바로 열면 어느 동네 글인지 먼저 물어봄 (api_post)
async function postLoad(id) {
  if (id[0] === 's') return townTalk(myDong());
  try {
    const r = await fetch(`${url.talk}post/${encodeURIComponent(id)}/`);
    if (!r.ok) throw r;
    const q = await r.json(),
      i = dongI(q.sido, q.gu, q.dong);
    if (i === undefined) throw r;
    CT.d = i;
    await townTalk(D[i]);
  } catch (e) {
    CT.no = id;
    if (['post', 'write'].includes(route)) go();
  }
}
const goneV = () =>
  ($('app').innerHTML =
    `<div class="pg"><div class="none"><b>삭제됐거나 없는 글이에요</b><a class="btn" href="${url.story('all', myDong())}">동네이야기 보기</a></div></div>`);
function postV(id) {
  const p = findP(id);
  if (CT.no === id) return goneV();
  if (!p || (CT.d !== null && mem.at !== CT.d) || mem.at === null) {
    postLoad(id);
    if (!p) return ($('app').innerHTML = '<div class="pg"><p class="wait">글을 불러오고 있어요</p></div>');
  }
  const d = myDong(),
    on = U().up.includes(id),
    l = cms(p),
    ex = SEED.includes(p);
  $('app').innerHTML =
    `<div class="pg pvw"><article class="pv0"><header><span class="ptg${p.g === '긴급' ? ' hot' : ''}">${em(TGE[p.g] || 'talk')}${p.g}</span><h1>${esc(p.t)}</h1><p>${esc(p.w)}<i></i>${esc(d.gu)} ${esc(d.dong)}${p.at ? `<i></i>${dkr(p.at)}` : ''}${ex ? '<i></i>예시 글' : ''}</p>${p.me ? `<div class="act"><a class="btn ghost" href="${url.edit(id)}">수정</a><button class="btn ghost" data-pdl="${id}">삭제</button></div>` : ''}</header><div class="pvb">${esc(p.b)}</div><button class="btn ghost" data-up="${id}" aria-pressed="${on}">${ic('heart', 17, on)}도움돼요 ${upN(p)}</button></article>
  <section class="pvc"><h2>답글 <em>${l.length}</em></h2><ul class="cm">${
    l
      .map(
        ([w, t, i]) =>
          `<li><small>${esc(w)}</small><p>${esc(t)}</p>${i && w === mem.me ? `<button class="lk" data-cdl="${i}">삭제</button>` : ''}</li>`,
      )
      .join('') || '<li><p class="sm">아직 답글이 없어요.</p></li>'
  }</ul><form id="cmf" data-id="${id}"><input name="t" maxlength="200" placeholder="${ME() ? '답글을 남겨보세요' : '가입하면 답글을 쓸 수 있어요'}" aria-label="답글" required><button class="btn">남기기</button></form></section></div>`;
}
/* ---------- 글쓰기 · 고치기 : /community/write/  /community/edit/p-12/ ---------- */
function writeV(id) {
  if (!need('가입하면 글을 쓸 수 있어요')) return;
  const p = id && mem.posts.find(x => x.id === id);
  if (id && CT.no === id) return goneV();
  if (id && !p) {
    postLoad(id);
    return ($('app').innerHTML = '<div class="pg"><p class="wait">글을 불러오고 있어요</p></div>');
  }
  if (p && !p.me) {
    swap(url.post(id));
    return go();
  }
  const d = myDong(),
    g = p ? p.g : '동네후기';
  $('app').innerHTML =
    `<div class="pg pvw"><h1 class="wh">${p ? '글 고치기' : `<em>${esc(d.dong)}</em>에 글쓰기`}</h1><form id="wf" class="fm1 cd" data-id="${id || ''}"><fieldset><legend>종류</legend><div class="cps0">${TAGS.map(x => `<label><input type="radio" name="g" value="${x}"${x === g ? ' checked' : ''}><span>${x}</span></label>`).join('')}</div></fieldset><label>제목<input name="t" maxlength="60" value="${esc(p ? p.t : CT.wt || '')}" required></label><label>내용<textarea name="b" rows="12" maxlength="1000" required placeholder="정확한 집 주소나 다른 사람의 개인정보는 적지 말아주세요">${esc(p ? p.b : '')}</textarea></label><div class="act"><a class="btn ghost" href="${p ? url.post(id) : url.story('all', d)}">취소</a><button class="btn">${p ? '저장하기' : '올리기'}</button></div></form></div>`;
}
/* ---------- 모임 만들기 · 고치기, 내가 올린 모임 · 집 고치기 ---------- */
const meetS = x =>
  sheet(
    x ? '모임 고치기' : '모임 만들기',
    `<form id="mkf" class="fm1" data-id="${x ? x.id : ''}"><label>무엇을 할까요<input name="t" maxlength="30" required placeholder="토요일 아침 달리기" value="${esc(x ? x.t : '')}"></label><label>언제<input name="d" maxlength="20" required placeholder="매주 토 8:00" value="${esc(x ? x.d : '')}"></label><label>어디에서<input name="p" maxlength="20" required placeholder="사람이 많은 곳으로 정해주세요" value="${esc(x ? x.p : '')}"></label><label>몇 명까지<input type="number" name="m" min="2" max="50" value="${x ? x.m : 6}" required></label><button class="btn wide">${x ? '저장하기' : '만들기'}</button></form>`,
  );
const editS = id => {
  const m = mem.meets.find(x => x.id === id),
    o = mem.outs.find(x => x.id === id);
  if (m) meetS(m);
  else if (o) outNew(o.k, o);
};
const AD = {
  visit: [
    '중개사 방문 예약',
    '이 동네에서 비슷한 방을 가진 등록 중개사에게 방문을 신청하는 자리예요. 중개사가 광고비를 내고, 이용자는 무료예요.',
    '우리는 중개를 하지 않아요. 매물 광고는 등록된 공인중개사만 올릴 수 있게 확인해야 해요.',
  ],
  move: [
    '이사와 입주청소 견적',
    '이사 날짜와 짐 크기를 넣으면 여러 업체의 견적을 받아요. 견적이 연결되면 업체가 수수료를 내요.',
    '추천 순서는 돈이 아니라 이웃 후기 순으로 두고, 제휴 표시를 붙여요.',
  ],
  shop: [
    '가게 등록',
    '가게 소개와 혜택 한 개는 무료로 올릴 수 있어요. 더 넓은 동네에 보여주거나 도장 쿠폰을 쓰면 월 이용료를 받아요.',
    '혜택은 가게 주인이 직접 확인한 것만 보여요.',
  ],
  buy: [
    '같이 살 사람 모으기',
    '물건, 인원, 나누는 곳을 정하면 이웃이 참여해요. 결제를 맡으면 작은 수수료를 받을 수 있어요.',
    '결제를 붙이려면 통신판매 관련 신고와 환불 규칙을 먼저 확인해야 해요.',
  ],
  room: [
    '학교와 회사 방',
    '같은 곳에 다니는 사람끼리 모이는 방이에요. 다니는 곳을 넣고 가입하면 바로 들어갈 수 있게 만들 예정이에요.',
    '기존 커뮤니티의 학교·회사 글을 이 자리로 옮겨요.',
  ],
};
const adS = k =>
  sheet(
    AD[k][0],
    `<p>${AD[k][1]}</p><p class="tip">${AD[k][2]}</p><p class="sm">아직 준비 중이라 실제로 신청되지는 않아요.</p>`,
  );
