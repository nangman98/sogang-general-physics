// 8장 "에너지 보존" 시뮬레이션(공용 틀 core/simshell.js). 각 30°인 경사면에서 질량 2.0 kg인 나무 상자가 처음 속력 v0로 미끄러져 내려간다(m, g는 맨 위 식 옆).
// 경사면과 상자 사이에 운동 마찰력 f_k가 있고, 바깥 힘 F가 경사면을 따라 상자를 민다(아래쪽이 +). 계는 상자–경사면–지구다.
// 상자가 d만큼 내려가면 바깥 힘이 한 일은 W = F d, 열에너지 증가는 ΔE_th = f_k d (8.4.7)이고 내부 에너지 변화는 없다(ΔE_int = 0).
// 그래서 W = ΔE_mec + ΔE_th (8.5.1)이다. F = 0이면 고립계라 ΔE_mec + ΔE_th = 0 (8.5.2)이다.
// 높이 y는 경사면의 4 m 눈금(끝점)을 0으로 잰다(U = mgy). 출발 순간이 1, 지금이 2다.
// 장면 왼쪽은 경사면(1 m마다 눈금)과 출발 자리의 흐린 상자(1), 지금 상자(2), F·f_k(주황)와 v(파랑) 화살표, 상자가 지나며 데운 면(분홍)이다.
// 오른쪽은 두 순간의 U(주황), K(파랑), E_th(분홍)를 쌓은 막대다. 막대 1의 맨 위에 점선을 긋고, 막대 2 옆에 점선에서 막대 2 맨 위까지 W 화살표를 단다.
// 상자가 4 m 눈금에 닿거나 멈추면(v = 0) 끝난다. 멈춘 상자는 그대로 서 있다(F ≥ −8 N이라 mg sin 30° = 9.8 N보다 작아 위로 끌려가지 않는다).
// F는 slider나 F 화살표 끝 손잡이를 경사면을 따라 끌어 바꾼다(0.5 N 단위). 무엇을 바꾸든 처음으로 돌아간다.
// 가속도가 일정하므로 위치와 속력은 정확한 식으로 계산한다(conserve.js rampAt). 글자·화살표는 장면 높이에 맞춰 함께 키운다(배율 K, 1.8배까지).
import { G, rampAccel, rampEnd, rampAt, rampEnergy } from './conserve.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, nice } from '../../core/simshell.js';
import { paints, halo, sub, energyColumns } from './scenery.js';

const MASS = 2, TH = Math.PI / 6, D = 4, F_MAX = 8;
const $ = id => document.getElementById(id);
const IT = s => `<tspan font-style="italic" font-family="Times New Roman, serif">${s}</tspan>`;
const par = () => ({ m: MASS, th: TH, f: Number($('f').value), F: Number($('F').value), v0: Number($('v0').value), D, y0: D * Math.sin(TH) });
let t = 0, top = 1, drag = false;
let S = null;   // 장면. 화면 크기가 바뀌면 stage가 다시 만든다.

