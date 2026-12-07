// 28장 "자기 쌍극자 모멘트" 시뮬레이션(공용 틀 core/simshell.js, 장면 도우미 view.js, 계산 magnet.js).
// 비스듬히 본 자석의 두 극 사이에 +x 방향의 균일한 자기장 B가 있고 세로(z) 축에 한 변 √A인 정사각형 코일(감은 수 N, 전류 i)이 걸려 있다(교재 그림 28.7.1, 28.7.2).
// 코일 면의 법선이 x축과 이루는 각을 α라 하면 쌍극자 모멘트 μ = NiA (28.8.1, 초록 화살표)는 법선 방향이고 μ와 B 사이 각이 θ다.
// 세로 변 1, 3이 받는 힘(주황) F = NiaB는 늘 y 방향의 짝힘이라 축 둘레 토크 τ = μ × B (28.8.3, 검정 화살표, 크기 μB sin θ)를 만든다.
// 가로 변 2, 4가 받는 힘은 축과 나란하고 서로 비긴다. 힘 화살표는 변 1의 힘이 0.07 m이고 나머지는 그 비율이다. μ 화살표는 0.11 m, τ 화살표는 τ = μB일 때 0.08 m다.
// 재생하면 코일이 I α̈ = τ_z (관성 모멘트 I = 5.00×10⁻³ kg·m², 마찰 없음)로 움직여 θ = 0을 중심으로 끝없이 흔들린다.
// "반 바퀴마다 전류 뒤집기"를 켜면 sin α의 부호가 바뀔 때마다 전류를 뒤집어 토크가 늘 같은 방향이라 코일이 한 방향으로 점점 빨리 돈다.
// 이때는 각속도가 60 rad/s를 넘으면 멈추고 다시 재생하면 처음 각에서 시작한다. 코일을 옆으로 끌면 돌릴 수 있다(멈춤 상태에서). 빈 곳을 끌면 시점이 돈다.
// 오른쪽 그래프는 θ(0–180°)에 따른 τ = μB sin θ (28.8.2)와 U = −μB cos θ (28.8.4)이고 점이 지금 θ다. 읽기 칸은 μ, τ(빨간 식), U다.
import { dipoleMoment, dipoleTorque, dipoleEnergy, sigTex } from './magnet.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, nice, stepOf, minus } from '../../core/simshell.js';
import { camera, orbit, scaleOf, sym, place, block, arrow3, ptsAttr, halo, rad, deg, declutter, readoutRect, BFLD, FORCE, INK } from './view.js';

const INERTIA = 5e-3, GAP = 0.15, FACE = 0.11, Z0 = -0.16, WMAX = 60, MU = COLOR.water;
const $ = id => document.getElementById(id);
const N = () => Number($('N').value), I = () => Number($('i').value), A = () => Number($('A').value) * 1e-4, B = () => Number($('B').value), flip = () => $('flip').checked;
const cam = camera({ yaw: 20, pitch: 18 });
let S = null, G = null, al = rad(60), w = 0, sgn = 1;   // α (rad), 각속도, 전류 부호(뒤집기)

const mu = () => dipoleMoment(N(), I(), A());
const theta = () => Math.round(deg(Math.acos(Math.max(-1, Math.min(1, sgn * Math.cos(al))))) * 1e6) / 1e6;   // μ = sgn·μ n과 B 사이 각
const tauZ = () => -sgn * mu() * B() * Math.sin(al);

