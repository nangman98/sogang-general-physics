// 26장 시뮬레이션 장면 공용 그림(직접 그린 SVG). 원통형 전지, 전하 알갱이, 기울인 기호, 끌기, 작은 그래프 축.
// stage(core/simshell.js)가 층을 다시 그릴 때마다 defs도 새로 만든다. id에는 26을 붙여 다른 장과 겹치지 않게 한다.
export const EFLD = '#009E73', QPOS = '#E69F00', QNEG = '#56B4E9', INK = '#1a1a1a', RED = '#840025';

export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="room26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#fafcfd"/></linearGradient>
    <linearGradient id="desk26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dccfb8"/><stop offset="1" stop-color="#c6b593"/></linearGradient>
    <linearGradient id="metal26" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a7b0b9"/><stop offset="0.45" stop-color="#eef1f4"/><stop offset="1" stop-color="#97a1ab"/></linearGradient>
    <linearGradient id="metaltop26" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#c9d0d7"/><stop offset="1" stop-color="#f4f6f8"/></linearGradient>
    <linearGradient id="cell26" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2b2f35"/><stop offset="0.4" stop-color="#5a616b"/><stop offset="1" stop-color="#1f2328"/></linearGradient>
    <linearGradient id="band26" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8860b"/><stop offset="0.4" stop-color="#f3c24f"/><stop offset="1" stop-color="#a87708"/></linearGradient>
    <linearGradient id="cap26" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8b949d"/><stop offset="0.5" stop-color="#e3e7eb"/><stop offset="1" stop-color="#7f8892"/></linearGradient>`;
}

