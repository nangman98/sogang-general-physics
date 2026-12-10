// 27장 "단일 고리 회로" 시뮬레이션(장면 그림 scenery.js, 측정 도우미 lab.js, 계산 circuit.js, 2026-12-08 다시 만듦).
// 학생이 알아내는 것: 고리를 한 바퀴 돌며 만나는 전위 변화의 합은 0이고(고리 법칙 27.1.3), 전지의 단자 전위차는
// 전류가 클수록 V = ℰ − ir (27.1.13)로 줄어든다. 그래서 (i, V) 점은 절편 ℰ, 기울기 −r인 직선 위에 놓인다.
// 장면: 내부 저항 r인 실제 전지(점선 상자, 교재 그림 27.1.4a처럼 안의 마디 c를 드러냄)와 저항 R의 고리, 위 도선의 전류계,
// 가운데 전압계. 전압계의 두 탐침(+ 주황, − 검정)을 끌어 도선 위 아무 곳에나 댄다. 탐침은 부품 몸통 위에는 서지 않고
// 가까운 끝으로 비킨다. 전압계는 V(+) − V(−)를 보인다. 두 탐침이 한 부품의 양 끝에 있으면 오른쪽 위 고리 표에 그 부품을
// 시계 방향으로 지날 때의 전위 변화를 적고, 세 칸이 차면 합을 적는다. ℰ, r, R을 바꾸면 표를 비운다.
// "기록"은 연속 기록이다. 켜 두면 0.3 s마다 (전류계 i, 전압계 V)를 오른쪽 아래 그래프에 찍는다(이미 찍은 설정은 건너뛴다). 같은 ℰ, r인 점이 둘 이상이면 최소제곱 직선의 기울기와 절편을 적고
// 식 (27.1.13) 직선 V = ℰ − ir을 기준선으로 겹친다(체크로 켬, 처음에 꺼 둠). 재생하면 전하 운반자(노란 점)가 전류 방향으로 i에 비례해 움직인다.
// ↺는 설정과 탐침 자리를 처음으로 돌리고 기록과 표를 지운다.
// (2026-12-09) 두 탐침은 처음에 R 아래 도선과 아래 도선(둘 다 마디 a)에 있어 전압계가 0을 보인다. 기록은 + 탐침이 b, − 탐침이 a에 있어
// 전압계가 단자 전위차를 잴 때만 점을 찍고, 그 밖에는 기록이 켜져 있는 동안 이유를 짧게 적는다.
import { singleLoop } from './circuit.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, scaleOf, wire, joint, battery, resistor, polyLen, pointAt, nearestS, carriers, INK } from './scenery.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numTxt, upTo, lineFit, halo, sym, italic, grip, lcd, recPlot, legend, readoutBox, BLUE, ORANGE, GREEN, BLACK } from './lab.js';

const START = { E: 12, r: 2, R: 4 }, CUR = BLUE;
const $ = id => document.getElementById(id);
const E = () => Number($('E').value), r = () => Number($('r').value), R = () => Number($('R').value);
let S = null, G = null, phase = 0, recs = [], table = {};
let probe = { p: null, m: null };   // 탐침 자리(고리 위 길이 px). 장면을 지을 때 정한다

// 마디 이름과 전위(V_a = 0). 고리 위 길이 u가 어느 마디 도선에 있는지 본다.
function nodeAt(u) {
  const m = S.marks;
  if (u <= m.bat[0] || u >= m.R[1]) return 'a';
  if (u >= m.bat[1] && u <= m.r[0]) return 'c';
  return 'b';
}
const potential = nd => { const { i } = singleLoop(E(), r(), R()); return { a: 0, c: E(), b: E() - i * r() }[nd]; };
// 부품 몸통 위면 가까운 끝으로 비킨다(조금 안쪽, 도선 위)
function snapOff(u) {
  const m = S.marks, d = 6 * S.K;
  for (const [a, b] of [m.bat, m.r, m.R]) if (u > a - d && u < b + d) return u - (a - d) < (b + d) - u ? a - d : b + d;
  return ((u % m.L) + m.L) % m.L;
}
const meterV = () => potential(nodeAt(probe.p)) - potential(nodeAt(probe.m));

