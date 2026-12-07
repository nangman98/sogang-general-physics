// 28장 "자기장 속 원운동" 시뮬레이션(공용 틀 core/simshell.js, 장면 도우미 view.js, 계산 magnet.js).
// 균일한 자기장 B는 −z 방향이고 처음 시점은 +z 쪽에서 내려다본 것이라 B가 종이 안쪽(분홍 ×)이다(교재 그림 28.4.1을 종이 안쪽 B로 바꾼 이론 쪽 그림과 같다).
// 입자(양성자 또는 전자)는 원의 맨 아래에서 출발하고 속도와 B 사이 각이 ϕ다. v⊥ = v sin ϕ로 반지름 r = mv⊥/(|q|B) (28.4.3, 28.4.7)의 원을 돌고
// v∥ = v cos ϕ로 B 방향을 따라 나아가 나선(교재 그림 28.4.2)을 그린다. 회전 방향은 ω = −(q/m)B로 양성자는 시계 반대 방향, 전자는 시계 방향이다(B 방향을 바라볼 때).
// ϕ가 90°가 아니면 시점을 비스듬히(내려다보는 각 25°, z축 둘레 −30°) 내려 나선이 보이게 한다. 빈 곳을 끌면 시점이 돈다. 나선은 B 방향 길이 2(장면 단위)를 지나면 처음 높이로 돌아와 계속된다.
// 장면 단위 1은 지금 입자와 B에서 v = 10⁷ m/s일 때 반지름의 1/1.2이다. 그래서 v를 바꾸면 원 크기가 바뀌고 입자나 B를 바꾸면 축척 막대의 길이 값이 바뀐다.
// 실제 주기는 10⁻¹⁰–10⁻⁵ s라 화면에서는 한 바퀴를 3 s(1× 배속)로 늦춰 보인다. 읽기 칸은 r(빨간 식), T와 f (28.4.4, 28.4.5), 나선 간격 p = v∥T다.
import { circulate, M_P, M_E, E_CHARGE, sigTex } from './magnet.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { camera, orbit, scaleOf, sym, place, particle, arrow3, ptsAttr, halo, rad, declutter, readoutRect, BFLD, VEL, FORCE, INK } from './view.js';
const narrowRead = () => innerWidth < 700;   // 좁은 화면에서는 읽기 칸 식을 줄인다

const LAP = 3, ZH = 1.0, VMAX = 1e7;
const $ = id => document.getElementById(id);
const kind = () => $('kind').value, v = () => Number($('v').value) * 1e6, B = () => Number($('B').value), phi = () => Number($('phi').value);
const mq = () => (kind() === 'p' ? [M_P, E_CHARGE] : [M_E, -E_CHARGE]);
const cam = camera({ yaw: 0, pitch: 90 });
let S = null, rev = 0, z0 = 0, trail = [];   // rev: 지금까지 돈 바퀴 수, z0: 이번 나선의 시작 높이

const state = () => { const [m, q] = mq(); return { ...circulate(m, q, v(), B(), phi()), unit: circulate(m, q, VMAX, B(), 90).r / 1.2, q }; };
// 지금 바퀴 수 n에서의 입자 위치(장면 단위). 원 중심은 z축 위, 맨 아래(−y)에서 출발.
function posAt(n, st = state()) {
  const sg = st.q > 0 ? 1 : -1, a = -Math.PI / 2 + sg * 2 * Math.PI * n, r = st.r / st.unit;
  return [r * Math.cos(a), r * Math.sin(a), z0 - (st.p / st.unit) * n];
}

fill();
stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h), q = Math.sqrt(K);
  el('defs').innerHTML = `<radialGradient id="bg28c" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="#fbf7fa"/><stop offset="1" stop-color="#eef0f5"/></radialGradient>`;
  const bg = el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg28c)' });
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700, top = narrow ? rb.bottom - box.top + 6 : 0;
  Object.assign(cam, { s: Math.min(w * 0.3, (h - top - 20) / 2 / 1.62), cx: narrow ? w / 2 : w * 0.58, cy: top + (h - top) * 0.5 });
  const A = { bw: 6 * q, hl: 15 * q, hw: 18 * q };
  S = { k, el, K, q, field: el('g'), path: el('polyline', { fill: 'none', stroke: '#000000', 'stroke-width': 2, 'stroke-opacity': 0.55, 'stroke-linejoin': 'round' }),
    rad: el('g'), F: bigArrow(k, FORCE, A), v: bigArrow(k, VEL, A), dot: particle(el), labels: el('g'), bar: el('g') };
  S.lv = sym(el, VEL, 'v', '', 21 * q, S.labels); S.lF = sym(el, FORCE, 'F', 'B', 21 * q, S.labels); S.lr = sym(el, INK, 'r', '', 19 * q, S.labels);
  S.lB = sym(el, BFLD, 'B', '', 21 * q, S.labels);
  orbit(bg, cam, draw, { pitchMin: 5, pitchMax: 90 });
  draw();
});

