// 29장 "평행 전류 사이의 힘" 시뮬레이션(공용 틀 core/simshell.js, 측정 도우미 lab.js, 2026-12-08 고침).
// 학생이 알아내는 것: 같은 방향 전류는 서로 끌고 반대 방향이면 밀며, 그 힘은 거리 d에 반비례한다(F_ba/L = μ0 i_a i_b/2πd, 29.2.3).
// 장면: 1 cm 모눈 판 위에 종이 면에 수직인 긴 평행 도선 a(왼쪽, 고정), b(오른쪽)의 단면. 도선 b는 오른쪽 벽에 맨 용수철
// (단위 길이당 용수철 상수 k = 1.00 N/m, 단위 길이당 질량 10.0 g/m)에 걸려 있어 힘을 받으면 움직이다 감쇠하며 멈춘다.
// 자연 길이일 때의 거리가 d₀(slider나 도선 a 끌기)이고 실제 거리는 d = d₀ + x다(x는 용수철이 늘어난 길이, 오른쪽 +).
// 도선 b 위의 확대 눈금(20배)이 x를 mm로 보이고, 멈췄을 때 자기력은 용수철 힘 −kx와 비기므로 잰 단위 길이당 자기력은 F/L = kx(오른쪽 +)다.
// 자기장선은 두 전류가 함께 만드는 장이고(magfield.js), 도선 b 자리의 B_a(분홍)와 도선 b가 받는 자기력(주황)을 그린다.
// "기록"은 연속 기록이다. 켜 두면 도선 b가 멈춰 있을 때 0.4 s마다 (d, 잰 F/L)을 오른쪽 그래프에 찍고(직전 점과 같으면 건너뜀) 기준선은 −μ0 i_a i_b/2πd (29.2.3, 끌힘이면 왼쪽이라 음수)다. 같은 i_a, i_b인 점은 채운다.
// 읽기 칸은 d와 잰 F/L이다. ↺는 기록을 지우고 처음 설정으로 돌린다.
import { wiresA, wiresB, fieldAtB, forceBA, MU0 } from './magfield.js';
import { sig } from './fieldlines.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { paints, board, wireDot, sym, note, draggable, fieldLines, BF, INK } from './scenery.js';
import { num, numTxt, upTo, italic, halo, recPlot, legend, placeLabels, readoutBox, GREEN } from './lab.js';
import { autoRecord } from '../../core/autorec.js';

const RW = 0.3, DA = 2e-7 * 10 * 0.3, FORCE = '#D55E00', KSP = 1.0, LAM = 0.01, ZETA = 0.15, START = { ia: 10, ib: 5, d: 4 };
const $ = id => document.getElementById(id);
const ia = () => Number($('ia').value), ib = () => Number($('ib').value), d0 = () => Number($('d').value);
let S = null, G = null, x = 0, vx = 0, recs = [], last = 0;   // x: 용수철이 늘어난 길이(m, 오른쪽 +). d₀는 x = 0일 때의 거리
const dNow = () => d0() + x * 100;   // cm
const Fon = dcm => -forceBA(ia(), ib(), 1, dcm / 100);   // 도선 b가 받는 단위 길이당 힘(N/m, 오른쪽 +). 끌힘이면 음수
const meas = () => KSP * x;   // 용수철로 잰 단위 길이당 자기력(N/m). 멈췄을 때 용수철 힘 −kx와 비긴다
x = Fon(START.d) / KSP;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.7, h / 320)), cx = Math.max(60 * K, 0.14 * w), s = Math.min((w - cx - 110 * K) / 10.2, h / 8.5), cy = h / 2 + 30 * K;
  const X = v => cx + v * s, Y = v => cy - v * s;
  paints(el);
  board(el, w, h, X, Y, -cx / s, (w - cx) / s, -h / s, h / s);
  S = { k, el, set: k.set, K, w, h, s, X, Y, cx, cy };
  el('defs').insertAdjacentHTML('beforeend', '<linearGradient id="wall29p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa3ab"/><stop offset="1" stop-color="#5d666e"/></linearGradient>');
  S.lines = el('g'); S.spring = el('g'); S.wires = el('g');
  el('rect', { x: w - 22 * K, y: cy - 60 * K, width: 22 * K, height: 120 * K, fill: 'url(#wall29p)', stroke: '#3d444b' });   // 벽 받침
  const ab = { bw: 7 * K, hl: 17 * K, hw: 20 * K };
  S.Ba = bigArrow(k, BF, ab); S.Fba = bigArrow(k, FORCE, ab);
  S.lBa = sym(el, BF, 'B', 'a', 21 * K); S.lFba = sym(el, FORCE, 'F', 'ba', 21 * K);
  S.lia = sym(el, INK, 'i', 'a', 21 * K); S.lib = sym(el, INK, 'i', 'b', 21 * K);
  S.gauge = el('g'); S.ld = el('g');
  S.grab = el('circle', { r: 24 * K, fill: '#ffffff', 'fill-opacity': 0.01 });
  draggable($('scene'), S.grab, k.toSvg, { cursor: 'ew-resize', move: p => {
    // 도선 a를 끌면 도선 b의 자연 길이 자리까지의 거리 d₀가 바뀐다(0.5 cm 단위). 도선 a는 화면에서 그대로 두고 b 쪽을 옮긴다.
    const nd = Math.max(2, Math.min(10, Math.round(2 * (d0() - (p.x - cx) / s)) / 2));
    if (nd !== d0()) { $('d').value = nd; update(); }
  } });
  update();
});

