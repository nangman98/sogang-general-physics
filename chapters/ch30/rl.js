// 30장 "RL 회로" 시뮬레이션(공용 틀 core/simshell.js, 2026-12-08 고침). 학생이 알아내는 것 하나
//   "스위치를 바꾸는 순간 인덕터 전류 i는 끊기지 않고 이어지지만 인덕터 양 끝 전위차 V_L은 한 번에 뛴다. 그 뒤 전류는 τ_L = L/R로 바뀐다."
// 전지 ℰ, 접점 a와 b가 있는 칼 스위치 S, 저항 R, 인덕터 L로 된 회로(교재 그림 30.6.1 배치). t = 0에 스위치를 a로 닫는다(그 전 i = 0, V_L = 0).
// 전류는 L di/dt = (a이면 ℰ, b이면 0) − iR을 한 프레임마다 정확한 지수 꼴로 넘겨 생긴다(induction.js rlStep).
// 스위치는 장면에서 눌러도, 조작 막대에서 골라도 바뀐다. 바뀔 때마다 그 순간의 i와 V_L을 바로 전(속 빈 점)과 바로 뒤(채운 점)로 그래프에 남기고
// 두 값의 차 Δi, ΔV_L을 적는다. 회로 안 두 막대는 V_R = iR(노랑)과 V_L(파랑)이고 12 V가 막대 칸 반 높이다.
// 오른쪽 위는 같은 시간축의 i(ℰ/R 점선)와 V_L 그래프다. 그래프 위 측정 커서(세로선)를 끌면 마지막 스위치 뒤 지난 시간 t − t_S와
// 그동안 전류가 끝값까지 바뀐 몫을 읽는다. "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (L/R, t − t_S) 점을 오른쪽 아래 그래프에 찍는다.
// 커서가 바뀐 몫 63.2 %(1 − 1/e, 30.6.8) ± 1.5 %에 있고 마지막 스위치 뒤 L, R을 바꾸지 않았을 때만 찍는다(2026-12-09). 직전 점과 같으면 건너뛴다.
// 기록 그래프의 τ_L = L/R (30.6.7) 직선은 체크로 켠다(처음에는 꺼 둠). ↺는 slider와 스위치를 처음 값으로 돌리고 기록을 지운다.
// 10 s가 지나 멈춘 뒤 ℰ, R, L을 바꾸면 t = 0부터 다시 한다.
import { rlStep, vL, tauL, energyB } from './induction.js';
import { sig } from './fieldlines.js';
import { tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, span, qty, condLine } from '../../core/simshell.js';
import { paints, sym, note, chevron, INK } from './scenery.js';
import { recPanel, legend } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const T_END = 10, VMAX = 12, BLUE = '#0072B2';
const $ = id => document.getElementById(id);
const E = () => Number($('E').value), Rr = () => Number($('R').value), Ll = () => Number($('L').value), SW = () => $('sw').value;
let t = 0, i = 0, hist = [], ev = [], chg = [], flow = 0, S = null, G = null, GK = null, recs = [], cur = 1;   // chg: ℰ, R, L을 바꾼 시각
const cond = condLine;   // 조건이 이론 쪽 빨간 식과 다를 때 읽기 칸에 그 조건의 식(core/simshell.js)
const START = { sw: 'a', E: '10', R: '5', L: '5' }, FTOL = 0.015;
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
  GK.eq.setAttribute('y1', GK.gyI(E() / Rr()).toFixed(1)); GK.eq.setAttribute('y2', GK.gyI(E() / Rr()).toFixed(1));
  GK.eqt.setAttribute('y', (GK.gyI(E() / Rr()) + (GK.gyI(E() / Rr()) < GK.Ti + 30 ? 18 : -6)).toFixed(1));
  drawEvents(); drawCursor(); drawRec();
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('Eval').innerHTML = tex(`${sig(E())}\\ \\mathrm{V}`);
  $('Rval').innerHTML = tex(`${sig(Rr())}\\ \\Omega`);
  $('Lval').innerHTML = tex(`${sig(Ll())}\\ \\mathrm{H}`);
  const last = ev[ev.length - 1];   // 마지막으로 스위치를 옮긴 순간. 그 순간을 새 t = 0, 그때 전류를 i_0으로 둔다
  cond(!last || ev.length < 2 ? '' : SW() === 'b' ? `b로 바꾼 순간부터 ${tex('i = i_0e^{-t/\\tau_L}')} (30.6.10)`
    : Math.abs(last.i) > 1e-9 ? `a로 바꾼 순간부터 ${tex('i = \\frac{\\mathcal{E}}{R} + \\left(i_0 - \\frac{\\mathcal{E}}{R}\\right)e^{-t/\\tau_L}')}` : '');
  $('ival').innerHTML = tex(`\\textcolor{#840025}{i = ${sig(i)}\\ \\mathrm{A}}`);
  $('vLval').innerHTML = tex(`V_L = ${sig(VL)}\\ \\mathrm{V}`);
  $('tauval').innerHTML = tex(`L/R = ${sig(tauL(Ll(), Rr()))}\\ \\mathrm{s}`);
}
function record() { hist.push({ t, i, v: vL(i, SW(), E(), Rr()) }); }
function setRanges(fresh) {
  const want = { i: span(0, E() / Rr(), 1e-6), v: span(-E(), E(), 1e-6) };
  for (const key in RG) {
    RG[key] = fresh ? want[key] : [Math.min(RG[key][0], want[key][0]), Math.max(RG[key][1], want[key][1])];
    G?.range(key, ...RG[key]);
  }
}
// 스위치를 바꾼 순간. 바로 전 V_L(옛 스위치)과 바로 뒤 V_L(새 스위치), 그 순간의 i
function flip(from, to) { ev.push({ t, i, v0: from === null ? 0 : vL(i, from, E(), Rr()), v1: vL(i, to, E(), Rr()), sw: to }); }
function reset() { t = 0; i = 0; flow = 0; hist = []; ev = []; chg = []; flip(null, SW()); record(); setRanges(true); cur = Math.min(T_END, tauL(Ll(), Rr()) * 1.5); draw(); }

