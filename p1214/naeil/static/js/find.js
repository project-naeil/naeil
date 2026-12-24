/* =====================================================================
   내일의 집 - [🏠 동네찾기] static/js/find.js
   ---------------------------------------------------------------------
   처음 naeil 프로젝트 코드를 옮겨 온 파일 (주석의 [수정] · [추가] 는 처음 프로젝트 때 기록)
         3. 동네커뮤니티 글 걸러 보기 ← script.js '5. 커뮤니티' + community.html <script> → find/templates/community.html
     4. 전국 동네 가이드          ← read.js '2-4' · '10. 가이드 기사'            → community.html · find/templates/guide.html
   ※ static/js/data.js 다음에 불러와야 함 (window.DR 을 씀)
   ※ 각 기능은 그 페이지에 해당 id 가 있을 때만 실행 → 다른 페이지에서는 그냥 건너뜀
   ※ 주소는 base.html 의 window.URLS 에서 꺼내 씀 (예: URLS.nearby = /find/api/nearby/)
===================================================================== */
const URLS = window.URLS || {};

/* =====================================================================
   3. 동네커뮤니티 : 분류 탭 + 구 · 동 · 키워드로 글 걸러 보기
===================================================================== */
(() => {
/* ===== 5. 커뮤니티 : 분류 탭 ===== */
const commTabs = document.querySelectorAll('#commTabs button');
if (commTabs.length) {
  const posts = document.querySelectorAll('#postList .post');
  commTabs.forEach(btn => btn.onclick = () => {
    commTabs.forEach(b => b.classList.toggle('on', b === btn));
    let n = 0;
    posts.forEach(p => {
      const show = btn.dataset.cat === 'all' || p.dataset.cat === btn.dataset.cat;
      p.style.display = show ? '' : 'none';
      if (show) p.querySelector('.no').textContent = ++n;
    });
    $('postEmpty').style.display = n ? 'none' : 'block';
  });
  if ($('writeBtn')) $('writeBtn').onclick = () => {
    $('writeHint').classList.add('show');
    setTimeout(() => $('writeHint').classList.remove('show'), 1800);
  };
}
})();

