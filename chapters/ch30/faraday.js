// 30장 "패러데이 법칙" 시뮬레이션(공용 틀 core/simshell.js). 세로로 선 막대자석(길이 8 cm, 자극 세기 Q = μ0 g = 2.00×10⁻⁴ T·m²)이
// 반지름 3 cm인 N바퀴 코일 위에서 움직인다. 고리 면 아래 방향을 고리의 방향으로 잡아 N극이 아래로 다가오면 선속 Φ_B가 +로 커진다.
// 선속과 자기장선은 induction.js(두 극 모형)로 계산한다. 자기장선은 같은 선속 간격으로 그려서 고리를 지나는 선의 수가 Φ_B에 비례한다.
// "자석 왕복"이면 자석 아래 끝 높이가 0.5–10 cm 사이를 4 s 주기로 오르내리고 멈추지 않는다. 자석을 끌면 왕복이 꺼지고 자석은 손을 따라간다(0.06 s 늦춤).
// 유도 기전력 ℰ = −N dΦ_B/dt (30.1.5)는 dΦ_B/dh × (자석 높이 h가 바뀌는 빠르기)로 구한다. ℰ > 0이면 위에서 볼 때 시계 방향 전류다.
// 코일 앞쪽 반의 점은 유도 전류를 따라 움직이고(빠르기 ∝ ℰ) 코일 오른쪽의 B_ind는 ℰ에 비례해 선속 변화를 거스르는 쪽을 향한다.
// 오른쪽 그래프는 같은 시간축의 Φ_B와 ℰ이고 8 s가 지나면 0부터 다시 그린다. ℰ 축은 넘치면 넓어진다.
import { magnetFlux, magnetPsi, magnetB } from './induction.js';
import { sig } from './fieldlines.js';
import { tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, qty } from '../../core/simshell.js';
import { paints, board, sym, note, draggable, chevron, fieldLines, BF, INK } from './scenery.js';

const Q = 2e-4, LEN = 8, A = 3, HW = 1, G0 = 0.5, G1 = 10, PER = 4, T_END = 8, VEL = '#0072B2';   // cm, s
const $ = id => document.getElementById(id);
const N = () => Number($('N').value), down = () => ($('flip').checked ? 'S' : 'N');
const flux = g => magnetFlux(Q, g / 100, LEN / 100, A / 100, down());                 // Wb
const dflux = g => (flux(g + 1e-3) - flux(g - 1e-3)) / 2e-3 * 100;                  // Wb/m
const autoGap = t => (G0 + G1) / 2 + (G1 - G0) / 2 * Math.cos(2 * Math.PI * t / PER);
const autoVel = t => -(G1 - G0) / 2 * 2 * Math.PI / PER * Math.sin(2 * Math.PI * t / PER);   // cm/s
const PHI_NAME = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">Φ</tspan><tspan font-style="italic" font-family="Times New Roman, serif" font-size="0.75em" dy="0.3em">B</tspan><tspan dy="-0.3em"> (μWb)</tspan>';
let t = 0, gap = G1, vg = 0, target = G1, phase = 0, hist = [];
let S = null, G = null;
const R = { phi: [0, 1], E: [-1, 1] };

// 자기장선은 자석이 움직일 때마다 다시 그린다(격자 4 px).
function drawLines() {
  if (!S) return;
  const { el, X, Y, w, h, K } = S, g = gap, d = down();
  S.lines.replaceChildren();
  const inMag = (x, y) => Math.abs(x) < HW + 0.05 && y > g - 0.05 && y < g + LEN + 0.05;
  fieldLines(el, S.lines, { A: (x, y) => (inMag(x, y) ? NaN : magnetPsi(Q, g / 100, LEN / 100, d, Math.abs(x) / 100, y / 100)),
    Bdir: (x, y) => magnetB(Q, g / 100, LEN / 100, d, x / 100, y / 100), X, Y, x0: S.x0, x1: S.x1, y0: S.y0, y1: S.y1,
    nx: Math.round(w / 5), ny: Math.round(h / 5), dA: Q / 18, width: 1.5, arrow: 8 * Math.sqrt(K), skip: inMag });
}

function setRanges(fresh) {
  const fm = Math.max(Math.abs(flux(G0)), 1e-12) * 1e6, sgn = down() === 'N' ? 1 : -1;
  R.phi = span(Math.min(0, sgn * fm), Math.max(0, sgn * fm), 1e-9);
  let em = 0;
  for (let j = 0; j < 200; j++) { const u = PER * j / 200; em = Math.max(em, Math.abs(N() * dflux(autoGap(u)) * autoVel(u) / 100 * 1e3)); }
  const want = span(-em, em, 1e-6);
  R.E = fresh ? want : [Math.min(R.E[0], want[0]), Math.max(R.E[1], want[1])];
  if (G) for (const key in R) G.range(key, ...R[key]);
}
const emfNow = () => -N() * dflux(gap) * vg / 100 * 1e3;   // mV (vg는 cm/s)

