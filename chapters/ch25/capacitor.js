// 25장 "전기용량" 시뮬레이션(2026-12-08 고침). 학생이 알아내는 것 하나
//   "평행판 축전기의 전기용량 C = q/V는 극판 넓이 A에 비례하고 간격 d에 반비례한다(C = ε0A/d, 25.2.7)."
// 장면: 원통형 전지(전위차 V)와 전하계, 전압계에 이은 정사각형 평행판 축전기를 비스듬히 본다. 위 극판을 위아래로 끌면 간격 d(0.5–10 mm),
// 아래 극판 오른쪽 손잡이를 끌면 넓이 A(50–400 cm²)가 바뀐다. 극판 한 변의 그림 길이는 √A에, 간격의 그림 길이는 d에 비례한다.
// 전하계는 전지에서 위 극판으로 흘러 들어간 전하 q를, 전압계는 극판 사이 전위차 V를 잰다. 읽기 칸은 두 계기 값으로 구한 C = q/V다.
// 극판 사이 전기력선(초록)은 E = q/(ε0 A) (25.2.5)에 반비례하는 간격으로 그리고 선마다 위 극판에 양전하, 아래 극판에 음전하 알갱이를 둔다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (A, d, C)를 그래프에 찍고 이미 찍은 설정은 다시 찍지 않는다. 가로축은 A, 1/d, A/d 가운데 고르고 식 (25.2.7)을 기준선으로 겹친다. A 축은 d가 지금과 같은 점,
// 1/d 축은 A가 같은 점을 채워 그린다. A/d 축에서는 모든 점이 한 직선에 놓이고 기울기가 ε0이다. ↺는 기록을 지우고 처음 값으로 돌린다.
import { plates, sig, sigText } from './capacitance.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { paints, valText, draggable, cell, chargeDot, headAt, digiMeter, EFLD, INK } from './scenery.js';
import { recPanel, legendRow, slopeThroughOrigin, upTo, it, BLUE } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const START = { A: 200, d: 4, V: 12 };
const Acm = () => Number($('A').value), dmm = () => Number($('d').value);
const A = () => Acm() * 1e-4, d = () => dmm() * 1e-3, Vb = () => Number($('V').value);
let S = null, G = null, recs = [];
const state = () => plates({ A: A(), d: d(), Vb: Vb(), connected: true });
const Cmeas = () => { const st = state(); return st.V > 0 ? st.q / st.V : null; };   // 두 계기 값으로 구한 C

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  texts();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 560, top = rb.bottom - box.top + 8;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room25)' });
  const xb = narrow ? 30 : 40, x0 = xb + (narrow ? 130 : 170);
  const gapMax = 0.34 * (h - top);
  const LpMax = Math.max(50, Math.min((w - x0 - (narrow ? 110 : 130)) / 1.32, (h - top - gapMax - 80) / 0.2));
  const Yw = top + 34, yB = Math.max(Yw + 0.2 * LpMax + gapMax + 22, h - 92);
  const deskY = Math.min(yB + 12 + 50, h - 6);
  el('rect', { x: 0, y: deskY, width: w, height: h, fill: 'url(#desk25)' });
  el('line', { x1: 0, y1: deskY, x2: w, y2: deskY, stroke: '#9c8a6c', 'stroke-width': 2 });
  S = { k, el, w, h, top, xb, x0, gapMax, LpMax, yB, deskY, Yw, narrow, T: 12, fs: narrow ? 13 : 15, dyn: el('g') };
  S.grabTop = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01 });
  S.grip = el('circle', { r: 9, fill: '#ffffff', stroke: INK, 'stroke-width': 2.5 });
  let y0 = 0, d0 = 0;
  draggable($('scene'), S.grabTop, k.toSvg, { cursor: 'ns-resize', start: p => { y0 = p.y; d0 = dmm(); }, move: p => {
    const v = Math.max(0.5, Math.min(10, Math.round((d0 + (y0 - p.y) / S.gapMax * 10) * 2) / 2));
    if (v !== dmm()) { $('d').value = v; draw(); }
  } });
  draggable($('scene'), S.grip, k.toSvg, { cursor: 'ew-resize', move: p => {
    const side = (p.x - S.x0) / S.LpMax * 20;
    const v = Math.max(50, Math.min(400, Math.round(side * side / 10) * 10));
    if (v !== Acm()) { $('A').value = v; draw(); }
  } });
  draw();
}