// 기울인 기호와 아래 첨자(예 C_1, V_2). 흰 테두리를 둘러 그림 위에서도 읽힌다.
export function sym(el, color, base, sub = '', size = 20, parent, rest = '') {
  const t = el('text', { fill: color, 'font-size': size, 'font-style': 'italic', 'font-family': 'Times New Roman, serif',
    'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}"${/^\d+$/.test(sub) ? ' font-style="normal"' : ''}>${sub}</tspan>` : '') +
    (rest ? `<tspan font-style="normal" font-family="Pretendard, sans-serif" font-size="${Math.round(size * 0.8)}" ${sub ? `dy="${-Math.round(size * 0.28)}"` : ''}>${rest}</tspan>` : '');
  return t;
}
// 기호 = 값 단위 글(예 "d = 4.00 mm"). 기호만 기울인다.
export function valText(el, x, y, base, sub, rest, size, parent, anchor = 'start', color = INK) {
  const t = sym(el, color, base, sub, size, parent, rest);
  t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('text-anchor', anchor);
  return t;
}

// 끌기. target을 누르면 svg가 포인터를 붙잡고, 끄는 동안 move(SVG 좌표 p)를 부른다.
export function draggable(svg, target, toSvg, { move, start = () => {}, cursor = 'grab' }) {
  let on = false;
  target.style.cursor = cursor;
  target.addEventListener('pointerdown', ev => { ev.preventDefault(); on = true; start(toSvg(ev)); svg.setPointerCapture(ev.pointerId); });
  svg.addEventListener('pointermove', ev => { if (on) move(toSvg(ev)); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { on = false; });
}

// 세운 원통형 전지. (x, y)는 위 끝 가운데, 폭 w, 높이 h. 위가 + 극이다. 몸통에 전위차 글을 쓴다. 돌려주는 text로 글을 바꾼다.
export function cell(el, g, x, y, w, h) {
  const nub = Math.max(5, h * 0.06);
  el('rect', { x: x - w * 0.22, y, width: w * 0.44, height: nub + 2, rx: 2, fill: 'url(#cap26)', stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('rect', { x: x - w / 2, y: y + nub, width: w, height: h - nub, rx: w * 0.12, fill: 'url(#cell26)', stroke: '#111', 'stroke-width': 1.2 }, g);
  el('rect', { x: x - w / 2, y: y + nub, width: w, height: (h - nub) * 0.3, rx: w * 0.12, fill: 'url(#band26)' }, g);
  const plus = el('text', { x, y: y + nub + (h - nub) * 0.2 + 6, 'text-anchor': 'middle', 'font-size': 18, 'font-weight': 700, fill: '#2b2f35' }, g);
  plus.textContent = '+';
  const minus = el('text', { x, y: y + h - 10, 'text-anchor': 'middle', 'font-size': 20, 'font-weight': 700, fill: '#e8eaed' }, g);
  minus.textContent = '−';
  const label = el('text', { x, y: y + nub + (h - nub) * 0.62, 'text-anchor': 'middle', 'font-size': Math.min(15, w * 0.31), 'font-weight': 700, fill: '#ffffff' }, g);
  return { top: y, bottom: y + h, label };
}

// 전하 알갱이. 양전하는 주황, 음전하는 하늘색 채움에 검정 테두리와 부호.
export function chargeDot(el, g, x, y, sign, r = 6) {
  el('circle', { cx: x, cy: y, r, fill: sign > 0 ? QPOS : QNEG, stroke: '#000000', 'stroke-width': 1 }, g);
  const w = r * 0.55;
  el('path', { d: sign > 0 ? `M${x - w},${y} H${x + w} M${x},${y - w} V${y + w}` : `M${x - w},${y} H${x + w}`, stroke: '#000000', 'stroke-width': 1.4 }, g);
}

// 전기력선 화살촉(가운데에 하나). 선은 따로 그린다.
export function headAt(el, g, x, y, ux, uy, color = EFLD, s = 7) {
  const nx = -uy, ny = ux;
  el('path', { d: `M${x + ux * s},${y + uy * s} L${x - ux * s * 0.6 + nx * s * 0.75},${y - uy * s * 0.6 + ny * s * 0.75} L${x - ux * s * 0.6 - nx * s * 0.75},${y - uy * s * 0.6 - ny * s * 0.75} Z`, fill: color }, g);
}

// 그래프 축. 가로 [x0, x1] 값을 px [L, R]에, 세로 [y0, y1] 값을 px [B, T]에 잇는다. 눈금은 stepOf 간격, 이름은 "기호 (단위)" 꼴 HTML.
export function axes(el, g, { L, R, T, B, x0, x1, y0, y1, xname, yname, stepOf, fmtTick = v => String(+v.toPrecision(6)).replace('-', '−') }) {
  const X = v => L + (R - L) * (v - x0) / (x1 - x0), Y = v => B - (B - T) * (v - y0) / (y1 - y0);
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 }, g);
  const sx = stepOf(x0, x1), sy = stepOf(y0, y1), small = { 'font-size': 13, fill: '#555555' };
  for (let v = Math.ceil(x0 / sx - 1e-9) * sx; v <= x1 + 1e-9; v += sx) {
    el('line', { x1: X(v), y1: B, x2: X(v), y2: B + 5, stroke: INK }, g);
    el('line', { x1: X(v), y1: T, x2: X(v), y2: B, stroke: '#ececec' }, g);
    el('text', { x: X(v), y: B + 19, 'text-anchor': 'middle', ...small }, g).textContent = fmtTick(v);
  }
  for (let v = Math.ceil(y0 / sy - 1e-9) * sy; v <= y1 + 1e-9; v += sy) {
    el('line', { x1: L - 5, y1: Y(v), x2: L, y2: Y(v), stroke: INK }, g);
    el('line', { x1: L, y1: Y(v), x2: R, y2: Y(v), stroke: '#ececec' }, g);
    el('text', { x: L - 9, y: Y(v) + 4, 'text-anchor': 'end', ...small }, g).textContent = fmtTick(v);
  }
  if (x0 < 0 && x1 > 0) el('line', { x1: X(0), y1: T, x2: X(0), y2: B, stroke: '#9a9a9a' }, g);
  if (y0 < 0 && y1 > 0) el('line', { x1: L, y1: Y(0), x2: R, y2: Y(0), stroke: '#9a9a9a' }, g);
  el('text', { x: R, y: B + 38, 'text-anchor': 'end', 'font-size': 16 }, g).innerHTML = xname;
  el('text', { x: L, y: T - 10, 'font-size': 16 }, g).innerHTML = yname;
  return { X, Y };
}
