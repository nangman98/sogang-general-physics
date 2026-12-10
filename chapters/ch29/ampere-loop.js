// 29장 "앙페르 법칙" 시뮬레이션(공용 틀 core/simshell.js). 장면 두 가지를 고른다.
// 전류 세 개: 1 cm 모눈 판 위에 종이 면에 수직인 도선 1, 2, 3(i > 0은 나오는 쪽 ⊙)과 육각형 앙페르 고리. 고리는 꼭짓점 순서대로(처음에는 반시계) 적분한다.
//   꼭짓점과 도선을 끌어 옮긴다. 고리 변은 도선 중심에서 0.5 cm 안으로 들어올 수 없다(고리가 도선을 자르지 않게). 고리 위 20곳에 그 점의 B(보라)를 그린다.
//   읽기 칸의 ∮B·ds는 고리 변마다 400칸으로 나눈 중점 합(수치 적분)이고 μ0 i_enc의 i_enc는 고리가 감은 횟수로 센 알짜 전류다(magfield.js).
// 굵은 도선: 반지름 R = 2 cm인 도선에 전류 i가 고르게 흐른다. 반지름 r인 원형 고리(끌거나 slider)의 ∮B·ds = B(2πr)와 i_enc를 보인다.
// 기록(2026-12-09 더함). 오른쪽 그래프에 전류 세 개 장면은 (i_enc, 잰 ∮B·ds)를, 굵은 도선 장면은 (r, B)를 찍는다. 고리 모양, 도선 자리, 바깥 전류를
//   바꿔 찍어도 점이 기울기 μ0인 한 직선 위에 오는 것을 학생이 찾는다. "기록"은 연속 기록이다. 켜 두면 0.4 s마다 지금 점을 찍되 직전 점과 같으면 건너뛴다. 기준선 μ0 i_enc (29.3.1)과 굵은 도선의 (29.3.7), (29.3.4) 곡선은 체크로 켠다(처음에는 꺼 둠).
//   읽기 칸에는 μ0를 곱하지 않은 i_enc를 둔다. ↺는 장면, 전류, 도선과 고리 자리를 처음으로 돌리고 기록을 지운다.
// 자기장선은 A가 일정한 선이고 선 간격이 1/B에 비례한다. B 화살표는 굵기가 작은 bigArrow이고 길이는 B에 비례하되 1.4 cm에서 자른다.
import { wiresA, wiresB, loopIntegral, enclosed, segDist, thickB, thickEnc, circleIntegral, MU0 } from './magfield.js';
import { sig } from './fieldlines.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { recPlot, legend, italic, GREEN } from './lab.js';
import { autoRecord } from '../../core/autorec.js';
import { paints, board, wireDot, sym, note, draggable, fieldLines, chevron, grip, BF, INK } from './scenery.js';

const RW = 0.3, GAP = 0.5, MINW = 1.2, DA = 2e-7 * 5 * 0.3, RT = 2, RMAX = 6, BMAX = 100;
const $ = id => document.getElementById(id);
const mode = () => $('mode').value;
const cur = () => [Number($('i1').value), Number($('i2').value), Number($('i3').value)];
const WIRES0 = [{ x: -2, y: 0.5 }, { x: 1.5, y: -1 }, { x: 5.5, y: 1 }], LOOP0 = [[-4.5, -2.5], [0.5, -3], [3.2, -1.8], [3, 2], [-0.5, 2.8], [-4.6, 1.8]];
const START = { mode: 'three', i1: '5', i2: '-3', i3: '4', it: '10', r: '1' };
let wires = WIRES0.map(q => ({ ...q })), loop = LOOP0.map(q => [...q]);
let S = null, G = null, recs = [], now = null;   // now: 지금 기록할 점 { x, y }

let KK = null;
function build(k) {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.7, h / 320));
  KK = k;
  paints(el);
  S = { k, el, set: k.set, K, w, h };
  if (mode() === 'three') buildThree(); else buildThick();
  draw();
  // 굵은 도선 배치는 읽기 칸 크기에 달려 있다. 장면을 바꾼 직후에는 읽기 칸이 앞 장면 글이므로 글을 채운 뒤 한 번 더 짓는다
  if (mode() === 'thick') { const nb = readBox(); if (Math.abs(nb.r - S.rb.r) > 2 || Math.abs(nb.b - S.rb.b) > 2) { $('scene').lastChild.replaceChildren(); build(k); } }
}
const W = () => wires.map((q, j) => ({ ...q, i: cur()[j] }));
function readBox() {
  const a = document.querySelector('.readout').getBoundingClientRect(), b = $('scene').getBoundingClientRect();
  return { r: a.right - b.left, b: a.bottom - b.top };
}

