// 34장 시뮬레이션 장면 공용 그림(직접 그린 SVG). 광학대, 촛불, 광선, 라벨 자리 고르기, 끌기.
// stage(core/simshell.js)가 층을 다시 그릴 때마다 defs도 새로 만든다. id에는 34를 붙인다.
import { NS } from '../../core/simkit.js';

export function paints(el) {
  el('defs').innerHTML = `
    <linearGradient id="room34" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f4f8"/><stop offset="1" stop-color="#fbfcfd"/></linearGradient>
    <linearGradient id="rail34" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfe3e7"/><stop offset="0.5" stop-color="#b7bec5"/><stop offset="1" stop-color="#8d959d"/></linearGradient>
    <linearGradient id="wax34" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#efe6cf"/><stop offset="0.45" stop-color="#fffaf0"/><stop offset="1" stop-color="#d9ccae"/></linearGradient>
    <radialGradient id="flame34" cx="0.5" cy="0.72" r="0.6"><stop offset="0" stop-color="#ffffff"/><stop offset="0.35" stop-color="#ffe680"/><stop offset="0.8" stop-color="#ffa630"/><stop offset="1" stop-color="#ff8a1e" stop-opacity="0.6"/></radialGradient>
    <radialGradient id="glow34" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff3b0" stop-opacity="0.75"/><stop offset="1" stop-color="#fff3b0" stop-opacity="0"/></radialGradient>
    <linearGradient id="silver34" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f4f7fa"/><stop offset="0.5" stop-color="#c3ccd4"/><stop offset="1" stop-color="#8a959f"/></linearGradient>
    <linearGradient id="glass34" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfe8f3" stop-opacity="0.85"/><stop offset="0.5" stop-color="#f2fbff" stop-opacity="0.75"/><stop offset="1" stop-color="#b6d9ea" stop-opacity="0.85"/></linearGradient>
    <clipPath id="clip34"><rect id="cliprect34" x="0" y="0" width="10" height="10"/></clipPath>`;
}

// 촛불. 밑동 가운데가 (0, 0)이고 위가 −y다. 높이 H px(불꽃 끝까지), 몸통 높이는 0.68 H. g를 돌려준다(transform으로 옮기고 뒤집는다).
export function candle(el, parent, H) {
  const g = el('g', {}, parent), bw = 0.3 * H, bh = 0.68 * H, fh = 0.27 * H;
  el('ellipse', { cx: 0, cy: -bh - fh * 0.45, rx: fh * 0.9, ry: fh * 0.9, fill: 'url(#glow34)' }, g);
  el('rect', { x: -bw / 2, y: -bh, width: bw, height: bh, rx: 1.5, fill: 'url(#wax34)', stroke: '#6b5d40', 'stroke-width': 1 }, g);
  el('path', { d: `M${-bw / 2},${-bh + 2} q${bw * 0.25},${bh * 0.12} ${bw * 0.35},0 q${bw * 0.2},${bh * 0.2} ${bw * 0.4},0`, fill: 'none', stroke: '#d8cbaa', 'stroke-width': 1 }, g);
  el('line', { x1: 0, y1: -bh, x2: 0, y2: -bh - 0.06 * H, stroke: '#2b2b2b', 'stroke-width': 1.6 }, g);
  // 불꽃 끝이 정확히 −H에 오게 한다(광선이 여기서 나온다).
  el('path', { d: `M0,${-H} C${fh * 0.42},${-H + fh * 0.45} ${fh * 0.38},${-bh - 0.02 * H} 0,${-bh - 0.03 * H} C${-fh * 0.38},${-bh - 0.02 * H} ${-fh * 0.42},${-H + fh * 0.45} 0,${-H} Z`,
    fill: 'url(#flame34)', stroke: '#e07b10', 'stroke-width': 0.8 }, g);
  return g;
}