function fill() {
  const st = state();
  $('rval').innerHTML = tex(`\\textcolor{#840025}{r = ${sigTex(st.r)}\\ \\mathrm{m}}`);
  $('Tval').innerHTML = narrowRead() ? `${tex(`T = ${sigTex(st.T)}\\ \\mathrm{s}`)}<br>${tex(`f = ${sigTex(st.f)}\\ \\mathrm{Hz}`)}` : tex(`T = ${sigTex(st.T)}\\ \\mathrm{s},\\ \\ f = ${sigTex(st.f)}\\ \\mathrm{Hz}`);
  $('pval').innerHTML = `나선 간격 ${tex(`p = ${sigTex(Math.abs(st.p) < 1e-9 * st.unit ? 0 : Math.abs(st.p))}\\ \\mathrm{m}`)}`;
  $('vv').innerHTML = tex(`${sigTex(v())}\\ \\mathrm{m/s}`);
  $('Bv').innerHTML = tex(`${sigTex(B())}\\ \\mathrm{T}`);
  $('phiv').innerHTML = tex(`${phi()}^\\circ`);
}

// 축척 막대 길이(m)와 글. 장면 단위 0.6 이하인 1·2·5 값.
function scaleBar(unit) {
  const want = 0.6 * unit, e = 10 ** Math.floor(Math.log10(want)), m = [5, 2, 1].map(d => d * e).find(x => x <= want * (1 + 1e-9));
  const [f, u] = m >= 1 ? [1, 'm'] : m >= 1e-2 ? [1e2, 'cm'] : m >= 1e-3 ? [1e3, 'mm'] : [1e6, 'µm'];
  return { m, label: `${+(m * f).toPrecision(3)} ${u}` };
}

