// 28장 "움직이는 대전 입자가 받는 자기력" 시뮬레이션(장면 도우미 view.js, 계산 magnet.js).
// 비스듬히 본 3차원 공간에 +y 방향의 균일한 자기장 B(분홍 선)가 있고 원점에 전하 q인 입자가 속도 v로 지나간다. v는 xy 평면(옅은 판) 위에서 B와 각 ϕ를 이룬다.
// 자기력 F_B = q v × B (28.1.2)는 z축 방향이다. q > 0이면 v × B와 같은 방향(위), q < 0이면 반대 방향(아래)이고 이때 v × B 방향을 검정 점선으로 함께 그린다.
// 화살표 길이는 판 위 길이로 B는 2 T가 1.3, v는 10⁷ m/s가 1.3, F_B는 3e × 10⁷ m/s × 2 T = 9.60×10⁻¹² N이 1.3이다(판의 반 너비가 1.4).
// v 머리 손잡이를 끌면 판 위에서 v의 방향(ϕ)과 크기가 바뀐다. 빈 곳을 끌면 시점이 돈다. 읽기 칸은 F_B = |q|vB sin ϕ (28.1.3, 빨간 식)와 ϕ다.
import { lorentz, forceMag, E_CHARGE, sigTex } from './magnet.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { camera, orbit, scaleOf, sym, place, particle, arrow3, ptsAttr, halo, rad, deg, declutter, readoutRect, BFLD, VEL, FORCE, INK } from './view.js';
const narrowRead = () => innerWidth < 700;   // 좁은 화면에서는 읽기 칸 식을 줄인다

const START = { phi: 70, q: 2, v: 8, B: 1.5, yaw: -60, pitch: 22 }, AR = 1.3, PL = 1.4, FMAX = 3 * E_CHARGE * 1e7 * 2;
const $ = id => document.getElementById(id);
const phi = () => Number($('phi').value), qe = () => Number($('q').value), v = () => Number($('v').value) * 1e6, B = () => Number($('B').value);
const cam = camera({ yaw: START.yaw, pitch: START.pitch });
let S = null;

fill();
stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h), q = Math.sqrt(K);
  el('defs').innerHTML = `<linearGradient id="bg28f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f6"/><stop offset="1" stop-color="#fafbfd"/></linearGradient>`;
  const bg = el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg28f)' });
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700, top = narrow ? rb.bottom - box.top + 10 : 0;
  Object.assign(cam, { s: Math.min(w * 0.32, (h - top) * 0.43), cx: narrow ? w / 2 : w * 0.56, cy: top + (h - top) * 0.55 });
  const A = { bw: 7 * q, hl: 17 * q, hw: 21 * q };
  S = { k, el, K, q, lines: el('g'), plane: el('g'), arc: el('g'), back: el('g'),
    vxb: el('g'), F: bigArrow(k, FORCE, A), B: bigArrow(k, BFLD, A), v: bigArrow(k, VEL, A), front: el('g'), dot: particle(el), labels: el('g') };
  S.lB = sym(el, BFLD, 'B', '', 22 * q, S.labels); S.lv = sym(el, VEL, 'v', '', 22 * q, S.labels); S.lF = sym(el, FORCE, 'F', 'B', 22 * q, S.labels);
  S.lphi = sym(el, INK, 'ϕ', '', 19 * q, S.labels);
  S.lvxb = el('text', { 'font-size': 17 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'font-weight': 700, fill: '#000000', 'text-anchor': 'middle' }, S.labels);
  S.lvxb.textContent = 'v × B'; halo(S.lvxb, 3.5);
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
    draw();
  });
  for (const e of ['pointerup', 'pointercancel']) S.grip.addEventListener(e, () => { id = null; });
  orbit(bg, cam, draw, { pitchMin: -60, pitchMax: 85 });
  draw();
});

function fill() {
  const F = forceMag(qe() * E_CHARGE, v(), B(), phi());
  $('Fval').innerHTML = tex(`\\textcolor{#840025}{F_B = ${narrowRead() ? '' : '|q|vB\\sin\\phi = '}${sigTex(F)}\\ \\mathrm{N}}`);
  $('phival').innerHTML = tex(`\\phi = ${phi()}^\\circ`);
  $('phiv').innerHTML = tex(`${phi()}^\\circ`);
  $('qv').innerHTML = tex(qe() === 0 ? '0' : `${qe() > 0 ? '+' : '-'}${Math.abs(qe()) === 1 ? '' : Math.abs(qe())}e`);
  $('vv').innerHTML = tex(`${sigTex(v())}\\ \\mathrm{m/s}`);
  $('Bv').innerHTML = tex(`${sigTex(B())}\\ \\mathrm{T}`);
}

