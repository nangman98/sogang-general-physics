// 26장 "저항과 비저항" 시뮬레이션(공용 틀 core/simshell.js). 왼쪽 장면은 전원 장치(전위차 V)에 이은 원기둥 도선(길이 L, 단면적 A)이다.
// 도선의 그림 길이는 L에, 그림 굵기는 √A에 비례한다. 도선 오른쪽 끝 손잡이를 끌면 L이 바뀐다.
// 물질은 교재 표 26.3.1의 금속이고 온도 T의 비저항은 ρ = ρ0[1 + α(T − T0)] (26.3.10), 저항은 R = ρL/A (26.3.9), 전류는 i = V/R (26.3.1)이다.
// 도선 색은 물질 색이고 500 K 위에서는 온도에 따라 붉게 달아오른다. 전류 화살표(주황)는 도선 위에 둔다.
// 오른쪽 그래프는 고른 물질의 ρ–T 직선(파랑), 기준점 (T0, ρ0)(빈 동그라미), 지금 온도의 점(검정)이다. 점을 끌면 T가 바뀐다.
// 읽기 칸은 R(빨간 식), i, ρ다.
import { METALS, T0, rhoAt, resistance, ohmCurrent, sig } from './current.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, bigArrow, nice, stepOf } from '../../core/simshell.js';
import { paints, sym, valText, cell, draggable, axes, headAt, INK } from './scenery.js';

const LOOK = { silver: ['#f4f6f8', '#aeb6be'], copper: ['#f2b98f', '#b06a3b'], gold: ['#f7dc8a', '#c49a2c'], aluminum: ['#eef0f2', '#a4abb3'],
  manganin: ['#e3c3a6', '#9c7656'], tungsten: ['#cfd2d6', '#7f858c'], iron: ['#b9bdc2', '#62686f'], platinum: ['#e6e8ea', '#9da3a9'] };
const $ = id => document.getElementById(id);
$('mat').innerHTML = METALS.map(m => `<option value="${m.key}"${m.key === 'copper' ? ' selected' : ''}>${m.name}</option>`).join('');
const mat = () => METALS.find(m => m.key === $('mat').value);
const L = () => Number($('L').value), A = () => Number($('A').value) * 1e-6, T = () => Number($('T').value), V = () => Number($('V').value);
function state() { const m = mat(), rho = rhoAt(m.rho, m.alpha, T()), R = resistance(rho, L(), A()); return { rho, R, i: ohmCurrent(V(), R) }; }
let S = null, G = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  paints(el);
  el('defs').insertAdjacentHTML('beforeend', `<linearGradient id="psu26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4b525a"/><stop offset="1" stop-color="#2a2f35"/></linearGradient>`);
  readout();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room26)' });
  const top = rb.bottom - box.top;
  const xb = Math.max(50, Math.min(90, w * 0.1)), x0 = xb + 90, Lmax = Math.max(80, w - x0 - 70);
  const Dmax = Math.min(100, (h - top) * 0.24), yw = top + Math.max(40, (h - top - Dmax - 150) * 0.5) + Dmax / 2;
  S = { k, el, w, h, xb, x0, Lmax, yw, Dmax, top, dyn: el('g') };
  S.I = bigArrow(k, COLOR.b, { bw: 7, hl: 16, hw: 20 });
  S.Ilb = sym(el, COLOR.b, 'i', '', 22);
  S.grip = el('circle', { r: 9, fill: '#ffffff', stroke: INK, 'stroke-width': 2.5 });
  draggable($('scene'), S.grip, k.toSvg, { cursor: 'ew-resize', move: p => {
    const v = Math.max(0.5, Math.min(5, Math.round((p.x - S.x0) / S.Lmax * 5 * 10) / 10));
    if (v !== L()) { $('L').value = v; draw(); }
  } });
  draw();
});
stage($('graphs'), k => {
  G = { k, g: k.el('g') };
  G.dot = k.el('circle', { r: 8, fill: INK, stroke: '#ffffff', 'stroke-width': 2 });
  draggable($('graphs'), G.dot, k.toSvg, { cursor: 'ew-resize', move: p => {
    const t = Math.max(200, Math.min(800, Math.round(200 + (p.x - G.ax.X(200)) / (G.ax.X(800) - G.ax.X(200)) * 600)));
    if (t !== T()) { $('T').value = t; draw(); }
  } });
  draw();
});

