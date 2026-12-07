// 30장 "RL 회로" 시뮬레이션(공용 틀 core/simshell.js). 전지 ℰ, 접점 a와 b가 있는 칼 스위치 S, 저항 R, 인덕터 L로 된 회로(교재 그림 30.6.1 배치).
// t = 0에 전류 0에서 시작한다. 스위치가 a이면 전류가 ℰ/R로 다가가고(30.6.6), b이면 전지가 빠진 고리에서 0으로 준다(30.6.10). 둘 다 τ_L = L/R (30.6.7).
// 한 프레임마다 정확한 지수 꼴로 전류를 넘긴다(induction.js rlStep). 스위치는 장면에서 눌러도, 조작 막대에서 골라도 바뀐다. 재생 중에 바꿔도 이어진다.
// 도선 위 점(양전하로 그린 전류)은 전류 방향으로 움직이고 빠르기가 i에 비례한다(ℰ/R일 때 70 px/s).
// 회로 안 두 막대는 저항 양 끝 전위차 V_R = iR(노랑)와 인덕터 양 끝 전위차 V_L = L di/dt(파랑)이고 12 V가 막대 칸 반 높이다.
// 오른쪽 그래프는 같은 시간축의 i(ℰ/R 점선)와 V_L이다. 10 s에 끝난다. 읽기 칸은 i(빨간 식), τ_L, U_B = Li²/2 (30.7.4)다.
import { rlStep, vL, tauL, energyB } from './induction.js';
import { sig } from './fieldlines.js';
import { tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, span, qty } from '../../core/simshell.js';
import { paints, sym, note, chevron, INK } from './scenery.js';

const T_END = 10, VMAX = 12, BLUE = '#0072B2';
const $ = id => document.getElementById(id);
const E = () => Number($('E').value), Rr = () => Number($('R').value), Ll = () => Number($('L').value), SW = () => $('sw').value;
let t = 0, i = 0, hist = [], flow = 0, S = null, G = null, GK = null;
const RG = { i: [0, 1], v: [-1, 1] };

