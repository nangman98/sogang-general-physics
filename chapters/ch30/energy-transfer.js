// 30장 "유도와 에너지 전달" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "일정한 힘으로 고리를 끌면 고리가 종단 속력 v = FR/B²L²에 이르고, 그때 손이 하는 일률 Fv가 모두 열 i²R가 된다."
// 위에서 본 판에서 x < 0은 종이 면으로 들어가는 균일한 자기장 B의 영역이다. 폭 L = 10.0 cm, 길이 D = 10 cm, 질량 m = 2.00 g인 구리 고리가
// 처음에 멈춰 있고 오른쪽 변이 경계에 있다. 손이 일정한 힘 F로 오른쪽으로 끈다. 고리가 경계를 지나는 동안 i = BLv/R가 흐르고
// 자기장 안 왼쪽 변이 힘 F_1 = iLB를 왼쪽으로 받는다(30.2.4, 30.2.7). 운동은 m dv/dt = F − F_1을 그대로 풀어서 생긴다(induction.js pullStep).
// 왼쪽 변이 경계에 닿거나(고리가 다 나오기 직전) 10 s가 되면 끝난다. 다 나온 뒤 F/m로 빨라지는 구간은 두지 않는다(그 속력이 기록되던 문제).
// 오른쪽 위는 같은 시간축의 v(종단 속력 FR/B²L² 점선)와 일률 P(손의 일률 Fv 진한 빨강, 열이 생기는 빠르기 i²R 검은 점선)다.
// 오른쪽 아래는 기록 그래프다. "기록"은 연속 기록이다. 켜 두면 0.5 s마다 지금 (F, v)를 찍고(같은 F, B, R의 점이 이미 직전에 있으면 건너뜀) 지금 B, R의 v = FR/B²L² 직선을 겹친다. B, R가 지금과 같은 점은 채우고 다른 점은 속을 비운다.
// 점은 고리가 경계를 지나는 동안(끝난 뒤 포함) 속력이 자리 잡았을 때만 찍힌다(2026-12-09 점검 상 1건). 기록을 켜면 재생이 시작되고
// 기록이 켜진 채 slider를 바꾸면 고리를 처음 자리로 돌린 뒤 바로 다시 끈다. 질량을 2.00 g으로 두어
// 가장 느리게 자리 잡는 설정(F 10 mN, B 0.4 T, R 0.05 Ω, τ = mR/B²L² = 62.5 ms)에서도 고리가 다 나오기 전에 종단 속력에 이른다.
// 교재 식 기준선(시간 그래프 점선, 기록 그래프 직선)은 체크로 켜며 처음에는 꺼 둔다.
// slider를 바꾸면 고리를 처음 자리로 돌린다. ↺는 slider를 처음 값으로 돌리고 기록도 지운다.
import { pull, pullStep, terminalV } from './induction.js';
import { sig } from './fieldlines.js';
import { tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, nice, qty } from '../../core/simshell.js';
import { paints, sym, chevron, BF, INK } from './scenery.js';
import { recPanel, legend } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const D = 10, Lw = 10, M = 0.002, X_END = D, T_END = 10, FORCE = '#D55E00', VEL = '#0072B2', RED = '#840025';
const $ = id => document.getElementById(id);
const Fn = () => Number($('F').value), Bf = () => Number($('B').value), Rr = () => Number($('R').value);
const par = () => ({ F: Fn() * 1e-3, m: M, B: Bf(), L: Lw / 100, R: Rr(), D: D / 100 });
const refOn = () => $('ref').checked;
const vt = () => terminalV(Fn() * 1e-3, Bf(), Lw / 100, Rr());
let t = 0, st = { xr: 0, v: 0 }, hist = [], phase = 0, S = null, G = null, GK = null, recs = [];

// 지금 상태의 전류, 막는 힘, 일률(SI)
function now() {
  const q = pull({ B: Bf(), L: Lw / 100, v: st.v, R: Rr(), D: D / 100, xr: st.xr });
  return { ...q, Fv: Fn() * 1e-3 * st.v };
}
const done = () => st.xr >= X_END / 100 - 1e-9 || t >= T_END - 1e-9;