// 광학대. 바닥 레일과 눈금. X(x)는 cm → px, 0은 거울(렌즈) 자리. 눈금 숫자는 물체 쪽 거리(cm)다.
export function bench(el, parent, { X, s, y, x0, x1, fs, both = false }) {
  const g = el('g', {}, parent);
  el('rect', { x: X(x0), y, width: (x1 - x0) * s, height: 12, rx: 3, fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 1 }, g);
  const step = s * 10 < 34 ? 20 : 10;
  for (let u = Math.ceil(x0 / 5) * 5; u <= x1 + 1e-9; u += 5) {
    const big = u % step === 0;
    el('line', { x1: X(u), y1: y, x2: X(u), y2: y + (big ? 8 : 4), stroke: '#3c444b', 'stroke-width': big ? 1.2 : 0.8 }, g);
    if (big && (u <= 0 || both)) el('text', { x: X(u), y: y + 12 + fs, 'text-anchor': 'middle', 'font-size': fs * 0.85, fill: '#4a5058', class: 'bt34' }, g).textContent = String(Math.abs(u));
  }
  el('text', { x: X(x1) - 2, y: y - 5, 'text-anchor': 'end', 'font-size': fs * 0.85, fill: '#4a5058', class: 'bt34' }, g).textContent = 'cm';
  return g;
}

// 광선 한 토막. 실선이면 가운데에 진행 방향 화살촉을 단다. 점선은 연장선이다.
export function ray(el, parent, a, b, color, { dash = false, head = true, w = 2.2 } = {}) {
  el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: color, 'stroke-width': dash ? 1.4 : w, ...(dash ? { 'stroke-dasharray': '6 5', opacity: 0.9 } : {}) }, parent);
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (!dash && head && L > 40) {
    const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, mx = a[0] + ux * Math.min(L / 2, 160), my = a[1] + uy * Math.min(L / 2, 160), hl = 9, hw = 5;
    el('path', { d: `M${mx + ux * hl},${my + uy * hl} L${mx - uy * hw},${my + ux * hw} L${mx + uy * hw},${my - ux * hw} Z`, fill: color }, parent);
  }
}

// a에서 dir 방향으로 가다가 상자 [0, w]×[0, h]의 가장자리에 닿는 점.
export function toEdge(a, d, w, h) {
  let t = Infinity;
  if (d[0] > 1e-12) t = Math.min(t, (w - a[0]) / d[0]); else if (d[0] < -1e-12) t = Math.min(t, -a[0] / d[0]);
  if (d[1] > 1e-12) t = Math.min(t, (h - a[1]) / d[1]); else if (d[1] < -1e-12) t = Math.min(t, -a[1] / d[1]);
  if (!Number.isFinite(t) || t < 0) t = 0;
  return [a[0] + d[0] * t, a[1] + d[1] * t];
}

// 기울인 기호 글자(예 F_1). 흰 테두리를 둘러 광선 위에서도 읽힌다.
export function sym(el, parent, base, sub, size, color = '#1a1a1a') {
  const t = el('text', { fill: color, 'font-size': size, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'text-anchor': 'middle',
    stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'font-weight': 700 }, parent);
  t.innerHTML = base + (sub ? `<tspan font-size="${Math.round(size * 0.68)}" dy="${Math.round(size * 0.25)}">${sub}</tspan>` : '');
  return t;
}

// 라벨 자리 고르기. 후보 자리 [x, y]를 차례로 놓아 보고 이미 놓은 상자(taken)나 읽기 칸과 겹치지 않는 첫 자리에 둔다.
// 모두 겹치면 가장 덜 겹치는 자리에 둔다. 놓은 상자를 taken에 더한다.
export function place(t, cands, taken) {
  const over = (A, B) => Math.max(0, Math.min(A.x + A.width, B.x + B.width) - Math.max(A.x, B.x)) * Math.max(0, Math.min(A.y + A.height, B.y + B.height) - Math.max(A.y, B.y));
  let best = null, bestO = Infinity;
  for (const [x, y] of cands) {
    t.setAttribute('x', x.toFixed(1)); t.setAttribute('y', y.toFixed(1));
    const b = t.getBBox(), box = { x: b.x - 3, y: b.y - 2, width: b.width + 6, height: b.height + 4 };
    const o = taken.reduce((s, B) => s + over(box, B), 0);
    if (o < bestO) { bestO = o; best = [x, y, box]; }
    if (o === 0) break;
  }
  t.setAttribute('x', best[0].toFixed(1)); t.setAttribute('y', best[1].toFixed(1));
  taken.push(best[2]);
}

