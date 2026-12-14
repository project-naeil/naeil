/* =====================================================================
   내일의 집 - [🎯 추천] static/js/recommend.js
   동네궁합테스트 (recommend/templates/match.html) = 동네 MBTI + 안 맞는 동네 거르기
   처음 naeil 프로젝트 static/js/recommend.js 를 그대로 옮김 (주소만 window.URLS 로 바꿈)
   ※ static/js/data.js 다음에 불러와야 함 (window.DR 의 서울 전체 동 점수를 씀)
   ---------------------------------------------------------------------
   이 파일의 기본 패턴
     const box = byId('rcBox');          // 1) html 에서 빈 칸을 id 로 찾기
     if (box) { box.innerHTML = `...`; } // 2) 그 칸이 있는 페이지에서만 HTML 을 만들어 넣기
   ★ 화면 글자를 바꾸고 싶으면 : 백틱(`) 안의 한글을 그대로 고치면 돼요 (${ } 안은 계산되는 값)
   ★ 수정 포인트 : 아래 설명 참고 (질문 · 유형 · 거르기 기준)
===================================================================== */
(() => {
if (!window.DR) return;
// data.js 에서 필요한 것만 꺼내기 (파이썬 from data import ... 와 같은 역할)
const { byId, esc, TH, DONGS, N, dongUrl, cmpUrl } = window.DR;
const URLS = window.URLS || {};   // base.html 에서 만든 주소 목록

/* =====================================================================
   동네궁합테스트 (/recommend/match/) = 동네 MBTI + 안 맞는 동네 거르기 + TOP 5 추천
   ← 처음 프로젝트 '맞춤 동네 찾기'(/recommend/) 를 그대로 옮김
   ---------------------------------------------------------------------
   예전 : 맞춤 추천(중요도 질문 7개)과 동네 MBTI(/mbti/)가 따로 있었음 → 비슷한 질문을 두 번 하게 돼서 하나로 합침
   지금 흐름
     1단계 성향 질문 8개 (둘 중 하나)        → 동네 MBTI 16유형  (어떤 점수를 크게 볼지 = WEIGHT)
     2단계 '이건 싫어요' 거르기 질문 7개      → 안 맞는 동네를 빼고 남은 동네만 (FQ)
     결과 : 내 유형 + 남은 동네 중 잘 맞는 TOP 5 + 걸러진 동네와 이유
   '안 맞는 동네만 거르기' 버튼 (/recommend/match/?start=filter) 은 1단계를 건너뛰고 2단계부터 (이때 순위는 종합 점수로)
   ★ 수정 포인트
     - 성향 질문 8개           : MB_QS ([축, 질문, 왼쪽 답, 오른쪽 답])
     - 유형 이름 · 설명         : ADJ · NOUN · DESC
     - 유형별 크게 볼 점수      : WEIGHT (예: H 는 슬세권 점수를 2배로 봄)
     - 거르기 질문 · 기준       : FQ (opts 한 줄 = [버튼 글자, 빼는 조건 함수 또는 null(안 뺌)])
          d.pct.safe > 70  = 안심 귀가 점수가 서울 하위 30% / d.m.subway = 역까지 m / d.m.monthly = 월세 중간값(만원)
     - 추천 개수 (TOP 5)        : result 의 .slice(0, 5)
===================================================================== */
const rcBox = byId('rcBox');
if (rcBox) {
  /* ---------- 1단계 : 성향 질문 (예전 동네 MBTI) ---------- */
  // [축, 질문, 왼쪽 답, 오른쪽 답] : 왼쪽을 고르면 축의 앞 글자(H), 오른쪽은 뒤 글자(Q)
  const MB_QS = [
    ['H', '금요일 밤에 나는', '동네 술집 · 카페에서 사람 구경', '집에서 조용히 넷플릭스'],
    ['T', '약속이 생기면', '지하철 타고 어디든 간다', '동네 안에서 해결하는 게 좋다'],
    ['B', '집을 고를 때 더 중요한 건', '한 푼이라도 싼 월세', '조금 비싸도 살기 좋은 곳'],
    ['G', '주말 오후에 하고 싶은 건', '미용실 · 쇼핑으로 리프레시', '공원 산책으로 리프레시'],
    ['H', '집 앞 골목이', '북적북적 활기찬 게 좋다', '한적하고 조용한 게 좋다'],
    ['T', '출근길에 참을 수 있는 건', '사람 많은 지하철 30분', '마을버스 타고 20분'],
    ['B', '남는 돈이 생기면', '저축이 먼저', '생활 만족이 먼저'],
    ['G', '동네에 하나만 더 생긴다면', '올리브영', '큰 공원'],
  ];
  const AX = { H: ['H', 'Q'], T: ['T', 'W'], B: ['B', 'P'], G: ['G', 'N'] };
  const ADJ = { HT: '도심 효율', HW: '골목 탐험', QT: '칼퇴 귀가', QW: '동네 산책' };
  const NOUN = { BG: '알뜰 멋쟁이', BN: '실속 자연인', PG: '관리왕', PN: '힐링 추구러' };
  const DESC = {
    H: '사람 많고 활기찬 동네에서 에너지를 얻어요', Q: '조용하고 한적한 동네에서 쉬는 걸 좋아해요',
    T: '역 가까운 게 최우선, 어디든 빨리 가고 싶어요', W: '동네 안에서 걸어서 생활하는 걸 좋아해요',
    B: '같은 조건이면 무조건 싼 곳', P: '돈을 조금 더 내도 생활의 질이 중요해요',
    G: '꾸미고 관리하는 게 즐거워요', N: '자연 속에서 쉬는 게 진짜 휴식이에요',
  };
  // 유형별 테마 가중치 → 어울리는 동네 (키는 data.js THEMES 의 k)
  const WEIGHT = { H: { conv: 2 }, Q: { safe: 2 }, T: { commute: 2 }, W: { conv: 1, green: 1 }, B: { afford: 2 }, P: { total: 2 }, G: { beauty: 2 }, N: { green: 2, pet: 1 } };
  const nameOf = code => `${ADJ[code[0] + code[1]]} ${NOUN[code[2] + code[3]]}`;
  const ALL_TYPES = ['H', 'Q'].flatMap(a => ['T', 'W'].flatMap(b => ['B', 'P'].flatMap(c => ['G', 'N'].map(d => a + b + c + d))));
  if (byId('mbTypes')) byId('mbTypes').innerHTML = ALL_TYPES.map(c => `<li><b>${c}</b>${nameOf(c)}</li>`).join('');

  /* ---------- 2단계 : 안 맞는 동네 거르기 (새로 추가) ---------- */
  // opts 한 줄 = [버튼 글자, 빼는 조건(동네 d 를 받아서 true 면 뺌) 또는 null(안 뺌)]
  // why = 결과 화면 '걸러진 이유'에 보이는 짧은 말
  // ★ 기준은 예시 데이터 기준이라, 진짜 데이터가 생기면 숫자(70, 800 ...)만 맞춰 주면 됨
  const FQ = [
    { id: 'night', icon: '🌙', why: '밤길 불안', q: '밤길이 불안한 동네는 빼 드릴까요?', sub: 'CCTV · 가로등 · 지구대로 본 안심 귀가 점수가 서울 하위 30%인 곳',
      opts: [['네, 빼 주세요', d => d.pct.safe > 70], ['상관없어요', null]] },
    { id: 'subway', icon: '🚇', why: '역이 멀어요', q: '지하철역까지 몇 분까지 걸을 수 있어요?', sub: '동네 중심에서 가장 가까운 역까지 (걸음 1분 = 80m)',
      opts: [['10분 넘으면 빼기', d => d.m.subway > 800], ['15분 넘으면 빼기', d => d.m.subway > 1200], ['상관없어요', null]] },
    { id: 'rent', icon: '💸', why: '예산 초과', q: '월세는 얼마까지 낼 수 있어요?', sub: '동네 월세 중간값이 예산보다 비싸면 빼요',
      opts: [['50만원까지', d => d.m.monthly > 50], ['60만원까지', d => d.m.monthly > 60], ['70만원까지', d => d.m.monthly > 70], ['상관없어요', null]] },
    { id: 'loud', icon: '🍻', why: '시끄러운 번화가', q: '밤늦게까지 북적이는 번화가는요?', sub: '편의점 · 카페가 가장 몰린 서울 상위 10% 동네',
      opts: [['싫어요, 빼 주세요', d => d.pct.conv <= 10], ['상관없어요', null]] },
    { id: 'conv', icon: '🏪', why: '편의시설 부족', q: '편의점 · 세탁소가 멀면 곤란한가요?', sub: '생활 편의 점수가 서울 하위 25%인 곳',
      opts: [['네, 빼 주세요', d => d.pct.conv > 75], ['상관없어요', null]] },
    { id: 'green', icon: '🌳', why: '공원 부족', q: '공원 · 산책길이 가까이 있어야 하나요?', sub: '숲세권 점수가 서울 하위 25%인 곳',
      opts: [['네, 빼 주세요', d => d.pct.green > 75], ['상관없어요', null]] },
    { id: 'pet', icon: '🐾', why: '반려동물 여건', q: '반려동물과 같이 살 건가요?', sub: '동물병원 · 산책 여건이 서울 하위 25%인 곳을 빼요',
      opts: [['네, 빼 주세요', d => d.pct.pet > 75], ['아니요', null]] },
  ];

  /* ---------- 질문 순서 · 답 ---------- */
  let mode = 'full', seq = [], step = 0;
  const pick = [];          // 1단계 답 (H/Q ...)
  const fa = {};            // 2단계 답 : { night: 0, rent: 2 ... } (opts 몇 번째를 골랐는지)
  const ruleOf = (q, i) => (i == null ? null : q.opts[i][1]);
  // 지금까지 고른 거르기 조건으로 걸러지는 이유 목록 (except : 미리보기 할 때 지금 질문은 빼고 계산)
  const reasonsOf = (d, except) => FQ.filter(q => q.id !== except && ruleOf(q, fa[q.id]) && ruleOf(q, fa[q.id])(d)).map(q => q.why);
  const leftCount = (extraQ, extraRule) => DONGS.filter(d => !reasonsOf(d, extraQ && extraQ.id).length && !(extraRule && extraRule(d))).length;

  function start(m) {
    mode = m; step = 0; pick.length = 0; Object.keys(fa).forEach(k => delete fa[k]);
    seq = [...(m === 'full' ? MB_QS.map((_, i) => ['mb', i]) : []), ...FQ.map((_, i) => ['f', i])];
    byId('rcIntro').hidden = true; rcBox.hidden = false; ask();
  }
  function ask() {
    const [kind, i] = seq[step];
    const mbN = mode === 'full' ? MB_QS.length : 0;
    const prog = `<div class="rc-prog"><i style="width:${step / seq.length * 100}%"></i></div>`;
    const back = step ? '<button class="rc-back">‹ 이전 질문</button>' : '';
    if (kind === 'mb') {
      const [, q, a, b] = MB_QS[i];
      rcBox.innerHTML = `${prog}<p class="rc-step">1단계 · 나의 동네 성향 <small>${i + 1} / ${MB_QS.length}</small></p>
        <h2 class="rc-q">${q}</h2><div class="mb-opts"><button data-v="0">${a}</button><button data-v="1">${b}</button></div>${back}`;
      rcBox.querySelectorAll('.mb-opts button').forEach(btn => btn.onclick = () => { pick[i] = AX[MB_QS[i][0]][+btn.dataset.v]; next(); });
    } else {
      const q = FQ[i], before = leftCount(q);
      rcBox.innerHTML = `${prog}<p class="rc-step">${mode === 'full' ? '2단계 · ' : ''}이건 싫어요 <small>${i + 1} / ${FQ.length}</small></p>
        <div class="fq-left"><span>남은 동네</span><b>${before}</b><small>/ ${N}곳</small><div class="fq-bar"><i style="width:${before / N * 100}%"></i></div></div>
        <h2 class="rc-q">${q.icon} ${q.q}</h2><p class="rc-sub">${q.sub}</p>
        <div class="rc-opts fq-opts">${q.opts.map(([label, rule], k) => {
          const after = rule ? leftCount(q, rule) : before, cut = before - after;
          return `<button data-k="${k}" class="${fa[q.id] === k ? 'on' : ''}" ${rule && !after ? 'disabled' : ''}>${label}
            <small>${!rule ? '빼지 않아요' : !after ? '남는 동네가 없어요' : `${cut}곳 빠져요`}</small></button>`;
        }).join('')}</div>${back}`;
      rcBox.querySelectorAll('.fq-opts button').forEach(btn => btn.onclick = () => { fa[q.id] = +btn.dataset.k; next(); });
    }
    const bk = rcBox.querySelector('.rc-back'); if (bk) bk.onclick = () => { step--; ask(); };
  }
  const next = () => { step++; step < seq.length ? ask() : result(); };

  /* ---------- 결과 ---------- */
  function result() {
    let code = '', w = { total: 1 };
    if (mode === 'full') {
      code = Object.keys(AX).map(ax => { const [x, y] = AX[ax]; return pick.filter(p => p === x).length >= pick.filter(p => p === y).length ? x : y; }).join('');
      w = {}; [...code].forEach(c => Object.entries(WEIGHT[c]).forEach(([k, v]) => w[k] = (w[k] || 0) + v));
    }
    const wsum = Object.values(w).reduce((a, b) => a + b, 0);
    const out = DONGS.map(d => ({ d, why: reasonsOf(d) })).filter(x => x.why.length);
    const pool = DONGS.filter(d => !reasonsOf(d).length);
    const scored = (pool.length ? pool : DONGS).map(d => ({ d, fit: Object.entries(w).reduce((a, [k, v]) => a + v * d.s[k], 0) / wsum }))
      .sort((a, b) => b.fit - a.fit).slice(0, 5);
    const top = scored[0].fit;
    const wk = Object.keys(w).sort((a, b) => w[b] - w[a]);
    const chips = d => wk.filter(k => d.pct[k] <= 30).map(k => `${TH[k].short} ${d.grade[k]}`).slice(0, 3);
    // 걸러진 이유별 개수 (한 동네가 여러 이유로 걸릴 수 있음)
    const byWhy = FQ.map(q => [q.icon, q.why, out.filter(x => x.why.includes(q.why)).length]).filter(x => x[2]);

    rcBox.innerHTML = `<p class="rc-step">결과</p>
      ${code ? `<div class="mb-result"><small>나의 동네 MBTI</small><b class="mb-code">${code}</b><h2>${nameOf(code)}</h2>
        <ul class="mb-axes">${[...code].map(c => `<li><b>${c}</b>${DESC[c]}</li>`).join('')}</ul></div>` : ''}
      <div class="fq-sum"><b>${N}곳</b> 중 안 맞는 <b class="cut">${out.length}곳</b>을 빼고 <b>${pool.length}곳</b>이 남았어요</div>
      <h3 class="rp-h">🏡 ${code ? `${nameOf(code)}에게` : '남은 동네 중'} 잘 맞는 동네 TOP 5</h3>
      <p class="rc-sub">${pool.length ? (code ? '내 유형이 중요하게 보는 점수로 순위를 매겼어요.' : '종합 안심점수 높은 순이에요. 성향 질문까지 하면 더 잘 맞게 골라 줘요.') : '조건을 다 맞추는 동네가 없어서 서울 전체에서 골랐어요.'}</p>
      <ol class="rc-list">${scored.map(({ d, fit }, i) => `<li>
        <span class="no">${i + 1}</span>
        <div><a href="${dongUrl(d)}" class="dl"><b>${esc(d.dong)}</b></a> <small>${d.gu}</small>
          <p>${chips(d).map(r => `<span class="chip">${r}</span>`).join('') || `<span class="chip">${TH[d.best].short} 강점</span>`}<span class="chip gray">월세 ${d.m.monthly}만원</span></p></div>
        <em>${Math.round(fit / top * 98)}%<small>잘 맞아요</small></em>
        <a class="cmp-mini" href="${cmpUrl(d, scored[i === 0 ? 1 : 0].d)}">비교</a></li>`).join('')}</ol>
      ${out.length ? `<details class="fq-out"><summary>🚫 걸러진 동네 ${out.length}곳 보기</summary>
        <p class="fq-why">${byWhy.map(([ic, why, c]) => `<span class="chip">${ic} ${why} ${c}곳</span>`).join('')}</p>
        <ul>${out.slice(0, 60).map(({ d, why }) => `<li><a href="${dongUrl(d)}">${esc(d.dong)}</a> <small>${d.gu}</small> <em>${why.join(' · ')}</em></li>`).join('')}</ul>
        ${out.length > 60 ? `<p class="rc-sub">… 외 ${out.length - 60}곳</p>` : ''}</details>` : ''}
      <div class="rc-end"><button class="dr-btn" id="rcAgain">↺ 처음부터</button><button class="dr-btn" id="rcFilter">🚫 거르기 조건 바꾸기</button>
        ${code ? '<button class="dr-btn" id="rcShare">🔗 결과 공유</button>' : '<button class="dr-btn main" id="rcFull">🧩 성향 질문도 하기</button>'}</div>
      <p class="dr-note">답은 어디에도 저장하지 않아요. 거르기 기준과 점수는 화면 구성용 예시 데이터예요.</p>`;
    byId('rcAgain').onclick = () => start(mode);
    byId('rcFilter').onclick = () => { step = seq.findIndex(([k]) => k === 'f'); ask(); };   // 1단계 답은 그대로 두고 2단계로
    if (byId('rcShare')) byId('rcShare').onclick = () => navigator.clipboard?.writeText(`나의 동네 MBTI는 ${code} ${nameOf(code)}! ${location.origin}${URLS.match}`).then(() => alert('결과를 복사했어요.'));
    if (byId('rcFull')) byId('rcFull').onclick = () => start('full');
  }

  byId('rcStart').onclick = () => start('full');
  byId('rcFilterStart').onclick = () => start('filter');
  if (new URLSearchParams(location.search).get('start') === 'filter') start('filter');   // 메뉴 '안 맞는 동네 거르기'로 들어온 경우
}
})();
