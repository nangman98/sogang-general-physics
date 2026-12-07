// 8장 "역학적 에너지 보존" 시뮬레이션(공용 틀 core/simshell.js). 천장에 매단 길이 L = 1.2 m인 진자의 추(질량 m)를 각 θ0에서 가만히 놓는다.
// 마찰과 공기 저항이 없으므로 진자–지구 계의 역학적 에너지 K + U가 그대로다(교재 8.2, 그림 8.2.1).
// 높이 y는 추가 가장 낮은 곳에 있을 때를 0으로 잰다(U = mgy, 8.1.9). 놓는 순간이 1, 지금이 2다.
// 왼쪽 장면은 두 순간의 K(파랑)와 U(주황)를 쌓은 막대와 진자, 오른쪽은 같은 시간축의 K-t, U-t, K + U-t 그래프다.
// 막대 1과 막대 2의 전체 높이가 늘 같은 점선에 닿는다(K_2 + U_2 = K_1 + U_1, 8.2.6). 진자에는 놓은 자리의 흐린 추(1), 높이 y, 속도 v 화살표를 그린다.
// 멈춰 있을 때 추를 끌면 놓는 각이 바뀐다(1° 단위, 5°–60°, 오른쪽). 재생 중에 누르면 멈추고 처음으로 돌아간다.
// 운동은 야코비 타원 함수로 쓴 정확한 해로 계산한다(conserve.js pendulum). 프레임마다 쌓는 오차가 없다.
// 추 지름은 질량의 세제곱근에 비례한다. 진자·화살표·글자는 장면 높이에 맞춰 함께 키운다(배율 K, 1.8배까지).
// 세 그래프와 막대의 세로축은 같은 끝값(놓는 순간의 에너지를 담는 1·2·5 끝값)이다. 놓는 각이나 질량을 바꾸면 처음으로 돌아간다.
import { G, pendulum, bobHeight } from './conserve.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, nice } from '../../core/simshell.js';
import { paints, halo, energyBars, gname } from './scenery.js';

const LEN = 1.2, T_END = 10, TH_MAX = 60;
const $ = id => document.getElementById(id);
const th0 = () => Number($('th0').value) * Math.PI / 180, m = () => Number($('m').value);
let t = 0, hist = [{ t: 0, K: 0, U: 0 }], top = 1;   // top는 그래프와 막대의 세로축 끝값(J)
let S = null, Gr = null, drag = false;   // 장면과 그래프. 화면 크기가 바뀌면 stage가 다시 만든다.
const IT = s => `<tspan font-style="italic" font-family="Times New Roman, serif">${s}</tspan>`;
const energy = (th, v) => ({ K: m() * v * v / 2, U: m() * G * bobHeight(LEN, th) });

