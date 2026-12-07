// 24장 "전하 계의 퍼텐셜 에너지" 시뮬레이션. 오른쪽 칸은 무한히 먼 곳이다. 그 안의 전하는 다른 전하와 퍼텐셜 에너지가 0이다.
// 전하를 끌어 왼쪽 평면에 놓으면 놓인 전하 짝마다 선과 거리 r_ij를 그리고 U_ij = (1/4πε0)q_i q_j/r_ij (24.7.4)와
// 계 전체 U = U_12 + U_13 + U_23을 보인다. 칸으로 되돌리면 그 전하는 다시 무한히 먼 곳이다.
// 전하의 크기와 부호는 −5…5 nC slider로 바꾼다. 놓인 전하끼리는 1.5 cm 넘게 떨어진다. ↺는 처음 배치로 돌린다.
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { pairU } from './epot.js';
import { C, num, paints, ball, draggable } from './scene.js';

const $ = id => document.getElementById(id);
const GAP = 1.5;
const START = [{ x: -5, y: -1, on: true }, { x: 1, y: 2.5, on: true }, { x: 0, y: 0, on: false }];
let Q = START.map(c => ({ ...c })), S = null;
const qv = i => Number($(`q${i + 1}`).value);

function build(k) {
  const { el, w, h } = k;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grid24)', opacity: 0.7 });
  const K = Math.max(1, Math.min(1.4, h / 420)), narrow = w < 700, trayW = (narrow ? 96 : 150) * K;
  const tx = w - trayW - 12;
  // 무한히 먼 곳 칸
  el('rect', { x: tx, y: 12, width: trayW, height: h - 24, rx: 10, fill: '#eef1f5', stroke: '#000000', 'stroke-width': 1.5, 'stroke-dasharray': '7 5' });
  el('text', { x: tx + trayW / 2, y: 38, 'text-anchor': 'middle', 'font-size': 15 * K, fill: '#1a1a1a' }).textContent = '무한히 먼 곳';
  const s = Math.min((tx - 30) / 22, (h - 30) / 13);
  S = { k, el, set: k.set, w, h, K, s, tx, trayW, ox: (tx - 10) / 2 + (narrow ? 0 : 60), oy: h / 2, lines: el('g'), lab: el('g'), balls: el('g') };
  S.X = x => S.ox + s * x; S.Y = y => S.oy - s * y; S.wx = X => (X - S.ox) / s; S.wy = Y => (S.oy - Y) / s;
  S.slot = i => [tx + trayW / 2, 90 * K + (h - 140 * K) * (i + 0.5) / 3];
  // 축척 2 cm
  const bx = 24, by = h - 18;
  el('path', { d: `M${bx},${by - 5} L${bx},${by} L${bx + 2 * s},${by} L${bx + 2 * s},${by - 5}`, fill: 'none', stroke: '#000000', 'stroke-width': 1.5 });
  el('text', { x: bx + s, y: by - 8, 'text-anchor': 'middle', 'font-size': 13, fill: '#333333' }).textContent = '2 cm';
  S.cg = Q.map((c, i) => {
    const g = el('g', {}, S.balls);
    draggable($('scene'), g, k.toSvg, { cursor: 'grab', move: p => moveTo(i, p), end: () => drop(i) });
    return g;
  });
  draw();
}

function box(e) { const r = e.getBoundingClientRect(), b = $('scene').getBoundingClientRect(); return { x0: r.left - b.left - 4, x1: r.right - b.left + 4, y0: r.top - b.top - 4, y1: r.bottom - b.top + 4 }; }
// 끄는 동안은 화면 자리(px)를 따라간다. 칸 안이면 무한히 먼 곳.
function moveTo(i, p) {
  const c = Q[i], R0 = 16 * S.K;
  const X = Math.max(R0, Math.min(S.w - R0, p.x)), Y = Math.max(R0, Math.min(S.h - R0, p.y));
  c.drag = [X, Y];
  c.on = X < S.tx - R0;
  if (c.on) {
    let x = S.wx(X), y = S.wy(Y);
    const ro = box($('ro'));
    if (X < ro.x1 + R0 && Y < ro.y1 + R0) { if (ro.x1 + R0 - X < ro.y1 + R0 - Y) x = S.wx(ro.x1 + R0); else y = S.wy(ro.y1 + R0); }
    for (const o of Q) if (o !== c && o.on) { const d = Math.hypot(x - o.x, y - o.y); if (d < GAP) { const u = d || 1e-6; x = o.x + (x - o.x) / u * GAP; y = o.y + (y - o.y) / u * GAP; } }
    x = Math.min(x, S.wx(S.tx - R0 - 2));
    c.x = x; c.y = y; c.drag = null;
  }
  draw();
}
function drop(i) { Q[i].drag = null; draw(); }

