// 32장 "상자성" 시뮬레이션(공용 틀 core/simshell.js). 두 자극 사이에 놓은 상자성 시료 속 원자 36개의 자기 쌍극자 모멘트 μ(파랑 화살표)와
// 외부 자기장 B_ext(분홍 선, 위쪽), 시료 옆 온도계다. 쌍극자는 3차원으로 놓이고 화면에는 종이 면에 비친 모습을 그린다(종이 면을 향하면 짧다).
// 쌍극자 방향은 온도 T에서 무작위로 흔들리며(메트로폴리스 걸음, 받아들일 확률 e^(xΔcosθ), x = μB_ext/kT) B_ext 쪽으로 늘어선다.
// 화면의 M/M_max는 쌍극자 방향이 연속인 모형의 평균 L(x) = coth x − 1/x (matter.js)이고 B_ext/T가 작으면 퀴리 법칙 M = C B_ext/T (32.7.2)다.
// μ = 2.00 × 10⁻²³ J/T, k = 1.38 × 10⁻²³ J/K로 C = M_max μ/3k = 0.483 M_max K/T다.
// 오른쪽 그래프는 자기화 곡선 M/M_max(B_ext/T)와 퀴리 법칙 직선(점선), 포화값 1, 지금 점이다. 점을 끌면 B_ext가 바뀐다(T는 그대로).
// 재생하면 쌍극자가 흔들리고 처음으로(↺)는 쌍극자를 처음 놓은 자리로 되돌린다.
import { magnetization, curieOverMmax, sampleCos, KB } from './matter.js';
import { tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { paints, sym, sub, halo, num, clamp, dragger, setSlider, plotFrame, it, BFLD, VOLT, RED } from './scenery.js';

const MU = 2e-23, XMAX = 5, NC = 6, NR = 6;
const $ = id => document.getElementById(id);
const par = () => ({ B: +$('B').value, T: +$('T').value });
const xOf = p => MU * p.B / (KB * p.T);
const dragG = dragger($('graphs'));
let S = null, G = null, seed = 12345;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
// 쌍극자 방향(단위 벡터). y가 B_ext 쪽(위)이다.
let dip = [];
function scatter() { dip = Array.from({ length: NC * NR }, () => { const u = 2 * rnd() - 1, f = 2 * Math.PI * rnd(), s = Math.sqrt(1 - u * u); return [s * Math.cos(f), u, s * Math.sin(f)]; }); }
function settle() { const x = xOf(par()); dip = dip.map(() => { const u = sampleCos(x, rnd()), f = 2 * Math.PI * rnd(), s = Math.sqrt(Math.max(0, 1 - u * u)); return [s * Math.cos(f), u, s * Math.sin(f)]; }); }
scatter(); settle();

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 560), 0.85, 1.6), q = Math.sqrt(K);
  paints(el, `
    <linearGradient id="pole" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9b2bc"/><stop offset="0.5" stop-color="#6c7680"/><stop offset="1" stop-color="#4a525b"/></linearGradient>
    <linearGradient id="crystal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f1fb"/><stop offset="1" stop-color="#dcd6ea"/></linearGradient>
    <radialGradient id="atom" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#9aa5b1"/></radialGradient>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardR = card.offsetLeft + card.offsetWidth, cardB = card.offsetTop + card.offsetHeight;
  // 자극(위 S, 아래 N), 그 사이 시료, 오른쪽 온도계. 좁은 화면에서는 카드 오른쪽 대신 카드 아래에 둔다
  const narrow = cardR > 0.45 * w;
  const X0 = narrow ? 14 * K : Math.max(cardR + 30 * K, 0.22 * w), X1 = w - 96 * K, ph = 34 * K, Y0 = narrow ? cardB + 10 * K : 14 * K, Y1 = h - 14 * K;
  for (const [y, name] of [[Y0, 'S'], [Y1 - ph, 'N']]) {
    el('rect', { x: X0, y, width: X1 - X0, height: ph, rx: 5, fill: 'url(#pole)', stroke: '#2f363d', 'stroke-width': 1.5 });
    el('text', { x: X0 + 16 * K, y: y + ph / 2 + 7 * q, 'font-size': 20 * q, 'font-weight': 700, fill: '#ffffff' }).textContent = name;
  }
  const sx0 = X0 + 34 * K, sx1 = X1 - 34 * K, sy0 = Y0 + ph + 26 * K, sy1 = Y1 - ph - 26 * K;
  S = { el, set: k.set, K, q, w, h, X0, X1, Y0, Y1, ph, sx0, sx1, sy0, sy1 };
  S.field = el('g');
  el('rect', { x: sx0, y: sy0, width: sx1 - sx0, height: sy1 - sy0, rx: 6, fill: 'url(#crystal)', stroke: '#6b6386', 'stroke-width': 1.5, opacity: 0.95 });
  S.Bl = halo(sym(el, sub('B', 'ext'), { x: X1 - 6 * K, y: Y0 + ph + 20 * K, 'font-size': 19 * q, fill: BFLD, 'text-anchor': 'end' }));
  // 원자와 쌍극자 화살표 자리
  const cw = (sx1 - sx0) / NC, chh = (sy1 - sy0) / NR;
  S.cells = [];
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const cx = sx0 + cw * (c + 0.5), cy = sy0 + chh * (r + 0.5);
    el('circle', { cx, cy, r: Math.min(cw, chh) * 0.16, fill: 'url(#atom)', stroke: '#5f6b77', 'stroke-width': 1 });
    S.cells.push({ cx, cy, L: Math.min(cw, chh) * 0.44, a: el('polygon', { fill: VOLT, stroke: '#ffffff', 'stroke-width': 1 }) });
  }
  // 온도계(눈금 1, 10, 100, 300 K, 로그 눈금)
  const tx = w - 46 * K, ty0 = sy0, ty1 = sy1 - 18 * K, tw = 12 * K;
  el('rect', { x: tx - tw / 2, y: ty0, width: tw, height: ty1 - ty0 + 6 * K, rx: tw / 2, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 1.3 });
  el('circle', { cx: tx, cy: ty1 + 12 * K, r: 13 * K, fill: '#E69F00', stroke: '#1a1a1a', 'stroke-width': 1.3 });
  S.thermo = { tx, ty0, ty1, tw, fill: el('rect', { x: tx - tw / 2 + 3 * K, width: tw - 6 * K, rx: 2, fill: '#E69F00', stroke: '#1a1a1a', 'stroke-width': 0.8 }) };
  for (const T of [1, 10, 100]) {
    const y = ty1 - (ty1 - ty0 - 6 * K) * Math.log10(T) / Math.log10(300);
    el('line', { x1: tx + tw / 2, x2: tx + tw / 2 + 6 * K, y1: y, y2: y, stroke: '#1a1a1a' });
    el('text', { x: tx + tw / 2 + 8 * K, y: y + 4, 'font-size': 11 * q, fill: '#555555' }).textContent = `${T} K`;
  }
  halo(sym(el, 'T', { x: tx, y: ty0 - 8 * K, 'font-size': 18 * q, fill: '#1a1a1a', 'text-anchor': 'middle' }));
  drawField(); draw();
});
stage($('graphs'), k => {
  const P = plotFrame(k, { x: 0, y: 0, w: k.w, h: k.h, xr: [0, XMAX], yr: [0, 1.1], yticks: [0, 0.25, 0.5, 0.75, 1], xname: `${it('B')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">ext</tspan>/${it('T')} (T/K)`, yname: `${it('M')}/${it('M')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">max</tspan>`, color: VOLT, grid: true });
  const el = k.el, c = curieOverMmax(MU), pts = [];
  for (let j = 0; j <= 300; j++) { const x = XMAX * j / 300; pts.push(`${P.gx(x).toFixed(1)},${P.gy(magnetization(MU, x, 1)).toFixed(1)}`); }
  el('line', { x1: P.L, x2: P.R, y1: P.gy(1), y2: P.gy(1), stroke: '#1a1a1a', 'stroke-width': 1.3, 'stroke-dasharray': '2 4' }, P.g);
  el('line', { x1: P.gx(0), y1: P.gy(0), x2: P.gx(1.1 / c), y2: P.gy(1.1), stroke: '#1a1a1a', 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }, P.g);
  el('polyline', { points: pts.join(' '), fill: 'none', stroke: VOLT, 'stroke-width': 2.8 }, P.g);
  P.frame();
  halo(el('text', { x: P.gx(1.6), y: P.gy(0.86), 'font-size': 14, fill: '#1a1a1a' })).textContent = '퀴리 법칙';
  halo(el('text', { x: P.R - 6, y: P.gy(1) - 7, 'font-size': 14, fill: '#1a1a1a', 'text-anchor': 'end' })).textContent = '포화';
  G = { k, P, guide: el('path', { fill: 'none', stroke: RED, 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }), dot: el('circle', { r: 8, fill: RED, stroke: '#ffffff', 'stroke-width': 2.5 }) };
  dragG(G.dot, x => setSlider($('B'), clamp(P.vx(x), 0, XMAX) * par().T));
  draw();
});

// 외부 자기장 선. 세기에 비례해 진해지고 B_ext = 0이면 없다.
function drawField() {
  if (!S) return;
  const p = par(), { el, K, X0, X1, Y0, Y1, ph } = S, g = S.field;
  g.replaceChildren();
  S.Bl.style.display = p.B > 0 ? '' : 'none';
  if (p.B <= 0) return;
  const n = 7, op = (0.25 + 0.75 * p.B / 5).toFixed(2), y0 = Y0 + ph, y1 = Y1 - ph;
  for (let j = 0; j < n; j++) {
    const x = X0 + (X1 - X0) * (j + 0.5) / n;
    el('line', { x1: x, y1: y1, x2: x, y2: y0, stroke: BFLD, 'stroke-width': 2.2, opacity: op }, g);
    for (const yy of [y0 + 14 * K, y1 - 4 * K]) el('path', { d: `M${x},${yy - 8 * K} l${-5 * K},${9 * K} h${10 * K} z`, fill: BFLD, opacity: op }, g);
  }
}

function draw() {
  if (!S) return;
  const p = par(), m = magnetization(MU, p.B, p.T), { set, K, thermo } = S;
  // 쌍극자 화살표(종이 면에 비친 모습). 몸통 폭과 머리 크기는 칸 크기에 비례
  S.cells.forEach((c, j) => {
    const [vx, vy, vz] = dip[j], L = c.L * (0.85 + 0.15 * vz), ex = vx * L, ey = -vy * L, len = Math.hypot(ex, ey);
    if (len < 2) { c.a.setAttribute('points', ''); return; }
    const ux = ex / len, uy = ey / len, nx = -uy, ny = ux, b = 2.2 * K, hw = 5.5 * K, hl = Math.min(8 * K, 0.5 * len);
    const x1 = c.cx - ex, y1 = c.cy - ey, x2 = c.cx + ex, y2 = c.cy + ey;
    const P = [[x1 + nx * b, y1 + ny * b], [x2 - ux * hl + nx * b, y2 - uy * hl + ny * b], [x2 - ux * hl + nx * hw, y2 - uy * hl + ny * hw], [x2, y2],
      [x2 - ux * hl - nx * hw, y2 - uy * hl - ny * hw], [x2 - ux * hl - nx * b, y2 - uy * hl - ny * b], [x1 - nx * b, y1 - ny * b]];
    c.a.setAttribute('points', P.map(([a, d]) => `${a.toFixed(1)},${d.toFixed(1)}`).join(' '));
  });
  const fT = Math.log10(p.T) / Math.log10(300), top = thermo.ty1 - (thermo.ty1 - thermo.ty0 - 6 * K) * fT;
  set(thermo.fill, { y: top, height: thermo.ty1 + 6 * K - top });
  if (G) {
    const { P, k } = G, xv = p.B / p.T, cx = P.gx(Math.min(xv, XMAX)), cy = P.gy(m);
    k.set(G.dot, { cx, cy });
    G.guide.setAttribute('d', `M${P.L},${cy} H${cx} V${P.B}`);
  }
  $('xval').innerHTML = tex(`B_{ext}/T = ${num(p.B / p.T)}\\ \\mathrm{T/K}`);
  $('Mval').innerHTML = tex(`\\textcolor{#840025}{M/M_{max} = ${num(m)}}`);
  $('Bval').innerHTML = tex(`${p.B.toFixed(2)}\\ \\mathrm{T}`);
  $('Tval').innerHTML = tex(`${p.T}\\ \\mathrm{K}`);
}

// 메트로폴리스 걸음. 한 프레임에 쌍극자마다 몇 번 작은 회전을 시도한다. 흔들림 폭은 온도가 높을수록 크다.
function jiggle(dt) {
  const x = xOf(par()), tries = Math.max(1, Math.round(dt * 60 * 3)), amp = 0.25 + 0.35 * Math.log10(par().T) / Math.log10(300);
  for (const d of dip) for (let n = 0; n < tries; n++) {
    let [a, b, c] = d;
    const r1 = (2 * rnd() - 1) * amp, r2 = (2 * rnd() - 1) * amp, r3 = (2 * rnd() - 1) * amp;
    let na = a + r2 * c - r3 * b, nb = b + r3 * a - r1 * c, nc = c + r1 * b - r2 * a;   // 작은 회전(근사) 뒤 길이 1로
    const l = Math.hypot(na, nb, nc); na /= l; nb /= l; nc /= l;
    if (nb >= b || rnd() < Math.exp(x * (nb - b))) { d[0] = na; d[1] = nb; d[2] = nc; }
  }
}
const ck = clock({ step(dt) { jiggle(dt); draw(); return true; }, reset() { seed = 12345; scatter(); settle(); draw(); } });
// 멈춘 채로 값을 바꾸면 쌍극자를 새 값의 고른 상태로 다시 놓는다(재생 중이면 흔들리며 따라간다).
$('B').addEventListener('input', () => { if (!ck.running) settle(); drawField(); draw(); });
$('T').addEventListener('input', () => { if (!ck.running) settle(); draw(); });
draw();
