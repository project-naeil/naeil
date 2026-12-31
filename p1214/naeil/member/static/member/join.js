/* =====================================================================
   join.js : 회원가입 화면의 이메일 인증 (번호 만들기 · 확인은 member/mail.py)
   ===================================================================== */
{
  const f = $('jf'),
    mail = f.elements.email,
    code = $('mcode'),
    sendB = $('msend'),
    okB = $('mok'),
    row = $('mrow'),
    say = $('msay');
  let done = f.dataset.mail || '', // 인증이 끝난 이메일
    timer;
  const val = () => mail.value.trim().toLowerCase(),
    tell = (t, c = '') => {
      say.textContent = t;
      say.className = `msay ${c}`;
    };
  function show() {
    const y = !!done && val() === done;
    sendB.hidden = y;
    if (y) {
      clearInterval(timer);
      row.hidden = true;
      tell('이메일을 인증했어요', 'ok');
    }
    return y;
  }
  function count(live, wait, test) {
    const t0 = Date.now(),
      tick = () => {
        const s = Math.floor((Date.now() - t0) / 1000),
          l = live - s;
        sendB.disabled = s < wait;
        sendB.textContent = s < wait ? `다시 받기 ${wait - s}초` : '다시 받기';
        $('mtime').textContent = l > 0 ? `${Math.floor(l / 60)}:${String(l % 60).padStart(2, '0')}` : '시간 지남';
        if (l <= 0) clearInterval(timer);
      };
    clearInterval(timer);
    timer = setInterval(tick, 1000);
    tick();
    tell(test ? '연습 중이라 메일은 안 가요. 서버를 켠 검은 창에 나온 번호를 적어 주세요' : '메일로 보낸 번호 6자리를 적어 주세요. 안 보이면 스팸함도 확인해 주세요');
  }
  async function ask(b, u, d) {
    b.disabled = true;
    let r = null;
    try {
      const x = await fetch(u, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-CSRFToken': token() },
        body: JSON.stringify(d),
      });
      r = await x.json().catch(() => ({}));
      if (!x.ok) {
        tell(r.error || '잠시 뒤 다시 해 주세요', 'no');
        r = null;
      }
    } catch (e) {
      tell('인터넷 연결을 확인해 주세요', 'no');
    }
    b.disabled = false;
    return r;
  }
  sendB.onclick = async () => {
    if (!mail.reportValidity()) return;
    const to = val(),
      r = await ask(sendB, '/member/mail/send/', { email: to });
    if (!r) return;
    if (val() !== to) return tell('이메일이 바뀌었어요. 인증번호를 다시 받아 주세요', 'no');
    row.hidden = false;
    code.value = '';
    code.focus();
    row.dataset.to = to;
    count(r.live, r.wait, r.test);
  };
  okB.onclick = async () => {
    if (!/^\d{6}$/.test(code.value.trim())) return tell('인증번호 6자리를 적어 주세요', 'no');
    if (!(await ask(okB, '/member/mail/check/', { code: code.value.trim() }))) return;
    done = row.dataset.to;
    show();
  };
  code.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    okB.click();
  });
  mail.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || show()) return;
    e.preventDefault();
    if (!sendB.disabled) sendB.click();
  });
  // 이메일을 고치면 인증도 다시
  mail.addEventListener('input', () => {
    if (show()) return;
    clearInterval(timer);
    row.hidden = true;
    sendB.disabled = false;
    sendB.textContent = '인증번호 받기';
    tell('');
  });
  f.addEventListener('submit', e => {
    if (show()) return;
    e.preventDefault();
    tell('이메일 인증을 먼저 해 주세요', 'no');
    (row.hidden ? mail : code).focus();
  });
  show();
}