fill();
stage($('scene'), k => {
  const { el, w: W, h } = k, K = scaleOf(W, h), q = Math.sqrt(K);
  el('defs').innerHTML = `<linearGradient id="bg28d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f6"/><stop offset="1" stop-color="#fafbfd"/></linearGradient>`;
  const bg = el('rect', { x: 0, y: 0, width: W, height: h, fill: 'url(#bg28d)' });
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = W < 700, top = narrow ? rb.bottom - box.top + 4 : 0;
  Object.assign(cam, { s: Math.min(W / 0.7, (h - top - 10) / 0.46), cx: W * (narrow ? 0.5 : 0.6), cy: top + (h - top) * 0.6 });
  const Ar = { bw: 6 * q, hl: 14 * q, hw: 17 * q };
  S = { k, el, K, q, back: el('g'), coil: el('g'), front: el('g'),
    F: [0, 1, 2, 3].map(() => bigArrow(k, FORCE, { bw: 5 * q, hl: 12 * q, hw: 15 * q })), mu: bigArrow(k, MU, Ar), B: bigArrow(k, BFLD, Ar), tau: bigArrow(k, '#000000', Ar), labels: el('g') };
  S.lF = [1, 2, 3, 4].map(j => sym(el, FORCE, 'F', String(j), 18 * q, S.labels));
  S.lmu = sym(el, MU, 'μ', '', 21 * q, S.labels); S.lB = sym(el, BFLD, 'B', '', 21 * q, S.labels); S.ltau = sym(el, '#000000', 'τ', '', 21 * q, S.labels); S.lth = sym(el, INK, 'θ', '', 18 * q, S.labels);
  // 코일 끌기(투명한 넓은 다각형)
  S.grab = el('polygon', { fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: ew-resize' });
  let id = null, x0 = 0, a0 = 0;
  S.grab.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); ck.stop(); id = ev.pointerId; x0 = ev.clientX; a0 = al; S.grab.setPointerCapture(id); });
  S.grab.addEventListener('pointermove', ev => {
    if (ev.pointerId !== id) return;
    al = a0 + (ev.clientX - x0) * 0.012; w = 0; sgn = flip() ? (Math.sin(al) < 0 ? -1 : 1) : 1;
    $('th').value = Math.round(theta()); draw();
  });
  for (const e of ['pointerup', 'pointercancel']) S.grab.addEventListener(e, () => { id = null; });
  orbit(bg, cam, draw, { pitchMin: -30, pitchMax: 85 });
  draw();
});

stage($('graphs'), k => { G = { k }; buildGraphs(); draw(); });

