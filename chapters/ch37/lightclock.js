// 37장 "시간 팽창" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 37.1.5처럼 오른쪽으로 달리는 기차 안에 빛 시계가 있다.
// 광원은 기차 바닥에 있고 거리 D = 1.00 m 위에 거울이 있다. 위 칸은 기차 기준틀이라 빛이 수직으로 한 번 오가고 기차 안 시계 하나가
// 고유 시간 Δt0 = 2D/c (37.1.3)를 잰다. 기차 기준틀에서는 땅(침목)이 속력 v로 왼쪽으로 간다.
// 아래 칸은 역 기준틀이라 기차가 속력 v로 오른쪽으로 가고 빛은 반쪽 경로 L을 비스듬히 두 번 간다. 출발 자리의 역 시계 C1과
// 도착 자리의 역 시계 C2가 Δt = 2L/c (37.1.4) = γΔt0 (37.1.9)를 잰다. 역 기준틀의 기차는 운동 방향으로 1/γ만큼 짧게 그린다 (37.2.1).
// 두 칸은 같은 배율이라 빛은 두 칸에서 같은 화면 속력으로 움직인다. 화면 배율은 역 기준틀의 경로 전체가 칸에 들어가도록 β에 따라 정한다.
// 한 번 오가기가 끝나면 0.8 s 쉬고 되풀이한다. 아래 칸 v 화살표 끝 손잡이를 끌거나 slider로 β를 바꾸면 처음으로 돌아간다.
// (2026-12-08 다시 만듦) 학생이 알아내는 것 하나
//   "움직이는 시계가 한 번 똑딱하는 동안 역의 두 시계는 γ배 긴 시간을 잰다."
// 두 칸의 빛은 식으로 놓지 않고 runClock(relativity.js)으로 실제로 움직인다. 빛은 어느 기준틀에서나 속력 c로 간다는 것만 쓰고
// 거울에 닿고 광원으로 돌아오는 순간을 찾아 역 시계 C1(출발)과 C2(도착)가 찍는다. 시계 값은 빛이 도착한 뒤에 읽기 칸에 나온다.
// 반쪽 경로에 자를 댄 길이 L을 함께 적는다. "기록"은 연속 기록이다. 켜 두면 역 시계가 Δt를 잰 뒤 (β, Δt/Δt0)를 오른쪽 그래프에 찍고 γ = 1/√(1 − β²) (37.1.8) 곡선을 기준선으로 겹친다.
import { runClock, gamma, C } from './relativity.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { clamp, halo, it, text, dragger, setSlider, cardBox, texNum, svgNum, plotFrame, qname, SERIF } from './scenery.js';

const D = 1, CAR = 2.2, WALL = 1.3 / 6.6713, HOLD = 0.8;   // m, 기차 길이(D 단위), 화면 시간(s)/ns(1배속), 끝난 뒤 쉬는 시간(s)
const LIGHT = '#D55E00';
const $ = id => document.getElementById(id);
const beta = () => Number($('beta').value);
const ns = s => s * 1e9;
const clk = t => (t < 0.01 ? '0.00' : svgNum(t));   // 시계 글(유효숫자 셋)
let tau = 0, rest = 0, S = null, G = null, recs = [], done = false;
const cache = new Map();
// 빛 시계를 돌려 잰 값(β마다 한 번). dt0은 기차 안, dt는 역 시계 C1, C2로 잰 값
function lightClock(Dm, b) {
  if (!cache.has(b)) { const r = runClock(Dm, b), r0 = runClock(Dm, 0); cache.set(b, { dt0: r0.dt, dt: r.dt, shift: r.shift, L: r.L }); }
  return cache.get(b);
}   // tau 지금 시각(ns, 두 칸의 각 기준틀 시각), rest 끝난 뒤 쉰 시간(s)
const drag = dragger($('scene'));

