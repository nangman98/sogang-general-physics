// 15장 시뮬레이션 장면 도우미(2026-11-20). 아래 첨자 붙은 기울인 기호, timeGraphs 칸의 좌표, 끌기.
// 그림은 모두 직접 그린 SVG다.

// 아래 첨자 붙은 기울인 기호(예 x_m, F_g). 흰 테두리를 둘러 줄이나 바닥 위에서도 읽힌다. 뒤에 붙일 글 tail은 바로 세운다.
export function sym(k, color, base, sub = '', size = 20, tail = '') {
  const t = k.el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif',
    'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' });
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '')
    + (tail ? `<tspan dy="${sub ? -Math.round(size * 0.28) : 0}">${tail}</tspan>` : '');
  return t;
}

// timeGraphs(core/simshell.js)와 같은 칸 배치. 가로 t와 i번째 칸(n칸 중)의 세로 값 v를 화면 좌표로 바꾼다.
export function panels({ x = 0, y = 0, w, h, n, tEnd, gap = 30 }) {
  const L = x + 58, R = x + w - 24, top = y + 24, bottom = y + h - 40, ph = (bottom - top - gap * (n - 1)) / n;
  return {
    L, R, top, bottom,
    gx: t => L + (R - L) * t / tEnd,
    gy: (i, lo, hi, v) => { const T = top + i * (ph + gap), B = T + ph, pad = 0.08 * (hi - lo); return B - (B - T) * (v - lo + pad) / (hi - lo + 2 * pad); },
  };
}

// 요소를 끌게 한다. 누르면 pointer를 붙잡고 down(p), 끄는 동안 move(p), 놓으면 up()을 부른다. p는 SVG 좌표다.
export function draggable(k, g, { down = () => {}, move, up = () => {} }) {
  let on = false;
  g.style.cursor = 'grab';
  g.addEventListener('pointerdown', ev => { ev.preventDefault(); on = true; g.setPointerCapture(ev.pointerId); g.style.cursor = 'grabbing'; down(k.toSvg(ev)); });
  g.addEventListener('pointermove', ev => { if (on) move(k.toSvg(ev)); });
  for (const e of ['pointerup', 'pointercancel']) g.addEventListener(e, () => { if (!on) return; on = false; g.style.cursor = 'grab'; up(); });
}