// 물질 색과 달아오른 색을 섞는다(500 K부터 800 K까지 0 → 0.75).
function mix(a, b, f) { return '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join(''); }

function draw() {
  readout();
  if (S) scene();
  if (G) graph();
}

function scene() {
  const { el, xb, x0, Lmax, yw, Dmax } = S, g = S.dyn, m = mat();
  g.replaceChildren();
  const len = Lmax * L() / 5, D = Dmax * Math.sqrt(Number($('A').value) / 2), x1 = x0 + len, rx = Math.max(3, D * 0.2);
  const hot = Math.max(0, Math.min(0.75, (T() - 500) / 400)), [c1, c2] = LOOK[m.key];
  const hi = mix(c1, '#ff8a3c', hot), lo = mix(c2, '#c2280f', hot);
  g.insertAdjacentHTML('beforeend', `<defs><linearGradient id="wire26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lo}"/><stop offset="0.35" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient></defs>`);
  // 전원 장치(세운 전지)와 도선 잇는 전선. 위 전선은 + 극에서 도선 왼쪽 끝으로, 아래 전선은 도선 오른쪽 끝에서 − 극으로 돌아온다.
  const yd = yw + Dmax / 2 + 24, ya = yd + 52, yRet = Math.min(S.h - 12, ya + 34);
  const batTop = yw - 40, batBot = yRet - 24, batH = batBot - batTop;
  const wire = { fill: 'none', stroke: '#000000', 'stroke-width': 2.6, 'stroke-linejoin': 'round' };
  el('path', { d: `M${xb},${batTop} V${yw - 60} H${x0 - 28} V${yw} H${x0}`, ...wire }, g);
  el('path', { d: `M${x1},${yw} H${x1 + 24} V${yRet} H${xb} V${batBot}`, ...wire }, g);
  const bat = cell(el, g, xb, batTop, 58, batH);
  bat.label.textContent = `${sig(V())} V`;
  // 도선. 왼쪽 끝 단면은 타원으로 보인다.
  el('rect', { x: x0, y: yw - D / 2, width: len, height: D, fill: 'url(#wire26)', stroke: '#3c3c3c', 'stroke-width': 1 }, g);
  el('path', { d: `M${x1},${yw - D / 2} A${rx},${D / 2} 0 0 1 ${x1},${yw + D / 2}`, fill: lo, stroke: '#3c3c3c', 'stroke-width': 1 }, g);
  el('ellipse', { cx: x0, cy: yw, rx, ry: D / 2, fill: mix(c1, '#ffb070', hot), stroke: '#3c3c3c', 'stroke-width': 1 }, g);
  // 양 끝 단자(놋쇠 집게)
  for (const x of [x0, x1]) el('rect', { x: x - 6, y: yw - D / 2 - 6, width: 12, height: D + 12, rx: 3, fill: 'url(#band26)', stroke: '#5c4510', 'stroke-width': 1 }, g);
  // 길이와 단면적 글
  el('line', { x1: x0, y1: yd, x2: x1, y2: yd, stroke: INK, 'stroke-width': 1.3 }, g);
  headAt(el, g, x0 + 5, yd, -1, 0, INK, 5); headAt(el, g, x1 - 5, yd, 1, 0, INK, 5);
  for (const x of [x0, x1]) el('line', { x1: x, y1: yw + D / 2 + 4, x2: x, y2: yd + 6, stroke: '#000000', 'stroke-opacity': 0.5, 'stroke-width': 1, 'stroke-dasharray': '3 3' }, g);
  valText(el, Math.max((x0 + x1) / 2, x0 + 40), yd + 24, 'L', '', ` = ${sig(L())} m`, 17, g, 'middle');
  valText(el, x0 - 6, yw - D / 2 - 18, 'A', '', ` = ${sig(Number($('A').value))} mm²`, 17, g, 'start');
  valText(el, S.w - 20, S.w < 700 ? S.h - 12 : S.top - 40, 'T', '', ` = ${T()} K`, 19, g, 'end');   // 좁은 화면에서는 읽기 칸과 겹치지 않게 아래에
  // 전류 화살표. 전위차가 0이면 숨긴다.
  const ac = Math.max((x0 + x1) / 2, x0 + 45);
  S.I.set(ac - 45, ya, ac + 45, ya);
  S.I.g.style.display = S.Ilb.style.display = V() > 0 ? '' : 'none';
  S.k.set(S.Ilb, { x: ac + 64, y: ya + 7 });
  S.k.set(S.grip, { cx: x1, cy: yw });
}

function graph() {
  const { k, g } = G, m = mat(), { w, h } = k;
  g.replaceChildren();
  const top = rhoAt(m.rho, m.alpha, 800) * 1e8, ymax = nice(top * 1.05, 1);
  const ax = axes(k.el, g, { L: 70, R: w - 24, T: 40, B: h - 60, x0: 200, x1: 800, y0: 0, y1: ymax, stepOf,
    xname: `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">T</tspan> (K)`,
    yname: `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">ρ</tspan> (10⁻⁸ Ω·m)` });
  const r = t => rhoAt(m.rho, m.alpha, t) * 1e8;
  k.el('line', { x1: ax.X(200), y1: ax.Y(r(200)), x2: ax.X(800), y2: ax.Y(r(800)), stroke: COLOR.a, 'stroke-width': 3 }, g);
  k.el('circle', { cx: ax.X(T0), cy: ax.Y(r(T0)), r: 6, fill: '#ffffff', stroke: INK, 'stroke-width': 2 }, g);
  const lb = k.el('text', { x: ax.X(T0) + 10, y: ax.Y(r(T0)) + 24, 'font-size': 17, 'font-family': 'Times New Roman, serif', fill: INK, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, g);
  lb.innerHTML = '(<tspan font-style="italic">T</tspan><tspan font-size="0.7em" dy="4">0</tspan><tspan dy="-4">, </tspan><tspan font-style="italic">ρ</tspan><tspan font-size="0.7em" dy="4">0</tspan><tspan dy="-4">)</tspan>';
  G.ax = ax;
  k.set(G.dot, { cx: ax.X(T()), cy: ax.Y(r(T())) });
}

function readout() {
  const st = state(), m = mat();
  $('Rval').innerHTML = tex(`\\textcolor{#840025}{R = ${sig(st.R)}\\ \\Omega}`);
  $('ival').innerHTML = tex(`i = ${sig(st.i)}\\ \\mathrm{A}`);
  $('rhoval').innerHTML = tex(`\\rho = ${sig(st.rho)}\\ \\Omega{\\cdot}\\mathrm{m}`);
  $('rconst').innerHTML = tex(`\\rho_0 = ${sig(m.rho)}\\ \\Omega{\\cdot}\\mathrm{m},\\ \\alpha = ${sig(m.alpha, 2)}\\ \\mathrm{K^{-1}}`);
  $('Lval').innerHTML = tex(`${sig(L())}\\ \\mathrm{m}`);
  $('Aval').innerHTML = tex(`${sig(Number($('A').value))}\\ \\mathrm{mm^2}`);
  $('Tval').innerHTML = tex(`${T()}\\ \\mathrm{K}`);
  $('Vval').innerHTML = tex(`${sig(V())}\\ \\mathrm{V}`);
}
for (const id of ['L', 'A', 'T', 'V']) $(id).addEventListener('input', draw);
$('mat').addEventListener('change', draw);
readout();