function draw() {
  if (!S || !G || !hist.length) return;
  const { el, set, K, X, Y, s } = S, E = emfNow(), phi = flux(gap) * 1e6;
  // 코일. 뒤쪽 반(위 호), 자석, 앞쪽 반(아래 호). 감은 수만큼(6바퀴까지) 겹쳐 그린다.
  const rx = A * s, ry = 0.3 * rx, cx = X(0), cy = Y(0), nT = Math.min(N(), 6), sp = 3;
  S.back.replaceChildren(); S.front.replaceChildren();
  for (let j = 0; j < nT; j++) {
    const yy = cy + (j - (nT - 1) / 2) * sp;
    el('path', { d: `M${cx - rx},${yy} A${rx},${ry} 0 0 1 ${cx + rx},${yy}`, fill: 'none', stroke: '#8f4a1f', 'stroke-width': 3.6 }, S.back);
    el('path', { d: `M${cx - rx},${yy} A${rx},${ry} 0 0 0 ${cx + rx},${yy}`, fill: 'none', stroke: 'url(#cuh30)', 'stroke-width': 3.8 }, S.front);
  }
  // 자석
  const top = Y(gap + LEN), bot = Y(gap), mid = Y(gap + LEN / 2), d = down();
  S.mag.replaceChildren();
  el('rect', { x: X(-HW), y: top, width: 2 * HW * s, height: bot - top, rx: 3, fill: 'none', stroke: INK, 'stroke-width': 1.5 }, S.mag);
  el('rect', { x: X(-HW), y: mid, width: 2 * HW * s, height: bot - mid, fill: d === 'N' ? 'url(#magN30)' : 'url(#magS30)', stroke: INK, 'stroke-width': 1.2 }, S.mag);
  el('rect', { x: X(-HW), y: top, width: 2 * HW * s, height: mid - top, fill: d === 'N' ? 'url(#magS30)' : 'url(#magN30)', stroke: INK, 'stroke-width': 1.2 }, S.mag);
  const fs = 20 * Math.sqrt(K);
  for (const [yy, c] of [[(mid + bot) / 2, d], [(top + mid) / 2, d === 'N' ? 'S' : 'N']]) el('text', { x: cx, y: yy + fs * 0.35, 'text-anchor': 'middle', 'font-size': fs, 'font-weight': 700, fill: '#ffffff' }, S.mag).textContent = c;
  set(S.grab, { x: X(-HW) - 8, y: top - 8, width: 2 * HW * s + 16, height: bot - top + 16 });
  // 유도 전류. 앞쪽 반의 점, 화살촉, 이름 i. 기전력이 축 구간의 2 %보다 작으면 숨긴다.
  const big = Math.max(-R.E[0], R.E[1]), on = Math.abs(E) > 0.02 * big;
  S.dots.replaceChildren();
  if (on) {
    for (let j = 0; j < 14; j++) {
      const th = phase + j * 2 * Math.PI / 14, sn = Math.sin(th);
      if (sn < 0.12) continue;
      el('circle', { cx: cx + rx * Math.cos(th), cy: cy + ry * sn + (nT - 1) / 2 * sp, r: 3.4, fill: '#E69F00', stroke: INK, 'stroke-width': 1 }, S.dots);
    }
    chevron(el, S.dots, cx, cy + ry + (nT - 1) / 2 * sp + 1, E > 0 ? -1 : 1, 0, 16 * Math.sqrt(K), INK);
  }
  S.li.style.display = on ? '' : 'none';
  set(S.li, { x: cx - 0.45 * rx, y: cy + ry + (nT - 1) / 2 * sp + 26 * K });
  // B_ind. 코일 오른쪽, 길이 ∝ ℰ(축 끝값이 2.5 cm). ℰ > 0이면 고리 방향(아래), < 0이면 위.
  const Lb = on ? Math.abs(E) / big * 2.5 * s : 0, xb = X(A + 1.7), dir = E > 0 ? 1 : -1;
  S.Bi.set(xb, cy - dir * Lb / 2, xb, cy + dir * Lb / 2);
  S.lBi.style.display = Lb >= 1 ? '' : 'none';
  set(S.lBi, { x: xb + 26 * K, y: cy + 7 * K });
  // 속도 v. 자석 오른쪽, 10 cm/s가 3 cm.
  const Lv = Math.abs(vg) / 10 * 3 * s, xv = X(HW + 1.3), vd = vg > 0 ? -1 : 1;
  S.V.set(xv, mid - vd * Lv / 2, xv, mid + vd * Lv / 2);
  S.lV.style.display = Lv >= 1 ? '' : 'none';
  set(S.lV, { x: xv + 20 * K, y: mid + 7 * K });
  G.draw({ phi: hist.map(p => [p.t, p.phi]), E: hist.map(p => [p.t, p.E]) }, t);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('Nval').innerHTML = tex(String(N()));
  $('phival').innerHTML = tex(`\\Phi_B = ${sig(phi)}\\ \\mu\\mathrm{Wb}`);
  $('emfval').innerHTML = tex(`\\textcolor{#840025}{\\mathcal{E} = -N\\,d\\Phi_B/dt = ${sig(E)}\\ \\mathrm{mV}}`);
}

