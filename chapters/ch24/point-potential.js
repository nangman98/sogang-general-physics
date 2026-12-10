// 24장 "점전하의 퍼텐셜" 시뮬레이션(2026-12-08 고침). 학생이 알아내는 것 하나
//   "점전하의 퍼텐셜은 1/r로 줄고(전기장의 1/r²보다 느리게), 전하가 여럿이면 부호째 더해진다(24.3.5, 24.3.6)."
// 장면: 모눈 평면 위의 점전하 q_1, q_2, q_3(−10…10 nC, 0이면 없음)을 끌어 놓는다. 처음에는 q_1 하나뿐이다.
// 전압계 탐침을 끌면 그 자리의 V(무한히 먼 곳 기준)를 재고, q_1에서 탐침까지 줄자를 펼쳐 거리 r를 잰다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (r, V)를 그래프에 찍고 이미 찍은 점은 다시 찍지 않는다. 가로축은 r, 1/r, 1/r² 가운데 고른다. 기준선은 q_1만 있을 때의 식 (24.3.5)이고(체크로 켬, 처음에는 꺼 둠)
// q_1만 있고 q_1이 지금과 같은 점은 채우고 나머지는 속 빈 점이다. 1/r 축에서 채운 점이 둘 이상이면 원점을 지나는 직선의 기울기(kq_1)를 적는다.
// 다른 전하를 더하면 점이 기준선을 벗어나고, 음전하를 더하면 V = 0인 자리를 탐침으로 찾을 수 있다. "등퍼텐셜선"을 켜면 색 지도와
// ±100, 200, 500, 1000, 2000, 5000 V 등퍼텐셜선(0 V는 점선)을 보인다. ↺는 기록을 지우고 처음 배치로 돌린다.
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { K as KC, pointV } from './epot.js';
import { num, numSvg, paints, ball, draggable } from './scene.js';
import { autoRecord } from '../../core/autorec.js';
import { recPanel, legendRow, slopeThroughOrigin, upTo, it, subs, INK, BLUE } from './recplot.js';

