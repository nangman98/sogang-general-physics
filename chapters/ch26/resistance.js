// 26장 "저항과 비저항" 시뮬레이션(2026-12-08 고침). 학생이 알아내는 것 하나
//   "같은 물질이면 도선의 저항 R은 길이 L에 비례하고 단면적 A에 반비례한다(R = ρL/A, 26.3.9)."
// 장면: 나무 자(0–5 m) 위에 놓인 원기둥 도선(물질은 교재 표 26.3.1의 금속, 굵기의 그림 길이는 √A에 비례)에 집게 둘을 물린다.
// 왼쪽 집게는 0 m에 고정하고 오른쪽 집게를 끌거나 slider로 옮기면 두 집게 사이 길이 L(0.1–5 m)이 바뀐다. 저항계는 두 집게 사이의 R을 잰다.
// 온도 T의 비저항은 ρ = ρ0[1 + α(T − T0)] (26.3.10)이고 500 K 위에서는 도선이 붉게 달아오른다(둘째 단계로 남긴 기능).
// "기록"은 (물질, T, A, L, R)을 그래프에 찍는다. 가로축은 L이나 1/A이고 기준선은 식 (26.3.9)다. L 축은 물질, T, A가 지금과 같은 점,
// 1/A 축은 물질, T, L이 같은 점을 채운다. 채운 점이 둘 이상이면 원점을 지나는 직선의 기울기를 적는다(L 축 ρ/A, 1/A 축 ρL). ↺는 기록을 지운다.
import { METALS, T0, rhoAt, resistance, sig, sigText } from './current.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { paints, sym, draggable, INK } from './scenery.js';
import { recPanel, legendRow, slopeThroughOrigin, upTo, it, BLUE } from './recplot.js';

const LOOK = { silver: ['#f4f6f8', '#aeb6be'], copper: ['#f2b98f', '#b06a3b'], gold: ['#f7dc8a', '#c49a2c'], aluminum: ['#eef0f2', '#a4abb3'],
  manganin: ['#e3c3a6', '#9c7656'], tungsten: ['#cfd2d6', '#7f858c'], iron: ['#b9bdc2', '#62686f'], platinum: ['#e6e8ea', '#9da3a9'] };
const START = { mat: 'copper', L: 2, A: 0.5, T: 293 };
const $ = id => document.getElementById(id);
$('mat').innerHTML = METALS.map(m => `<option value="${m.key}"${m.key === 'copper' ? ' selected' : ''}>${m.name}</option>`).join('');
const mat = () => METALS.find(m => m.key === $('mat').value);
const L = () => Number($('L').value), Amm = () => Number($('A').value), T = () => Number($('T').value);
const Rnow = () => { const m = mat(); return resistance(rhoAt(m.rho, m.alpha, T()), L(), Amm() * 1e-6); };
let S = null, G = null, recs = [];

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  el('defs').insertAdjacentHTML('beforeend', `<linearGradient id="wood26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c891"/><stop offset="1" stop-color="#c99c5c"/></linearGradient>
    <linearGradient id="ohm26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c24f"/><stop offset="1" stop-color="#c8951c"/></linearGradient>
    <linearGradient id="lcd26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>`);
  texts();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room26)' });
  const K = Math.max(0.9, Math.min(1.3, h / 400)), top = rb.bottom - box.top;
  const x0 = 46 * K, x1 = w - 34 * K, U = (x1 - x0) / 5;   // px/m
  const yw = Math.max(top + 120 * K, h * 0.58), Dmax = Math.min(56 * K, (h - yw) * 0.6);
  S = { k, el, w, h, K, x0, x1, U, yw, Dmax, top, dyn: el('g'), lead: el('g'), top2: el('g') };
  // 나무 자
  const ry = yw + Dmax / 2 + 10 * K, rh = 30 * K;
  el('rect', { x: x0 - 16 * K, y: ry, width: x1 - x0 + 32 * K, height: rh, rx: 3, fill: 'url(#wood26)', stroke: '#7d5a36' });
  for (let i = 0; i <= 50; i++) {
    const X = x0 + i * U / 10, major = i % 10 === 0, mid = i % 5 === 0;
    el('line', { x1: X, y1: ry, x2: X, y2: ry + (major ? 12 : mid ? 9 : 5) * K, stroke: '#3a2a14', 'stroke-width': major ? 1.4 : 0.9 });
    if (major) el('text', { x: X, y: ry + rh - 4 * K, 'text-anchor': 'middle', 'font-size': 12 * K, fill: '#3a2a14' }).textContent = String(i / 10);
  }
  el('text', { x: x1 + 9 * K, y: ry + rh - 4 * K, 'font-size': 12 * K, fill: '#3a2a14' }).textContent = 'm';
  // 저항계(위 가운데)
  const mw = 140 * K, mh = 66 * K, mx = Math.max(rb.right - box.left + 20, (w - mw) / 2), my = Math.max(10, top - mh - 4);
  S.meter = { x: mx, y: my, w: mw, h: mh };
  el('rect', { x: mx, y: my, width: mw, height: mh, rx: 8 * K, fill: 'url(#ohm26)', stroke: '#5c4510', 'stroke-width': 1.2 }, S.top2);
  el('rect', { x: mx + 8 * K, y: my + 8 * K, width: mw - 16 * K, height: 30 * K, rx: 3, fill: 'url(#lcd26)', stroke: '#1f2327' }, S.top2);
  S.lcd = el('text', { x: mx + mw - 14 * K, y: my + 29 * K, 'text-anchor': 'end', 'font-size': 16 * K, 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK }, S.top2);
  for (const [f, c] of [[0.25, '#1f1f1f'], [0.75, '#D55E00']]) el('circle', { cx: mx + mw * f, cy: my + mh - 13 * K, r: 5 * K, fill: c, stroke: '#111' }, S.top2);
  el('text', { x: mx + mw / 2, y: my + mh - 8 * K, 'text-anchor': 'middle', 'font-size': 13 * K, 'font-weight': 700, fill: '#3a2a05' }, S.top2).textContent = 'Ω';
  S.tl = el('text', { x: w - 12, y: top - 10 > my + mh ? top - 10 : my + mh + 24 * K, 'text-anchor': 'end', 'font-size': 18 * K, fill: INK }, S.top2);
  // 끄는 집게
  S.clip = el('g', {}, S.top2);
  draggable($('scene'), S.clip, k.toSvg, { cursor: 'ew-resize', move: p => {
    const v = Math.max(0.1, Math.min(5, Math.round((p.x - S.x0) / S.U * 10) / 10));
    if (v !== L()) { $('L').value = v; draw(); }
  } });
  draw();
}

