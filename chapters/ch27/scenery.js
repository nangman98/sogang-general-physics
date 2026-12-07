// 27장 시뮬레이션 장면 공용 그림(직접 그린 SVG). 구리 도선, 원통 전지, 저항, 축전기 판, 칼 스위치, 전하 운반자 점, 기울인 기호.
// stage(core/simshell.js)가 층을 다시 그릴 때마다 defs도 새로 만든다. id에는 27을 붙여 다른 장과 겹치지 않게 한다.
import { stepOf, minus } from '../../core/simshell.js';

export const SERIF = 'Times New Roman, serif';
export const INK = '#1a1a1a';
export const scaleOf = (w, h) => Math.max(1, Math.min(1.7, Math.min(h, 0.75 * w) / 260));

export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="bg27" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#f8fafc"/></linearGradient>
    <linearGradient id="board27" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3ead8"/><stop offset="1" stop-color="#e4d6bb"/></linearGradient>
    <linearGradient id="cell27" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2d3640"/><stop offset="0.35" stop-color="#5d6b78"/><stop offset="1" stop-color="#252c33"/></linearGradient>
    <linearGradient id="cap27" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d6a2c"/><stop offset="0.4" stop-color="#e0c27a"/><stop offset="1" stop-color="#8d6a2c"/></linearGradient>
    <linearGradient id="nub27" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8f979e"/><stop offset="0.45" stop-color="#eef1f3"/><stop offset="1" stop-color="#8f979e"/></linearGradient>
    <linearGradient id="res27" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b99a6a"/><stop offset="0.4" stop-color="#ecd7ae"/><stop offset="1" stop-color="#a88757"/></linearGradient>
    <linearGradient id="resh27" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b99a6a"/><stop offset="0.4" stop-color="#ecd7ae"/><stop offset="1" stop-color="#a88757"/></linearGradient>
    <linearGradient id="plate27" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e7ea"/><stop offset="0.5" stop-color="#a9b1b8"/><stop offset="1" stop-color="#d3d8dc"/></linearGradient>`;
}

