// 32장 "유도 자기장" 시뮬레이션(공용 틀 core/simshell.js, 2026-12-08 고침). 학생이 알아내는 것 하나
//   "판 사이 자기장은 고리가 감싼 변위 전류에 비례해 판 안에서는 r에 비례하고 밖에서는 1/r로 준다. 전기장이 변할 때만 생긴다."
// 반지름 R인 원형 평행판 축전기를 일정한 전류 i로 충전한다(교재 그림 32.2.1). 재생(▶)이 충전 시작, 멈춤이 충전 멈춤이고 10 s를 충전하면 멈춘다.
// 판의 전하 q가 쌓이면서 판 사이 전기장 E = q/ε0πR²가 커진다. 왼쪽은 옆모습(도선의 전류, 판의 전하, 판 사이 전기장), 오른쪽은 판 사이에서 본 모습이다.
// 판 사이에서 본 쪽의 자기장 측정기를 아무 곳으로나 끌면 중심축에서의 거리 r가 정해지고, 측정기를 지나는 반지름 r 원(점선)이 앙페르–맥스웰 고리다.
// 측정기는 그 고리를 지나는 전기 선속 Φ_E = E·π(min(r, R))²의 한 프레임 동안 변화량에서 B = μ0ε0(ΔΦ_E/Δt)/2πr (32.3.5)를 잰다.
// 충전을 멈추면 Φ_E가 변하지 않아 0을 가리킨다. 고리 위 여덟 화살표는 잰 B다(대칭이라 고리 위 어디서나 같다).
// "기록"은 연속 기록이다. 켜 두면 충전하는 동안 0.4 s마다 (r, 잰 B)를 오른쪽 그래프에 찍고 직전 점과 같으면 건너뛴다. 기록을 켜면 충전도 시작한다. 판 안쪽 B = μ0 i_d r/2πR² (32.3.7), 바깥 B = μ0 i_d/2πr (32.3.8) 곡선은 체크로 켜는 점선 기준선이다(처음에는 꺼 둠).
// i, R이 지금과 같은 점은 채우고 다른 점은 속을 비운다. ↺는 slider를 처음 값으로 돌리고 판의 전하와 기록을 지운다.
// 측정기 손잡이는 판 가장자리 쪽에서 중심을 향해 눕혀 칸 밖으로 나가지 않게 한다. 잰 값은 읽기 칸의 B 한 곳에만 둔다(고리 점선과 겹치던 측정기 옆 글을 뺐다, 2026-12-09).
import { inducedB, fluxE, bFromRate, EPS0 } from './matter.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, sym, halo, num, numText, clamp, dragger, setSlider, plotFrame, niceUp, it, EFLD, BFLD, CUR, RED } from './scenery.js';
import { legend } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const T_END = 10, RMAX = 0.15, START = { i: '2', R: '60', r: '40' };
const $ = id => document.getElementById(id);
const par = () => ({ i: +$('i').value, R: +$('R').value * 1e-3, r: +$('r').value * 1e-3 });
const dragS = dragger($('scene'));
let t = 0, S = null, G = null, ck = null, rate = 0, recs = [], ang = Math.PI / 8;
// 측정기가 잰 B(T). 충전하는 동안 지난 프레임의 ΔΦ_E/Δt로 계산한다
const Bmeas = () => (charging() ? bFromRate(rate, par().r) : 0);
const phiE = fluxE;
const charging = () => !!ck?.running;

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 560), 0.85, 1.6), q = Math.sqrt(K);
  paints(el, `<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#eef1f4"/></pattern>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;
  // 옆모습(왼쪽, 카드 아래)
  const x0 = 14 * K, x1 = 0.44 * w, y0 = cardB + 14 * K, y1 = h - 14 * K, ys = (y0 + y1) / 2, xs = (x0 + x1) / 2, s2 = (ys - y0 - 8 * K) / RMAX;
  el('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, rx: 10, fill: '#ffffff', stroke: '#d6dbe0' });
  el('line', { x1: x0 + 6, y1: ys, x2: x1 - 6, y2: ys, stroke: '#b0b0b0', 'stroke-dasharray': '6 4 2 4' });
  S = { el, set: k.set, K, q, w, h, x0, x1, ys, xs, s2, gap: 44 * K, side: el('g'), sideDyn: el('g') };
  S.Ia = [bigArrow(k, CUR, { bw: 6 * K, hl: 14 * K, hw: 17 * K }), bigArrow(k, CUR, { bw: 6 * K, hl: 14 * K, hw: 17 * K })];
  S.Ial = halo(sym(el, 'i', { 'font-size': 19 * q, fill: CUR, 'text-anchor': 'middle' }));
  S.loopSide = el('ellipse', { fill: 'none', stroke: '#1a1a1a', 'stroke-width': 2 });
  // 판 사이에서 본 모습(오른쪽)
  const FX = (x1 + w) / 2 + 4 * K, FY = h / 2 + 4 * K, rho = Math.min((w - x1) / 2 - 12 * K, h / 2 - 14 * K), s = rho / RMAX;
  Object.assign(S, { FX, FY, s });
  el('rect', { x: x1 + 12 * K, y: 14 * K, width: w - x1 - 26 * K, height: h - 28 * K, rx: 10, fill: '#ffffff', stroke: '#d6dbe0' });
  S.face = el('g'); S.faceDyn = el('g');
  S.loop = el('circle', { cx: FX, cy: FY, fill: 'none', stroke: '#1a1a1a', 'stroke-width': 1.6, 'stroke-dasharray': '6 5' });
  S.loopHit = el('circle', { cx: FX, cy: FY, fill: 'none', stroke: 'transparent', 'stroke-width': 18 });
  S.rline = el('line', { x1: FX, y1: FY, stroke: '#1a1a1a', 'stroke-width': 1.3, 'stroke-dasharray': '4 3' });
  S.rl = halo(sym(el, 'r', { 'font-size': 18 * q, fill: '#1a1a1a', 'text-anchor': 'middle' }));
  S.Bs = Array.from({ length: 8 }, () => bigArrow(k, BFLD, { bw: 6 * K, hl: 13 * K, hw: 16 * K }));
  S.Bl = halo(sym(el, 'B', { 'font-size': 20 * q, fill: BFLD, 'text-anchor': 'middle' }));
  // 자기장 측정기(유리 머리와 손잡이 막대). 가운데 십자가 재는 점
  const MR = 13 * K;
  S.grip = el('g');
  S.handle = el('rect', { x: -MR * 0.28, y: MR * 0.9, width: MR * 0.56, height: MR * 2.2, rx: MR * 0.28, fill: '#4a5058', stroke: '#1a1a1a', transform: 'rotate(-40)' }, S.grip);
  S.MR = MR;
  el('circle', { r: MR, fill: '#c9ced4', stroke: '#1a1a1a', 'stroke-width': 1.2 }, S.grip);
  el('circle', { r: MR * 0.72, fill: '#f4f7fa', 'fill-opacity': 0.85, stroke: '#55595e' }, S.grip);
  el('path', { d: `M${-MR * 0.6},0 H${MR * 0.6} M0,${-MR * 0.6} V${MR * 0.6}`, stroke: '#1a1a1a', 'stroke-width': 1.1 }, S.grip);
  S.grip.setAttribute('aria-label', '자기장 측정기, 끌어서 옮김');
  const setR = (x, y) => { ang = Math.atan2(y - FY, x - FX); const r = 1e3 * Math.hypot(x - FX, y - FY) / s; if (Math.abs(r - +$('r').value) < 0.5) draw(); setSlider($('r'), r); };
  dragS(S.grip, setR); dragS(S.loopHit, setR);
  build(); draw();
});
stage($('graphs'), k => { G = { k }; buildGraph(); draw(); });

function bmax() { const p = par(); return inducedB(p.i, p.R, p.R); }   // 판 가장자리(r = R)의 B, 곡선의 봉우리
function buildGraph() {
  if (!G) return;
  const k = G.k; k.el('g').parentNode.replaceChildren();
  const yr = [0, niceUp(Math.max(bmax() * 1e6, ...recs.map(r => r.B)) * 1.05)];
  const P = plotFrame(k, { x: 0, y: 0, w: k.w, h: k.h, xr: [0, RMAX * 1e3], yr, xname: `${it('r')} (mm)`, yname: `${it('B')} (μT)`, color: BFLD, grid: true });
  Object.assign(G, { P, yr,
    Rline: k.el('line', { stroke: '#1a1a1a', 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, P.g),
    ref: $('ref').checked,
    curve: k.el('polyline', { fill: 'none', stroke: BFLD, 'stroke-width': 2.2, 'stroke-dasharray': '7 5', 'stroke-linejoin': 'round' }, P.g),
    dots: k.el('g', {}, P.g) });
  P.frame();
  legend(k, P.R - 240, P.T + 8, [{ dot: true, color: '#1a1a1a', text: '기록' }, { dot: true, hollow: true, color: RED, text: '지금 측정기' }], { width: 228 });
  if (G.ref) legend(k, P.R - 240, P.T + 60, [{ color: BFLD, dash: '7 5', text: '식 (32.3.7), (32.3.8)' }], { width: 228 });
  else G.curve.style.display = 'none';
  G.Rl = halo(sym(k.el, 'R', { 'font-size': 17, fill: '#1a1a1a', 'text-anchor': 'middle' }));
  G.dot = k.el('circle', { r: 7, fill: 'none', stroke: RED, 'stroke-width': 2.6 });
}

// 판 크기에 따라 바뀌는 것(옆모습의 판과 도선, 판 사이에서 본 판)
function build() {
  if (!S) return;
  const p = par(), { el, K, q, x0, x1, ys, xs, s2, gap, FX, FY, s } = S;
  S.side.replaceChildren(); S.face.replaceChildren();
  const ph = p.R * s2, th = 7 * K;
  // 도선과 판(옆모습). 왼쪽 판이 +q, 오른쪽 판이 −q가 된다
  for (const [xa, xb] of [[x0 + 2, xs - gap / 2 - th], [xs + gap / 2 + th, x1 - 2]]) {
    el('line', { x1: xa, y1: ys, x2: xb, y2: ys, stroke: '#5b3a1e', 'stroke-width': 5 * K }, S.side);
    el('line', { x1: xa, y1: ys, x2: xb, y2: ys, stroke: '#d08a4e', 'stroke-width': 2.4 * K }, S.side);
  }
  for (const sg of [-1, 1]) el('rect', { x: xs + sg * gap / 2 - (sg < 0 ? th : 0), y: ys - ph, width: th, height: 2 * ph, rx: 2, fill: 'url(#plate)', stroke: '#4d5864', 'stroke-width': 1.2 }, S.side);
  // 판 사이에서 본 원판
  el('circle', { cx: FX, cy: FY, r: p.R * s, fill: 'url(#genBody)', stroke: '#4d5864', 'stroke-width': 1.5 }, S.face);
  const a = 0.78 * Math.PI;
  halo(sym(el, 'R', { x: FX + (p.R * s + 12 * K) * Math.cos(a), y: FY + (p.R * s + 12 * K) * Math.sin(a) + 6, 'font-size': 18 * q, fill: '#1a1a1a', 'text-anchor': 'middle' }, S.face), 3);
  S.xgrid = [];
  const st = Math.max(20 * K, p.R * s / 3);
  for (let gx = -p.R * s; gx <= p.R * s; gx += st) for (let gy = -p.R * s; gy <= p.R * s; gy += st) if (Math.hypot(gx, gy) < p.R * s - 8 * K) S.xgrid.push([FX + gx, FY + gy]);
}

function draw() {
  if (!S) return;
  const p = par(), on = charging(), id = on ? p.i : 0, B = Bmeas(), Bax = bmax(), { el, set, K, q, xs, ys, s2, gap, FX, FY, s } = S;
  const fq = clamp(t / T_END, 0, 1), op = (0.1 + 0.9 * fq).toFixed(2);
  S.sideDyn.replaceChildren(); S.faceDyn.replaceChildren();
  // 옆모습. 판의 전하(판마다 최대 6개), 판 사이 전기장선(왼쪽 → 오른쪽), 전류 화살표
  const ph = p.R * s2, n = Math.round(6 * fq), rq = 5 * q;
  for (let j = 0; j < n; j++) {
    const yy = ys - ph + 2 * ph * (j + 0.5) / 6 + (6 - n) * ph / 6;
    for (const [xx, sg] of [[xs - gap / 2 - 7 * K - rq - 2, 1], [xs + gap / 2 + 7 * K + rq + 2, -1]]) {
      el('circle', { cx: xx, cy: yy, r: rq, fill: sg > 0 ? 'url(#qpos)' : 'url(#qneg)', stroke: '#1a1a1a', 'stroke-width': 0.9 }, S.sideDyn);
      el('path', { d: sg > 0 ? `M${xx - 3 * q},${yy} h${6 * q} M${xx},${yy - 3 * q} v${6 * q}` : `M${xx - 3 * q},${yy} h${6 * q}`, stroke: '#1a1a1a', 'stroke-width': 1.2 }, S.sideDyn);
    }
  }
  const m = Math.max(2, Math.round(2 * ph / (14 * K)));
  for (let j = 0; j < m; j++) {
    const yy = ys - ph + 2 * ph * (j + 0.5) / m;
    el('line', { x1: xs - gap / 2 + 2, y1: yy, x2: xs + gap / 2 - 2, y2: yy, stroke: EFLD, 'stroke-width': 1.8, opacity: op }, S.sideDyn);
    el('path', { d: `M${xs + 6 * K},${yy} l${-8 * K},${-4 * K} v${8 * K} z`, fill: EFLD, opacity: op }, S.sideDyn);
  }
  const wl = Math.min(0.3 * (xs - S.x0), 70 * K) * (on ? 1 : 0), xa = (S.x0 + xs - gap / 2) / 2, xb = (xs + gap / 2 + S.x1) / 2;
  S.Ia[0].set(xa - wl / 2, ys - 18 * K, xa + wl / 2, ys - 18 * K);
  S.Ia[1].set(xb - wl / 2, ys - 18 * K, xb + wl / 2, ys - 18 * K);
  set(S.Ial, { x: xa, y: ys - 32 * K }); S.Ial.style.display = on ? '' : 'none';
  set(S.loopSide, { cx: xs, cy: ys, rx: 6 * K, ry: Math.max(0.5, p.r * s2) });
  // 판 사이에서 본 모습. 들어가는 E(⊗), 고리, 고리 위 B(시계 방향)
  for (const [x, y] of S.xgrid) {
    el('circle', { cx: x, cy: y, r: 6 * q, fill: '#ffffff', stroke: EFLD, 'stroke-width': 1.8, opacity: op }, S.faceDyn);
    el('path', { d: `M${x - 4 * q},${y - 4 * q} L${x + 4 * q},${y + 4 * q} M${x + 4 * q},${y - 4 * q} L${x - 4 * q},${y + 4 * q}`, stroke: EFLD, 'stroke-width': 1.8, opacity: op }, S.faceDyn);
  }
  const rr = p.r * s;
  for (const c of [S.loop, S.loopHit]) set(c, { r: Math.max(0.5, rr) });
  set(S.rline, { x2: FX + rr * Math.cos(ang), y2: FY + rr * Math.sin(ang) });
  set(S.rl, { x: FX + rr / 2 * Math.cos(ang) + 10 * K * Math.sin(ang), y: FY + rr / 2 * Math.sin(ang) - 10 * K * Math.cos(ang) + 5 }); S.rl.style.display = rr < 22 * K ? 'none' : '';
  const gx = FX + rr * Math.cos(ang), gy = FY + rr * Math.sin(ang);
  S.grip.setAttribute('transform', `translate(${gx.toFixed(1)},${gy.toFixed(1)})`);
  // 손잡이. 가운데 근처에서는 오른쪽 아래로, 바깥에서는 중심 쪽으로 눕힌다(손잡이 막대는 +y 방향으로 그려져 있다)
  S.handle.setAttribute('transform', `rotate(${rr > 3 * S.MR ? (ang * 180 / Math.PI + 90).toFixed(1) : -40})`);
  const L = Math.min(50 * K * B / Bax, 0.75 * 2 * Math.PI * rr / 8);   // 잰 B
  S.Bs.forEach((A, j) => {
    const a = Math.PI / 8 + j * Math.PI / 4, px = FX + rr * Math.cos(a), py = FY + rr * Math.sin(a), tx = -Math.sin(a), ty = Math.cos(a);   // 화면 각 증가 = 시계 방향
    A.set(px - tx * L / 2, py - ty * L / 2, px + tx * L / 2, py + ty * L / 2);
  });
  const ab = -Math.PI / 2 - Math.PI / 8;   // B 이름은 위쪽 화살표 바깥
  set(S.Bl, { x: FX + (rr + 22 * K) * Math.cos(ab), y: FY + (rr + 22 * K) * Math.sin(ab) + 4 });
  S.Bl.style.display = L > 6 && rr > 10 ? '' : 'none';
  // 그래프
  if (G?.P) {
    const { P, k } = G, pts = [];
    for (let j = 0; j <= 400; j++) { const r = RMAX * j / 400; pts.push(`${P.gx(r * 1e3).toFixed(1)},${P.gy(inducedB(p.i, p.R, r) * 1e6).toFixed(1)}`); }
    G.dots.replaceChildren();
    for (const d of recs) k.el('circle', { cx: P.gx(d.r), cy: P.gy(d.B), r: 5, fill: d.i === p.i && d.R === p.R * 1e3 ? '#1a1a1a' : '#ffffff', stroke: '#1a1a1a', 'stroke-width': 1.4 }, G.dots);
    G.curve.setAttribute('points', pts.join(' '));
    k.set(G.Rline, { x1: P.gx(p.R * 1e3), x2: P.gx(p.R * 1e3), y1: P.T, y2: P.B });
    k.set(G.Rl, { x: P.gx(p.R * 1e3), y: P.T - 6 });
    k.set(G.dot, { cx: P.gx(p.r * 1e3), cy: P.gy(B * 1e6) });
  }
  $('ienval').innerHTML = tex(`\\varepsilon_0\\,d\\Phi_E/dt = ${num(on ? EPS0 * rate : 0)}\\ \\mathrm{A}`);
  $('Bval').innerHTML = tex(`\\textcolor{#840025}{B = ${num(B * 1e6)}\\ \\mu\\mathrm{T}}`);
  $('tval').innerHTML = tex(`t = ${num(t)}\\ \\mathrm{s}`);
  $('ival').innerHTML = tex(`${(+$('i').value).toFixed(1)}\\ \\mathrm{A}`);
  $('Rval').innerHTML = tex(`${+$('R').value}\\ \\mathrm{mm}`);
  $('rval').innerHTML = tex(`${+$('r').value}\\ \\mathrm{mm}`);
}

ck = clock({
  step(dt) {
    const p = par(), t0 = t;
    t = Math.min(T_END, t + dt);
    // 측정기 고리를 지나는 전기 선속의 변화율(충전 전류 i로 판의 전하가 i·Δt 늘어난다)
    if (t > t0) rate = (phiE(p.i * t, p.R, p.r) - phiE(p.i * t0, p.R, p.r)) / (t - t0);
    draw(); if (t >= T_END) setTimeout(draw); return t < T_END;
  },
  reset() { for (const id in START) $(id).value = START[id]; $('ref').checked = false; t = 0; rate = 0; recs = []; build(); buildGraph(); draw(); },
  ended: () => t >= T_END,
});
$('play').addEventListener('click', () => setTimeout(draw));   // 멈추면 바로 B = 0으로
$('i').addEventListener('input', () => { buildGraph(); draw(); });
$('ref').addEventListener('change', () => { buildGraph(); draw(); });
$('R').addEventListener('input', () => { build(); buildGraph(); draw(); });
// 측정기를 옮기면 새 고리의 선속 변화율로 다시 잰다
$('r').addEventListener('input', () => { const p = par(); rate = t > 0 ? (phiE(p.i * t, p.R, p.r) - phiE(p.i * Math.max(0, t - 0.016), p.R, p.r)) / Math.min(t, 0.016) : 0; draw(); });
// 기록을 켜 두면 충전하는 동안 0.4 s마다 측정기 값을 찍는다. 직전 점과 r, i, R가 같고 B가 백만분의 1 안에서 같으면 건너뛴다
// (프레임마다 차분으로 잰 B의 끝자리 흔들림은 같은 값으로 본다. 가만히 있으면 점이 쌓이지 않는다).
// 기록을 켜면 충전을 시작한다. 10 s 충전이 끝난 뒤에는 ▶ 없이 다시 시작하지 않는다(▶는 처음으로 돌리며 기록을 지운다).
autoRecord({ every: 0.4, ready: () => (charging() ? '' : t >= T_END ? '충전이 끝남' : '충전하는 동안 기록'),
  clock: { get running() { return ck.running || t >= T_END; }, start: () => { ck.start(); setTimeout(draw); } }, take() {
  const p = par(), r = { r: p.r * 1e3, B: Bmeas() * 1e6, i: p.i, R: p.R * 1e3 }, last = recs[recs.length - 1];
  if (last && last.r === r.r && last.i === r.i && last.R === r.R && Math.abs(last.B - r.B) <= 1e-6 * Math.abs(r.B)) return false;
  recs.push(r); if (recs.length > 80) recs.shift();
  if (r.B > G.yr[1]) buildGraph();
  draw(); return true;
} });
draw();
