// 16장 시뮬레이션 장면 도우미(2026-11-20). 줄, 진동자, 벽, x 눈금, 아래 첨자 기호, 끌기, timeGraphs 칸 좌표.
// 그림은 모두 직접 그린 SVG다. 좌표는 화면 픽셀이고 줄의 변위는 가로와 같은 축척으로 그린다.
import { minus, qty } from '../../core/simshell.js';

// 아래 첨자 붙은 기울인 기호(예 y_m, y_1). 흰 테두리를 둘러 줄 위에서도 읽힌다. tail은 첨자 뒤에 바로 세워 붙인다.
export function sym(k, color, base, sub = '', size = 20, tail = '') {
  const t = k.el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif',
    'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'pointer-events': 'none' });
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '')
    + (tail ? `<tspan font-style="normal" font-weight="400" dy="${sub ? -Math.round(size * 0.28) : 0}">${tail}</tspan>` : '');
  return t;
}

// timeGraphs(core/simshell.js)와 같은 칸 배치. 가로 t와 i번째 칸(n칸 중)의 세로 값 v를 화면 좌표로 바꾼다.
export function panels({ x = 0, y = 0, w, h, n, tEnd, gap = 30 }) {
  const L = x + 58, R = x + w - 24, top = y + 24, bottom = y + h - 40, ph = (bottom - top - gap * (n - 1)) / n;
  return {
    L, R, top, bottom, ph, gap,
    gx: t => L + (R - L) * t / tEnd,
    gy: (i, lo, hi, v) => { const T = top + i * (ph + gap), B = T + ph, pad = 0.08 * (hi - lo); return B - (B - T) * (v - lo + pad) / (hi - lo + 2 * pad); },
  };
}

// 요소를 끌게 한다. 누르면 pointer를 붙잡고 down(p), 끄는 동안 move(p), 놓으면 up()을 부른다. p는 SVG 좌표다.
export function draggable(k, g, { down = () => {}, move, up = () => {}, cursor = 'grab' }) {
  let on = false;
  g.style.cursor = cursor;
  g.addEventListener('pointerdown', ev => { ev.preventDefault(); on = true; g.setPointerCapture(ev.pointerId); if (cursor === 'grab') g.style.cursor = 'grabbing'; down(k.toSvg(ev)); });
  g.addEventListener('pointermove', ev => { if (on) move(k.toSvg(ev)); });
  for (const e of ['pointerup', 'pointercancel']) g.addEventListener(e, () => { if (!on) return; on = false; g.style.cursor = cursor; up(); });
}

// 줄 경로. 화면 X0에서 X1까지 n칸으로 나눠 f(X)를 잇는다.
export function curve(X0, X1, f, n = 240) {
  let d = '';
  for (let i = 0; i <= n; i++) { const X = X0 + (X1 - X0) * i / n; d += `${i ? 'L' : 'M'}${X.toFixed(1)},${f(X).toFixed(1)}`; }
  return d;
}

// 줄 한 가닥. 굵은 밧줄 색 위에 가는 밝은 줄을 겹친다. stops = [[화면 X, 불투명도], …]로 끝을 흐리게 해 줄이 더 이어짐을 나타낸다.
export function rope(k, id, K, { stops = [[0, 1], [1, 1]], color = '#3b3632', width = 3.2 } = {}) {
  const x0 = stops[0][0], x1 = stops[stops.length - 1][0];
  k.el('linearGradient', { id, gradientUnits: 'userSpaceOnUse', x1: x0, y1: 0, x2: x1, y2: 0 }).innerHTML =
    stops.map(([X, a]) => `<stop offset="${((X - x0) / (x1 - x0 || 1)).toFixed(4)}" stop-color="${color}" stop-opacity="${a}"/>`).join('');
  const base = k.el('path', { fill: 'none', stroke: `url(#${id})`, 'stroke-width': width * K, 'stroke-linejoin': 'round', 'stroke-linecap': 'round', 'pointer-events': 'none' });
  const glint = k.el('path', { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.28, 'stroke-width': 1 * K, 'stroke-linejoin': 'round', transform: `translate(0,${(-0.8 * K).toFixed(1)})`, 'pointer-events': 'none' });
  return { set(d) { base.setAttribute('d', d); glint.setAttribute('d', d); } };
}

