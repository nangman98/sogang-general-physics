// 33–35장 기록 그래프 칸(2026-12-08). 33, 34, 35장 폴더에 같은 내용으로 둔다.
// 4변 테두리, 옅은 격자, 바깥 눈금과 숫자, 축 이름, 칸 밖을 자르는 clip. set(x0, x1, y0, y1)로 끝값을 바꾸면 눈금을 다시 단다.
// 기록 점, 교재 식 기준선, 지금 값 표시는 P.layer(잘림) 안에 그린다. 범례는 legend로 칸 위 오른쪽에 한 줄로 단다.
import { stepOf } from '../../core/simshell.js';

export const SERIF = 'Times New Roman, serif', INK = '#1a1a1a';
// 기울인 기호와 아래첨자(그 뒤 글은 다시 제 높이)
export const it = s => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">${s}</tspan>`;
export const sb = (base, s) => `${it(base)}<tspan font-size="0.75em" dy="4">${s}</tspan><tspan dy="-4">​</tspan>`;
// 눈금 숫자. 소수 끝 0을 빼고 음수는 U+2212
export const tick = v => String(+v.toPrecision(6)).replace('-', '−');

export function panel(k, { L, T, R, B, xname, yname, id }) {
  const { el } = k, small = { 'font-size': 13, fill: '#555555' };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const grid = el('g');
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id }));
  const xt = el('text', { x: R, y: B + 36, 'text-anchor': 'end', 'font-size': 15, fill: INK }); xt.innerHTML = xname;
  const yt = el('text', { x: L - 4, y: T - 9, 'font-size': 15, fill: INK }); yt.innerHTML = yname;
  const P = { L, T, R, B, x0: 0, x1: 1, y0: 0, y1: 1, clip: `url(#${id})`, xt, yt };
  P.gx = v => L + (R - L) * (v - P.x0) / (P.x1 - P.x0);
  P.gy = v => B - (B - T) * (v - P.y0) / (P.y1 - P.y0);
  P.layer = el('g', { 'clip-path': P.clip });
  P.set = (x0, x1, y0, y1, sx = stepOf(x0, x1), sy = stepOf(y0, y1)) => {
    if (x0 === P.x0 && x1 === P.x1 && y0 === P.y0 && y1 === P.y1 && grid.childNodes.length) return;
    Object.assign(P, { x0, x1, y0, y1 }); grid.replaceChildren();
    for (let j = Math.ceil(x0 / sx - 1e-9); j * sx <= x1 + 1e-9 * Math.abs(x1 || 1); j++) {
      const v = +(j * sx).toPrecision(12), X = P.gx(v);
      el('line', { x1: X, y1: T, x2: X, y2: B, stroke: Math.abs(v) < 1e-9 && x0 < 0 ? '#9a9a9a' : '#ececec' }, grid);
      el('line', { x1: X, y1: B, x2: X, y2: B + 5, stroke: INK }, grid);
      el('text', { x: X, y: B + 18, 'text-anchor': 'middle', ...small }, grid).textContent = tick(v);
    }
    for (let j = Math.ceil(y0 / sy - 1e-9); j * sy <= y1 + 1e-9 * Math.abs(y1 || 1); j++) {
      const v = +(j * sy).toPrecision(12), Y = P.gy(v);
      el('line', { x1: L, y1: Y, x2: R, y2: Y, stroke: Math.abs(v) < 1e-9 && y0 < 0 ? '#9a9a9a' : '#ececec' }, grid);
      el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: INK }, grid);
      el('text', { x: L - 8, y: Y + 4, 'text-anchor': 'end', ...small }, grid).textContent = tick(v);
    }
  };
  // 함수 f의 곡선 경로. 값이 없거나 칸에서 아주 멀면 끊는다.
  P.path = (f, a = P.x0, b = P.x1, n = 240) => {
    let d = '', pen = false;
    const span = P.y1 - P.y0;
    for (let i = 0; i <= n; i++) {
      const x = a + (b - a) * i / n, y = f(x);
      if (!Number.isFinite(y) || y > P.y1 + 3 * span || y < P.y0 - 3 * span) { pen = false; continue; }
      d += `${pen ? 'L' : 'M'}${P.gx(x).toFixed(1)},${P.gy(y).toFixed(1)}`; pen = true;
    }
    return d;
  };
  return P;
}

// 범례 한 줄. 오른쪽 끝 x에서 왼쪽으로 늘어놓는다. items = [{ mark: 'line'|'dash'|'dot'|'ring'|'hollow', color, text }]
export function legend(k, x, y, items, parent) {
  const g = k.el('g', {}, parent);
  for (const { mark, color, text } of items) {
    const t = k.el('text', { x, y: y + 5, 'text-anchor': 'end', 'font-size': 14, fill: INK }, g); t.innerHTML = text;
    x -= t.getBBox().width + 8;
    if (mark === 'line' || mark === 'dash') { k.el('line', { x1: x - 24, x2: x, y1: y, y2: y, stroke: color, 'stroke-width': 2.5, ...(mark === 'dash' ? { 'stroke-dasharray': '6 4' } : {}) }, g); x -= 34; }
    else { k.el('circle', { cx: x - 7, cy: y, r: mark === 'ring' ? 6.5 : 5, fill: mark === 'dot' ? color : '#ffffff', stroke: color, 'stroke-width': mark === 'ring' ? 2.5 : 1.5 }, g); x -= 24; }
  }
  return g;
}

// 기록 점 하나. filled면 채우고 아니면 속 빈 옅은 점(지금 설정과 다른 기록)
export function dot(k, P, x, y, filled = true, color = INK, parent = P.layer) {
  return k.el('circle', { cx: P.gx(x).toFixed(1), cy: P.gy(y).toFixed(1), r: 5, fill: filled ? color : '#ffffff', stroke: color, 'stroke-width': 1.5, opacity: filled ? 1 : 0.55 }, parent);
}

// 원점을 지나는 직선 y = a x의 최소제곱 기울기
export function slopeThroughOrigin(pts) {
  let sxy = 0, sxx = 0;
  for (const [x, y] of pts) { sxy += x * y; sxx += x * x; }
  return sxx > 0 ? sxy / sxx : null;
}