function update() { drawLines(); draw(); }

function drawLines() {
  if (!S) return;
  const { el, X, Y, s, w, h, K } = S, D = dNow(), W = [{ x: 0, y: 0, i: ia() }, { x: D, y: 0, i: ib() }].filter(q => q.i !== 0);
  S.lines.replaceChildren(); S.linesD = D;
  if (!W.length) return;
  const toA = (u, v) => wiresA(W.map(q => ({ ...q, x: q.x / 100, y: q.y / 100 })), u / 100, v / 100);
  fieldLines(el, S.lines, { A: toA, Bdir: (u, v) => wiresB(W, u, v), X, Y, x0: -S.cx / s, x1: (w - S.cx) / s, y0: (S.cy - h) / s, y1: S.cy / s,
    nx: Math.round(w / 4), ny: Math.round(h / 4), dA: DA, arrow: 9 * Math.sqrt(K), skip: (u, v) => W.some(q => Math.hypot(u - q.x, v - q.y) < RW * 1.2) });
}

stage($('graphs'), k => {
  const { w, h } = k, T = 54;
  G = { k, P: recPlot(k, { L: 70, T, R: w - 18, B: h - 50, xname: `${italic('d')} (cm)`, yname: `잰 ${italic('F')}/${italic('L')} (mN/m, 오른쪽 +)`, id: 'clip29p' }) };
  const lg1 = legend(k, w - 18, T - 32, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }]);
  G.lg = legend(k, lg1.getBBox().x - 14, T - 32, [{ kind: 'line', color: GREEN, text: '식 (29.2.3)' }]);   // 식 기준선 범례(체크로 켬)
  drawGraph();
});

function drawGraph() {
  if (!G) return;
  G.lg.style.display = $('ref').checked ? '' : 'none';
  const same = c => c.ia === ia() && c.ib === ib(), ys = [meas() * 1e3, ...recs.map(c => c.F), Fon(2) * 1e3];
  const top = upTo(Math.max(...ys.map(Math.abs), 0.01) * 1.08), neg = Math.min(...ys) < -1e-9, pos = Math.max(...ys) > 1e-9;
  G.P.draw({ xr: [0, 10.5], yr: [neg ? -top : 0, pos || !neg ? top : 0], curves: !$('ref').checked ? [] : [{ f: u => (u > 0.5 ? Fon(u) * 1e3 : NaN), color: GREEN }],
    pts: recs.map(c => ({ x: c.d, y: c.F, on: same(c) })), cur: { x: dNow(), y: meas() * 1e3 } });
}

