// 28장 "자기 쌍극자 모멘트" 시뮬레이션(공용 틀 core/simshell.js, 장면 도우미 view.js, 측정 도우미 lab.js, 계산 magnet.js, 2026-12-08 고침).
// 학생이 알아내는 것: 전류 고리는 쌍극자 모멘트 μ = NiA (28.8.1)를 B 쪽으로 돌리는 토크를 받아 흔들리기만 하고, 반 바퀴마다 전류를
// 뒤집어야 한 방향으로 계속 돈다(전동기). 그리고 최대 토크는 N, i, A를 어떻게 바꾸든 곱 NiA에 비례한다(τ = μB, 28.8.2).
// 장면: 비스듬히 본 자석의 두 극 사이에 +x 방향의 균일한 자기장 B가 있고 세로(z) 축에 한 변 √A인 정사각형 코일(감은 수 N, 전류 i)이 걸려 있다.
// 코일 면의 법선이 x축과 이루는 각을 α라 하면 μ(초록 화살표)는 법선 방향이고 μ와 B 사이 각이 θ다. 세로 변 1, 3이 받는 힘(주황) F = NisB(s = √A)가
// 짝힘이 되어 축 둘레 토크(검정 화살표)를 만든다. 토크계(읽기 칸)는 이 두 힘과 팔 길이 (s/2)sin θ로 구한 τ다.
// 재생하면 코일이 I α̈ = τ_z − cω (I = 5.00×10⁻³ kg·m², 축 마찰 c = 5.00×10⁻³ N·m·s)로 움직인다. "전류 뒤집기" 단추를 누르면 그 순간 전류가 반대가 된다.
// 학생이 μ가 B를 지나는 순간마다 눌러 주면 코일이 빨라진다. "정류자"를 켜면 축 아래 갈라진 고리가 sin α의 부호가 바뀔 때마다 저절로 뒤집는다.
// 오른쪽 위 그래프는 지난 20 s의 회전 빠르기(바퀴/s), 오른쪽 아래는 "최대 토크 기록"으로 찍은 (NiA, θ = 90°에서 토크계가 잰 τ) 점과
// 기준선 τ = μB (28.8.2)다. 같은 B인 점은 채운다. 코일을 옆으로 끌면 돌릴 수 있다. 빈 곳을 끌면 시점이 돈다. ↺는 기록을 지우고 처음으로 돌린다.
import { dipoleMoment, coilTorqueFromSides, sigTex } from './magnet.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { num, numTxt, numShort, upTo, italic, recPlot, legend, GREEN as REF } from './lab.js';
import { camera, orbit, scaleOf, sym, place, block, arrow3, ptsAttr, halo, rad, deg, declutter, readoutRect, BFLD, FORCE, INK } from './view.js';

const INERTIA = 5e-3, FRIC = 5e-3, GAP = 0.15, FACE = 0.11, Z0 = -0.16, WMAX = 400, MU = COLOR.water, WIN = 20;
const $ = id => document.getElementById(id);
const N = () => Number($('N').value), I = () => Number($('i').value), A = () => Number($('A').value) * 1e-4, B = () => Number($('B').value), flip = () => $('flip').checked;
const cam = camera({ yaw: 20, pitch: 18 });
let S = null, G = null, al = rad(60), w = 0, sgn = 1, tNow = 0, hist = [], recs = [];   // α (rad), 각속도, 전류 부호(뒤집기), 시각, 빠르기 기록, 토크 기록

const mu = () => dipoleMoment(N(), I(), A());
const theta = () => Math.round(deg(Math.acos(Math.max(-1, Math.min(1, sgn * Math.cos(al))))) * 1e6) / 1e6;   // μ = sgn·μ n과 B 사이 각
const tauZ = () => -sgn * mu() * B() * Math.sin(al);
// 토크계. 세로 변 1, 3이 받는 힘 F = N i s B(28.6.3, 도선 N가닥)와 팔 길이 (s/2)|sin θ|의 곱 두 개(28.8.2와 같은 값이 나온다)
const meterTau = th => coilTorqueFromSides(N(), I(), A(), B(), th);
const revs = () => w / (2 * Math.PI);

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

stage($('graphs'), k => {
  const { el, w: W, h } = k, mid = h * 0.42;
  G = { k, L: 76, R: W - 18, T: 30, B: mid - 30 };
  const { L, R, T, B: Bt } = G;
  el('rect', { x: L, y: T, width: R - L, height: Bt - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  G.ticks = el('g'); G.trail = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 2.2 });
  el('text', { x: L - 4, y: T - 9, 'font-size': 15, fill: INK }).innerHTML = `회전 빠르기 (바퀴/s)`;
  el('text', { x: R, y: Bt + 34, 'text-anchor': 'end', 'font-size': 15, fill: INK }).innerHTML = `지난 시간 ${italic('t')} (s)`;
  const T2 = mid + 50;
  G.P = recPlot(k, { L, T: T2, R, B: h - 46, xname: `${italic('N')}${italic('i')}${italic('A')} (A·m²)`, yname: `θ = 90°에서 잰 ${italic('τ')} (N·m)`, id: 'clip28d' });
  legend(k, R, T2 - 30, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }, { kind: 'line', color: REF, text: `${italic('τ')} = ${italic('μ')}${italic('B')} (28.8.2)` }]);
  drawGraph();
});