// 장면을 짜기 전에 수치 칸을 가장 긴 글로 채워 둔다(장면이 수치 칸의 크기를 재서 피해 간다).
$('Kval').innerHTML = tex('K = 00.00\\ \\mathrm{J}'); $('Uval').innerHTML = tex('U = 00.00\\ \\mathrm{J}');
$('Eval').innerHTML = tex('K + U = 00.00\\ \\mathrm{J}');
stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240, w / 330)), q = Math.sqrt(K);
  const ro = document.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect();
  const RX = ro.right - sv.left + 14, RB = ro.bottom - sv.top + 8;   // 수치 칸의 오른쪽 끝, 아래 끝
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#sky)' });
  // 막대는 수치 칸 오른쪽(좁으면 수치 칸 아래)에 두고, 그 아래를 진자 받침대가 쓴다.
  const wide = w - RX > 320;
  const box = wide ? { x: RX, y: 4, w: w - RX - 4, h: Math.max(RB - 4, 104 * q) } : { x: 8, y: RB, w: w - 16, h: 104 * q };
  const bars = energyBars(k, { ...box, K, parts: [{ key: 'U', name: 'U', color: COLOR.b }, { key: 'K', name: 'K', color: COLOR.vel }], line: 'K + U' });
  // 받침대. 바닥 위 받침판, 오른쪽 기둥, 굴대까지 뻗은 팔. 진자가 60°까지 흔들려도 들어가도록 1 m의 길이(px)를 정한다.
  const R = r => (7 + 7 * Math.cbrt(r)) * K, FY = h - 14 * q, post = w - 34 * q, py = box.y + box.h + 26 * q, cx = (post - 8 * q) / 2;
  const PX = Math.min((cx - R(5) - 10) / (LEN * Math.sin(TH_MAX * Math.PI / 180)), (FY - 26 * q - R(5) - py) / LEN);
  el('rect', { x: 0, y: FY, width: w, height: h - FY, fill: '#ece4d6' });
  el('line', { x1: 0, y1: FY, x2: w, y2: FY, stroke: '#7d6a4f', 'stroke-width': 2.5 });
  el('rect', { x: post - 46 * q, y: FY - 12 * q, width: 76 * q, height: 12 * q, rx: 3, fill: 'url(#steelv)', stroke: '#4c565f', 'stroke-width': 1.2 });
  el('rect', { x: post - 5 * q, y: py - 14 * q, width: 10 * q, height: FY - py + 2 * q, fill: 'url(#steelv)', stroke: '#4c565f', 'stroke-width': 1.2 });
  el('rect', { x: cx - 12 * q, y: py - 12 * q, width: post - cx + 12 * q, height: 8 * q, rx: 2, fill: 'url(#steelv)', stroke: '#4c565f', 'stroke-width': 1.2 });
  el('rect', { x: post - 9 * q, y: py - 16 * q, width: 18 * q, height: 16 * q, rx: 2, fill: '#7b8691', stroke: '#4c565f', 'stroke-width': 1.2 });
  const LP = LEN * PX, low = py + LP;
  el('line', { x1: cx, y1: py, x2: cx, y2: low + 6, stroke: '#9a9a9a', 'stroke-width': 1, 'stroke-dasharray': '3 5' });
  el('line', { x1: cx - LP * 0.85, y1: low, x2: cx + LP * 0.85, y2: low, stroke: '#7d6a4f', 'stroke-width': 1.3, 'stroke-dasharray': '7 5' });
  el('text', { x: cx + LP * 0.85, y: low + 20 * q, 'text-anchor': 'end', 'font-size': 16 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#5a4a35' }).textContent = 'y = 0';
  const arc = el('path', { fill: 'none', stroke: '#9a9a9a', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' });
  const ghostS = el('line', { x1: cx, y1: py, stroke: '#9a9a9a', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' });
  const ghost = el('circle', { fill: '#ffffff', 'fill-opacity': 0.6, stroke: '#8a6420', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' });
  const one = halo(el('text', { 'font-size': 19 * q, 'font-weight': 700, 'text-anchor': 'middle', fill: '#555555' }));
  one.textContent = '1';
  const dimL = el('line', { stroke: COLOR.ink, 'stroke-width': 1.3 }), dimT = el('line', { stroke: COLOR.ink, 'stroke-width': 1.3 });
  const dimY = halo(el('text', { 'font-size': 19 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' }));
  dimY.textContent = 'y';
  const string = el('line', { x1: cx, y1: py, stroke: '#4a4a4a', 'stroke-width': 1.8 });
  el('circle', { cx, cy: py, r: 4 * q, fill: '#3a424b' });
  const bob = el('g', { style: 'cursor: grab' });
  const ball = el('circle', { fill: 'url(#brass)', stroke: '#6b4c14', 'stroke-width': 1.5 }, bob);
  const two = halo(el('text', { 'font-size': 19 * q, 'font-weight': 700, 'text-anchor': 'middle' }));
  two.textContent = '2';
  const vA = bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 15 * K, hw: 18 * K }), vL = halo(k.label('vel', 'v'));
  vL.setAttribute('font-size', 21 * K);
  S = { el, set, toSvg: k.toSvg, K, q, cx, py, PX, LP, R, arc, ghost, ghostS, one, two, string, bob, ball, dimL, dimT, dimY, vA, vL, bars,
    KV: 80 * K / Math.sqrt(2 * G * bobHeight(LEN, TH_MAX * Math.PI / 180)) };   // 가장 빠를 수 있는 속력의 속도 화살표가 80K px
  bob.addEventListener('pointerdown', ev => {
    ev.preventDefault(); ck.stop(); drag = true; $('scene').setPointerCapture(ev.pointerId);
    bob.style.cursor = 'grabbing'; aim(ev);
  });
  bars.scale(top); draw();
});
// 끄는 동안 굴대에서 포인터까지의 방향으로 놓는 각을 정한다(오른쪽 5°–60°).
function aim(ev) {
  const p = S.toSvg(ev), deg = Math.round(Math.atan2(p.x - S.cx, p.y - S.py) * 180 / Math.PI);
  const d = Math.max(5, Math.min(TH_MAX, deg));
  if (d !== Number($('th0').value)) { $('th0').value = d; reset(); }
}
$('scene').addEventListener('pointermove', ev => { if (drag && S) aim(ev); });
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { drag = false; if (S) S.bob.style.cursor = 'grab'; });

stage($('graphs'), k => {
  Gr = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'K', name: gname('K', '', 'J'), color: COLOR.vel },
    { key: 'U', name: gname('U', '', 'J'), color: COLOR.b },
    { key: 'E', name: gname('K + U', '', 'J'), color: COLOR.c },
  ] });
  for (const key of ['K', 'U', 'E']) Gr.range(key, 0, top);
  draw();
});

function draw() {
  if (!S || !Gr) return;
  const { th, v } = pendulum(LEN, th0(), t), a0 = th0(), { K, q, cx, py, LP } = S, r = S.R(m());
  const X = cx + LP * Math.sin(th), Y = py + LP * Math.cos(th), gx = cx + LP * Math.sin(a0), gyy = py + LP * Math.cos(a0);
  S.set(S.arc, { d: `M${(cx - LP * Math.sin(a0)).toFixed(1)},${gyy.toFixed(1)} A${LP.toFixed(1)},${LP.toFixed(1)} 0 0 0 ${gx.toFixed(1)},${gyy.toFixed(1)}` });
  S.set(S.ghostS, { x2: gx, y2: gyy }); S.set(S.ghost, { cx: gx, cy: gyy, r });
  S.set(S.one, { x: gx + r + 12 * q, y: gyy - r + 4 * q });
  S.set(S.string, { x2: X, y2: Y }); S.set(S.ball, { cx: X, cy: Y, r });
  S.set(S.two, { x: X - (th >= 0 ? 1 : -1) * (r + 12 * q), y: Y - r + 4 * q });
  // 가장 낮은 곳(y = 0)에서 추 중심까지의 높이. 추의 바깥쪽에 세로 치수선으로 그린다.
  const low = py + LP, dx = X + (th >= 0 ? 1 : -1) * (r + 22 * q), tall = low - Y > 8;
  S.set(S.dimL, { x1: dx, x2: dx, y1: low, y2: Y }); S.set(S.dimT, { x1: dx - 6 * q, x2: dx + 6 * q, y1: Y, y2: Y });
  S.set(S.dimY, { x: dx + (th >= 0 ? 8 : -18) * q, y: (low + Y) / 2 + 6 * q });
  for (const e of [S.dimL, S.dimT, S.dimY]) e.style.display = tall ? '' : 'none';
  // 속도는 원의 접선 방향이다. th가 느는 쪽이 v > 0.
  const L = v * S.KV, tx = Math.cos(th), ty = -Math.sin(th);
  S.vA.set(X, Y, X + L * tx, Y + L * ty);
  // v 이름은 화살촉 너머. 추가 처음 자리를 지날 때처럼 다른 글자(1, 2, y, y = 0)에 닿으면 화살표 양옆 중 닿지 않는 쪽으로 옮긴다.
  const cands = [[X + (L + Math.sign(L) * 18 * K) * tx, Y + (L + Math.sign(L) * 18 * K) * ty + 7 * K],
    ...[1, -1].map(sg => [X + 0.6 * L * tx - sg * ty * 20 * K, Y + 0.6 * L * ty + sg * tx * 20 * K + 7 * K])];
  const others = [...S.vL.ownerSVGElement.querySelectorAll('text')].filter(o => o !== S.vL && o.style.display !== 'none' && o.getBBox().width > 0);
  const over = () => { const a = S.vL.getBBox(); return others.reduce((sum, o) => { const b = o.getBBox(); return sum + Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)); }, 0); };
  let best = cands[0], bo = Infinity;
  for (const [x, y] of cands) { S.set(S.vL, { x, y }); const o = over(); if (o < bo) { bo = o; best = [x, y]; } if (o === 0) break; }
  S.set(S.vL, { x: best[0], y: best[1] });
  S.vL.style.display = Math.abs(L) > 6 ? '' : 'none';
  const e1 = energy(a0, 0), e2 = energy(th, v);
  S.bars.set([e1, e2], [`${IT('t')} = 0 s`, `${IT('t')} = ${fmt(t, 2)} s`]);
  Gr.draw({ K: hist.map(p => [p.t, p.K]), U: hist.map(p => [p.t, p.U]), E: hist.map(p => [p.t, p.K + p.U]) }, t);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('th0val').innerHTML = tex(`${fmt(Number($('th0').value), 0)}^\\circ`);
  $('mval').innerHTML = tex(`${fmt(m())}\\ \\mathrm{kg}`);
  $('Kval').innerHTML = tex(`K = ${fmt(e2.K, 2)}\\ \\mathrm{J}`);
  $('Uval').innerHTML = tex(`U = ${fmt(e2.U, 2)}\\ \\mathrm{J}`);
  $('Eval').innerHTML = tex(`\\textcolor{#840025}{K + U = ${fmt(e2.K + e2.U, 2)}\\ \\mathrm{J}}`);
}

function reset() {
  t = 0;
  const e = energy(th0(), 0);
  hist = [{ t: 0, ...e }];
  top = nice(e.K + e.U, 0.01);
  S?.bars.scale(top);
  if (Gr) for (const key of ['K', 'U', 'E']) Gr.range(key, 0, top);
  draw();
}
const ck = clock({
  step(dt) {
    t = Math.min(T_END, t + dt);
    const { th, v } = pendulum(LEN, th0(), t);
    hist.push({ t, ...energy(th, v) });
    draw();
    return t < T_END;
  },
  reset,
  ended: () => t >= T_END,
});
for (const id of ['th0', 'm']) $(id).addEventListener('input', () => { ck.stop(); reset(); });
reset();
