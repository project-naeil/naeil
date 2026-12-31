/* =====================================================================
   profile.js : 내 조건 질문 ('내 조건' 창과 마이페이지 아래쪽이 같은 칸을 씀)
   ===================================================================== */
// 질문 칸을 하나씩 만들어 둠 → '내 조건' 창과 마이페이지가 골라서 씀
const FPART = p => {
  const r = (k, n, o, v) =>
      `<fieldset><legend>${n}</legend><div class="cps0">${o.map(([a, b]) => `<label><input type="radio" name="${k}" value="${a}"${String(a) === String(v) ? ' checked' : ''}><span>${b}</span></label>`).join('')}</div></fieldset>`,
    sel = (k, n, o, v) =>
      `<label>${n}<select name="${k}">${o.map(([a, b]) => `<option value="${a}"${a === v ? ' selected' : ''}>${b}</option>`).join('')}</select></label>`;
  return {
    nick: `<label>닉네임<input name="nick" maxlength="12" required value="${esc(mem.me)}"></label>`,
    stage: r('stage', '지금 나는', Object.entries(STG), p.stage),
    who: r(
      'who',
      '하는 일',
      [
        ['worker', '직장인'],
        ['student', '대학생'],
        ['etc', '취업 준비 중, 그 외'],
      ],
      p.who,
    ),
    place: `<label>다니는 곳 <small>없으면 비워 두세요</small><input data-fp type="search" value="${p.pt ? esc(p.pt.n) : ''}" placeholder="회사, 학교, 역 이름"></label>`,
    maxT: sel('maxT', '편도 이동 시간', [0, 20, 30, 35, 45, 60, 80].map(v => [v, v ? `${v}분까지` : '0분 (상관없음)']), p.maxT),
    days: sel('days', '일주일에 나가는 날', [0, 1, 2, 3, 4, 5, 6, 7].map(v => [v, `${v}일`]), p.days),
    dep: `<label>보증금 (만 원)<input type="number" name="dep" min="0" max="100000" step="50" value="${p.dep || ''}" placeholder="상관없음"></label>`,
    cap: `<label>월세<input type="number" name="cap" min="0" max="500" value="${p.cap}" required></label>`,
    form: r('form', '원하는 집 형태', [['', '상관없음'], ...FORMS.map(f => [f, f])], p.form),
    minC: sel('minC', '최소 계약 기간', MINC, +(p.minC || 0)),
    late: r(
      'late',
      '밤 10시 넘어 들어오는 날',
      [
        ['0', '거의 없음'],
        ['1', '주 1~2번'],
        ['3', '주 3번 이상'],
      ],
      p.late,
    ),
    pet: `<label class="ck0"><input type="checkbox" name="pet"${p.pet ? ' checked' : ''}>반려동물과 함께 살아요</label>`,
    picks: `<fieldset><legend>더 중요한 것 <small>3개까지, 안 골라도 돼요</small></legend><div class="cps0">${Object.entries(
      FEAT,
    )
      .map(
        ([k, n]) =>
          `<label><input type="checkbox" name="picks" value="${k}"${p.picks.includes(k) ? ' checked' : ''}><span>${n}</span></label>`,
      )
      .join('')}</div></fieldset>`,
  };
};
// '내 조건' 창 : 한 줄로 모두
const FLD = p => {
  const f = FPART(p);
  return `${f.nick}${f.stage}${f.who}${f.place}<div class="fr2">${f.maxT}${f.days}${f.dep}${f.cap}</div>${f.form}${f.minC}${f.late}${f.pet}${f.picks}`;
};
// 마이페이지 아래쪽 : 주제별 카드 3장
const FCARDS = p => {
  const f = FPART(p),
    c = (t, d, h) => `<section class="cd mc0 mq"><div class="mqh"><h2>${t}</h2><p>${d}</p></div><div class="fm1">${h}</div></section>`;
  return `<form id="mqf" class="mqf">${c('나에 대해', '지금 상황에 맞는 정보를 먼저 보여드려요.', f.nick + f.stage + f.who)}${c('다니는 곳과 생활', '이동 시간과 밤길 안전을 계산할 때 써요.', `${f.place}<div class="fr2">${f.maxT}${f.days}</div>${f.late}`)}${c('원하는 집', '맞춤매물과 동네 추천에 바로 적용돼요.', `<div class="fr2">${f.dep}${f.cap}</div>${f.form}${f.minC}${f.picks}${f.pet}`)}<button class="btn wide">조건 저장</button></form>`;
};
// 폼마다 고른 '다니는 곳' 을 따로 기억함
function bindF(form) {
  const i = form.querySelector('[data-fp]');
  form.pt0 = P().pt;
  suggest(i, x => (form.pt0 = { n: x.n, lat: x.lat, lng: x.lng }), true);
  i.addEventListener('input', () => (form.pt0 = null));
}
function readF(form) {
  const f = new FormData(form),
    i = form.querySelector('[data-fp]'),
    v = i.value.trim();
  if (v && !form.pt0) {
    const x = (lookup(v, true)[0] || {}).p;
    if (!x) {
      toast('다니는 곳을 찾지 못했어요. 목록에서 골라주세요');
      i.focus();
      return null;
    }
    form.pt0 = { n: x.n, lat: x.lat, lng: x.lng };
  }
  const picks = f.getAll('picks');
  if (picks.length > 3) {
    toast('더 중요한 것은 3개까지만 골라주세요');
    return null;
  }
  return {
    stage: f.get('stage'),
    who: f.get('who'),
    pt: v ? form.pt0 : null,
    maxT: +f.get('maxT'),
    days: +f.get('days'),
    dep: +f.get('dep'),
    cap: +f.get('cap'),
    form: f.get('form'),
    minC: +f.get('minC'),
    late: f.get('late'),
    pet: f.has('pet'),
    picks,
  };
}
// 닉네임과 조건 저장. 저장했으면 true
async function saveF(form) {
  const v = new FormData(form).get('nick').trim(),
    p = readF(form);
  if (!p) return false;
  if (!v) {
    toast('닉네임을 적어주세요');
    return false;
  }
  if (v !== mem.me) {
    if (!(await post(url.save + 'save/', { nick: v }))) return false;
    mem.me = v;
    mem.at = null;
  }
  const old = U().prof;
  U().prof = { ...U().prof, ...p };
  if (!(await saveNow())) {
    U().prof = old;
    return false;
  }
  reset();
  return true;
}
const SAVEOK = '저장했어요. 모든 화면에 적용돼요';
function bindQ() {
  const q = $('mqf');
  bindF(q);
  q.onsubmit = async e => {
    e.preventDefault();
    const b = q.querySelector('button.wide');
    b.disabled = true;
    const ok = await saveF(q);
    b.disabled = false;
    if (!ok) return;
    if (route === 'my') keep(go);
    toast(SAVEOK);
  };
}
function reset() {
  Object.assign(LF0, { sel: null, v: null, sort: '', n: 30, mine: true, dong: null, si: '' });
  Object.assign(BF, { form: null, d: null, h: null });
  Object.assign(TF, { sel: null, hard: [], v: null });
  CT.d = null;
  CT.stage = null;
}
// 오른쪽에서 나오는 창. pop 을 true 로 주면 가운데 팝업창
function sheet(t, h, pop = false) {
  const s = $('sheet');
  s.classList.toggle('pop', pop);
  s.innerHTML = `<div class="sh"><h2>${t}</h2><button class="ib" data-x aria-label="닫기">${ic('x', 22)}</button></div><div class="sb">${h}</div>`;
  if (!s.open) s.showModal();
  s.scrollTop = 0;
}
const closeS = () => {
  if ($('sheet').open) $('sheet').close();
};
$('sheet').addEventListener('close', () => {
  $('sheet').innerHTML = '';
});
function profS() {
  if (!need('가입하면 내 조건을 저장할 수 있어요')) return;
  sheet('내 조건', `<form id="pf" class="fm1">${FLD(P())}<button class="btn wide">저장</button></form>`, true);
  bindF($('pf'));
  $('pf').onsubmit = async e => {
    e.preventDefault();
    if (!(await saveF(e.target))) return;
    closeS();
    if (/mypage\/./.test(here())) swap(url.my);
    go();
    toast(SAVEOK);
  };
}