// 진동자. 바닥에 놓인 상자와 위로 뻗은 막대이고 막대 끝 죔쇠가 줄 끝을 잡는다. set(y)로 막대 끝 높이를 옮긴다.
export function oscillator(k, K, x, bottom) {
  const W = 56 * K, H = 30 * K, top = bottom - H, g = k.el('g', { 'pointer-events': 'none' });
  const rod = k.el('rect', { x: x - 3 * K, width: 6 * K, fill: 'url(#rope-steel)', stroke: '#4f5862', 'stroke-width': 1 }, g);
  k.el('rect', { x: x - W / 2, y: top, width: W, height: H, rx: 4 * K, fill: '#4a525c', stroke: '#2c3238', 'stroke-width': 1.5 }, g);
  k.el('rect', { x: x - W / 2 + 6 * K, y: top + 6 * K, width: W - 12 * K, height: H - 14 * K, rx: 2 * K, fill: '#1f2429' }, g);
  k.el('path', { d: `M${x - W / 2 + 10 * K},${top + 6 * K + (H - 14 * K) / 2} q${(W - 20 * K) / 4},${-6 * K} ${(W - 20 * K) / 2},0 t${(W - 20 * K) / 2},0`, fill: 'none', stroke: '#7fd17a', 'stroke-width': 1.6 }, g);
  k.el('rect', { x: x - W / 2 + 4 * K, y: bottom - 3 * K, width: 8 * K, height: 4 * K, fill: '#2c3238' }, g);
  k.el('rect', { x: x + W / 2 - 12 * K, y: bottom - 3 * K, width: 8 * K, height: 4 * K, fill: '#2c3238' }, g);
  const clamp = k.el('circle', { cx: x, r: 4.5 * K, fill: '#d9dee3', stroke: '#4f5862', 'stroke-width': 1.5 }, g);
  return { top, set(y) { rod.setAttribute('y', y.toFixed(1)); rod.setAttribute('height', (top - y + 2).toFixed(1)); clamp.setAttribute('cy', y.toFixed(1)); } };
}

// 빗금 친 벽. 줄은 x에서 벽에 묶인다(고리). side = +1이면 벽이 x 오른쪽에 있다.
export function wall(k, K, x, y, half, side = 1) {
  const W = 20 * K, X = side > 0 ? x : x - W;
  k.el('rect', { x: X, y: y - half, width: W, height: 2 * half, fill: 'url(#rope-hatch)' });
  k.el('line', { x1: x, y1: y - half, x2: x, y2: y + half, stroke: '#6b5d47', 'stroke-width': 2 });
  k.el('circle', { cx: x - side * 3 * K, cy: y, r: 4 * K, fill: 'none', stroke: '#4f5862', 'stroke-width': 2 * K });
}

// 그라데이션과 무늬. 장면마다 한 번 부른다.
export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="rope-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eef9"/><stop offset="1" stop-color="#f7fafd"/></linearGradient>
    <linearGradient id="rope-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d97a1"/><stop offset="0.5" stop-color="#e3e8ec"/><stop offset="1" stop-color="#7f8994"/></linearGradient>
    <pattern id="rope-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#d8cfbf"/><line x1="0" y1="0" x2="0" y2="9" stroke="#a39578" stroke-width="3"/></pattern>`;
}

// x 눈금. 화면 y에 선을 긋고 from부터 to까지 step(m) 간격 숫자를 단다. skip(u)가 참인 눈금은 숫자를 비운다. 오른쪽 끝에 x (m).
export function ruler(k, K, X, y, from, to, step, { skip = () => false, label = true } = {}) {
  const g = k.el('g', { 'pointer-events': 'none' });
  k.el('line', { x1: X(from), y1: y, x2: X(to), y2: y, stroke: '#9a8d76', 'stroke-width': 1.2 }, g);
  for (let u = from; u <= to + 1e-9; u += step) {
    k.el('line', { x1: X(u), y1: y, x2: X(u), y2: y + 6 * K, stroke: '#7d6a4f', 'stroke-width': 1.5 }, g);
    if (!skip(u)) k.el('text', { x: X(u), y: y + 20 * K, 'text-anchor': 'middle', 'font-size': 13 * Math.sqrt(K), fill: '#4a3f30' }, g).textContent = minus(Math.round(u * 100) / 100);
  }
  if (label) k.el('text', { x: X(to) + 10 * K, y: y + 20 * K, 'font-size': 15 * Math.sqrt(K) }, g).innerHTML = qty('x', 'm');
  return g;
}
