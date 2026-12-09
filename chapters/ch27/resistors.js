// 27장 "저항의 병렬연결과 직렬연결" 시뮬레이션(장면 그림 scenery.js, 측정 도우미 lab.js, 계산 circuit.js, 2026-12-08 다시 만듦).
// 학생이 알아내는 것: 저항을 병렬로 하나 더 이을 때마다 전지 전류가 늘어 등가 저항 R_eq = ℰ/i가 줄고,
// 가장 작은 저항보다도 작아진다(27.2.7). 이미 있던 가지의 전류는 가지를 더해도 그대로다. 직렬로 바꾸면 반대로 커진다(27.1.7).
// 장면: 기전력 ℰ = 12.0 V인 이상적인 전지와 저항 n개(1–4). 전지 옆 전류계가 전체 전류 i를, 병렬일 때 가지마다 놓인 작은 전류계가
// 가지 전류 i_j를 보인다. 저항 몸통을 위아래로 끌거나 slider로 R_j를 바꾼다. "가지 더하기" 단추는 n을 하나 늘린다(4 다음은 1).
// "기록"은 (n, ℰ/i)를 오른쪽 그래프에 찍는다. 같은 연결, 같은 R_1…R_4의 점은 채우고 나머지는 속 빈 점이다.
// 기준선은 지금 저항 값으로 계산한 식 (27.2.7)(직렬이면 27.1.7)의 R_eq를 n마다 이은 선이고, 점선은 지금 이은 저항 가운데 가장 작은 값이다.
// 재생하면 전하 운반자(노란 점)가 그 도선의 전류에 비례하는 빠르기로 움직인다. ↺는 기록을 지우고 처음 설정으로 돌린다.
// (2026-12-09) 기준선은 체크로 켠다(처음에 꺼 둠). 직렬로 바꾸면 머리 빨간 식과 식 번호를 직렬 식 (27.1.7)로 바꾸고 "가장 작은 R_j" 점선은 뺀다.
import { network } from './circuit.js';
import { tex } from '../../core/simkit.js';
import katex from '../../vendor/katex/katex.mjs';
import { stage, clock } from '../../core/simshell.js';
import { paints, scaleOf, wire, joint, battery, resistor, carriers, INK } from './scenery.js';
import { num, numTxt, upTo, halo, italic, lcd, recPlot, legend, readoutBox, GREEN, BLACK } from './lab.js';

const EMF = 12, IDS = ['R1', 'R2', 'R3', 'R4'], START = { R1: 20, R2: 30, R3: 60, R4: 40, mode: 'parallel' };
const $ = id => document.getElementById(id);
let nn = 1;
const n = () => nn, mode = () => $('mode').value;
const Rall = () => IDS.map(id => Number($(id).value)), Rs = () => Rall().slice(0, n());
const net = () => network(EMF, Rs(), mode());
let S = null, G = null, ph = [], recs = [];

fill();
stage($('scene'), k => { S = { k, w: k.w, h: k.h }; build(); });
stage($('graphs'), k => {
  const { el, w, h } = k, T = 52;
  G = { k, P: recPlot(k, { L: 66, T, R: w - 18, B: h - 50, xname: `이은 저항 개수 ${italic('n')}`, yname: `${italic('R', 'eq')} = ℰ/${italic('i')} (Ω)`, id: 'clip27b' }) };
  G.lg = () => {
    G.legend?.remove();
    const par = mode() === 'parallel', on = $('ref').checked;
    G.legend = legend(k, w - 18, T - 32, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' },
      ...(on ? [{ kind: 'line', color: GREEN, text: par ? '식 (27.2.7)' : '식 (27.1.7)' }] : []),
      ...(par ? [{ kind: 'line', color: BLACK, dash: '6 5', text: `가장 작은 ${italic('R', 'j')}` }] : [])]);
    G.mode = mode() + on;
  };
  G.lg();
  drawGraph();
});