$('Wval').innerHTML = tex('W = -00.00\\ \\mathrm{J}'); $('Mval').innerHTML = tex('\\Delta E_{\\text{mec}} = -00.00\\ \\mathrm{J}');
$('Tval').innerHTML = tex('\\Delta E_{\\text{th}} = 00.00\\ \\mathrm{J}');
stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240, w / 330)), q = Math.sqrt(K);
  const ro = document.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect();
  const RX = ro.right - sv.left, RB = ro.bottom - sv.top;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#sky)' });
  // 넓으면 경사면을 수치 칸 오른쪽에, 막대를 맨 오른쪽에 둔다. 좁으면 경사면을 수치 칸 아래에, 막대를 그 아래에 둔다.
  const wide = w > 700, CW = wide ? Math.min(0.27 * w, 300 * q) : w;
  const FY = wide ? h - 24 * q : RB + 0.52 * (h - RB);
  const XL = wide ? RX + 80 * q : 14 * q, XR = wide ? w - CW - 10 * q : w - 14 * q, YT = wide ? 64 * q : RB + 56 * q;
  // 경사면 면은 눈금 −0.5 m에서 바닥(5 m)까지다. 1 m의 길이(px)는 가로·세로에 다 들어가도록 정한다.
  const S0 = -0.5, S1 = 5, cs = Math.cos(TH), sn = Math.sin(TH);
  const PX = Math.min((XR - XL - 40 * q) / ((S1 - S0) * cs), (FY - YT) / ((S1 - S0) * sn + 0.5));
  const A = { x: XL, y: FY - (S1 - S0) * sn * PX }, P = s => ({ x: A.x + (s - S0) * cs * PX, y: A.y + (s - S0) * sn * PX }), B = P(S1);
  el('rect', { x: 0, y: FY, width: w, height: h - FY, fill: '#ece4d6' });
  el('line', { x1: 0, y1: FY, x2: w, y2: FY, stroke: '#7d6a4f', 'stroke-width': 2.5 });
  el('polygon', { points: `${A.x},${A.y} ${B.x},${B.y} ${A.x},${FY}`, fill: 'url(#slab)', stroke: '#6e5434', 'stroke-width': 1.5, 'stroke-linejoin': 'round' });
  // 상자가 지나며 데운 면(분홍)은 경사면 면 바로 안쪽에 그린다.
  const heat = el('line', { stroke: COLOR.acc, 'stroke-width': 7 * q, 'stroke-opacity': 0.6, 'stroke-linecap': 'round' });
  // 경사면 위 1 m 눈금. 끝점(4 m)이 높이 0이다.
  for (let s = 0; s <= D; s++) {
    const p = P(s), nx = -sn, ny = cs;   // 면 안쪽(아래 왼쪽) 방향
    el('line', { x1: p.x, y1: p.y, x2: p.x + nx * 9 * q, y2: p.y + ny * 9 * q, stroke: '#4a3f30', 'stroke-width': 1.5 });
    el('text', { x: p.x + nx * 24 * q, y: p.y + ny * 24 * q + 5 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#4a3f30' }).textContent = s === D ? '4 m' : String(s);
  }
  const E4 = P(D);
  el('line', { x1: A.x, y1: E4.y, x2: Math.min(B.x + 120 * q, XR + 6 * q), y2: E4.y, stroke: '#7d6a4f', 'stroke-width': 1.3, 'stroke-dasharray': '7 5' });
  el('text', { x: A.x + 8 * q, y: E4.y + 19 * q, 'font-size': 16 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#5a4a35' }).textContent = 'y = 0';
  // 경사각. 바닥과 만나는 꼭짓점에 호와 각도를 단다.
  const ar = 34 * q;
  el('path', { d: `M${B.x - ar},${B.y} A${ar},${ar} 0 0 1 ${B.x - ar * cs},${B.y - ar * sn}`, fill: 'none', stroke: '#4a3f30', 'stroke-width': 1.5 });
  el('text', { x: B.x - ar - 8 * q, y: B.y - 7 * q, 'text-anchor': 'end', 'font-size': 16 * q, fill: '#4a3f30' }).textContent = '30°';
  const side = 0.5 * PX;   // 상자 한 변(px)
  const ghost = el('g', { opacity: 0.45 }), box = el('g');
  crate(el, ghost, side, true); crate(el, box, side, false);
  const one = halo(el('text', { 'font-size': 19 * q, 'font-weight': 700, 'text-anchor': 'middle', fill: '#555555' })), two = halo(el('text', { 'font-size': 19 * q, 'font-weight': 700, 'text-anchor': 'middle' }));
  one.textContent = '1'; two.textContent = '2';
  const dimL = el('line', { stroke: COLOR.ink, 'stroke-width': 1.3 }), dimY = halo(el('text', { 'font-size': 19 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' }));
  dimY.textContent = 'y';
  const arr = c => bigArrow(k, c, { bw: 7 * K, hl: 15 * K, hw: 17 * K });
  const AR = { F: arr(COLOR.b), f: arr(COLOR.b), v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 14 * K, hw: 16 * K }) };
  const LB = { F: halo(k.label('b', 'F')), f: halo(k.label('b', '')), v: halo(k.label('vel', 'v')) };
  LB.f.innerHTML = sub('f', 'k');
  for (const l of Object.values(LB)) l.setAttribute('font-size', 21 * q);
  const grip = el('circle', { r: 9 * q, fill: '#ffffff', stroke: COLOR.b, 'stroke-width': 3, style: 'cursor: grab' });
  grip.addEventListener('pointerdown', ev => { ev.preventDefault(); ck.stop(); drag = true; $('scene').setPointerCapture(ev.pointerId); });
  // 에너지 막대. W 화살표는 막대 2 오른쪽에 둔다.
  const cbox = wide ? { x: w - CW, y: 8, w: CW - 8, h: FY - 8 } : { x: 8, y: FY + 8, w: w - 16, h: h - FY - 8 };
  const bars = energyColumns(k, { ...cbox, K, parts: [{ key: 'U', name: 'U', color: COLOR.b }, { key: 'K', name: 'K', color: COLOR.vel }, { key: 'Eth', name: sub('E', 'th'), color: COLOR.acc }], line: '' });
  const WA = bigArrow(k, COLOR.c, { bw: 7 * q, hl: 14 * q, hw: 17 * q }), WL = halo(k.label('c', 'W'));
  WL.setAttribute('font-size', 22 * q); WL.setAttribute('text-anchor', 'start');
  S = { el, set, toSvg: k.toSvg, K, q, P, PX, side, cs, sn, ghost, box, one, two, dimL, dimY, AR, LB, grip, heat, bars, WA, WL, E4,
    FK: 6.5 * q, VK: 12 * q };   // 힘 화살표 1 N당 6.5q px, 속도 화살표 1 m/s당 12q px
  bars.scale(top); draw();
});
// 나무 상자. 판자 테두리와 X자 버팀목. (0, 0)이 바닥 가운데, 위쪽이 −y다(경사면 방향으로 돌려 놓는다).
function crate(e, g, s, dashed) {
  const b = Math.max(3, s * 0.09);
  e('rect', { x: -s / 2, y: -s, width: s, height: s, rx: 2, fill: 'url(#wood)', stroke: '#6e4520', 'stroke-width': 2, ...(dashed ? { 'stroke-dasharray': '5 4' } : {}) }, g);
  e('rect', { x: -s / 2 + b, y: -s + b, width: s - 2 * b, height: s - 2 * b, fill: 'none', stroke: '#8a5a2b', 'stroke-width': 1.5 }, g);
  e('path', { d: `M${-s / 2 + b},${-s + b} L${s / 2 - b},${-b} M${s / 2 - b},${-s + b} L${-s / 2 + b},${-b}`, stroke: '#8a5a2b', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
}

// 끄는 동안 F는 상자 가운데에서 경사면 방향으로 잰 포인터 위치로 정한다. 상자 앞면보다 아래쪽이면 +, 뒷면보다 위쪽이면 −.
$('scene').addEventListener('pointermove', ev => {
  if (!drag || !S) return;
  const p = S.toSvg(ev), c = center(rampAt(par(), t).s), proj = (p.x - c.x) * S.cs + (p.y - c.y) * S.sn, half = S.side / 2;
  const raw = proj > half ? (proj - half) / S.FK : proj < -half ? (proj + half) / S.FK : 0;
  const f = Math.max(-F_MAX, Math.min(F_MAX, Math.round(raw * 2) / 2));
  if (f !== Number($('F').value)) { $('F').value = f; changed(); }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { drag = false; });
// 상자 가운데(경사면에서 반 변만큼 떨어진 점)의 화면 좌표.
function center(s) { const p = S.P(s); return { x: p.x + S.sn * S.side / 2, y: p.y - S.cs * S.side / 2 }; }

function draw() {
  if (!S) return;
  const p = par(), { s, v } = rampAt(p, t), e = rampEnergy(p, s, v), { K, q, P, cs, sn, side } = S;
  const deg = (TH * 180 / Math.PI).toFixed(2), place = (g, u) => { const o = P(u); S.set(g, { transform: `translate(${o.x.toFixed(1)},${o.y.toFixed(1)}) rotate(${deg})` }); };
  place(S.ghost, 0); place(S.box, s);
  const g0 = center(0), c = center(s), nx = sn, ny = -cs;   // 면 바깥쪽(위 오른쪽) 방향
  S.set(S.one, { x: g0.x + nx * (side * 0.5 + 16 * q) - cs * (side * 0.5 + 8 * q), y: g0.y + ny * (side * 0.5 + 16 * q) - sn * (side * 0.5 + 8 * q) + 6 * q });
  S.set(S.two, { x: c.x - cs * (side * 0.5 + 16 * q), y: c.y - sn * (side * 0.5 + 16 * q) - side * 0.62 });
  S.two.style.display = s > 0.6 ? '' : 'none';
  const a = P(0), b = P(s);
  S.set(S.heat, { x1: a.x - sn * 3 * q, y1: a.y + cs * 3 * q, x2: b.x - sn * 3 * q, y2: b.y + cs * 3 * q });
  S.heat.style.display = p.f > 0 && s > 1e-6 ? '' : 'none';
  // 높이 y. 상자가 닿은 점에서 y = 0 선까지 세로로 내린다.
  S.set(S.dimL, { x1: b.x, x2: b.x, y1: b.y, y2: S.E4.y }); S.set(S.dimY, { x: b.x + 7 * q, y: S.E4.y - 8 * q });   // y = 0 선 바로 위(경사면 눈금 숫자를 피한다)
  for (const el of [S.dimL, S.dimY]) el.style.display = S.E4.y - b.y > 14 * q ? '' : 'none';
  // F는 미는 면에서 바깥쪽으로, f_k는 뒷면 아래쪽에서 경사면 위쪽으로, v는 상자 위에서 경사면 아래쪽으로 뻗는다.
  const half = side / 2, at = (u, hgt) => ({ x: c.x + cs * u + nx * hgt, y: c.y + sn * u + ny * hgt });
  const fl = p.F * S.FK, F0 = at(Math.sign(p.F || 1) * half, 0), F1 = at(Math.sign(p.F || 1) * half + fl, 0);
  S.AR.F.set(F0.x, F0.y, F1.x, F1.y);
  // F > 0이면 이름을 화살표 끝 너머 같은 줄(손잡이 바깥)에 둔다. 화살표 위에 두면 위쪽 v 이름과 겹치는 속력이 있다.
  // F < 0이면 같은 쪽 아래에 f_k 이름이 있으므로 조금 위로 올린다.
  const FLp = p.F > 0 ? at(half + fl + 25 * q, 0) : at(-half + fl - 25 * q, 10 * q);
  S.set(S.LB.F, { x: FLp.x, y: FLp.y + 7 * q }); S.LB.F.style.display = Math.abs(p.F) > 0.01 ? '' : 'none';
  S.set(S.grip, { cx: F1.x, cy: F1.y });
  const moving = v > 1e-9 || (t === 0 && rampEnd(p) > 0);   // 마찰력은 미끄러지는 동안만 그린다
  const kl = p.f * S.FK, f0 = at(-half, -0.36 * side), f1 = at(-half - kl, -0.36 * side);
  S.AR.f.set(f0.x, f0.y, f1.x, f1.y);
  const fLp = at(-half - kl - 18 * q, -0.36 * side - 4 * q);
  S.set(S.LB.f, { x: fLp.x, y: fLp.y + 7 * q });
  S.AR.f.g.style.visibility = moving ? '' : 'hidden'; S.LB.f.style.display = moving && kl > 1 ? '' : 'none';
  const vl = v * S.VK, v0p = at(0, half + 18 * q), v1p = at(vl, half + 18 * q);
  S.AR.v.set(v0p.x, v0p.y, v1p.x, v1p.y);
  const vLp = at(vl + 16 * q, half + 18 * q);
  S.set(S.LB.v, { x: vLp.x, y: vLp.y + 7 * q }); S.LB.v.style.display = vl > 2 ? '' : 'none';
  // 막대. 1은 출발 순간(K1, U1), 2는 지금(K, U, E_th). W 화살표는 막대 1 맨 위 높이에서 막대 2 맨 위까지다.
  const B = S.bars, e1 = { U: e.E1 - MASS * p.v0 * p.v0 / 2, K: MASS * p.v0 * p.v0 / 2, Eth: 0 };
  B.set([e1, e], [`${IT('t')} = 0 s`, `${IT('t')} = ${fmt(t, 2)} s`]);
  const wx = B.bx[1] + B.bw + 16 * q;
  S.WA.set(wx, B.gy(e.E1), wx, B.gy(e.E1 + e.W));
  S.set(S.WL, { x: wx + 12 * q, y: (B.gy(e.E1) + B.gy(e.E1 + e.W)) / 2 + 8 * q }); S.WL.style.display = Math.abs(e.W) > 0.01 ? '' : 'none';
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('Fval').innerHTML = tex(`${fmt(p.F)}\\ \\mathrm{N}`);
  $('fval').innerHTML = tex(`${fmt(p.f)}\\ \\mathrm{N}`);
  $('v0val').innerHTML = tex(`${fmt(p.v0)}\\ \\mathrm{m/s}`);
  $('Wval').innerHTML = tex(`\\textcolor{#840025}{W = ${fmt(e.W, 2)}\\ \\mathrm{J}}`);
  $('Mval').innerHTML = tex(`\\Delta E_{\\text{mec}} = ${fmt(e.dEmec, 2)}\\ \\mathrm{J}`);
  $('Tval').innerHTML = tex(`\\Delta E_{\\text{th}} = ${fmt(e.Eth, 2)}\\ \\mathrm{J}`);
}

// 처음으로. 막대 세로축은 이번에 지나갈 값(출발 에너지와 끝까지 한 일)을 담는 1·2·5 끝값으로 정한다.
function reset() {
  t = 0;
  const p = par(), end = rampAt(p, Infinity), e = rampEnergy(p, end.s, end.v);
  top = nice(Math.max(e.E1, e.E1 + e.W), 1);
  S?.bars.scale(top);
  draw();
}
function changed() { ck.stop(); reset(); }
const ck = clock({
  step(dt) {
    const T = rampEnd(par());
    t = Math.min(T, t + dt);
    draw();
    return t < T;
  },
  reset,
  ended: () => t >= rampEnd(par()) - 1e-12,
});
for (const id of ['F', 'f', 'v0']) $(id).addEventListener('input', changed);
reset();
