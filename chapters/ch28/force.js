// 28장 "움직이는 대전 입자가 받는 자기력" 시뮬레이션(장면 도우미 view.js, 측정 도우미 lab.js, 계산 magnet.js, 2026-12-08 다시 만듦).
// 학생이 알아내는 것: 자기력은 v에도 B에도 늘 수직이고(F와 v, F와 B 사이 각 90°), 크기는 v와 B 사이 각 ϕ의 sin을 따른다(28.1.3).
// 장면: 비스듬히 본 3차원 공간에 +y 방향의 균일한 자기장 B(분홍 선)가 있다. 원점의 입자 발사기가 입자(양성자, 전자, 알파 입자)를
// 속도 v로 쏜다. v는 xy 평면(옅은 판)에서 B와 각 ϕ를 이룬다. 재생하면 입자가 자기력 qv × B만 받으며 움직인다(보리스 걸음으로
// 속도를 돌린다, magnet.js). 궤적은 처음 구간(ωt = 1.4 rad까지)만 그리고 되풀이한다. 화면 길이는 반지름 mv/|q|B를 판 반 너비의
// 0.55배로 줄인 것이다. 힘 측정기는 짧은 시간 Δt = 0.02/ω 동안의 속도 변화 Δv를 재서 F = m|Δv|/Δt와 그 방향을 낸다.
// 원점의 F 화살표(주황)는 잰 힘이다. 읽기 칸은 잰 F(빨간 식), F와 v(Δt/2 때) 사이 각, F와 B 사이 각이다.
// "기록"은 연속 기록이다. 켜 두면 0.3 s마다 (ϕ, 잰 F)를 오른쪽 그래프에 찍고(이미 찍은 설정은 건너뛴다) 기준선은 F_B = |q|vB sin ϕ (28.1.3)다. 같은 입자, v, B인 점은 채운다.
// v 머리 손잡이를 끌거나 slider로 ϕ와 v를 바꾼다. 빈 곳을 끌면 시점이 돈다. ↺는 기록을 지우고 처음 설정으로 돌린다.
import { PARTICLES, measureForce, track, forceMag, sinD, cosD } from './magnet.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow, clock } from '../../core/simshell.js';
import { camera, orbit, scaleOf, sym, place, particle, arrow3, ptsAttr, rad, deg, declutter, readoutRect, BFLD, VEL, FORCE, INK } from './view.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numTxt, upTo, italic, recPlot, legend, GREEN } from './lab.js';

const START = { phi: 70, kind: 'p', v: 8, B: 1.5, yaw: -60, pitch: 22 }, AR = 1.3, PL = 1.4, D = 0.55 * PL, SMAX = 1.4, LAP = 2.6, HOLD = 0.8;
const FMAX = 2 * 1.60e-19 * 1e7 * 2;   // 화살표 눈금. 알파 입자, 10⁷ m/s, 2 T일 때 길이 AR
const $ = id => document.getElementById(id);
const phi = () => Number($('phi').value), P = () => PARTICLES[$('kind').value], v = () => Number($('v').value) * 1e6, B = () => Number($('B').value);
const cam = camera({ yaw: START.yaw, pitch: START.pitch });
let S = null, G = null, s = 0, recs = [];   // s: 궤적 위 무차원 시간(ωt), 끝에서 HOLD만큼 머문다

// 힘 측정기 결과(SI)
function meas() {
  const { m, q } = P(), om = Math.abs(q) * B() / m, dt = om > 0 ? 0.02 / om : 1e-9;
  return { ...measureForce(m, q, [v() * sinD(phi()), v() * cosD(phi()), 0], [0, B(), 0], dt), dt };
}