// 마지막 스위치(커서 앞) 뒤의 시간과 전류가 끝값까지 바뀐 몫
function cursorRead() {
  const e = [...ev].reverse().find(x => x.t <= cur + 1e-9);
  if (!e || cur > t + 1e-9) return null;
  let j = hist.findIndex(p => p.t >= cur - 1e-12); if (j < 0) j = hist.length - 1;
  const a = hist[Math.max(0, j - 1)], b = hist[j], f = b.t > a.t ? (cur - a.t) / (b.t - a.t) : 1, ic = a.i + (b.i - a.i) * Math.min(1, Math.max(0, f));
  const iend = e.sw === 'a' ? E() / Rr() : 0, frac = Math.abs(iend - e.i) > 1e-9 ? (ic - e.i) / (iend - e.i) : NaN;
  const why = !Number.isFinite(frac) ? '전류가 바뀌지 않는 구간' : chg.some(u => u > e.t + 1e-9 && u <= cur + 1e-9) ? '스위치 뒤 L, R을 바꾸지 않은 구간에서 재기'
    : Math.abs(frac - (1 - 1 / Math.E)) > FTOL ? '바뀐 몫 63.2 %에 커서를 맞추기 전' : '';
  return { dt: cur - e.t, ic, frac, e, iend, why };
}
function drawEvents() {
  if (!GK) return;
  GK.ev.replaceChildren();
  const el = GK.k.el;
  for (const e of ev) {
    const X = GK.gx(e.t);
    for (const [T, B] of [[GK.Ti, GK.Bi], [GK.Tv, GK.Bv]]) el('line', { x1: X, x2: X, y1: T, y2: B, stroke: '#555555', 'stroke-width': 1, 'stroke-dasharray': '2 3' }, GK.ev);
    el('circle', { cx: X, cy: GK.gyV(e.v0), r: 5, fill: '#ffffff', stroke: BLUE, 'stroke-width': 2 }, GK.ev);
    el('circle', { cx: X, cy: GK.gyV(e.v1), r: 5, fill: BLUE, stroke: '#ffffff', 'stroke-width': 1.2 }, GK.ev);
    el('circle', { cx: X, cy: GK.gyI(e.i), r: 5, fill: '#840025', stroke: '#ffffff', 'stroke-width': 1.2 }, GK.ev);
  }
  // 마지막 스위치의 Δi, ΔV_L
  const e = ev[ev.length - 1], X = GK.gx(e.t), right = X < GK.R - 150;
  const put = (t, y, html) => { t.innerHTML = html; GK.k.set(t, { x: right ? X + 8 : X - 8, y, 'text-anchor': right ? 'start' : 'end' }); };
  const ymid = (GK.gyV(e.v0) + GK.gyV(e.v1)) / 2;
  put(GK.dv, Math.min(GK.Bv - 6, Math.max(GK.Tv + 16, ymid + 5)), `Δ${IT('V')}<tspan font-size="0.75em" dy="0.3em">${IT('L')}</tspan><tspan dy="-0.3em"> = ${plain(e.v1 - e.v0)} V</tspan>`);
  put(GK.di, Math.min(GK.Bi - 6, Math.max(GK.Ti + 16, GK.gyI(e.i) + (GK.gyI(e.i) > GK.Bi - 30 ? -12 : 20))), `Δ${IT('i')} = 0`);
  // ℰ/R 글과 겹치면 Δi 글을 한 줄 아래(칸 밖이면 위)로 옮긴다
  const a = GK.di.getBBox(), b = GK.eqt.getBBox();
  if (a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) {
    const dn = b.y + b.height + 14;
    GK.k.set(GK.di, { y: dn < GK.Bi - 2 ? dn : b.y - 6 });
  }
}
function drawCursor() {
  if (!GK) return;
  const X = GK.gx(cur), c = cursorRead();
  for (const l of GK.cur) GK.k.set(l, { x1: X, x2: X });
  GK.k.set(GK.grip, { cx: X });
  GK.ctext.style.display = c ? '' : 'none';
  GK.g63.style.display = c && Number.isFinite(c.frac) ? '' : 'none';
  if (!c) return;
  const y63 = GK.gyI(c.e.i + (c.iend - c.e.i) * (1 - 1 / Math.E));
  GK.k.set(GK.g63, { x1: GK.gx(c.e.t), x2: GK.R, y1: y63, y2: y63 });
  const pct = Number.isFinite(c.frac) ? `, 바뀐 몫 ${(100 * c.frac).toFixed(1)} %` : '';
  GK.ctext.innerHTML = `커서 ${IT('t')} − ${IT('t')}<tspan font-size="0.75em" dy="0.3em">S</tspan><tspan dy="-0.3em"> = ${fmt(c.dt, 2)} s${pct}</tspan>`;
}
function drawRec() {
  if (!GK?.P) return;
  const P = GK.P, same = r => r.L === Ll() && r.R === Rr();
  P.set(10, 10);
  P.curve(GK.line, x => x, 2);
  for (const e of [GK.line, GK.lg]) e.style.display = $('ref').checked ? '' : 'none';
  P.dots(recs.map(r => ({ x: r.x, y: r.y, fill: same(r) ? INK : '#ffffff', stroke: INK })));
  const c = cursorRead();
  GK.now.style.display = c && !c.why ? '' : 'none';
  if (c) GK.k.set(GK.now, { cx: P.gx(tauL(Ll(), Rr())), cy: Math.max(P.T, P.gy(c.dt)) });
}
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
let swPrev = SW();
$('sw').addEventListener('change', () => { flip(swPrev, SW()); swPrev = SW(); record(); setRanges(false); draw(); });   // 바뀌는 순간 V_L이 뛰는 것을 곧게 남긴다
// 기록을 켜 두면 0.4 s마다 커서 자리를 찍는다. 찍을 수 없는 이유는 #why에 보인다. 아직 재생하지 않았으면 재생을 시작한다(지나온 그래프는 지우지 않는다).
const recWhy = () => { const c = cursorRead(); return !c ? (cur > t ? '커서를 지나온 시각에 두기' : '') : c.why; };
autoRecord({ every: 0.4, ready: recWhy, clock: { get running() { return ck.running || t > 0; }, start: () => ck.start() }, take() {
  const c = cursorRead(), r = { x: tauL(Ll(), Rr()), y: c.dt, L: Ll(), R: Rr() }, last = recs[recs.length - 1];
  if (last && last.x === r.x && last.y === r.y) return false;
  recs.push(r); if (recs.length > 60) recs.shift(); drawRec(); return true;
} });
$('reset').addEventListener('click', () => { for (const id in START) $(id).value = START[id]; $('ref').checked = false; recs = []; swPrev = SW(); reset(); });
$('ref').addEventListener('change', drawRec);
for (const id of ['E', 'R', 'L']) $(id).addEventListener('input', () => { if (!ck.running && (t === 0 || t >= T_END - 1e-9)) reset(); else { chg.push(t); setRanges(false); record(); draw(); } });
stage($('scene'), scene);
const SUP = { '−': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const plain = x => sig(x).replace(/\\times10\^\{(.+)\}/, (_, e) => ` × 10${[...e].map(c => SUP[c] ?? c).join('')}`);
const IT = s => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">${s}</tspan>`;
stage($('graphs'), k => {
  const h1 = Math.round(0.6 * k.h);
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: h1, tEnd: T_END, panels: [
    { key: 'i', name: qty('i', 'A'), color: '#840025' },
    { key: 'v', name: `${IT('V')}<tspan font-style="italic" font-family="Times New Roman, serif" font-size="0.75em" dy="0.3em">L</tspan><tspan dy="-0.3em"> (V)</tspan>`, color: BLUE },
  ] });
  // timeGraphs와 같은 칸 배치로 두 칸의 좌표를 다시 만든다.
  const L = 58, Rt = k.w - 24, top = 24, bottom = h1 - 40, ph = (bottom - top - 30) / 2;
  const gyOf = (T, key) => v => { const [a, b] = RG[key], pad = 0.08 * (b - a), B = T + ph; return B - ph * (v - a + pad) / (b - a + 2 * pad); };
  GK = { k, L, R: Rt, Ti: top, Bi: top + ph, Tv: top + ph + 30, Bv: top + 2 * ph + 30, gx: u => L + (Rt - L) * u / T_END };
  GK.gyI = gyOf(GK.Ti, 'i'); GK.gyV = gyOf(GK.Tv, 'v');
  GK.eq = k.el('line', { x1: L, x2: Rt, stroke: INK, 'stroke-width': 1.3, 'stroke-dasharray': '6 5' });
  GK.eqt = k.el('text', { x: Rt - 6, 'text-anchor': 'end', 'font-size': 15 });
  GK.eqt.innerHTML = `${IT('ℰ')}/${IT('R')}`;
  GK.g63 = k.el('line', { stroke: '#840025', 'stroke-width': 1.2, 'stroke-dasharray': '2 4' });
  GK.ev = k.el('g');
  GK.dv = k.el('text', { 'font-size': 14, fill: BLUE, stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' });
  GK.di = k.el('text', { 'font-size': 14, fill: '#840025', stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' });
  // 측정 커서. 두 칸을 지나는 세로선과 아래 손잡이
  GK.cur = [k.el('line', { y1: GK.Ti, y2: GK.Bi, stroke: '#D55E00', 'stroke-width': 1.8 }), k.el('line', { y1: GK.Tv, y2: GK.Bv, stroke: '#D55E00', 'stroke-width': 1.8 })];
  GK.ctext = k.el('text', { x: Rt, y: GK.Ti - 8, 'text-anchor': 'end', 'font-size': 14, fill: INK, stroke: '#ffffff', 'stroke-width': 3.5, 'paint-order': 'stroke' });
  GK.grip = k.el('circle', { cy: GK.Bv, r: 8, fill: '#ffffff', stroke: '#D55E00', 'stroke-width': 3, style: 'cursor: ew-resize', tabindex: 0, role: 'slider', 'aria-label': '측정 커서, 끌어서 옮김' });
  const svg = $('graphs'), toX = ev => { const m = svg.getScreenCTM().inverse(), p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(m).x; };
  let drag = false;
  const move = x => { cur = Math.min(T_END, Math.max(0, (x - L) / (Rt - L) * T_END)); drawCursor(); drawRec(); };
  GK.grip.addEventListener('pointerdown', e => { e.preventDefault(); drag = true; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', e => { if (drag) move(toX(e)); });
  for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { drag = false; });
  GK.grip.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); cur = Math.min(T_END, Math.max(0, Math.round((cur + d * 0.05) * 100) / 100)); drawCursor(); drawRec(); } });
  // 기록 그래프
  const T2 = h1 + 30, B2 = k.h - 44;
  GK.P = recPanel(k, { L, T: T2, R: Rt, B: B2, xname: `${IT('L')}/${IT('R')} (s)`, yname: `잰 ${IT('t')} − ${IT('t')}<tspan font-size="0.75em" dy="0.3em">S</tspan><tspan dy="-0.3em"> (s)</tspan>` });
  GK.line = k.el('polyline', { fill: 'none', stroke: '#840025', 'stroke-width': 2.2, 'stroke-dasharray': '7 5' }, GK.P.g);
  GK.now = k.el('circle', { r: 7, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.6 });
  legend(k, L + 10, T2 + 8, [{ dot: true, color: INK, text: '기록' }, { dot: true, hollow: true, color: '#D55E00', text: '지금 커서' }]);
  GK.lg = legend(k, L + 10, T2 + 60, [{ color: '#840025', dash: '7 5', text: `${IT('τ')}<tspan font-size="0.75em" dy="0.3em">${IT('L')}</tspan><tspan dy="-0.3em"> = </tspan>${IT('L')}/${IT('R')} (30.6.7)` }]);
  setRanges(true); draw();
});
reset();