// ── 전류 세 개 ──
function buildThree() {
  const { el, w, h, K, k } = S, s = Math.min(w / 17, h / 9.4), cx = w / 2 + 0.3 * s, cy = h / 2 + 0.4 * s;
  const X = x => cx + x * s, Y = y => cy - y * s;
  Object.assign(S, { s, cx, cy, X, Y, toCm: p => ({ x: (p.x - cx) / s, y: (cy - p.y) / s }),
    x0: -cx / s, x1: (w - cx) / s, y0: (cy - h) / s, y1: cy / s });
  board(el, w, h, X, Y, S.x0, S.x1, S.y0, S.y1);
  S.lines = el('g'); S.loopG = el('g'); S.barrows = el('g'); S.wireG = el('g'); S.grips = el('g'); S.labels = el('g');
  S.lab = [1, 2, 3].map(j => sym(el, INK, 'i', String(j), 21 * K, S.labels));
  // 끌기 대상은 그릴 때마다 옮긴다.
  S.wgrab = wires.map((q, j) => {
    const c = el('circle', { r: 20 * K, fill: '#ffffff', 'fill-opacity': 0.01 });
    draggable($('scene'), c, k.toSvg, { move: p => moveWire(j, S.toCm(p)) });
    return c;
  });
  S.vgrab = loop.map((q, j) => {
    const c = grip(el, S.grips, 8 * K);
    draggable($('scene'), c, k.toSvg, { move: p => moveVertex(j, S.toCm(p)) });
    return c;
  });
  drawLines();
}
const inScene = (x, y, m = 0.6) => x > S.x0 + m && x < S.x1 - m && y > S.y0 + m && y < S.y1 - m;
const clear = (poly, ws) => ws.every(q => poly.every((p, j) => segDist(q.x, q.y, p, poly[(j + 1) % poly.length]) >= GAP));
function underBox(x, y) { const rb = readBox(); return S.X(x) < rb.r + 30 * S.K && S.Y(y) < rb.b + 30 * S.K; }
function moveWire(j, p) {
  const x = Math.round(p.x * 10) / 10, y = Math.round(p.y * 10) / 10, nw = wires.map((q, k) => (k === j ? { x, y } : q));
  if (!inScene(x, y, 1) || underBox(x, y) || !clear(loop, [nw[j]])) return;
  if (nw.some((q, k) => k !== j && Math.hypot(q.x - x, q.y - y) < MINW)) return;
  wires = nw; drawLines(); draw();
}
function moveVertex(j, p) {
  const v = [Math.round(p.x * 10) / 10, Math.round(p.y * 10) / 10], nl = loop.map((q, k) => (k === j ? v : q));
  if (!inScene(v[0], v[1], 0.3) || !clear(nl, wires)) return;
  loop = nl; draw();
}
function drawLines() {
  const { el, X, Y, w, h, K } = S, ws = W().filter(q => q.i !== 0);
  S.lines.replaceChildren();
  if (!ws.length) return;
  fieldLines(el, S.lines, { A: (x, y) => wiresA(ws.map(q => ({ ...q, x: q.x / 100, y: q.y / 100 })), x / 100, y / 100), Bdir: (x, y) => wiresB(ws, x, y), X, Y,
    x0: S.x0, x1: S.x1, y0: S.y0, y1: S.y1, nx: Math.round(w / 4), ny: Math.round(h / 4), dA: DA, width: 1.3, arrow: 8 * Math.sqrt(K),
    skip: (x, y) => ws.some(q => Math.hypot(x - q.x, y - q.y) < RW * 1.2) });
  S.lines.setAttribute('opacity', 0.75);
}
function drawThree() {
  const { el, set, K, X, Y, s } = S, ws = W();
  // 고리. 검은 선, 변마다 적분 방향 화살촉.
  S.loopG.replaceChildren();
  el('polygon', { points: loop.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' '), fill: '#0072B2', 'fill-opacity': 0.05, stroke: INK, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, S.loopG);
  loop.forEach(([x1, y1], j) => {
    const [x2, y2] = loop[(j + 1) % loop.length], L = Math.hypot(x2 - x1, y2 - y1);
    if (L * s > 40) chevron(el, S.loopG, X((x1 + x2) / 2), Y((y1 + y2) / 2), (x2 - x1) / L, -(y2 - y1) / L, 14 * Math.sqrt(K), INK);
  });
  // 고리 위 B. 둘레 20곳.
  S.barrows.replaceChildren();
  const per = loop.reduce((a, p, j) => a + Math.hypot(loop[(j + 1) % loop.length][0] - p[0], loop[(j + 1) % loop.length][1] - p[1]), 0);
  for (let m = 0; m < 20; m++) {
    let want = (m + 0.5) * per / 20, j = 0;
    for (; j < loop.length; j++) { const [x1, y1] = loop[j], [x2, y2] = loop[(j + 1) % loop.length], L = Math.hypot(x2 - x1, y2 - y1); if (want <= L) break; want -= L; }
    j = Math.min(j, loop.length - 1);
    const [x1, y1] = loop[j], [x2, y2] = loop[(j + 1) % loop.length], L = Math.hypot(x2 - x1, y2 - y1) || 1, px = x1 + (x2 - x1) * want / L, py = y1 + (y2 - y1) * want / L;
    const [bx, by] = wiresB(ws.map(q => ({ ...q, x: q.x / 100, y: q.y / 100 })), px / 100, py / 100), B = Math.hypot(bx, by) * 1e6;
    if (B * 0.9 * K < 3) continue;
    const len = Math.min(B * 0.9 * K, 1.4 * s), a = bigArrow(S.k, BF, { bw: 3.2 * K, hl: 9 * K, hw: 10 * K });
    S.barrows.appendChild(a.g);
    a.set(X(px), Y(py), X(px) + bx / Math.hypot(bx, by) * len, Y(py) - by / Math.hypot(bx, by) * len);
  }
  S.wireG.replaceChildren();
  ws.forEach((q, j) => {
    wireDot(el, S.wireG, X(q.x), Y(q.y), RW * s, q.i);
    set(S.wgrab[j], { cx: X(q.x), cy: Y(q.y) });
    // 이름은 도선 오른쪽 위. 그 자리가 다른 도선 가까이면 왼쪽 아래.
    const near = ws.some((o, k) => k !== j && o.x > q.x && o.x - q.x < 2 && o.y > q.y - 0.5 && o.y - q.y < 1.5);
    const sx = near ? -1 : 1;
    set(S.lab[j], { x: X(q.x) + sx * (RW * s + 13 * K), y: Y(q.y) - sx * (RW * s + 2 * K) + 7 * K * (near ? 1.8 : 0.6) });
  });
  loop.forEach(([x, y], j) => set(S.vgrab[j], { cx: X(x), cy: Y(y) }));
  const I = loopIntegral(loop.map(([x, y]) => [x / 100, y / 100]), ws.map(q => ({ ...q, x: q.x / 100, y: q.y / 100 }))) * 1e6;
  const enc = enclosed(loop, ws), Iz = Math.abs(I) < 1e-4 ? 0 : I;   // 감싼 전류가 0일 때 수치 적분의 찌꺼기(10⁻⁷ μT·m 꼴)는 0으로 적는다
  $('intval').innerHTML = tex(`\\textcolor{#840025}{\\oint\\vec B\\cdot d\\vec s = ${sig(Iz)}\\ \\mu\\mathrm{T\\cdot m}}`);
  $('encval').innerHTML = tex(`i_{enc} = ${sig(enc)}\\ \\mathrm{A}`);
  now = { x: enc, y: Iz, key: cur().join() };
  drawGraph();
  $('bval').innerHTML = '';
  for (const j of [1, 2, 3]) $(`i${j}val`).innerHTML = tex(`${sig(cur()[j - 1])}\\ \\mathrm{A}`) + (cur()[j - 1] > 0 ? ' ' + tex('\\odot') : cur()[j - 1] < 0 ? ' ' + tex('\\otimes') : '');
}

