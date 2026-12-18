// 26장 "전류와 유동 속력" 시뮬레이션(2026-12-08 고침). 학생이 알아내는 것 하나
//   "전류는 운반자 수 밀도 n, 유동 속력 v_d, 단면적 A의 곱에 비례한다(i = JA = neAv_d, 26.2.2와 26.2.4)."
// 장면: 길이 6.00 mm인 구리 도선 한 토막을 옆에서 본다. 점 하나는 운반자 2.12×10¹⁹개(3.40 C)이고 점 수는 부피 AL에 비례한다(current.js).
// 점은 무작위로 움직이며(그림의 무작위 빠르기는 실제보다 훨씬 느리다) 유동 속도 v_d로 떠밀린다. 양전하는 E 방향, 전자는 반대 방향이다.
// 가운데 단면의 계수기는 단면을 지난 점을 센다(오른쪽으로 지난 양전하와 왼쪽으로 지난 전자를 +로 센다). 초시계는 실제 시간 Δt이고
// 화면 1초가 실제 20초다. 읽기 칸은 Δt, 계수기 값으로 구한 i = Δq/Δt (26.1.1), J = i/A다(빨간 식과 견줌).
// "기록"은 연속 기록이다. 켜 두면 잰 i가 안정될 때마다 (A, v_d, i)를 그래프에 찍고 계수기와 초시계를 0으로 돌려 새로 잰다. 가로축은 A나 v_d이고 기준선 i = neAv_d는 체크로 켠다(처음에 꺼 둠). A 축은 v_d가 지금과 같은 점, v_d 축은 A가 같은 점을 채운다.
// 설정을 바꾸면 계수기와 초시계를 0으로 돌린다. ↺는 기록도 지운다. 충돌은 그리지 않는다(26-3 옴의 법칙 쪽에서 다룬다).
import { N_CU, DOT_Q, currentDensity, current, carrierBox, stepCarriers, sig, sigText } from './current.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, condLine } from '../../core/simshell.js';
import { paints, sym, chargeDot, EFLD, INK } from './scenery.js';
import { autoRecord } from '../../core/autorec.js';
import { recPanel, legendRow, upTo, it, subs, BLUE } from './recplot.js';

const LSEG = 6e-3, U_RAND = 1.5e-4, TAU_RAND = 1.5, TS = 20;   // m, m/s, s(실제), 실제 s / 화면 s
const cond = condLine;   // 조건이 이론 쪽 빨간 식과 다를 때 읽기 칸에 그 조건의 식(core/simshell.js)
const START = { vd: 4, A: 4, carrier: '1' };
const $ = id => document.getElementById(id);
const vd = () => Number($('vd').value) * 1e-5, Amm = () => Number($('A').value), A = () => Amm() * 1e-6, sgn = () => Number($('carrier').value);
let S = null, G = null, box = null, N = 0, t = 0, recs = [];
const iMeas = () => (t > 0 ? N * DOT_Q / t : null);
// 잰 i의 흔들림(2026-12-09). 무작위 운동으로 단면을 오가는 점 수의 흔들림(확산 계수 u²τ/2)과 점이 띄엄띄엄 놓인 데서 오는 흔들림을
// 더한 σ_N으로 σ_i = σ_N·(점 하나 전하)/Δt를 어림한다. σ_i가 잰 i의 3 % 이하이거나 0.05 A 이하가 되면 기록이 점을 찍는다.
// (교재 식 값은 쓰지 않는다. 기본 설정에서 1×로 약 30 s, 4×로 약 8 s 재면 찍힌다.)
const steady = () => {
  if (!(t >= 10)) return false;
  const n = box.P.length, D = U_RAND * U_RAND * TAU_RAND / 2;
  const sN = Math.sqrt(n * 2 * D * t / LSEG ** 2 + Math.min(Math.abs(N), n) + 1), sI = sN * DOT_Q / t;
  return sN <= 0.03 * Math.abs(N) || sI <= 0.05;
};