function drawGraph() {
  if (!G) return;
  const { k, L, R, T, B: Bt } = G, el = k.el;
  // 빠르기 그래프. 세로축은 지난 기록의 최댓값을 담는 1·1.25·1.5·2… 값, 가로축은 −20 s에서 0 s
  const top = upTo(Math.max(1, ...hist.map(p => Math.abs(p[1]))) * 1.05), gx = t => R - (R - L) * (tNow - t) / WIN, gy = v => Bt - (Bt - T) * (v + top) / (2 * top);
  if (G.top !== top) {
    G.top = top; G.ticks.replaceChildren();
    for (const v of [-top, -top / 2, 0, top / 2, top]) {
      el('line', { x1: L - 5, x2: v === 0 ? R : L, y1: gy(v), y2: gy(v), stroke: v === 0 ? '#cfcfcf' : INK }, G.ticks);
      el('text', { x: L - 8, y: gy(v) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#555555' }, G.ticks).textContent = numShort(v);
    }
    for (let t = 0; t <= WIN; t += 5) {
      el('line', { x1: R - (R - L) * t / WIN, x2: R - (R - L) * t / WIN, y1: Bt, y2: Bt + 5, stroke: INK }, G.ticks);
      el('text', { x: R - (R - L) * t / WIN, y: Bt + 18, 'text-anchor': 'middle', 'font-size': 13, fill: '#555555' }, G.ticks).textContent = t ? `−${t}` : '0';
    }
  }
  G.trail.setAttribute('points', hist.map(([t, v]) => `${gx(t).toFixed(1)},${gy(v).toFixed(1)}`).join(' '));
  const muB = mu() * B(), xs = [mu(), ...recs.map(c => c.mu)], ys = [meterTau(90), ...recs.map(c => c.tau)];
  G.P.draw({ xr: [0, upTo(Math.max(...xs) * 1.1)], yr: [0, upTo(Math.max(...ys, 1e-6) * 1.1)], curves: [{ f: x => x * B(), color: REF }],
    pts: recs.map(c => ({ x: c.mu, y: c.tau, on: c.B === B() })), cur: { x: mu(), y: meterTau(90) } });
}

function fill() {
  const t = theta();
  $('muval').innerHTML = tex(`\\mu = NiA = ${sigTex(mu())}\\ \\mathrm{A\\cdot m^2}`);
  $('tauval').innerHTML = `토크계 ${tex(`\\textcolor{#840025}{\\tau = ${num(meterTau(t))}\\ \\mathrm{N\\cdot m}}`)}`;
  $('Uval').innerHTML = `회전 빠르기 ${tex(`${num(revs())}`)} 바퀴/s`;
  $('Nv').innerHTML = tex(String(N()));
  $('iv').innerHTML = tex(`${sigTex(I())}\\ \\mathrm{A}`);
  $('Av').innerHTML = tex(`${sigTex(A())}\\ \\mathrm{m^2}`);
  $('Bv').innerHTML = tex(`${sigTex(B())}\\ \\mathrm{T}`);
  $('thv').innerHTML = tex(`${$('th').value}^\\circ`);
}

function draw() {
  fill();
  drawGraph();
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
$('rev').addEventListener('click', () => { sgn = -sgn; draw(); });
$('rec').addEventListener('click', () => {
  const c = { mu: mu(), B: B(), tau: meterTau(90) };
  const j = recs.findIndex(d => Math.abs(d.mu - c.mu) < 1e-12 && d.B === c.B);
  if (j >= 0) recs[j] = c; else recs.push(c);
  drawGraph();
});
const ck = clock({
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / 0.001)), h = dt / n;
    for (let j = 0; j < n; j++) {
      if (flip()) sgn = Math.sin(al) < 0 ? -1 : Math.sin(al) > 0 ? 1 : sgn;
      // 반 걸음 속도, 위치, 반 걸음 속도(속도 베를레)
      w += 0.5 * h * (tauZ() - FRIC * w) / INERTIA; al += h * w;
      if (flip()) sgn = Math.sin(al) < 0 ? -1 : Math.sin(al) > 0 ? 1 : sgn;
      w += 0.5 * h * (tauZ() - FRIC * w) / INERTIA;
      w = Math.max(-WMAX, Math.min(WMAX, w));
    }
    al = Math.atan2(Math.sin(al), Math.cos(al));
    tNow += dt;
    if (!hist.length || tNow - hist[hist.length - 1][0] > 0.04) hist.push([tNow, revs()]);
    while (hist.length && hist[0][0] < tNow - WIN) hist.shift();
    $('th').value = Math.round(theta());
    draw();
    return true;
  },
  reset() { for (const [id, v] of Object.entries({ N: 10, i: 2, A: 200, B: 0.5, th: 60 })) $(id).value = v; $('flip').checked = false; recs = []; hist = []; tNow = 0; restart(); },
});
$('th').addEventListener('input', () => { ck.stop(); restart(); });
for (const id of ['N', 'i', 'A', 'B']) $(id).addEventListener('input', draw);
$('flip').addEventListener('change', () => { sgn = flip() ? (Math.sin(al) < 0 ? -1 : 1) : 1; draw(); });
restart();
