// 28장 "전류가 흐르는 도선이 받는 자기력" 시뮬레이션(장면 도우미 view.js, 계산 magnet.js).
// 비스듬히 본 자석의 두 극(x = ∓0.25 m의 면) 사이에 x 방향의 균일한 자기장 B_x가 있다(B_x > 0이면 왼쪽이 N극). 분홍 선이 자기장 선이다.
// 길이 L인 유연한 구리 도선을 뒤 판에서 나온 두 절연 막대 끝(고정점)에 매어 xz 평면에 둔다. 도선의 기준 방향(위 고정점 쪽)은 +x와 도선 각 ϕ를 이루고
// 전류 i > 0이면 그 방향으로, i < 0이면 반대로 흐른다. 길이 벡터 L(파랑)은 전류 방향이고 F_B = iL × B (28.6.2)는 y 방향이다.
// 도선은 힘 방향으로 휘고 가운데가 밀려난 거리는 F_B에 비례한다(3 N에 0.06 m). F_B 화살표(주황)는 3 N이 0.3 m다.
// 위 고정점 손잡이를 끌면 도선 각이 바뀐다(1° 단위). 빈 곳을 끌면 시점이 돈다. 읽기 칸은 F_B = iLB sin ϕ (28.6.3, 빨간 식)와 L과 B 사이 실제 각 ϕ다.
import { wireForce, sigTex, sinD, cosD } from './magnet.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { camera, orbit, scaleOf, sym, place, block, arrow3, ptsAttr, halo, rad, deg, declutter, readoutRect, BFLD, VEL, FORCE, INK } from './view.js';

const START = { i: 8, B: 0.8, phi: 90, L: 0.25, yaw: -30, pitch: 16 }, FMAX = 3, GAP = 0.22, FACE = 0.17, Z0 = -0.3, BACK = 0.3;
const $ = id => document.getElementById(id);
const I = () => Number($('i').value), Bx = () => Number($('B').value), phi = () => Number($('phi').value), L = () => Number($('L').value);
const cam = camera({ yaw: START.yaw, pitch: START.pitch });
let S = null;

const dir = () => [cosD(phi()), 0, sinD(phi())];   // 도선 기준 방향(위 고정점 쪽)
function forces() {
  const d = dir(), Lv = d.map(c => c * L()), F = wireForce(I(), Lv, [Bx(), 0, 0]), Fm = Math.abs(F[1]);
  const cur = d.map(c => c * Math.sign(I() || 1)), bh = [Math.sign(Bx() || 1), 0, 0];
  const ang = deg(Math.acos(Math.max(-1, Math.min(1, cur[0] * bh[0]))));
  return { d, F, Fm, cur, ang };
}