fill();
stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h), sq = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg27)' });
  const rb = readoutBox($('scene'));
  const X0 = Math.max(80 * K, 0.14 * w), X1 = w - Math.max(80 * K, 0.12 * w), Y0 = rb.y + rb.height + 44 * K, Y1 = h - 30 * K, H = Y1 - Y0;
  el('rect', { x: X0 - 50 * K, y: Y0 - 26 * K, width: X1 - X0 + 100 * K, height: H + 50 * K, rx: 10, fill: 'url(#board27)', stroke: '#cdbb98', 'stroke-width': 1 });
  const ya = Y0 + 0.94 * H, bat = [Y0 + 0.84 * H, Y0 + 0.52 * H], rr = [Y0 + 0.42 * H, Y0 + 0.16 * H], RR = [Y0 + 0.26 * H, Y0 + 0.74 * H];
  const loop = [[X0, ya], [X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, ya]];
  const sOf = (x, y) => nearestS(loop, [x, y]);
  const marks = { bat: [sOf(X0, bat[0]), sOf(X0, bat[1])], r: [sOf(X0, rr[0]), sOf(X0, rr[1])], R: [sOf(X1, RR[0]), sOf(X1, RR[1])], L: polyLen(loop) };
  const g = el('g');
  el('rect', { x: X0 - 40 * K, y: Y0 + 0.1 * H, width: 92 * K, height: 0.8 * H, rx: 6, fill: 'none', stroke: '#6f6f6f', 'stroke-width': 1.3, 'stroke-dasharray': '6 5' }, g);
  wire(el, g, [[X0, bat[1]], [X0, rr[0]]], K);
  wire(el, g, [[X0, rr[1]], [X0, Y0], [X1, Y0], [X1, RR[0]]], K);
  wire(el, g, [[X1, RR[1]], [X1, Y1], [X0, Y1], [X0, bat[0]]], K);
  battery(el, g, X0, bat[1], bat[0], K);
  resistor(el, g, X0, rr[0], X0, rr[1], K, 0.8);
  resistor(el, g, X1, RR[0], X1, RR[1], K, 0.7);
  const yc = (bat[1] + rr[0]) / 2;
  for (const y of [ya, yc]) joint(el, g, X0, y, K);
  joint(el, g, X0, Y0, K);
  const fs = 17 * sq, lab = (s, x, y, a = 'end') => { const t = halo(el('text', { x, y, 'text-anchor': a, 'font-size': fs, 'font-weight': 700, fill: INK }, g), 3.5); t.textContent = s; };
  lab('a', X0 - 12 * K, ya + 6 * K); lab('c', X0 - 12 * K, yc + 6 * K); lab('b', X0 - 12 * K, Y0 - 8 * K);
  for (const [s, x, y] of [['r', X0 + 30 * K, (rr[0] + rr[1]) / 2 + 7 * K], ['ℰ', X0 + 32 * K, (bat[0] + bat[1]) / 2 + 8 * K], ['R', X1 + 28 * K, (RR[0] + RR[1]) / 2 + 7 * K]])
    el('text', { x, y, 'text-anchor': 'middle', 'font-size': 21 * sq, 'font-style': 'italic', 'font-family': s === 'ℰ' ? 'Cambria Math, STIX Two Math, serif' : 'Times New Roman, serif', fill: INK }, g).textContent = s;
  const flow = carriers(el, undefined, K);
  // 전류계(위 도선 오른쪽). 도선을 끊고 그 자리에 놓는다.
  const aw = 96 * K, ah = 44 * K, ax = X1 - aw - 30 * K;
  const am = lcd(k, { x: ax, y: Y0 - ah / 2, w: aw, h: ah, size: 14 * sq, title: '전류계' });
  // 전류 방향 화살표(아래 도선)
  const A = { bw: 5 * K, hl: 13 * K, hw: 16 * K }, mx = (X0 + X1) / 2, al = Math.min(70 * K, 0.22 * (X1 - X0));
  const dn = bigArrow(k, CUR, A); dn.set(mx + al / 2, Y1 + 15 * K, mx - al / 2, Y1 + 15 * K);
  const li = sym(k, CUR, 'i', { size: 20 * sq }); li.setAttribute('x', mx - al / 2 - 14 * K); li.setAttribute('y', Y1 + 21 * K);
  // 전압계(고리 가운데)와 두 탐침
  const vw = Math.min(150 * K, 0.4 * (X1 - X0)), vh = 58 * K, vx = (X0 + X1) / 2 - vw / 2 + 20 * K, vy = Y0 + 0.36 * H;
  el('rect', { x: vx - 4, y: vy - 4, width: vw + 8, height: vh + 26 * K, rx: 9, fill: '#f6c343', stroke: '#1a1a1a', 'stroke-width': 1.2 });
  const vm = lcd(k, { x: vx, y: vy, w: vw, h: vh, size: 19 * sq, title: '전압계' });
  const jp = [vx + vw * 0.28, vy + vh + 12 * K], jm = [vx + vw * 0.72, vy + vh + 12 * K];
  for (const [[x, y], c, s] of [[jp, ORANGE, '+'], [jm, BLACK, '−']]) {
    el('circle', { cx: x, cy: y, r: 7 * K, fill: c, stroke: '#1a1a1a', 'stroke-width': 1 });
    el('text', { x: x + 13 * K, y: y + 5 * K, 'font-size': 14 * sq, 'font-weight': 700, fill: '#1a1a1a' }).textContent = s;
  }
  const leads = el('g');
  S = { k, el, K, sq, loop, marks, am, vm, jp, jm, leads, flow, li, dn };
  const piece = (a, b) => { const pts = [pointAt(loop, a)]; for (let i = 1; i < loop.length; i++) { const si = nearestS(loop, loop[i]); if (si > a && si < b) pts.push(loop[i]); } pts.push(pointAt(loop, b)); return { pts, off: -a }; };
  S.pieces = [piece(0, marks.bat[0]), piece(marks.bat[1], marks.r[0]), piece(marks.r[1], marks.R[0]), piece(marks.R[1], marks.L)];
  probe.p ??= sOf(X1, Y0 + 0.86 * H);   // 두 탐침 모두 마디 a(R 아래 도선, 아래 도선)에서 시작한다
  probe.m ??= sOf(X0 + 0.25 * (X1 - X0), Y1);
  // 탐침 손잡이(끝이 도선에 닿는 바늘). 끌면 고리 위 가장 가까운 곳으로 붙는다.
  const tip = c => { const b = el('g'); el('path', { d: `M0,0 L${-5 * K},${-14 * K} L${-5 * K},${-40 * K} L${5 * K},${-40 * K} L${5 * K},${-14 * K} Z`, fill: c, stroke: '#1a1a1a', 'stroke-width': 1, transform: 'rotate(25)' }, b); return b; };
  S.bp = tip(ORANGE); S.bm = tip('#2b2b2b');
  S.gp = grip(k, ORANGE, { name: '전압계 + 탐침, 끌어서 도선에 댐', K, ring: false, body: S.bp, move: (x, y) => { probe.p = snapOff(nearestS(loop, [x, y])); draw(); }, key: (dx, dy) => { probe.p = snapOff(probe.p + 12 * K * (dx - dy)); draw(); } });
  S.gm = grip(k, INK, { name: '전압계 − 탐침, 끌어서 도선에 댐', K, ring: false, body: S.bm, move: (x, y) => { probe.m = snapOff(nearestS(loop, [x, y])); draw(); }, key: (dx, dy) => { probe.m = snapOff(probe.m + 12 * K * (dx - dy)); draw(); } });
  probe.p = snapOff(probe.p); probe.m = snapOff(probe.m);
  S.home = { p: snapOff(sOf(X1, Y0 + 0.86 * H)), m: snapOff(sOf(X0 + 0.25 * (X1 - X0), Y1)) };
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k;
  // 위: 고리 표, 아래: (i, V) 기록 그래프
  const tx = 16, tw = w - 32, rowH = 27, ty = 8;
  el('rect', { x: tx, y: ty, width: tw, height: rowH * 5 + 8, rx: 6, fill: '#ffffff', stroke: '#cfcfcf' });
  const head = el('text', { x: tx + 12, y: ty + 21, 'font-size': 15, 'font-weight': 700, fill: INK });
  head.textContent = '고리 표 (a에서 시계 방향으로 돌 때의 전위 변화)';
  const rows = [['bat', '전지 기전력 ℰ (a → c)'], ['r', '내부 저항 r (c → b)'], ['R', '저항 R (b → a)'], ['sum', '합']];
  G = { k, cells: {} };
  rows.forEach(([key, name], j) => {
    const y = ty + 21 + rowH * (j + 1);
    if (key === 'sum') el('line', { x1: tx + 10, x2: tx + tw - 10, y1: y - 19, y2: y - 19, stroke: '#9a9a9a' });
    el('text', { x: tx + 22, y, 'font-size': 15, fill: INK }).textContent = name;
    G.cells[key] = el('text', { x: tx + tw - 20, y, 'text-anchor': 'end', 'font-size': 16, 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK });
  });
  const T = ty + rowH * 5 + 8 + 46;
  G.P = recPlot(k, { L: 66, T, R: w - 18, B: h - 48, xname: `${italic('i')} (A)`, yname: `전압계 ${italic('V')} (V)`, id: 'clip27a' });
  G.slope = halo(el('text', { x: 76, y: h - 60, 'font-size': 14, fill: INK }), 3);
  legend(k, w - 18, T - 16, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }]);
  G.refKey = legend(k, w - 148, T - 16, [{ kind: 'line', color: GREEN, text: '식 (27.1.13)' }]);
  drawGraph();
});

