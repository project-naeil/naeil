/* =====================================================================
   save.js : DB 에 저장하기
   save()        바뀐 것(조건 · 찜 · 예산안 · 비용 기준)만 골라서 /member/api/save/ 로 보냄
   post(주소, 값) JSON 으로 보내고 답을 받음. 잘못되면 화면 아래에 이유를 보여 주고 null
   ===================================================================== */
const token = () => (document.cookie.match(/(?:^|; )csrftoken=([^;]+)/) || [])[1] || $('csrf').value;
async function post(u, d, quiet) {
  let r,
    o = {};
  try {
    r = await fetch(u, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', 'X-CSRFToken': token() },
      body: JSON.stringify(d),
    });
    o = await r.json().catch(() => ({}));
  } catch (e) {
    if (!quiet) toast('인터넷 연결을 확인해 주세요');
    return null;
  }
  if (r.status === 401) {
    toast('로그인이 풀렸어요. 다시 로그인해 주세요');
    return null;
  }
  if (!r.ok) {
    toast(o.error || '저장하지 못했어요. 잠시 뒤 다시 해 주세요');
    return null;
  }
  return o;
}
const SKEYS = ['prof', 'likes', 'plans', 'fee', 'util', 'loan', 'rate', 'std'],
  shot = () => Object.fromEntries(SKEYS.map(k => [k, JSON.stringify(USER[k])]));
let SAVED = shot(),
  saveT;
function save() {
  if (!ME()) return;
  clearTimeout(saveT);
  saveT = setTimeout(saveNow, 400);
}
async function saveNow() {
  clearTimeout(saveT);
  saveT = null;
  if (!ME()) return true;
  const now = shot(),
    ks = SKEYS.filter(k => now[k] !== SAVED[k]);
  if (!ks.length) return true;
  const d = Object.fromEntries(
    ks.map(k => [
      k,
      k === 'prof'
        ? P()
        : k === 'likes'
          ? USER.likes.map(i => {
              const h = HID && HID.get(i);
              return { id: i, title: h ? `${h.d.gu} ${h.d.dong} ${cls(h)} ${price(h)}` : '' };
            })
          : USER[k],
    ]),
  );
  const old = SAVED;
  SAVED = { ...SAVED, ...Object.fromEntries(ks.map(k => [k, now[k]])) };
  if (await post(url.save + 'save/', d)) return true;
  SAVED = { ...SAVED, ...Object.fromEntries(ks.map(k => [k, old[k]])) };
  return false;
}
addEventListener('pagehide', () => {
  if (saveT) saveNow();
});
async function logout() {
  await saveNow();
  const f = document.createElement('form');
  f.method = 'post';
  f.action = '/member/logout/';
  f.innerHTML = `<input name="csrfmiddlewaretoken" value="${token()}">`;
  document.body.append(f);
  f.submit();
}
