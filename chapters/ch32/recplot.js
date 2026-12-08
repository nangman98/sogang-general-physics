// 30–32장 시뮬레이션의 "기록" 그래프 칸(2026-12-08). 학생이 기록 단추로 찍은 점과 교재 식 기준선을 함께 그린다.
// 축은 0부터 시작하는 선형 눈금이고 set(xm, ym)으로 끝값을 바꾸면 눈금을 다시 단다. 칸 안 요소는 clip 층 g에 그린다.
import { stepOf, minus } from '../../core/simshell.js';

const INK = '#1a1a1a';
let uid = 0;
const short = v => minus(+v.toPrecision(4));

// 반환 { gx, gy, set, g, L, T, R, B, dots(list), line(el, f, n) }
export function recPanel(k, { L, T, R, B, xname, yname, color = INK }) {
  const { el } = k, small = { 'font-size': 13, fill: '#555555' }, id = `rp${++uid}_${Math.round(T)}`;
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const ticks = el('g');
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id }));
  el('text', { x: R, y: B + 36, 'text-anchor': 'end', 'font-size': 15, fill: INK }).innerHTML = xname;
  el('text', { x: L - 4, y: T - 9, 'font-size': 15, fill: color }).innerHTML = yname;
  const g = el('g', { 'clip-path': `url(#${id})` });
  const P = { L, T, R, B, g, xm: 1, ym: 1, gx: v => L + (R - L) * v / P.xm, gy: v => B - (B - T) * v / P.ym };
  P.set = (xm, ym) => {
    if (xm === P.xm && ym === P.ym && ticks.childNodes.length) return false;
    P.xm = xm; P.ym = ym; ticks.replaceChildren();
    const sx = stepOf(0, xm), sy = stepOf(0, ym);
    for (let v = 0; v <= xm * (1 + 1e-9); v += sx) {
      const X = P.gx(v);
      el('line', { x1: X, y1: T, x2: X, y2: B, stroke: '#ececec' }, ticks);
      el('line', { x1: X, y1: B, x2: X, y2: B + 5, stroke: INK }, ticks);
      el('text', { x: X, y: B + 18, 'text-anchor': 'middle', ...small }, ticks).textContent = short(v);
    }
    for (let v = 0; v <= ym * (1 + 1e-9); v += sy) {
      const Y = P.gy(v);
      el('line', { x1: L, y1: Y, x2: R, y2: Y, stroke: '#ececec' }, ticks);
      el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: INK }, ticks);
      el('text', { x: L - 8, y: Y + 4, 'text-anchor': 'end', ...small }, ticks).textContent = short(v);
    }
    return true;
  };
  // 기준선. f(x)를 0–xm에서 n점으로(값이 없으면 끊는다)
  P.id = id;
  P.curve = (line, f, n = 200, x0 = 0) => {
    const seg = [];
    for (let i = 0; i <= n; i++) { const x = x0 + (P.xm - x0) * i / n, y = f(x); if (Number.isFinite(y)) seg.push(`${P.gx(x).toFixed(1)},${P.gy(Math.min(y, 3 * P.ym)).toFixed(1)}`); }
    line.setAttribute('points', seg.join(' '));
  };
  P.layer = el('g');
  // 기록 점. list = [{ x, y, fill, stroke }]. 칸 밖 값은 테두리에 붙인다
  P.dots = list => {
    P.layer.replaceChildren();
    for (const d of list) el('circle', { cx: Math.min(R, Math.max(L, P.gx(d.x))), cy: Math.min(B, Math.max(T, P.gy(d.y))), r: d.r ?? 5, fill: d.fill ?? INK, stroke: d.stroke ?? '#ffffff', 'stroke-width': 1.4 }, P.layer);
  };
  return P;
}

// 범례 한 줄씩. items = [{ color, dash, dot, hollow, text }]. (x, y)는 왼쪽 위.
export function legend(k, x, y, items, { width } = {}) {
  const { el } = k, g = el('g'), rows = items.length;
  const box = el('rect', { x, y, width: width ?? 200, height: 10 + rows * 21, rx: 4, fill: '#ffffff', 'fill-opacity': 0.92, stroke: '#d9d9d9' }, g);
  let wmax = 0;
  items.forEach((it, i) => {
    const yy = y + 20 + i * 21;
    if (it.dot) el('circle', { cx: x + 24, cy: yy - 4, r: 5, fill: it.hollow ? '#ffffff' : it.color, stroke: it.hollow ? it.color : '#ffffff', 'stroke-width': it.hollow ? 2 : 1.2 }, g);
    else el('line', { x1: x + 10, y1: yy - 4, x2: x + 38, y2: yy - 4, stroke: it.color, 'stroke-width': 2.6, ...(it.dash ? { 'stroke-dasharray': it.dash } : {}) }, g);
    const t = el('text', { x: x + 46, y: yy, 'font-size': 14, fill: INK }, g); t.innerHTML = it.text;
    wmax = Math.max(wmax, t.getComputedTextLength?.() || 100);
  });
  if (width == null) box.setAttribute('width', (wmax + 56).toFixed(0));
  return g;
}