fill();
stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h), q = Math.sqrt(K);
  el('defs').innerHTML = `<linearGradient id="bg28w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f6"/><stop offset="1" stop-color="#fafbfd"/></linearGradient>
    <linearGradient id="rod28" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5a5f66"/><stop offset="0.45" stop-color="#b9bec4"/><stop offset="1" stop-color="#4a4f55"/></linearGradient>`;
  const bg = el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg28w)' });
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700, top = narrow ? rb.bottom - box.top + 6 : 0;
  Object.assign(cam, { s: Math.min(w * 0.62, (h - top - 30) / 0.82), cx: narrow ? w / 2 : w * 0.56, cy: top + (h - top) * 0.52 });
  const A = { bw: 6 * q, hl: 15 * q, hw: 18 * q };
  S = { k, el, K, q, back: el('g'), mid: el('g'), front: el('g'), Fa: bigArrow(k, FORCE, A), La: bigArrow(k, VEL, A), Ba: bigArrow(k, BFLD, A), labels: el('g') };
  S.lF = sym(el, FORCE, 'F', 'B', 21 * q, S.labels); S.lL = sym(el, VEL, 'L', '', 21 * q, S.labels); S.lB = sym(el, BFLD, 'B', '', 21 * q, S.labels);
  S.lphi = sym(el, INK, 'ϕ', '', 18 * q, S.labels); S.li = sym(el, INK, 'i', '', 18 * q, S.labels);
  // 위 고정점 손잡이
  S.grip = el('g', { style: 'cursor: grab' });
  el('circle', { r: 22 * q, fill: 'transparent' }, S.grip);
  el('circle', { r: 8 * q, fill: '#ffffff', stroke: VEL, 'stroke-width': 3 }, S.grip);
  let id = null;
  S.grip.addEventListener('pointerdown', ev => { ev.preventDefault(); ev.stopPropagation(); id = ev.pointerId; S.grip.setPointerCapture(id); });
  S.grip.addEventListener('pointermove', ev => {
    if (ev.pointerId !== id) return;
    const p = k.toSvg(ev); let best = phi(), bd = Infinity;
    for (let a = 0; a <= 180; a++) { const P = cam.p([L() / 2 * Math.cos(rad(a)), 0, L() / 2 * Math.sin(rad(a))]), d2 = (P[0] - p.x) ** 2 + (P[1] - p.y) ** 2; if (d2 < bd) { bd = d2; best = a; } }
    if (best !== phi()) { $('phi').value = best; draw(); }
  });
  for (const e of ['pointerup', 'pointercancel']) S.grip.addEventListener(e, () => { id = null; });
  orbit(bg, cam, draw, { pitchMin: -40, pitchMax: 80 });
  draw();
});

function fill() {
  const f = forces();
  $('Fval').innerHTML = tex(`\\textcolor{#840025}{F_B = iLB\\sin\\phi = ${sigTex(f.Fm)}\\ \\mathrm{N}}`);
  $('phival').innerHTML = `${tex('\\vec L')}과 ${tex('\\vec B')} 사이 각 ${tex(`\\phi = ${Math.round(f.ang)}^\\circ`)}`;
  $('iv').innerHTML = tex(`${sigTex(I())}\\ \\mathrm{A}`);
  $('Bv').innerHTML = tex(`${sigTex(Bx())}\\ \\mathrm{T}`);
  $('phiv').innerHTML = tex(`${phi()}^\\circ`);
  $('Lv').innerHTML = tex(`${sigTex(L())}\\ \\mathrm{m}`);
}