function fresh() { box = carrierBox({ A: A(), L: LSEG, u: U_RAND, tau: TAU_RAND }); N = 0; t = 0; }

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  el('defs').insertAdjacentHTML('beforeend', `
    <linearGradient id="cu26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e0cc"/><stop offset="0.35" stop-color="#fbefe4"/><stop offset="1" stop-color="#e9c4a4"/></linearGradient>
    <linearGradient id="cuEnd26" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8733f"/><stop offset="1" stop-color="#e3a170"/></linearGradient>
    <linearGradient id="cnt26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b636b"/><stop offset="1" stop-color="#2f343a"/></linearGradient>
    <linearGradient id="lcd26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>`);
  texts();
  const rb = document.querySelector('.readout').getBoundingClientRect(), bx = $('scene').getBoundingClientRect();
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room26)' });
  const K = Math.max(0.85, Math.min(1.3, h / 400)), top = rb.bottom - bx.top + 16;
  const xl = 30 * K, xr = w - 30 * K, band = Math.max(60, h - top - 170 * K), sc = Math.min((xr - xl) / (LSEG * 1e3), band / 3.65);   // px/mm, 가장 굵은 도선(지름 3.57 mm)이 들어가게
  const L = LSEG * 1e3 * sc, x0 = (w - L) / 2, yc = top + 80 * K + band / 2;
  S = { k, el, w, h, K, sc, x0, L, yc, xc: x0 + L / 2, wire: el('g'), dots: el('g'), front: el('g'), top: el('g') };
  S.AR = { E: bigArrow(k, EFLD, { bw: 7 * K, hl: 16 * K, hw: 20 * K }), v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 14 * K, hw: 18 * K }) };
  S.LB = { E: sym(el, EFLD, 'E', '', 22 * K), v: sym(el, COLOR.vel, 'v', 'd', 22 * K) };
  for (const key of ['E', 'v']) S.LB[key].setAttribute('font-weight', 700);
  // 계수기(가운데 단면 위)
  const cw = 104 * K, ch = 50 * K;
  S.cnt = { x: S.xc - cw / 2, y: top - 4, w: cw, h: ch };
  el('rect', { x: S.cnt.x, y: S.cnt.y, width: cw, height: ch, rx: 7, fill: 'url(#cnt26)', stroke: '#111', 'stroke-width': 1.2 }, S.top);
  el('rect', { x: S.cnt.x + 7, y: S.cnt.y + 7, width: cw - 14, height: ch * 0.5, rx: 3, fill: 'url(#lcd26)', stroke: '#1f2327' }, S.top);
  S.lcd = el('text', { x: S.cnt.x + cw - 13, y: S.cnt.y + 7 + ch * 0.37, 'text-anchor': 'end', 'font-size': 15 * K, 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK }, S.top);
  el('text', { x: S.xc, y: S.cnt.y + ch - 6, 'text-anchor': 'middle', 'font-size': 11 * K, 'font-weight': 700, fill: '#e8eaed' }, S.top).textContent = '점 수';
  // 초시계(오른쪽 위)
  const sx = w - 64 * K, sy = top - 4 + 30 * K;
  S.watch = el('g', {}, S.top);
  el('rect', { x: sx - 6 * K, y: sy - 34 * K, width: 12 * K, height: 8 * K, rx: 2, fill: '#8a9198', stroke: '#333' }, S.watch);
  el('circle', { cx: sx, cy: sy, r: 26 * K, fill: '#f7f7f2', stroke: '#2f343a', 'stroke-width': 4 * K }, S.watch);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; el('line', { x1: sx + 19 * K * Math.sin(a), y1: sy - 19 * K * Math.cos(a), x2: sx + 23 * K * Math.sin(a), y2: sy - 23 * K * Math.cos(a), stroke: '#333', 'stroke-width': i % 3 ? 1 : 2 }, S.watch); }
  S.hand = el('line', { x1: sx, y1: sy, x2: sx, y2: sy - 18 * K, stroke: '#c0392b', 'stroke-width': 2, 'stroke-linecap': 'round' }, S.watch);
  el('circle', { cx: sx, cy: sy, r: 2.5 * K, fill: '#111' }, S.watch);
  S.wc = [sx, sy];
  // 6.00 mm 치수(도선 아래)
  build();
  draw();
}