function scene(k) {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.6, h / 340));
  const ra = document.querySelector('.readout').getBoundingClientRect(), rs = $('scene').getBoundingClientRect(), rb = Math.max(110, ra.bottom - rs.top);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#board30)' });
  const x0 = Math.max(60 * K, 0.1 * w), W = Math.min(w - x0 - 80 * K, 0.78 * w), yt = rb + 34 * K, yb = h - 34 * K, H = yb - yt, ym = (yt + yb) / 2;
  const xr = x0 + W, xp = x0 + 0.34 * W, bl = 0.17 * W, xa = xp - bl, ang = 38 * Math.PI / 180, xbb = xp - bl * Math.cos(ang), ybb = yt + bl * Math.sin(ang);
  S = { k, el, set: k.set, K, w, h, x0, W, yt, yb, H, ym, xr, xp, xa, xbb, ybb };
  const wire = d => el('path', { d, fill: 'none', stroke: '#3a3a3a', 'stroke-width': 3.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  // 도선
  const xR0 = x0 + 0.5 * W, xR1 = x0 + 0.74 * W, yL0 = ym - 0.3 * H, yL1 = ym + 0.3 * H, cell = 0.26 * H;
  wire(`M${xa},${yt} L${x0},${yt} L${x0},${ym - cell / 2 - 6}`);
  wire(`M${x0},${ym + cell / 2} L${x0},${yb} L${xr},${yb} L${xr},${yL1}`);
  wire(`M${xp},${yt} L${xR0},${yt} M${xR1},${yt} L${xr},${yt} L${xr},${yL0}`);
  wire(`M${xbb},${ybb} L${xbb},${yb}`);
  for (const [x, y] of [[x0, yb], [xbb, yb]]) el('circle', { cx: x, cy: y, r: 4, fill: '#3a3a3a' });
  // 전지(원통 전지, 위가 +)
  const cw = 26 * K;
  el('rect', { x: x0 - 6 * K, y: ym - cell / 2 - 7, width: 12 * K, height: 8, rx: 2, fill: '#b9bec4', stroke: INK, 'stroke-width': 1 });
  el('rect', { x: x0 - cw / 2, y: ym - cell / 2, width: cw, height: cell, rx: 4, fill: 'url(#cell30)', stroke: INK, 'stroke-width': 1.2 });
  el('rect', { x: x0 - cw / 2, y: ym - cell / 2, width: cw, height: cell * 0.28, rx: 4, fill: '#c9a227', stroke: INK, 'stroke-width': 1.2 });
  el('text', { x: x0, y: ym - cell / 2 + cell * 0.2, 'text-anchor': 'middle', 'font-size': 15 * K, 'font-weight': 700, fill: INK }).textContent = '+';
  S.lE = sym(el, INK, 'ℰ', '', 22 * K); S.set(S.lE, { x: x0 - cw / 2 - 18 * K, y: ym + 7 * K });
  // 저항(세라믹 몸통과 색 띠)
  const rh = 18 * K, rx = xR0 + 10, rw = xR1 - xR0 - 20;
  wire(`M${xR0},${yt} L${rx},${yt} M${rx + rw},${yt} L${xR1},${yt}`);
  el('rect', { x: rx, y: yt - rh / 2, width: rw, height: rh, rx: rh / 2, fill: 'url(#ceramic30)', stroke: '#7a6640', 'stroke-width': 1.2 });
  [['#7a4a1e', 0.2], ['#1a1a1a', 0.33], ['#c43c2c', 0.46], ['#c9a227', 0.8]].forEach(([c, f]) => el('rect', { x: rx + rw * f, y: yt - rh / 2 + 1, width: rw * 0.06, height: rh - 2, fill: c }));
  S.lR = sym(el, INK, 'R', '', 21 * K); S.set(S.lR, { x: rx + rw / 2, y: yt - rh / 2 - 10 * K });
  // 인덕터(구리 코일)
  const turns = 7, lh = (yL1 - yL0) / turns, cr = 16 * K;
  let d = `M${xr},${yL0}`;
  for (let j = 0; j < turns; j++) d += ` C${xr + cr * 1.7},${yL0 + lh * j} ${xr + cr * 1.7},${yL0 + lh * (j + 1)} ${xr},${yL0 + lh * (j + 1)} C${xr - cr * 1.1},${yL0 + lh * (j + 1)} ${xr - cr * 1.1},${yL0 + lh * (j + 0.6)} ${xr},${yL0 + lh * (j + 0.55)}`;
  el('path', { d, fill: 'none', stroke: '#8f4a1f', 'stroke-width': 5.2, 'stroke-linecap': 'round' });
  el('path', { d, fill: 'none', stroke: 'url(#cuh30)', 'stroke-width': 3.2, 'stroke-linecap': 'round' });
  S.lL = sym(el, INK, 'L', '', 21 * K); S.set(S.lL, { x: xr + cr * 1.7 + 16 * K, y: ym + 7 * K });
  // 스위치. 접점 a, b(놋쇠), 축, 칼날. 누르면 바뀐다.
  for (const [x, y, n, dx, dy] of [[xa, yt, 'a', -2, -14], [xbb, ybb, 'b', -16, 6]]) {
    el('circle', { cx: x, cy: y, r: 5.5 * K, fill: 'url(#brass30)', stroke: INK, 'stroke-width': 1 });
    note(el, el('g'), x + dx * K, y + dy * K, 17 * K, n);
  }
  el('circle', { cx: xp, cy: yt, r: 6 * K, fill: '#555b62', stroke: INK, 'stroke-width': 1 });
  note(el, el('g'), xp + 12 * K, yt + 26 * K, 17 * K, 'S');
  S.blade = el('line', { x1: xp, y1: yt, stroke: '#6b737b', 'stroke-width': 6 * K, 'stroke-linecap': 'round' });
  const hit = el('rect', { x: xbb - 14 * K, y: yt - 20 * K, width: xp - xbb + 26 * K, height: ybb - yt + 34 * K, fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: pointer' });
  hit.addEventListener('click', () => { $('sw').value = SW() === 'a' ? 'b' : 'a'; $('sw').dispatchEvent(new Event('change')); });
  // 전위차 막대 칸. 회로 안 가운데 아래.
  const px = x0 + 0.46 * W, pw = 0.32 * W, ph = Math.min(0.62 * H, 150 * K), py = ym + 0.08 * H - ph / 2 + 10 * K;
  S.bars = { px, pw, ph, py, base: py + ph / 2, g: el('g') };
  el('line', { x1: px, y1: py + ph / 2, x2: px + pw, y2: py + ph / 2, stroke: INK, 'stroke-width': 1.2 }, S.bars.g);
  S.vbar = [el('rect', { fill: '#F0E442', stroke: INK, 'stroke-width': 1.2 }), el('rect', { fill: '#56B4E9', stroke: INK, 'stroke-width': 1.2 })];
  S.vlab = [sym(el, INK, 'V', 'R', 18 * K), sym(el, INK, 'V', 'L', 18 * K)];
  S.vval = [note(el, el('g'), 0, 0, 14 * Math.sqrt(K), ''), note(el, el('g'), 0, 0, 14 * Math.sqrt(K), '')];
  S.dots = el('g');
  draw();
}
// 전류 길(전류 방향 순서). a: 전지 + → a → S → R → L → 아래 → 전지. b: b → S → R → L → 아래 → b.
function path() {
  const { x0, yt, yb, xr, xp, xa, xbb, ybb } = S;
  return SW() === 'a' ? [[x0, yb], [x0, yt], [xa, yt], [xp, yt], [xr, yt], [xr, yb], [x0, yb]] : [[xbb, yb], [xbb, ybb], [xp, yt], [xr, yt], [xr, yb], [xbb, yb]];
}
function draw() {
  if (!S || !G || !hist.length) return;
  const { el, set, K } = S, sw = SW(), VR = i * Rr(), VL = vL(i, sw, E(), Rr());
  const end = sw === 'a' ? [S.xa, S.yt] : [S.xbb, S.ybb];
  set(S.blade, { x2: end[0], y2: end[1] });
  // 점. 길을 따라 같은 간격 28 px.
  S.dots.replaceChildren();
  const P = path(), seg = P.slice(1).map((p, j) => Math.hypot(p[0] - P[j][0], p[1] - P[j][1])), tot = seg.reduce((a, b) => a + b, 0);
  if (i > 1e-4) for (let u = ((flow % 28) + 28) % 28; u < tot; u += 28) {
    let q = u, j = 0;
    while (j < seg.length - 1 && q > seg[j]) { q -= seg[j]; j++; }
    const f = q / seg[j], x = P[j][0] + (P[j + 1][0] - P[j][0]) * f, y = P[j][1] + (P[j + 1][1] - P[j][1]) * f;
    el('circle', { cx: x, cy: y, r: 3.6, fill: '#E69F00', stroke: INK, 'stroke-width': 1 }, S.dots);
  }
  // 전위차 막대. 12 V가 칸 반 높이. V_L은 음수면 아래로.
  const { px, pw, ph, base } = S.bars, k = ph / 2 / VMAX, bw = pw * 0.26;
  [[VR, px + pw * 0.14], [VL, px + pw * 0.6]].forEach(([v, x], j) => {
    const hgt = Math.abs(v) * k;
    set(S.vbar[j], { x, y: v >= 0 ? base - hgt : base, width: bw, height: Math.max(0.01, hgt) });
    set(S.vlab[j], { x: x + bw / 2, y: base + (v >= 0 ? 1 : -1) * 24 * K + (v >= 0 ? 0 : 6 * K) });
    S.vval[j].innerHTML = `${sig(v)} V`;
    set(S.vval[j], { x: x + bw / 2, y: v >= 0 ? base - hgt - 6 * K : base + hgt + 16 * K });
  });
  G.draw({ i: hist.map(p => [p.t, p.i]), v: hist.map(p => [p.t, p.v]) }, t);
  GK.eq.setAttribute('y1', GK.gy(E() / Rr()).toFixed(1)); GK.eq.setAttribute('y2', GK.gy(E() / Rr()).toFixed(1));
  GK.eqt.setAttribute('y', (GK.gy(E() / Rr()) + 18).toFixed(1));
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('Eval').innerHTML = tex(`${sig(E())}\\ \\mathrm{V}`);
  $('Rval').innerHTML = tex(`${sig(Rr())}\\ \\Omega`);
  $('Lval').innerHTML = tex(`${sig(Ll())}\\ \\mathrm{H}`);
  $('ival').innerHTML = tex(`\\textcolor{#840025}{i = ${sig(i)}\\ \\mathrm{A}}`);
  $('tauval').innerHTML = tex(`\\tau_L = L/R = ${sig(tauL(Ll(), Rr()))}\\ \\mathrm{s}`);
  $('Uval').innerHTML = tex(`U_B = \\tfrac12 Li^2 = ${sig(energyB(Ll(), i))}\\ \\mathrm{J}`);
}
function record() { hist.push({ t, i, v: vL(i, SW(), E(), Rr()) }); }
function setRanges(fresh) {
  const want = { i: span(0, E() / Rr(), 1e-6), v: span(-E(), E(), 1e-6) };
  for (const key in RG) {
    RG[key] = fresh ? want[key] : [Math.min(RG[key][0], want[key][0]), Math.max(RG[key][1], want[key][1])];
    G?.range(key, ...RG[key]);
  }
  if (GK) { GK.lo = RG.i[0]; GK.hi = RG.i[1]; }
}
function reset() { t = 0; i = 0; flow = 0; hist = []; record(); setRanges(true); draw(); }
const ck = clock({
  step(dt) {
    dt = Math.min(dt, T_END - t);
    i = rlStep(i, SW(), E(), Rr(), Ll(), dt); t += dt;
    if (T_END - t < 1e-9) t = T_END;
    flow += dt * 70 * i / (E() / Rr());
    record(); draw();
    return t < T_END;
  },
  reset,
  ended: () => t >= T_END,
});
$('sw').addEventListener('change', () => { record(); draw(); });   // 바뀌는 순간 V_L이 뛰는 것을 곧게 남긴다
for (const id of ['E', 'R', 'L']) $(id).addEventListener('input', () => { if (t === 0 && !ck.running) reset(); else { setRanges(false); record(); draw(); } });
stage($('scene'), scene);
stage($('graphs'), k => {
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'i', name: qty('i', 'A'), color: '#840025' },
    { key: 'v', name: '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">V</tspan><tspan font-style="italic" font-family="Times New Roman, serif" font-size="0.75em" dy="0.3em">L</tspan><tspan dy="-0.3em"> (V)</tspan>', color: BLUE },
  ] });
  // timeGraphs와 같은 칸 배치로 i 칸의 ℰ/R 점선을 긋는다.
  const L = 58, Rt = k.w - 24, top = 24, bottom = k.h - 40, ph = (bottom - top - 30) / 2, T = top, B = T + ph;
  GK = { lo: 0, hi: 1 };
  GK.gy = v => { const pad = 0.08 * (GK.hi - GK.lo); return B - (B - T) * (v - GK.lo + pad) / (GK.hi - GK.lo + 2 * pad); };
  GK.eq = k.el('line', { x1: L, x2: Rt, stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '6 5' });
  GK.eqt = k.el('text', { x: Rt - 6, 'text-anchor': 'end', 'font-size': 15 });
  GK.eqt.innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">ℰ/R</tspan>';
  setRanges(true); draw();
});
reset();