function draw() {
  fill();
  if (!S) return;
  const { el, q } = S, p = cam.p, f = forces(), d = f.d, h = L() / 2, P1 = d.map(c => c * h), P2 = d.map(c => -c * h);
  for (const g of [S.back, S.mid, S.front]) g.replaceChildren();
  // 받침대(나무 판), 위 가로대, 절연 막대
  const wood = [[-0.45, -0.28, Z0], [0.45, -0.28, Z0], [0.45, BACK, Z0], [-0.45, BACK, Z0]], board = [[-0.45, BACK, Z0], [0.45, BACK, Z0], [0.45, BACK, 0.3], [-0.45, BACK, 0.3]];
  el('polygon', { points: ptsAttr(wood.map(p)), fill: '#d8b98c', stroke: '#8a6a3e', 'stroke-width': 1.2 }, S.back);
  el('polygon', { points: ptsAttr(board.map(p)), fill: '#e6d3b3', stroke: '#8a6a3e', 'stroke-width': 1.2 }, S.back);
  // 자석 두 극. 앞(시점 쪽)에 있는 극을 나중에 그린다.
  const north = Bx() >= 0 ? -1 : 1, poles = [-1, 1].map(sg => ({ sg, d: p([sg * (GAP + 0.08), 0, 0])[2] })).sort((a, b) => b.d - a.d);
  const poleOf = sg => block(el, sg === poles[0].sg ? S.back : S.front, cam, sg < 0 ? [-GAP - 0.16, -GAP] : [GAP, GAP + 0.16], [-FACE, FACE], [Z0, FACE],
    { face: sg === north ? '#c9b4bd' : '#b3bcc6', label: sg === north ? 'N' : 'S', size: 24 * q });
  poleOf(poles[0].sg);
  // 자기장 선(x 방향, 두 극 사이). B_x = 0이면 그리지 않는다.
  if (Math.abs(Bx()) > 1e-9) for (const [y, z] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12], [0, -0.17], [0, 0.17]]) {
    const a = p([-GAP, y, z]), b = p([GAP, y, z]), s = Math.sign(Bx()), m = p([0.1 * s, y, z]), m0 = p([0, y, z]);
    el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: BFLD, 'stroke-width': 1.6, 'stroke-opacity': 0.55 }, S.back);
    const dx = m[0] - m0[0], dy = m[1] - m0[1], Lm = Math.hypot(dx, dy) || 1, ux = dx / Lm, uy = dy / Lm, hl = 9 * q;
    if (Lm > 0.5) el('polygon', { points: ptsAttr([[m[0], m[1]], [m[0] - ux * hl - uy * hl * 0.5, m[1] - uy * hl + ux * hl * 0.5], [m[0] - ux * hl + uy * hl * 0.5, m[1] - uy * hl - ux * hl * 0.5]]), fill: BFLD, 'fill-opacity': 0.7 }, S.back);
  }
  // 절연 막대: 뒤 판에서 y 방향으로 나와 두 고정점을 잡는다
  const rod = (a, b, g) => { const A = p(a), B = p(b); el('line', { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: '#3c4147', 'stroke-width': 9 * q, 'stroke-linecap': 'round' }, g); el('line', { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: '#9aa1a8', 'stroke-width': 5 * q, 'stroke-linecap': 'round' }, g); };
  rod([P1[0], BACK, P1[2]], P1, S.mid); rod([P2[0], BACK, P2[2]], P2, S.mid);
  // 도선. 가운데가 힘 방향(y)으로 밀려난 활꼴. 0.06 m × F/3 N.
  const bow = 0.06 * f.F[1] / FMAX, pts = Array.from({ length: 31 }, (_, j) => { const s = j / 30; return [P2[0] + (P1[0] - P2[0]) * s, bow * 4 * s * (1 - s), P2[2] + (P1[2] - P2[2]) * s]; });
  const W = pts.map(p);
  el('polyline', { points: ptsAttr(W), fill: 'none', stroke: '#6b4520', 'stroke-width': 6.5 * q, 'stroke-linecap': 'round' }, S.mid);
  el('polyline', { points: ptsAttr(W), fill: 'none', stroke: '#c8823f', 'stroke-width': 4.5 * q, 'stroke-linecap': 'round' }, S.mid);
  el('polyline', { points: ptsAttr(W), fill: 'none', stroke: '#efc18f', 'stroke-width': 1.3 * q, 'stroke-linecap': 'round' }, S.mid);
  for (const P of [P1, P2]) { const Q = p(P); el('circle', { cx: Q[0], cy: Q[1], r: 5 * q, fill: '#d9dde1', stroke: '#3c4147', 'stroke-width': 1.5 }, S.mid); }
  // 전류 방향 표시(도선 위 작은 화살촉 둘)
  if (Math.abs(I()) > 1e-9) for (const s of [0.3, 0.7]) {
    const a = p(pts[Math.round(s * 30)]), b = p(pts[Math.round(s * 30) + (I() > 0 ? 1 : -1)]), dx = b[0] - a[0], dy = b[1] - a[1], Lm = Math.hypot(dx, dy) || 1, ux = dx / Lm, uy = dy / Lm, hl = 9 * q;
    el('polygon', { points: ptsAttr([[a[0] + ux * hl, a[1] + uy * hl], [a[0] - uy * hl * 0.55, a[1] + ux * hl * 0.55], [a[0] + uy * hl * 0.55, a[1] - ux * hl * 0.55]]), fill: '#1a1a1a' }, S.mid);
  }
  poleOf(poles[1].sg);
  // 벡터. L은 도선 옆(xz 평면에서 도선에 수직으로 0.06 m 비킨 곳), B는 앞쪽 아래, F_B는 도선 가운데.
  const nrm = [-d[2], 0, d[0]], off = c => c.map((v, j) => v + nrm[j] * 0.07);
  const lsg = Math.sign(I() || 1), L0 = off(P2.map(c => c * lsg)), L1 = off(P1.map(c => c * lsg));
  if (Math.abs(I()) < 1e-9) S.La.set(0, 0, 0, 0); else arrow3(cam, S.La, L0, L1);
  const bs = Math.sign(Bx()), bl = 0.16 * Math.abs(Bx()), B0 = [-bl * bs, -FACE, Z0 + 0.04], B1 = [bl * bs, -FACE, Z0 + 0.04];
  if (Math.abs(Bx()) < 1e-9) S.Ba.set(0, 0, 0, 0); else arrow3(cam, S.Ba, B0, B1);
  const mid = pts[15], ft = [mid[0], mid[1] + 0.3 * f.F[1] / FMAX, mid[2]];
  const [Mp, Ft] = arrow3(cam, S.Fa, mid, ft);
  const tag = (t, from, tip, dd = 20) => { const dx = tip[0] - from[0], dy = tip[1] - from[1], Lm = Math.hypot(dx, dy); t.style.display = Lm > 10 * q ? '' : 'none'; if (Lm > 0) place(t, tip[0] + dx / Lm * dd * q, tip[1] + dy / Lm * dd * q + 7 * q); };
  tag(S.lF, Mp, Ft, 24);
  const Lp0 = p(L0), Lp1 = p(L1); tag(S.lL, Lp0, Lp1); if (Math.abs(I()) < 1e-9) S.lL.style.display = 'none';
  const Bp0 = p(B0), Bp1 = p(B1); tag(S.lB, Bp0, Bp1); if (Math.abs(Bx()) < 1e-9) S.lB.style.display = 'none';
  // i 이름은 첫 전류 화살촉 옆(도선에 수직으로 비킨 쪽의 반대)
  const ii = p(pts[Math.round(0.3 * 30)].map((v, j) => v - nrm[j] * 0.05)); place(S.li, ii[0], ii[1] + 6 * q); S.li.style.display = Math.abs(I()) > 1e-9 ? '' : 'none';
  // ϕ 호. 도선 가운데에서 B 방향부터 전류 방향까지(xz 평면, 반지름 0.06 m)
  const a0 = bs >= 0 ? 0 : Math.PI, a1 = Math.atan2(f.cur[2], f.cur[0]);
  let da = a1 - a0; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
  const ra = 0.055, arc = Array.from({ length: 21 }, (_, j) => p([mid[0] + ra * Math.cos(a0 + da * j / 20), mid[1], mid[2] + ra * Math.sin(a0 + da * j / 20)]));
  if (Math.abs(da) > 0.05 && Math.abs(Bx()) > 1e-9 && Math.abs(I()) > 1e-9) {
    el('polyline', { points: ptsAttr(arc), fill: 'none', stroke: INK, 'stroke-width': 1.8 }, S.front);
    const am = p([mid[0] + (ra + 0.035) * Math.cos(a0 + da / 2), mid[1], mid[2] + (ra + 0.035) * Math.sin(a0 + da / 2)]);
    place(S.lphi, am[0], am[1] + 6 * q); S.lphi.style.display = '';
  } else S.lphi.style.display = 'none';
  const G = p(P1); S.grip.setAttribute('transform', `translate(${G[0].toFixed(1)},${G[1].toFixed(1)})`);
  for (const e of [S.Fa.g, S.La.g, S.Ba.g, S.labels, S.grip]) e.parentNode.appendChild(e);
  declutter([S.lF, S.lL, S.lB, S.li, S.lphi, ...S.back.querySelectorAll('text'), ...S.front.querySelectorAll('text')], [readoutRect(), S.grip.lastChild.getBoundingClientRect()]);
}

$('reset').addEventListener('click', () => {
  for (const id of ['i', 'B', 'phi', 'L']) $(id).value = START[id];
  cam.yaw = START.yaw; cam.pitch = START.pitch; draw();
});
for (const id of ['i', 'B', 'phi', 'L']) $(id).addEventListener('input', draw);
