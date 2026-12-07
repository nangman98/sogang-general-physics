// 22장 "전기장 속의 쌍극자" 시뮬레이션(계산 efield.js, 장면 도우미 view.js). 오른쪽 방향 균일한 전기장 E 속에 가운데 축으로 끼운 강체 쌍극자.
// +q는 E 방향 힘 F, −q는 반대 방향 −F를 받아 알짜힘은 0이고 토크 τ = p × E (22.7.3)가 p를 E 쪽으로 돌린다. 크기는 τ = pE sinθ (22.7.2).
// θ는 p와 E 사이 각(0–180°)이다. 처음 각은 slider나 +q 끌기로 정하고 재생하면 쌍극자가 θ = 0 둘레에서 진자처럼 흔들린다(마찰 없음, 멈추지 않는다).
// 회전 운동 I φ'' = −pE sin φ의 관성 모멘트 I는 기본값(p = 6.2×10⁻³⁰ C·m, E = 1.5×10⁴ N/C)에서 작은 흔들림 한 번이 화면 2.5 s가 되게 잡았다.
// 그래서 pE가 크면 빨리, 작으면 천천히 흔들린다. 오른쪽 그래프는 U = −pE cosθ (22.7.7)와 지금 상태의 점이다.
// 굽은 진한 빨강 화살표는 토크가 돌리는 방향이고 휜 각은 |sinθ|에 비례한다. F 화살표 길이는 E에 비례한다.
import { torque, energyU, swingStep } from './efield.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { num, halo, sym, ballDefs, ball, grip, curvedArrow, placeLabels, readoutBox, scaleOf, EFLD, FORCE, BLUE, CRIMSON, INK, SERIF } from './view.js';