// 도선 몸통. 지름은 2√(A/π)이다.
function build() {
  const { el, x0, L, yc, sc, xc, K } = S, g = S.wire, D = box.D * 1e3 * sc;
  g.replaceChildren(); S.front.replaceChildren();
  const rx = Math.max(4, 0.18 * D);
  el('rect', { x: 0, y: yc - D / 2, width: x0, height: D, fill: 'url(#cuEnd26)' }, g);
  el('rect', { x: x0 + L, y: yc - D / 2, width: S.w - x0 - L, height: D, fill: 'url(#cuEnd26)' }, g);
  el('rect', { x: x0, y: yc - D / 2, width: L, height: D, fill: 'url(#cu26)', stroke: '#9a5a2c', 'stroke-width': 1.5 }, g);
  el('ellipse', { cx: x0, cy: yc, rx, ry: D / 2, fill: '#f3d6bd', stroke: '#9a5a2c', 'stroke-width': 1.5 }, g);
  el('ellipse', { cx: xc, cy: yc, rx, ry: D / 2, fill: '#F0E442', 'fill-opacity': 0.45, stroke: '#000000', 'stroke-width': 1.5 }, S.front);
  el('path', { d: `M${x0 + L},${yc - D / 2} A${rx},${D / 2} 0 0 1 ${x0 + L},${yc + D / 2}`, fill: 'none', stroke: '#9a5a2c', 'stroke-width': 1.5 }, S.front);
  el('line', { x1: xc, y1: S.cnt.y + S.cnt.h, x2: xc, y2: yc - D / 2, stroke: '#2f343a', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, S.front);
  const t = sym(el, INK, 'A', '', 20 * K, S.front);
  S.k.set(t, { x: xc + rx + 14 * K, y: yc - D / 2 - 8 * K });
  const yd = yc + D / 2 + 22 * K;
  el('path', { d: `M${x0},${yd - 5} V${yd + 5} M${x0 + L},${yd - 5} V${yd + 5} M${x0},${yd} H${x0 + L}`, stroke: INK, 'stroke-width': 1.2, fill: 'none' }, S.front);
  const lt = el('text', { x: x0 + L * 0.25, y: yd - 5, 'text-anchor': 'middle', 'font-size': 14 * K, fill: INK, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, S.front);
  lt.textContent = '6.00 mm';
}

function draw() {
  if (!S) return;
  const { el, x0, yc, sc, K } = S, s = sgn(), D = box.D * 1e3 * sc;
  S.dots.replaceChildren();
  for (const p of box.P) chargeDot(el, S.dots, x0 + p.x * 1e3 * sc, yc - p.y * 1e3 * sc, s, 4.6 * K);
  // 화살표. E는 도선 아래 왼쪽, v_d는 아래 오른쪽(길이는 v_d에 비례). 이름은 화살표 가운데 위.
  const ya = yc + D / 2 + 62 * K, len = 120 * K * Number($('vd').value) / 20;
  S.AR.E.set(x0 - 50 * K, ya, x0 + 50 * K, ya);
  S.k.set(S.LB.E, { x: x0, y: ya - 14 * K });
  const xv = S.xc + S.L / 4;
  S.AR.v.set(xv - s * len / 2, ya, xv + s * len / 2, ya);
  S.LB.v.style.display = len >= 1 ? '' : 'none';
  S.k.set(S.LB.v, { x: xv, y: ya - 14 * K });
  S.lcd.textContent = `${N > 0 ? '+' : N < 0 ? '−' : ''}${Math.abs(N)}`;
  const a = 2 * Math.PI * (t % 60) / 60, [cx, cy] = S.wc;
  S.k.set(S.hand, { x2: cx + 18 * K * Math.sin(a), y2: cy - 18 * K * Math.cos(a) });
  texts();
  drawGraph();
}

function texts() {
  const i = iMeas();
  cond(sgn() < 0 ? `전자는 ${tex('-e')}라 ${tex('\\vec J = -(ne)\\vec v_d')}` : '');
  $('tread').innerHTML = tex(`\\Delta t = ${sig(t)}\\ \\mathrm{s}`);
  $('iread').innerHTML = tex(i === null ? 'i = \\Delta q/\\Delta t = \\text{—}' : `i = \\Delta q/\\Delta t = ${sig(i)}\\ \\mathrm{A}`);
  $('Nread').innerHTML = tex(i === null ? '\\textcolor{#840025}{J = i/A = \\text{—}}' : `\\textcolor{#840025}{J = i/A = ${sig(i / A())}\\ \\mathrm{A/m^2}}`);
  $('vdval').innerHTML = tex(`${sig(vd())}\\ \\mathrm{m/s}`);
  $('Aval').innerHTML = tex(`${sig(Amm())}\\ \\mathrm{mm^2}`);
}

// 기록 그래프. 세로 i (A), 가로 A (mm²) 또는 v_d (10⁻⁵ m/s)
const AX = {
  A: { x: r => r.A, max: 10, name: `${it('A')} (mm²)`, same: (r, p) => r.vd === p.vd, f: p => x => currentDensity(N_CU, p.vd * 1e-5) * x * 1e-6 },
  vd: { x: r => r.vd, max: 20, name: `${it('v')}${subs('d')} (10⁻⁵ m/s)`, same: (r, p) => r.A === p.A, f: p => x => currentDensity(N_CU, x * 1e-5) * p.A * 1e-6 },
};
function buildGraph(k) {
  const { el, w, h } = k;
  G = recPanel(k, { L: 66, T: 52, R: w - 22, B: h - 56, id: 'clip26d' });
  G.k = k;
  G.yname.innerHTML = `${it('i')} (A)`;
  legendRow(k, [
    ['지금', (cx, cy, g) => el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['기록', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: INK }, g)],
  ], { x: w - 22, y: 30, g: el('g') });
  G.refKey = el('g');
  legendRow(k, [[`${it('i')} = ${it('neAv', '1em')}${subs('d')}`, (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)]], { x: w - 150, y: 30, g: G.refKey });
  drawGraph();
}
function drawGraph() {
  if (!G) return;
  const X = AX[$('axis').value], p = { A: Amm(), vd: Number($('vd').value) }, i = iMeas();
  G.set(0, X.max, 0, upTo(1.1 * Math.max(0.1, ...recs.map(r => r.i), i ?? 0, X.f(p)(X.max))));
  G.xname.innerHTML = X.name;
  const on = $('ref').checked;
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) G.curve(G.ref, X.f(p), 0, X.max, 2);
  G.pts.replaceChildren();
  for (const r of recs) { const m = X.same(r, p); G.dot(X.x(r), r.i, { fill: m ? INK : null, op: m ? 1 : 0.55 }); }
  G.cur.style.display = i === null ? 'none' : '';
  if (i !== null) G.k.set(G.cur, { cx: G.gx(X.x(p)), cy: G.gy(i) });
}

