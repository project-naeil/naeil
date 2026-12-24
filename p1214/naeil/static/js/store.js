/* =====================================================================
   내일의 집 - [공통] static/js/store.js  (base.html 에서 모든 페이지에 불러옴)
   ---------------------------------------------------------------------
   찜한 매물 · 비교함 · 비교 기록 · 동네궁합테스트 답 · 체크리스트를 브라우저(localStorage)에 저장
     Store.get()          → 저장된 값 전체 { likes, applies(찜한 청약 공고), cmp, hist, ans, prof, checks, gb, posts, bposts }
       items : 찜 · 비교에 담은 실거래 · 청약의 내용 (등록 매물은 번호만 저장)
       ans : 동네궁합테스트 답 / prof : 생활맞춤 '기준점 설정' 에서 고친 생활패턴 / bposts : 학교 · 회사 글
     Store.update(s => {…}) → 꺼내서 고치고 바로 저장 (헤더 찜 숫자도 같이 바뀜)
   ★ 지금은 이 브라우저에만 남아요. 로그인한 사람은 DB 에 저장하려면
     wish/views.py 의 TODO 처럼 모델(Like · CompareLog)을 만들고 fetch 로 보내 주면 됨
===================================================================== */
(() => {
const KEY = 'naeil';
const DEF = { items: {}, likes: [], cmp: [], hist: [], ans: null, prof: null, applies: [], checks: {}, gb: {}, posts: [], bposts: [] };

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
  if (b) { const n = s.likes.length + s.applies.length; b.textContent = n; b.hidden = !n; }
}
// 배열에 있으면 빼고 없으면 넣기 (찜 · 담기 버튼)
const toggle = (arr, v) => { const i = arr.indexOf(v); i >= 0 ? arr.splice(i, 1) : arr.push(v); return i < 0; };

// [수정 2026-12-24] 생활맞춤 1단계 이름 : 직장인 = 통근 동네 찾기 / 대학생 = 통학 동네 찾기 / 그 외 = 가까운 동네 찾기
//   단계 표시 · 전체 메뉴 · 페이지 제목 · 브라우저 탭 제목을 같이 바꿈 (서버는 누가 보는지 몰라서 html 에는 '통근 동네' 로 적혀 있음)
const DONG_NAME = { worker: '통근 동네', student: '통학 동네', etc: '가까운 동네' };
function stepName() {
  const s = get(), U = window.URLS || {}, name = DONG_NAME[(s.prof && s.prof.who) || (s.ans && s.ans.who)] || DONG_NAME.worker;
  const put = e => { if (e) e.firstChild.nodeValue = name + ' 찾기 '; };   // 뒤에 붙은 '메인' 표시는 그대로
  put(document.querySelector(`.cm-steps a[href="${U.cbase}"] b`)); put(document.querySelector(`.dr-sub a[href="${U.cbase}"]`));
  const t = location.pathname === U.cbase ? name + ' 찾기' : location.pathname === U.cdong ? name : '';
  if (t) { document.title = document.title.replace(/^.*?(?= \|)/, t); const h = document.querySelector('.sub-top h1'); if (h) h.textContent = t; }
  return name;
}

window.Store = { get, save, update, badge, toggle, stepName };
badge();
stepName();
})();