// 읽기 칸이 장면 위에서 차지하는 상자(SVG 좌표, viewBox가 1 px = 1 단위라 바로 쓴다).
// 광학대 눈금 글자 상자들
export function benchBoxes(svg) {
  return [...svg.querySelectorAll('.bt34')].map(t => { const b = t.getBBox(); return { x: b.x - 2, y: b.y - 2, width: b.width + 4, height: b.height + 4 }; });
}
export function cardBox(svg) {
  const c = svg.parentNode.querySelector('.readout');
  if (!c) return [];
  const r = c.getBoundingClientRect(), s = svg.getBoundingClientRect();
  return r.width ? [{ x: r.left - s.left - 4, y: r.top - s.top - 4, width: r.width + 8, height: r.height + 8 }] : [];
}

// 끌기. data-drag="이름"이 붙은 요소를 누르면 svg가 포인터를 붙잡고 끄는 동안 handlers[이름](SVG 좌표 p)를 부른다.
// 장면을 다시 그려도 리스너는 처음 한 번만 단다.
export function dragHub(svg, toSvg, handlers) {
  let fn = null;
  svg.addEventListener('pointerdown', ev => {
    const t = ev.target.closest?.('[data-drag]');
    if (!t) return;
    ev.preventDefault(); fn = handlers[t.dataset.drag]; svg.setPointerCapture(ev.pointerId);
  });
  svg.addEventListener('pointermove', ev => { if (fn) fn(toSvg()(ev)); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { fn = null; });
}

// 상 찾는 도구(2026-12-08). 광선이 실제로 닿는 쪽에서는 흰 스크린, 연장선만 지나는 쪽에서는 세운 핀이다.
// X는 도구 자리(px), AY는 중심축, half는 스크린 반높이(px), railY는 광학대 윗면. ys는 광선(또는 연장선)이 도구 면을 지나는 화면 높이들이다.
// 스크린이면 닿은 점을 밝게 찍고 핀이면 연장선이 지나는 점을 속 빈 동그라미로 찍는다. 끌기 손잡이 요소(data-drag="tool")를 돌려준다.
export function finder(el, parent, { X, AY, half, railY, screen, ys, K = 1 }) {
  const g = el('g', { 'data-drag': 'tool', style: 'cursor: ew-resize' }, parent);
  el('rect', { x: X - 3, y: AY + half, width: 6, height: Math.max(0, railY - AY - half), fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 0.8 }, g);
  el('rect', { x: X - 10 * K, y: railY - 5, width: 20 * K, height: 6, rx: 2, fill: '#6f7881' }, g);
  if (screen) {
    el('rect', { x: X - 4 * K, y: AY - half, width: 8 * K, height: 2 * half, rx: 2, fill: '#fbfbf6', stroke: '#4f5861', 'stroke-width': 1.2 }, g);
    for (const y of ys) if (Math.abs(y - AY) < half - 2) {
      el('circle', { cx: X, cy: y, r: 6 * K, fill: 'url(#glow34)' }, g);
      el('circle', { cx: X, cy: y, r: 2.2 * K, fill: '#ffb000', stroke: '#a05a00', 'stroke-width': 0.6 }, g);
    }
  } else {
    el('line', { x1: X, y1: AY - half, x2: X, y2: AY + half, stroke: '#5a636c', 'stroke-width': 2.4 * K }, g);
    el('circle', { cx: X, cy: AY - half, r: 4.5 * K, fill: '#c0392b', stroke: '#1a1a1a', 'stroke-width': 1 }, g);
    for (const y of ys) if (Math.abs(y - AY) < half) el('circle', { cx: X, cy: y, r: 3.2 * K, fill: '#ffffff', stroke: '#D55E00', 'stroke-width': 1.4 }, g);
  }
  el('rect', { x: X - 12 * K, y: AY - half - 8, width: 24 * K, height: railY - AY + half + 8, fill: '#ffffff', 'fill-opacity': 0.01 }, g);
  return g;
}
