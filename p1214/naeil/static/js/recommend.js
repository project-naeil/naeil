/* =====================================================================
   내일의 집 - [🎯 동네궁합테스트] static/js/recommend.js
   ---------------------------------------------------------------------
   동네궁합테스트 (recommend/templates/match.html)   : 질문지
   결과 · 미리보기 (recommend/templates/result.html) : 결과 + 자취생활 미리보기
   ※ data.js → naeil.js 다음에 불러와야 함 (전국 동 점수 + 나의 하루 질문 · 출근 시간 계산)
   ---------------------------------------------------------------------
   [수정 2026-12] 예전 질문지(성향 8 + 이건 싫어요 7)는 그대로 두고, 맨 앞에 '나의 하루' 6문항을 넣음
     1단계 나의 하루 6개      → 생활 프로필 (출근지 · 도착 시각 · 수단 · 늦은 귀가 · 재택 · 취미)
     2단계 성향 질문 8개       → 동네 MBTI 16유형 (질문은 static/js/naeil.js 의 MB_QS)
     3단계 '이건 싫어요' 7개   → 안 맞는 동네를 빼고 남은 동네만 (FQ, 예전 그대로)
     끝나면 답을 Store(브라우저)에 저장하고 결과 페이지로 이동 → 맞춤매물 · 매물 상세의 출근 시간 · 교통비에도 쓰임
   [수정 2026-12 · 3차] 나의 하루가 7문항으로 (맨 앞 '직장인 / 대학생' → 회사 ↔ 학교, 야근 ↔ 수업 · 알바로 질문이 바뀜)
     답한 회사 · 학교가 있는 지역(서울 · 부산 · 대구 · 대전)의 동네만 비교함
     테스트를 끝내도 기준점 설정에서 고친 값(prof)은 그대로 씀
   [수정 2026-12-24] PDF '생활 취향으로 시작하는 추천' 에 맞춤 : 집 구하기 질문 6개(naeil.js 의 TASTE) + 포기하기 힘든 조건(FQ, 데이터가 있는 것만)
     나의 하루 7문항(회사 · 학교 · 시각 · 수단)은 '생활맞춤 > 기준점 설정' 으로 옮겨서 두 번 묻지 않음
     '조건만 고르기' = 집 구하기 질문을 건너뛰고 조건만
   ★ 수정 포인트
     - 집 구하기 질문 · 사진 : naeil.js 의 TASTE
     - 거르기 질문 · 기준  : FQ  (예전 그대로)
     - 유형별 크게 볼 점수 : WEIGHT (예전 그대로) + 생활패턴 가중치 LIFE_W
     - 추천 개수           : TOP_N
===================================================================== */
(() => {
if (!window.DR || !window.NE) return;
const { byId, esc, TH } = window.DR;
const NE = window.NE;
const TOP_N = 5;

/* ---------- 3단계 : 안 맞는 동네 거르기 (예전 그대로) ---------- */
const ALL_FQ = [
  { id: 'night', on: d => d.pct.safe, icon: '🌙', why: '밤길 불안', q: '혼자 귀가하기 불안한 동네는 추천에서 뺄까요?', sub: 'CCTV · 지구대로 본 안심 귀가 점수가 전국 하위 30%인 곳',
    opts: [['네, 빼 주세요', d => d.pct.safe > 70], ['상관없어요', null]] },
  { id: 'subway', on: d => d.m.subway != null, icon: '🚇', why: '역이 멀어요', q: '집에서 지하철역까지 몇 분까지 걸을 수 있나요?', sub: '동네 중심에서 가장 가까운 역까지 (걸음 1분 = 80m)',
    opts: [['10분 넘으면 빼기', d => d.m.subway > 800], ['15분 넘으면 빼기', d => d.m.subway > 1200], ['상관없어요', null]] },
  { id: 'rent', on: d => d.m.monthly != null, icon: '💸', why: '예산 초과', q: '보증금을 빼고, 월세는 얼마까지 낼 수 있나요?', sub: '최근 1년 실거래 월세 중간값(60㎡ 이하)이 예산보다 비싼 동네를 빼요',
    opts: [['50만원까지', d => d.m.monthly > 50], ['60만원까지', d => d.m.monthly > 60], ['70만원까지', d => d.m.monthly > 70], ['상관없어요', null]] },
  { id: 'loud', on: d => d.pct.conv, icon: '🍻', why: '시끄러운 번화가', q: '밤늦게까지 북적이는 번화가에서 살아도 괜찮나요?', sub: '편의점 · 카페가 가장 몰린 전국 상위 10% 동네',
    opts: [['아니요, 빼 주세요', d => d.pct.conv <= 10], ['상관없어요', null]] },
  { id: 'conv', on: d => d.pct.conv, icon: '🏪', why: '편의시설 부족', q: '편의점 · 카페 · 세탁소가 적은 동네는 뺄까요?', sub: '생활 편의 점수가 전국 하위 25%인 곳',
    opts: [['네, 빼 주세요', d => d.pct.conv > 75], ['상관없어요', null]] },
  { id: 'green', on: d => d.pct.green, icon: '🌳', why: '공원 부족', q: '공원 · 산책길이 가까이 있어야 하나요?', sub: '숲세권 점수가 전국 하위 25%인 곳',
    opts: [['네, 빼 주세요', d => d.pct.green > 75], ['상관없어요', null]] },
  { id: 'pet', on: d => d.pct.pet, icon: '🐾', why: '반려동물 여건', q: '동물병원 · 펫샵이 적은 동네는 뺄까요?', sub: '동물병원 · 산책 여건이 전국 하위 25%인 곳을 빼요',
    opts: [['네, 빼 주세요', d => d.pct.pet > 75], ['상관없어요', null]] },
];
const FQ = ALL_FQ.filter(q => window.DR.DONGS.some(q.on));   // 데이터가 있는 조건만 물어봄
const ruleOf = (q, i) => (i == null ? null : q.opts[i][1]);
const reasonsOf = (d, f, except) => FQ.filter(q => q.id !== except && ruleOf(q, f[q.id]) && ruleOf(q, f[q.id])(d)).map(q => q.why);

/* ---------- 점수 가중치 · 생활만족도 계산 : 생활맞춤 페이지도 같이 써서 static/js/naeil.js 로 옮김 ---------- */
const { WEIGHT, LBL, weightsOf, scoreOf } = NE;
const grade = s => s >= 75 ? '아주 잘 맞아요' : s >= 62 ? '잘 맞아요' : s >= 50 ? '보통이에요' : '신중히 보세요';

/* =====================================================================
   1. 질문지 (match.html)
===================================================================== */
const rcBox = byId('rcBox');
if (rcBox) {
  let mode = 'full', step = 0, a = {};
  const seqOf = m => [...(m === 'full' ? NE.TASTE.map((_, i) => ['t', i]) : []), ...FQ.map((_, i) => ['f', i])];

  function start(m, keep) {
    mode = m; step = 0;
    a = keep ? JSON.parse(JSON.stringify(keep)) : { taste: [], f: {} };
    if (keep) step = seqOf(m).findIndex(([k]) => k === 'f');   // 거르기 조건만 다시
    byId('rcIntro').hidden = true; rcBox.hidden = false; ask();
  }
  function ask() {
    const seq = seqOf(mode), [kind, i] = seq[step];
    const prog = `<div class="rc-prog"><i style="width:${step / seq.length * 100}%"></i></div>`;
    const back = step ? '<button class="rc-back">‹ 이전 질문</button>' : '';
    let head, title, sub = '', opts;
    const me = NE.profile().p, region = `${NE.W(me.place).n} 60분 안`, pool = NE.around(me);   // 생활맞춤에서 고른 회사 · 학교에서 60분 안 동네 (전국)
    if (kind === 't') {
      const q = NE.TASTE[i];
      const st = me.who === 'student';
      head = `나의 집 구하기 스타일 <small>${i + 1}/${NE.TASTE.length}</small>`; title = NE.say(q.q, st);
      opts = q.opts.map(([t, img], k) => `<button data-k="${k}" class="${a.taste[i] === k ? 'on' : ''}"><img src="${URLS.img}${img}.webp" alt="" width="442" height="246"><span>${NE.say(t, st)}</span></button>`.replace(/<img src="[^"]*\/\.webp"[^>]*>/, ''));
    } else {
      const q = FQ[i], before = pool.filter(d => !reasonsOf(d, a.f, q.id).length).length;
      head = `포기하기 힘든 조건 <small>${i + 1}/${FQ.length}</small>`; title = q.q;
      sub = `${q.sub} · ${region} 동네 중 남은 곳 <b>${before}</b> / ${pool.length}곳`;
      opts = q.opts.map(([t, rule], k) => {
        const after = rule ? pool.filter(d => !reasonsOf(d, a.f, q.id).length && !rule(d)).length : before;
        return `<button data-k="${k}" class="${a.f[q.id] === k ? 'on' : ''}" ${rule && !after ? 'disabled' : ''}>${t}<small>${!rule ? '빼지 않아요' : !after ? '남는 동네가 없어요' : `${before - after}곳 빠져요`}</small></button>`;
      });
    }
    rcBox.innerHTML = `${prog}<p class="rc-step">${head}</p><h2 class="rc-q" tabindex="-1">${title}</h2>${sub ? `<p class="rc-sub">${sub}</p>` : ''}<div class="rc-opts${kind === 't' && NE.TASTE[i].opts[0][1] ? ' pics' : ''}">${opts.join('')}</div>${back}`;
    rcBox.querySelector('.rc-q').focus({ preventScroll: true });
    rcBox.querySelectorAll('.rc-opts button').forEach(btn => btn.onclick = () => {
      const k = +btn.dataset.k;
      if (kind === 't') a.taste[i] = k; else a.f[FQ[i].id] = k;
      step++;
      if (step < seq.length) return ask();
      Store.update(s => { s.ans = { ...a, mode2: mode }; });   // 답 저장 → 결과 페이지 (이동 조건 prof 는 그대로 둠)
      location.href = URLS.result;
    });
    const bk = rcBox.querySelector('.rc-back'); if (bk) bk.onclick = () => { step--; ask(); };
  }

  byId('rcStart').onclick = () => start('full');
  byId('rcFilterStart').onclick = () => start('filter'); byId('rcFilterStart').hidden = !FQ.length;
  const q = new URLSearchParams(location.search), saved = Store.get().ans;
  if (q.get('start') === 'filter' && FQ.length) start('filter');
  else if (q.get('step') === 'filter' && FQ.length && saved && saved.taste) start(saved.mode2 || 'full', saved);   // 결과에서 '거르기 조건 바꾸기'
}

/* =====================================================================
   2. 결과 · 자취생활 미리보기 (result.html)
===================================================================== */
const rsBox = byId('rsBox');
if (rsBox) {
  const { p, ans, sample, noTest } = NE.profile();
  const FULL_SIDO = { 서울: '서울특별시', 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 광주: '전남광주통합특별시', 대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시', 경기: '경기도', 강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도', 전남: '전남광주통합특별시', 경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도' };   // 청약 자료의 시도 이름
  const w = weightsOf(p), f = ans.f || {};
  const region = `${NE.W(p.place).n}에서 60분 안`, DONGS = NE.around(p), N = DONGS.length, go = NE.goWord(p), st = p.who === 'student';
  const out = DONGS.map(d => ({ d, why: reasonsOf(d, f) })).filter(x => x.why.length);
  const pool = DONGS.filter(d => !reasonsOf(d, f).length);
  const ranked = (pool.length ? pool : DONGS).map(d => ({ d, ...scoreOf(d, p, w) })).sort(NE.byBest);
  const top = ranked.slice(0, TOP_N);
  const want = new URLSearchParams(location.search).get('dong');   // 매물 상세의 '이 동네 미리보기'
  const wantD = want && window.DR.DONGS.find(d => d.id === want);
  let pick = want ? (top.find(x => x.d.id === want) || ranked.find(x => x.d.id === want) || (wantD && { d: wantD, ...scoreOf(wantD, p, w) })) || top[0] : top[0];
  const ks = Object.keys(w).filter(k => pick && pick.sc[k] != null).sort((x, y) => w[y] - w[x]);   // 점수가 있는 항목만
  const hm = (t, add) => { const [h, m] = t.split(':').map(Number), v = (h * 60 + m + add + 1440) % 1440; return `${String(Math.floor(v / 60)).padStart(2, '0')}:${String(v % 60).padStart(2, '0')}`; };

  // AI 생활분석 (지금은 규칙으로 만든 문장 · 실제 서비스에서는 이 숫자를 LLM 에 넘겨서 문장만 만들게 하기)
  function ai(x) {
    const best = ks.reduce((b, k) => x.sc[k] * w[k] > x.sc[b] * w[b] ? k : b, ks[0]), worst = ks.reduce((b, k) => x.sc[k] < x.sc[b] ? k : b, ks[0]);
    const tips = { c: `${go} 시간대를 10분 앞당기면 덜 붐비고 여유가 생겨요.`, safe: '밤에는 큰길 위주로 다니고, 계약 전 저녁에 귀갓길을 직접 걸어 보세요.', conv: '대형마트는 온라인 배송을 같이 쓰면 생활 편의를 보완할 수 있어요.', afford: '관리비 포함 항목을 꼼꼼히 비교하면 실제 생활비를 줄일 수 있어요.', beauty: '퇴근길 동선에 있는 동네의 미용실 · 네일샵을 같이 찾아보세요.', wellness: '근처 구민체육센터 프로그램을 찾아보면 자기관리 점수를 채울 수 있어요.', green: '가까운 한강이나 근린공원 산책길을 지도에서 미리 찾아 두세요.', pet: '동물병원 위치를 미리 저장해 두면 급할 때 든든해요.', total: '동네 성적표에서 약한 테마를 한 번 더 확인해 보세요.' };
    const why = ((p.taste || []).length ? `밤길 질문에서 '${NE.say(NE.TASTE[0].opts[p.taste[0]][0], st)}' 답을 골라서 그 점수를 크게 봤어요. ` : '') + (st ? '대학생이라 가성비를 조금 더 크게 봤고, ' : '') + (p.code ? `${NE.nameOf(p.code)} 유형이라 ${[...p.code].flatMap(c => Object.keys(WEIGHT[c])).map(k => LBL[k]).filter((v, i, s) => s.indexOf(v) === i).join(', ')} 비중을 높였고, ` : '') + (p.late === '3' ? '늦은 귀가가 잦아서 안심 귀가도 크게 봤어요. ' : p.remote >= 3 ? '재택이 많아서 슬세권을 크게 봤어요. ' : '');
    const alt = top.find(o => o.d !== x.d && ((x.cost !== null && o.cost !== null && o.cost < x.cost - 3) || o.t < x.t - 5));
    return `${why}${esc(x.d.dong)}은(는) ${LBL[best]} 점수가 ${x.sc[best]}점으로 특히 잘 맞아요. 다만 ${LBL[worst]}은(는) ${x.sc[worst]}점으로 상대적으로 낮아요. ${tips[worst]}${alt ? ` 비슷한 만족도로 ${alt.cost !== null && alt.cost < x.cost - 3 ? '생활비를 줄이고' : go + '을 줄이고'} 싶다면 ${esc(alt.d.dong)}도 같이 비교해 보세요.` : ''}`;
  }

  function draw() {
    const x = pick, d = x.d, lc = NE.allHomes().filter(l => l.d === d).length, sw = d.m.subway == null ? null : NE.walkMin(d.m.subway), mg = NE.margin(NE.coordOf(d), p);
    rsBox.innerHTML = `
    ${noTest ? `<div class="rs-sample">아직 테스트를 하지 않아서 <b>예시 답변</b>으로 보여 드려요. <a href="${URLS.match}">테스트 하러 가기</a></div>` : sample ? `<div class="rs-sample">이동 시간은 예시 조건(강남 출근)으로 계산했어요. <a href="${URLS.cbase}">내 회사 · 학교 정하기</a></div>` : ''}
    <p class="rs-prof">${NE.profLine(p)} · ${st ? '밤 10시 넘은 귀가' : '야근'} ${{ 0: '거의 없음', 1: '주 1~2회', 3: '주 3회 이상' }[p.late]}${p.hobby.length ? ` · 쉬는 날 ${p.hobby.map(k => NE.HOB[k]).join(', ')}` : ''}</p>
    ${(p.taste || []).length ? `<ul class="rs-taste">${p.taste.map((k, i) => [NE.TASTE[i].opts[k], i]).filter(([t]) => t && t[1]).map(([t]) => `<li><img src="${URLS.img}${t[1]}.webp" alt="" width="442" height="246"><span>${NE.say(t[0], p.who === 'student')}</span></li>`).join('')}</ul>` : ''}
    ${p.code ? `<div class="mb-result"><small>나의 동네 MBTI</small><b class="mb-code">${p.code}</b><h2>${NE.nameOf(p.code)}</h2>
      <ul class="mb-axes">${[...p.code].map(c => `<li><b>${c}</b>${NE.DESC[c]}</li>`).join('')}</ul></div>` : ''}
    <div class="fq-sum">${region} 동네 <b>${N}곳</b> 중 안 맞는 <b class="cut">${out.length}곳</b>을 빼고 <b>${pool.length}곳</b>이 남았어요${pool.length ? '' : ` · 조건을 다 맞추는 동네가 없어서 ${region} 전체에서 골랐어요`}</div>
    <h3 class="rp-h">잘 맞는 동네 TOP ${top.length} <small>누르면 아래 미리보기가 바뀌어요</small></h3>
    <div class="rs-top">${top.map((o, i) => `<button class="${o.d === d ? 'on' : ''}" data-pick="${esc(o.d.id)}"><span class="no">${i + 1}</span><b>${esc(o.d.dong)}</b><small>${o.d.gk}</small><em>${o.tot}점 · ${grade(o.tot)}</em><span class="ne-mute">${o.cost === null ? '' : `한 달 약 ${Math.round(o.cost)}만 · `}${go} ${o.t}분</span></button>`).join('')}</div>

    <section class="ne-card rs-main">
      <div class="rs-head"><div class="dt-score ok"><b>${x.tot}</b><span>${grade(x.tot)}</span></div>
        <div><h2>${NE.sidoOf(d)} ${d.gu} ${esc(d.dong)}에 살면</h2><p class="ne-mute">${x.sc.c < 60 ? go + '은 조금 멀지만, ' : go + '도 무난하고, '}${p.late === '3' ? '밤늦게 귀가하는 생활패턴에 ' : ''}${d.s.safe >= 60 ? '안심 귀가가 든든한 동네예요' : '생활 편의도 함께 살펴보세요'}</p></div></div>
      <div class="ne-mets">
        <div><span>편도 ${go} (${NE.MODE[p.mode]})</span><b>약 ${x.t}분</b></div>
        <div><span>가까운 역</span><b>${sw === null ? '-' : `도보 약 ${sw}분`}</b></div>
        <div><span>${st ? '밤 11시 귀갓길' : '22시 퇴근 막차'}</span><b>${st ? (d.s.safe == null ? '-' : d.s.safe >= 60 ? '큰길 위주로 안전' : '골목 주의') : mg === null ? '-' : NE.mm(Math.max(0, mg)) + ' 여유'}</b></div>
        <div><span>한 달 생활비</span><b>${x.cost === null ? '-' : `약 ${Math.round(x.cost)}만`}</b></div>
      </div>
    </section>

    <div class="rs-two">
      <section class="ne-card"><h2>생활만족도 <small class="ne-mute">내 답변으로 정한 가중치</small></h2>
        ${ks.map(k => `<div class="rs-bar"><span>${LBL[k]} <i>${Math.round(w[k] / ks.reduce((a, q) => a + w[q], 0) * 100)}%</i></span><div><i style="width:${x.sc[k]}%"></i></div><b>${x.sc[k]}</b></div>`).join('')}
      </section>
      <section class="ne-card"><h2>나의 하루 미리보기</h2>
        <ol class="rs-tl">
          <li><b>${hm(p.time, -x.t - 5)}</b><span>집 출발${p.mode === 'pt' && sw !== null ? ` → 가까운 역까지 도보 약 ${sw}분` : ''}</span></li>
          <li><b>${hm(p.time, -5)}</b><span>${NE.W(p.place).n} 도착 · 여유 5분</span></li>
          <li><b>${p.late === '0' ? (st ? '18:00' : '19:30') : (st ? '23:00' : '22:40')}</b><span>${st ? '수업 · 알바 끝나고' : '퇴근 후'} 귀가${d.s.safe == null ? '' : ` · 안심 귀가 ${d.s.safe}점${d.pct.safe ? ` (전국 상위 ${d.pct.safe}%)` : ''}`}</span></li>
          ${p.hobby.length ? `<li><b>${p.late === '0' ? '20:30' : '주말'}</b><span>${p.hobby.map(k => NE.HOB[k]).join(' · ')}</span></li>` : ''}
        </ol>
      </section>
    </div>

    <section class="ne-card"><h2>AI 생활분석</h2><p>${ai(x)}</p><p class="ne-note">위 점수를 바탕으로 쓴 설명이에요 · 지금은 규칙으로 만든 문장이고, 실제 서비스에서는 LLM 이 같은 숫자로 문장만 씁니다</p></section>

    ${out.length ? `<details class="fq-out"><summary>🚫 걸러진 동네 ${out.length}곳 보기</summary>
      <ul>${out.slice(0, 60).map(o => `<li>${esc(o.d.dong)} <small>${o.d.gk}</small> <em>${o.why.join(' · ')}</em></li>`).join('')}</ul>${out.length > 60 ? `<p class="rc-sub">… 외 ${out.length - 60}곳</p>` : ''}</details>` : ''}

    ${(p.taste || [])[NE.APPLY_Q] === 0 ? `<section class="ne-card rs-apply"><div><h2>${NE.sidoOf(d)}에서 신청할 수 있는 청약도 보세요</h2><p class="ne-mute">행복주택 · 매입임대처럼 시세보다 낮은 월세로 들어가는 공공주택 공고예요</p></div><a class="ne-btn main" href="${URLS.apply}?sido=${encodeURIComponent(FULL_SIDO[NE.sidoOf(d)])}">청약주택 보기</a></section>` : ''}
    <div class="rc-end">
      <a class="dr-btn main" href="${URLS.listing}?sido=${encodeURIComponent(NE.sidoOf(d))}&gu=${encodeURIComponent(d.gu)}&dong=${encodeURIComponent(d.dong)}">${esc(d.dong)} 매물 보기${lc ? ` (${lc}개)` : ''}</a>
      <a class="dr-btn" href="${URLS.cvalue}">가성비 동네로 비교</a>
      <a class="dr-btn" href="${URLS.match}">↺ 처음부터</a>
      ${noTest ? '' : `<a class="dr-btn" href="${URLS.match}?step=filter">🚫 거르기 조건 바꾸기</a>`}
    </div>
    <p class="dr-note">답은 이 브라우저에만 저장돼요. 이동 시간은 직선거리로 추정한 값이에요.</p>`;
  }
  // 동네 점수가 하나도 없으면 : 고른 취향만 보여 주고 이동 시간으로 찾게 안내
  if (!ranked.some(x => x.tot !== null)) {
    rsBox.innerHTML = `${(p.taste || []).length && !noTest ? `<ul class="rs-taste">${p.taste.map((k, i) => [NE.TASTE[i].opts[k], i]).filter(([t]) => t && t[1]).map(([t]) => `<li><img src="${URLS.img}${t[1]}.webp" alt="" width="442" height="246"><span>${NE.say(t[0], p.who === 'student')}</span></li>`).join('')}</ul>` : ''}
      <div class="ne-card ne-empty"><h2>동네 점수를 준비하고 있어요</h2><p>${noTest ? '취향을 먼저 골라 두면' : '고른 취향은 저장해 뒀어요.'} 동네 데이터가 모이면 잘 맞는 동네와 하루를 미리 보여 드려요.</p><a class="ne-btn main" href="${URLS.cbase}">이동 시간으로 동네 찾기</a></div>`;
    return;
  }
  rsBox.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (!b) return; pick = top.find(o => o.d.id === b.dataset.pick); draw(); });
  draw();
}
})();
