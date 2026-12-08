// 기록 그래프 칸(24·25·26장이 같은 파일을 장마다 하나씩 둔다, 2026-12-08). "기록" 단추로 찍은 점과 교재 식 기준선을 한 칸에 그린다.
// recPanel(k, { L, T, R, B, id })는 4변 테두리, 바깥 눈금과 숫자, 가로·세로 축 이름, 칸 안 층(기준선, 점, 지금 점, 기울기 글)을 만든다.
// set(x0, x1, y0, y1)로 끝값을 바꾸면 눈금을 다시 단다. gx, gy는 값 → 화면 좌표.
import { stepOf } from '../../core/simshell.js';

export const INK = '#1a1a1a', BLUE = '#0072B2', SERIF = 'Times New Roman, serif';
export const it = (s, size = '1.15em') => `<tspan font-style="italic" font-family="${SERIF}" font-size="${size}">${s}</tspan>`;
export const subs = s => `<tspan font-size="0.72em" dy="0.32em">${s}</tspan><tspan dy="-0.32em"></tspan>`;

// 1·1.25·1.5·2·2.5·3·4·5·6·8 × 10^k 가운데 m 이상인 가장 작은 값(그래프 끝값)
export function upTo(m) {
  if (!(m > 0)) return 1;
  const e = 10 ** Math.floor(Math.log10(m));
  for (const d of [1, 1.25, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= m * (1 - 1e-9)) return +(d * e).toPrecision(6);
  return 10 * e;
}
const tick = v => String(+v.toPrecision(6)).replace('-', '−');

// 원점을 지나는 직선 y = a x 로 맞춘 기울기(최소 제곱). 점이 없거나 x가 모두 0이면 null.
export function slopeThroughOrigin(pts) {
  let sxy = 0, sxx = 0;
  for (const [x, y] of pts) { sxy += x * y; sxx += x * x; }
  return sxx > 0 ? sxy / sxx : null;
}

export function recPanel(k, { L, T, R, B, id }) {
  const { el } = k, small = { 'font-size': 13, fill: '#555555' };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const ticks = el('g');
  const svg = el('g').ownerSVGElement;
  let cp = svg.querySelector(`#${id}`);
  if (!cp) cp = el('clipPath', { id }, svg.querySelector('defs'));
  cp.innerHTML = `<rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/>`;
  const P = { L, T, R, B, x0: 0, x1: 1, y0: 0, y1: 1, key: '' };
  P.gx = v => L + (R - L) * (v - P.x0) / (P.x1 - P.x0);
  P.gy = v => B - (B - T) * (v - P.y0) / (P.y1 - P.y0);
  P.xname = el('text', { x: R, y: B + 38, 'text-anchor': 'end', 'font-size': 15, fill: INK });
  P.yname = el('text', { x: L - 4, y: T - 10, 'font-size': 15, fill: INK });
  const plot = el('g', { 'clip-path': `url(#${id})` });
  P.ref = el('polyline', { fill: 'none', stroke: BLUE, 'stroke-width': 2.5 }, plot);
  P.ref2 = el('polyline', { fill: 'none', stroke: BLUE, 'stroke-width': 2, 'stroke-dasharray': '6 5' }, plot);
  P.pts = el('g', {}, plot);
  P.cur = el('circle', { r: 7, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.6 });
  P.slope = el('text', { x: R - 10, y: B - 12, 'text-anchor': 'end', 'font-size': 15, fill: INK, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' });
  P.set = (x0, x1, y0, y1) => {
    const key = [x0, x1, y0, y1].join();
    if (key === P.key) return;
    Object.assign(P, { x0, x1, y0, y1, key });
    ticks.replaceChildren();
    const sx = stepOf(x0, x1), sy = stepOf(y0, y1);
    for (let v = Math.ceil(x0 / sx - 1e-9) * sx; v <= x1 + 1e-9 * Math.abs(x1 || 1); v += sx) {
      const X = P.gx(v);
      el('line', { x1: X, y1: T, x2: X, y2: B, stroke: Math.abs(v) < 1e-12 ? '#9a9a9a' : '#ececec' }, ticks);
      el('line', { x1: X, y1: B, x2: X, y2: B + 5, stroke: INK }, ticks);
      el('text', { x: X, y: B + 19, 'text-anchor': 'middle', ...small }, ticks).textContent = tick(v);
    }
    for (let v = Math.ceil(y0 / sy - 1e-9) * sy; v <= y1 + 1e-9 * Math.abs(y1 || 1); v += sy) {
      const Y = P.gy(v);
      el('line', { x1: L, y1: Y, x2: R, y2: Y, stroke: Math.abs(v) < 1e-12 ? '#9a9a9a' : '#ececec' }, ticks);
      el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: INK }, ticks);
      el('text', { x: L - 8, y: Y + 4, 'text-anchor': 'end', ...small }, ticks).textContent = tick(v);
    }
  };
  // 기준선 f(x)를 [a, b]에서 그린다(칸 밖은 잘린다).
  P.curve = (line, f, a = P.x0, b = P.x1, n = 200) => {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n, y = f(x);
      if (Number.isFinite(y)) pts.push(`${P.gx(x).toFixed(1)},${Math.max(T - 400, Math.min(B + 400, P.gy(y))).toFixed(1)}`);
    }
    line.setAttribute('points', pts.join(' '));
  };
  // 점 하나. fill이 없으면 속 빈 점.
  P.dot = (x, y, { fill = INK, r = 5, op = 1 } = {}) =>
    el('circle', { cx: P.gx(x).toFixed(1), cy: P.gy(y).toFixed(1), r, fill: fill || '#ffffff', stroke: INK, 'stroke-width': 1.4, opacity: op }, P.pts);
  return P;
}

// 칸 위 오른쪽 범례 한 줄. items = [[글, (cx, cy, g) => 표시]], 오른쪽 끝 x에서 왼쪽으로 놓는다.
export function legendRow(k, items, { x, y, g }) {
  const { el } = k;
  for (const [txt, mark] of items) {
    const t = el("text", { x, y: y + 5, "text-anchor": "end", "font-size": 14, fill: INK }, g); t.innerHTML = txt;
    x -= t.getBBox().width + 8; mark(x - 9, y, g); x -= 30;
  }
}