/* ===== 커뮤니티 : 구 · 동 · 카테고리 · 키워드로 글 걸러 보기 ===== */
addEventListener('load', () => {
  const GU = Object.entries(window.NATION_DONGS || {}).flatMap(([s, gus]) => Object.keys(gus).map(g => `${s} ${g}`));   // 전국 시·군·구 : '서울 관악구' (nation.js)
  const guKey = g => !g ? '' : GU.includes(g) ? g : GU.find(k => k.endsWith(' ' + g)) || '';                      // 시도가 없으면 처음 나오는 곳
  const posts = [...document.querySelectorAll('#postList .post')];
  if (!document.getElementById('postList')) return;   // 커뮤니티 페이지가 아니면 건너뜀 (글이 0개여도 구 목록 · 안내는 보여 줌)
  const empty = document.getElementById('postEmpty');
  const guSel = document.getElementById('guSel'), dongSel = document.getElementById('dongSel');

  // 글의 지역 : data-sido · data-gu · data-dong (community/models.py 의 Post)  → '서울 관악구' 로 맞춤
  posts.forEach(p => { p.dataset.gu = guKey(`${p.dataset.sido} ${p.dataset.gu}`.trim()) || guKey(p.dataset.gu); });

  const q = new URLSearchParams(location.search);   // /community/?gu=관악구&dong=신림동 으로도 열 수 있음
  let curGu = guKey(`${q.get('sido') || ''} ${q.get('gu') || ''}`.trim()) || guKey(q.get('gu')) || 'all', curDong = q.get('dong') || 'all', curKw = null;

  // 구 목록 채우기 (글 개수 같이 표시)
  guSel.innerHTML = '<option value="all">전국</option>' + Object.keys(window.NATION_DONGS || {}).map(s => `<optgroup label="${s}">${GU.filter(g => g.startsWith(s + ' ')).map(g => {
    const n = posts.filter(p => p.dataset.gu === g).length;
    return `<option value="${g}">${g}${n ? ` (${n})` : ''}</option>`;
  }).join('')}</optgroup>`).join('');
  guSel.value = curGu;

  // 동 목록 채우기 (선택한 구에 글이 있는 동만)
  function fillDong() {
    const dongs = [...new Set(posts.filter(p => p.dataset.gu === curGu).map(p => p.dataset.dong))];
    dongSel.innerHTML = '<option value="all">동 전체</option>' + dongs.map(d => `<option value="${d}">${d}</option>`).join('');
    dongSel.disabled = curGu === 'all';
    if (!dongs.includes(curDong)) curDong = 'all';
    dongSel.value = curDong;
  }
  const inArea = p => (curGu === 'all' || p.dataset.gu === curGu) && (curDong === 'all' || p.dataset.dong === curDong);

  // 글 걸러 보기 (구 · 동 + 카테고리 + 키워드)
  function apply() {
    const catBtn = document.querySelector('#commTabs button.on');
    const cat = catBtn ? catBtn.dataset.cat : 'all';
    let n = 0;
    posts.forEach(p => {
      const ok = inArea(p)
        && (cat === 'all' || p.dataset.cat === cat)
        && (!curKw || p.dataset.kw.split(',').includes(curKw));
      p.style.display = ok ? '' : 'none';
      if (ok) n++;
    });
    if (empty) empty.style.display = n ? 'none' : 'block';
    drawSum(); drawKw();
  }

  // 선택한 지역 요약 한 줄
  function drawSum() {
    const box = document.getElementById('dongSum');
    if (curGu === 'all') { box.style.display = 'none'; return; }
    const cnt = posts.filter(inArea).length;
    const name = curDong === 'all' ? curGu : `${curGu} ${curDong}`;
    box.style.display = '';
    const mapHref = curDong === 'all' ? `${URLS.listing}?q=${encodeURIComponent(curGu)}` : `${URLS.listing}?sido=${encodeURIComponent(curGu.split(' ')[0])}&gu=${encodeURIComponent(curGu.slice(curGu.indexOf(' ') + 1))}&dong=${encodeURIComponent(curDong)}`;   // 맞춤매물 지도로
    box.innerHTML = `<b>${name}</b> · 글 ${cnt}개 <a href="${mapHref}">지도에서 보기 ›</a>`;
  }

  // 인기 키워드 순위 (선택한 지역 기준)
  function drawKw() {
    const cnt = {};
    posts.filter(inArea).forEach(p => (p.dataset.kw || '').split(',').filter(Boolean).forEach(k => cnt[k] = (cnt[k] || 0) + 1));
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const list = document.getElementById('kwList');
    list.innerHTML = top.map(([k, c], i) =>
      `<li class="${k === curKw ? 'on' : ''}" data-kw="${k}"><span class="rk">${i + 1}</span>#${k}<small>${c}건</small></li>`
    ).join('') || '<li class="none">아직 이 지역 글이 없어요</li>';
    list.querySelectorAll('li[data-kw]').forEach(li => li.onclick = () => {
      curKw = curKw === li.dataset.kw ? null : li.dataset.kw;   // 한 번 더 누르면 해제
      apply();
    });
  }

  guSel.onchange = () => { curGu = guSel.value; curDong = 'all'; curKw = null; fillDong(); apply(); };
  dongSel.onchange = () => { curDong = dongSel.value; curKw = null; apply(); };
  // 기존 카테고리 탭(script.js)이 동작한 다음에 지역 · 키워드 조건도 같이 적용
  document.querySelectorAll('#commTabs button').forEach(b => b.addEventListener('click', () => setTimeout(apply, 0)));

  fillDong();
  apply();
});