function draw() {
  if (!S) return;
  if (Math.abs((S.linesD ?? 0) - dNow()) > 0.02) drawLines();
  const { el, set, K, X, Y, s, w, h } = S, A = ia(), Bc = ib(), D = dNow();
  const xa = X(0), xb = X(D), y0 = Y(0), r = RW * s;
  S.wires.replaceChildren(); wireDot(el, S.wires, xa, y0, r, A); wireDot(el, S.wires, xb, y0, r, Bc);
  set(S.grab, { cx: xa, cy: y0 });
  // 용수철(도선 b에서 오른쪽 벽까지)
  S.spring.replaceChildren();
  const x1 = xb + r, x2 = w - 22 * K, n = 18, pts = [[x1, y0]];
  for (let j = 1; j < n; j++) pts.push([x1 + 8 * K + (x2 - x1 - 16 * K) * j / n, y0 + (j % 2 ? -8 : 8) * K]);
  pts.push([x2 - 8 * K, y0], [x2, y0]);
  el('polyline', { points: pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: '#5a6068', 'stroke-width': 2.2 * K, 'stroke-linejoin': 'round' }, S.spring);
  // 확대 눈금. B_a 화살표와 겹치지 않게 B_a가 위면 도선 b 아래, 아래면 위에 둔다. 자연 길이 자리가 0, ±1 mm, 20배 확대
  S.gauge.replaceChildren();
  const up = ia() >= 0 ? -1 : 1, below = up < 0, g0 = X(d0()), mm = 20 * s / 10;   // 1 mm → 20배 확대 px
  const gy = below ? y0 + r + 36 * K : y0 - r - 50 * K, top = below ? gy - 14 * K : gy - 42 * K;
  el('rect', { x: g0 - 1.45 * mm - 8 * K, y: top, width: 2.9 * mm + 16 * K, height: 56 * K, rx: 4, fill: '#fffdf4', stroke: '#8a7a4a' }, S.gauge);
  const tk = below ? 1 : -1, lab = below ? gy + 22 * K : gy - 14 * K, ttl = below ? gy + 36 * K : gy - 28 * K;
  for (let i = -12; i <= 12; i++) {
    const v = i / 10, X1 = g0 + v * mm, big = Math.abs(v * 2 - Math.round(v * 2)) < 1e-6;
    el('line', { x1: X1, x2: X1, y1: gy, y2: gy + tk * (big ? 10 : 5) * K, stroke: INK }, S.gauge);
    if (big) el('text', { x: X1, y: lab, 'text-anchor': 'middle', 'font-size': 10 * K, fill: '#333333' }, S.gauge).textContent = ({ '-1.0': '−1', '-0.5': '−0.5', '0.0': '0', '-0.0': '0', '0.5': '0.5', '1.0': '1' })[v.toFixed(1)];
  }
  el('text', { x: g0 + 1.45 * mm + 4 * K, y: lab, 'font-size': 10 * K, fill: '#333333' }, S.gauge).textContent = 'mm';
  const xp = g0 + Math.max(-1.25, Math.min(1.25, x * 1000)) * mm;
  el('path', { d: `M${xp},${gy - tk} l${-5 * K},${-tk * 9 * K} h${10 * K} z`, fill: FORCE, stroke: INK, 'stroke-width': 0.8 }, S.gauge);
  el('line', { x1: xp, x2: xb, y1: gy - tk * 10 * K, y2: y0 + tk * r, stroke: '#9a9a9a', 'stroke-dasharray': '3 3' }, S.gauge);
  el('text', { x: g0, y: ttl, 'text-anchor': 'middle', 'font-size': 11 * K, fill: '#444444' }, S.gauge).textContent = '변위 x (20배 확대)';
  // d 치수선(아래)
  S.ld.replaceChildren();
  const yd = below ? gy + 70 * K : y0 + 62 * K;
  el('path', { d: `M${xa},${yd - 6 * K} V${yd + 6 * K} M${xb},${yd - 6 * K} V${yd + 6 * K} M${xa},${yd} H${xb}`, stroke: INK, 'stroke-width': 1.3, fill: 'none' }, S.ld);
  halo(el('text', { x: (xa + xb) / 2, y: yd - 7 * K, 'text-anchor': 'middle', 'font-size': 19 * K, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: INK }, S.ld), 3).textContent = 'd';
  // B_a(도선 b 자리)와 도선 b가 받는 자기력
  const Ba = fieldAtB(A, D / 100) * 1e6, f = Fon(D) * 1e3;
  const LB = Math.min(0.3 * h, Ba / 100 * 0.24 * h);
  S.Ba.set(xb, y0 + up * (r + 2), xb, y0 + up * (r + 2 + LB));
  S.lBa.style.display = LB < 1 ? 'none' : '';
  // 힘 화살표 배율은 화면마다 하나로 고정한다. 가장 센 경우(d₀ 2 cm, ±10 A에서 끌려 d 1.89 cm, 1.06 mN/m)에도 장면 왼쪽 끝 안에 머물게 정한다
  const kF = Math.min(0.6 * h, (S.cx + 1.85 * s - r - 14) / 1.1), LF = Math.abs(f) * kF, sb = Math.sign(f) || 1;
  S.Fba.set(xb + sb * (r + 2), y0, xb + sb * (r + 2 + LF), y0);
  S.lFba.style.display = LF >= 1 ? '' : 'none';
  // 이름 자리. 읽기 칸, 눈금, 치수선, 도선, 화살표를 피해 고른다.
  const rb = readoutBox($('scene')), box = b => b.getBBox(), wbox = xc => ({ x: xc - r - 2, y: y0 - r - 2, width: 2 * r + 4, height: 2 * r + 4 });
  const obst = [rb, box(S.gauge), box(S.ld), wbox(xa), wbox(xb), box(S.Ba.g), box(S.Fba.g)].filter(o => o && o.width);
  placeLabels([
    { t: S.lBa, at: [xb, y0 + up * (r + 2 + LB)], dir: [0.7, up], r: 18 * K },
    { t: S.lFba, at: [xb + sb * (r + 2 + LF), y0], dir: [sb * 0.5, -1], r: 22 * K },
    { t: S.lia, at: [xa, y0], dir: [-0.7, -0.7], r: r + 14 * K },
    { t: S.lib, at: [xb, y0], dir: [-0.7, -up], r: r + 14 * K },
  ], obst, { x: 4, y: 4, width: w - 8, height: h - 8 });
  for (const e of [S.Fba.g, S.gauge]) e.parentNode.appendChild(e);
  const sgn = v => (v > 0 ? ' ' + tex('\\odot') : v < 0 ? ' ' + tex('\\otimes') : '');
  $('iaval').innerHTML = tex(`${sig(A)}\\ \\mathrm{A}`) + sgn(A);
  $('ibval').innerHTML = tex(`${sig(Bc)}\\ \\mathrm{A}`) + sgn(Bc);
  $('dval').innerHTML = tex(`${sig(d0())}\\ \\mathrm{cm}`);
  $('Bval').innerHTML = tex(`d = ${num(D)}\\ \\mathrm{cm}`);
  $('Fval').innerHTML = `용수철로 잰 ${tex(`\\textcolor{#840025}{F/L = ${num(meas() * 1e3)}\\ \\mathrm{mN/m}}`)}`;
  drawGraph();
}

// 도선 b의 운동(단위 길이당). λ x'' = F(d₀ + x) − k x − c x'
function tick(t) {
  const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
  const w0 = Math.sqrt(KSP / LAM), c = 2 * ZETA * w0 * LAM, before = x;
  for (let j = 0; j < 10; j++) { const a = (Fon(dNow()) - KSP * x - c * vx) / LAM; vx += a * dt / 10; x += vx * dt / 10; }
  if (Math.abs(vx) < 1e-9 && Math.abs(Fon(dNow()) - KSP * x) < 1e-9) vx = 0;
  if (Math.abs(before - x) > 1e-12) draw();
  requestAnimationFrame(tick);
}
requestAnimationFrame(t => { last = t; tick(t); });

for (const id of ['ia', 'ib', 'd']) $(id).addEventListener('input', update);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 점을 찍는다. 잰 F/L = kx는 도선 b가 멈췄을 때의 값이므로 흔들리는 동안은 기다린다.
// 직전 점과 i_a, i_b, d₀가 같으면 건너뛴다(가만히 있으면 점이 쌓이지 않는다).
const still = () => Math.abs(vx) < 1e-4 && Math.abs(Fon(dNow()) - KSP * x) <= 0.01 * Math.abs(Fon(dNow())) + 1e-7;
autoRecord({ every: 0.4, ready: () => (still() ? '' : '도선 b가 멈추면 기록'), take() {
  const last = recs[recs.length - 1];
  if (last && last.ia === ia() && last.ib === ib() && last.d0 === d0()) return false;
  recs.push({ ia: ia(), ib: ib(), d0: d0(), d: dNow(), F: meas() * 1e3 }); if (recs.length > 120) recs.shift(); drawGraph(); return true;
} });
$('reset').addEventListener('click', () => { $('ref').checked = false; for (const key in START) $(key).value = START[key]; recs = []; x = Fon(START.d) / KSP; vx = 0; update(); });