const ck = clock({
  step(dt) {
    const T = dt * TS, n = Math.max(1, Math.ceil(T / 0.5));
    for (let j = 0; j < n; j++) N += stepCarriers(box, T / n, sgn() * vd()) * sgn();
    t += T;
    draw();
    return true;
  },
  reset() { for (const key in START) $(key).value = START[key]; $('axis').value = 'A'; $('ref').checked = false; recs = []; fresh(); if (S) build(); draw(); },
});
const changed = rebuild => { fresh(); if (S && rebuild) build(); draw(); };
$('A').addEventListener('input', () => changed(true));
$('vd').addEventListener('input', () => { N = 0; t = 0; draw(); });
$('carrier').addEventListener('change', () => { N = 0; t = 0; draw(); });
$('axis').addEventListener('change', drawGraph);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 잰 i가 안정될 때마다 점을 하나 찍고 계수기와 초시계를 0으로 돌린다. 같은 설정에서도 점마다 따로 잰 값이다.
autoRecord({ clock: ck, every: 0, ready: () => (iMeas() !== null && steady() ? '' : 'i가 안정될 때까지 재는 중'), take() {
  recs.push({ A: Amm(), vd: Number($('vd').value), i: iMeas() }); if (recs.length > 120) recs.shift();
  N = 0; t = 0; draw();
} });
fresh(); texts();
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