function scene(k) {
  const { el, w, h } = k;
  const ra = document.querySelector('.readout').getBoundingClientRect(), rs = $('scene').getBoundingClientRect(), rb = Math.max(110, ra.bottom - rs.top);
  const K = Math.max(1, Math.min(1.6, h / 340)), s = Math.min(w / 31, (h - rb - 80 * K) / 13.6), cx = Math.max(0.4 * w, 13 * s), cy = rb + 40 * K + 6.8 * s;
  const X = x => cx + x * s, Y = y => cy - y * s;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#board30)' });
  const yt = Y(6.8), yb = Y(-6.8);
  el('rect', { x: 0, y: yt, width: X(0), height: yb - yt, fill: 'url(#field30)' });
  el('line', { x1: X(0), y1: yt, x2: X(0), y2: yb, stroke: BF, 'stroke-width': 2, 'stroke-dasharray': '7 5' });
  el('line', { x1: 0, y1: yt, x2: X(0), y2: yt, stroke: BF, 'stroke-width': 1 }); el('line', { x1: 0, y1: yb, x2: X(0), y2: yb, stroke: BF, 'stroke-width': 1 });
  const xs = el('g', { stroke: BF, 'stroke-width': 1.6, opacity: 0.7 }), m = 0.22 * s;
  for (let x = -0.75; X(x) > 0; x -= 1.5) for (let y = -6.0; y <= 6.1; y += 1.5) el('path', { d: `M${X(x) - m},${Y(y) - m} L${X(x) + m},${Y(y) + m} M${X(x) + m},${Y(y) - m} L${X(x) - m},${Y(y) + m}` }, xs);
  // 바닥 눈금(경계가 0, cm)
  const yr = yb + 18 * K;
  el('line', { x1: X(-12), y1: yr, x2: X(X_END + 1), y2: yr, stroke: '#777777', 'stroke-width': 1.2 });
  for (let c = -10; c <= X_END; c += 2) {
    if (X(c) < 8) continue;
    el('line', { x1: X(c), y1: yr - 5, x2: X(c), y2: yr + 5, stroke: '#777777', 'stroke-width': 1.2 });
    el('text', { x: X(c), y: yr + 20 * K, 'text-anchor': 'middle', 'font-size': 12 * K, fill: '#555555' }).textContent = String(c).replace('-', '−');
  }
  el('text', { x: X(X_END + 1), y: yr + 20 * K, 'text-anchor': 'start', 'font-size': 12 * K, fill: '#555555' }).innerHTML = '&#8202;cm';
  S = { k, el, set: k.set, K, w, h, s, X, Y, yr };
  S.lB = sym(el, BF, 'B', '', 22 * K); S.set(S.lB, { x: Math.max(18 * K, X(-13.5)), y: yb - 10 * K });
  S.loop = el('g'); S.dots = el('g');
  const ab = { bw: 6.5 * K, hl: 15 * K, hw: 18 * K };
  S.F1 = bigArrow(k, FORCE, ab); S.F = bigArrow(k, FORCE, ab); S.V = bigArrow(k, VEL, ab);
  S.l1 = sym(el, FORCE, 'F', '1', 20 * K); S.lF = sym(el, FORCE, 'F', '', 20 * K); S.lV = sym(el, VEL, 'v', '', 20 * K); S.li = sym(el, INK, 'i', '', 20 * K);
  draw();
}