function mix(a, b, f) { return '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - f) + parseInt(b.slice(i, i + 2), 16) * f).toString(16).padStart(2, '0')).join(''); }
// 악어 집게(놋쇠). (x, y)가 무는 점, 위로 자루가 선다.
function clipShape(g, x, y, D, color) {
  const { el, K } = S;
  el('path', { d: `M${x - 9 * K},${y - D / 2 - 2} L${x - 6 * K},${y - D / 2 - 26 * K} L${x + 6 * K},${y - D / 2 - 26 * K} L${x + 9 * K},${y - D / 2 - 2} Z`, fill: 'url(#band26)', stroke: '#5c4510', 'stroke-width': 1 }, g);
  el('rect', { x: x - 10 * K, y: y - D / 2 - 4 * K, width: 20 * K, height: D + 8 * K, rx: 3, fill: 'url(#band26)', stroke: '#5c4510', 'stroke-width': 1, 'fill-opacity': 0.9 }, g);
  el('rect', { x: x - 5 * K, y: y - D / 2 - 40 * K, width: 10 * K, height: 16 * K, rx: 3, fill: color, stroke: '#111' }, g);
  return [x, y - D / 2 - 40 * K];
}

function draw() {
  if (!S) return;
  const { el, x0, x1, U, yw, Dmax, K } = S, g = S.dyn, m = mat();
  g.replaceChildren(); S.lead.replaceChildren();
  const D = Dmax * Math.sqrt(Amm() / 2), rx = Math.max(3, D * 0.2);
  const hot = Math.max(0, Math.min(0.75, (T() - 500) / 400)), [c1, c2] = LOOK[m.key];
  const hi = mix(c1, '#ff8a3c', hot), lo = mix(c2, '#c2280f', hot);
  g.insertAdjacentHTML('beforeend', `<defs><linearGradient id="wire26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lo}"/><stop offset="0.35" stop-color="${hi}"/><stop offset="1" stop-color="${lo}"/></linearGradient></defs>`);
  el('rect', { x: x0 - 8 * K, y: yw - D / 2, width: x1 - x0 + 16 * K, height: D, fill: 'url(#wire26)', stroke: '#3c3c3c', 'stroke-width': 1 }, g);
  el('path', { d: `M${x1 + 8 * K},${yw - D / 2} A${rx},${D / 2} 0 0 1 ${x1 + 8 * K},${yw + D / 2}`, fill: lo, stroke: '#3c3c3c', 'stroke-width': 1 }, g);
  el('ellipse', { cx: x0 - 8 * K, cy: yw, rx, ry: D / 2, fill: mix(c1, '#ffb070', hot), stroke: '#3c3c3c', 'stroke-width': 1 }, g);
  // 집게 둘과 저항계 선
  const xc = x0 + L() * U, mt = S.meter;
  const a = clipShape(g, x0, yw, D, '#1f1f1f');
  S.clip.replaceChildren();
  const b = clipShape(S.clip, xc, yw, D, '#D55E00');
  el('rect', { x: xc - 16 * K, y: yw - D / 2 - 44 * K, width: 32 * K, height: D + 50 * K, fill: '#ffffff', 'fill-opacity': 0.01 }, S.clip);
  el('path', { d: `M${mt.x + mt.w * 0.25},${mt.y + mt.h - 13 * K} C${mt.x + mt.w * 0.25},${mt.y + mt.h + 50 * K} ${a[0]},${a[1] - 60 * K} ${a[0]},${a[1]}`, fill: 'none', stroke: '#1f1f1f', 'stroke-width': 2.2 }, S.lead);
  el('path', { d: `M${mt.x + mt.w * 0.75},${mt.y + mt.h - 13 * K} C${mt.x + mt.w * 0.75},${mt.y + mt.h + 50 * K} ${b[0]},${b[1] - 60 * K} ${b[0]},${b[1]}`, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.2 }, S.lead);
  // 집게 사이 길이 L과 단면적 A 이름
  const yd = yw - D / 2 - 56 * K;
  if (xc - x0 > 16) {
    el('path', { d: `M${x0},${yd - 5} V${yd + 5} M${xc},${yd - 5} V${yd + 5} M${x0},${yd} H${xc}`, stroke: INK, 'stroke-width': 1.2, fill: 'none' }, g);
    const t = sym(el, INK, 'L', '', 20 * K, g); S.k.set(t, { x: Math.max(x0 + 14 * K, (x0 + xc) / 2), y: yd - 6 * K });
  }
  const ta = sym(el, INK, 'A', '', 20 * K, g); S.k.set(ta, { x: x0 - 8 * K - rx - 5 * K, y: yw + 7 * K }); ta.setAttribute('text-anchor', 'end');
  S.lcd.textContent = `${sigText(Rnow())} Ω`;
  S.tl.innerHTML = `${it('T')} = ${T()} K`;
  texts();
  drawGraph();
}

function texts() {
  const m = mat();
  $('Rval').innerHTML = tex(`\\textcolor{#840025}{R = ${sig(Rnow())}\\ \\Omega}`);
  $('Lread').innerHTML = tex(`L = ${sig(L())}\\ \\mathrm{m}`);
  $('rconst').innerHTML = tex(`\\rho_0 = ${sig(m.rho)}\\ \\Omega{\\cdot}\\mathrm{m},\\ \\alpha = ${sig(m.alpha, 2)}\\ \\mathrm{K^{-1}}`);
  $('Lval').innerHTML = tex(`${sig(L())}\\ \\mathrm{m}`);
  $('Aval').innerHTML = tex(`${sig(Amm())}\\ \\mathrm{mm^2}`);
  $('Tval').innerHTML = tex(`${T()}\\ \\mathrm{K}`);
}

// 기록 그래프. 세로 R (Ω), 가로 L (m) 또는 1/A (mm⁻²)
const AX = {
  L: { x: r => r.L, max: 5, name: `${it('L')} (m)`, same: (r, p) => r.mat === p.mat && r.T === p.T && r.A === p.A, f: p => x => resistance(p.rho, x, p.A * 1e-6), unit: 'Ω/m' },
  invA: { x: r => 1 / r.A, max: 20, name: `1/${it('A')} (mm⁻²)`, same: (r, p) => r.mat === p.mat && r.T === p.T && r.L === p.L, f: p => x => resistance(p.rho, p.L, 1e-6 / x), unit: 'Ω·mm²' },
};
function buildGraph(k) {
  const { el, w, h } = k;
  G = recPanel(k, { L: 66, T: 52, R: w - 22, B: h - 56, id: 'clip26r' });
  G.k = k;
  G.yname.innerHTML = `${it('R')} (Ω)`;
  legendRow(k, [
    ['지금', (cx, cy, g) => el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['기록', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: INK }, g)],
    ['식 (26.3.9)', (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)],
  ], { x: w - 22, y: 30, g: el('g') });
  drawGraph();
}
function drawGraph() {
  if (!G) return;
  const X = AX[$('axis').value], m = mat(), p = { mat: m.key, T: T(), A: Amm(), L: L(), rho: rhoAt(m.rho, m.alpha, T()) }, R = Rnow();
  const same = recs.filter(r => X.same(r, p));
  G.set(0, X.max, 0, upTo(1.1 * Math.max(1e-3, ...same.map(r => r.R), R, X.f(p)(X.max))));
  G.xname.innerHTML = X.name;
  G.curve(G.ref, X.f(p), 0, X.max, 2);
  G.pts.replaceChildren();
  for (const r of recs) { const s = X.same(r, p); if (s || r.R <= G.y1) G.dot(X.x(r), r.R, { fill: s ? INK : null, op: s ? 1 : 0.5 }); }
  G.k.set(G.cur, { cx: G.gx(X.x(p)), cy: G.gy(R) });
  const a = same.length >= 2 ? slopeThroughOrigin(same.map(r => [X.x(r), r.R])) : null;
  G.slope.style.display = a === null ? 'none' : '';
  if (a !== null) G.slope.textContent = `기록 점 기울기 ${sigText(a)} ${X.unit}`;
}

for (const id of ['L', 'A', 'T']) $(id).addEventListener('input', draw);
$('mat').addEventListener('change', draw);
$('axis').addEventListener('change', drawGraph);
$('rec').addEventListener('click', () => {
  const r = { mat: mat().key, T: T(), A: Amm(), L: L(), R: Rnow() };
  if (!recs.some(o => o.mat === r.mat && o.T === r.T && o.A === r.A && o.L === r.L)) recs.push(r);
  drawGraph();
});
$('reset').addEventListener('click', () => { for (const key in START) $(key).value = START[key]; recs = []; draw(); });
texts();
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
