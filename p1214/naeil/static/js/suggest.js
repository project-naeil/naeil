/* =====================================================================
   내일의 집 - [공통] static/js/suggest.js  [추가 2026-12-24]
   ---------------------------------------------------------------------
   검색칸 아래에 예상 결과를 미리 보여 주는 자동완성 (기준점 설정의 학교 · 회사 / 맞춤매물의 구 · 동)
     Suggest.match('ㅂㅅ', '백석예술대학교')  → 맞으면 0 이상(작을수록 잘 맞음), 아니면 -1
        초성(ㅂㅅ) · 치는 중인 글자(배 → 백 → 백ㅅ → 백서)도 찾음 : 글자를 자음 · 모음으로 풀어서 비교
     Suggest.attach(input, { find: q => [{ t 이름, s 설명, off 못 고름, … }], pick: 고른항목 => {…}, extra: q => Promise })
   ★ 입력칸은 다시 그리지 않고 목록만 바꿈 (한글을 치는 도중에 입력칸을 새로 만들면 'ㅂㅐㄱ' 처럼 글자가 풀어짐)
===================================================================== */
(() => {
const CHO = [...'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'], JUNG = [...'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'], JONG = ['', ...'ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'];
const TWO = { ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ', ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ' };
const norm = s => String(s).normalize('NFC').toLowerCase().replace(/[\s·.,()]/g, '');
const parts = c => { const n = c.charCodeAt(0) - 0xac00; return n >= 0 && n < 11172 ? [CHO[Math.floor(n / 588)], JUNG[Math.floor(n % 588 / 28)], JONG[n % 28]] : [c]; };
const jamo = s => [...norm(s)].flatMap(parts).map(c => TWO[c] || c).join('');
const cho = s => [...norm(s)].map(c => parts(c)[0]).join('');
const memo = new Map();
const keyOf = s => { if (!memo.has(s)) memo.set(s, [jamo(s), cho(s)]); return memo.get(s); };
function match(q, name) {
  const n = norm(q); if (!n) return -1;
  const [j, c] = keyOf(name);
  return /^[ㄱ-ㅎ]+$/.test(n) ? c.indexOf([...n].map(x => TWO[x] || x).join('')) : j.indexOf(jamo(n));
}

let no = 0;
function attach(input, { find, pick, extra, empty }) {
  const id = `sg${++no}`, wrap = document.createElement('span'), list = document.createElement('ul');
  let items = [], cur = -1, seq = 0;
  wrap.className = 'sg'; input.before(wrap); wrap.append(input, list);
  Object.assign(list, { id, className: 'sg-list', hidden: true }); list.setAttribute('role', 'listbox'); list.setAttribute('aria-label', '예상 검색 결과');
  Object.entries({ autocomplete: 'off', role: 'combobox', 'aria-autocomplete': 'list', 'aria-controls': id, 'aria-expanded': 'false' }).forEach(([k, v]) => input.setAttribute(k, v));
  const close = () => { list.hidden = true; cur = -1; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
  const mark = () => { [...list.querySelectorAll('[role=option]')].forEach((li, i) => { li.setAttribute('aria-selected', i === cur); if (i === cur) { li.scrollIntoView({ block: 'nearest' }); input.setAttribute('aria-activedescendant', li.id); } }); };
  function show() {
    list.textContent = '';
    items.forEach((x, i) => {
      const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('small');
      li.id = `${id}-${i}`; li.dataset.i = i; li.setAttribute('role', 'option'); li.setAttribute('aria-disabled', !!x.off); b.textContent = x.t; s.textContent = x.s || ''; li.append(b, s); list.append(li);
    });
    if (!items.length) { const li = document.createElement('li'); li.className = 'none'; li.textContent = empty || '예상되는 곳이 없어요'; list.append(li); }
    list.hidden = false; input.setAttribute('aria-expanded', 'true'); mark();
  }
  function run() {
    const q = input.value.trim(), my = ++seq; cur = -1;
    if (!q) return close();
    items = find(q); show();
    if (extra) extra(q).then(more => { if (my !== seq || list.hidden || !more.length) return; const has = new Set(items.map(x => norm(x.t))); items = [...items, ...more.filter(x => !has.has(norm(x.t)))].slice(0, 10); show(); }).catch(() => {});
  }
  const choose = i => { const x = items[i]; if (!x || x.off) return; input.value = x.t; seq++; close(); pick(x); };
  input.addEventListener('input', run);
  input.addEventListener('focus', () => { if (input.value.trim()) run(); });
  input.addEventListener('blur', close);
  input.addEventListener('keydown', e => {
    if (e.isComposing || e.keyCode === 229) return;          // 한글 조합 중의 Enter · 화살표는 건드리지 않음
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !list.hidden && items.length) { e.preventDefault(); const d = e.key === 'ArrowDown' ? 1 : -1; cur = (cur + d + items.length + (cur < 0 && d < 0 ? 1 : 0)) % items.length; mark(); }
    else if (e.key === 'Enter' && cur >= 0) { e.preventDefault(); choose(cur); }
    else if (e.key === 'Escape' && !list.hidden) { e.stopPropagation(); e.preventDefault(); close(); }
  });
  list.addEventListener('pointerdown', e => e.preventDefault());   // 누르는 동안 입력칸 포커스 유지 (blur 로 먼저 닫히지 않게)
  list.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) choose(+li.dataset.i); });
  return { close };
}
window.Suggest = { match, attach };
})();