function reads() {
  const lc = lightClock(D, beta()), b = beta(), dt0 = ns(lc.dt0), dt = ns(lc.dt);
  const a = done || tau >= dt0, c = done || tau >= dt;
  $('t0val').innerHTML = `기차 시계 ${tex(`\\Delta t_0 = ${a ? texNum(dt0) : '\\ldots'}\\ \\mathrm{ns}`)}`;
  $('tval').innerHTML = `역 시계 ${tex(`\\textcolor{#840025}{\\Delta t = ${c ? texNum(dt) : '\\ldots'}\\ \\mathrm{ns}}`)}`;
  $('gval').innerHTML = tex(`\\Delta t/\\Delta t_0 = ${c ? texNum(lc.dt / lc.dt0) : '\\ldots'}`);
  if (c) done = true;
  $('bval').innerHTML = tex(fmt(b, 2));
}
reads();

stage($('scene'), k => {
  const { el, w, h } = k, q = clamp(Math.min(w / 700, h / 420), 0.8, 1.35);
  const card = cardBox($('scene')), narrow = w < 600;
  el('defs').innerHTML = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfeaf6"/><stop offset="1" stop-color="#f6f9fc"/></linearGradient>
    <linearGradient id="body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9e2ea"/><stop offset="0.5" stop-color="#b8c6d3"/><stop offset="1" stop-color="#8797a6"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f8fc"/><stop offset="1" stop-color="#dfe8f1"/></linearGradient>
    <linearGradient id="mirror" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8c96a0"/><stop offset="0.5" stop-color="#f1f4f7"/><stop offset="1" stop-color="#8c96a0"/></linearGradient>
    <radialGradient id="glow"><stop offset="0" stop-color="#F0E442" stop-opacity="0.9"/><stop offset="1" stop-color="#F0E442" stop-opacity="0"/></radialGradient>
    <radialGradient id="wheel" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#8a9198"/><stop offset="1" stop-color="#3a4046"/></radialGradient>`;
  const top0 = narrow ? card.b + 4 : 0, PH = (h - top0) / 2;
  const P = [0, 1].map(i => {
    const y0 = top0 + i * PH, yR = y0 + PH - 40 * q;   // 레일 높이
    el('rect', { x: 0, y: y0, width: w, height: PH, fill: 'url(#sky)' });
    el('rect', { x: 0, y: yR, width: w, height: y0 + PH - yR, fill: i ? '#cdc7bc' : '#c9c2b2' });
    if (i) el('line', { x1: 0, y1: y0, x2: w, y2: y0, stroke: '#9aa5b0', 'stroke-width': 1.5 });
    const name = halo(el('text', { x: w - 14, y: y0 + 22 * q, 'text-anchor': 'end', 'font-size': 17 * q, 'font-weight': 700, fill: COLOR.ink }));
    name.textContent = i ? '역 기준틀' : '기차 기준틀';
    const ties = el('g'), rails = el('g');
    return { y0, yR, ties, rails, car: el('g'), trail: el('g'), dyn: el('g') };
  });
  S = { el, w, h, q, P, card, narrow, head: 30 * q };
  // 아래 칸 v 화살표와 끝 손잡이, 위 칸 땅의 v 화살표
  S.vArr = bigArrow(k, COLOR.vel, { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  S.vLab = halo(el('text', { 'font-size': 21 * q, 'font-weight': 700, 'font-style': 'italic', 'font-family': SERIF, fill: COLOR.vel, 'text-anchor': 'middle' }));
  S.vLab.textContent = 'v';
  S.gArr = bigArrow(k, COLOR.vel, { bw: 6 * q, hl: 14 * q, hw: 18 * q });
  S.gLab = halo(el('text', { 'font-size': 19 * q, 'font-weight': 700, 'font-style': 'italic', 'font-family': SERIF, fill: COLOR.vel, 'text-anchor': 'middle' }));
  S.gLab.textContent = 'v';
  S.grip = el('circle', { r: 8 * q, fill: '#ffffff', stroke: COLOR.vel, 'stroke-width': 3, style: 'cursor: ew-resize' });
  drag(S.grip, X => setSlider($('beta'), (X - S.gx0) / S.vMax));
  build();
});

// β가 바뀌면 배율과 기차, 시계 자리를 다시 정한다.
function build() {
  if (!S) return;
  const { el, w, q, P } = S, b = beta(), lc = lightClock(D, b), g = lc.dt / lc.dt0;
  const avail = Math.min((P[0].yR - P[0].y0 - S.head - 22 * q) / 1.62, (w - 40 * q) / (lc.shift / D + CAR / g + 0.4));
  const u = Math.max(24, avail);   // D의 화면 길이(px)
  S.u = u; S.lc = lc; S.g = g;
  const wr = 0.09 * u;               // 바퀴 반지름
  for (const [i, p] of P.entries()) {
    p.rails.replaceChildren(); p.car.replaceChildren(); p.trail.replaceChildren(); p.dyn.replaceChildren(); p.ties.replaceChildren();
    el('rect', { x: 0, y: p.yR - 4, width: S.w, height: 5, fill: '#6d6a66' }, p.rails);
    p.yF = p.yR - 2 * wr - 2;        // 기차 바닥
    p.yB = p.yF - 0.14 * u;           // 광원 높이
    p.yM = p.yB - D * u;              // 거울 높이
    p.len = CAR * u / (i ? g : 1);    // 기차 길이(역 기준틀은 수축)
    drawCar(p, wr);
  }
  // 위 칸: 기차가 가운데. 좁은 화면이 아니면 읽기 카드 오른쪽으로 비킨다.
  const pt = P[0];
  pt.x = Math.max(S.w / 2, S.narrow ? 0 : S.card.r + pt.len / 2 + 70 * q);
  // 아래 칸: 출발 자리 x0, 도착 자리 x1
  const pb = P[1];
  pb.x0 = Math.max(20 * q + pb.len / 2, (S.w - lc.shift / D * u) / 2); pb.x1 = pb.x0 + lc.shift / D * u;
  // 위 칸 고정 글: 수직 경로(점선)와 D
  el('line', { x1: pt.x, y1: pt.yB, x2: pt.x, y2: pt.yM, stroke: LIGHT, 'stroke-width': 1.3, 'stroke-dasharray': '5 4', opacity: 0.6 }, pt.trail);
  pt.path = el('polyline', { fill: 'none', stroke: LIGHT, 'stroke-width': 3 * q, 'stroke-linejoin': 'round' }, pt.trail);
  halo(text(el, `${it('D')} = 1.00 m`, { x: pt.x - 12 * q, y: (pt.yB + pt.yM) / 2 + 6 * q, 'text-anchor': 'end', 'font-size': 16 * q, fill: COLOR.ink }, pt.trail));
  // 아래 칸: 비스듬한 경로(점선), 두 반쪽에 L
  const mx = (pb.x0 + pb.x1) / 2;
  el('polyline', { points: `${pb.x0},${pb.yB} ${mx},${pb.yM} ${pb.x1},${pb.yB}`, fill: 'none', stroke: LIGHT, 'stroke-width': 1.3, 'stroke-dasharray': '5 4', opacity: 0.6 }, pb.trail);
  pb.path = el('polyline', { fill: 'none', stroke: LIGHT, 'stroke-width': 3 * q, 'stroke-linejoin': 'round' }, pb.trail);
  const hs = (pb.x1 - pb.x0) / 2, hl = Math.hypot(hs, D * u);
  for (const s of [-1, 1]) {   // 오르는 반쪽은 왼쪽 위, 내리는 반쪽은 오른쪽 위로 비켜 단다
    const cx = (pb.x0 + mx) / 2 + (s > 0 ? hs : 0), cy = (pb.yB + pb.yM) / 2, nx = s * D * u / hl, ny = -hs / hl, off = 16 * q;
    halo(text(el, s < 0 && b > 0.05 ? `${it('L')} = ${fmt(lc.L, 2)} m` : it('L'), { x: cx + nx * off, y: cy + ny * off + 6 * q, 'text-anchor': s < 0 && b > 0.05 ? 'end' : 'middle', 'font-size': 18 * q, 'font-weight': 700, fill: LIGHT }, pb.trail));
  }
  // 역 시계 C1, C2. 둘 사이가 시계 폭보다 좁으면 양옆으로 벌리고 가는 선으로 자리를 잇는다.
  const cw = 92 * q, ch = 24 * q, cy = pb.yR + 8 * q;
  let c1 = pb.x0, c2 = pb.x1;
  if (c2 - c1 < cw + 8 * q) { c1 = mx - cw / 2 - 4 * q; c2 = mx + cw / 2 + 4 * q; }
  c1 = Math.max(c1, cw / 2 + 6 * q); c2 = Math.min(c2, S.w - cw / 2 - 6 * q);
  S.clocks = [[pb.x0, c1, 1], [pb.x1, c2, 2]].map(([at, cx, n]) => {
    el('line', { x1: at, y1: pb.yR + 1, x2: cx, y2: cy, stroke: '#4d4d4d', 'stroke-width': 1.5 }, pb.dyn);
    el('rect', { x: cx - cw / 2, y: cy, width: cw, height: ch, rx: 4, fill: '#20262c', stroke: '#000000', 'stroke-width': 1.2 }, pb.dyn);
    const t = el('text', { x: cx, y: cy + ch * 0.72, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#ffffff', 'font-variant-numeric': 'tabular-nums' }, pb.dyn);
    return { t, n };
  });
  // 기차 안 시계(위 칸) 하나
  const kx = pt.x + 0.5 * u, ky = pt.yF - 0.55 * u;
  el('rect', { x: kx, y: ky, width: 86 * q, height: ch, rx: 4, fill: '#20262c', stroke: '#000000', 'stroke-width': 1.2 }, pt.trail);
  S.tclock = el('text', { x: kx + 43 * q, y: ky + ch * 0.72, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#ffffff' }, pt.trail);
  // 위 칸 땅의 v 화살표(왼쪽)는 레일 아래 오른쪽에 둔다.
  const ga = 40 + 60 * b / 0.99;
  S.gArr.set(S.w - 30 * q, pt.yR + 22 * q, S.w - 30 * q - ga * q, pt.yR + 22 * q);
  S.set ??= (e, a) => { for (const [k, v] of Object.entries(a)) e.setAttribute(k, typeof v === 'number' ? v.toFixed(1) : v); };
  S.set(S.gLab, { x: S.w - 30 * q - ga * q - 16 * q, y: pt.yR + 29 * q });
  S.gArr.g.style.display = S.gLab.style.display = b > 0 ? '' : 'none';
  S.vMax = 110 * q; S.gx0 = 0;
  draw();
}

// 객차 하나. (0, 0)이 바닥 가운데이고 g 묶음을 옮겨 쓴다. 창 안에 빛 시계(광원과 거울)가 보인다.
function drawCar(p, wr) {
  const { el, q } = S, u = S.u, L = p.len, Hc = 1.45 * u, e = (n, a) => el(n, a, p.car);
  e('rect', { x: -L / 2, y: -Hc, width: L, height: Hc, rx: Math.min(10, L / 8), fill: 'url(#body)', stroke: '#4b5966', 'stroke-width': 1.5 });
  e('rect', { x: -L / 2 + 0.06 * L, y: -Hc + 0.1 * u, width: 0.88 * L, height: Hc - 0.22 * u, rx: 4, fill: 'url(#glass)', stroke: '#6d7c89', 'stroke-width': 1 });
  e('rect', { x: -L / 2, y: -0.12 * u, width: L, height: 0.12 * u, fill: '#5d6b78' });
  for (const s of [-1, 1]) e('circle', { cx: s * L * 0.3, cy: 2 + wr, r: wr, fill: 'url(#wheel)', stroke: '#222222', 'stroke-width': 1 });
  // 광원(바닥)과 거울(위)
  e('rect', { x: -0.13 * u, y: -0.14 * u, width: 0.26 * u, height: 0.1 * u, rx: 2, fill: '#3b4249', stroke: '#000000', 'stroke-width': 1 });
  e('rect', { x: -0.22 * u, y: -0.14 * u - D * u - 0.06 * u, width: 0.44 * u, height: 0.06 * u, fill: 'url(#mirror)', stroke: '#4a525a', 'stroke-width': 1 });
  p.photon = el('g', {}, p.dyn);
  el('circle', { r: 16 * q, fill: 'url(#glow)' }, p.photon);
  el('circle', { r: 5.5 * q, fill: '#F0E442', stroke: '#000000', 'stroke-width': 1.2 }, p.photon);
}

function draw() {
  if (!S) return;
  const { P, u, lc, q } = S, b = beta(), dt0 = ns(lc.dt0), dt = ns(lc.dt), set = S.set;
  // 위 칸
  const pt = P[0], f0 = Math.min(tau, dt0) / dt0, yUp = f => (f < 0.5 ? 2 * f : 2 * (1 - f)) * D * u;
  set(pt.car, { transform: `translate(${pt.x.toFixed(1)},${pt.yF.toFixed(1)})` });
  set(pt.photon, { transform: `translate(${pt.x.toFixed(1)},${(pt.yB - yUp(f0)).toFixed(1)})` });
  pt.path.setAttribute('points', f0 <= 0.5 ? `${pt.x},${pt.yB} ${pt.x},${pt.yB - yUp(f0)}` : `${pt.x},${pt.yB} ${pt.x},${pt.yM} ${pt.x},${pt.yB - yUp(f0)}`);
  S.tclock.innerHTML = `${clk(Math.min(tau, dt0))} ns`;
  // 위 칸 침목은 기차 기준틀에서 왼쪽으로 간다(빛과 같은 배율, c = 0.300 m/ns).
  pt.ties.replaceChildren();
  const gap = 0.45 * u, shift = (b * C * 1e-9 * tau / D * u) % gap;
  for (let x = -shift; x < S.w + gap; x += gap) S.el('rect', { x: x, y: pt.yR, width: 0.16 * u, height: 7 * q, fill: '#7a5b3e' }, pt.ties);
  // 아래 칸
  const pb = P[1], f = Math.min(tau, dt) / dt, xs = pb.x0 + (pb.x1 - pb.x0) * f, mx = (pb.x0 + pb.x1) / 2;
  set(pb.car, { transform: `translate(${xs.toFixed(1)},${pb.yF.toFixed(1)})` });
  set(pb.photon, { transform: `translate(${xs.toFixed(1)},${(pb.yB - yUp(f)).toFixed(1)})` });
  pb.path.setAttribute('points', f <= 0.5 ? `${pb.x0},${pb.yB} ${xs},${pb.yB - yUp(f)}` : `${pb.x0},${pb.yB} ${mx},${pb.yM} ${xs},${pb.yB - yUp(f)}`);
  pb.ties.replaceChildren();
  for (let x = 0; x < S.w; x += 0.45 * u) S.el('rect', { x, y: pb.yR, width: 0.16 * u, height: 5 * q, fill: '#7a5b3e' }, pb.ties);
  for (const c of S.clocks) c.t.innerHTML = `C<tspan baseline-shift="sub" font-size="0.7em">${c.n}</tspan>  ${clk(Math.min(tau, dt))} ns`;
  // v 화살표는 객차 지붕 위
  const ay = pb.yF - 1.45 * u - 14 * q, al = S.vMax * b;
  S.gx0 = xs;
  S.vArr.set(xs, ay, xs + al, ay);
  set(S.vLab, { x: xs + al + 16 * q, y: ay + 7 * q });
  set(S.grip, { cx: xs + al, cy: ay });
  reads();
  drawGraph();
}

// 기록 그래프. 가로 β, 세로 Δt/Δt0, γ 곡선(37.1.8)
stage($('graphs'), k => {
  const { el, w, h } = k;
  const P = plotFrame(k, { x: 0, y: 30, w, h: h - 30, xr: [0, 1], yr: [0, 8], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yticks: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    xname: qname('β'), yname: `${qname('Δt')}/${qname('Δt')}<tspan baseline-shift="sub" font-size="0.7em">0</tspan>` });
  const pts = [];
  for (let i = 0; i <= 400; i++) { const b = 0.995 * i / 400; pts.push(`${P.gx(b).toFixed(1)},${P.gy(Math.min(9, gamma(b))).toFixed(1)}`); }
  const refG = el('g', {}, P.g), refL = el('g');
  el('polyline', { points: pts.join(' '), fill: 'none', stroke: COLOR.vel, 'stroke-width': 2.5 }, refG);
  G = { k, P, refG, refL, dots: el('g', {}, P.g), now: el('circle', { r: 7, fill: 'none', stroke: LIGHT, 'stroke-width': 2.5 }, P.g) };
  P.frame();
  const lg = (x, y, mark, txt, p) => { mark(x, y, p); text(el, txt, { x: x + 16, y: y + 5, 'font-size': 14, fill: COLOR.ink }, p); };
  lg(P.L + 18, P.T + 20, (x, y, p) => el('line', { x1: x - 10, x2: x + 10, y1: y, y2: y, stroke: COLOR.vel, 'stroke-width': 2.5 }, p), `${it('γ')} = 1/√(1 − ${it('β')}²) (37.1.8)`, refL);
  lg(P.L + 18, P.T + 44, (x, y) => el('circle', { cx: x, cy: y, r: 5, fill: COLOR.ink }), '기록');
  lg(P.L + 18, P.T + 68, (x, y) => el('circle', { cx: x, cy: y, r: 7, fill: 'none', stroke: LIGHT, 'stroke-width': 2.5 }), '지금 잰 값');
  drawGraph();
});
function drawGraph() {
  if (!G) return;
  const { k, P } = G, lc = S?.lc;
  for (const g of [G.refG, G.refL]) g.style.display = $('ref').checked ? '' : 'none';
  G.dots.replaceChildren();
  for (const r of recs) k.el('circle', { cx: P.gx(r.b), cy: P.gy(r.r), r: 5, fill: COLOR.ink, stroke: '#ffffff', 'stroke-width': 1 }, G.dots);
  G.now.style.display = done && lc ? '' : 'none';
  if (done && lc) k.set(G.now, { cx: P.gx(beta()), cy: P.gy(lc.dt / lc.dt0) });
}

function reset() { tau = 0; rest = 0; done = false; draw(); }
const ck = clock({
  step(dt) {
    const end = ns(S?.lc.dt ?? 0);
    if (tau >= end) { rest += dt; if (rest >= HOLD) { tau = 0; rest = 0; } }
    else tau = Math.min(end, tau + dt / WALL);
    draw();
  },
  reset() { recs = []; $('beta').value = 0.6; $('ref').checked = false; build(); reset(); },
});
$('beta').addEventListener('input', () => { tau = 0; rest = 0; done = false; build(); });
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 잰 점을 찍는다. 이미 찍은 β는 건너뛴다(같은 β에서는 값이 같다).
autoRecord({ clock: ck, every: 0.4, ready: () => (done && S?.lc ? '' : '빛이 광원에 돌아오면 기록'), take() {
  const lc = S.lc, b = beta();
  if (recs.some(r => r.b === b)) return false;
  recs.push({ b, r: lc.dt / lc.dt0 }); if (recs.length > 120) recs.shift(); drawGraph(); return true;
} });
reset();
