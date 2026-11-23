// 6장 "등속 원운동의 힘" 시뮬레이션(공용 틀 core/simshell.js). 마찰 없는 얼음 위에서 질량 m인 퍽이 가운데 말뚝에 매인 줄에 끌려
// 반지름 R인 원을 일정한 속력 v로 반시계 방향으로 돈다(교재 그림 6.3.1을 위에서 본 배치).
// 퍽을 원의 중심 쪽으로 끄는 힘은 줄의 장력 T 하나뿐이고 이것이 구심력이다. 크기는 F = mv²/R (6.3.2), 가속도는 a = v²/R (6.3.1)이다.
// 왼쪽은 얼음 위 말뚝·줄·퍽과 접선 방향 속도 v(파랑), 말뚝에서 퍽을 지나 바깥쪽을 향하는 지름 방향 축 r(점선)이다.
// 오른쪽 흰 카드는 퍽과 함께 도는 축 r을 가로로 펴서 그린 퍽의 힘 그림이다(교재 6.3, 힘을 퍽과 함께 움직이는 지름 방향 축 위에 그린다). 장력 T(주황)는 −r 쪽(중심 쪽), v는 r에 수직이다.
// T 화살표는 가장 큰 T(m = 1 kg, v = 3 m/s, R = 1 m에서 9 N)가 오른쪽 칸에 다 들어가는 한 배율로 그리므로 v를 두 배로 하면 T가 네 배로 길어진다.
// v는 slider나 v 화살표 끝 손잡이로, R은 slider나 퍽을 중심 쪽이나 바깥쪽으로 끌어 바꾼다. 바꿔도 퍽은 같은 각 자리에 있고 재생은 이어진다.
// "줄 끊기"를 누르면 그 순간부터 T = 0이 되어 퍽은 그 자리의 속도로 곧게 미끄러진다(교재 6.3, 중심 쪽 힘이 없으면 직선으로 나간다). 장면 밖으로 나가면 멈춘다.
// 장면 축척은 R = 2 m인 원의 지름이 얼음판 높이의 90%가 되도록 정하고, 속도 화살표 길이는 v × 0.4 s를 그 축척으로 그린 것이다.
// 퍽의 각은 θ = θ₀ + (v/R) t로 바로 계산하고, 줄을 끊은 뒤의 위치는 끊은 자리에서 등속 직선으로 계산한다(오차 없음).
import { centripetal } from './forces.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { sym, halo } from './scenery.js';

const R_MAX = 2, R_MIN = 1, V_MAX = 3, M_MAX = 1, T_MAX = M_MAX * V_MAX ** 2 / R_MIN, TV = 0.4, RH = 112;   // RH는 읽기 칸 아래 끝(px). 넓은 화면은 오른쪽 위, 좁은 화면은 왼쪽 위에 있다
const $ = id => document.getElementById(id);
const m = () => Number($('m').value), V = () => Number($('v').value), Rm = () => Number($('R').value);
let t = 0, th = 0, cut = null, held = null;   // th는 +x에서 반시계로 잰 퍽의 각(rad), cut은 줄을 끊은 순간의 시각·자리·방향
let S = null;   // 장면. 화면 크기가 바뀌면 stage가 다시 만든다.

stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240)), wide = w >= 1.45 * h;
  // 넓은 화면은 왼쪽에 얼음판, 오른쪽에 힘 그림. 좁은 화면은 위아래로 쌓는다.
  // 좁은 화면은 읽기 칸(왼쪽 위, 아래 끝 RH) 아래에 얼음판을 두고 그 아래에 힘 그림 카드를 둔다.
  const y0 = wide ? 0 : RH, side = wide ? h : Math.min(w, h - RH - 190), top = y0 + side, Rpx = 0.45 * side, P = Rpx / R_MAX;
  const cx = wide ? Math.max(h / 2, Rpx + 60 * K) : w / 2, cy = y0 + side / 2;
  // 힘 그림 칸(흰 카드). 넓은 화면은 원 오른쪽(읽기 칸은 오른쪽 위로 옮겨 카드 위에 둔다), 좁은 화면은 아래.
  const card = wide ? { x: cx + Rpx + 64 * K, y: RH, w: w - (cx + Rpx + 64 * K) - 16, h: h - RH - 16 } : { x: 10, y: top + 12, w: w - 20, h: h - top - 22 };
  const fx = card.x + card.w - 64 * K, fy = card.y + 0.62 * card.h, xa0 = card.x + 22;
  el('defs').innerHTML = `
    <linearGradient id="ice6" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f3f8fc"/><stop offset="1" stop-color="#dfeaf3"/></linearGradient>
    <radialGradient id="peg6" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#eef1f4"/><stop offset="1" stop-color="#7b8590"/></radialGradient>
    <radialGradient id="puck6" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#4a4a4a"/><stop offset="1" stop-color="#111111"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#ice6)' });
  // 얼음 위 스케이트 자국. 정해진 씨앗의 난수로 매번 같은 자리에 긋는다.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 28; i++) {
    const r = 60 + 260 * rnd(), a = 6.28 * rnd(), da = 0.15 + 0.35 * rnd(), x0 = w * rnd(), y0 = h * rnd();
    el('path', { d: `M${(x0 + r * Math.cos(a)).toFixed(1)},${(y0 + r * Math.sin(a)).toFixed(1)} A${r.toFixed(1)},${r.toFixed(1)} 0 0 1 ${(x0 + r * Math.cos(a + da)).toFixed(1)},${(y0 + r * Math.sin(a + da)).toFixed(1)}`,
      fill: 'none', stroke: '#ffffff', 'stroke-width': 1 + 1.5 * rnd(), opacity: 0.8 });
  }
  const path = el('circle', { cx, cy, fill: 'none', stroke: '#9fb0bf', 'stroke-width': 1.6, 'stroke-dasharray': '7 6' });
  const trail = el('line', { stroke: '#9fb0bf', 'stroke-width': 1.6, 'stroke-dasharray': '2 5' });
  const axis = k.arrow('gray', 1.6, '6 5'), axisLab = sym(k, '#5d5d5d', 'r', '', 18 * K);
  const rope = { stroke: '#4a3b2c', 'stroke-width': 2.4 * K, 'stroke-linecap': 'round', fill: 'none' };
  const string = el('line', rope), tailPeg = el('path', rope), tailPuck = el('path', rope);
  el('circle', { cx: cx + 1.5, cy: cy + 2, r: 8 * K, fill: '#00000022' });
  el('circle', { cx, cy, r: 7.5 * K, fill: 'url(#peg6)', stroke: '#4c565f', 'stroke-width': 1.2 });
  const Rlab = sym(k, COLOR.ink, 'R', '', 18 * K);
  const puck = el('g', { style: 'cursor: grab' });
  const pr = 11 * K;
  el('circle', { cx: 1.5, cy: 2, r: pr, fill: '#00000030' }, puck);
  el('circle', { r: pr, fill: 'url(#puck6)' }, puck);
  el('circle', { r: 0.72 * pr, fill: 'none', stroke: '#5a5a5a', 'stroke-width': 1 }, puck);
  // 오른쪽 힘 그림. 흰 카드 위에 가로 축 r(오른쪽이 바깥), 그 위의 퍽, 왼쪽 끝 "중심 쪽".
  el('rect', { x: card.x, y: card.y, width: card.w, height: card.h, rx: 10, fill: '#ffffff', 'fill-opacity': 0.82, stroke: '#c9d5df', 'stroke-width': 1.2 });
  const fAxis = k.arrow('gray', 1.6, '6 5');
  set(fAxis, { x1: xa0, y1: fy, x2: fx + 52 * K, y2: fy });
  const fAxisLab = sym(k, '#5d5d5d', 'r', '', 18 * K);
  set(fAxisLab, { x: fx + 60 * K, y: fy + 6 * K }); fAxisLab.setAttribute('text-anchor', 'start');
  halo(el('text', { x: xa0, y: fy + 26 * Math.sqrt(K), 'font-size': 14 * Math.sqrt(K), fill: '#5d5d5d' })).textContent = '중심 쪽';
  const fv = bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 15 * K, hw: 18 * K }), fT = bigArrow(k, COLOR.b, { bw: 9 * K, hl: 20 * K, hw: 24 * K });
  const fpuck = el('g', { transform: `translate(${fx.toFixed(1)},${fy.toFixed(1)})` });
  el('circle', { r: pr, fill: 'url(#puck6)' }, fpuck);
  el('circle', { r: 0.72 * pr, fill: 'none', stroke: '#5a5a5a', 'stroke-width': 1 }, fpuck);
  S = { el, set, toSvg: k.toSvg, K, w, h, wide, P, cx, cy, fx, fy, cardX: card.x, cardY: card.y, sT: (fx - xa0 - 24 * K) / T_MAX, path, trail, axis, axisLab, string, tailPeg, tailPuck, Rlab, puck, fv, fT,
    v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 15 * K, hw: 18 * K }),
    LB: { v: sym(k, COLOR.vel, 'v', '', 20 * K), fv: sym(k, COLOR.vel, 'v', '', 20 * K), fT: sym(k, COLOR.b, 'T', '', 22 * K) } };
  // v 화살표 끝 손잡이. 퍽과 손잡이를 누르면 장면 svg가 포인터를 잡아, 끄는 동안 장면을 다시 그려도 끌기가 이어진다.
  S.grip = el('circle', { r: 9 * K, fill: '#ffffff', 'fill-opacity': 0.35, stroke: COLOR.vel, 'stroke-width': 3, style: 'cursor: grab' });
  for (const [g, which] of [[puck, 'R'], [S.grip, 'v']]) g.addEventListener('pointerdown', ev => {
    ev.preventDefault();
    if (cut) restore();
    held = which; $('scene').setPointerCapture(ev.pointerId); g.style.cursor = 'grabbing';
  });
  draw();
});
// 퍽을 끌면 말뚝에서 포인터까지 거리로 R을, v 손잡이를 끌면 접선 방향 길이로 v를 정한다.
$('scene').addEventListener('pointermove', ev => {
  if (!held || !S) return;
  const p = S.toSvg(ev), q = pos();
  const [id, val] = held === 'R'
    ? ['R', Math.max(R_MIN, Math.min(R_MAX, Math.round(Math.hypot(p.x - S.cx, p.y - S.cy) / S.P * 10) / 10))]
    : ['v', Math.max(1, Math.min(V_MAX, Math.round(((p.x - q.x) * q.ux + (p.y - q.y) * q.uy) / (TV * S.P) * 2) / 2))];
  if (Math.abs(val - Number($(id).value)) > 1e-9) { $(id).value = val; $(id).dispatchEvent(new Event('input')); }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => {
  if (!held) return;
  held = null;
  if (S) { S.puck.style.cursor = 'grab'; S.grip.style.cursor = 'grab'; }
});

// 지금 퍽의 화면 자리(x, y), 속도 방향(ux, uy), 말뚝에서 퍽 쪽 지름 방향(rx, ry). 화면 y는 아래가 +다.
function pos() {
  const { cx, cy, P } = S;
  if (!cut) {
    const R = Rm() * P, c = Math.cos(th), s = Math.sin(th);
    return { x: cx + R * c, y: cy - R * s, ux: -s, uy: -c, rx: c, ry: -s };
  }
  const d = V() * P * (t - cut.t), x = cut.x + cut.ux * d, y = cut.y + cut.uy * d, L = Math.hypot(x - cx, y - cy);
  return { x, y, ux: cut.ux, uy: cut.uy, rx: (x - cx) / L, ry: (y - cy) / L };
}
const off = q => q.x < -20 || q.y < -20 || q.x > (S.wide ? S.cardX : S.w + 20) || q.y > (S.wide ? S.h + 20 : S.cardY);

function draw() {
  if (!S) return;
  const { K, P, cx, cy, set } = S, q = pos(), c = centripetal(m(), V(), Rm()), T = cut ? 0 : c.F, a = cut ? 0 : c.a, show = (e, on) => { e.style.display = on ? '' : 'none'; };
  set(S.path, { r: Rm() * P });
  set(S.puck, { transform: `translate(${q.x.toFixed(1)},${q.y.toFixed(1)})` });
  // 줄. 끊기 전에는 말뚝에서 퍽까지, 끊은 뒤에는 말뚝과 퍽에 짧은 꼬리만 남는다.
  show(S.string, !cut); show(S.tailPeg, !!cut); show(S.tailPuck, !!cut); show(S.Rlab, !cut);
  if (!cut) {
    set(S.string, { x1: cx, y1: cy, x2: q.x, y2: q.y });
    set(S.Rlab, { x: (cx + q.x) / 2 - q.ry * 16 * K, y: (cy + q.y) / 2 + q.rx * 16 * K + 6 * K });
  } else {
    const L = 0.3 * cut.R, nx = -cut.ry, ny = cut.rx;
    S.tailPeg.setAttribute('d', `M${cx},${cy} q${(cut.rx * L / 2 + nx * 8 * K).toFixed(1)},${(cut.ry * L / 2 + ny * 8 * K).toFixed(1)} ${(cut.rx * L).toFixed(1)},${(cut.ry * L).toFixed(1)}`);
    const L2 = 0.18 * cut.R;
    S.tailPuck.setAttribute('d', `M${q.x.toFixed(1)},${q.y.toFixed(1)} q${(-q.ux * L2 / 2 + 6 * K).toFixed(1)},${(-q.uy * L2 / 2 - 6 * K).toFixed(1)} ${(-q.ux * L2).toFixed(1)},${(-q.uy * L2).toFixed(1)}`);
    set(S.trail, { x1: cut.x, y1: cut.y, x2: q.x, y2: q.y });
  }
  show(S.trail, !!cut);
  // 지름 방향 축 r. 말뚝에서 퍽을 지나 바깥으로 46K px 더.
  const ex = q.x + q.rx * 46 * K, ey = q.y + q.ry * 46 * K;
  set(S.axis, { x1: cx, y1: cy, x2: ex, y2: ey });
  set(S.axisLab, { x: ex + q.rx * 14 * K, y: ey + q.ry * 14 * K + 6 * K });
  // 속도 v. 퍽에서 접선 방향으로 v × 0.4 s.
  const L = V() * TV * P, tx = q.x + q.ux * L, ty = q.y + q.uy * L;
  S.v.set(q.x, q.y, tx, ty);
  set(S.grip, { cx: tx, cy: ty });
  set(S.LB.v, { x: tx + q.ux * 18 * K, y: ty + q.uy * 18 * K + 7 * K });
  // 오른쪽 힘 그림. T는 −r 쪽, v는 r 성분과 r에 수직인 성분으로 나눠 그린다(끊기 전에는 수직 성분만 있다).
  const { fx, fy, sT } = S, vr = q.ux * q.rx + q.uy * q.ry, vth = q.ux * q.ry - q.uy * q.rx;
  S.fT.set(fx, fy, fx - T * sT, fy);
  set(S.LB.fT, { x: fx - T * sT / 2, y: fy - 18 * K }); show(S.LB.fT, T * sT >= 24 * K);
  S.fv.set(fx, fy, fx + vr * L, fy - vth * L);
  set(S.LB.fv, { x: fx + vr * L + 16 * K, y: fy - vth * L + 6 * K });
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('mval').innerHTML = tex(`${fmt(m())}\\ \\mathrm{kg}`);
  $('vval').innerHTML = tex(`${fmt(V())}\\ \\mathrm{m/s}`);
  $('Rval').innerHTML = tex(`${fmt(Rm())}\\ \\mathrm{m}`);
  $('Fval').innerHTML = tex(`\\textcolor{#840025}{F = T = ${fmt(T, 2)}\\ \\mathrm{N}}`);
  $('aval').innerHTML = tex(`a = ${fmt(a, 2)}\\ \\mathrm{m/s^2}`);
  $('cut').disabled = !!cut;
}

// 줄을 다시 매고 처음 자리(θ = 0)로.
function restore() { t = 0; th = 0; cut = null; draw(); }
const ck = clock({
  step(dt) {
    if (!S) return false;
    t += dt;
    if (!cut) { th = (th + V() / Rm() * dt) % (2 * Math.PI); draw(); return true; }
    draw();
    return !off(pos());
  },
  reset: restore,
  ended: () => !!cut && !!S && off(pos()),
});
$('cut').addEventListener('click', () => {
  if (cut || !S) return;
  const q = pos();
  cut = { t, x: q.x, y: q.y, ux: q.ux, uy: q.uy, rx: q.rx, ry: q.ry, R: Rm() * S.P };
  draw();
});
for (const id of ['m', 'v', 'R']) $(id).addEventListener('input', () => { if (cut) { ck.stop(); restore(); } else draw(); });
restore();
