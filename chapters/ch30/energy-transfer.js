// 30장 "유도와 에너지 전달" 시뮬레이션(공용 틀 core/simshell.js). 위에서 본 판에서 x < 0은 종이 면으로 들어가는 균일한 자기장 B의 영역이다.
// 길이 D = 10 cm, 폭 L인 구리 고리(저항 R)를 일정한 속도 v로 오른쪽으로 끈다. 처음에 고리는 다 자기장 안에 있고 오른쪽 변이 경계에서 2 cm 안쪽이다.
// 왼쪽 변이 경계를 2 cm 지나면 끝난다. 자기장 안에 남은 길이 x가 주는 동안만 Φ_B = BLx (30.2.2)가 줄어 ℰ = BLv, i = BLv/R가 시계 방향으로 흐르고
// 왼쪽 변이 F_1 = iLB(왼쪽), 자기장 안 위아래 변이 F_2, F_3 = ixB(위, 아래, 상쇄)를 받는다. 일정한 속도를 지키는 끄는 힘 F는 F_1과 크기가 같다(induction.js pull).
// 힘 화살표는 이번 설정에서 가장 큰 변의 힘 iDB가 90 px이다(배율 K). 전류는 고리를 따라 도는 점이고 빠르기가 i에 비례한다.
// 오른쪽 그래프는 같은 시간축의 i와 일률 P다. P 칸에는 끄는 힘의 일률 Fv(진한 빨강)와 열에너지가 생기는 빠르기 i²R(검은 점선)을 함께 그려 늘 겹침을 보인다.
// slider를 바꾸면 처음으로 돌아간다. 읽기 칸은 i, F, P = Fv다.
import { pull } from './induction.js';
import { sig } from './fieldlines.js';
import { tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, qty } from '../../core/simshell.js';
import { paints, sym, note, chevron, BF, INK } from './scenery.js';

const D = 10, X0 = -2, MARGIN = 2, T_END = 10, FORCE = '#D55E00', VEL = '#0072B2';
const $ = id => document.getElementById(id);
const V = () => Number($('v').value), Bf = () => Number($('B').value), Rr = () => Number($('R').value), Lw = () => Number($('L').value);
const P = xr => pull({ B: Bf(), L: Lw() / 100, v: V() / 100, R: Rr(), D: D / 100, xr: xr / 100 });
const runEnd = () => (D + MARGIN - X0) / V();
let t = 0, hist = [], phase = 0, S = null, G = null, GK = null;
const RG = { i: [0, 1], P: [0, 1] };

function scene(k) {
  const { el, w, h } = k;
  // 고리와 v 화살표가 왼쪽 위 읽기 칸 밑으로 가지 않게 읽기 칸 아래에서 시작한다.
  const ra = document.querySelector('.readout').getBoundingClientRect(), rs = $('scene').getBoundingClientRect(), rb = Math.max(110, ra.bottom - rs.top);
  const K = Math.max(1, Math.min(1.6, h / 340)), s = Math.min(w / 30, (h - rb - 46 * K - 12) / 11.7), cx = Math.max(0.44 * w, 14 * s), cy = rb + 46 * K + 5.2 * s;
  const X = x => cx + x * s, Y = y => cy - y * s;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#board30)' });
  // 자기장 영역. 옅은 보라 판, 경계 점선, ⊗ 표시(종이 면으로 들어감).
  const yt = Y(6.5), yb = Y(-6.5);
  el('rect', { x: 0, y: yt, width: X(0), height: yb - yt, fill: 'url(#field30)' });
  el('line', { x1: X(0), y1: yt, x2: X(0), y2: yb, stroke: BF, 'stroke-width': 2, 'stroke-dasharray': '7 5' });
  el('line', { x1: 0, y1: yt, x2: X(0), y2: yt, stroke: BF, 'stroke-width': 1 }); el('line', { x1: 0, y1: yb, x2: X(0), y2: yb, stroke: BF, 'stroke-width': 1 });
  const xs = el('g', { stroke: BF, 'stroke-width': 1.6, opacity: 0.7 }), m = 0.22 * s;
  for (let x = -0.75; X(x) > 0; x -= 1.5) for (let y = -5.25; y <= 5.3; y += 1.5) el('path', { d: `M${X(x) - m},${Y(y) - m} L${X(x) + m},${Y(y) + m} M${X(x) + m},${Y(y) - m} L${X(x) - m},${Y(y) + m}` }, xs);
  S = { k, el, set: k.set, K, w, h, s, X, Y, cx, cy };
  S.lB = sym(el, BF, 'B', '', 22 * K); S.set(S.lB, { x: Math.max(18 * K, X(-13.5)), y: yb - 10 * K });
  S.dim = el('g'); S.loop = el('g'); S.dots = el('g');
  const ab = { bw: 6.5 * K, hl: 15 * K, hw: 18 * K };
  S.F1 = bigArrow(k, FORCE, ab); S.F2 = bigArrow(k, FORCE, ab); S.F3 = bigArrow(k, FORCE, ab); S.F = bigArrow(k, FORCE, ab); S.V = bigArrow(k, VEL, ab);
  S.l1 = sym(el, FORCE, 'F', '1', 20 * K); S.l2 = sym(el, FORCE, 'F', '2', 20 * K); S.l3 = sym(el, FORCE, 'F', '3', 20 * K); S.lF = sym(el, FORCE, 'F', '', 20 * K);
  S.lV = sym(el, VEL, 'v', '', 20 * K); S.li = sym(el, INK, 'i', '', 20 * K); S.lx = sym(el, INK, 'x', '', 20 * K);
  draw();
}