// ── 굵은 도선 ──
function buildThick() {
  const { el, w, h, K, k } = S, rb = readBox(), fs = 14 * Math.sqrt(K);
  S.rb = rb;
  // 도선을 장면 오른쪽 아래에 크게 둔다. 반지름 6 cm 고리와 그 위 B 화살표(약 0.4 cm)가 읽기 칸(왼쪽 위)에 닿지 않는 가장 큰 배율을 고른다
  let s = Math.min((w - 24) / (2 * RMAX + 1), (h - 24) / (2 * RMAX + 1)), cx, cy;
  for (; s > 4; s *= 0.98) {
    cx = Math.max(w / 2, w - 12 - (RMAX + 0.5) * s); cy = Math.max(h / 2, h - 12 - (RMAX + 0.5) * s);
    if (Math.hypot(Math.max(0, cx - rb.r - 20), Math.max(0, cy - rb.b)) >= (RMAX + 0.5) * s) break;
  }
  const X = x => cx + x * s, Y = y => cy - y * s;
  Object.assign(S, { s, cx, cy, X, Y, fs });
  board(el, w, h, X, Y, -cx / s, (w - cx) / s, (cy - h) / s, cy / s);
  // 도선 단면. 구리 판에 고르게 흐르는 전류(작은 ⊙).
  el('circle', { cx: X(0), cy: Y(0), r: RT * s, fill: 'url(#cuflat29)', stroke: '#5a2c10', 'stroke-width': 1.5 });
  for (let x = -RT; x <= RT; x += 0.5) for (let y = -RT; y <= RT; y += 0.5) if (Math.hypot(x, y) < RT - 0.25) {
    el('circle', { cx: X(x), cy: Y(y), r: 0.09 * s, fill: 'none', stroke: '#3a1a08', 'stroke-width': 1 }); el('circle', { cx: X(x), cy: Y(y), r: 1.6, fill: '#3a1a08' });
  }
  el('line', { x1: X(0), y1: Y(0), x2: X(RT * Math.cos(-2.4)), y2: Y(RT * Math.sin(-2.4)), stroke: INK, 'stroke-width': 1.5 });
  S.lR = note(el, el('g'), X(RT * Math.cos(-2.4)) - 6, Y(RT * Math.sin(-2.4)) + 20 * K, fs, `${'<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">R</tspan>'} = 2.00 cm`, 'end');
  S.circ = el('g'); S.barrows = el('g');
  S.lr = sym(el, INK, 'r', '', 20 * K);
  S.rgrip = grip(el, el('g'), 9 * K);
  draggable($('scene'), S.rgrip, k.toSvg, { cursor: 'ew-resize', move: p => {
    const r = Math.max(0, Math.min(RMAX, Math.round(Math.hypot(p.x - cx, p.y - cy) / s * 10) / 10));
    if (r !== Number($('r').value)) { $('r').value = r; draw(); }
  } });
}
function drawThick() {
  const { el, set, K, X, Y, s } = S, i = Number($('it').value), r = Number($('r').value);
  const B = thickB(i, RT / 100, r / 100) * 1e6, enc = thickEnc(i, RT, r), I = r > 0 ? circleIntegral(i, RT / 100, r / 100) * 1e6 : 0;
  S.circ.replaceChildren(); S.barrows.replaceChildren();
  if (r > 0) {
    el('circle', { cx: X(0), cy: Y(0), r: r * s, fill: '#0072B2', 'fill-opacity': 0.05, stroke: INK, 'stroke-width': 2.6, 'stroke-dasharray': r < RT ? '8 5' : 'none' }, S.circ);
    for (const a of [Math.PI / 2, -Math.PI / 2]) if (r * s > 20) chevron(el, S.circ, X(r * Math.cos(a)), Y(r * Math.sin(a)), -Math.sin(a), -Math.cos(a), 14 * Math.sqrt(K), INK);
    el('line', { x1: X(0), y1: Y(0), x2: X(r), y2: Y(0), stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }, S.circ);
    const len = Math.min(B * 0.45 * K, 1.2 * s), na = Math.max(4, Math.min(12, Math.round(2 * Math.PI * r * s / 55)));
    if (len >= 3) for (let m = 0; m < na; m++) {
      const a0 = (m + 0.5) * 2 * Math.PI / na, px = r * Math.cos(a0), py = r * Math.sin(a0), ux = -Math.sin(a0), uy = Math.cos(a0);
      const ar = bigArrow(S.k, BF, { bw: 3.6 * K, hl: 10 * K, hw: 11 * K }); S.barrows.appendChild(ar.g);
      ar.set(X(px), Y(py), X(px) + ux * len, Y(py) - uy * len);
    }
  }
  set(S.rgrip, { cx: X(r), cy: Y(0) });
  S.lr.style.display = r * s > 26 ? '' : 'none';
  set(S.lr, { x: X(r / 2), y: Y(0) - 8 * K });
  $('intval').innerHTML = tex(`\\textcolor{#840025}{\\oint\\vec B\\cdot d\\vec s = B(2\\pi r) = ${sig(I)}\\ \\mu\\mathrm{T\\cdot m}}`);
  $('encval').innerHTML = tex(`i_{enc} = ${sig(enc)}\\ \\mathrm{A}`);
  now = { x: r, y: B, key: String(i) };
  drawGraph();
  $('bval').innerHTML = tex(`B = ${sig(B)}\\ \\mu\\mathrm{T}`);
  $('itval').innerHTML = tex(`${sig(i)}\\ \\mathrm{A}`);
  $('rval').innerHTML = tex(`${sig(r)}\\ \\mathrm{cm}`);
}

