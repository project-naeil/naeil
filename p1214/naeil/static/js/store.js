/* =====================================================================
   내일의 집 - [공통] static/js/store.js  (base.html 에서 모든 페이지에 불러옴)
   ---------------------------------------------------------------------
   찜한 매물 · 비교함 · 비교 기록 · 동네궁합테스트 답 · 체크리스트를 브라우저(localStorage)에 저장
     Store.get()          → 저장된 값 전체 { likes, cmp, hist, ans, prof, checks, gb, posts, bposts }
       ans : 동네궁합테스트 답 / prof : 생활맞춤 '기준점 설정' 에서 고친 생활패턴 / bposts : 학교 · 회사 글
     Store.update(s => {…}) → 꺼내서 고치고 바로 저장 (헤더 찜 숫자도 같이 바뀜)
   ★ 지금은 이 브라우저에만 남아요. 로그인한 사람은 DB 에 저장하려면
     wish/views.py 의 TODO 처럼 모델(Like · CompareLog)을 만들고 fetch 로 보내 주면 됨
===================================================================== */
(() => {
const KEY = 'naeil';
const DEF = { likes: [], cmp: [], hist: [], ans: null, prof: null, checks: {}, gb: {}, posts: [], bposts: [] };

function get() {
  try { return { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; }
  catch (e) { return { ...DEF }; }   // 시크릿 창 등 저장이 막혀 있어도 화면은 동작
}
function save(s) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* 저장 못 해도 계속 */ }
  badge(s);
}
function update(fn) { const s = get(); fn(s); save(s); return s; }
// 헤더 하트 옆 숫자 = 찜한 매물 개수 (base.html 의 #wishCnt)
function badge(s = get()) {
  const b = document.getElementById('wishCnt');
  if (b) { b.textContent = s.likes.length; b.hidden = !s.likes.length; }
}
// 배열에 있으면 빼고 없으면 넣기 (찜 · 담기 버튼)
const toggle = (arr, v) => { const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); return i < 0; };

// [추가 2026-12-24] 생활맞춤 2단계 이름 : 직장인 = 통근 동네 / 대학생 = 통학 동네 / 그 외 = 가까운 동네
//   단계 표시 · 전체 메뉴 · 브라우저 탭 제목을 같이 바꿈 (서버는 누가 보는지 몰라서 html 에는 '통근 동네' 로 적혀 있음)
const STEP2 = { worker: '통근 동네', student: '통학 동네', etc: '가까운 동네' };
function stepName() {
  const s = get(), name = STEP2[(s.prof && s.prof.who) || (s.ans && s.ans.who)] || STEP2.worker, url = (window.URLS || {}).cdong;
  document.querySelectorAll(`.cm-steps a[href="${url}"] b, .dr-sub a[href="${url}"]`).forEach(e => { e.textContent = name; });
  if (location.pathname === url) document.title = document.title.replace(/^.*?(?= \|)/, name);
  return name;
}

window.Store = { get, save, update, badge, toggle, stepName };
badge();
stepName();
})();