function draw() {
  if (!S || !G || !hist.length) return;
  const { el, set, K, X, Y, s } = S, xr = X0 + V() * t, xl = xr - D, L = Lw(), q = P(xr);
  const top = Y(L / 2), bot = Y(-L / 2), xa = X(xl), xb = X(xr);
  // 고리. 구리 선, 오른쪽 변 가운데에 끄는 막대와 손잡이.
  S.loop.replaceChildren();
  el('rect', { x: xa, y: top, width: xb - xa, height: bot - top, rx: 3, fill: 'none', stroke: '#8f4a1f', 'stroke-width': 7 }, S.loop);
  el('rect', { x: xa, y: top, width: xb - xa, height: bot - top, rx: 3, fill: 'none', stroke: 'url(#cuh30)', 'stroke-width': 4.5 }, S.loop);
  const ym = Y(0), rodL = 1.6 * s;
  el('rect', { x: xb + 2, y: ym - 3, width: rodL, height: 6, rx: 2, fill: '#8a939c', stroke: '#4f575f', 'stroke-width': 1 }, S.loop);
  el('circle', { cx: xb + rodL + 9, cy: ym, r: 8, fill: 'none', stroke: '#4f575f', 'stroke-width': 4 }, S.loop);
  // 전류 점(시계 방향). 둘레를 따라 같은 간격.
  S.dots.replaceChildren();
  const W = xb - xa, H = bot - top, per = 2 * (W + H);
  if (q.i > 0) {
    const n = Math.max(8, Math.round(per / 34));
    for (let j = 0; j < n; j++) {
      let u = ((j / n + phase) % 1 + 1) % 1 * per, px, py;
      if (u < W) { px = xa + u; py = top; } else if ((u -= W) < H) { px = xb; py = top + u; } else if ((u -= H) < W) { px = xb - u; py = bot; } else { u -= W; px = xa; py = bot - u; }
      el('circle', { cx: px, cy: py, r: 3.6, fill: '#E69F00', stroke: INK, 'stroke-width': 1 }, S.dots);
    }
    chevron(el, S.dots, xb - W * 0.2, top, 1, 0, 15 * Math.sqrt(K), INK); chevron(el, S.dots, xb - W * 0.2, bot, -1, 0, 15 * Math.sqrt(K), INK);
  }
  S.li.style.display = q.i > 0 ? '' : 'none';
  set(S.li, { x: xb - W * 0.2, y: bot + 26 * K });
  // 힘. 이번 설정의 iDB가 90 px.
  const ref = P(D / 2), Fs = ref.i * (D / 100) * Bf(), k = Fs > 0 ? 90 * K / Fs : 0;
  const L1 = q.F * k, L2 = q.F2 * k, xm2 = X((xl + Math.min(0, xr)) / 2);
  S.F1.set(xa - 4, ym, xa - 4 - L1, ym); S.F.set(xb + 2, ym, xb + 2 + L1, ym);
  S.F2.set(xm2, top - 4, xm2, top - 4 - L2); S.F3.set(xm2, bot + 4, xm2, bot + 4 + L2);
  for (const [l, on] of [[S.l1, L1], [S.lF, L1], [S.l2, L2], [S.l3, L2]]) l.style.display = on >= 1 ? '' : 'none';
  set(S.l1, { x: xa - 4 - L1 / 2, y: ym - 14 * K }); set(S.lF, { x: xb + 2 + L1 / 2 + 6 * K, y: ym - 16 * K });
  set(S.l2, { x: xm2 - 22 * K, y: top - 4 - L2 / 2 + 7 * K }); set(S.l3, { x: xm2 - 22 * K, y: bot + 4 + L2 / 2 + 7 * K });
  // 속도. 고리 위 오른쪽, 10 cm/s가 2.5 cm.
  const Lv = V() / 10 * 2.5 * s, yv = top - 34 * K;
  S.V.set(xb - Lv, yv, xb, yv); set(S.lV, { x: xb - Lv - 16 * K, y: yv + 7 * K });
  // x 치수. 자기장 안에 남은 부분, 고리 안 아래쪽 4분의 1 높이.
  S.dim.replaceChildren();
  const xin = q.x * 100;
  S.lx.style.display = xin > 0.05 && xin < D - 0.05 ? '' : 'none';
  if (xin > 0.05 && xin < D - 0.05) {
    const yd = Y(-L / 4), x2 = X(0);
    el('line', { x1: xa, y1: yd, x2, y2: yd, stroke: INK, 'stroke-width': 1.3 }, S.dim);
    for (const xx of [xa, x2]) el('line', { x1: xx, y1: yd - 6, x2: xx, y2: yd + 6, stroke: INK, 'stroke-width': 1.3 }, S.dim);
    set(S.lx, { x: (xa + x2) / 2, y: yd - 8 * K });
  }
  // 그래프. P 칸에 i²R 점선을 겹친다.
  G.draw({ i: hist.map(p => [p.t, p.i]), P: hist.map(p => [p.t, p.P]) }, t);
  GK.heat.setAttribute('points', hist.map(p => `${GK.gx(p.t).toFixed(1)},${GK.gy(p.heat).toFixed(1)}`).join(' '));
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('vval').innerHTML = tex(`${sig(V())}\\ \\mathrm{cm/s}`);
  $('Bval').innerHTML = tex(`${sig(Bf())}\\ \\mathrm{T}`);
  $('Rval').innerHTML = tex(`${sig(Rr())}\\ \\Omega`);
  $('Lval').innerHTML = tex(`${sig(Lw())}\\ \\mathrm{cm}`);
  $('ival').innerHTML = tex(`i = ${sig(q.i * 1e3)}\\ \\mathrm{mA}`);
  $('Fval').innerHTML = tex(`F = ${sig(q.F * 1e3)}\\ \\mathrm{mN}`);
  $('Pval').innerHTML = tex(`\\textcolor{#840025}{P = Fv = ${sig(q.P * 1e3)}\\ \\mathrm{mW}}`);
}