const START = { th: 60, E: 1.5, p: 6.2 }, W0 = 2 * Math.PI / 2.5, I = 6.2e-30 * 1.5e4 / (W0 * W0);
const $ = id => document.getElementById(id);
const val = id => Number($(id).value);
const pE = () => val('p') * 1e-30 * val('E') * 1e4;
let phi = START.th * Math.PI / 180, om = 0, S = null, G = null;   // phi: +x축(E 방향)에서 반시계로 잰 p의 각(rad)
const thetaOf = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));   // 0–π

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K);
  ballDefs($('scene'), 'c22');
  el('defs').innerHTML = `<linearGradient id="bg22t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f5"/><stop offset="1" stop-color="#f8fafb"/></linearGradient>
    <linearGradient id="rod22t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafafa"/><stop offset="0.5" stop-color="#cfcfcf"/><stop offset="1" stop-color="#9c9c9c"/></linearGradient>
    <radialGradient id="pin22t" cx="0.35" cy="0.35" r="0.8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#6d747b"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg22t)' });
  const rb = readoutBox($('scene'));
  const C = [w / 2 + Math.min(40 * q, w * 0.05), (Math.max(rb.y + rb.height, 0) + h) / 2];
  const HL = Math.min(w * 0.24, (h - rb.height) * 0.36, 150 * q);   // 중심에서 전하까지
  S = { k, q, C, HL, R: 17 * q, Fmax: Math.min(w * 0.2, 120 * q) };
  // 전기력선(오른쪽 방향)
  S.lines = el('g');
  const gap = 46 * q;
  for (let y = gap / 2; y < h; y += gap) {
    el('line', { x1: 0, y1: y, x2: w, y2: y, stroke: EFLD, 'stroke-width': 1.5, 'stroke-opacity': 0.55 }, S.lines);
    for (let x = ((y / gap) % 2) * 60 * q + 50 * q; x < w; x += 120 * q) el('path', { d: `M${x + 6 * q},${y} L${x - 5 * q},${y - 5 * q} L${x - 5 * q},${y + 5 * q} Z`, fill: EFLD, 'fill-opacity': 0.7 }, S.lines);
  }
  S.nE = sym(k, EFLD, 'E', { size: 24 * q });
  // 기준선과 각
  S.ref = el('line', { x1: C[0], y1: C[1], x2: C[0] + HL * 1.25, y2: C[1], stroke: '#555555', 'stroke-width': 1.3, 'stroke-dasharray': '6 5' });
  S.arc = el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.4 });
  S.nth = halo(el('text', { 'font-size': 20 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); S.nth.textContent = 'θ';
  S.tau = curvedArrow(k, CRIMSON, { bw: 4 * q, hl: 14 * q, hw: 16 * q });
  S.ntau = sym(k, CRIMSON, 'τ', { size: 22 * q });
  S.body = el('g');
  S.rod = el('rect', { x: -HL, y: -4 * q, width: 2 * HL, height: 8 * q, rx: 4 * q, fill: 'url(#rod22t)', stroke: '#7a7a7a', 'stroke-width': 1 }, S.body);
  S.bm = el('g'); S.bp = el('g');   // 구슬은 돌리지 않고 옮기기만 해 +, − 표시가 늘 바로 선다
  ball(k, S.bm, -1, S.R, 'c22'); ball(k, S.bp, 1, S.R, 'c22');
  el('circle', { cx: C[0], cy: C[1], r: 6 * q, fill: 'url(#pin22t)', stroke: '#3e444a', 'stroke-width': 1.2 });
  S.p = bigArrow(k, BLUE, { bw: 6 * q, hl: 15 * q, hw: 18 * q });
  S.Fp = bigArrow(k, FORCE, { bw: 7 * q, hl: 16 * q, hw: 20 * q }); S.Fm = bigArrow(k, FORCE, { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  S.nFp = sym(k, FORCE, 'F', { size: 21 * q }); S.nFm = sym(k, FORCE, 'F', { size: 21 * q, pre: '−' });
  S.np = sym(k, BLUE, 'p', { size: 21 * q });
  const qn = s => { const t = halo(el('text', { 'font-size': 18 * q, 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); t.innerHTML = `${s}<tspan font-style="italic">q</tspan>`; return t; };
  S.nqp = qn('+'); S.nqm = qn('−');
  // +q를 끌면 처음 각을 정한다(멈추고 1° 단위)
  S.grip = grip(k, INK, { name: '+q, 끌어서 처음 각 θ를 정함', K: q, ring: false, body: S.bp,
    move: (X, Y) => setAngle(Math.round(Math.atan2(C[1] - Y, X - C[0]) * 180 / Math.PI)),
    key: (dx, dy) => setAngle(Math.round(phi * 180 / Math.PI) + (dx || dy)) });
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k;
  const L = 70, R = w - 24, T = 30, B = h - 46;
  G = { k, L, R, T, B, gx: th => L + (R - L) * th / 180 };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const small = { 'font-size': 13, fill: '#555555' };
  for (let a = 0; a <= 180; a += 30) {
    el('line', { x1: G.gx(a), y1: B, x2: G.gx(a), y2: B + 5, stroke: INK });
    el('text', { x: G.gx(a), y: B + 19, 'text-anchor': 'middle', ...small }).textContent = `${a}`;
  }
  el('text', { x: R, y: B + 38, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">θ</tspan> (°)';
  el('text', { x: L, y: T - 10, 'font-size': 16 }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">U</tspan> (10<tspan dy="-6" font-size="11">−25</tspan><tspan dy="6"> J)</tspan>';
  G.ticks = el('g'); G.zero = el('line', { x1: L, x2: R, stroke: '#d0d0d0' });
  G.curve = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 2.5 });
  G.drop = el('line', { stroke: '#8a8a8a', 'stroke-dasharray': '4 4' });
  G.dot = el('circle', { r: 6, fill: CRIMSON, stroke: '#ffffff', 'stroke-width': 1.5 });
  G.key = '';
  drawGraph();
});

function setAngle(deg) {
  ck.stop();
  deg = Math.max(-180, Math.min(180, deg));
  phi = deg * Math.PI / 180; om = 0;
  $('th').value = Math.abs(deg);
  draw();
}

function drawGraph() {
  if (!G) return;
  const { k, L, R, T, B, gx } = G, a = pE() * 1e25;
  const top = a > 0 ? [0.5, 1, 2, 2.5, 5, 10].find(v => v >= a - 1e-9) : 1;
  const gy = u => B - (B - T) * (u + top * 1.1) / (2.2 * top);
  if (G.key !== `${a}`) {
    G.key = `${a}`;
    G.ticks.replaceChildren();
    const st = top / 2;
    for (let u = -top; u <= top + 1e-9; u += st) {
      k.el('line', { x1: L - 5, y1: gy(u), x2: L, y2: gy(u), stroke: INK }, G.ticks);
      k.el('text', { x: L - 9, y: gy(u) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#555555' }, G.ticks).textContent = String(+u.toFixed(2)).replace('-', '−');
    }
    k.set(G.zero, { y1: gy(0), y2: gy(0) });
    const pts = [];
    for (let i = 0; i <= 180; i++) pts.push(`${gx(i).toFixed(1)},${gy(-a * Math.cos(i * Math.PI / 180)).toFixed(1)}`);
    G.curve.setAttribute('points', pts.join(' '));
  }
  const th = thetaOf(phi) * 180 / Math.PI, U = -a * Math.cos(thetaOf(phi));
  k.set(G.dot, { cx: gx(th), cy: gy(U) });
  k.set(G.drop, { x1: gx(th), x2: gx(th), y1: gy(U), y2: B });
}

function draw() {
  if (!S) return;
  const { k, q, C, HL, R, Fmax } = S, c = Math.cos(phi), s = Math.sin(phi), th = thetaOf(phi), Ev = val('E');
  k.set(S.body, { transform: `translate(${C[0].toFixed(1)},${C[1].toFixed(1)}) rotate(${(-phi * 180 / Math.PI).toFixed(2)})` });
  const Pp = [C[0] + HL * c, C[1] - HL * s], Pm = [C[0] - HL * c, C[1] + HL * s];
  S.grip.at(...Pp);
  k.set(S.bp, { transform: `translate(${Pp[0].toFixed(1)},${Pp[1].toFixed(1)})` }); k.set(S.bm, { transform: `translate(${Pm[0].toFixed(1)},${Pm[1].toFixed(1)})` });
  S.lines.style.display = Ev > 0 ? '' : 'none'; S.nE.style.display = Ev > 0 ? '' : 'none';
  // p는 중심에서 +q 쪽으로(막대 위에 겹쳐 그린다)
  const pl = HL * 0.62, pt = [C[0] + pl * c, C[1] - pl * s];
  S.p.set(C[0] + 9 * q * c, C[1] - 9 * q * s, ...pt);
  // 힘(E 방향과 반대)
  const Fl = Fmax * Ev / 3;
  S.Fp.set(Pp[0] + R + 2, Pp[1], Pp[0] + R + 2 + Fl, Pp[1]); S.Fm.set(Pm[0] - R - 2, Pm[1], Pm[0] - R - 2 - Fl, Pm[1]);
  const fOn = Fl > 4;
  if (!fOn) { S.Fp.g.style.display = 'none'; S.Fm.g.style.display = 'none'; }
  S.nFp.style.display = fOn ? '' : 'none'; S.nFm.style.display = fOn ? '' : 'none';
  // θ 호(+x에서 p까지)
  const ar = 44 * q, show = th > 8 * Math.PI / 180;   // 아주 작은 각은 호와 이름을 그리지 않는다
  if (show) {
    const e = [C[0] + ar * c, C[1] - ar * s];
    k.set(S.arc, { d: `M${C[0] + ar},${C[1]} A${ar},${ar} 0 0 ${s > 0 ? 0 : 1} ${e[0].toFixed(1)},${e[1].toFixed(1)}` });
  }
  S.arc.style.display = show ? '' : 'none'; S.nth.style.display = show ? '' : 'none';
  // τ 방향(굽은 화살표). φ > 0이면 시계 방향
  // 호는 막대에서 조금 떨어진 곳부터 돌리는 쪽으로 75°·|sinθ|만큼
  const tm = Math.abs(Math.sin(th)), ext = 75 * tm * Math.PI / 180, rr = HL * 0.74, dir = s > 0 ? -1 : 1, a0 = phi + dir * 0.14;
  const tauOn = Ev > 0 && tm > 0.05, at = a => [C[0] + rr * Math.cos(a), C[1] - rr * Math.sin(a)];
  S.tau.set(tauOn ? Array.from({ length: 31 }, (_, i) => at(a0 + dir * ext * i / 30)) : []);
  S.ntau.style.display = tauOn ? '' : 'none';
  // 이름
  const obst = [readoutBox($('scene')), { x: C[0] - 8 * q, y: C[1] - 8 * q, width: 16 * q, height: 16 * q }];
  for (const P of [Pp, Pm]) obst.push({ x: P[0] - R, y: P[1] - R, width: 2 * R, height: 2 * R });
  for (let i = 1; i < 8; i++) { const f = i / 8 * 2 - 1; obst.push({ x: C[0] + f * HL * c - 6 * q, y: C[1] - f * HL * s - 6 * q, width: 12 * q, height: 12 * q }); }
  if (fOn) obst.push({ x: Pp[0] + R, y: Pp[1] - 10 * q, width: Fl + 4, height: 20 * q }, { x: Pm[0] - R - Fl - 4, y: Pm[1] - 10 * q, width: Fl + 4, height: 20 * q });
  const tauEnd = tauOn ? at(a0 + dir * ext) : C;
  const mid = phi / 2;
  placeLabels([
    { t: S.nE, at: [k.w - 30 * q, S.C[1] + (k.h - S.C[1]) * 0.6], dir: [0, -1], r: 2 },
    { t: S.nFp, at: [Pp[0] + R + Fl, Pp[1]], dir: [0.3, -1], r: 16 * q },
    { t: S.nFm, at: [Pm[0] - R - Fl, Pm[1]], dir: [-0.3, 1], r: 16 * q },
    { t: S.nqp, at: Pp, dir: [-s || 0.01, -c].map(v => v * (s >= 0 ? 1 : -1)), r: R + 14 * q },
    { t: S.nqm, at: Pm, dir: [s || 0.01, c].map(v => v * (s >= 0 ? 1 : -1)), r: R + 14 * q },
    { t: S.np, at: pt, dir: [-s, -c].map(v => v * (s >= 0 ? 1 : -1)), r: 16 * q },
    { t: S.nth, at: [C[0] + (ar + 14 * q) * Math.cos(mid), C[1] - (ar + 14 * q) * Math.sin(mid)], dir: [Math.cos(mid), -Math.sin(mid)], r: 8 * q },
    { t: S.ntau, at: tauEnd, dir: [tauEnd[0] - C[0], tauEnd[1] - C[1]], r: 16 * q },
  ], obst, { x: 4, y: 4, width: k.w - 8, height: k.h - 8 });
  drawGraph();
  texts();
}

function texts() {
  const th = thetaOf(phi), a = pE();
  $('thval').innerHTML = tex(`${num(val('th'))}^\\circ`);
  $('Eval').innerHTML = tex(`${num(val('E') * 1e4)}\\ \\mathrm{N/C}`);
  $('pval').innerHTML = tex(`${num(val('p') * 1e-30)}\\ \\mathrm{C\\cdot m}`);
  $('thread').innerHTML = tex(`\\theta = ${num(th * 180 / Math.PI)}^\\circ`);
  $('tauread').innerHTML = tex(`\\textcolor{#840025}{\\tau = pE\\sin\\theta = ${num(torque(val('p') * 1e-30, val('E') * 1e4, th))}\\ \\mathrm{N\\cdot m}}`);
  $('Uread').innerHTML = tex(`U = -pE\\cos\\theta = ${num(energyU(val('p') * 1e-30, val('E') * 1e4, th))}\\ \\mathrm{J}`);
}

function reset() { phi = val('th') * Math.PI / 180; om = 0; draw(); }
const ck = clock({
  step(dt) {
    const w2 = pE() / I, n = Math.max(1, Math.ceil(dt / 0.004));
    for (let i = 0; i < n; i++) [phi, om] = swingStep([phi, om], w2, dt / n);
    draw();
    return true;
  },
  reset,
});
$('th').addEventListener('input', () => { ck.stop(); reset(); });
for (const id of ['E', 'p']) $(id).addEventListener('input', draw);