function drawGraph() {
  if (!G || !S) return;
  for (const key of ['bat', 'r', 'R']) G.cells[key].textContent = key in table ? `${numTxt(table[key], true)} V` : '—';
  const full = ['bat', 'r', 'R'].every(key => key in table);
  G.cells.sum.textContent = full ? `${numTxt(Math.abs(table.bat + table.r + table.R) < 1e-9 ? 0 : table.bat + table.r + table.R)} V` : '—';
  const { i } = singleLoop(E(), r(), R()), same = recs.filter(c => c.E === E() && c.r === r());
  const imax = upTo(Math.max(E() / (r() + 0.5), ...recs.map(c => c.i), 0.1) * 1.05);
  const vals = [E(), meterV(), ...recs.map(c => c.V)], vmax = upTo(Math.max(...vals, 1) * 1.05), vmin = Math.min(...vals) < -1e-9 ? -upTo(-Math.min(...vals) * 1.05) : 0;
  const on = $('ref').checked;
  G.refKey.style.display = on ? '' : 'none';
  G.P.draw({ xr: [0, imax], yr: [vmin, vmax], curves: on ? [{ f: x => E() - x * r(), color: GREEN }] : [],
    pts: recs.map(c => ({ x: c.i, y: c.V, on: c.E === E() && c.r === r() })), cur: { x: i, y: meterV() } });
  const fit = same.length >= 2 && new Set(same.map(c => c.i)).size >= 2 ? lineFit(same.map(c => [c.i, c.V])) : null;
  G.slope.style.display = fit ? '' : 'none';
  if (fit) G.slope.textContent = `기록 점 직선  기울기 ${numTxt(fit[1])} Ω, 절편 ${numTxt(fit[0])} V`;
}