function draw() {
  if (!S) return;
  const { el, X, Y, K } = S, R0 = 16 * K;
  const pos = (c, i) => (c.drag ? c.drag : c.on ? [X(c.x), Y(c.y)] : S.slot(i));
  Q.forEach((c, i) => {
    const g = S.cg[i]; g.replaceChildren();
    ball(el, g, R0, qv(i));
    const [x, y] = pos(c, i);
    S.set(g, { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
  });
  // 짝마다 선과 거리
  S.lines.replaceChildren(); S.lab.replaceChildren();
  const ro = box($('ro')), used = [ro];
  Q.forEach((c, i) => { const [x, y] = pos(c, i); used.push({ x0: x - R0 - 2, x1: x + R0 + 2, y0: y - R0 - 2, y1: y + R0 + 2 }); });
  const rows = [];
  let U = 0;
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) {
    const a = Q[i], b = Q[j];
    let u = 0;
    if (a.on && b.on) {
      const r = Math.hypot(a.x - b.x, a.y - b.y);
      u = pairU(qv(i) * 1e-9, qv(j) * 1e-9, r / 100);
      el('line', { x1: X(a.x), y1: Y(a.y), x2: X(b.x), y2: Y(b.y), stroke: '#000000', 'stroke-width': 1.8 }, S.lines);
      const t = el('text', { 'font-size': 15 * K, 'text-anchor': 'middle', fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, S.lab);
      t.innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">r</tspan><tspan font-size="0.75em" dy="4">${i + 1}${j + 1}</tspan><tspan dy="-4"> = ${num(r)} cm</tspan>`;
      const L = Math.hypot(X(b.x) - X(a.x), Y(b.y) - Y(a.y)) || 1, nx = -(Y(b.y) - Y(a.y)) / L, ny = (X(b.x) - X(a.x)) / L, tw = 92 * K, th = 18 * K;
      let ok = false;
      for (const [f, d] of [[0.5, 16], [0.5, -16], [0.35, 16], [0.35, -16], [0.65, 16], [0.65, -16], [0.5, 30], [0.5, -30]]) {
        const x = X(a.x) + (X(b.x) - X(a.x)) * f + nx * d * K, y = Y(a.y) + (Y(b.y) - Y(a.y)) * f + ny * d * K + 5 * K;
        const bb = { x0: x - tw / 2, x1: x + tw / 2, y0: y - th, y1: y + 4 };
        if (bb.x0 > 2 && bb.x1 < S.tx - 4 && bb.y0 > 2 && bb.y1 < S.h - 2 && used.every(o => bb.x1 < o.x0 || bb.x0 > o.x1 || bb.y1 < o.y0 || bb.y0 > o.y1)) { S.set(t, { x, y }); used.push(bb); ok = true; break; }
      }
      if (!ok) t.remove();
    }
    U += u;
    rows.push(`U_{${i + 1}${j + 1}} = ${num(u * 1e6)}\\ \\text{μJ}`);
  }
  rows.push(`\\textcolor{#840025}{U = U_{12} + U_{13} + U_{23} = ${num(U * 1e6)}\\ \\text{μJ}}`);
  $('ro').innerHTML = rows.map(s => `<div class="read">${tex(s)}</div>`).join('');
  // 이름 q_i는 공 아래(칸 안에서도)
  Q.forEach((c, i) => {
    const [x, y] = pos(c, i), v = qv(i);
    const t = el('text', { x, y: y + R0 + 18 * K, 'font-size': 15 * K, 'text-anchor': 'middle', fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, S.lab);
    t.innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">q</tspan><tspan font-size="0.75em" dy="4">${i + 1}</tspan><tspan dy="-4"> = ${v > 0 ? '+' : ''}${String(v).replace('-', '−')} nC</tspan>`;
    const bb = { x0: x - 44 * K, x1: x + 44 * K, y0: y + R0 + 4, y1: y + R0 + 22 * K };
    if (used.some(o => !(bb.x1 < o.x0 || bb.x0 > o.x1 || bb.y1 < o.y0 || bb.y0 > o.y1)) || bb.y1 > S.h - 2) S.set(t, { y: y - R0 - 8 * K });
    used.push(bb);
  });
  for (let i = 0; i < 3; i++) { const v = qv(i); $(`q${i + 1}val`).innerHTML = tex(`${v > 0 ? '+' : ''}${String(v).replace('-', '−')}\\ \\mathrm{nC}`); }
}

for (let i = 1; i <= 3; i++) $(`q${i}`).addEventListener('input', draw);
$('reset').addEventListener('click', () => { Q.forEach((c, i) => Object.assign(c, START[i], { drag: null })); draw(); });
stage($('scene'), build);
