/* =====================================================================
   profile.js : 회원가입 화면과 '내 조건' 창 (같은 칸을 씀)
   ===================================================================== */
const FLD = p => {
  const r = (k, n, o, v) =>
    `<fieldset><legend>${n}</legend><div class="cps0">${o.map(([a, b]) => `<label><input type="radio" name="${k}" value="${a}"${String(a) === String(v) ? ' checked' : ''}><span>${b}</span></label>`).join('')}</div></fieldset>`;
  return `${r('stage', '지금 나는', Object.entries(STG), p.stage)}${r(
    'who',
    '하는 일',
    [
      ['worker', '직장인'],
      ['student', '대학생'],
      ['etc', '취업 준비 중, 그 외'],
    ],
    p.who,
  )}<label>다니는 곳 <small>없으면 비워 두세요</small><input id="fp" type="search" value="${p.pt ? esc(p.pt.n) : ''}" placeholder="회사, 학교, 역 이름"></label><div class="fr2"><label>편도 이동 시간<select name="maxT">${[20, 30, 35, 45, 60, 80].map(v => `<option value="${v}"${v === p.maxT ? ' selected' : ''}>${v}분까지</option>`).join('')}</select></label><label>일주일에 나가는 날<select name="days">${[0, 1, 2, 3, 4, 5, 6, 7].map(v => `<option value="${v}"${v === p.days ? ' selected' : ''}>${v}일</option>`).join('')}</select></label><label>보증금 (만 원)<input type="number" name="dep" min="0" max="100000" step="50" value="${p.dep}" required></label><label>월세 (만 원)<input type="number" name="cap" min="10" max="500" value="${p.cap}" required></label></div>${r('form', '원하는 집 형태', [['', '상관없음'], ...FORMS.map(f => [f, f])], p.form)}<label>최소 계약 기간<select name="minC">${MINC.map(([v, t]) => `<option value="${v}"${v === +(p.minC || 0) ? ' selected' : ''}>${t}</option>`).join('')}</select></label>${r(
    'late',
    '밤 10시 넘어 들어오는 날',
    [
      ['0', '거의 없음'],
      ['1', '주 1~2번'],
      ['3', '주 3번 이상'],
    ],
    p.late,
  )}<label class="ck0"><input type="checkbox" name="pet"${p.pet ? ' checked' : ''}>반려동물과 함께 살아요</label><fieldset><legend>더 중요한 것 <small>3개까지, 안 골라도 돼요</small></legend><div class="cps0">${Object.entries(
    FEAT,
  )
    .map(
      ([k, n]) =>
        `<label><input type="checkbox" name="picks" value="${k}"${p.picks.includes(k) ? ' checked' : ''}><span>${n}</span></label>`,
    )
    .join('')}</div></fieldset>`;
};
let FPT = null;
function bindF() {
  FPT = P().pt;
  suggest($('fp'), x => (FPT = { n: x.n, lat: x.lat, lng: x.lng }), true);
  $('fp').addEventListener('input', () => (FPT = null));
}
function readF(form) {
  const f = new FormData(form),
    v = $('fp').value.trim();
  if (v && !FPT) {
    const x = (lookup(v, true)[0] || {}).p;
    if (!x) {
      toast('다니는 곳을 찾지 못했어요. 목록에서 골라주세요');
      $('fp').focus();
      return null;
    }
    FPT = { n: x.n, lat: x.lat, lng: x.lng };
  }
  const picks = f.getAll('picks');
  if (picks.length > 3) {
    toast('더 중요한 것은 3개까지만 골라주세요');
    return null;
  }
  return {
    stage: f.get('stage'),
    who: f.get('who'),
    pt: v ? FPT : null,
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
function join() {
  if (ME()) {
    swap(url.my);
    go();
    return;
  }
  $('app').innerHTML =
    `<div class="pg jn"><div class="hd"><div><h1><em>가입하면</em> 바로 골라드려요</h1><p>조건은 언제든 바꿀 수 있어요.</p></div></div><form id="jf" class="fm1 cd"><div class="fr2"><label>아이디<input name="username" maxlength="150" autocomplete="username" autocapitalize="none" spellcheck="false" pattern="[A-Za-z0-9@.+\\-_]+" title="영어, 숫자, @ . + - _ 만 쓸 수 있어요" required></label><label>닉네임<input name="nick" maxlength="12" required placeholder="커뮤니티에서도 쓰여요"></label><label>비밀번호<input name="password1" type="password" minlength="8" autocomplete="new-password" required placeholder="8자 이상"></label><label>비밀번호 확인<input name="password2" type="password" minlength="8" autocomplete="new-password" required></label></div>${FLD(P())}<button class="btn wide">가입하고 시작하기</button><p class="sm">가입하면 <a class="lk" href="/etc/terms/" target="_blank">이용약관</a>과 <a class="lk" href="/etc/privacy/" target="_blank">개인정보처리방침</a>에 동의하는 것으로 봐요.</p></form></div>`;
  bindF();
  $('jf').onsubmit = async e => {
    e.preventDefault();
    const f = new FormData(e.target),
      p = readF(e.target),
      b = e.submitter || e.target.querySelector('button');
    if (!p) return;
    if (f.get('password1') !== f.get('password2')) return toast('비밀번호 두 개가 서로 달라요');
    b.disabled = true;
    const o = await post(url.save + 'join/', {
      username: f.get('username').trim(),
      nick: f.get('nick').trim(),
      password1: f.get('password1'),
      password2: f.get('password2'),
      prof: p,
    });
    b.disabled = false;
    if (!o) return;
    const n = new URLSearchParams(location.search).get('next') || '';
    location.href = /^\/(?![\/\\])/.test(n) ? n : url.index;
  };
}
function reset() {
  Object.assign(LF0, { sel: null, v: null, sort: '', n: 30, mine: true, dong: null, si: '' });
  Object.assign(BF, { form: null, d: null, h: null });
  Object.assign(TF, { sel: null, hard: [], v: null });
  CT.d = null;
  CT.stage = null;
}
function sheet(t, h) {
  const s = $('sheet');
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
  sheet(
    '내 조건',
    `<form id="pf" class="fm1"><label>닉네임<input name="nick" maxlength="12" required value="${esc(mem.me)}"></label>${FLD(P())}<button class="btn wide">저장</button></form>`,
  );
  bindF();
  $('pf').onsubmit = async e => {
    e.preventDefault();
    const v = new FormData(e.target).get('nick').trim(),
      p = readF(e.target);
    if (!p || !v) return;
    if (v !== mem.me) {
      if (!(await post(url.save + 'save/', { nick: v }))) return;
      mem.me = v;
      mem.at = null;
    }
    const old = U().prof;
    U().prof = { ...U().prof, ...p };
    if (!(await saveNow())) {
      U().prof = old;
      return;
    }
    reset();
    closeS();
    if (/mypage\/./.test(here())) swap(url.my);
    go();
    toast('저장했어요. 모든 화면에 적용돼요');
  };
}