// 비스듬히 본 극판(앞면, 윗면, 오른쪽 옆면). (x, y)는 앞면 왼쪽 위, 길이 L, 두께 T.
function slab(g, x, y, L, T) {
  const { el } = S, dx = 0.32 * L, dy = -0.2 * L;
  el('path', { d: `M${x},${y} L${x + L},${y} L${x + L + dx},${y + dy} L${x + dx},${y + dy} Z`, fill: 'url(#metaltop25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('path', { d: `M${x + L},${y} L${x + L + dx},${y + dy} L${x + L + dx},${y + dy + T} L${x + L},${y + T} Z`, fill: '#8f99a3', stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('rect', { x, y, width: L, height: T, fill: 'url(#metal25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
}

// 계기 화면 글이 넘치면 글자를 줄인다.
function fit(t, room) { const w = t.getBBox().width; if (w > room) t.setAttribute('font-size', (Number(t.getAttribute('font-size')) * room / w).toFixed(1)); }

function draw() {
  if (!S) return;
  const { el, x0, yB, T, fs, Yw, xb } = S, st = state(), g = S.dyn;
  g.replaceChildren();
  const L = S.LpMax * Math.sqrt(A() / 0.04), gap = S.gapMax * d() / 0.01, yT = yB - gap;
  const dx = 0.32 * L, dy = -0.2 * L;
  // 전선. 위 전선: 전지 + 극 → 전하계 → 위 극판. 아래 전선: 아래 극판 → 전지 − 극. 전압계는 두 전선 사이에 건다.
  const xL = x0 - 20, xL2 = x0 - 40, Y2 = yB + T + 30;
  const batH = Math.min(120, (Y2 - Yw) * 0.5), batTop = (Yw + Y2) / 2 - batH / 2 + 10, batBot = batTop + batH;
  const wire = { fill: 'none', stroke: '#000000', 'stroke-width': 2.6, 'stroke-linejoin': 'round' };
  const span = xL - xb, qmw = Math.min(96, span * 0.5), qmx = xb + 0.42 * span, vmw = Math.min(96, span * 0.56), lx = xb + 0.82 * span, xv = lx - 0.2 * vmw;
  el('path', { d: `M${xb},${batTop} V${Yw} H${xL} V${yT - T / 2} H${x0}`, ...wire }, g);
  el('path', { d: `M${xb},${batBot} V${Y2} H${xL2} V${yB + T / 2} H${x0}`, ...wire }, g);
  const vmh = 46, vmy = (Yw + Y2) / 2 + 18;
  el('path', { d: `M${xv - vmw * 0.2},${vmy + vmh / 2 - 6} V${Y2} M${xv + vmw * 0.2},${vmy - vmh / 2} V${Yw}`, ...wire, 'stroke-width': 1.8, stroke: '#333333' }, g);
  el('circle', { cx: xv + vmw * 0.2, cy: Yw, r: 3.5, fill: '#000000' }, g); el('circle', { cx: xv - vmw * 0.2, cy: Y2, r: 3.5, fill: '#000000' }, g);
  const bat = cell(el, g, xb, batTop, S.narrow ? 32 : 42, batH);
  bat.label.textContent = `${sig(Vb())} V`;
  const qlcd = digiMeter(el, g, qmx, Yw, qmw, 44, 'C');
  qlcd.textContent = st.q >= 1e-9 ? `${sigText(st.q * 1e9)} nC` : `${sigText(st.q * 1e12)} pC`;
  fit(qlcd, qmw - 18);
  const vlcd = digiMeter(el, g, xv, vmy, vmw, vmh, 'V');
  vlcd.textContent = `${sigText(st.V)} V`;
  fit(vlcd, vmw - 18);
  // 아래 극판, 전기력선, 위 극판 순서로 그린다(뒤에서 앞으로).
  for (const f of [0.12, 0.88]) el('rect', { x: x0 + L * f - 6 + dx * 0.4, y: yB + T + dy * 0.4, width: 12, height: S.deskY - yB - T - dy * 0.4, fill: '#3b3f45', stroke: '#111', 'stroke-width': 1 }, g);
  slab(g, x0, yB, L, T);
  const E = st.E, sp = E > 0 ? Math.max(11, 1.2e5 / E) : Infinity, n = E > 0 ? Math.max(1, Math.floor(L / sp)) : 0;
  const xs = Array.from({ length: n }, (_, i) => x0 + L * (i + 0.5) / n);
  for (const x of xs) {
    el('line', { x1: x, y1: yT, x2: x, y2: yB, stroke: EFLD, 'stroke-width': 2 }, g);
    if (gap > 20) headAt(el, g, x, (yT + yB) / 2 + 4, 0, 1);
  }
  if (n >= 2 && gap > 24) for (const [xe, s] of [[x0, -1], [x0 + L, 1]]) {
    const mid = (yT + yB) / 2, bx = xe + s * (0.28 * gap - 1.5);
    el('path', { d: `M${xe - s * 3},${yT} Q${xe + s * 0.56 * gap},${mid} ${xe - s * 3},${yB}`, fill: 'none', stroke: EFLD, 'stroke-width': 2 }, g);
    headAt(el, g, bx, mid + 2, 0, 1);
  }
  for (const x of xs) chargeDot(el, g, x, yB + T / 2, -1, 4.3);
  slab(g, x0, yT - T, L, T);
  for (const x of xs) chargeDot(el, g, x, yT - T / 2, 1, 4.3);
  // 넓이와 간격 글
  // 넓이 글은 위 극판 뒤 모서리 위에 둔다(작은 A에서도 극판 모서리와 겹치지 않게).
  valText(el, x0 + L / 2 + dx, yT - T + dy - 8, 'A', '', ` = ${Acm()} cm²`, fs + 2, g, 'middle');
  const xd = x0 + L + dx + 16;
  el('path', { d: `M${x0 + L + dx + 4},${yT + dy} H${xd + 6} M${x0 + L + dx + 4},${yB + dy} H${xd + 6}`, stroke: '#000000', 'stroke-opacity': 0.5, 'stroke-width': 1, 'stroke-dasharray': '3 3' }, g);
  if (gap > 8) {
    el('line', { x1: xd, y1: yT + dy + 1, x2: xd, y2: yB + dy - 1, stroke: INK, 'stroke-width': 1.4 }, g);
    headAt(el, g, xd, yT + dy + 5, 0, -1, INK, 5); headAt(el, g, xd, yB + dy - 5, 0, 1, INK, 5);
  }
  valText(el, xd + 10, (yT + yB) / 2 + dy + 5, 'd', '', ` = ${sig(dmm())} mm`, fs + 2, g);
  S.k.set(S.grabTop, { x: x0, y: yT - T + dy, width: L + dx, height: T - dy + 2 });
  S.k.set(S.grip, { cx: x0 + L, cy: yB + T / 2 });
  texts();
  drawGraph();
}

function texts() {
  const C = Cmeas();
  $('Cval').innerHTML = tex(C === null ? 'C = q/V = \\text{—}' : `\\textcolor{#840025}{C = q/V = ${sig(C * 1e12)}\\ \\mathrm{pF}}`);
  $('Aval').innerHTML = tex(`${Acm()}\\ \\mathrm{cm^2}`);
  $('dval').innerHTML = tex(`${sig(dmm())}\\ \\mathrm{mm}`);
  $('Vval').innerHTML = tex(`${sig(Vb())}\\ \\mathrm{V}`);
}

// 기록 그래프. 세로축 C (pF). 가로축 A (cm²), 1/d (mm⁻¹), A/d (m).
const AX = {
  A: { x: r => r.A, max: 400, name: `${it('A')} (cm²)`, same: (r, p) => r.d === p.d, f: p => x => 8.85e-12 * x * 1e-4 / (p.d * 1e-3) * 1e12 },
  invd: { x: r => 1 / r.d, max: 2, name: `1/${it('d')} (mm⁻¹)`, same: (r, p) => r.A === p.A, f: p => x => 8.85e-12 * p.A * 1e-4 * x * 1e3 * 1e12 },
  Ad: { x: r => r.A * 1e-4 / (r.d * 1e-3), max: 80, fit: true, name: `${it('A')}/${it('d')} (m)`, same: () => true, f: () => x => 8.85e-12 * x * 1e12 },
};
function buildGraph(k) {
  const { el, w, h } = k;
  G = recPanel(k, { L: 66, T: 52, R: w - 22, B: h - 56, id: 'clip25c' });
  G.k = k;
  G.yname.innerHTML = `${it('C')} = ${it('q')}/${it('V')} (pF)`;
  G.refKey = el('g');
  legendRow(k, [
    ['지금', (cx, cy, g) => el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['기록', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: INK }, g)],
  ], { x: w - 22, y: 30, g: el('g') });
  legendRow(k, [['식 (25.2.7)', (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)]], { x: w - 190, y: 30, g: G.refKey });
  drawGraph();
}
function drawGraph() {
  if (!G) return;
  const mode = $('axis').value, p = { A: Acm(), d: dmm() }, C = Cmeas();
  // A/d 축 끝값은 지금 점과 기록 점이 들어가는 가장 작은 값으로 잡는다(기본 설정 5 m가 원점에 몰리지 않게).
  const X0 = AX[mode], X = X0.fit ? { ...X0, max: upTo(1.1 * Math.max(5, X0.x(p), ...recs.map(X0.x))) } : X0;
  G.set(0, X.max, 0, upTo(1.1 * Math.max(1, ...recs.map(r => r.C), C === null ? 0 : C * 1e12, X.f(p)(X.max))));
  G.xname.innerHTML = X.name;
  const on = $('ref').checked;
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) G.curve(G.ref, X.f(p), 0, X.max, 2);
  G.pts.replaceChildren();
  for (const r of recs) { const m = X.same(r, p); G.dot(X.x(r), r.C, { fill: m ? INK : null, op: m ? 1 : 0.55 }); }
  G.cur.style.display = C === null ? 'none' : '';
  if (C !== null) G.k.set(G.cur, { cx: G.gx(X.x(p)), cy: G.gy(C * 1e12) });
  const same = recs.filter(r => X.same(r, p)), a = mode === 'Ad' && same.length >= 2 ? slopeThroughOrigin(same.map(r => [X.x(r), r.C])) : null;
  G.slope.style.display = a === null ? 'none' : '';
  if (a !== null) G.slope.textContent = `기록 점 기울기 ${sigText(a)} pF/m`;
}

for (const id of ['A', 'd', 'V']) $(id).addEventListener('input', draw);
$('axis').addEventListener('change', drawGraph);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 설정의 점을 찍는다. 이미 찍은 설정이면 건너뛴다.
autoRecord({ every: 0.4, ready: () => (Cmeas() === null ? 'V > 0이면 기록' : ''), take() {
  const r = { A: Acm(), d: dmm(), C: Cmeas() * 1e12 };
  if (recs.some(o => o.A === r.A && o.d === r.d)) return false;
  recs.push(r); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => { for (const key in START) $(key).value = START[key]; $('axis').value = 'A'; $('ref').checked = false; recs = []; draw(); });
texts();
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