function draw() {
  fill();
  if (!S) return;
  const { el, q } = S, p = cam.p, st = state();
  // 자기장 선(−z 방향). 거의 시선 방향이면 ×로 그린다.
  S.field.replaceChildren();
  const top3 = p([0, 0, ZH]), bot3 = p([0, 0, -ZH]), along = Math.hypot(bot3[0] - top3[0], bot3[1] - top3[1]);
  const nn = along < 20 ? 3 : 2, sp0 = along < 20 ? 0.4 : 0.55;   // 시선 방향이면 7 × 7 개의 ×, 비스듬하면 5 × 5 개의 선
  for (let i = -nn; i <= nn; i++) for (let j = -nn; j <= nn; j++) {
    const x = i * sp0, y = j * sp0;
    if (along < 20) {
      const [X, Y] = p([x, y, 0]), c = 6 * q;
      el('path', { d: `M${X - c},${Y - c} L${X + c},${Y + c} M${X + c},${Y - c} L${X - c},${Y + c}`, stroke: BFLD, 'stroke-width': 2, 'stroke-opacity': 0.75 }, S.field);
    } else {
      const a = p([x, y, ZH]), b = p([x, y, -ZH]), m = p([x, y, -0.25]), m0 = p([x, y, -0.1]);
      el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: BFLD, 'stroke-width': 1.4, 'stroke-opacity': 0.45 }, S.field);
      const dx = m[0] - m0[0], dy = m[1] - m0[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, hl = 8 * q;
      el('polygon', { points: ptsAttr([[m[0], m[1]], [m[0] - ux * hl - uy * hl * 0.5, m[1] - uy * hl + ux * hl * 0.5], [m[0] - ux * hl + uy * hl * 0.5, m[1] - uy * hl - ux * hl * 0.5]]), fill: BFLD, 'fill-opacity': 0.6 }, S.field);
    }
  }
  // B 이름: 시선 방향이면 장면 오른쪽 위 × 옆, 비스듬하면 오른쪽 위 선 끝
  const bl = along < 20 ? p([1.42, 1.2, 0]) : p([1.2, 1.2, -ZH]);
  place(S.lB, bl[0] + (along < 20 ? 0 : 16 * q), bl[1] + 7 * q);
  // 자취와 입자
  const P = posAt(rev, st);
  S.path.setAttribute('points', ptsAttr(trail.concat([P]).map(p)));
  const C = [0, 0, P[2]], Pp = p(P), Cp = p(C);
  // 반지름(점선)과 중심
  S.rad.replaceChildren();
  const rpx = Math.hypot(Pp[0] - Cp[0], Pp[1] - Cp[1]);
  if (rpx > 4) {
    el('line', { x1: Cp[0], y1: Cp[1], x2: Pp[0], y2: Pp[1], stroke: INK, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, S.rad);
    el('circle', { cx: Cp[0], cy: Cp[1], r: 3 * q, fill: INK }, S.rad);
  }
  // 속도(접선 v⊥ + B 방향 v∥)와 자기력(중심 쪽). 길이는 v가 10⁷ m/s일 때 0.5, F는 같은 v에서의 최대 힘일 때 0.5.
  const sg = st.q > 0 ? 1 : -1, a = Math.atan2(P[1], P[0]), tdir = [-Math.sin(a) * sg, Math.cos(a) * sg, 0];
  const lv = 0.5 * v() / VMAX, sp = Math.sin(rad(phi())), cp = Math.cos(rad(phi()));
  const vt = [P[0] + lv * (tdir[0] * sp), P[1] + lv * (tdir[1] * sp), P[2] - lv * cp];
  const lf = 0.5 * v() * sp / VMAX, ft = [P[0] - Math.cos(a) * lf, P[1] - Math.sin(a) * lf, P[2]];
  const [, Vt] = arrow3(cam, S.v, P, vt), [, Ft] = arrow3(cam, S.F, P, ft);
  const tag = (t, tip, d = 20) => {
    const dx = tip[0] - Pp[0], dy = tip[1] - Pp[1], L = Math.hypot(dx, dy);
    t.style.display = L > 12 * q ? '' : 'none';
    if (L > 0) place(t, tip[0] + dx / L * d * q, tip[1] + dy / L * d * q + 7 * q);
  };
  tag(S.lv, Vt); tag(S.lF, Ft, 22);
  // r 이름은 반지름 선의 중심 쪽 1/4 지점에서 선에 수직으로 비킨다. 원이 작으면 숨긴다.
  const ux = (Pp[0] - Cp[0]) / (rpx || 1), uy = (Pp[1] - Cp[1]) / (rpx || 1), Fpx = Math.hypot(Ft[0] - Pp[0], Ft[1] - Pp[1]);
  place(S.lr, Cp[0] + ux * rpx * 0.25 - uy * 15 * q, Cp[1] + uy * rpx * 0.25 + ux * 15 * q + 6 * q);
  S.lr.style.display = rpx - Fpx - 22 * q > 0.25 * rpx + 14 * q && rpx > 50 * q ? '' : 'none';
  S.dot.set(Pp[0], Pp[1], 11 * q, st.q);
  // 축척 막대(xy 평면, 장면 왼쪽 아래)
  S.bar.replaceChildren();
  const sb = scaleBar(st.unit), x0 = -1.2, y0 = -1.45, b0 = p([x0, y0, ZH * (along < 20 ? 0 : 1)]), b1 = p([x0 + sb.m / st.unit, y0, ZH * (along < 20 ? 0 : 1)]);
  el('line', { x1: b0[0], y1: b0[1], x2: b1[0], y2: b1[1], stroke: INK, 'stroke-width': 3 }, S.bar);
  for (const e of [b0, b1]) el('line', { x1: e[0], y1: e[1] - 6, x2: e[0], y2: e[1] + 6, stroke: INK, 'stroke-width': 2 }, S.bar);
  halo(el('text', { x: (b0[0] + b1[0]) / 2, y: (b0[1] + b1[1]) / 2 - 10, 'text-anchor': 'middle', 'font-size': 15 * q, fill: INK }, S.bar), 3).textContent = sb.label;
  for (const e of [S.dot.g, S.labels]) e.parentNode.appendChild(e);
  declutter([S.lv, S.lF, S.lr, S.lB, ...S.bar.querySelectorAll('text')], [readoutRect(), S.dot.g.getBoundingClientRect()]);
}

// 처음으로. 자취를 지우고 맨 아래에서 다시 출발한다.
function restart() { rev = 0; z0 = phi() < 90 ? ZH * 0.9 : phi() > 90 ? -ZH * 0.9 : 0; trail = []; draw(); }
clock({
  step(dt) {
    const st = state(), dn = dt / LAP, steps = Math.max(1, Math.ceil(dn * 72));
    for (let j = 0; j < steps; j++) {
      rev += dn / steps;
      const P = posAt(rev, st);
      if (Math.abs(P[2]) > ZH) { z0 = -Math.sign(P[2]) * ZH * 0.98 + (st.p / st.unit) * rev; trail = []; }
      trail.push(posAt(rev, st));
    }
    const keep = Math.abs(phi() - 90) < 0.5 ? 72 : 72 * 5;   // 원은 한 바퀴, 나선은 다섯 바퀴의 자취
    if (trail.length > keep) trail = trail.slice(-keep);
    draw();
    return true;
  },
  reset: restart,
});
$('phi').addEventListener('input', () => {
  if (phi() === 90) { cam.pitch = 90; cam.yaw = 0; } else if (cam.pitch > 80) { cam.pitch = 25; cam.yaw = -30; }
  restart();
});
for (const id of ['v', 'B']) $(id).addEventListener('input', restart);
$('kind').addEventListener('change', restart);
restart();
