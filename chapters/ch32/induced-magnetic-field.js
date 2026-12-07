// 32장 "유도 자기장" 시뮬레이션(공용 틀 core/simshell.js). 반지름 R인 원형 평행판 축전기를 일정한 전류 i로 충전한다(교재 그림 32.2.1).
// 재생(▶)이 충전 시작, 멈춤이 충전 멈춤이다. 충전하는 동안에만 판 사이 전기장이 커지고(dE/dt = i/ε0πR²) 변위 전류 i_d = ε0 dΦ_E/dt = i (32.3.1, 32.3.6)가 있다.
// 왼쪽 장면은 축전기 옆모습(도선의 전류 i 화살표, 판의 전하, 판 사이 전기장 E, 고리의 옆모습)이고 오른쪽은 판 사이에서 본 모습이다.
// 판 사이에서 보면 E가 종이 면으로 들어가고(⊗) 중심축을 둘러싼 반지름 r인 고리 위 여덟 점에 유도 자기장 B 화살표가 있다.
// B는 ∮B·ds = μ0 i_d,enc에서 판 안쪽 B = μ0 i_d r/2πR² (32.3.7), 바깥 B = μ0 i_d/2πr (32.3.8)이다(matter.js). 고리나 그래프의 점을 끌면 r이 바뀐다.
// 전기장의 진하기는 판의 전하(충전한 시간)에 비례하고 10 s를 충전하면 멈춘다. 처음으로(↺)는 판의 전하를 0으로 되돌린다.
// 오른쪽 그래프는 B–r 곡선(충전하지 않으면 0)과 판 반지름 R 점선, 지금 고리의 점이다.
import { inducedB, idEnc } from './matter.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, sym, halo, num, clamp, dragger, setSlider, plotFrame, niceUp, it, EFLD, BFLD, CUR, RED } from './scenery.js';

const T_END = 10, RMAX = 0.15;
const $ = id => document.getElementById(id);
const par = () => ({ i: +$('i').value, R: +$('R').value * 1e-3, r: +$('r').value * 1e-3 });
const dragS = dragger($('scene')), dragG = dragger($('graphs'));
let t = 0, S = null, G = null, ck = null;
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
  S.loop = el('circle', { cx: FX, cy: FY, fill: 'none', stroke: '#1a1a1a', 'stroke-width': 2.6 });
  S.loopHit = el('circle', { cx: FX, cy: FY, fill: 'none', stroke: 'transparent', 'stroke-width': 18 });
  S.rline = el('line', { x1: FX, y1: FY, stroke: '#1a1a1a', 'stroke-width': 1.3, 'stroke-dasharray': '4 3' });
  S.rl = halo(sym(el, 'r', { 'font-size': 18 * q, fill: '#1a1a1a', 'text-anchor': 'middle' }));
  S.Bs = Array.from({ length: 8 }, () => bigArrow(k, BFLD, { bw: 6 * K, hl: 13 * K, hw: 16 * K }));
  S.Bl = halo(sym(el, 'B', { 'font-size': 20 * q, fill: BFLD, 'text-anchor': 'middle' }));
  S.grip = el('circle', { r: 8 * K, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 3 });
  const setR = (x, y) => setSlider($('r'), 1e3 * Math.hypot(x - FX, y - FY) / s);
  dragS(S.grip, setR); dragS(S.loopHit, setR);
  build(); draw();
});
stage($('graphs'), k => { G = { k }; buildGraph(); draw(); });

function bmax() { const p = par(); return inducedB(p.i, p.R, p.R); }   // 판 가장자리(r = R)의 B, 곡선의 봉우리
function buildGraph() {
  if (!G) return;
  const k = G.k; k.el('g').parentNode.replaceChildren();
  const yr = [0, niceUp(bmax() * 1e6 * 1.05)];
  const P = plotFrame(k, { x: 0, y: 0, w: k.w, h: k.h, xr: [0, RMAX * 1e3], yr, xname: `${it('r')} (mm)`, yname: `${it('B')} (μT)`, color: BFLD, grid: true });
  Object.assign(G, { P, yr,
    Rline: k.el('line', { stroke: '#1a1a1a', 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, P.g),
    curve: k.el('polyline', { fill: 'none', stroke: BFLD, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, P.g) });
  P.frame();
  G.Rl = halo(sym(k.el, 'R', { 'font-size': 17, fill: '#1a1a1a', 'text-anchor': 'middle' }));
  G.dot = k.el('circle', { r: 8, fill: RED, stroke: '#ffffff', 'stroke-width': 2.5 });
  dragG(G.dot, x => setSlider($('r'), P.vx(x)));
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
  const p = par(), on = charging(), id = on ? p.i : 0, B = inducedB(id, p.R, p.r), Bax = bmax(), { el, set, K, q, xs, ys, s2, gap, FX, FY, s } = S;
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
  set(S.rline, { x2: FX + rr, y2: FY });
  set(S.rl, { x: FX + rr / 2, y: FY - 8 * K }); S.rl.style.display = rr < 22 * K ? 'none' : '';
  set(S.grip, { cx: FX + rr, cy: FY });
  const L = Math.min(50 * K * B / Bax, 0.75 * 2 * Math.PI * rr / 8);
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
    for (let j = 0; j <= 400; j++) { const r = RMAX * j / 400; pts.push(`${P.gx(r * 1e3).toFixed(1)},${P.gy(inducedB(id, p.R, r) * 1e6).toFixed(1)}`); }
    G.curve.setAttribute('points', pts.join(' '));
    k.set(G.Rline, { x1: P.gx(p.R * 1e3), x2: P.gx(p.R * 1e3), y1: P.T, y2: P.B });
    k.set(G.Rl, { x: P.gx(p.R * 1e3), y: P.T - 6 });
    k.set(G.dot, { cx: P.gx(p.r * 1e3), cy: P.gy(B * 1e6) });
  }
  $('idval').innerHTML = tex(`i_d = \\varepsilon_0\\,d\\Phi_E/dt = ${num(id)}\\ \\mathrm{A}`);
  $('ienval').innerHTML = tex(`i_{d,enc} = ${num(idEnc(id, p.R, p.r))}\\ \\mathrm{A}`);
  $('Bval').innerHTML = tex(`\\textcolor{#840025}{B = ${num(B * 1e6)}\\ \\mu\\mathrm{T}}`);
  $('tval').innerHTML = tex(`t = ${num(t)}\\ \\mathrm{s}`);
  $('ival').innerHTML = tex(`${(+$('i').value).toFixed(1)}\\ \\mathrm{A}`);
  $('Rval').innerHTML = tex(`${+$('R').value}\\ \\mathrm{mm}`);
  $('rval').innerHTML = tex(`${+$('r').value}\\ \\mathrm{mm}`);
}

ck = clock({
  step(dt) { t = Math.min(T_END, t + dt); draw(); if (t >= T_END) setTimeout(draw); return t < T_END; },
  reset() { t = 0; draw(); },
  ended: () => t >= T_END,
});
$('play').addEventListener('click', () => setTimeout(draw));   // 멈추면 바로 B = 0으로
$('i').addEventListener('input', () => { buildGraph(); draw(); });
$('R').addEventListener('input', () => { build(); buildGraph(); draw(); });
$('r').addEventListener('input', draw);
draw();