function draw() {
  if (!S || !G || !hist.length) return;
  const { el, set, K, X, Y, s } = S, xr = st.xr * 100, xl = xr - D, q = now();
  const top = Y(Lw / 2), bot = Y(-Lw / 2), xa = X(xl), xb = X(xr), ym = Y(0);
  S.loop.replaceChildren();
  el('rect', { x: xa, y: top, width: xb - xa, height: bot - top, rx: 3, fill: 'none', stroke: '#8f4a1f', 'stroke-width': 7 }, S.loop);
  el('rect', { x: xa, y: top, width: xb - xa, height: bot - top, rx: 3, fill: 'none', stroke: 'url(#cuh30)', 'stroke-width': 4.5 }, S.loop);
  const rodL = 1.4 * s;
  el('rect', { x: xb + 2, y: ym - 3, width: rodL, height: 6, rx: 2, fill: '#8a939c', stroke: '#4f575f', 'stroke-width': 1 }, S.loop);
  el('circle', { cx: xb + rodL + 9, cy: ym, r: 8, fill: 'none', stroke: '#4f575f', 'stroke-width': 4 }, S.loop);
  // 전류 점(시계 방향)
  S.dots.replaceChildren();
  const W = xb - xa, H = bot - top, per = 2 * (W + H);
  if (q.i > 1e-9) {
    const n = Math.max(8, Math.round(per / 34));
    for (let j = 0; j < n; j++) {
      let u = ((j / n + phase) % 1 + 1) % 1 * per, px, py;
      if (u < W) { px = xa + u; py = top; } else if ((u -= W) < H) { px = xb; py = top + u; } else if ((u -= H) < W) { px = xb - u; py = bot; } else { u -= W; px = xa; py = bot - u; }
      el('circle', { cx: px, cy: py, r: 3.6, fill: '#E69F00', stroke: INK, 'stroke-width': 1 }, S.dots);
    }
    chevron(el, S.dots, xb - W * 0.25, top, 1, 0, 15 * Math.sqrt(K), INK);
  }
  S.li.style.display = q.i > 1e-9 ? '' : 'none';
  set(S.li, { x: xb - W * 0.25, y: top - 12 * K });
  // 힘. 10 mN이 110 px. F는 손잡이에서 오른쪽, F_1은 왼쪽 변에서 왼쪽
  const kF = 110 * K / 10e-3, LF = Fn() * 1e-3 * kF, L1 = q.F * kF, xh = xb + rodL + 17;
  S.F.set(xh, ym, xh + LF, ym); S.F1.set(xa - 4, ym, xa - 4 - L1, ym);
  S.lF.style.display = LF >= 1 ? '' : 'none'; S.l1.style.display = L1 >= 8 ? '' : 'none';
  set(S.lF, { x: xh + LF / 2, y: ym - 16 * K }); set(S.l1, { x: xa - 4 - L1 / 2, y: ym - 16 * K });
  // 속도. 고리 위 오른쪽, 10 cm/s가 3 cm(최대 6 cm)
  const Lv = Math.min(st.v * 100 / 10 * 3, 6) * s, yv = top - 40 * K;
  S.V.set(xb - Lv, yv, xb, yv); S.lV.style.display = Lv >= 2 ? '' : 'none';
  set(S.lV, { x: xb - Lv - 14 * K, y: yv + 7 * K });
  // 그래프
  G.draw({ v: hist.map(p => [p.t, p.v]), P: hist.map(p => [p.t, p.P]) }, t);
  GK.heat.setAttribute('points', hist.map(p => `${GK.gx(p.t).toFixed(1)},${GK.gyP(p.heat).toFixed(1)}`).join(' '));
  const yv0 = GK.gyV(vt() * 100);
  for (const a of [GK.vt]) { a.setAttribute('y1', yv0.toFixed(1)); a.setAttribute('y2', yv0.toFixed(1)); }
  GK.vt.style.display = refOn() && vt() * 100 <= GK.vhi ? '' : 'none';
  for (const e of [GK.line, GK.lg1, GK.lg2]) e.style.display = refOn() ? '' : 'none';
  drawRec();
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('Fvalb').innerHTML = tex(`${sig(Fn())}\\ \\mathrm{mN}`);
  $('Bval').innerHTML = tex(`${sig(Bf())}\\ \\mathrm{T}`);
  $('Rval').innerHTML = tex(`${sig(Rr())}\\ \\Omega`);
  $('vval').innerHTML = tex(`v = ${sig(st.v * 100)}\\ \\mathrm{cm/s}`);
  $('Pval').innerHTML = tex(`\\textcolor{#840025}{Fv = ${sig(q.Fv * 1e3)}\\ \\mathrm{mW}}`);
  $('Hval').innerHTML = tex(`i^2R = ${sig(q.heat * 1e3)}\\ \\mathrm{mW}`);
}

