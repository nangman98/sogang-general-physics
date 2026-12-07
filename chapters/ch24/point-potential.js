// 24장 "점전하의 퍼텐셜" 시뮬레이션. 평면 위 점전하 셋(크기와 부호 −10…10 nC, 0이면 없음)을 끌어 놓는다.
// 바탕은 V = Σ(1/4πε0)q_i/r_i (24.3.6)의 색 지도다(양수는 주황, 음수는 하늘색, 0은 흰색). 검은 선은 ±100, 200, 500, 1000, 2000, 5000 V 등퍼텐셜선, 점선은 0 V.
// 탐침(십자 고리)을 끌면 탐침에서 각 전하까지의 거리 r_i와 전하마다의 V_i, 그 대수 합 V를 보인다.
// 오른쪽 그래프는 탐침을 지나는 가로선(장면의 점선)을 따라 자른 V(x)이고 ±2000 V 밖은 잘라 그린다.
import { tex } from '../../core/simkit.js';
import { stage, qty } from '../../core/simshell.js';
import { K as KC, pointV } from './epot.js';
import { C, num, paints, ball, draggable } from './scene.js';

const $ = id => document.getElementById(id);
const XW = 12, VG = 2000, LEVELS = [100, 200, 500, 1000, 2000, 5000];
const Q = [{ x: -5, y: 0 }, { x: 5, y: -2.5 }, { x: 0, y: -5.5 }];
const P = { x: 1, y: 1.5 };   // 탐침 cm
const qs = () => Q.map((c, i) => ({ q: Number($(`q${i + 1}`).value) * 1e-9, x: c.x / 100, y: c.y / 100 }));
const Vat = (x, y) => pointV(qs(), x / 100, y / 100);
let S = null, G = null;

const mix = (a, b, f) => [0, 2, 4].map(i => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - f) + parseInt(b.slice(1 + i, 3 + i), 16) * f));

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  const s = Math.min((w - 20) / (2 * XW), (h - 20) / 14);
  S = { k, el, set: k.set, w, h, s, ox: w / 2, oy: h / 2, K: Math.max(1, Math.min(1.4, h / 420)), map: el('image', { x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none' }),
    cont: el('g'), cut: el('line', { stroke: '#000000', 'stroke-width': 1.3, 'stroke-dasharray': '2 5' }), rl: el('g'), balls: el('g'), lab: el('g'), probe: el('g') };
  S.X = x => S.ox + s * x; S.Y = y => S.oy - s * y; S.wx = X => (X - S.ox) / s; S.wy = Y => (S.oy - Y) / s;
  // 탐침: 손잡이 달린 바늘 끝 고리
  const pr = S.probe, R = 10 * S.K;
  el('circle', { r: R, fill: '#ffffff', 'fill-opacity': 0.35, stroke: '#000000', 'stroke-width': 2.5 }, pr);
  el('path', { d: `M${-R - 6},0 L${-4},0 M${4},0 L${R + 6},0 M0,${-R - 6} L0,${-4} M0,${4} L0,${R + 6}`, stroke: '#000000', 'stroke-width': 1.8 }, pr);
  draggable($('scene'), pr, k.toSvg, { cursor: 'move', move: p => { const c = clampW(S.wx(p.x), S.wy(p.y)); P.x = c[0]; P.y = c[1]; draw(false); } });
  // 전하 공 자리(끌기는 한 번만 단다)
  S.cg = Q.map(c => {
    const g = el('g', {}, S.balls);
    draggable($('scene'), g, k.toSvg, { cursor: 'grab', move: p => {
      let [x, y] = clampW(S.wx(p.x), S.wy(p.y));
      for (const o of Q) if (o !== c) { const d = Math.hypot(x - o.x, y - o.y); if (d < 1.4) { const u = d || 1e-6; x = o.x + (x - o.x) / u * 1.4; y = o.y + (y - o.y) / u * 1.4; } }
      c.x = x; c.y = y; draw(true);
    } });
    return g;
  });
  draw(true);
}
function buildGraph(k) { G = { k, el: k.el, set: k.set, w: k.w, h: k.h, g: k.el('g') }; draw(); }

function clampW(x, y) {
  return [Math.max(S.wx(14), Math.min(S.wx(S.w - 14), x)), Math.max(S.wy(S.h - 14), Math.min(S.wy(14), y))];
}

// 색 지도와 등퍼텐셜선(격자 6 px)
function field() {
  const { w, h } = S, cell = 6, nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1, ch = qs();
  const V = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[j * nx + i] = pointV(ch, S.wx(i * cell) / 100, S.wy(j * cell) / 100);
  const cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
  const cx = cv.getContext('2d'), img = cx.createImageData(nx, ny);
  for (let n = 0; n < nx * ny; n++) {
    const v = V[n], f = Math.abs(v) / (Math.abs(v) + 700), c = mix('#ffffff', v >= 0 ? '#E69F00' : '#56B4E9', 0.85 * f);
    img.data.set([...c, 255], 4 * n);
  }
  cx.putImageData(img, 0, 0);
  S.set(S.map, { x: -cell / 2, y: -cell / 2, width: nx * cell, height: ny * cell });
  S.map.setAttribute('href', cv.toDataURL());
  S.map.setAttribute('style', 'image-rendering:auto');
  S.cont.replaceChildren();
  for (const lv of [0, ...LEVELS, ...LEVELS.map(v => -v)]) {
    let d = '';
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = V[j * nx + i] - lv, b = V[j * nx + i + 1] - lv, c = V[(j + 1) * nx + i + 1] - lv, e = V[(j + 1) * nx + i] - lv;
      const pts = [];
      const edge = (p, q, x0, y0, x1, y1) => { if ((p > 0) !== (q > 0)) { const t = p / (p - q); pts.push([(x0 + (x1 - x0) * t) * cell, (y0 + (y1 - y0) * t) * cell]); } };
      edge(a, b, i, j, i + 1, j); edge(b, c, i + 1, j, i + 1, j + 1); edge(c, e, i + 1, j + 1, i, j + 1); edge(e, a, i, j + 1, i, j);
      if (Math.max(Math.abs(a + lv), Math.abs(b + lv), Math.abs(c + lv), Math.abs(e + lv)) > 4e4) continue;
      for (let m = 0; m + 1 < pts.length; m += 2) d += `M${pts[m][0].toFixed(1)},${pts[m][1].toFixed(1)}L${pts[m + 1][0].toFixed(1)},${pts[m + 1][1].toFixed(1)}`;
    }
    if (d) S.el('path', { d, fill: 'none', stroke: '#000000', 'stroke-opacity': lv === 0 ? 0.7 : 0.45, 'stroke-width': lv === 0 ? 1.4 : 1.1, ...(lv === 0 ? { 'stroke-dasharray': '5 4' } : {}) }, S.cont);
  }
}