fill();
stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h), q = Math.sqrt(K);
  el('defs').innerHTML = `<linearGradient id="bg28f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f6"/><stop offset="1" stop-color="#fafbfd"/></linearGradient>
    <linearGradient id="gun28" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa3ab"/><stop offset="0.45" stop-color="#eef1f3"/><stop offset="1" stop-color="#5d666e"/></linearGradient>`;
  const bg = el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg28f)' });
  const rb = readoutRect(), box = $('scene').getBoundingClientRect(), top = rb.bottom - box.top;
  Object.assign(cam, { s: Math.min(w * 0.3, h * 0.36), cx: w * 0.58, cy: Math.max(top + 0.3 * h, h * 0.56) });
  const A = { bw: 7 * q, hl: 17 * q, hw: 21 * q };
  S = { k, el, K, q, lines: el('g'), plane: el('g'), arc: el('g'), gun: el('g'), trail: el('polyline', { fill: 'none', stroke: '#000000', 'stroke-width': 2, 'stroke-dasharray': '5 4' }),
    F: bigArrow(k, FORCE, A), B: bigArrow(k, BFLD, A), v: bigArrow(k, VEL, A), dot: particle(el), labels: el('g') };
  S.lB = sym(el, BFLD, 'B', '', 22 * q, S.labels); S.lv = sym(el, VEL, 'v', '', 22 * q, S.labels); S.lF = sym(el, FORCE, 'F', 'B', 22 * q, S.labels);
  S.lphi = sym(el, INK, 'ϕ', '', 19 * q, S.labels);
  // 힘 측정기 화면(오른쪽 아래)
  const mw = Math.min(290 * q, 0.48 * w), mh = 84 * q, mx = w - mw - 12, my = 12;
  S.meter = el('g');
  el('rect', { x: mx, y: my, width: mw, height: mh, rx: 7, fill: '#3a4047', stroke: '#16191c', 'stroke-width': 1.2 }, S.meter);
  el('text', { x: mx + mw / 2, y: my + 14 * q, 'text-anchor': 'middle', 'font-size': 11 * q, fill: '#e8ecef' }, S.meter).textContent = '힘 측정기 (짧은 시간의 속도 변화)';
  el('rect', { x: mx + 6, y: my + 20 * q, width: mw - 12, height: mh - 26 * q, rx: 4, fill: '#cfdcc0', stroke: '#16191c' }, S.meter);
  S.mt = [0, 1, 2].map(j => el('text', { x: mx + 14, y: my + (37 + 19 * j) * q, 'font-size': Math.min(13 * q, mw / 22), 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: '#1a1a1a' }, S.meter));
  // v 머리 손잡이
  S.grip = el('g', { style: 'cursor: grab' });
  el('circle', { r: 22 * q, fill: 'transparent' }, S.grip);
  el('circle', { r: 8 * q, fill: '#ffffff', stroke: VEL, 'stroke-width': 3 }, S.grip);
  let id = null;
  S.grip.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); id = ev.pointerId; S.grip.setPointerCapture(id); });
  S.grip.addEventListener('pointermove', ev => {
    if (ev.pointerId !== id || cam.pitch < 3) return;
    const p = k.toSvg(ev), [x, y] = cam.unproject(p.x, p.y, 0), r = Math.hypot(x, y);
    $('v').value = Math.max(0, Math.min(10, Math.round(r / AR * 100) / 10));
    if (r > 0.05) $('phi').value = Math.round(deg(Math.acos(Math.max(-1, Math.min(1, y / r)))));
    s = 0; draw();
  });
  for (const e of ['pointerup', 'pointercancel']) S.grip.addEventListener(e, () => { id = null; });
  orbit(bg, cam, draw, { pitchMin: -60, pitchMax: 85 });
  draw();
});

stage($('graphs'), k => {
  const { w, h } = k, T = 54;
  G = { k, P: recPlot(k, { L: 76, T, R: w - 18, B: h - 50, xname: `${italic('ϕ')} (°)`, yname: `잰 ${italic('F', 'B')} (N)`, id: 'clip28f' }) };
  legend(k, w - 18, T - 32, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }]);
  G.refKey = legend(k, w - 148, T - 32, [{ kind: 'line', color: GREEN, text: `|${italic('q')}|${italic('v')}${italic('B')} sin ${italic('ϕ')} (28.1.3)` }]);
  drawGraph();
});