// 글자에 흰 테두리
export const halo = (t, wd = 4) => { for (const [k, v] of Object.entries({ stroke: '#ffffff', 'stroke-width': wd, 'stroke-linejoin': 'round', 'paint-order': 'stroke' })) t.setAttribute(k, v); return t; };
// 기울인 기호와 아래 첨자(예 R_1, V_C)
export function sym(el, color, base, sub = '', size = 20, parent, attrs = {}) {
  const t = el('text', { fill: color, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': SERIF, 'text-anchor': 'middle', ...attrs }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.28)}" font-style="${/^\d|eq/.test(sub) ? 'normal' : 'italic'}">${sub}</tspan>` : '');
  return halo(t);
}
// 보통 글자(한글, 수치)
export function txt(el, s, x, y, size, parent, attrs = {}) {
  const t = el('text', { x, y, 'font-size': size, fill: INK, ...attrs }, parent);
  t.textContent = s;
  return halo(t, 3.5);
}

// 구리 도선. 어두운 테두리 위에 구리색, 가운데 밝은 줄.
export function wire(el, g, pts, K = 1) {
  const d = 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L');
  el('path', { d, fill: 'none', stroke: '#6b4520', 'stroke-width': 6 * K, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
  el('path', { d, fill: 'none', stroke: '#c8823f', 'stroke-width': 4 * K, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
  el('path', { d, fill: 'none', stroke: '#efc18f', 'stroke-width': 1.2 * K, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
}
// 이음 점(납땜)
export const joint = (el, g, x, y, K = 1) => el('circle', { cx: x, cy: y, r: 5 * K, fill: '#9aa3ab', stroke: '#4b5258', 'stroke-width': 1.2 }, g);

// 세로로 세운 원통 전지. 위(yTop)가 + 극, 아래(yBot)가 − 극이다. 폭 bw. + 극 쪽 띠와 꼭지, 몸통에 + −를 적는다.
export function battery(el, g, x, yTop, yBot, K = 1, bw = 34 * K) {
  const nub = 5 * K, top = yTop + nub;
  el('rect', { x: x - bw * 0.2, y: yTop, width: bw * 0.4, height: nub + 2, rx: 2, fill: 'url(#nub27)', stroke: '#4b5258', 'stroke-width': 1 }, g);
  el('rect', { x: x - bw / 2, y: top, width: bw, height: yBot - top, rx: 5 * K, fill: 'url(#cell27)', stroke: '#1d2328', 'stroke-width': 1.2 }, g);
  el('rect', { x: x - bw / 2, y: top, width: bw, height: (yBot - top) * 0.3, rx: 5 * K, fill: 'url(#cap27)', stroke: '#1d2328', 'stroke-width': 1.2 }, g);
  el('rect', { x: x - bw / 2 + 1, y: yBot - 4 * K, width: bw - 2, height: 4 * K, fill: 'url(#nub27)' }, g);
  const f = Math.min(16 * K, bw * 0.55);
  el('text', { x, y: top + (yBot - top) * 0.15 + f * 0.35, 'text-anchor': 'middle', 'font-size': f, 'font-weight': 700, fill: '#2d2410' }, g).textContent = '+';
  el('text', { x, y: yBot - (yBot - top) * 0.14 + f * 0.3, 'text-anchor': 'middle', 'font-size': f, 'font-weight': 700, fill: '#eef1f3' }, g).textContent = '−';
}

// (x1, y1)에서 (x2, y2)까지 가로나 세로로 놓은 저항. 가운데 몸통(길이 비율 fr)과 양쪽 금속 다리.
export function resistor(el, g, x1, y1, x2, y2, K = 1, fr = 0.62) {
  const L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L, a = (1 - fr) / 2;
  const P = f => [x1 + (x2 - x1) * f, y1 + (y2 - y1) * f];
  const [ax, ay] = P(a), [bx, by] = P(1 - a), t = 15 * K;
  el('line', { x1, y1, x2: ax, y2: ay, stroke: '#7d858c', 'stroke-width': 2.4 * K }, g);
  el('line', { x1: bx, y1: by, x2, y2, stroke: '#7d858c', 'stroke-width': 2.4 * K }, g);
  const vertical = Math.abs(uy) > Math.abs(ux);
  const box = vertical ? { x: x1 - t / 2, y: Math.min(ay, by), width: t, height: Math.abs(by - ay) } : { x: Math.min(ax, bx), y: y1 - t / 2, width: Math.abs(bx - ax), height: t };
  el('rect', { ...box, rx: t / 2, fill: vertical ? 'url(#res27)' : 'url(#resh27)', stroke: '#6e5431', 'stroke-width': 1.2 }, g);
  // 몸통 위 저항선 무늬(지그재그). 회로도의 저항 기호를 몸통에 얹는다.
  const n = 6, amp = t * 0.28, pts = [];
  for (let k = 0; k <= 2 * n; k++) {
    const f = a + 0.06 + (fr - 0.12) * k / (2 * n), s = k === 0 || k === 2 * n ? 0 : (k % 2 ? amp : -amp);
    const [px, py] = P(f); pts.push([px - uy * s, py + ux * s]);
  }
  el('polyline', { points: pts.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(' '), fill: 'none', stroke: '#5a4223', 'stroke-width': 1.3 * K, 'stroke-linejoin': 'round' }, g);
}

// 꺾은선 길이와 길이 s인 점
export function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
export function pointAt(pts, s) {
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (s <= d || i === pts.length - 1) { const f = d ? Math.max(0, Math.min(1, s / d)) : 0; return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; }
    s -= d;
  }
  return pts[0];
}
// 점 p에 가장 가까운 꺾은선 위 길이
export function nearestS(pts, [x, y]) {
  let best = Infinity, out = 0, acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1], [bx, by] = pts[i], dx = bx - ax, dy = by - ay, d2 = dx * dx + dy * dy || 1;
    const f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / d2)), qx = ax + dx * f, qy = ay + dy * f, e = Math.hypot(x - qx, y - qy);
    if (e < best) { best = e; out = acc + f * Math.sqrt(d2); }
    acc += Math.sqrt(d2);
  }
  return out;
}

// 전하 운반자(전류 방향으로 움직이는 양전하 점, 노란 채움과 검정 테두리). paths는 꺾은선 목록, set(phase)는 간격 gap마다 점을 찍는다.
export function carriers(el, parent, K = 1) {
  const g = el('g', {}, parent), pool = [];
  return {
    g,
    set(paths, phase, gap = 34 * K) {
      let n = 0;
      for (const { pts, off = 0 } of paths) {
        const L = polyLen(pts);
        if (L < 1) continue;
        for (let s = (((phase + off) % gap) + gap) % gap; s < L; s += gap) {
          if (!pool[n]) pool[n] = el('circle', { r: 3.6 * K, fill: '#F0E442', stroke: '#000000', 'stroke-width': 1 }, g);
          const [x, y] = pointAt(pts, s); pool[n].setAttribute('cx', x.toFixed(1)); pool[n].setAttribute('cy', y.toFixed(1)); pool[n].style.display = ''; n++;
        }
      }
      for (let i = n; i < pool.length; i++) pool[i].style.display = 'none';
    },
  };
}

// 그래프 한 칸의 세로축 눈금. gy는 값 → 화면 y.
export function yTicks(el, g, L, lo, hi, gy, fs) {
  const st = stepOf(lo, hi);
  for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) {
    el('line', { x1: L - 5, y1: gy(v), x2: L, y2: gy(v), stroke: INK }, g);
    el('text', { x: L - 9, y: gy(v) + 4, 'text-anchor': 'end', 'font-size': fs, fill: '#555555' }, g).textContent = minus(+v.toPrecision(6));
  }
}