function draw(full = true) {
  if (!S) return;
  const { el, X, Y, K } = S;
  if (full) field();
  S.set(S.cut, { x1: 0, y1: Y(P.y), x2: S.w, y2: Y(P.y) });
  S.set(S.probe, { transform: `translate(${X(P.x).toFixed(1)},${Y(P.y).toFixed(1)})` });
  // 전하 공
  const ch = qs(), R0 = 15 * K;
  Q.forEach((c, i) => {
    const g = S.cg[i]; g.replaceChildren(); g.style.display = ch[i].q ? '' : 'none';
    if (ch[i].q) ball(el, g, R0, ch[i].q);
    S.set(g, { transform: `translate(${X(c.x).toFixed(1)},${Y(c.y).toFixed(1)})` });
  });
  // 탐침에서 각 전하까지 선과 r_i 이름. 이름은 선 가운데의 위나 아래 가운데 다른 이름·읽기 칸·공과 겹치지 않는 쪽.
  const reads = Q.map((c, i) => ({ i, c, r: Math.hypot(c.x - P.x, c.y - P.y) })).filter(o => ch[o.i].q).map(o => ({ ...o, Vi: KC * ch[o.i].q / (o.r / 100) }));
  const V = Vat(P.x, P.y);
  const rows = reads.map(({ i, Vi }) => `V_${i + 1} = ${num(Vi)}\\ \\mathrm{V}`);
  rows.push(`\\textcolor{#840025}{V = ${reads.length > 1 ? reads.map(({ i }) => `V_${i + 1}`).join(' + ') + ' = ' : ''}${num(V)}\\ \\mathrm{V}}`);
  $('ro').innerHTML = rows.map(s => `<div class="read">${tex(s)}</div>`).join('');
  S.rl.replaceChildren(); S.lab.replaceChildren();
  const used = [box($('ro'))];
  Q.forEach((c, i) => { if (ch[i].q) used.push({ x0: X(c.x) - R0 - 3, x1: X(c.x) + R0 + 3, y0: Y(c.y) - R0 - 3, y1: Y(c.y) + R0 + 3 }); });
  used.push({ x0: X(P.x) - 16, x1: X(P.x) + 16, y0: Y(P.y) - 16, y1: Y(P.y) + 16 });
  reads.forEach(({ i, c, r }) => {
    S.el('line', { x1: X(P.x), y1: Y(P.y), x2: X(c.x), y2: Y(c.y), stroke: '#000000', 'stroke-width': 1.6 }, S.rl);
    const L = Math.hypot(X(c.x) - X(P.x), Y(c.y) - Y(P.y)) || 1;
    const nx = -(Y(c.y) - Y(P.y)) / L, ny = (X(c.x) - X(P.x)) / L;
    const t = el('text', { 'font-size': 15 * K, 'text-anchor': 'middle', fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, S.lab);
    t.innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">r</tspan><tspan font-size="0.75em" dy="4">${i + 1}</tspan><tspan dy="-4"> = ${num(r)} cm</tspan>`;
    const tw = 86 * K, th = 18 * K;
    let ok = false;
    for (const [f, a] of [[0.5, 18], [0.5, -18], [0.3, 18], [0.3, -18], [0.7, 18], [0.7, -18]]) {
      const x = X(P.x) + (X(c.x) - X(P.x)) * f + nx * a * K, y = Y(P.y) + (Y(c.y) - Y(P.y)) * f + ny * a * K + 5 * K;
      const b = { x0: x - tw / 2, x1: x + tw / 2, y0: y - th, y1: y + 4 };
      if (b.x0 > 2 && b.x1 < S.w - 2 && b.y0 > 2 && b.y1 < S.h - 2 && used.every(o => b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1)) { S.set(t, { x, y }); used.push(b); ok = true; break; }
    }
    if (!ok) t.remove();
  });
  for (let i = 0; i < 3; i++) { const v = Number($(`q${i + 1}`).value); $(`q${i + 1}val`).innerHTML = tex(`${v > 0 ? '+' : ''}${String(v).replace('-', '−')}\\ \\mathrm{nC}`); }
  graph();
}
function box(e) { const r = e.getBoundingClientRect(), b = $('scene').getBoundingClientRect(); return { x0: r.left - b.left - 4, x1: r.right - b.left + 4, y0: r.top - b.top - 4, y1: r.bottom - b.top + 4 }; }

// V(x) 그래프
function graph() {
  if (!G) return;
  const { el, w, h } = G, g = G.g, L = 70, R = w - 24, T = 34, B = h - 52, small = { 'font-size': 13, fill: '#555555' };
  g.replaceChildren();
  const x0 = S.wx(0), x1 = S.wx(S.w), gx = x => L + (R - L) * (x - x0) / (x1 - x0), pad = 0.06 * 2 * VG, gy = v => B - (B - T) * (v + VG + pad) / (2 * VG + 2 * pad);
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 1.2 }, g);
  el('line', { x1: L, y1: gy(0), x2: R, y2: gy(0), stroke: '#d0d0d0' }, g);
  for (let v = -VG; v <= VG; v += 1000) {
    el('line', { x1: L - 5, y1: gy(v), x2: L, y2: gy(v), stroke: '#1a1a1a' }, g);
    el('text', { x: L - 9, y: gy(v) + 4, 'text-anchor': 'end', ...small }, g).textContent = String(v).replace('-', '−');
  }
  for (let x = Math.ceil(x0 / 4) * 4; x <= x1; x += 4) {
    el('line', { x1: gx(x), y1: B, x2: gx(x), y2: B + 5, stroke: '#1a1a1a' }, g);
    el('text', { x: gx(x), y: B + 19, 'text-anchor': 'middle', ...small }, g).textContent = String(x).replace('-', '−');
  }
  el('text', { x: R, y: B + 38, 'text-anchor': 'end', 'font-size': 16 }, g).innerHTML = qty('x', 'cm');
  el('text', { x: L, y: T - 12, 'font-size': 16, fill: '#1a1a1a' }, g).innerHTML = qty('V', 'V');
  if (!g.ownerSVGElement.querySelector('#clipV')) el('clipPath', { id: 'clipV' }, g.ownerSVGElement).innerHTML = '';
  const cp = g.ownerSVGElement.querySelector('#clipV'); cp.innerHTML = `<rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/>`;
  let d = '', pen = false;
  for (let i = 0; i <= 600; i++) {
    const x = x0 + (x1 - x0) * i / 600, v = Vat(x, P.y);
    if (!Number.isFinite(v) || Math.abs(v) > 8 * VG) { pen = false; continue; }
    d += `${pen ? 'L' : 'M'}${gx(x).toFixed(1)},${gy(v).toFixed(1)} `; pen = true;
  }
  el('path', { d, fill: 'none', stroke: '#000000', 'stroke-width': 2.6, 'stroke-linejoin': 'round', 'clip-path': 'url(#clipV)' }, g);
  const v = Vat(P.x, P.y);
  if (Math.abs(v) <= VG * 1.06) el('circle', { cx: gx(P.x), cy: gy(v), r: 6, fill: C.red, stroke: '#ffffff', 'stroke-width': 1.5 }, g);
  el('line', { x1: gx(P.x), y1: T, x2: gx(P.x), y2: B, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' }, g);
}

for (let i = 1; i <= 3; i++) $(`q${i}`).addEventListener('input', () => draw(true));
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