const $ = id => document.getElementById(id);
const LEVELS = [100, 200, 500, 1000, 2000, 5000], RMIN = 1;
const START = { Q: [{ x: -7, y: -1 }, { x: 5, y: -2 }, { x: 0, y: 4 }], P: { x: -2, y: 2 }, q: [5, 0, 0] };
const Q = START.Q.map(c => ({ ...c }));
let P = { ...START.P }, recs = [], S = null, G = null;
const qn = i => Number($(`q${i + 1}`).value);
const qs = () => Q.map((c, i) => ({ q: qn(i) * 1e-9, x: c.x / 100, y: c.y / 100 }));
const Vat = (x, y) => pointV(qs(), x / 100, y / 100);
const r1 = () => Math.hypot(P.x - Q[0].x, P.y - Q[0].y);
const solo = () => qn(1) === 0 && qn(2) === 0;
const mix = (a, b, f) => [0, 2, 4].map(i => Math.round(parseInt(a.slice(1 + i, 3 + i), 16) * (1 - f) + parseInt(b.slice(1 + i, 3 + i), 16) * f));

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  el('defs').insertAdjacentHTML('beforeend', `<linearGradient id="dmm24" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c24f"/><stop offset="1" stop-color="#c8951c"/></linearGradient>
    <linearGradient id="lcd24" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  const s = Math.min(w / 27, h / 15), K = Math.max(1, Math.min(1.35, h / 420));
  S = { k, el, w, h, s, K, ox: w / 2, oy: h / 2 + 0.6 * s };
  S.X = x => S.ox + s * x; S.Y = y => S.oy - s * y; S.wx = X => (X - S.ox) / s; S.wy = Y => (S.oy - Y) / s;
  // 1 cm 모눈
  for (let i = Math.ceil(S.wx(0)); i <= S.wx(w); i++) el('line', { x1: S.X(i), y1: 0, x2: S.X(i), y2: h, stroke: i % 5 ? '#e6ebf1' : '#d3dae2', 'stroke-width': 1 });
  for (let j = Math.ceil(S.wy(h)); j <= S.wy(0); j++) el('line', { x1: 0, y1: S.Y(j), x2: w, y2: S.Y(j), stroke: j % 5 ? '#e6ebf1' : '#d3dae2', 'stroke-width': 1 });
  S.map = el('image', { x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none' });
  S.cont = el('g'); S.tape = el('g'); S.lead = el('g'); S.balls = el('g'); S.lab = el('g'); S.top = el('g');
  // 전압계(오른쪽 위)와 접지
  const mw = (w < 700 ? 96 : 128) * K, mh = 62 * K, mx = w - mw - 10, my = 10;
  S.meter = { x: mx, y: my, w: mw, h: mh };
  el('rect', { x: mx, y: my, width: mw, height: mh, rx: 8 * K, fill: 'url(#dmm24)', stroke: '#5c4510', 'stroke-width': 1.2 }, S.top);
  el('rect', { x: mx + 8 * K, y: my + 8 * K, width: mw - 16 * K, height: 28 * K, rx: 3, fill: 'url(#lcd24)', stroke: '#1f2327' }, S.top);
  S.lcd = el('text', { x: mx + mw - 14 * K, y: my + 28 * K, 'text-anchor': 'end', 'font-size': 15 * K, 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK }, S.top);
  for (const [f, c] of [[0.3, '#1f1f1f'], [0.7, '#D55E00']]) el('circle', { cx: mx + mw * f, cy: my + mh - 12 * K, r: 5 * K, fill: c, stroke: '#111' }, S.top);
  el('text', { x: mx + mw / 2, y: my + mh - 7 * K, 'text-anchor': 'middle', 'font-size': 12 * K, 'font-weight': 700, fill: '#3a2a05' }, S.top).textContent = 'V';
  const gx = mx - 16 * K, gy = my + mh + 22 * K;   // 접지(무한히 먼 곳 기준)
  el('path', { d: `M${mx + mw * 0.3},${my + mh - 12 * K} C${mx + mw * 0.3},${gy} ${gx},${gy - 30 * K} ${gx},${gy}`, fill: 'none', stroke: '#1f1f1f', 'stroke-width': 2.2 }, S.top);
  el('path', { d: `M${gx - 10 * K},${gy} H${gx + 10 * K} M${gx - 6 * K},${gy + 4 * K} H${gx + 6 * K} M${gx - 2.5 * K},${gy + 8 * K} H${gx + 2.5 * K}`, stroke: '#1f1f1f', 'stroke-width': 2 }, S.top);
  S.probe = el('g', {}, S.top);
  el('rect', { x: -3 * K, y: -44 * K, width: 6 * K, height: 30 * K, rx: 3, fill: '#D55E00', stroke: '#5a1a12' }, S.probe);
  el('path', { d: `M${-2 * K},${-14 * K} L0,0 L${2 * K},${-14 * K} Z`, fill: '#9aa2aa', stroke: '#333', 'stroke-width': 0.8 }, S.probe);
  el('circle', { r: 12 * K, fill: '#ffffff', 'fill-opacity': 0.01 }, S.probe);
  el('circle', { cy: -28 * K, r: 12 * K, fill: '#ffffff', 'fill-opacity': 0.01 }, S.probe);
  draggable($('scene'), S.probe, k.toSvg, { cursor: 'move', move: p => {
    let [x, y] = clampW(S.wx(p.x), S.wy(p.y));
    x = Math.round(x * 10) / 10; y = Math.round(y * 10) / 10;
    for (const c of Q) { const d = Math.hypot(x - c.x, y - c.y); if (d < RMIN) { const u = d || 1e-6; x = c.x + (x - c.x) / u * RMIN; y = c.y + (y - c.y) / u * RMIN; } }
    P = { x, y }; draw(false);
  } });
  S.cg = Q.map(c => {
    const g = el('g', {}, S.balls);
    draggable($('scene'), g, k.toSvg, { cursor: 'grab', move: p => {
      let [x, y] = clampW(S.wx(p.x), S.wy(p.y));
      x = Math.round(x * 2) / 2; y = Math.round(y * 2) / 2;
      for (const o of [...Q.filter(o => o !== c), P]) if (Math.hypot(x - o.x, y - o.y) < 1.5) return;
      c.x = x; c.y = y; draw(true);
    } });
    return g;
  });
  draw(true);
}
function clampW(x, y) {
  const m = 18 * S.K;
  return [Math.max(S.wx(m), Math.min(S.wx(S.w - m), x)), Math.max(S.wy(S.h - m), Math.min(S.wy(S.meter.y + S.meter.h + 40 * S.K), y))];
}

// 색 지도와 등퍼텐셜선(격자 6 px). 켰을 때만 그린다.
function field() {
  S.cont.replaceChildren();
  const on = $('map').checked;
  S.map.style.display = on ? '' : 'none';
  if (!on) return;
  const { w, h } = S, cell = 6, nx = Math.ceil(w / cell) + 1, ny = Math.ceil(h / cell) + 1, ch = qs();
  const V = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) V[j * nx + i] = pointV(ch, S.wx(i * cell) / 100, S.wy(j * cell) / 100);
  const cv = document.createElement('canvas'); cv.width = nx; cv.height = ny;
  const cx = cv.getContext('2d'), img = cx.createImageData(nx, ny);
  for (let n = 0; n < nx * ny; n++) {
    const v = V[n], f = Math.abs(v) / (Math.abs(v) + 700), c = mix('#ffffff', v >= 0 ? '#E69F00' : '#56B4E9', 0.8 * f);
    img.data.set([...c, 215], 4 * n);
  }
  cx.putImageData(img, 0, 0);
  S.k.set(S.map, { x: -cell / 2, y: -cell / 2, width: nx * cell, height: ny * cell });
  S.map.setAttribute('href', cv.toDataURL());
  for (const lv of [0, ...LEVELS, ...LEVELS.map(v => -v)]) {
    let d = '';
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = V[j * nx + i] - lv, b = V[j * nx + i + 1] - lv, c = V[(j + 1) * nx + i + 1] - lv, e = V[(j + 1) * nx + i] - lv;
      if (Math.max(Math.abs(a + lv), Math.abs(b + lv), Math.abs(c + lv), Math.abs(e + lv)) > 4e4) continue;
      const pts = [];
      const edge = (p, q, x0, y0, x1, y1) => { if ((p > 0) !== (q > 0)) { const t = p / (p - q); pts.push([(x0 + (x1 - x0) * t) * cell, (y0 + (y1 - y0) * t) * cell]); } };
      edge(a, b, i, j, i + 1, j); edge(b, c, i + 1, j, i + 1, j + 1); edge(c, e, i + 1, j + 1, i, j + 1); edge(e, a, i, j + 1, i, j);
      for (let m = 0; m + 1 < pts.length; m += 2) d += `M${pts[m][0].toFixed(1)},${pts[m][1].toFixed(1)}L${pts[m + 1][0].toFixed(1)},${pts[m + 1][1].toFixed(1)}`;
    }
    if (d) S.el('path', { d, fill: 'none', stroke: '#000000', 'stroke-opacity': lv === 0 ? 0.7 : 0.4, 'stroke-width': lv === 0 ? 1.4 : 1.1, ...(lv === 0 ? { 'stroke-dasharray': '5 4' } : {}) }, S.cont);
  }
}

function draw(full = true) {
  if (!S) return;
  const { el, X, Y, K, s } = S, R0 = 14 * K;
  if (full) field();
  // 줄자(q_1 중심에서 탐침 끝까지, 1 cm 눈금, 5 cm마다 굵게)
  S.tape.replaceChildren();
  const x0 = X(Q[0].x), y0 = Y(Q[0].y), x1 = X(P.x), y1 = Y(P.y), L = Math.hypot(x1 - x0, y1 - y0), ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI;
  const tg = el('g', { transform: `translate(${x0.toFixed(1)},${y0.toFixed(1)}) rotate(${ang.toFixed(2)})` }, S.tape), th = 13 * K;
  el('rect', { x: 0, y: -th / 2, width: L, height: th, fill: '#F0E442', stroke: '#000000', 'stroke-width': 1 }, tg);
  for (let c = 1; c * s < L - 2; c++) el('line', { x1: c * s, y1: -th / 2, x2: c * s, y2: -th / 2 + (c % 5 ? 4 : 8) * K, stroke: '#000000', 'stroke-width': c % 5 ? 0.8 : 1.4 }, tg);
  el('rect', { x: -9 * K, y: -9 * K, width: 18 * K, height: 18 * K, rx: 3, fill: '#3b3f45', stroke: '#111', transform: 'rotate(45)' }, tg);
  // 전하
  Q.forEach((c, i) => {
    const g = S.cg[i], v = qn(i); g.replaceChildren(); g.style.display = v ? '' : 'none';
    if (v) ball(el, g, R0, v);
    S.k.set(g, { transform: `translate(${X(c.x).toFixed(1)},${Y(c.y).toFixed(1)})` });
  });
  // 전하 이름(공 위 오른쪽, 줄자 반대쪽)
  S.lab.replaceChildren();
  Q.forEach((c, i) => {
    if (!qn(i)) return;
    const t = el('text', { 'font-size': 17 * K, 'text-anchor': 'middle', fill: INK, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'font-style': 'italic', 'font-family': 'Times New Roman, serif' }, S.lab);
    t.innerHTML = `q${subs(i + 1)}`;
    let a = -Math.PI / 4;
    if (i === 0) a = Math.atan2(-(y1 - y0), -(x1 - x0)) + 0.6;
    S.k.set(t, { x: X(c.x) + Math.cos(a) * (R0 + 13 * K), y: Y(c.y) + Math.sin(a) * (R0 + 13 * K) + 6 * K });
  });
  // 탐침과 빨간 선
  S.k.set(S.probe, { transform: `translate(${x1.toFixed(1)},${y1.toFixed(1)})` });
  S.lead.replaceChildren();
  const m = S.meter, r0 = [m.x + m.w * 0.7, m.y + m.h - 12 * K];
  el('path', { d: `M${r0[0]},${r0[1]} C${r0[0]},${r0[1] + 90 * K} ${x1},${y1 - 130 * K} ${x1},${y1 - 44 * K}`, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.2 }, S.lead);
  const V = Vat(P.x, P.y);
  S.lcd.innerHTML = numSvg(V) + ' V';
  texts(V);
  drawGraph();
}

function texts(V = Vat(P.x, P.y)) {
  $('Vread').innerHTML = tex(`\\textcolor{#840025}{V = ${num(V)}\\ \\mathrm{V}}`);
  $('rread').innerHTML = tex(`r = ${num(r1())}\\ \\mathrm{cm}`);
  for (let i = 0; i < 3; i++) { const v = qn(i); $(`q${i + 1}val`).innerHTML = tex(`${v > 0 ? '+' : ''}${String(v).replace('-', '−')}\\ \\mathrm{nC}`); }
}

// 기록 그래프
const AX = {
  r: { x: c => c.r, name: () => `${it('r')} (cm)`, f: q => x => KC * q / (x / 100) },
  inv: { x: c => 100 / c.r, name: () => `1/${it('r')} (m⁻¹)`, f: q => x => KC * q * x },
  inv2: { x: c => 1e4 / (c.r * c.r), name: () => `1/${it('r')}² (m⁻²)`, f: q => x => KC * q * Math.sqrt(Math.max(0, x)) },
};
function buildGraph(k) {
  const { el, w, h } = k;
  G = recPanel(k, { L: 70, T: 52, R: w - 22, B: h - 56, id: 'clip24v' });
  G.k = k;
  G.yname.innerHTML = `${it('V')} (V)`;
  legendRow(k, [
    ['지금', (cx, cy, g) => el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['기록', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: INK }, g)],
  ], { x: w - 22, y: 14, g: el('g') });
  G.refKey = el('g');
  legendRow(k, [['q₁만 있을 때 식 (24.3.5)', (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)]], { x: w - 22, y: 34, g: G.refKey });
  drawGraph();
}
function drawGraph() {
  if (!G) return;
  const mode = $('axis').value, A = AX[mode], now = { r: r1(), V: Vat(P.x, P.y) };
  const all = [...recs, now], xs = all.map(A.x), vs = all.map(c => c.V);
  const xm = upTo(Math.max(...xs) * 1.05), hi = Math.max(0, ...vs), lo = Math.min(0, ...vs);
  const ym = upTo(Math.max(hi, -lo, 100) * 1.1);
  G.set(0, xm, lo < 0 ? -(hi > 0 ? ym : upTo(-lo * 1.1)) : 0, hi > 0 || lo === 0 ? ym : 0);
  G.xname.innerHTML = A.name();
  const q1 = qn(0) * 1e-9;
  const on = q1 && $('ref').checked;
  G.ref.style.display = on ? '' : 'none'; G.refKey.style.display = $('ref').checked ? '' : 'none';
  if (on) G.curve(G.ref, A.f(q1), mode === 'r' ? RMIN * 0.8 : 0, xm, 300);
  G.pts.replaceChildren();
  const same = c => c.solo && solo() && c.q1 === qn(0);
  for (const c of recs) G.dot(A.x(c), c.V, { fill: same(c) ? INK : null, op: same(c) ? 1 : 0.6 });
  G.k.set(G.cur, { cx: G.gx(A.x(now)), cy: G.gy(now.V) });
  const f = recs.filter(same), a = mode === 'inv' && f.length >= 2 ? slopeThroughOrigin(f.map(c => [A.x(c), c.V])) : null;
  G.slope.style.display = a === null ? 'none' : '';
  if (a !== null) G.slope.innerHTML = `기록 점 기울기 ${numSvg(a)} V·m`;
}

for (let i = 1; i <= 3; i++) $(`q${i}`).addEventListener('input', () => draw(true));
$('map').addEventListener('change', () => draw(true));
$('axis').addEventListener('change', drawGraph);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 탐침 자리의 점을 찍는다. 이미 찍은 점이면 건너뛴다.
autoRecord({ every: 0.4, take() {
  const c = { r: Math.round(r1() * 1000) / 1000, V: Vat(P.x, P.y), solo: solo(), q1: qn(0) };
  if (recs.some(o => o.r === c.r && Math.abs(o.V - c.V) < 1e-9)) return false;
  recs.push(c); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  Q.forEach((c, i) => Object.assign(c, START.Q[i])); P = { ...START.P }; recs = [];
  START.q.forEach((v, i) => { $(`q${i + 1}`).value = v; });
  $('axis').value = 'r'; $('ref').checked = false; $('map').checked = false;
  draw(true);
});
texts();
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