/* =====================================================================
   4. 전국 동네 가이드 : 커뮤니티 아래 기사 카드 목록 + 기사 페이지 (/find/guide/?t=safe)
===================================================================== */
(() => {
if (!window.DR) return;
const { byId, PARAM, esc, fmt, josa, ready, EMPTY, hasM, TK, TH, N, RANKED, badge, dongUrl, themeUrl, notice } = window.DR;

// 2-4. 전국 동네 가이드 (기사 카드)
const GUIDE_K = ['safe', 'conv', 'commute', 'afford', 'beauty'].filter(k => TK.includes(k));   // 기사로 만들 테마 (data.js THEMES 의 k 값) ★ 추가 · 삭제 · 순서 변경
const guideList = byId('drGuideList');
if (guideList && !GUIDE_K.length) guideList.closest('.guide-sec').hidden = true;   // 점수 데이터가 없으면 가이드 칸을 숨김
else if (guideList) guideList.innerHTML = GUIDE_K.map(k => {
  const t = TH[k], top = RANKED[k][0];
  return `<a class="guide-card" href="${URLS.guide}?t=${k}" style="--tc:${t.c};--tb:${t.bg}">
    <span class="gc-ic">${t.icon}</span><small>2026 전국 TOP 10</small><b>${t.name.replace('동네', '동네 TOP 10')}</b>
    <p>1위는 ${top.gk} ${esc(top.dong)}. ${t.crit} 기준으로 골랐어요.</p></a>`;
}).join('');

/* =====================================================================
   10. 가이드 기사 (/find/guide/ 목록 · /find/guide/?t=safe 기사) : 데이터로 자동 작성되는 TOP 10 글
===================================================================== */
const gdBox = byId('gdBox');
if (gdBox && !GUIDE_K.length) gdBox.innerHTML = EMPTY('동네 가이드를 준비하고 있어요', '동네 데이터가 모이면 테마별 TOP 10 을 보여 드려요.');
else if (gdBox) {
  const t = TH[PARAM.get('t')];
  if (!t || !GUIDE_K.includes(t.k)) {
    gdBox.innerHTML = `<div class="center"><span class="eyebrow">전국 동네 가이드</span><h1 class="dr-title">데이터로 고른<br/><em>2026 전국 동네 TOP 10</em></h1>
      <p class="dr-desc">테마별로 ${fmt(N)}개 동을 채점해서 상위 10곳을 골랐어요.</p></div>
      <div class="guide-grid" id="drGuideList2">${GUIDE_K.map(k => { const x = TH[k], a = RANKED[k][0];
        return `<a class="guide-card" href="${URLS.guide}?t=${k}" style="--tc:${x.c};--tb:${x.bg}"><span class="gc-ic">${x.icon}</span><small>2026 전국 TOP 10</small><b>${x.name.replace('동네', '동네 TOP 10')}</b><p>1위는 ${a.gk} ${esc(a.dong)}. ${x.crit} 기준으로 골랐어요.</p></a>`; }).join('')}</div>`;
  } else {
    document.title = `2026 전국 ${t.name} TOP 10 | 내일의 집`;
    const top = RANKED[t.k].slice(0, 10);   // 1~10위 (RANKED[t.k][0:10])
    const cnt = {}; top.forEach(d => cnt[d.gk] = (cnt[d.gk] || 0) + 1);
    const [mg, mc] = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    const others = GUIDE_K.filter(k => k !== t.k);
    gdBox.innerHTML = `<article class="article" style="--tc:${t.c};--tb:${t.bg}">
      <p class="rp-loc"><a href="${URLS.guide}">전국 동네 가이드</a></p>
      <h1>2026 전국 ${t.name} TOP 10</h1>
      <p class="ar-lead">${t.desc} 전국 ${fmt(N)}개 행정동을 같은 기준으로 채점해서 상위 10곳을 골랐어요. ${mg}${josa(mg, '이', '가')} ${mc}곳으로 가장 많이 들었어요.</p>
      <div class="ar-crit"><b>📐 이렇게 골랐어요</b><ul>${t.w.map(([n, w]) => `<li>${n} <em>${w}%</em></li>`).join('')}</ul></div>
      <ol class="ar-list">${top.map((d, i) => `<li><span class="no">${i + 1}</span><div>
        <h3><a href="${dongUrl(d)}">${d.gk} ${esc(d.dong)}</a> ${badge(d.grade.total)}</h3>
        <p>${esc(d.nick)}. ${t.key(d)}, ${t.short} 점수 ${d.s[t.k]}점으로 전국 ${i + 1}위예요. 종합으로는 ${d.rank.total}위이고${hasM('monthly') ? `, 월세 중간값은 ${d.m.monthly}만원` : ''}이에요.</p></div></li>`).join('')}</ol>
      <div class="ar-faq"><h3>💬 자주 묻는 질문</h3>
        <details class="faq"><summary>순위는 얼마나 자주 바뀌나요?</summary><p>공공데이터가 갱신될 때마다 다시 채점해요.</p></details>
        <details class="faq"><summary>점수에 빠진 건 없나요?</summary><p>시설의 수와 밀도만 봐요. 시설의 품질, 실제 범죄 발생, 소득, 집값 상승률은 넣지 않았어요.</p></details></div>
      <div class="ar-cta"><a class="dr-btn" href="${themeUrl(t.k)}">전체 순위 보기 ›</a><a class="dr-btn" href="${URLS.match}">나한테 맞는 동네 추천받기 ›</a></div>
      <h3 class="rp-h" style="margin-top:30px">다른 가이드</h3>
      <div class="guide-grid sm">${others.map(k => `<a class="guide-card" href="${URLS.guide}?t=${k}" style="--tc:${TH[k].c};--tb:${TH[k].bg}"><span class="gc-ic">${TH[k].icon}</span><b>${TH[k].name} TOP 10</b></a>`).join('')}</div>
      ${notice}</article>`;
  }
}
})();
