// 30장 시뮬레이션 장면 공용 그림(29장 scenery.js에서 가져와 자석, 전지, 저항 색을 더함). 모눈 판, 구리, 기울인 기호, 끌기, 자기장선 그리기.
// stage(core/simshell.js)가 층을 다시 그릴 때마다 defs도 새로 만든다. id에는 30을 붙여 다른 장과 겹치지 않게 한다.
import { COLOR } from '../../core/simkit.js';
import { contour, sampleGrid, pointAlong } from './fieldlines.js';

export const BF = '#CC79A7', INK = '#1a1a1a';

export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="board30" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfaf6"/><stop offset="1" stop-color="#f1efe8"/></linearGradient>
    <radialGradient id="cu30" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="#f7c9a0"/><stop offset="0.55" stop-color="#d4834a"/><stop offset="1" stop-color="#8f4a1f"/></radialGradient>
    <radialGradient id="cuflat30" cx="0.5" cy="0.5" r="0.6"><stop offset="0" stop-color="#e9a877"/><stop offset="1" stop-color="#b66a35"/></radialGradient>
    <radialGradient id="brass30" cx="0.4" cy="0.35" r="0.8"><stop offset="0" stop-color="#f3e3b5"/><stop offset="0.6" stop-color="#c9a95a"/><stop offset="1" stop-color="#8c6f2c"/></radialGradient>
    <linearGradient id="magN30" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a83a32"/><stop offset="0.45" stop-color="#d9675c"/><stop offset="1" stop-color="#8e2a24"/></linearGradient>
    <linearGradient id="magS30" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5b6d80"/><stop offset="0.45" stop-color="#9fb0c2"/><stop offset="1" stop-color="#4c5d70"/></linearGradient>
    <linearGradient id="cuh30" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b88a"/><stop offset="0.5" stop-color="#c8743c"/><stop offset="1" stop-color="#8f4a1f"/></linearGradient>
    <linearGradient id="cell30" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a3f45"/><stop offset="0.45" stop-color="#7d868f"/><stop offset="1" stop-color="#2e3237"/></linearGradient>
    <linearGradient id="ceramic30" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#efe0c2"/><stop offset="0.5" stop-color="#d8c39a"/><stop offset="1" stop-color="#b39a6c"/></linearGradient>
    <linearGradient id="field30" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3e3ee"/><stop offset="1" stop-color="#f8eef5"/></linearGradient>
    <linearGradient id="tube30" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8d6b4"/><stop offset="1" stop-color="#cdb48a"/></linearGradient>`;
}

// 종이 판과 1 cm 모눈. X, Y는 cm → px 변환, (x0, y0)–(x1, y1)는 cm 범위.
export function board(el, w, h, X, Y, x0, x1, y0, y1) {
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#board30)' });
  const g = el('g', { stroke: '#e2ddd0', 'stroke-width': 1 });
  for (let x = Math.ceil(x0); x <= x1; x++) el('line', { x1: X(x), y1: 0, x2: X(x), y2: h }, g);
  for (let y = Math.ceil(y0); y <= y1; y++) el('line', { x1: 0, y1: Y(y), x2: w, y2: Y(y) }, g);
}

// 도선 단면. 구리 원판에 전류 방향 표시(i > 0 ⊙, i < 0 ⊗, 0이면 없음).
export function wireDot(el, parent, x, y, r, i, flat = false) {
  const g = el('g', {}, parent);
  el('circle', { cx: x, cy: y, r, fill: flat ? 'url(#cuflat30)' : 'url(#cu30)', stroke: '#5a2c10', 'stroke-width': Math.max(0.8, r * 0.08) }, g);
  if (r < 3.5 || Math.abs(i) < 1e-9) return g;
  if (i > 0) el('circle', { cx: x, cy: y, r: r * 0.22, fill: INK }, g);
  else el('path', { d: `M${x - r * 0.45},${y - r * 0.45} L${x + r * 0.45},${y + r * 0.45} M${x + r * 0.45},${y - r * 0.45} L${x - r * 0.45},${y + r * 0.45}`, stroke: INK, 'stroke-width': Math.max(1.4, r * 0.16), 'stroke-linecap': 'round' }, g);
  return g;
}