// 장면을 다시 짓는다(크기, 연결, 개수가 바뀔 때).
function build() {
  if (!S) return;
  const { k, w, h } = S;
  const layer = S.layer ?? (S.layer = k.el('g'));
  layer.replaceChildren();
  const el = (nm, a = {}, p = layer) => k.el(nm, a, p), kk = { ...k, el };
  const K = scaleOf(w, h), q = Math.sqrt(K), fs = 15 * q;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg27)' });
  const rb = readoutBox($('scene')), N = n(), par = mode() === 'parallel';
  const X0 = Math.max(rb.x + rb.width * 0.25, 70 * K), X1 = w - 70 * K, Y0 = rb.y + rb.height + 40 * K, Y1 = h - 24 * K, H = Y1 - Y0;
  el('rect', { x: X0 - 58 * K, y: Y0 - 26 * K, width: X1 - X0 + 100 * K, height: H + 48 * K, rx: 10, fill: 'url(#board27)', stroke: '#cdbb98', 'stroke-width': 1 });
  const g = el('g'), bat = par ? [Y0 + 0.5 * H, Y0 + 0.2 * H] : [Y0 + 0.86 * H, Y0 + 0.56 * H];
  const xs = Array.from({ length: N }, (_, j) => X0 + (X1 - X0) * (j + 1) / (N + 0.3)), pieces = [], spots = [];
  wire(el, g, [[X0, bat[1]], [X0, Y0]], K);
  if (par) {
    wire(el, g, [[X0, bat[0]], [X0, Y1], [xs[N - 1], Y1]], K);
    wire(el, g, [[X0, Y0], [xs[N - 1], Y0]], K);
    const rl = Math.min(0.42 * H, 140 * K), a = Y0 + 0.5 * H - rl / 2 + 18 * K, b = a + rl;
    xs.forEach((x, j) => {
      wire(el, g, [[x, Y0], [x, a]], K); wire(el, g, [[x, b], [x, Y1]], K);
      resistor(el, g, x, a, x, b, K, 0.8);
      if (j < N - 1) { joint(el, g, x, Y0, K); joint(el, g, x, Y1, K); }
      spots.push({ x, y0: a, y1: b, vertical: true, ax: x, ay: (Y0 + a) / 2 + 4 * K });
      pieces.push({ pts: [[x, Y0], [x, a]], cur: () => net().parts[j].i }, { pts: [[x, b], [x, Y1]], cur: () => net().parts[j].i });
      const left = j === 0 ? X0 : xs[j - 1], rest = () => net().parts.slice(j).reduce((s, p) => s + p.i, 0);
      pieces.push({ pts: [[left, Y0], [x, Y0]], cur: rest }, { pts: [[x, Y1], [left, Y1]], cur: rest });
    });
  } else {
    const d = (X1 - X0) / N, rl = Math.min(0.62 * d, 150 * K);
    let last = X0;
    xs.forEach((_, j) => {
      const c = X0 + d * (j + 0.5), a = c - rl / 2, b = c + rl / 2;
      wire(el, g, [[last, Y0], [a, Y0]], K);
      resistor(el, g, a, Y0, b, Y0, K, 0.8);
      pieces.push({ pts: [[last, Y0], [a, Y0]], cur: () => net().i });
      spots.push({ x: c, y0: Y0, x0: a, x1: b, vertical: false });
      last = b;
    });
    wire(el, g, [[last, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, bat[0]]], K);
    pieces.push({ pts: [[last, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, bat[0]]], cur: () => net().i });
  }
  pieces.push({ pts: [[X0, bat[1]], [X0, Y0]], cur: () => net().i });
  if (par) pieces.push({ pts: [[X0, Y1], [X0, bat[0]]], cur: () => net().i });
  battery(el, g, X0, bat[1], bat[0], K);
  el('text', { x: X0 - 30 * K, y: (bat[0] + bat[1]) / 2 + 8 * K, 'text-anchor': 'middle', 'font-size': 22 * q, 'font-style': 'italic', 'font-family': 'Cambria Math, STIX Two Math, serif', fill: INK }, g).textContent = 'ℰ';
  ph = pieces.map(() => 0);
  const flow = carriers(el, g, K);
  // 전류계. 전지 위 도선에 전체 전류, 병렬이면 가지마다 가지 전류
  const mw = 86 * K, mh = 40 * K, main = lcd(kk, par ? { x: X0 - mw / 2, y: Y0 + 0.72 * H - mh / 2, w: mw, h: mh, size: 13 * q, title: '전류계' } : { x: (X0 + X1) / 2 - mw / 2, y: Y1 - mh / 2, w: mw, h: mh, size: 13 * q, title: '전류계' }, g);
  const bw = Math.min(64 * K, 0.8 * (X1 - X0) / (N + 0.3)), bh = 30 * K;
  const branch = par ? spots.map(p => lcd(kk, { x: p.ax - bw / 2, y: p.ay - bh / 2, w: bw, h: bh, size: 12 * q }, g)) : [];
  // 저항 이름과 값. 몸통을 위아래로 끌면 값이 바뀐다(1 Ω 단위).
  const labels = spots.map((p, j) => {
    const t = halo(el('text', { x: p.vertical ? p.x + 14 * K : p.x, y: p.vertical ? (p.y0 + p.y1) / 2 - 4 * K : p.y0 + 32 * K, 'font-size': fs, fill: INK, 'text-anchor': p.vertical ? 'start' : 'middle' }), 3.5);
    const grab = p.vertical ? el('rect', { x: p.x - 16 * K, y: p.y0, width: 32 * K, height: p.y1 - p.y0, fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: ns-resize' })
      : el('rect', { x: p.x0, y: p.y0 - 16 * K, width: p.x1 - p.x0, height: 32 * K, fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: ns-resize' });
    let y0 = null, v0 = 0;
    grab.addEventListener('pointerdown', ev => { ev.preventDefault(); y0 = k.toSvg(ev).y; v0 = Number($(IDS[j]).value); grab.setPointerCapture(ev.pointerId); });
    grab.addEventListener('pointermove', ev => {
      if (y0 === null) return;
      const v = Math.max(1, Math.min(100, Math.round(v0 + (y0 - k.toSvg(ev).y) / 2)));
      if (v !== Number($(IDS[j]).value)) { $(IDS[j]).value = v; draw(); }
    });
    for (const e of ['pointerup', 'pointercancel']) grab.addEventListener(e, () => { y0 = null; });
    return t;
  });
  Object.assign(S, { K, pieces, flow, main, branch, labels, par });
  draw();
}

function fill() {
  const nt = net(), req = `R_\\text{eq} = \\mathscr{E}/i = ${num(nt.Req)}\\ \\Omega`;
  $('ival').innerHTML = `전류계 ${tex(`i = ${num(nt.i)}\\ \\mathrm{A}`)}`;
  $('Reqval').innerHTML = `등가 저항 ${tex(`\\textcolor{#840025}{${req}}`)}`;   // 머리 빨간 식이 연결에 따라 바뀐다
  IDS.forEach((id, j) => {
    $(id + 'val').innerHTML = tex(`${num(Number($(id).value))}\\ \\Omega`);
    $(id).closest('label').style.opacity = j < n() ? 1 : 0.4;
  });
}

function drawGraph() {
  if (!G) return;
  if (G.mode !== mode() + $('ref').checked) G.lg();
  const R = Rall(), md = mode(), eq = m => network(EMF, R.slice(0, m), md).Req, cur = net();
  const key = c => c.mode === md && c.R.every((v, j) => j >= c.n || v === R[j]);
  const ys = [...[1, 2, 3, 4].map(eq), ...recs.map(c => c.Req)];
  const lo = Math.min(...R.slice(0, n()));
  G.P.draw({ xr: [0, 4.5], yr: [0, upTo(Math.max(...ys) * 1.08)],
    curves: [...($('ref').checked ? [{ f: u => u < 1 || u > 4 ? NaN : eq(Math.floor(u)) + (eq(Math.min(4, Math.floor(u) + 1)) - eq(Math.floor(u))) * (u - Math.floor(u)), color: GREEN }] : []),
      ...(md === 'parallel' ? [{ f: () => lo, color: BLACK, dash: '6 5', width: 1.6 }] : [])],
    pts: recs.map(c => ({ x: c.n, y: c.Req, on: key(c) })), cur: { x: n(), y: cur.Req } });
}

function draw() {
  fill(); drawGraph();
  if (!S?.pieces) return;
  const nt = net();
  S.main.set(`${numTxt(nt.i)} A`);
  S.branch.forEach((m, j) => m.set(`${numTxt(nt.parts[j].i)} A`));
  S.labels.forEach((t, j) => { const x = t.getAttribute('x'); t.innerHTML = `<tspan x="${x}">${italic('R', j + 1)}</tspan><tspan x="${x}" dy="1.25em">${numTxt(Rs()[j])} Ω</tspan>`; });
  S.flow.set(S.pieces.map((p, k) => ({ pts: p.pts, off: ph[k] })), 0, 30 * S.K);
}

clock({
  step(dt) {
    if (!S?.pieces) return true;
    S.pieces.forEach((p, k) => { ph[k] += Math.min(360, 60 * p.cur()) * S.K * dt; });
    draw();
    return true;
  },
  reset() { ph = ph.map(() => 0); for (const key in START) $(key).value = START[key]; $('ref').checked = false; nn = 1; $('add').textContent = '가지 더하기'; recs = []; head(); build(); fill(); drawGraph(); },
});
for (const id of IDS) $(id).addEventListener('input', draw);
// 머리 빨간 식과 식 번호. 병렬이면 (27.2.7), 직렬이면 (27.1.7).
function head() {
  const par = mode() === 'parallel';
  katex.render(par ? '\\textcolor{#840025}{\\dfrac{1}{R_\\text{eq}} = \\sum_{j=1}^{n}\\dfrac{1}{R_j}}' : '\\textcolor{#840025}{R_\\text{eq} = \\sum_{j=1}^{n} R_j}', document.querySelector('.sim-head .eq-tex'), { displayMode: true, throwOnError: true, output: 'html' });
  $('eqno').textContent = par ? '(27.2.7)' : '(27.1.7)';
}
$('mode').addEventListener('change', () => { head(); build(); });
$('ref').addEventListener('change', drawGraph);
$('add').addEventListener('click', () => { nn = nn % 4 + 1; $('add').textContent = nn === 4 ? '1개로' : '가지 더하기'; build(); });
$('rec').addEventListener('click', () => {
  const c = { mode: mode(), n: n(), R: Rall(), Req: EMF / net().i };
  if (!recs.some(d => d.mode === c.mode && d.n === c.n && d.R.every((v, j) => j >= c.n || v === c.R[j]))) recs.push(c);
  drawGraph();
});
