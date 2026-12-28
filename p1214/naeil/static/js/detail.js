/* =====================================================================
   내일의 집 - [🏠 매물 상세] static/js/detail.js  (find/templates/detail.html)
   ---------------------------------------------------------------------
   순서 : 기본 정보 · 배지 → 숫자 4개 → 비용(출퇴근 방법 고르기) → 귀갓길 안전 → 등기부등본 사전 분석
          → 생활 편의 → 입주 전 진단 → '이 동네 자취생활 미리보기' · '근처 비슷한 매물'
   생활 편의 · 귀갓길은 DB(Facility)에 시설 데이터가 있으면 /find/api/nearby/ 로 진짜 거리 · 개수를 받아서 바꿔 끼움
   (python manage.py load_json 을 안 했으면 data.js 의 동네 데이터(DongStat)로, 그것도 없으면 '-')
   [수정 2026-12 · 3차] 직장인 / 대학생 문구, 다른 지역 매물(내 회사 · 학교와 다른 시도)은 교통비 · 시간을 빼고 계산, 단기 · 셰어 배지
   [수정 2026-12-24] PDF '매물 상세' 에 맞춤 : 보는 기준(대학생 · 직장인 · 그 외) · 이동수단 선택 상자(프로필에 저장) · 안심 귀가 점수 원그래프
                    · 귀갓길 약도 · '계약 전에 한 번 더'(제휴 · 유료, static/js/partner.js) · 사진은 방 유형별 AI 예시 이미지
   ※ data.js → naeil.js 다음에 불러와야 함
===================================================================== */
(() => {
if (!window.NE) return;
const NE = window.NE, box = document.getElementById('dtBox');
if (!box) return;
// [수정 2026-12-24] 실거래 건물 · 청약도 이 화면을 씀 : dtItem(서버가 넘긴 자료) → NE.wrap 으로 매물과 같은 모양. 자료에 없는 칸은 '-'
const X = document.getElementById('dtItem') ? JSON.parse(document.getElementById('dtItem').textContent) : null;
let pi = 0, ui = 0;                       // 고른 단지 · 주택형
if (X) { const n = X.places[0].units.findIndex(u => u.kind); ui = n > 0 ? n : 0; }
let l = X ? NE.wrap(X, pi, ui) : NE.L(window.DT_PK);
if (!l) { box.innerHTML = `<div class="ne-card"><p>매물을 찾을 수 없어요.</p><a class="ne-btn main" href="${URLS.listing}">맞춤매물로 돌아가기</a></div>`; return; }
let d = l.d;
let near = null;   // DB 주변 시설 결과
const esc = window.DR.esc;

// 안심 귀가 점수 원그래프
function ring(s, note) {
  const C = 2 * Math.PI * 52, [cls, lv] = s >= 70 ? ['ok', '좋음'] : s >= 50 ? ['warn', '보통'] : ['bad', '주의'];
  return `<div class="dt-ring ${cls}"><svg viewBox="0 0 130 130" role="img" aria-label="안심 귀가 점수 ${s}점, ${lv}"><circle cx="65" cy="65" r="52"/><circle class="v" cx="65" cy="65" r="52" stroke-dasharray="${C * s / 100} ${C}" transform="rotate(-90 65 65)"/><text x="65" y="71" class="n">${s}</text><text x="65" y="89" class="t">점 · ${lv}</text></svg><b>안심 귀가 점수</b><small>${note}</small></div>`;
}
// 귀갓길 약도 : 가운데 = 집, 원 = 반경 500m. DB 가 있으면 실제 시설 위치, 없으면 예시 배치
function route(k) {
  let seed = (+l.id || String(l.id).length * 97) * 7919 + 13; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const hx = 330, hy = 132, sc = 118 / 500, L = Math.min((l.walk ?? 17) * 67, 1150) * sc, sx = Math.max(46, hx - L), sy = hy + (r() - .5) * 90, mx = (sx + hx) / 2;
  let dots = '';
  const dot = (x, y, c) => { if (x > 8 && x < 472 && y > 8 && y < 256) dots += `<circle class="${c}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c === 'p' ? 5 : 3}"/>`; };
  if (k) [['lamp', 'l'], ['cctv', 'c'], ['police', 'p']].forEach(([n, c]) => k[n].points.slice(0, 90).forEach(([la, ln]) => dot(hx + (ln - l.lng) * 88200 * sc, hy - (la - l.lat) * 111000 * sc, c)));
  else return '';   // 시설 데이터가 없으면 약도를 그리지 않음
  const grid = [38, 92, 150, 206].map(y => `<path d="M0 ${y}H480"/>`).join('') + [70, 150, 236, 296, 384, 440].map(x => `<path d="M${x} 0V264"/>`).join('');
  return `<figure class="dt-route"><svg viewBox="0 0 480 264" role="img" aria-label="${esc(l.st)}에서 집까지 약도"><g class="road">${grid}</g><circle class="rad" cx="${hx}" cy="${hy}" r="118"/>${dots}
    ${l.walk != null && l.walk > 40 ? '' : `<path class="way" d="M${sx} ${sy}H${mx}V${hy}H${hx}"/><g class="st"><circle cx="${sx}" cy="${sy}" r="8"/><text x="${sx}" y="${sy - 15}">${esc(l.st)}</text></g>`}<g class="hm"><path d="M${hx - 12} ${hy + 10}v-12l12-10 12 10v12z"/><text x="${hx}" y="${hy + 28}">집</text></g></svg>
    <figcaption><span class="l">보안등</span><span class="c">CCTV</span>${k ? '<span class="p">지구대</span>' : ''}<em>${k ? (l.walk != null && l.walk > 40 ? '시설은 실제 위치예요' : '시설은 실제 위치, 길은 약도예요') : ''}</em></figcaption></figure>`;
}

const two = rows => `<dl class="ne-rows two">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const yes = v => v ? '<span class="c-ok">✓</span>' : '<span class="c-bad">확인 필요</span>';
const nil = '<span class="ne-mute">자료 없음</span>', or = (v, f = x => x) => v == null || v === '' ? nil : f(v);
const far = () => l.walk == null ? '-' : l.walk > 150 ? '10km 넘게 멀어요' : l.walk > 40 ? `${NE.r1(l.walk * 67 / 1000)}km` : `도보 ${l.walk}분`;       // 40분보다 멀면 거리로
const m2 = m => m == null ? '-' : `도보 ${NE.walkMin(m)}분 (${m}m)`;

/* ---------- 실거래 · 청약에만 있는 칸 ---------- */
function xBadges() {
  return X.src === 'apply' ? `<span class="ap-st open">청약</span><span class="ap-st ${X.st}">${esc(X.stText)}</span><span class="ne-bd soft">${esc(X.type)}</span>`
    : `${X.apply && !/매매/.test(l.kind) ? '<span class="ap-st open">청약</span>' : ''}<span class="ne-bd soft">실거래</span><span class="ne-bd soft">${esc(X.type)}</span>`;
}
function xGo() {
  const go = X.src === 'apply' ? X.link && `<a class="ne-btn main" href="${esc(X.link)}" target="_blank" rel="noopener">${esc(X.linkText)}</a>` : X.applyUrl && !/매매/.test(l.kind) && `<a class="ne-btn main" href="${X.applyUrl}">청약 정보 보기</a>`;
  return go ? `<div class="ap-go dt-go">${go}</div>` : '';
}
// 단지 · 주택형(실거래는 월세 / 전세) 고르기 → 아래 비용 · 점수 · 시설이 같이 바뀜
function xPick() {
  const us = l.pl.units, name = u => X.src === 'deal' ? `${u.kind}${u.area ? ` · ${u.area}㎡` : ''}` : [u.name, u.area && `${u.area}㎡`, u.kind && (u.kind === '분양' ? NE.man(Math.round(u.dep)) : `${NE.man(NE.r1(u.dep || 0))}${u.rent ? ` / ${u.rent}만` : ''}`)].filter(Boolean).join(' · ');
  const a = X.places.length > 1 ? `<label>단지<select data-place>${X.places.map((q, i) => `<option value="${i}"${i === pi ? ' selected' : ''}>${esc(q.address || q.name)}</option>`).join('')}</select></label>` : '';
  const b = us.length > 1 ? `<label>${X.src === 'deal' ? '거래' : '주택형 (보증금 / 월임대료)'}<select data-unit>${us.map((u, i) => `<option value="${i}"${i === ui ? ' selected' : ''}>${esc(name(u))}</option>`).join('')}</select></label>` : '';
  return a || b ? `<section class="ne-card dt-pick">${a}${b}</section>` : '';
}
function xInfo() {
  if (X.src === 'deal') {
    const w = l.pl.units.map(u => [`${u.kind} (${u.n.toLocaleString()}건)`, `${NE.man(u.dep)}${u.rent ? ` / ${u.rent}만` : ''}${u.area ? ` · ${u.area}㎡` : ''}`]);
    return `<section class="ne-card"><h2>실거래 기록</h2>${two([...w, X.cancel && [`취소된 매매 (${X.cancel.n.toLocaleString()}건)`, NE.man(X.cancel.price)], ['마지막 계약', `${X.last.slice(0, 4)}년 ${+X.last.slice(4)}월`]].filter(Boolean))}
      <p class="ne-note">지금 나온 매물이 아니라 최근 1년 동안 실제로 계약된 금액의 중간값이에요 (모든 면적 · 갱신 계약 포함, 국토교통부). 취소된 매매는 계약했다가 해제된 기록이라 실제 거래가가 아니에요${{ 근처: ' · 위치는 같은 길의 가까운 건물 기준', 길: ' · 위치는 같은 길의 가운데 기준', 동: ' · 정확한 위치를 몰라 동네 기준으로 보여 드려요' }[l.pl.spot] || ''}</p></section>`;
  }
  const c = X.chance;
  return `<section class="ne-card"><h2>청약 확률</h2>${c ? `<div class="dt-reg"><div class="dt-score ok"><b>${c.pct}</b><span>${c.ratio}대 1</span></div><p>${c.years}년 ${esc(c.at)} ${esc(c.kind)} 모집 ${c.n.toLocaleString()}건의 신청자 수를 모집 수로 나눈 값이에요. 이번 공고의 확률이 아니라 지난 기록으로 어림한 값이고, 순위 · 가점에 따라 크게 달라져요.</p></div>`
    : `<p class="ne-mute">${esc(X.type)}은(는) 비교할 지난 경쟁률 자료가 아직 없어요.</p>`}</section>${document.getElementById('dtExtra').innerHTML}`;
}

function draw() {
  const { p } = NE.profile(), st = Store.get(), m = p.mode, g = NE.reg(l), gap = NE.gapOf(l), same = NE.sameRegion(l, p), go = NE.goWord(p);
  const fr = same ? NE.fare(l, p, m) : 0, eq = NE.eqRent(l), total = eq == null ? null : NE.r1(eq + (l.fee || 0) + fr), mg = NE.margin(l, p);
  const on = st.cmp.includes(l.id), lk = X && X.notice ? st.applies.includes(X.notice) : st.likes.includes(l.id), age = l.built ? new Date().getFullYear() - l.built : 0;
  const buy = l.kind === '분양' ? '분양가' : l.kind === '매매' ? '매매가' : l.kind === '취소된 매매' ? '취소된 매매가' : '';     // 사는 집은 한 달 비용 대신 집값
  const k = near && !near.db_empty ? near.kinds : null;   // DB 결과 (반경 500m)
  const dm = (key, unit) => d && d.m[key] != null ? `${d.avg ? '동 평균' : '동 안'} ${Math.round(d.m[key]).toLocaleString()}${unit}` : '-';   // 동네 데이터가 없으면 '-'

  box.innerHTML = `
  <section class="ne-card dt-top">
    <div class="dt-who"><span>보는 기준</span><div class="cm-seg" role="group" aria-label="보는 기준">${['student', 'worker', 'etc'].map(k => `<button type="button" data-who="${k}" aria-pressed="${p.who === k}">${NE.WHO[k]}</button>`).join('')}</div></div>
    <figure class="dt-photo"><img src="${X && X.photo ? `${URLS.img}${X.photo}.webp` : NE.photoOf(l)}" alt="${l.type} 예시 사진" width="666" height="372"><figcaption>AI 예시 이미지</figcaption></figure>
    <div>
      <div class="dt-title"><h1>${X ? `${esc(X.title)}${X.src === 'deal' ? ` · ${NE.price(l)}` : ''}` : `${l.dong} ${l.type} · ${NE.price(l)}`}</h1>
        <span class="dt-acts"><button class="ne-btn" data-like aria-pressed="${lk}">${lk ? '찜함' : '좋아요'}</button><button class="ne-btn" data-add aria-pressed="${on}">${on ? '비교함에 담김' : '비교에 담기'}</button></span></div>
      <p class="ne-mute">${X ? [esc(l.pl.address || X.where), l.kind, l.type, l.area && `${l.area}㎡`, l.built && `${l.built}년 준공`].filter(Boolean).join(' · ') : `${l.sido} ${l.gu} · ${l.kind} · ${l.type} · ${l.area}㎡ · ${l.floor < 0 ? '반지하' : l.floor + '층'} · ${l.built}년 준공`}</p>
      ${X && X.src === 'apply' ? `<p class="ap-cost">${NE.price(l)}</p>` : ''}
      <div class="ne-badges">${X ? xBadges() : ''}${X ? '' : NE.regBadge(l)}${NE.gapBadge(l)}${l.note ? `<span class="ne-bd warn">${l.note}</span>` : ''}${l.floor !== null && l.floor < 0 ? '<span class="ne-bd bad">반지하</span>' : ''}${l.tags.map(t => `<span class="ne-bd soft">${NE.tagTxt(t)}</span>`).join('')}</div>
      ${X ? xGo() : ''}
    </div>
  </section>

  <div class="ne-mets">
    ${buy ? `<div><span>${buy}</span><b>${NE.man(Math.round(l.dep))}</b></div>` : `<div><span>한 달 총비용</span><b>${total === null ? '-' : `약 ${Math.round(total)}만`}</b></div>`}
    ${X && X.src === 'apply' ? `<div><span>청약 확률</span><b>${X.chance ? X.chance.pct : '자료 없음'}</b></div>` : X ? `<div><span>최근 1년 ${l.kind} 계약</span><b>${l.u.n.toLocaleString()}건</b></div>` : `<div><span>등기 안심 점수</span><b>${g.s}점</b></div>`}
    <div><span>주변 시세 대비</span><b>${gap === null ? '-' : gap > 0 ? '+' + gap + '만' : gap + '만'}</b></div>
    <div><span>${l.st}까지</span><b>${far()}</b></div>
  </div>

  ${X ? xPick() : ''}<section class="ne-card"><h2>비용</h2>
    <dl class="ne-rows">
      ${X ? `<div><dt>${buy || '보증금'}</dt><dd>${l.dep == null ? nil : NE.man(NE.r1(l.dep))}</dd></div>` : ''}
      ${buy ? '' : `<div><dt>${l.kind === '전세' ? '보증금 이자 환산 (연 4.5% 가정)' : '월세'}</dt><dd>${eq === null ? nil : eq + '만'}</dd></div>`}
      <div><dt>관리비</dt><dd>${l.fee === null ? nil : l.fee + '만'}</dd></div>
      ${same ? `<div><dt class="dt-mode">이동수단 <select data-mode aria-label="이동수단">${Object.entries(NE.MODE).map(([key, v]) => `<option value="${key}"${m === key ? ' selected' : ''}>${v}</option>`).join('')}</select></dt><dd>${fr ? fr + '만' : '0원'}</dd></div>`
        : `<div><dt>교통비</dt><dd class="ne-mute">내 회사 · 학교(${NE.W(p.place).n})에서 40km보다 멀어서 빼고 계산했어요</dd></div>`}
      ${total === null ? '' : `<div class="sum"><dt>한 달 합계${l.fee === null ? ' (관리비 빼고)' : ''}</dt><dd>${total}만</dd></div>`}
    </dl>
    <p class="ne-note">${[same && `${NE.W(p.place).n}까지 ${m === 'car' ? '자차' : m === 'walk' ? '자전거 · 도보' : '대중교통'} 기준 · 편도 약 ${NE.trip(l, p, m)}분`, d && d.m.monthly != null && `${d.avg ? '시군구 동네들의' : '같은 동'} 월세 중간값 ${Math.round(d.m.monthly)}만`, same && '이동수단은 내 생활 프로필에 저장돼서 다른 화면에도 같이 쓰여요'].filter(Boolean).join(' · ')}</p>
  </section>

  ${X ? xInfo() : ''}<section class="ne-card"><h2>귀갓길 안전${l.walk != null && l.walk > 40 ? '' : ` : ${l.st} → 집`}</h2>
    <div class="dt-way">
      ${route(k)}${d && d.s.safe != null ? ring(d.s.safe, d.pct.safe ? `전국 상위 ${d.pct.safe}% · ${d.grade.safe}` : d.avg ? `${esc(d.gu)} 평균` : '동네 점수') : ''}
      <dl class="ne-rows">
        <div><dt>보안등 · 가로등</dt><dd>${k ? (k.lamp.count ? `반경 500m ${k.lamp.count.toLocaleString()}개` : '<span class="ne-mute">아직 데이터 없음</span>') : dm('lamp', '개')}</dd></div>
        <div><dt>CCTV</dt><dd>${k ? (k.cctv.count ? `반경 500m ${k.cctv.count.toLocaleString()}대` : '<span class="ne-mute">아직 데이터 없음</span>') : dm('cctv', '대')}</dd></div>
        <div><dt>지구대 · 경찰서</dt><dd>${k && k.police.nearest != null ? m2(k.police.nearest) : d && d.m.policeDist != null ? `${Math.round(d.m.policeDist).toLocaleString()}m` : '-'}</dd></div>
        <div><dt>${p.who === 'student' ? '밤 11시 귀가' : '22시 퇴근 후 막차'}</dt><dd>${p.who === 'student' ? (!d || d.s.safe == null ? '-' : d.s.safe >= 60 ? '큰길 위주로 안전' : '골목 주의') : same && mg !== null ? NE.mm(Math.max(0, mg)) + ' 여유' : '-'}</dd></div>
      </dl>
    </div>
    <p class="ne-note">${k ? '반경 500m 시설 기준' : '비어 있는 칸은 데이터를 준비하고 있어요'}</p>
  </section>

  <section class="ne-card"><div class="dt-h"><h2>등기부등본 사전 분석</h2></div>
    ${g.s === null ? `<p class="ne-mute">이 집의 등기부 자료는 아직 없어요. 계약 전에 등기부등본을 떼어 아래 항목을 확인하고, <a href="${URLS.selfcheck}">전세 자가진단</a>도 해 보세요.</p>${two(['소유자 = 임대인 일치', '압류 · 가압류', '신탁 등기', '근저당 설정', '(근저당+보증금) ÷ 시세', '보증보험 가입 가능'].map(t => [t, '<span class="ne-mute">확인 필요</span>']))}` : `<div class="dt-reg"><div class="dt-score ${g.cls}"><b>${g.s}</b><span>${g.lv}</span></div>
      <p>근저당과 보증금을 합치면 시세의 ${g.ratio}% 수준이에요. ${g.s >= 85 ? '큰 위험 신호는 없지만, 계약 직전 최신 등기부를 한 번 더 확인하세요.' : `위험 신호가 있어요. 계약 전에 <a href="${URLS.selfcheck}">전세 자가진단</a>과 전문가 상담을 함께 해 보세요.`}</p></div>
    ${two([['소유자 = 임대인 일치', yes(l.f.owner)], ['압류 · 가압류', yes(!l.f.seize)], ['신탁 등기', yes(!l.f.trust)], ['근저당 설정', l.mort ? `<span class="c-warn">1건 · ${NE.man(l.mort)}</span>` : '없음'], ['(근저당+보증금) ÷ 시세', g.ratio + '%'], ['보증보험 가입 가능', yes(l.f.ins)]])}`}
    <p class="ne-note">참고용 분석이며 법률 자문이 아니에요</p>
  </section>

  <section class="ne-card"><h2>생활 편의</h2>
    ${k ? two([['편의점', `${m2(k.conv.nearest)} · ${k.conv.places}곳`], ['세탁소 · 코인세탁', `${m2(k.laundry.nearest)} · ${k.laundry.places}곳`], ['약국', `${m2(k.pharmacy.nearest)} · ${k.pharmacy.places}곳`], ['카페', `반경 500m ${k.cafe.places}곳`], ['미용실', `반경 500m ${k.hair.places}곳`], ['버스정류장', `반경 500m ${k.bus.places}곳`], ['병원 · 의원', dm('hospital', '곳')], ['지하철역', `${l.st} ${far()}`]])
      : two([['편의점', dm('conv', '곳')], ['세탁소 · 코인세탁', dm('laundry', '곳')], ['병원 · 의원', dm('hospital', '곳')], ['카페', dm('cafe', '곳')], ['헬스장', dm('gym', '곳')], ['지하철역', `${l.st} ${far()}`]])}
    <p class="ne-note">${k ? '반경 500m 시설 기준' : '비어 있는 칸은 데이터를 준비하고 있어요'}</p>
  </section>

  <section class="ne-card"><h2>입주 전 진단</h2>
    ${two([['채광 · 방향', or(l.dir)], ['층 · 반지하 여부', l.floor === null ? '<span class="ne-mute">방문 시 확인</span>' : l.floor < 0 ? '<span class="c-bad">반지하</span>' : '지상 ' + l.floor + '층'], ['수압 · 온수', '<span class="ne-mute">방문 시 확인</span>'], ['곰팡이 · 결로', age >= 20 ? `<span class="c-warn">${age}년 된 건물 · 꼼꼼히</span>` : '<span class="ne-mute">방문 시 확인</span>'], ['방음 · 소음', l.road === null ? '<span class="ne-mute">방문 시 확인</span>' : l.road <= 100 ? `<span class="c-warn">대로변 ${l.road}m</span>` : `대로변 ${l.road}m`], ['옵션 · 보안', or(l.opt)]])}
    <p class="ne-note">현장에서 확인할 항목은 <a href="${URLS.checklist}">자취 가이드 · 계약·입주 체크</a>에서 체크하세요</p>
  </section>

  <section class="ne-card"><div class="dt-h"><h2>계약 전에 한 번 더</h2><span class="ne-note">제휴 · 유료 서비스 (예시)</span></div>
    <div class="pt-cards">
      ${X && X.src === 'apply' ? `<div><span class="ne-bd ok">청약</span><h3>${X.notice ? '공고문 확인' : '다음 모집 확인'}</h3><p>${X.notice ? '신청자격 · 제출서류 · 접수 방법은 공고문에 있어요. 접수 전에 꼭 읽어 보세요.' : '지금은 모집 공고가 없는 단지예요. 같은 지역의 공고를 확인해 보세요.'}</p><a class="ne-btn" href="${X.notice && X.link ? esc(X.link) : URLS.apply}"${X.notice && X.link ? ' target="_blank" rel="noopener"' : ''}>${X.notice && X.link ? esc(X.linkText) : '청약 공고 보기'}</a></div>` : `<div><span class="ne-bd warn">제휴</span><h3>이 매물 방문 예약</h3><p>등록 중개사무소에 원하는 시간으로 방문을 예약해요. 예약 수수료는 없어요.</p><button class="ne-btn" data-partner="visit">방문 예약하기</button></div>`}
      <div><span class="ne-bd warn">유료</span><h3>등기부 정밀 리포트 3,900원</h3><p>계약 직전 최신 등기부 · 건축물대장 · 전세가율을 전문가가 한 번 더 확인해요. (예시 가격)</p><button class="ne-btn" data-partner="report">리포트 받기</button></div>
      <div><span class="ne-bd warn">제휴</span><h3>이사 · 입주청소 견적 한 번에</h3><p>${l.type} 기준 이사 · 청소 업체 3곳의 견적을 무료로 비교해요.</p><button class="ne-btn" data-partner="move">무료 견적 받기</button></div>
    </div></section>

  <div class="dt-end"><a class="ne-btn" href="${URLS.result}?dong=${encodeURIComponent(d ? d.id : '')}">이 동네 자취생활 미리보기 →</a><a class="ne-btn" href="${URLS.listing}?sido=${encodeURIComponent(l.sido)}&gu=${encodeURIComponent(l.gu)}&dong=${encodeURIComponent(NE.NO_MAP[l.dong] || l.dong)}">근처 비슷한 매물 →</a>${same ? `<a class="ne-btn" href="${URLS.cvalue}">가성비 동네로 비교 →</a>` : ''}</div>`;
}

box.addEventListener('click', e => {
  const t = e.target.closest('[data-who],[data-like],[data-add]');
  if (!t) return;
  const keep = s => { if (X) s.items[l.id] = { x: X, pi, ui, st: l.st, walk: l.walk }; };      // 실거래 · 청약은 내용도 같이 저장해야 찜 목록 · 비교함에서 보임
  if (t.dataset.who) NE.setLife('who', t.dataset.who);
  else if (t.hasAttribute('data-like')) Store.update(s => { if (X && X.notice) Store.toggle(s.applies, X.notice); else { keep(s); Store.toggle(s.likes, l.id); } });
  else if (t.hasAttribute('data-add')) {
    const st = Store.get();
    if (!st.cmp.includes(l.id) && st.cmp.length >= 3) { alert('비교함은 3개까지예요. 찜 목록 > 비교함에서 하나를 빼 주세요.'); return; }
    Store.update(s => { keep(s); Store.toggle(s.cmp, l.id); });
  }
  draw();
});

box.addEventListener('change', e => {
  const t = e.target; if (!t.matches('[data-place],[data-unit]')) return;
  const k = t.matches('[data-place]') ? 'data-place' : 'data-unit';
  if (k === 'data-place') { pi = +t.value; const n = X.places[pi].units.findIndex(u => u.kind); ui = n > 0 ? n : 0; } else ui = +t.value;
  l = NE.wrap(X, pi, ui); d = l.d; station(); draw(); box.querySelector(`[${k}]`).focus(); if (k === 'data-place') loadNear();
});
box.addEventListener('change', e => { if (e.target.hasAttribute('data-mode')) { NE.setLife('mode', e.target.value); draw(); box.querySelector('[data-mode]').focus(); } });

// 가장 가까운 역 : 등록 매물은 입력한 역, 실거래 · 청약은 시설 DB 에서 찾음
function station() {
  const k = X && near && near.kinds.station; if (!k || k.nearest == null) return;
  l.st = k.name.replace(/\s*\(.*/, '').replace(/역$/, '') + '역'; l.walk = NE.walkMin(k.nearest);
}
// DB 시설 데이터로 바꿔 끼우기 (실패하면 그대로)
let nearNo = 0;
function loadNear() {
  near = null; const n = ++nearNo;
  if (X && !l.pl.near) return draw();        // 정확한 위치를 모르면 반경 500m 를 셀 수 없음 → 동네 자료로
  fetch(`${URLS.nearby}?lat=${l.lat}&lng=${l.lng}&r=500`).then(r => r.ok ? r.json() : null).then(j => { if (j && !j.db_empty && n === nearNo) { near = j; station(); draw(); } }).catch(() => {});
}
draw();
loadNear();
if (location.hash === '#eligible') setTimeout(() => document.getElementById('eligible')?.scrollIntoView(), 300);
})();