// 기울인 기호와 아래 첨자. 흰 테두리를 둘러 그림 위에서도 읽힌다. vec이면 굵게.
export function sym(el, color, base, sub = '', size = 20, parent, extra = '') {
  const t = el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif',
    'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}">${sub}</tspan>` : '') + extra;
  return t;
}
// 보통 글(한국어, 수치). 흰 테두리.
export function note(el, parent, x, y, size, txt, anchor = 'middle', color = INK) {
  const t = el('text', { x, y, 'font-size': size, fill: color, 'text-anchor': anchor, stroke: '#ffffff', 'stroke-width': 3.5, 'paint-order': 'stroke' }, parent);
  t.innerHTML = txt;
  return t;
}
export const IT = (s, sub = '') => `<tspan font-style="italic" font-family="Times New Roman, serif">${s}</tspan>` + (sub ? `<tspan font-size="0.72em" dy="0.3em" font-style="italic" font-family="Times New Roman, serif">${sub}</tspan><tspan dy="-0.3em"> </tspan>` : '');

// 끌기. target을 누르면 svg가 포인터를 붙잡고, 끄는 동안 move(SVG 좌표 p, 시작 p0)를 부른다.
export function draggable(svg, target, toSvg, { move, start = () => {}, end = () => {}, cursor = 'grab' }) {
  let on = false;
  target.style.cursor = cursor;
  target.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); on = true; svg.setPointerCapture(ev.pointerId); svg.style.cursor = 'grabbing'; start(toSvg(ev)); });
  svg.addEventListener('pointermove', ev => { if (on) move(toSvg(ev)); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { if (!on) return; on = false; svg.style.cursor = ''; end(); });
}

// 손잡이(흰 원, 검은 테두리).
export function grip(el, parent, r) {
  return el('circle', { r, fill: '#ffffff', stroke: INK, 'stroke-width': 2, 'fill-opacity': 0.9 }, parent);
}

// 작은 화살촉(삼각형) 하나. (x, y)가 끝, (ux, uy)가 방향.
export function chevron(el, parent, x, y, ux, uy, size, color) {
  const nx = -uy, ny = ux, b = size * 0.55;
  el('path', { d: `M${x + ux * size * 0.5},${y + uy * size * 0.5} L${x - ux * size * 0.5 + nx * b},${y - uy * size * 0.5 + ny * b} L${x - ux * size * 0.5 - nx * b},${y - uy * size * 0.5 - ny * b} Z`, fill: color }, parent);
}

// 자기장선. A(x, y)(cm 좌표)의 값이 dA의 정수배인 등고선을 그리고 선마다 B 방향 화살촉을 단다.
// Bdir(x, y)는 그 점의 B 방향 [bx, by](cm 좌표, y 위). X, Y는 cm → px. 반환값은 그린 선의 수.
export function fieldLines(el, parent, { A, Bdir, X, Y, x0, x1, y0, y1, nx, ny, dA, color = BF, width = 1.6, arrow = 9, skip = () => false, maxLevels = 80 }) {
  const g = sampleGrid(A, x0, y0, x1, y1, nx, ny);
  let lo = Infinity, hi = -Infinity;
  for (const v of g.v) if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (!(dA > 0) || !Number.isFinite(lo)) return 0;
  let k0 = Math.ceil(lo / dA), k1 = Math.floor(hi / dA);
  if (k1 - k0 > maxLevels) { const mid = Math.round((k0 + k1) / 2); k0 = Math.max(k0, mid - maxLevels / 2); k1 = Math.min(k1, mid + maxLevels / 2); }
  let n = 0;
  const every = Math.max(1, Math.round((k1 - k0 + 1) / 18));   // 선이 많으면 화살촉은 몇 줄에 하나만
  for (let k = k0; k <= k1; k++) {
    for (const ln of contour(g, k * dA)) {
      const pts = ln.pts.filter(([x, y]) => !skip(x, y));
      if (pts.length < 3) continue;
      const P = pts.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`);
      el('polyline', { points: P.join(' '), fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linejoin': 'round', opacity: 0.85 }, parent);
      // 화살촉. 화면 길이가 충분한 선에만, 길면 두 개.
      let len = 0;
      for (let q = 1; q < pts.length; q++) len += Math.hypot(X(pts[q][0]) - X(pts[q - 1][0]), Y(pts[q][1]) - Y(pts[q - 1][1]));
      if (len < 5 * arrow || k % every) continue;
      const fs = len > 400 ? [0.25, 0.75] : [0.5];
      for (const f of fs) {
        const p = pointAlong(pts, (f + 0.13 * (k % 3)) % 1), [bx, by] = Bdir(p.x, p.y), m = Math.hypot(bx, by);
        if (!(m > 0)) continue;
        chevron(el, parent, X(p.x), Y(p.y), bx / m, -by / m, arrow, color);
      }
      n++;
    }
  }
  return n;
}

export { COLOR };