function record() { hist.push({ t, phi: flux(gap) * 1e6, E: emfNow() }); }
function reset() {
  t = 0; phase = 0;
  if ($('auto').checked) { gap = autoGap(0); vg = 0; } else vg = 0;
  target = gap; hist = []; record();
  setRanges(true); drawLines(); draw();
}
const ck = clock({
  step(dt) {
    if (dt <= 0) return true;
    if ($('auto').checked) { gap = autoGap(t + dt); vg = autoVel(t + dt); }
    else { const g0 = gap; gap += (target - gap) * (1 - Math.exp(-dt / 0.06)); vg = (gap - g0) / dt; }
    t += dt;
    if (t >= T_END) { t -= T_END; hist = []; }   // 8 s마다 그래프를 0부터 다시
    const E = emfNow();
    if (Math.abs(E) > Math.max(-R.E[0], R.E[1])) { const w = span(-Math.abs(E), Math.abs(E), 1e-6); R.E = [Math.min(R.E[0], w[0]), Math.max(R.E[1], w[1])]; G?.range('E', ...R.E); }
    phase += dt * 2 * Math.PI * 0.8 * E / Math.max(-R.E[0], R.E[1]);
    record(); drawLines(); draw();
    return true;
  },
  reset,
});
$('N').addEventListener('input', () => { setRanges(true); draw(); });
$('flip').addEventListener('change', () => { setRanges(true); hist = []; record(); drawLines(); draw(); });
$('auto').addEventListener('change', () => { if ($('auto').checked) { gap = autoGap(t); target = gap; } else { vg = 0; target = gap; } drawLines(); draw(); });
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.6, h / 340)), s = (h - 12) / 25.5, cy = h - 6.2 * s;
  // 축은 오른쪽에 두어 자석이 왼쪽 위 읽기 칸 밑으로 가지 않게 한다. 오른쪽 끝에 B_ind 자리를 남긴다.
  const cx = Math.max(w / 2, w - 8.6 * s);
  const X = x => cx + x * s, Y = y => cy - y * s;
  paints(el);
  board(el, w, h, X, Y, -cx / s, (w - cx) / s, (cy - h) / s, cy / s);
  S = { k, el, set: k.set, K, w, h, s, X, Y, cx, cy, x0: -cx / s, x1: (w - cx) / s, y0: (cy - h) / s, y1: cy / s };
  S.lines = el('g'); S.back = el('g'); S.mag = el('g'); S.front = el('g'); S.dots = el('g');
  const ab = { bw: 7 * K, hl: 16 * K, hw: 19 * K };
  S.Bi = bigArrow(k, BF, ab); S.V = bigArrow(k, VEL, ab);
  S.lBi = sym(el, BF, 'B', 'ind', 21 * K); S.lV = sym(el, VEL, 'v', '', 21 * K); S.li = sym(el, INK, 'i', '', 21 * K);
  // 고리 반지름 치수
  const dg = el('g');
  el('line', { x1: X(0), y1: Y(-3.3), x2: X(A), y2: Y(-3.3), stroke: INK, 'stroke-width': 1.2 }, dg);
  for (const x of [0, A]) el('line', { x1: X(x), y1: Y(-3.0), x2: X(x), y2: Y(-3.6), stroke: INK, 'stroke-width': 1.2 }, dg);
  note(el, dg, X(A / 2), Y(-3.3) + 18 * Math.sqrt(K), 14 * Math.sqrt(K), '3.00 cm');
  S.grab = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01 });
  draggable($('scene'), S.grab, k.toSvg, { cursor: 'ns-resize', start: p => { $('auto').checked = false; S.off = (S.cy - p.y) / S.s - gap; if (!ck.running) ck.start(); },
    move: p => { target = Math.max(G0, Math.min(G1, (S.cy - p.y) / S.s - S.off)); } });
  drawLines(); draw();
});
stage($('graphs'), k => {
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'phi', name: PHI_NAME, color: BF },
    { key: 'E', name: qty('ℰ', 'mV'), color: '#840025' },
  ] });
  for (const key in R) G.range(key, ...R[key]);
  draw();
});

reset();