function fill() {
  const { i } = singleLoop(E(), r(), R());
  $('ival').innerHTML = `전류계 ${tex(`\\textcolor{#840025}{i = ${num(i)}\\ \\mathrm{A}}`)}`;
  $('Vval').innerHTML = S ? `전압계 ${tex(`V = ${num(meterV())}\\ \\mathrm{V}`)}` : '';
  $('Eval').innerHTML = tex(`${num(E())}\\ \\mathrm{V}`);
  $('rval').innerHTML = tex(`${num(r())}\\ \\Omega`);
  $('Rval').innerHTML = tex(`${num(R())}\\ \\Omega`);
}

function draw() {
  if (!S) { fill(); return; }
  const { k, el, K, loop, leads } = S, { i } = singleLoop(E(), r(), R());
  S.am.set(`${numTxt(i)} A`);
  S.vm.set(`${numTxt(meterV())} V`);
  S.flow.set(S.pieces, phase);
  for (const e of [S.dn.g, S.li]) e.style.display = i > 1e-9 ? '' : 'none';
  // 탐침과 선(전압계 단자에서 탐침까지 늘어진 선)
  leads.replaceChildren();
  for (const [u, jack, body, gr, c] of [[probe.p, S.jp, S.bp, S.gp, ORANGE], [probe.m, S.jm, S.bm, S.gm, '#2b2b2b']]) {
    // 선은 탐침이 단자보다 아래면 둘 사이에서 처지고(아래 도선 밑으로 내려가 i 글자를 지나지 않게) 위면 단자 아래로 늘어진다.
    const [x, y] = pointAt(loop, u), mx = (x + jack[0]) / 2, my = y > jack[1] ? (y + jack[1]) / 2 + 24 * K : Math.max(y, jack[1]) + 40 * K;
    el('path', { d: `M${jack[0]},${jack[1]} Q${mx},${my} ${x},${y}`, fill: 'none', stroke: c, 'stroke-width': 2.4 * K, 'stroke-opacity': 0.85 }, leads);
    body.setAttribute('transform', `translate(${x.toFixed(1)},${y.toFixed(1)})`); gr.at(x, y);
  }
  // 고리 표. 두 탐침이 한 부품의 양 끝 마디에 있으면 그 부품의 시계 방향 전위 변화를 적는다.
  const np = nodeAt(probe.p), nm = nodeAt(probe.m), comp = { 'a,c': ['bat', 'a', 'c'], 'b,c': ['r', 'c', 'b'], 'a,b': ['R', 'b', 'a'] }[[np, nm].sort().join(',')];
  if (comp) { const [key, from] = comp; table[key] = nm === from ? meterV() : -meterV(); }
  fill();
  drawGraph();
}
// 전압계가 전지 단자 전위차 V_b − V_a를 재는 자리인가. 아니면 이유 글.
function aimed() { return S && nodeAt(probe.p) === 'b' && nodeAt(probe.m) === 'a' ? '' : '+ 탐침을 b, − 탐침을 a에 대야 기록됨'; }

clock({
  step(dt) {
    if (!S) return true;
    phase += Math.min(360, 24 * singleLoop(E(), r(), R()).i) * S.K * dt;
    draw();
    return true;
  },
  reset() { phase = 0; for (const key in START) $(key).value = START[key]; $('ref').checked = false; recs = []; table = {}; probe = { p: null, m: null }; if (S) probe = { ...S.home }; draw(); },
});
for (const id of ['E', 'r', 'R']) $(id).addEventListener('input', () => { table = {}; draw(); });
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 탐침이 단자에 있는 동안 0.3 s마다 지금 설정을 찍는다. 이미 찍은 설정은 건너뛰므로 R을 움직이면 점이 이어지고 가만히 있으면 늘지 않는다.
autoRecord({ every: 0.3, ready: aimed, take() {
  const c = { E: E(), r: r(), R: R(), i: singleLoop(E(), r(), R()).i, V: meterV() };
  if (recs.some(d => d.E === c.E && d.r === c.r && d.R === c.R && Math.abs(d.V - c.V) < 1e-12)) return false;
  recs.push(c); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
