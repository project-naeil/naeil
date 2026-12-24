/* =====================================================================
   내일의 집 - [🏠 매물 상세] static/js/detail.js  (find/templates/detail.html)
   ---------------------------------------------------------------------
   순서 : 기본 정보 · 배지 → 숫자 4개 → 비용(출퇴근 방법 고르기) → 귀갓길 안전 → 등기부등본 사전 분석
          → 생활 편의 → 입주 전 진단 → '이 동네 자취생활 미리보기' · '근처 비슷한 매물'
   생활 편의 · 귀갓길은 DB(Facility)에 시설 데이터가 있으면 /find/api/nearby/ 로 진짜 거리 · 개수를 받아서 바꿔 끼움
   (python manage.py load_json 을 안 했으면 data.js 의 동네 예시 수치로 보여 줌)
   [수정 2026-12 · 3차] 직장인 / 대학생 문구, 다른 지역 매물(내 회사 · 학교와 다른 시도)은 교통비 · 시간을 빼고 계산, 단기 · 셰어 배지
   [수정 2026-12-24] PDF '매물 상세' 에 맞춤 : 보는 기준(대학생 · 직장인 · 그 외) · 이동수단 선택 상자(프로필에 저장) · 안심 귀가 점수 원그래프
                    · 귀갓길 약도 · '계약 전에 한 번 더'(제휴 · 유료, static/js/partner.js) · 사진은 방 유형별 AI 예시 이미지
   ※ data.js → naeil.js 다음에 불러와야 함
===================================================================== */
(() => {
if (!window.NE) return;
const NE = window.NE, box = document.getElementById('dtBox');
if (!box) return;
const l = NE.L(window.DT_PK);
if (!l) { box.innerHTML = `<div class="ne-card"><p>매물을 찾을 수 없어요.</p><a class="ne-btn main" href="${URLS.listing}">맞춤매물로 돌아가기</a></div>`; return; }
const d = l.d;
let near = null;   // DB 주변 시설 결과
const esc = window.DR.esc;

// 안심 귀가 점수 원그래프
function ring(s, note) {
  const C = 2 * Math.PI * 52, [cls, lv] = s >= 70 ? ['ok', '좋음'] : s >= 50 ? ['warn', '보통'] : ['bad', '주의'];
  return `<div class="dt-ring ${cls}"><svg viewBox="0 0 130 130" role="img" aria-label="안심 귀가 점수 ${s}점, ${lv}"><circle cx="65" cy="65" r="52"/><circle class="v" cx="65" cy="65" r="52" stroke-dasharray="${C * s / 100} ${C}" transform="rotate(-90 65 65)"/><text x="65" y="71" class="n">${s}</text><text x="65" y="89" class="t">점 · ${lv}</text></svg><b>안심 귀가 점수</b><small>${note}</small></div>`;
}
// 귀갓길 약도 : 가운데 = 집, 원 = 반경 500m. DB 가 있으면 실제 시설 위치, 없으면 예시 배치
function route(k) {
  let seed = l.id * 7919 + 13; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const hx = 330, hy = 132, sc = 118 / 500, L = Math.min(l.walk * 67, 1150) * sc, sx = Math.max(46, hx - L), sy = hy + (r() - .5) * 90, mx = (sx + hx) / 2;
  let dots = '';
  const dot = (x, y, c) => { if (x > 8 && x < 472 && y > 8 && y < 256) dots += `<circle class="${c}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c === 'p' ? 5 : 3}"/>`; };
  if (k) [['lamp', 'l'], ['cctv', 'c'], ['police', 'p']].forEach(([n, c]) => k[n].points.slice(0, 90).forEach(([la, ln]) => dot(hx + (ln - l.lng) * 88200 * sc, hy - (la - l.lat) * 111000 * sc, c)));
  else { const g = d ? d.s.safe : 50; for (let i = 0; i < 8 + g / 6; i++) dot(sx + r() * (hx - sx + 90), hy + (r() - .5) * 190, 'l'); for (let i = 0; i < 2 + g / 14; i++) dot(sx + r() * (hx - sx + 70), hy + (r() - .5) * 150, 'c'); }
  const grid = [38, 92, 150, 206].map(y => `<path d="M0 ${y}H480"/>`).join('') + [70, 150, 236, 296, 384, 440].map(x => `<path d="M${x} 0V264"/>`).join('');
  return `<figure class="dt-route"><svg viewBox="0 0 480 264" role="img" aria-label="${esc(l.st)}에서 집까지 도보 ${l.walk}분 약도"><g class="road">${grid}</g><circle class="rad" cx="${hx}" cy="${hy}" r="118"/>${dots}
    <path class="way" d="M${sx} ${sy}H${mx}V${hy}H${hx}"/><g class="st"><circle cx="${sx}" cy="${sy}" r="8"/><text x="${sx}" y="${sy - 15}">${esc(l.st)}</text></g><g class="hm"><path d="M${hx - 12} ${hy + 10}v-12l12-10 12 10v12z"/><text x="${hx}" y="${hy + 28}">집</text></g></svg>
    <figcaption><span class="l">보안등</span><span class="c">CCTV</span>${k ? '<span class="p">지구대</span>' : ''}<em>${k ? '시설은 실제 위치, 길은 약도예요' : '약도와 시설 배치는 예시예요'}</em></figcaption></figure>`;
}

const two = rows => `<dl class="ne-rows two">${rows.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>`;
const yes = v => v ? '<span class="c-ok">✓</span>' : '<span class="c-bad">확인 필요</span>';
const m2 = m => m == null ? '-' : `도보 ${NE.walkMin(m)}분 (${m}m)`;

function draw() {
  const { p } = NE.profile(), st = Store.get(), m = p.mode, g = NE.reg(l), gap = NE.gapOf(l), same = NE.sameRegion(l, p), go = NE.goWord(p);
  const fr = same ? NE.fare(l, p, m) : 0, total = NE.r1(NE.eqRent(l) + l.fee + fr), mg = NE.margin(l, p);
  const on = st.cmp.includes(l.id), lk = st.likes.includes(l.id), age = new Date().getFullYear() - l.built;
  const k = near && !near.db_empty ? near.kinds : null;   // DB 결과 (반경 500m)
  const pctSafe = d ? d.pct.safe : 50;

  box.innerHTML = `
  <section class="ne-card dt-top">
    <div class="dt-who"><span>보는 기준</span><div class="cm-seg" role="group" aria-label="보는 기준">${['student', 'worker', 'etc'].map(k => `<button type="button" data-who="${k}" aria-pressed="${p.who === k}">${NE.WHO[k]}</button>`).join('')}</div></div>
    <figure class="dt-photo"><img src="${NE.photoOf(l)}" alt="${l.type} 예시 사진" width="666" height="372"><figcaption>AI 예시 이미지</figcaption></figure>
    <div>
      <div class="dt-title"><h1>${l.dong} ${l.type} · ${NE.price(l)}</h1>
        <span class="dt-acts"><button class="ne-btn" data-like aria-pressed="${lk}">${lk ? '찜함' : '좋아요'}</button><button class="ne-btn" data-add aria-pressed="${on}">${on ? '비교함에 담김' : '비교에 담기'}</button></span></div>
      <p class="ne-mute">${l.sido} ${l.gu} · ${l.kind} · ${l.type} · ${l.area}㎡ · ${l.floor < 0 ? '반지하' : l.floor + '층'} · ${l.built}년 준공 · 등록 중개사무소 ○○부동산 (예시)</p>
      <div class="ne-badges">${NE.regBadge(l)}${NE.gapBadge(l)}${l.note ? `<span class="ne-bd warn">${l.note}</span>` : ''}${l.floor < 0 ? '<span class="ne-bd bad">반지하</span>' : ''}${l.tags.map(t => `<span class="ne-bd soft">${NE.tagTxt(t)}</span>`).join('')}</div>
    </div>
  </section>

  <div class="ne-mets">
    <div><span>한 달 총비용</span><b>약 ${Math.round(total)}만</b></div>
    <div><span>등기 안심 점수</span><b>${g.s}점</b></div>
    <div><span>주변 시세 대비</span><b>${gap === null ? '전세' : gap > 0 ? '+' + gap + '만' : gap + '만'}</b></div>
    <div><span>${l.st}까지</span><b>도보 ${l.walk}분</b></div>
  </div>

  <section class="ne-card"><h2>비용</h2>
    <dl class="ne-rows">
      <div><dt>${l.kind === '전세' ? '보증금 이자 환산 (연 4.5% 예시)' : '월세'}</dt><dd>${NE.eqRent(l)}만</dd></div>
      <div><dt>관리비</dt><dd>${l.fee}만</dd></div>
      ${same ? `<div><dt class="dt-mode">이동수단 <select data-mode aria-label="이동수단">${Object.entries(NE.MODE).map(([key, v]) => `<option value="${key}"${m === key ? ' selected' : ''}>${v}</option>`).join('')}</select></dt><dd>${fr ? fr + '만' : '0원'}</dd></div>`
        : `<div><dt>교통비</dt><dd class="ne-mute">내 회사 · 학교(${NE.W(p.place).n})에서 40km보다 멀어서 빼고 계산했어요</dd></div>`}
      <div class="sum"><dt>한 달 합계</dt><dd>${total}만</dd></div>
    </dl>
    <p class="ne-note">${same ? `${NE.W(p.place).n}까지 ${m === 'car' ? '자차 (유류비 · 주차비 예시)' : m === 'walk' ? '자전거 · 도보' : '대중교통 (정기권 예시)'} 기준 · 편도 약 ${NE.trip(l, p, m)}분 · ` : ''}${d ? `같은 동 월세 중간값 ${d.m.monthly}만` : ''}${same ? ' · 이동수단은 내 생활 프로필에 저장돼서 다른 화면에도 같이 쓰여요' : ''}</p>
  </section>

  <section class="ne-card"><h2>귀갓길 안전 : ${l.st} → 집</h2>
    <div class="dt-way">
      ${route(k)}${d ? ring(d.s.safe, d.example ? '예시 점수' : `서울 상위 ${pctSafe}% · ${d.grade.safe}`) : ''}
      <dl class="ne-rows">
        <div><dt>보안등 · 가로등</dt><dd>${k ? (k.lamp.count ? `반경 500m ${k.lamp.count.toLocaleString()}개` : '<span class="ne-mute">이 구는 아직 데이터 없음</span>') : d ? `동 안 ${d.m.lamp.toLocaleString()}개` : '-'}</dd></div>
        <div><dt>CCTV</dt><dd>${k ? `반경 500m ${k.cctv.count.toLocaleString()}대` : d ? `동 안 ${d.m.cctv.toLocaleString()}대` : '-'}</dd></div>
        <div><dt>지구대 · 파출소</dt><dd>${k && k.police.nearest != null ? m2(k.police.nearest) : d ? `${d.m.policeDist.toLocaleString()}m` : '-'}</dd></div>
        <div><dt>${p.who === 'student' ? '밤 11시 귀가' : '22시 퇴근 후 막차'}</dt><dd>${p.who === 'student' ? (d && d.s.safe >= 60 ? '큰길 위주로 안전' : '골목 주의') : same && mg !== null ? NE.mm(Math.max(0, mg)) + ' 여유' : '-'}</dd></div>
      </dl>
    </div>
    <p class="ne-note">${k ? 'DB 시설 데이터 기준 (반경 500m)' : '동네 예시 수치 · python manage.py load_json 으로 DB를 채우면 실제 거리로 바뀌어요'}</p>
  </section>

  <section class="ne-card"><div class="dt-h"><h2>등기부등본 사전 분석</h2><span class="ne-note">분석일 2026-12-15 · 중개사 등록 시점</span></div>
    <div class="dt-reg"><div class="dt-score ${g.cls}"><b>${g.s}</b><span>${g.lv}</span></div>
      <p>근저당과 보증금을 합치면 시세의 ${g.ratio}% 수준이에요. ${g.s >= 85 ? '큰 위험 신호는 없지만, 계약 직전 최신 등기부를 한 번 더 확인하세요.' : `위험 신호가 있어요. 계약 전에 <a href="${URLS.selfcheck}">전세 자가진단</a>과 전문가 상담을 함께 해 보세요.`}</p></div>
    ${two([['소유자 = 임대인 일치', yes(l.f.owner)], ['압류 · 가압류', yes(!l.f.seize)], ['신탁 등기', yes(!l.f.trust)], ['근저당 설정', l.mort ? `<span class="c-warn">1건 · ${NE.man(l.mort)}</span>` : '없음'], ['(근저당+보증금) ÷ 시세', g.ratio + '%'], ['보증보험 가입 가능', yes(l.f.ins)]])}
    <p class="ne-note">참고용 분석이며 법률 자문이 아니에요</p>
  </section>

  <section class="ne-card"><h2>생활 편의</h2>
    ${k ? two([['편의점', `${m2(k.conv.nearest)} · ${k.conv.places}곳`], ['세탁소 · 코인세탁', `${m2(k.laundry.nearest)} · ${k.laundry.places}곳`], ['약국', `${m2(k.pharmacy.nearest)} · ${k.pharmacy.places}곳`], ['카페', `반경 500m ${k.cafe.places}곳`], ['미용실', `반경 500m ${k.hair.places}곳`], ['지하철역', `${l.st} 도보 ${l.walk}분`]])
      : two([['편의점', d ? `동 안 ${d.m.conv}곳` : '-'], ['세탁소 · 코인세탁', d ? `동 안 ${d.m.laundry}곳` : '-'], ['병원 · 의원', d ? `동 안 ${d.m.hospital}곳` : '-'], ['카페', d ? `동 안 ${d.m.cafe}곳` : '-'], ['헬스장', d ? `동 안 ${d.m.gym}곳` : '-'], ['지하철역', `${l.st} 도보 ${l.walk}분`]])}
    <p class="ne-note">${k ? 'DB 시설 데이터 기준 (반경 500m)' : '동네 예시 수치'}</p>
  </section>

  <section class="ne-card"><h2>입주 전 진단</h2>
    ${two([['채광 · 방향', l.dir], ['층 · 반지하 여부', l.floor < 0 ? '<span class="c-bad">반지하</span>' : '지상 ' + l.floor + '층'], ['수압 · 온수', '<span class="ne-mute">방문 시 확인</span>'], ['곰팡이 · 결로', age >= 20 ? `<span class="c-warn">${age}년 된 건물 · 꼼꼼히</span>` : '<span class="ne-mute">방문 시 확인</span>'], ['방음 · 소음', l.road <= 100 ? `<span class="c-warn">대로변 ${l.road}m</span>` : `대로변 ${l.road}m`], ['옵션 · 보안', l.opt]])}
    <p class="ne-note">현장에서 확인할 항목은 <a href="${URLS.checklist}">자취 가이드 · 계약·입주 체크</a>에서 체크하세요</p>
  </section>

  <section class="ne-card"><div class="dt-h"><h2>계약 전에 한 번 더</h2><span class="ne-note">제휴 · 유료 서비스 (예시)</span></div>
    <div class="pt-cards">
      <div><span class="ne-bd warn">제휴</span><h3>이 매물 방문 예약</h3><p>등록 중개사무소에 원하는 시간으로 방문을 예약해요. 예약 수수료는 없어요.</p><button class="ne-btn" data-partner="visit">방문 예약하기</button></div>
      <div><span class="ne-bd warn">유료</span><h3>등기부 정밀 리포트 3,900원</h3><p>계약 직전 최신 등기부 · 건축물대장 · 전세가율을 전문가가 한 번 더 확인해요. (예시 가격)</p><button class="ne-btn" data-partner="report">리포트 받기</button></div>
      <div><span class="ne-bd warn">제휴</span><h3>이사 · 입주청소 견적 한 번에</h3><p>${l.type} 기준 이사 · 청소 업체 3곳의 견적을 무료로 비교해요.</p><button class="ne-btn" data-partner="move">무료 견적 받기</button></div>
    </div></section>

  <div class="dt-end"><a class="ne-btn" href="${URLS.result}?dong=${encodeURIComponent(d ? d.id : '')}">이 동네 자취생활 미리보기 →</a><a class="ne-btn" href="${URLS.listing}?sido=${encodeURIComponent(l.sido)}&gu=${encodeURIComponent(l.gu)}&dong=${encodeURIComponent(NE.NO_MAP[l.dong] || l.dong)}">근처 비슷한 매물 →</a>${same ? `<a class="ne-btn" href="${URLS.cvalue}">가성비 동네로 비교 →</a>` : ''}</div>`;
}

box.addEventListener('click', e => {
  const t = e.target.closest('[data-who],[data-like],[data-add]');
  if (!t) return;
  if (t.dataset.who) NE.setLife('who', t.dataset.who);
  else if (t.hasAttribute('data-like')) Store.update(s => Store.toggle(s.likes, l.id));
  else if (t.hasAttribute('data-add')) {
    const st = Store.get();
    if (!st.cmp.includes(l.id) && st.cmp.length >= 3) { alert('비교함은 3개까지예요. 찜 목록 > 비교함에서 하나를 빼 주세요.'); return; }
    Store.update(s => Store.toggle(s.cmp, l.id));
  }
  draw();
});

box.addEventListener('change', e => { if (e.target.hasAttribute('data-mode')) { NE.setLife('mode', e.target.value); draw(); box.querySelector('[data-mode]').focus(); } });

draw();
// DB 시설 데이터로 바꿔 끼우기 (실패하면 예시 수치 그대로)
if (l.sido === '서울') fetch(`${URLS.nearby}?lat=${l.lat}&lng=${l.lng}&r=500`).then(r => r.ok ? r.json() : null).then(j => { if (j && !j.db_empty) { near = j; draw(); } }).catch(() => {});
})();