function record() { const q = P(X0 + V() * t); hist.push({ t, i: q.i * 1e3, P: q.P * 1e3, heat: q.heat * 1e3 }); }
function setRanges() {
  const q = P(D / 2);
  RG.i = span(0, q.i * 1e3, 1e-9); RG.P = span(0, q.P * 1e3, 1e-12);
  if (G) { G.range('i', ...RG.i); G.range('P', ...RG.P); GK.lo = RG.P[0]; GK.hi = RG.P[1]; }
}
function reset() { t = 0; phase = 0; hist = []; record(); setRanges(); draw(); }
const ck = clock({
  step(dt) {
    const end = runEnd();
    dt = Math.min(dt, end - t);
    // 경계를 지나는 순간을 그래프에 곧게 남기려고 경계 시각에서 한 번 끊는다.
    const t0 = t, cuts = [(0 - X0) / V(), (D - X0) / V()].filter(u => u > t0 + 1e-9 && u < t0 + dt - 1e-9);
    for (const u of cuts) { t = u - 1e-6; record(); t = u + 1e-6; record(); }
    t = t0 + dt;
    if (end - t < 1e-9) t = end;
    phase += dt * 0.35 * P(X0 + V() * t).i / Math.max(P(D / 2).i, 1e-12);
    record(); draw();
    return t < end;
  },
  reset,
  ended: () => t >= runEnd() - 1e-9,
});
for (const id of ['v', 'B', 'R', 'L']) $(id).addEventListener('input', () => { ck.stop(); reset(); });
stage($('scene'), scene);
stage($('graphs'), k => {
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'i', name: qty('i', 'mA'), color: INK },
    { key: 'P', name: qty('P', 'mW'), color: '#840025' },
  ] });
  // timeGraphs와 같은 칸 배치로 P 칸의 좌표를 다시 만든다(i²R 점선을 겹치려고).
  const L = 58, Rt = k.w - 24, top = 24, bottom = k.h - 40, ph = (bottom - top - 30) / 2, T = top + ph + 30, B = T + ph;
  GK = { lo: 0, hi: 1, gx: u => L + (Rt - L) * u / T_END };
  GK.gy = v => { const pad = 0.08 * (GK.hi - GK.lo); return B - (B - T) * (v - GK.lo + pad) / (GK.hi - GK.lo + 2 * pad); };
  GK.heat = k.el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '6 5' });
  // 범례
  const lg = k.el('g'), x0 = Rt - 150, y0 = T + 18;
  k.el('line', { x1: x0, y1: y0, x2: x0 + 26, y2: y0, stroke: '#840025', 'stroke-width': 2.5 }, lg);
  k.el('text', { x: x0 + 32, y: y0 + 5, 'font-size': 15 }, lg).innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">Fv</tspan>`;
  k.el('line', { x1: x0 + 72, y1: y0, x2: x0 + 98, y2: y0, stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '6 5' }, lg);
  k.el('text', { x: x0 + 104, y: y0 + 5, 'font-size': 15 }, lg).innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">i</tspan><tspan font-size="0.7em" dy="-0.5em">2</tspan><tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em" dy="0.5em">R</tspan>`;
  setRanges(); draw();
});
reset();