function draw() {
  fill();
  if (!S) return;
  const { el, q } = S, p = cam.p, ph = rad(phi());
  // 자기장 선(+y 방향)
  S.lines.replaceChildren();
  for (const [x, z] of [[-1, -0.8], [0, -0.8], [1, -0.8], [-1, 0.8], [0, 0.8], [1, 0.8], [-1.4, 0], [1.4, 0]]) {
    const a = p([x, -1.9, z]), b = p([x, 1.9, z]), m = p([x, 0.35, z]), m0 = p([x, 0.2, z]);
    el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: BFLD, 'stroke-width': 1.6, 'stroke-opacity': 0.55 }, S.lines);
    const dx = m[0] - m0[0], dy = m[1] - m0[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hl = 9 * q;
    if (L > 0.5) el('polygon', { points: ptsAttr([[m[0], m[1]], [m[0] - ux * hl - uy * hl * 0.5, m[1] - uy * hl + ux * hl * 0.5], [m[0] - ux * hl + uy * hl * 0.5, m[1] - uy * hl - ux * hl * 0.5]]), fill: BFLD, 'fill-opacity': 0.7 }, S.lines);
  }
  // v와 B가 이루는 평면(xy 평면)의 판과 눈금선
  S.plane.replaceChildren();
  el('polygon', { points: ptsAttr([[-PL, -PL, 0], [PL, -PL, 0], [PL, PL, 0], [-PL, PL, 0]].map(p)), fill: '#dfe6ee', 'fill-opacity': 0.55, stroke: '#8a96a3', 'stroke-width': 1.2 }, S.plane);
  for (let u = -1; u <= 1; u += 0.5) for (const [a, b] of [[[u * PL, -PL, 0], [u * PL, PL, 0]], [[-PL, u * PL, 0], [PL, u * PL, 0]]]) {
    const P = p(a), Q = p(b); el('line', { x1: P[0], y1: P[1], x2: Q[0], y2: Q[1], stroke: '#9aa6b2', 'stroke-width': 0.7, 'stroke-opacity': 0.6 }, S.plane);
  }
  // 벡터
  const vv = [Math.sin(ph), Math.cos(ph), 0].map(c => c * AR * v() / 1e7), bb = [0, AR * B() / 2, 0];
  const Fv = lorentz(qe() * E_CHARGE, [v() * Math.sin(ph), v() * Math.cos(ph), 0], [0, B(), 0]), fz = AR * Fv[2] / FMAX;
  const O = p([0, 0, 0]);
  const [, Bt] = arrow3(cam, S.B, [0, 0, 0], bb), [, Vt] = arrow3(cam, S.v, [0, 0, 0], vv), [, Ft] = arrow3(cam, S.F, [0, 0, 0], [0, 0, fz]);
  // ϕ 호(B에서 v까지, 판 위)
  S.arc.replaceChildren();
  const ra = 0.42, arcPts = Array.from({ length: 25 }, (_, j) => p([ra * Math.sin(ph * j / 24), ra * Math.cos(ph * j / 24), 0]));
  if (phi() > 2) el('polyline', { points: ptsAttr(arcPts), fill: 'none', stroke: INK, 'stroke-width': 1.8 }, S.arc);
  const am = p([(ra + 0.17) * Math.sin(ph / 2), (ra + 0.17) * Math.cos(ph / 2), 0]);
  place(S.lphi, am[0], am[1] + 6 * q); S.lphi.style.display = phi() > 8 ? '' : 'none';
  // q < 0이면 v × B 방향(검정 점선)
  S.vxb.replaceChildren();
  const vxbz = AR * v() * B() * Math.sin(ph) * Math.abs(qe()) * E_CHARGE / FMAX;
  if (qe() < 0 && vxbz > 0.08) {
    const T = p([0, 0, vxbz]), hl = 10 * q;
    el('line', { x1: O[0], y1: O[1], x2: T[0], y2: T[1] + hl, stroke: '#000000', 'stroke-width': 2, 'stroke-dasharray': '6 4' }, S.vxb);
    el('polygon', { points: ptsAttr([[T[0], T[1]], [T[0] - 6 * q, T[1] + hl], [T[0] + 6 * q, T[1] + hl]]), fill: '#000000' }, S.vxb);
    place(S.lvxb, T[0] + 34 * q, T[1] + 6 * q); S.lvxb.style.display = '';
  } else S.lvxb.style.display = 'none';
  // 이름은 화살표 끝 너머(화살표 방향으로 22 px)에 둔다. 화살표가 짧으면 숨긴다.
  const tag = (t, tip, extra = 0) => {
    const dx = tip[0] - O[0], dy = tip[1] - O[1], L = Math.hypot(dx, dy);
    t.style.display = L > 14 * q ? '' : 'none';
    if (L > 0) place(t, tip[0] + dx / L * (22 + extra) * q, tip[1] + dy / L * (22 + extra) * q + 7 * q);
  };
  tag(S.lB, Bt); tag(S.lv, Vt); tag(S.lF, Ft, 4);
  S.dot.set(O[0], O[1], 14 * q, qe());
  S.grip.setAttribute('transform', `translate(${Vt[0].toFixed(1)},${Vt[1].toFixed(1)})`);
  for (const e of [S.dot.g, S.labels, S.grip]) e.parentNode.appendChild(e);
  declutter([S.lF, S.lB, S.lv, S.lvxb, S.lphi], [readoutRect(), S.dot.g.getBoundingClientRect(), S.grip.lastChild.getBoundingClientRect()]);
}

$('reset').addEventListener('click', () => {
  for (const id of ['phi', 'q', 'v', 'B']) $(id).value = START[id];
  cam.yaw = START.yaw; cam.pitch = START.pitch; draw();
});
for (const id of ['phi', 'q', 'v', 'B']) $(id).addEventListener('input', draw);
