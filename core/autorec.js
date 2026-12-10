// 연속 기록. "기록"을 한 번 누르면 켜지고 다시 누르면 꺼진다. 켜져 있는 동안 every 초마다 take()를 부른다.
// ready()가 빈 문자열이 아니면 그동안은 찍지 않고, 그 문자열을 #why에 보인다(측정 도구를 맞추기 전, 평균 시간이 짧을 때 등).
// take()는 점을 찍었으면 true를 돌려준다. 같은 설정의 같은 값은 take() 안에서 건너뛴다.
// clock을 주면 기록을 켤 때 멈춰 있던 재생도 시작한다(시간이 흘러야 값이 생기는 시뮬레이션). ↺(#reset)를 누르면 기록도 꺼진다.
export function autoRecord({ take, ready = () => '', every = 1, clock = null, btn = document.getElementById('rec'), why = document.getElementById('why') }) {
  let on = false, next = 0, raf = 0;
  const label = btn.textContent.trim() || '기록';
  const show = () => {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.textContent = on ? `${label} 멈춤` : label;
    btn.disabled = false;
  };
  const tick = now => {
    if (!on) return;
    const w = ready();
    if (why) why.textContent = w;
    if (!w && now >= next) { take(); next = now + every * 1000; }
    raf = requestAnimationFrame(tick);
  };
  const api = {
    get on() { return on; },
    start() { if (on) return; on = true; if (clock && !clock.running) clock.start(); next = 0; show(); raf = requestAnimationFrame(tick); },
    stop() { on = false; cancelAnimationFrame(raf); show(); if (why) why.textContent = ready(); },
  };
  btn.addEventListener('click', () => (on ? api.stop() : api.start()));
  document.getElementById('reset')?.addEventListener('click', () => api.stop());
  show();
  return api;
}