// θ에 따른 τ, U 두 칸. 세로축은 ±μB를 담는 1·2·5 값.
function buildGraphs() {
  if (!G) return;
  const { k } = G, { w: W, h } = k, layer = G.layer ?? (G.layer = k.el('g'));
  layer.replaceChildren();
  const el = (n, a = {}, p = layer) => k.el(n, a, p);
  const L = 66, R = W - 24, top = 30, bot = h - 46, gap = 40, ph = (bot - top - gap) / 2, m = Math.max(mu() * B(), 1e-9), top1 = nice(m, 1e-6);
  const gx = t => L + (R - L) * t / 180;
  const it = s => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">${s}</tspan>`;
  const panels = [{ key: 'tau', name: `${it('τ')} (N·m)`, color: COLOR.c, f: t => dipoleTorque(mu(), B(), t) }, { key: 'U', name: `${it('U')} (J)`, color: MU, f: t => dipoleEnergy(mu(), B(), t) }];
  panels.forEach((p, j) => {
    p.T = top + j * (ph + gap); p.B = p.T + ph;
    p.gy = v => p.B - (p.B - p.T) * (v + 1.08 * top1) / (2.16 * top1);
    el('rect', { x: L, y: p.T, width: R - L, height: ph, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
    const st = stepOf(-top1, top1);
    for (let v = -top1; v <= top1 * (1 + 1e-9); v += st) {
      el('line', { x1: L - 5, y1: p.gy(v), x2: L, y2: p.gy(v), stroke: INK });
      el('text', { x: L - 9, y: p.gy(v) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#555555' }).textContent = minus(+v.toPrecision(6));
    }
    el('line', { x1: L, x2: R, y1: p.gy(0), y2: p.gy(0), stroke: '#d0d0d0' });
    el('text', { x: L, y: p.T - 9, 'font-size': 16, fill: p.color }).innerHTML = p.name;
    el('polyline', { points: Array.from({ length: 91 }, (_, i) => `${gx(2 * i).toFixed(1)},${p.gy(p.f(2 * i)).toFixed(1)}`).join(' '), fill: 'none', stroke: p.color, 'stroke-width': 2.5 });
    p.dot = el('circle', { r: 6, fill: p.color, stroke: '#ffffff', 'stroke-width': 2 });
    p.cur = el('line', { y1: p.T, y2: p.B, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' });
  });
  const Bt = panels[1].B;
  for (let t = 0; t <= 180; t += 30) {
    el('line', { x1: gx(t), y1: Bt, x2: gx(t), y2: Bt + 5, stroke: INK });
    el('text', { x: gx(t), y: Bt + 19, 'text-anchor': 'middle', 'font-size': 13, fill: '#555555' }).textContent = String(t);
  }
  el('text', { x: R, y: Bt + 38, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = `${it('θ')} (°)`;
  Object.assign(G, { gx, panels });
}

function fill() {
  const t = theta();
  $('muval').innerHTML = tex(`\\mu = NiA = ${sigTex(mu())}\\ \\mathrm{A\\cdot m^2}`);
  $('tauval').innerHTML = tex(`\\textcolor{#840025}{\\tau = \\mu B\\sin\\theta = ${sigTex(dipoleTorque(mu(), B(), t))}\\ \\mathrm{N\\cdot m}}`);
  $('Uval').innerHTML = tex(`U = -\\mu B\\cos\\theta = ${sigTex(dipoleEnergy(mu(), B(), t))}\\ \\mathrm{J}`);
  $('Nv').innerHTML = tex(String(N()));
  $('iv').innerHTML = tex(`${sigTex(I())}\\ \\mathrm{A}`);
  $('Av').innerHTML = tex(`${sigTex(A())}\\ \\mathrm{m^2}`);
  $('Bv').innerHTML = tex(`${sigTex(B())}\\ \\mathrm{T}`);
  $('thv').innerHTML = tex(`${$('th').value}^\\circ`);
}

function draw() {
  fill();
  if (G?.panels) for (const p of G.panels) { const t = theta(); p.dot.setAttribute('cx', G.gx(t)); p.dot.setAttribute('cy', p.gy(p.f(t))); p.cur.setAttribute('x1', G.gx(t)); p.cur.setAttribute('x2', G.gx(t)); }
  if (!S) return;
  const { el, q } = S, p = cam.p, s = Math.sqrt(A()), h = s / 2;
  for (const g of [S.back, S.coil, S.front]) g.replaceChildren();
  // 받침과 자석 극
  el('polygon', { points: ptsAttr([[-0.28, -0.15, Z0], [0.28, -0.15, Z0], [0.28, 0.15, Z0], [-0.28, 0.15, Z0]].map(p)), fill: '#d8b98c', stroke: '#8a6a3e', 'stroke-width': 1.2 }, S.back);
  const poles = [-1, 1].map(sg => ({ sg, d: p([sg * (GAP + 0.07), 0, 0])[2] })).sort((a, b) => b.d - a.d);
  const pole = (sg, g) => block(el, g, cam, sg < 0 ? [-GAP - 0.09, -GAP] : [GAP, GAP + 0.09], [-FACE, FACE], [Z0, FACE], { face: sg < 0 ? '#c9b4bd' : '#b3bcc6', label: sg < 0 ? 'N' : 'S', size: 24 * q });
  pole(poles[0].sg, S.back);
  if (B() > 0) for (const [y, z] of [[-0.08, -0.08], [0.08, -0.08], [-0.08, 0.08], [0.08, 0.08]]) {
    const a = p([-GAP, y, z]), b = p([GAP, y, z]);
    el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: BFLD, 'stroke-width': 1.5, 'stroke-opacity': 0.5 }, S.back);
  }
  // 축(세로 쇠막대)
  const ax0 = p([0, 0, Z0]), ax1 = p([0, 0, h + 0.09]);
  el('line', { x1: ax0[0], y1: ax0[1], x2: ax1[0], y2: ax1[1], stroke: '#4b5258', 'stroke-width': 5 * q, 'stroke-linecap': 'round' }, S.coil);
  el('line', { x1: ax0[0], y1: ax0[1], x2: ax1[0], y2: ax1[1], stroke: '#c9d0d6', 'stroke-width': 2 * q, 'stroke-linecap': 'round' }, S.coil);
  // 전류 뒤집기를 켜면 축 아래에 정류자(코일과 함께 도는 갈라진 고리 두 쪽)와 고정된 솔 두 개를 그린다.
  if (flip()) {
    const zc = -h - 0.035, rc = 0.028;
    for (const k of [0, 1]) {
      const a0 = al + Math.PI / 2 + k * Math.PI + 0.25, a1 = a0 + Math.PI - 0.5;
      for (const z of [zc - 0.012, zc + 0.012]) el('polyline', { points: ptsAttr(Array.from({ length: 13 }, (_, j) => p([rc * Math.cos(a0 + (a1 - a0) * j / 12), rc * Math.sin(a0 + (a1 - a0) * j / 12), z]))), fill: 'none', stroke: '#8a5a2b', 'stroke-width': 4 * q, 'stroke-linecap': 'round' }, S.coil);
    }
    for (const sx of [-1, 1]) { const A1 = p([sx * (rc + 0.004), 0, zc]), A2 = p([sx * (rc + 0.03), 0, zc]); el('line', { x1: A1[0], y1: A1[1], x2: A2[0], y2: A2[1], stroke: '#2d3640', 'stroke-width': 7 * q, 'stroke-linecap': 'square' }, S.coil); }
  }
  // 코일(감은 수만큼 겹친 고리, 많으면 6줄)과 변 번호
  const n = [Math.cos(al), Math.sin(al), 0], t = [-Math.sin(al), Math.cos(al), 0];
  const C = (u, z, o = 0) => [t[0] * u + n[0] * o, t[1] * u + n[1] * o, z];
  const corners = [C(h, -h), C(h, h), C(-h, h), C(-h, -h)], lines = Math.min(N(), 6);
  for (let j = 0; j < lines; j++) {
    const o = (j - (lines - 1) / 2) * 0.004, ring = [C(h, -h, o), C(h, h, o), C(-h, h, o), C(-h, -h, o), C(h, -h, o)].map(p);
    el('polyline', { points: ptsAttr(ring), fill: 'none', stroke: '#6b4520', 'stroke-width': 4 * q, 'stroke-linejoin': 'round' }, S.coil);
    el('polyline', { points: ptsAttr(ring), fill: 'none', stroke: '#d08a45', 'stroke-width': 2.2 * q, 'stroke-linejoin': 'round' }, S.coil);
  }
  // 전류 방향(변마다 가운데 화살촉, 전류 부호 sgn에 따라)
  for (let j = 0; j < 4; j++) {
    const a = corners[j], b = corners[(j + 1) % 4], m = a.map((v, k) => (v + b[k]) / 2), d = b.map((v, k) => (v - a[k]) * sgn);
    const P = p(m), Q = p(m.map((v, k) => v + d[k] * 0.05)), dx = Q[0] - P[0], dy = Q[1] - P[1], Lm = Math.hypot(dx, dy) || 1, ux = dx / Lm, uy = dy / Lm, hl = 9 * q;
    if (Lm > 1) el('polygon', { points: ptsAttr([[P[0] + ux * hl, P[1] + uy * hl], [P[0] - uy * hl * 0.55, P[1] + ux * hl * 0.55], [P[0] + uy * hl * 0.55, P[1] - ux * hl * 0.55]]), fill: '#1a1a1a' }, S.coil);
  }
  S.grab.setAttribute('points', ptsAttr(corners.map(p))); S.grab.parentNode.appendChild(S.grab);
  pole(poles[1].sg, S.front);
  // 힘. 변 j의 전류 방향 d와 B(+x)의 곱. 변 1의 힘 크기를 0.12 m로 한다.
  const Bh = [1, 0, 0];
  for (let j = 0; j < 4; j++) {
    const a = corners[j], b = corners[(j + 1) % 4], m = a.map((v, k) => (v + b[k]) / 2), d = b.map((v, k) => (v - a[k]) * sgn / s);
    const f = [d[1] * Bh[2] - d[2] * Bh[1], d[2] * Bh[0] - d[0] * Bh[2], d[0] * Bh[1] - d[1] * Bh[0]].map(v => v * 0.07 * (B() > 0 ? 1 : 0));
    const [P, Q] = arrow3(cam, S.F[j], m, m.map((v, k) => v + f[k]));
    const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]);
    S.lF[j].style.display = L > 14 * q ? '' : 'none';
    // 변 2, 4의 힘은 축 위에 있어 이름을 화살표 가운데 오른쪽에 둔다(τ 화살표와 겹치지 않게).
    if (j % 2) place(S.lF[j], (P[0] + Q[0]) / 2 + 20 * q, (P[1] + Q[1]) / 2 + 6 * q);
    else if (L > 0) place(S.lF[j], Q[0] + (Q[0] - P[0]) / L * 18 * q, Q[1] + (Q[1] - P[1]) / L * 18 * q + 6 * q);
  }
  // μ(법선, 0.16 m), B(앞쪽 아래), τ(축 위, 0.12 m × τ/μB)
  const mud = n.map(v => v * sgn * 0.11), [Mo, Mt] = arrow3(cam, S.mu, [0, 0, 0], mud);
  const tag = (lb, P, Q, d = 20) => { const L = Math.hypot(Q[0] - P[0], Q[1] - P[1]); lb.style.display = L > 10 * q ? '' : 'none'; if (L > 0) place(lb, Q[0] + (Q[0] - P[0]) / L * d * q, Q[1] + (Q[1] - P[1]) / L * d * q + 7 * q); };
  tag(S.lmu, Mo, Mt);
  const b0 = [-0.1, -FACE, Z0 + 0.03], b1 = [0.1, -FACE, Z0 + 0.03];
  if (B() > 0) { const [P, Q] = arrow3(cam, S.B, b0, b1); tag(S.lB, P, Q); } else { S.B.set(0, 0, 0, 0); S.lB.style.display = 'none'; }
  const tz = tauZ(), tl = mu() * B() > 0 ? 0.08 * tz / (mu() * B()) : 0, base = [0, 0, h + 0.1];
  const [To, Tt] = arrow3(cam, S.tau, base, [0, 0, h + 0.1 + tl]);
  place(S.ltau, (To[0] + Tt[0]) / 2 - 18 * q, (To[1] + Tt[1]) / 2 + 7 * q); S.ltau.style.display = Math.abs(tl) < 0.008 ? 'none' : '';
  // θ 호(코일 중심, xy 평면, B 방향에서 μ까지)
  const md = Math.atan2(mud[1], mud[0]), ra = 0.05, arc = Array.from({ length: 21 }, (_, j) => p([ra * Math.cos(md * j / 20), ra * Math.sin(md * j / 20), 0]));
  if (theta() > 4) {
    el('polyline', { points: ptsAttr(arc), fill: 'none', stroke: INK, 'stroke-width': 1.8 }, S.front);
    const am = p([(ra + 0.028) * Math.cos(md / 2), (ra + 0.028) * Math.sin(md / 2), 0]); place(S.lth, am[0], am[1] + 6 * q); S.lth.style.display = '';
  } else S.lth.style.display = 'none';
  for (const e of [...S.F.map(a => a.g), S.mu.g, S.B.g, S.tau.g, S.labels]) e.parentNode.appendChild(e);
  declutter([S.lmu, S.ltau, S.lth, ...S.lF, S.lB, ...S.back.querySelectorAll('text'), ...S.front.querySelectorAll('text')], [readoutRect()]);
}

function restart() { al = rad(Number($('th').value)); w = 0; sgn = 1; draw(); }
const ck = clock({
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.001)), h = dt / n;
    for (let j = 0; j < n; j++) {
      if (flip()) sgn = Math.sin(al) < 0 ? -1 : Math.sin(al) > 0 ? 1 : sgn;
      // 반 걸음 속도, 위치, 반 걸음 속도(속도 베를레)
      w += 0.5 * h * tauZ() / INERTIA; al += h * w;
      if (flip()) sgn = Math.sin(al) < 0 ? -1 : Math.sin(al) > 0 ? 1 : sgn;
      w += 0.5 * h * tauZ() / INERTIA;
    }
    al = Math.atan2(Math.sin(al), Math.cos(al));
    draw();
    return !(flip() && Math.abs(w) > WMAX);
  },
  reset: restart,
  ended: () => flip() && Math.abs(w) > WMAX,
});
$('th').addEventListener('input', () => { ck.stop(); restart(); });
for (const id of ['N', 'i', 'A', 'B']) $(id).addEventListener('input', () => { buildGraphs(); draw(); });
$('flip').addEventListener('change', () => { sgn = flip() ? (Math.sin(al) < 0 ? -1 : 1) : 1; draw(); });
restart();