// 기록 그래프. 가로 F (mN) 0–10, 세로 v (cm/s)
function drawRec() {
  if (!GK?.P) return;
  const P = GK.P, cur = r => r.B === Bf() && r.R === Rr();
  const ym = nice(Math.max(4, terminalV(10e-3, Bf(), Lw / 100, Rr()) * 100 * 1.05, ...recs.map(r => r.v * 1.05)), 1);
  P.set(10, Math.min(ym, 1000));
  P.curve(GK.line, F => terminalV(F * 1e-3, Bf(), Lw / 100, Rr()) * 100, 2);
  P.dots(recs.map(r => ({ x: r.F, y: r.v, fill: cur(r) ? INK : '#ffffff', stroke: INK })));
  GK.k.set(GK.now, { cx: P.gx(Fn()), cy: P.gy(Math.min(st.v * 100, P.ym * 1.05)) });
}

// 기록을 막는 이유(없으면 빈 글). 자리 잡음은 지금 가속도로 판단한다. |F − F_1|/m 동안 τ = m/k에 바뀔 속력이 v의 1% 아래
function recWhy() {
  if (st.xr <= 0) return '▶로 끌기 시작';
  const k = (Bf() * Lw / 100) ** 2 / Rr(), dv = Math.abs(Fn() * 1e-3 - k * st.v) / k;
  return dv > 0.01 * st.v ? '속력이 아직 바뀌는 중' : '';
}
function record() { const q = now(); hist.push({ t, v: st.v * 100, P: q.Fv * 1e3, heat: q.heat * 1e3 }); }
// 세로축 끝값. 끝날 때까지 미리 풀어 가장 큰 v와 P를 본다.
function setRanges() {
  let s = { xr: 0, v: 0 }, u = 0, vm = vt(), pm = 0;
  while (u < T_END && s.xr < X_END / 100) { s = pullStep(s, par(), 0.01); u += 0.01; vm = Math.max(vm, s.v); pm = Math.max(pm, Fn() * 1e-3 * s.v); }
  const rv = span(0, vm * 100 * 1.02, 1e-9), rp = span(0, pm * 1e3 * 1.02, 1e-9);
  G.range('v', ...rv); G.range('P', ...rp);
  Object.assign(GK, { vlo: rv[0], vhi: rv[1], plo: rp[0], phi: rp[1] });
}
function reset() { t = 0; phase = 0; st = { xr: 0, v: 0 }; hist = []; record(); if (G) setRanges(); draw(); }
const ck = clock({
  step(dt) {
    dt = Math.min(dt, T_END - t);
    const n = Math.max(1, Math.ceil(dt / 0.01));
    for (let j = 0; j < n && !done(); j++) {
      const h = dt / n;
      st = pullStep(st, par(), h); t += h;
      // 왼쪽 변이 경계에 닿는 순간(고리가 다 나오기 직전)에 멈춘다. 그때 v는 경계를 지나는 동안의 속력이다
      if (st.xr >= D / 100) st.xr = D / 100 - 1e-9;
      record();
    }
    if (T_END - t < 1e-9) t = T_END;
    phase += dt * 0.6 * Math.min(2, now().i / Math.max(pull({ B: Bf(), L: Lw / 100, v: vt(), R: Rr(), D: 1, xr: 0.5 }).i, 1e-12));
    draw();
    return !done();
  },
  reset,
  ended: done,
});
// 기록을 켜 두면 0.5 s마다 지금 (F, v)를 찍는다. 직전 점과 F, B, R가 같으면 건너뛴다(같은 설정의 종단 속력은 한 점).
// 끝까지 간 뒤 기록을 켜면 그 자리에서 바로 찍도록 끝난 상태는 재생 중으로 친다.
const rec = autoRecord({ every: 0.5, ready: recWhy, clock: { get running() { return ck.running || done(); }, start: () => ck.start() }, take() {
  const last = recs[recs.length - 1], r = { F: Fn(), v: st.v * 100, B: Bf(), R: Rr() };
  if (last && last.F === r.F && last.B === r.B && last.R === r.R) return false;
  recs.push(r); if (recs.length > 60) recs.shift();
  drawRec(); return true;
} });
for (const id of ['F', 'B', 'R']) $(id).addEventListener('input', () => { ck.stop(); reset(); if (rec.on) ck.start(); });
$('ref').addEventListener('change', draw);
const init = Object.fromEntries(['F', 'B', 'R'].map(id => [id, $(id).value]));
$('reset').addEventListener('click', () => { for (const id in init) $(id).value = init[id]; $('ref').checked = false; recs = []; reset(); });
stage($('scene'), scene);
stage($('graphs'), k => {
  const h1 = Math.round(0.56 * k.h);
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: h1, tEnd: T_END, gap: 30, panels: [
    { key: 'v', name: qty('v', 'cm/s'), color: VEL },
    { key: 'P', name: qty('P', 'mW'), color: RED },
  ] });
  // timeGraphs와 같은 칸 배치로 두 칸의 좌표를 다시 만든다(점선을 겹치려고).
  const L = 58, Rt = k.w - 24, top = 24, bottom = h1 - 40, ph = (bottom - top - 30) / 2;
  const gyOf = (T, lo, hi) => v => { const a = GK[lo], b = GK[hi], pad = 0.08 * (b - a), B = T + ph; return B - ph * (v - a + pad) / (b - a + 2 * pad); };
  GK = { k, gx: u => L + (Rt - L) * u / T_END, vlo: 0, vhi: 1, plo: 0, phi: 1 };
  GK.gyV = gyOf(top, 'vlo', 'vhi'); GK.gyP = gyOf(top + ph + 30, 'plo', 'phi');
  GK.vt = k.el('line', { x1: L, x2: Rt, stroke: VEL, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' });
  GK.heat = k.el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '6 5' });
  const IT = s => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">${s}</tspan>`;
  GK.lg1 = legend(k, Rt - 236, top + 4, [{ color: VEL, dash: '7 5', text: `${IT('FR')}/${IT('B')}<tspan dy="-6" font-size="10">2</tspan><tspan dy="6">${IT('L')}</tspan><tspan dy="-6" font-size="10">2</tspan><tspan dy="6"> (30.2.7)</tspan>` }]);
  legend(k, Rt - 176, top + ph + 34, [{ color: RED, text: IT('Fv') }, { color: INK, dash: '6 5', text: `${IT('i')}<tspan dy="-6" font-size="10">2</tspan><tspan dy="6">${IT('R')}</tspan>` }]);
  // 기록 그래프
  const T2 = h1 + 34, B2 = k.h - 44;
  GK.P = recPanel(k, { L, T: T2, R: Rt, B: B2, xname: qty('F', 'mN'), yname: qty('v', 'cm/s'), color: VEL });
  GK.line = k.el('polyline', { fill: 'none', stroke: VEL, 'stroke-width': 2.2, 'stroke-dasharray': '7 5' }, GK.P.g);
  GK.now = k.el('circle', { r: 7, fill: 'none', stroke: FORCE, 'stroke-width': 2.6 });
  legend(k, L + 10, T2 + 8, [{ dot: true, color: INK, text: '기록' }, { dot: true, hollow: true, color: FORCE, text: '지금' }]);
  GK.lg2 = legend(k, L + 130, T2 + 8, [{ color: VEL, dash: '7 5', text: '종단 속력 (30.2.7)' }]);
  setRanges(); draw();
});
reset();