function drawGraph() {
  if (!G) return;
  const { q } = P(), m = meas(), key = c => c.kind === $('kind').value && c.v === v() && c.B === B();
  const top = Math.max(Math.abs(q) * v() * B(), ...recs.map(c => c.F));
  const on = $('ref').checked;
  G.refKey.style.display = on ? '' : 'none';
  G.P.draw({ xr: [0, 180], yr: [0, upTo((top || 1e-12) * 1.1)], curves: on ? [{ f: x => forceMag(q, v(), B(), x), color: GREEN }] : [],
    pts: recs.map(c => ({ x: c.phi, y: c.F, on: key(c) })), cur: { x: phi(), y: m.F } });
}

function fill() {
  const m = meas(), ang = a => (a === null ? '\\text{—}' : `${num(a)}^\\circ`);
  $('Fval').innerHTML = `잰 힘 ${tex(`\\textcolor{#840025}{F_B = ${num(m.F)}\\ \\mathrm{N}}`)}`;
  $('angv').innerHTML = `${tex('\\vec F_B')}와 ${tex('\\vec v')} 사이 각 ${tex(ang(m.angV))}`;
  $('angb').innerHTML = `${tex('\\vec F_B')}와 ${tex('\\vec B')} 사이 각 ${tex(ang(m.angB))}`;
  $('phiv').innerHTML = tex(`${phi()}^\\circ`);
  $('vv').innerHTML = tex(`${num(v())}\\ \\mathrm{m/s}`);
  $('Bv').innerHTML = tex(`${num(B())}\\ \\mathrm{T}`);
}

function draw() {
  fill(); drawGraph();
  if (!S) return;
  const { el, q } = S, p = cam.p, ph = rad(phi()), sg = Math.sign(P().q), m = meas();
  S.lines.replaceChildren();
  for (const [x, z] of [[-1, -0.8], [0, -0.8], [1, -0.8], [-1, 0.8], [0, 0.8], [1, 0.8], [-1.4, 0], [1.4, 0]]) {
    const a = p([x, -1.9, z]), b = p([x, 1.9, z]), mm = p([x, 0.35, z]), m0 = p([x, 0.2, z]);
    el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: BFLD, 'stroke-width': 1.6, 'stroke-opacity': B() > 0 ? 0.55 : 0.12 }, S.lines);
    const dx = mm[0] - m0[0], dy = mm[1] - m0[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hl = 9 * q;
    if (L > 0.5 && B() > 0) el('polygon', { points: ptsAttr([[mm[0], mm[1]], [mm[0] - ux * hl - uy * hl * 0.5, mm[1] - uy * hl + ux * hl * 0.5], [mm[0] - ux * hl + uy * hl * 0.5, mm[1] - uy * hl - ux * hl * 0.5]]), fill: BFLD, 'fill-opacity': 0.7 }, S.lines);
  }
  S.plane.replaceChildren();
  el('polygon', { points: ptsAttr([[-PL, -PL, 0], [PL, -PL, 0], [PL, PL, 0], [-PL, PL, 0]].map(p)), fill: '#dfe6ee', 'fill-opacity': 0.55, stroke: '#8a96a3', 'stroke-width': 1.2 }, S.plane);
  for (let u = -1; u <= 1; u += 0.5) for (const [a, b] of [[[u * PL, -PL, 0], [u * PL, PL, 0]], [[-PL, u * PL, 0], [PL, u * PL, 0]]]) {
    const A = p(a), Bq = p(b); el('line', { x1: A[0], y1: A[1], x2: Bq[0], y2: Bq[1], stroke: '#9aa6b2', 'stroke-width': 0.7, 'stroke-opacity': 0.6 }, S.plane);
  }
  // 입자 발사기(v 반대쪽으로 뻗은 통)
  S.gun.replaceChildren();
  const u = [Math.sin(ph), Math.cos(ph), 0], g0 = p(u.map(c => -c * 0.08)), g1 = p(u.map(c => -c * 0.5));
  el('line', { x1: g1[0], y1: g1[1], x2: g0[0], y2: g0[1], stroke: '#3d444b', 'stroke-width': 18 * q, 'stroke-linecap': 'round' }, S.gun);
  el('line', { x1: g1[0], y1: g1[1], x2: g0[0], y2: g0[1], stroke: '#b9c1c8', 'stroke-width': 12 * q, 'stroke-linecap': 'round' }, S.gun);
  // 궤적(처음 구간)과 입자
  const pts = v() > 0 ? track(phi(), sg, SMAX, 120, B() > 0).map(x => x.map(c => c * D)) : [[0, 0, 0]];
  const sNow = Math.min(s, SMAX), n = Math.round(120 * sNow / SMAX);
  S.trail.setAttribute('points', ptsAttr(pts.slice(0, n + 1).map(p)));
  const O = p([0, 0, 0]), here = p(pts[Math.min(n, pts.length - 1)]);
  // 벡터. F는 잰 힘(방향과 크기)
  const vv = u.map(c => c * AR * v() / 1e7), bb = [0, AR * B() / 2, 0], ff = m.Fv.map(c => c * AR / FMAX);
  const [, Bt] = arrow3(cam, S.B, [0, 0, 0], bb), [, Vt] = arrow3(cam, S.v, [0, 0, 0], vv), [, Ft] = arrow3(cam, S.F, [0, 0, 0], ff);
  S.arc.replaceChildren();
  const ra = 0.42, arcPts = Array.from({ length: 25 }, (_, j) => p([ra * Math.sin(ph * j / 24), ra * Math.cos(ph * j / 24), 0]));
  if (phi() > 2) el('polyline', { points: ptsAttr(arcPts), fill: 'none', stroke: INK, 'stroke-width': 1.8 }, S.arc);
  const am = p([(ra + 0.17) * Math.sin(ph / 2), (ra + 0.17) * Math.cos(ph / 2), 0]);
  place(S.lphi, am[0], am[1] + 6 * q); S.lphi.style.display = phi() > 8 ? '' : 'none';
  const tag = (t, tip, extra = 0) => {
    const dx = tip[0] - O[0], dy = tip[1] - O[1], L = Math.hypot(dx, dy);
    t.style.display = L > 14 * q ? '' : 'none';
    if (L > 0) place(t, tip[0] + dx / L * (22 + extra) * q, tip[1] + dy / L * (22 + extra) * q + 7 * q);
  };
  tag(S.lB, Bt); tag(S.lv, Vt); tag(S.lF, Ft, 10);
  S.dot.set(here[0], here[1], 12 * q, sg);
  S.grip.setAttribute('transform', `translate(${Vt[0].toFixed(1)},${Vt[1].toFixed(1)})`);
  const sci = x => numTxt(x);
  S.mt[0].textContent = `Δt  = ${sci(m.dt)} s`;
  S.mt[1].textContent = `|Δv| = ${sci(m.dv)} m/s`;
  S.mt[2].textContent = `m = ${sci(P().m)} kg`;   // 잰 힘 F = m|Δv|/Δt는 읽기 칸에 적는다
  for (const e of [S.trail, S.dot.g, S.labels, S.grip, S.meter]) e.parentNode.appendChild(e);
  declutter([S.lF, S.lB, S.lv, S.lphi], [readoutRect(), S.meter.getBoundingClientRect(), S.grip.lastChild.getBoundingClientRect()]);
}

clock({
  step(dt) { s += dt * SMAX / LAP; if (s > SMAX + HOLD * SMAX / LAP) s = 0; draw(); return true; },
  reset() { for (const id of ['phi', 'kind', 'v', 'B']) $(id).value = START[id]; cam.yaw = START.yaw; cam.pitch = START.pitch; $('ref').checked = false; s = 0; recs = []; draw(); },
});
for (const id of ['phi', 'v', 'B']) $(id).addEventListener('input', () => { s = 0; draw(); });
$('kind').addEventListener('change', () => { s = 0; draw(); });
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.3 s마다 지금 설정을 찍는다. 이미 찍은 설정은 건너뛰므로 ϕ를 움직이면 점이 이어지고 가만히 있으면 늘지 않는다.
autoRecord({ every: 0.3, take() {
  const c = { kind: $('kind').value, v: v(), B: B(), phi: phi(), F: meas().F };
  if (recs.some(d => d.kind === c.kind && d.v === c.v && d.B === c.B && d.phi === c.phi)) return false;
  recs.push(c); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
