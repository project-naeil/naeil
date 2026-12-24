/* =====================================================================
   내일의 집 - [⚖️ 비교] static/js/compare.js
   ---------------------------------------------------------------------
   처음 naeil 프로젝트 static/js/find.js('5 · 6 · 9') + static/js/rank.js('3 · 4') 를 옮겨 온 파일
     1. 동네 성적표   compare_dong_view.html   (id="rpBox")
     2. 동네 · 구 비교 compare_dong.html · compare_gu.html (id="cpResult")
     3. 구 상세       compare_gu_view.html     (id="gpBox")
     4. 테마별 1등 카드 compare_gu.html         (id="rkGrid")
     5. 테마 전체 순위 compare_theme.html       (id="trList")
   ※ static/js/data.js 다음에 불러와야 함 (동네 데이터 · 도우미 함수를 window.DR 에서 꺼내 씀)
   ※ 각 기능은 그 페이지에 해당 id 가 있을 때만 실행됨
   ---------------------------------------------------------------------
   이 파일의 기본 패턴 (모든 기능이 같은 모양)
     const box = byId('rpBox');          // 1) html 에서 빈 칸을 id 로 찾기 (soup.find(id='rpBox'))
     if (box) {                          // 2) 그 칸이 있는 페이지에서만 실행 (다른 페이지에서는 건너뜀)
       box.innerHTML = `<b>${글자}</b>`;  // 3) HTML 을 f-string 처럼 만들어서 칸에 넣기
       btn.onclick = () => { ... };      // 4) 버튼을 누르면 할 일 연결
     }
   ★ 화면 글자를 바꾸고 싶으면 : 백틱(`) 안의 한글을 그대로 고치면 돼요 (${ } 안은 계산되는 값이라 건드리지 않기)
   ★ 수정 포인트
     - 성적표 순서 · 섹션 빼기         : '1' 의 rpBox.innerHTML 안 <section> 단위로 지우거나 옮기기
     - 성적표 FAQ 질문 · 답            : '1' 의 faq 목록 ([질문, 답] 한 쌍씩)
     - 비교 '인기 비교' 조합           : '2' 의 POP (동네) · POP_GU (구)
     - 구 상세 히트맵 색 진하기        : '3' 의 shade(t.c, ...) 계산
     - 카드에 2등 · 3등 몇 명까지      : '4' 의 rest.slice(0, 2)
     - 순위 표 처음 몇 위까지 · 더 보기 : '5' 의 shown = 50 · shown += 50
===================================================================== */
(() => {
if (!window.DR) return;
const URLS = window.URLS || {};
// data.js 에서 필요한 것만 꺼내기 (파이썬 from data import ... 와 같은 역할)
const { byId, PARAM, esc, fmt, lim, enc, won, walk, josa, ready, EMPTY, hasM, SOURCES, THEMES, TH, SUBK, FAC, FULL: DONGS, N, RANKED, GCLS, badge, FAC_PCT, priceWord, ADVICE, GUS, GU_STAT,
        dongUrl, guUrl, themeUrl, cmpUrl, guCmpUrl, mapUrl, guKey, guOptions, oursTag, notice, shade } = window.DR;

const full = d => d && DONGS.includes(d) ? d : null, findDong = (gu, dong, sido) => DONGS.find(d => d.gu === gu && d.dong === dong && (!sido || d.sido === sido)), findId = id => full(window.DR.findId(id)), nameOf = d => `${d.gk} ${d.dong}`;   // 점수가 있는 동네에서만 찾음
// 동네 데이터가 아직 없으면 안내만 보여 줌 (DB 에 넣으면 저절로 나옴)
const wait = (el, text) => { if (el) el.innerHTML = EMPTY('동네 데이터를 준비하고 있어요', text, `<a class="dr-btn main" href="${URLS.cbase}">이동 시간으로 동네 찾기</a>`); };
if (!ready) {
  if (byId('rkGrid') || byId('cpResult')) return wait(document.querySelector('.sub-body .wrap'), '데이터가 모이면 안전 · 편의 · 시세를 나란히 비교할 수 있어요.');
  return wait(byId('rpBox') || byId('gpBox') || document.querySelector('.sub-body .wrap'), '데이터가 모이면 점수와 순위를 보여 드려요.');
}

/* =====================================================================
   1. 동네 성적표 (/compare/dong/view/?gu=관악구&dong=신림동)  → compare/templates/compare_dong_view.html
===================================================================== */
const rpBox = byId('rpBox');
if (rpBox) {
  // 주소 ?gu=관악구&dong=신림동 에서 동네 찾기 (없으면 신림동)   ≈ request.GET.get('gu')
  const d = findDong(PARAM.get('gu'), PARAM.get('dong'), PARAM.get('sido')) || (PARAM.get('dong') ? null : DONGS[0]);
  if (!d) return wait(rpBox, '이 동네는 아직 데이터가 없어요.');
  document.title = `${d.dong} 동네 성적표 | 내일의 집`;
  const st = GU_STAT[d.gk];
  const guRank = st.ds.slice().sort((a, b) => b.s.total - a.s.total);
  const near = guRank.filter(x => x !== d).sort((a, b) => Math.abs(a.rank.total - d.rank.total) - Math.abs(b.rank.total - d.rank.total)).slice(0, 3);
  const pctTxt = p => p <= 50 ? `상위 ${p}%` : `하위 ${100 - p + 1}%`;
  const b = TH[d.best], w = TH[d.worst];
  const facBars = FAC.map(([k, label, unit, icon]) => {
    const v = d.m[k], p = FAC_PCT[k](v), gap = v ? Math.round(Math.sqrt(d.m.area * 1e6 / v)) : 0;
    return { k, label, unit, icon, v, p, gap };
  }).sort((a, b) => a.p - b.p);
  const rents = [   // 값이 있는 것만
    ['전세 보증금 중간값', won(d.m.jeonse), priceWord('jeonse', d.m.jeonse)],
    ['월세 중간값', `${d.m.monthly}만원`, priceWord('monthly', d.m.monthly)],
    ['월세 보증금 평균', won(d.m.deposit), priceWord('deposit', d.m.deposit)],
    ['㎡당 월세 평균', `${d.m.perM2}만원`, priceWord('perM2', d.m.perM2)],
  ].filter((_, i) => hasM(['jeonse', 'monthly', 'deposit', 'perM2'][i]));
  // FAQ : [질문, 답] 한 쌍씩. 답 안의 ${ } 는 그 동네 숫자가 들어가는 자리
  const faq = [
    [`${d.dong}${josa(d.dong, '은', '는')} 살기 좋은 동네인가요?`, `종합 ${d.grade.total}등급으로 전국 ${fmt(N)}개 동 중 ${d.rank.total}위(${pctTxt(d.pct.total)})예요. 가장 강한 건 ${b.short}(${d.grade[b.k]}), 가장 약한 건 ${w.short}(${d.grade[w.k]})예요.`],
    ['밤길은 안전한가요?', `안심 귀가 ${d.rank.safe}위(${pctTxt(d.pct.safe)})예요. 동 안에 CCTV 약 ${fmt(d.m.cctv)}대가 있고${d.m.lamp != null ? `, 가로등 · 보안등은 약 ${fmt(d.m.lamp)}개예요. 가장 가까운` : ', 가장 가까운'} 지구대까지 약 ${fmt(d.m.policeDist)}m예요.`],
    ['출퇴근은 편한가요?', d.m.stations ? `동 안에 지하철역이 ${d.m.stations}개 있고, 출퇴근 ${d.rank.commute}위예요.` : `동 안에 지하철역이 없어요. 가장 가까운 역까지 약 ${fmt(d.m.subway)}m(걸어서 ${walk(d.m.subway)})예요.`],
    ['집값은 어느 정도인가요?', `전세 중간값 ${won(d.m.jeonse)}, 월세 중간값 ${d.m.monthly}만원으로 ${priceWord('monthly', d.m.monthly)}이에요.`],
  ].filter((_, i) => [true, hasM('cctv') && hasM('policeDist') && SUBK.includes('safe'), hasM('stations') && hasM('subway') && SUBK.includes('commute'), hasM('jeonse') && hasM('monthly')][i]);
  // ▼ 성적표 화면 전체 (HTML 을 글자로 적어 둔 것). <section> 하나가 화면의 상자 하나
  rpBox.innerHTML = `
  <div class="rp-head">
    <div>
      <p class="rp-loc"><a href="${guUrl(d.gk)}">${d.sido} › ${d.gu}</a></p>
      <h1>${esc(d.dong)} <small>동네 성적표</small></h1>
      <p class="rp-meta">${[hasM('area') && `면적 ${d.m.area}km²`, hasM('pop') && `인구 ${fmt(d.m.pop)}명`].filter(Boolean).join(' · ')}</p>
    </div>
    <div class="rp-btns">
      <a class="dr-btn" href="${cmpUrl(d)}">⚖️ 다른 동네와 비교</a>
      <a class="dr-btn" href="${mapUrl(d)}">🗺️ 지도 · 매물 보기</a>
      <button class="dr-btn" id="rpShare">🔗 공유하기</button>
    </div>
  </div>

  <div class="rp-card" id="rpCard">
    <div class="rp-badge">
      <div class="big-grade gr-${GCLS[d.grade.total]}">${d.grade.total}<small>${pctTxt(d.pct.total)}</small></div>
      <div>
        <p class="rp-nick">"${esc(d.nick)}"</p>
        <div class="rp-tags">${d.tags.map(x => `<span>#${x}</span>`).join('') || '<span>#평범하지만_무난한</span>'}</div>
        <p class="rp-rank">전국 ${fmt(N)}개 동 중 종합 <b>${d.rank.total}위</b> · ${d.gu} ${st.ds.length}개 동 중 <b>${guRank.indexOf(d) + 1}위</b></p>
      </div>
    </div>
    <h3 class="rp-h">📒 생활기록부</h3>
    <table class="dr-tbl rp-tbl"><thead><tr><th>테마</th><th>등급</th><th>순위</th><th>백분위</th><th class="bar-col">점수</th></tr></thead><tbody>
    ${SUBK.map(k => { const t = TH[k]; return `<tr><td><a href="${themeUrl(k)}" class="dl">${t.icon} ${t.short}</a>${oursTag(t)}</td><td>${badge(d.grade[k])}</td><td>${d.rank[k]}위</td><td>${pctTxt(d.pct[k])}</td>
      <td class="bar-col"><span class="sbar"><i style="width:${d.s[k]}%;background:${t.c}"></i></span><b>${d.s[k]}</b></td></tr>`; }).join('')}
    </tbody></table>
    <div class="rp-teacher"><b>👩‍🏫 선생님 한마디</b><p>${b.short} 성적이 전국 ${pctTxt(d.pct[b.k])}로 아주 뛰어나요. ${d.pct[w.k] > 50 ? `다만 ${w.short}${josa(w.short, '은', '는')} ${pctTxt(d.pct[w.k])}라서 아쉬워요. ${ADVICE[w.k]}` : '전체적으로 고르게 좋은 편이에요.'}</p></div>
  </div>
  <div class="rp-card-btns"><button class="dr-btn" id="rpCopy">📋 성적표 내용 복사</button><button class="dr-btn" id="rpImg">🖼️ 이미지로 저장</button></div>

  <div class="rp-grid">
    <section class="rp-sec">
      <h3 class="rp-h">🚶 걸어서 닿는 것들 <small>동 안 개수 · 전국 순위</small></h3>
      <ul class="fac-bars">${facBars.map(f => `<li><span class="fi">${f.icon}</span><span class="fl">${f.label}</span>
        <span class="fb"><i style="width:${Math.max(4, 101 - f.p)}%"></i></span>
        <b>${fmt(f.v)}${f.unit}</b><em class="${f.p <= 10 ? 'hot' : ''}">상위 ${f.p}%</em>
        <small class="fg">${f.v ? `${f.gap}m마다 하나 · 걸어서 ${walk(f.gap)}` : '없음'}</small></li>`).join('')}</ul>
      <p class="dr-note">막대가 길수록 전국에서 많은 편이에요. 간격은 √(면적 ÷ 개수)로 어림한 값이에요.</p>
    </section>
    <section class="rp-sec">
      <h3 class="rp-h">🏠 집값 <small>전월세 실거래 기준</small></h3>
      <ul class="rent-list">${!rents.length ? '<li><span>시세 데이터를 준비하고 있어요</span></li>' : rents.map(([a, v, wd]) => `<li><span>${a}</span><b>${v}</b><em class="${wd.includes('저렴') ? 'cheap' : wd.includes('비싼') ? 'exp' : ''}">${wd}</em></li>`).join('')}</ul>
      <p class="dr-note">아파트 · 오피스텔 · 빌라 · 다가구 전체 기준</p>
      <h3 class="rp-h" style="margin-top:22px">🔎 매물 찾아보기</h3>
      <div class="rp-links"><a href="https://www.zigbang.com" target="_blank" rel="noopener">직방</a><a href="https://land.naver.com" target="_blank" rel="noopener">네이버 부동산</a><a href="https://www.dabangapp.com" target="_blank" rel="noopener">다방</a><a href="https://www.iros.go.kr" target="_blank" rel="noopener">인터넷등기소</a></div>
    </section>
  </div>

  <section class="rp-sec">
    <h3 class="rp-h">🤔 같이 고민하는 동네 <small>${d.gu}에서 종합 순위가 비슷한 곳</small></h3>
    <div class="near-grid">${near.map(x => `<div class="near"><a href="${dongUrl(x)}"><b>${esc(x.dong)}</b>${badge(x.grade.total)}<small>종합 ${x.rank.total}위 · ${esc(x.nick)}</small></a>
      <a class="cmp-mini" href="${cmpUrl(d, x)}">${esc(d.dong)} vs ${esc(x.dong)} 비교 ›</a></div>`).join('')}</div>
  </section>

  <section class="rp-sec">
    <h3 class="rp-h">💬 자주 묻는 질문</h3>
    ${faq.map(([q, a]) => `<details class="faq"><summary>${q}</summary><p>${a}</p></details>`).join('')}
  </section>
  <p class="rp-mbti">나랑 맞는 동네 유형이 궁금하다면? <a href="${URLS.match}">동네궁합 해 보기 ›</a></p>
  ${notice}`;

  byId('rpShare').onclick = () => navigator.clipboard?.writeText(location.href).then(() => alert('주소를 복사했어요.'), () => prompt('주소를 복사하세요', location.href));
  byId('rpCopy').onclick = () => {
    const text = `[${nameOf(d)} 동네 성적표]\n종합 ${d.grade.total} (${pctTxt(d.pct.total)}) · "${d.nick}"\n` + SUBK.map(k => `${TH[k].short} ${d.grade[k]} (${d.rank[k]}위)`).join('\n') + `\n${location.href}`;
    navigator.clipboard?.writeText(text).then(() => alert('성적표 내용을 복사했어요.'));
  };
  // 이미지 저장 : html2canvas 를 그때 불러옴 (인터넷 필요)
  byId('rpImg').onclick = () => {
    const run = () => html2canvas(byId('rpCard'), { backgroundColor: '#ffffff', scale: 2 }).then(cv => {
      const a = document.createElement('a'); a.download = `${d.dong}_성적표.png`; a.href = cv.toDataURL(); a.click();
    });
    if (window.html2canvas) return run();
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js';
    s.onload = run; s.onerror = () => alert('이미지 저장 도구를 불러오지 못했어요. 인터넷 연결을 확인해 주세요.');
    document.head.appendChild(s);
  };
}

/* =====================================================================
   2. 비교 : 동별비교 (/compare/dong/?a=관악구 신림동&b=마포구 서교동) · 구별비교 (/compare/gu/?a=관악구&b=마포구)
      → compare_dong.html (data-mode="dong") · compare_gu.html (data-mode="gu")
      [수정] 처음엔 한 페이지에서 '동네 비교 / 구 비교' 버튼으로 바꿨는데, 메뉴가 둘로 나뉘어서 페이지마다 모드를 고정함
===================================================================== */
const cpBox = byId('cpResult');
if (cpBox) {
  let mode = cpBox.dataset.mode === 'gu' ? 'gu' : 'dong';   // html 의 <div id="cpResult" data-mode="gu"> 값
  // 인기 비교 버튼 : ['구 동', '구 동'] 한 쌍씩 (없는 동 이름은 자동으로 빠짐)
  const POP = [['관악구 신림동', '마포구 서교동'], ['송파구 잠실동', '성동구 성수동'], ['관악구 대학동', '동대문구 회기동'], ['강남구 역삼1동', '마포구 서교동'],
    ['영등포구 여의동', '용산구 한강로동'], ['마포구 연남동', '성동구 성수1가1동'], ['노원구 상계1동', '도봉구 창1동'],
    ['부산 해운대구 우1동', '부산 부산진구 부전1동'], ['대구 수성구 범어1동', '대구 달서구 상인1동'], ['대전 유성구 온천2동', '대전 서구 둔산1동'], ['광주 북구 용봉동', '광주 서구 치평동']].filter(([a, b]) => findId(a) && findId(b));
  const POP_GU = [['서울 관악구', '서울 동작구'], ['서울 마포구', '서울 성동구'], ['부산 해운대구', '부산 수영구'], ['대구 수성구', '대구 달서구'], ['대전 유성구', '대전 서구'], ['경기 성남시 분당구', '경기 수원시 영통구']].filter(p => p.every(g => GUS.includes(g)));
  const dl = byId('cpDongList');
  dl.innerHTML = DONGS.map(d => `<option value="${nameOf(d)}">`).join('');
  const guOpts = guOptions(GUS);
  byId('cpGuA').innerHTML = byId('cpGuB').innerHTML = guOpts;
  const inName = v => { const d = v && findId(v); return d ? nameOf(d) : v || ''; };   // 주소의 id → '시도 구 동'
  byId('cpA').value = inName(PARAM.get('a')) || nameOf(DONGS[0]);
  byId('cpB').value = inName(PARAM.get('b'));
  if (mode === 'gu') { byId('cpGuA').value = guKey(PARAM.get('a')) || GUS[0]; byId('cpGuB').value = guKey(PARAM.get('b')) || GUS[1] || GUS[0]; }

  function setMode(m) {
    mode = m;
    if (byId('cpMode')) byId('cpMode').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === m));   // 모드 버튼은 이제 없음 (있으면 동작)
    byId('cpDongPick').hidden = m !== 'dong'; byId('cpGuPick').hidden = m !== 'gu';
    byId('cpPopular').innerHTML = '<small>인기 비교</small>' + (m === 'dong' ? POP.map(([a, b]) => `<button data-a="${a}" data-b="${b}">${a.split(' ').pop()} vs ${b.split(' ').pop()}</button>`)
      : POP_GU.map(([a, b]) => `<button data-a="${a}" data-b="${b}">${a} vs ${b}</button>`)).join('');
    run();
  }
  if (byId('cpMode')) byId('cpMode').onclick = e => { const b = e.target.closest('button'); if (b) setMode(b.dataset.m); };
  byId('cpPopular').onclick = e => {
    const b = e.target.closest('button[data-a]'); if (!b) return;
    if (mode === 'dong') { byId('cpA').value = inName(b.dataset.a); byId('cpB').value = inName(b.dataset.b); } else { byId('cpGuA').value = b.dataset.a; byId('cpGuB').value = b.dataset.b; }
    run();
  };
  ['cpA', 'cpB', 'cpGuA', 'cpGuB'].forEach(id => byId(id).addEventListener('change', run));
  byId('cpSwap').onclick = () => {
    const [x, y] = mode === 'dong' ? ['cpA', 'cpB'] : ['cpGuA', 'cpGuB'];
    [byId(x).value, byId(y).value] = [byId(y).value, byId(x).value]; run();
  };

  // 두 동네(또는 구)를 읽어서 비교 화면을 다시 그리는 함수 (입력이 바뀔 때마다 실행)
  function run() {
    let A, B;
    if (mode === 'dong') {
      A = findId(byId('cpA').value.trim()); B = findId(byId('cpB').value.trim());
      if (!A || !B) { cpBox.innerHTML = '<p class="cp-empty">두 동네를 고르면 바로 비교해요. (예: 서울 관악구 신림동)</p>'; return; }
    } else {
      A = GU_STAT[byId('cpGuA').value]; B = GU_STAT[byId('cpGuB').value];
      if (!A || !B) { cpBox.innerHTML = '<p class="cp-empty">두 구를 고르면 바로 비교해요.</p>'; return; }
    }
    // 주소창도 고른 동네로 바꿔 둠 (새로고침 · 공유해도 같은 비교가 나오게). location.pathname = 지금 페이지 주소
    history.replaceState(null, '', `${location.pathname}?a=${enc(mode === 'dong' ? A.id : A.gu)}&b=${enc(mode === 'dong' ? B.id : B.gu)}`);
    const nameA = mode === 'dong' ? A.dong : A.gu, nameB = mode === 'dong' ? B.dong : B.gu;
    let winA = 0, winB = 0;
    const rows = SUBK.map(k => {
      const t = TH[k], a = A.s[k], b = B.s[k], win = a > b ? 'a' : b > a ? 'b' : '';
      if (win === 'a') winA++; if (win === 'b') winB++;
      return `<div class="cp-row ${win}"><span class="cp-a"><b>${a}</b>${mode === 'dong' ? badge(A.grade[k]) : ''}<i style="width:${a}%;background:${t.c}"></i></span>
        <span class="cp-t">${t.icon} ${t.short}</span>
        <span class="cp-b"><i style="width:${b}%;background:${t.c}"></i>${mode === 'dong' ? badge(B.grade[k]) : ''}<b>${b}</b></span></div>`;
    }).join('');
    const strong = (X, Y) => SUBK.filter(k => X.s[k] - Y.s[k] >= 5).map(k => TH[k].short);
    const sa = strong(A, B), sb = strong(B, A);
    const summary = `${nameA}${josa(nameA, '은', '는')} ${sa.length ? sa.slice(0, 3).join(' · ') + '에서' : '큰 차이 없이'}, ${nameB}${josa(nameB, '은', '는')} ${sb.length ? sb.slice(0, 3).join(' · ') + '에서' : '큰 차이 없이'} 앞서요.`;
    const facRows = mode === 'dong' ? FAC.map(([k, label, unit]) => {
      const a = A.m[k], b = B.m[k];
      return `<tr><td class="${a > b ? 'win' : ''}">${fmt(a)}${unit}</td><th>${label}</th><td class="${b > a ? 'win' : ''}">${fmt(b)}${unit}</td></tr>`;
    }).join('') : '';
    const mm = X => X.m;
    const rentRows = [['월세 중간값', x => `${mm(x).monthly}만원`, x => mm(x).monthly], ['전세 중간값', x => won(mm(x).jeonse), x => mm(x).jeonse]].filter((_, i) => hasM(['monthly', 'jeonse'][i]))
      .map(([n, f, v]) => `<tr><td class="${v(A) < v(B) ? 'win' : ''}">${f(A)}</td><th>${n}</th><td class="${v(B) < v(A) ? 'win' : ''}">${f(B)}</td></tr>`).join('');
    cpBox.innerHTML = `
      <div class="cp-top">
        <a class="cp-card ${winA > winB ? 'win' : ''}" href="${mode === 'dong' ? dongUrl(A) : guUrl(A.gu)}"><small>${mode === 'dong' ? A.gk : `${A.ds.length}개 동`}</small><b>${esc(nameA)}</b>
          ${mode === 'dong' ? `<span class="big-grade sm gr-${GCLS[A.grade.total]}">${A.grade.total}</span>` : ''}<em>종합 ${A.s.total}점</em></a>
        <div class="cp-vs"><b>${winA} : ${winB}</b><small>앞선 테마 수</small><button class="dr-btn" id="cpSwap2">⇄ 바꾸기</button></div>
        <a class="cp-card ${winB > winA ? 'win' : ''}" href="${mode === 'dong' ? dongUrl(B) : guUrl(B.gu)}"><small>${mode === 'dong' ? B.gk : `${B.ds.length}개 동`}</small><b>${esc(nameB)}</b>
          ${mode === 'dong' ? `<span class="big-grade sm gr-${GCLS[B.grade.total]}">${B.grade.total}</span>` : ''}<em>종합 ${B.s.total}점</em></a>
      </div>
      <p class="cp-sum">💡 ${summary}</p>
      <div class="cp-rows">${rows}</div>
      <div class="rp-grid">
        ${mode === 'dong' ? `<section class="rp-sec"><h3 class="rp-h">🚶 시설 수</h3><table class="cp-tbl">${facRows}</table></section>` : ''}
        ${rentRows ? `<section class="rp-sec"><h3 class="rp-h">🏠 시세 <small>쌀수록 초록</small></h3><table class="cp-tbl">${rentRows}</table></section>` : ''}
      </div>`;
    byId('cpSwap2').onclick = () => byId('cpSwap').click();
  }
  setMode(mode);
}

/* =====================================================================
   3. 구 상세 (/compare/gu/view/?name=마포구) : 구 테마 점수 · 동 히트맵 · 동 순위 · 테마별 1등 동
      → compare/templates/compare_gu_view.html
===================================================================== */
const gpBox = byId('gpBox');
if (gpBox) {
  const g = guKey(PARAM.get('name')) || GUS[0], st = GU_STAT[g], same = GUS.filter(x => x !== g && GU_STAT[x].sido === st.sido);   // same = 같은 시도의 다른 구
  document.title = `${g} 동네 순위 | 내일의 집`;
  let k = 'total';
  gpBox.innerHTML = `
    <div class="rp-head"><div><p class="rp-loc"><a href="${URLS.gu}">전국</a></p><h1>${g} <small>${st.ds.length}개 동</small></h1>
      <p class="rp-meta">종합 평균 ${st.s.total}점 · 전국 ${GUS.length}개 시·군·구 중 ${st.rank.total}위${st.m.monthly ? ` · 월세 중간값 평균 ${st.m.monthly}만원` : ''}</p></div>
      <div class="rp-btns"><a class="dr-btn" href="${guCmpUrl(g)}">⚖️ 다른 지역과 비교</a></div></div>
    <section class="rp-sec"><h3 class="rp-h">📊 테마별 점수 <small>동 평균 · 전국 시·군·구 순위</small></h3>
      <div class="gp-themes">${THEMES.map(t => `<a href="${themeUrl(t.k)}" style="--tc:${t.c};--tb:${t.bg}"><span>${t.icon} ${t.short}</span><b>${st.s[t.k]}</b><small>${st.rank[t.k]}위 / ${GUS.length}</small></a>`).join('')}</div></section>
    <section class="rp-sec"><h3 class="rp-h">🗺️ 동네 히트맵 <small>색이 진할수록 점수가 높아요</small></h3>
      <div class="chip-tabs" id="gpTabs">${THEMES.map(t => `<button data-k="${t.k}">${t.icon} ${t.short}</button>`).join('')}</div>
      <div class="heat" id="gpHeat"></div></section>
    <div class="rp-grid">
      <section class="rp-sec"><h3 class="rp-h">🏅 ${g} 동 순위 <small id="gpRankT"></small></h3><table class="dr-tbl" id="gpTbl"></table></section>
      <section class="rp-sec"><h3 class="rp-h">🥇 테마별 1등 동</h3><ul class="gp-best">${SUBK.map(x => {
        const d = st.ds.slice().sort((a, b) => b.s[x] - a.s[x])[0];
        return `<li><span>${TH[x].icon} ${TH[x].short}</span><a href="${dongUrl(d)}" class="dl">${esc(d.dong)}</a>${badge(d.grade[x])}<em>${TH[x].key(d)}</em></li>`;
      }).join('')}</ul></section>
    </div>
    ${same.length ? `<section class="rp-sec"><h3 class="rp-h">${st.sido} 다른 지역 둘러보기</h3><div class="gp-others">${same.map(x => `<a href="${guUrl(x)}">${x.slice(st.sido.length + 1)}</a>`).join('')}</div></section>` : ''}
    ${notice}`;
  function draw() {
    const t = TH[k], list = st.ds.slice().sort((a, b) => b.s[k] - a.s[k]);
    byId('gpTabs').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
    byId('gpHeat').innerHTML = st.ds.map(d => `<a href="${dongUrl(d)}" style="background:${shade(t.c, lim((d.s[k] - 20) / 70, .08, 1))};color:${d.s[k] > 58 ? '#fff' : 'var(--text)'}"><b>${esc(d.dong)}</b><small>${d.s[k]} · ${d.grade[k]}</small></a>`).join('');
    byId('gpRankT').textContent = t.short + ' 기준';
    byId('gpTbl').innerHTML = `<thead><tr><th>순위</th><th>동네</th><th>등급</th><th>점수</th><th>전국</th></tr></thead><tbody>${list.map((d, i) =>
      `<tr><td class="no">${i + 1}</td><td><a href="${dongUrl(d)}" class="dl">${esc(d.dong)}</a></td><td>${badge(d.grade[k])}</td><td><b>${d.s[k]}</b></td><td>${d.rank[k]}위</td></tr>`).join('')}</tbody>`;
  }
  byId('gpTabs').onclick = e => { const b = e.target.closest('button'); if (b) { k = b.dataset.k; draw(); } };
  draw();
}

/* =====================================================================
   4. 테마별 1등 동네 카드 9개 (1등 크게 · 2~3등 · 순위 전체 보기)  → compare_gu.html 아래쪽
      ← 처음 프로젝트 '안심순위'(/ranking/) 페이지
===================================================================== */
const rkGrid = byId('rkGrid');
if (rkGrid) {
  // THEMES 9개를 돌면서 카드 HTML 을 만들고 이어 붙이기 ([카드(t) for t in THEMES] 후 join)
  //   RANKED[t.k] = 그 테마 점수 높은 순 동네 목록 → [a, ...rest] 는 첫 번째(1등)와 나머지로 나누기 (a, *rest = 목록)
  rkGrid.innerHTML = THEMES.map(t => {
    const [a, ...rest] = RANKED[t.k];
    return `<div class="theme-card" style="--tc:${t.c};--tb:${t.bg}">
      <div class="tc-crit"><i>${t.icon}</i>${t.crit}${oursTag(t)}</div>
      <h3>${t.name}</h3>
      <a class="tc-first" href="${dongUrl(a)}">
        <small>1등</small>
        <div class="nm"><b>${esc(a.dong)}</b><span>${a.gk}</span><em>${t.key(a)}</em></div>
        <p>"${esc(a.nick)}"</p>
      </a>
      <ul class="tc-rest">${rest.slice(0, 2).map((d, i) => `<li><a href="${dongUrl(d)}"><span class="no">${i + 2}</span><b>${esc(d.dong)}</b><small>${d.gk}</small><span>${t.key(d)}</span></a></li>`).join('')}</ul>
      <a class="tc-all" href="${themeUrl(t.k)}">순위 전체 보기 ›</a>
    </div>`;
  }).join('');
}

/* =====================================================================
   5. 테마 전체 순위 (/compare/theme/?t=safe) : 1~3위 카드 + 4위부터 표 / 동 순위 · 구 순위 / 구 필터 / 50위씩 더 보기
      → compare/templates/compare_theme.html   ← 처음 프로젝트 /ranking/theme/
===================================================================== */
const trBox = byId('trList');
if (trBox) {
  const t = THEMES.find(x => x.k === PARAM.get('t')) || TH.total;
  // mode : 'dong'(동 순위) / 'gu'(구 순위),  guF : 고른 구 (빈 글자 = 전국, '부산' = 시도 전체, '부산 해운대구' = 그 구),  shown : 표에 보일 마지막 순위
  let mode = 'dong', guF = '', shown = 50;
  document.title = `${t.name} 순위 | 내일의 집`;
  byId('trTabs').innerHTML = THEMES.map(x => `<a href="${themeUrl(x.k)}" class="${x.k === t.k ? 'on' : ''}">${x.icon} ${x.short}</a>`).join('');
  byId('trHead').innerHTML = `<span class="eyebrow">${t.icon} ${t.short} 순위</span>
    <h1 class="dr-title">${t.name} ${oursTag(t)}</h1><p class="dr-desc">${t.desc}</p>
    <p class="dr-meta">전국 ${fmt(N)}개 행정동</p>`;
  byId('trGu').innerHTML = '<option value="">전국</option>' + [...new Set(GUS.map(g => GU_STAT[g].sido))].map(s => `<option value="${s}">${s} 전체</option>`).join('') + guOptions(GUS);
  byId('trGu').onchange = e => { guF = e.target.value; shown = 50; draw(); };
  byId('trMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; shown = 50; draw(); };
  byId('trMore').onclick = () => { shown += 50; draw(); };
  byId('trCrit').innerHTML = `<h3>📐 채점 기준</h3><ul class="w-list">${t.w.map(([n, w]) => `<li><span>${n}</span><i style="--w:${w * 2}%;--tc:${t.c}"></i><em>${w}%</em></li>`).join('')}</ul>
    <p>점수는 시설의 <b>수와 밀도</b>로 매겨요. 시설의 품질 · 소득 · 집값 상승률은 넣지 않았어요. 점수는 전국 평균이 50점이 되도록 맞췄어요.</p>
    <h3 style="margin-top:18px">📚 데이터 출처</h3><ul class="src-list">${SOURCES.map(s => `<li>${s}</li>`).join('')}</ul>`;
  // 지금 상태(mode · guF · shown)대로 표를 다시 그리기 → 버튼을 누를 때마다 값만 바꾸고 draw() 를 부름
  function draw() {
    byId('trMode').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    byId('trGu').disabled = mode === 'gu';
    if (mode === 'gu') {
      const list = [...GUS].sort((a, b) => GU_STAT[b].s[t.k] - GU_STAT[a].s[t.k]);
      byId('trTop').innerHTML = '';
      trBox.innerHTML = `<table class="dr-tbl"><thead><tr><th>순위</th><th>시·군·구</th><th>동 수</th><th>${t.short} A 이상</th><th>평균 점수</th></tr></thead><tbody>${list.map((g, i) => {
        const st = GU_STAT[g];
        return `<tr><td class="no">${i + 1}</td><td><a href="${guUrl(g)}" class="dl">${g}</a></td><td>${st.ds.length}</td><td>${st.ds.filter(d => d.pct[t.k] <= 10).length}곳</td><td><b>${st.s[t.k]}</b></td></tr>`;
      }).join('')}</tbody></table>`;
      byId('trMore').hidden = true;
      return;
    }
    const list = RANKED[t.k].filter(d => !guF || d.sido === guF || d.gk === guF);
    byId('trTop').innerHTML = list.slice(0, 3).map((d, i) => `<a class="podium p${i + 1}" href="${dongUrl(d)}" style="--tc:${t.c};--tb:${t.bg}">
      <span class="medal">${['🥇', '🥈', '🥉'][i]}</span><small>${guF ? `${guF} ${i + 1}위 · 전국 ` : ''}${d.rank[t.k]}위</small>
      <b>${esc(d.dong)}</b><span>${d.gk}</span><em>${d.s[t.k]}점</em><p>${t.key(d)} · ${esc(d.nick)}</p></a>`).join('');
    trBox.innerHTML = `<table class="dr-tbl"><thead><tr><th>순위</th><th>동네</th><th>등급</th><th>대표 수치</th><th>점수</th><th></th></tr></thead><tbody>${list.slice(3, shown).map((d, i) => `<tr>
      <td class="no">${guF ? i + 4 : d.rank[t.k]}</td><td><a href="${dongUrl(d)}" class="dl">${esc(d.dong)}</a> <small>${d.gk}</small><p class="one">${esc(d.nick)}</p></td>
      <td>${badge(d.grade[t.k])}</td><td>${t.key(d)}</td><td><b>${d.s[t.k]}</b></td><td><a class="cmp-mini" href="${cmpUrl(d)}">비교</a></td></tr>`).join('')}</tbody></table>`;
    byId('trMore').hidden = shown >= list.length;
    byId('trMore').textContent = `${Math.min(shown + 50, list.length)}위까지 보기`;
  }
  draw();
}
})();