function draw() { if (!S) return; if (mode() === 'three') drawThree(); else drawThick(); }

// 기록 그래프. 전류 세 개는 가로 i_enc (A), 세로 잰 ∮B·ds (μT·m). 굵은 도선은 가로 r (cm), 세로 B (μT)
function buildGraph(k) {
  const { w, h } = k, T = 54, three = mode() === 'three';
  k.el('g').parentNode.replaceChildren();
  G = { k, three, P: recPlot(k, { L: 70, T, R: w - 18, B: h - 50, id: 'clip29a',
    xname: three ? `${italic('i', 'enc')} (A)` : `${italic('r')} (cm)`, yname: three ? `잰 ∮${italic('B')}·d${italic('s')} (μT·m)` : `${italic('B')} (μT)` }) };
  const lg1 = legend(k, w - 18, T - 32, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }]);
  G.lg = legend(k, lg1.getBBox().x - 14, T - 32, [{ kind: 'line', color: GREEN, text: three ? `${italic('μ')}<tspan font-size="0.75em" dy="0.3em">0</tspan><tspan dy="-0.3em">${italic('i')}</tspan><tspan font-size="0.75em" dy="0.3em">enc</tspan><tspan dy="-0.3em"> (29.3.1)</tspan>` : '식 (29.3.7), (29.3.4)' }]);
  drawGraph();
}
function drawGraph() {
  if (!G || !now) return;
  if (G.three !== (mode() === 'three')) { buildGraph(G.k); return; }
  const ref = $('ref').checked, mine = recs.filter(r => r.mode === mode());
  G.lg.style.display = ref ? '' : 'none';
  if (G.three) {
    const m = Math.max(10, ...mine.map(r => Math.abs(r.x)), Math.abs(now.x));
    const xm = m <= 10 ? 10 : m <= 20 ? 20 : 30, ym = xm * 1.25;
    G.P.draw({ xr: [-xm, xm], yr: [-ym, ym], curves: ref ? [{ f: x => MU0 * x * 1e6, color: GREEN }] : [], pts: mine.map(r => ({ x: r.x, y: r.y })), cur: now });
  } else {
    const i = Number($('it').value);
    G.P.draw({ xr: [0, RMAX], yr: [0, BMAX], curves: ref ? [{ f: r => thickB(i, RT / 100, r / 100) * 1e6, color: GREEN }] : [], pts: mine.map(r => ({ x: r.x, y: r.y, on: r.key === now.key })), cur: now });
  }
}
// 장면을 바꾸면 조작 막대를 바꾸고 같은 층에 다시 짓는다.
function rebuild() {
  for (const e of document.querySelectorAll('.m3')) e.hidden = mode() !== 'three';
  for (const e of document.querySelectorAll('.mt')) e.hidden = mode() !== 'thick';
  $('bval').style.display = mode() === 'thick' ? '' : 'none';
  if (!KK) return;
  $('scene').lastChild.replaceChildren();
  build(KK);
}
$('mode').addEventListener('change', rebuild);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 점을 찍는다. 직전 점과 장면, 전류, 값이 같으면 건너뛴다(가만히 있으면 점이 쌓이지 않는다).
autoRecord({ every: 0.4, take() {
  if (!now) return false;
  const last = recs[recs.length - 1];
  if (last && last.mode === mode() && last.x === now.x && last.y === now.y && last.key === now.key) return false;
  recs.push({ mode: mode(), ...now }); if (recs.length > 60) recs.shift(); drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  for (const id in START) $(id).value = START[id];
  $('ref').checked = false; wires = WIRES0.map(q => ({ ...q })); loop = LOOP0.map(q => [...q]); recs = []; rebuild();
});
for (const id of ['i1', 'i2', 'i3']) $(id).addEventListener('input', () => { if (mode() === 'three') { drawLines(); draw(); } });
for (const id of ['it', 'r']) $(id).addEventListener('input', draw);
$('bval').style.display = 'none';
stage($('scene'), build);
stage($('graphs'), buildGraph);
