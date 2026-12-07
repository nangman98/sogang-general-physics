// 37장 "길이 수축" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 37.2.2처럼 점 A의 관찰자 옆을 고유 길이 L0인 우주선이 상대 속력 v로 지나간다.
// 관찰자 기준틀에서는 우주선이 오른쪽으로 가고 운동 방향 길이만 L = L0/γ (37.2.1)로 짧다(높이는 그대로, 그림을 가로로만 줄인다).
// 앞 B와 뒤 C가 A를 지나는 두 사건은 A에서 일어나므로 A가 잰 간격이 고유 시간 Δt0 = L/v다 (37.2.3).
// 우주선 기준틀에서는 우주선이 고유 길이 L0로 멈춰 있고 A가 왼쪽으로 지나간다. 이 기준틀에서 잰 간격은 Δt = L0/v (37.2.2)다.
// 별은 관찰자 기준틀에 멈춰 있고 아래 자는 보고 있는 기준틀에 멈춰 있다.
// 화면 배율은 고유 길이가 장면 폭의 0.5가 되도록 L0에 따라 정한다. 화면 속력은 β에 비례하고(빛이면 장면 폭을 2.2 s에 지난다) 한 번 지나가면 되풀이한다.
// B나 C가 A를 지나는 순간 A 둘레가 잠깐 밝아진다.
import { gamma, contract, passTimes } from './relativity.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, stepOf } from '../../core/simshell.js';
import { clamp, halo, it, sub, text, cardBox, texNum, SERIF } from './scenery.js';

const CROSS = 2.2;   // 빛이 장면 폭을 지나는 화면 시간(s, 1배속)
const $ = id => document.getElementById(id);
const beta = () => Number($('beta').value), L0 = () => Number($('L0').value), ship = () => $('frame').value === 'ship';
let s = 0, S = null;   // s 지금까지 움직인 화면 거리(px)
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const STARS = Array.from({ length: 140 }, () => [rnd(), rnd(), 0.4 + 1.4 * rnd() ** 3, 0.35 + 0.6 * rnd()]);

// 읽기 카드. 장면을 짓기 전에 채워 카드 크기를 잰다.
function reads() {
  const b = beta(), sh = ship();
  const L = contract(L0(), b), pt = passTimes(L0(), b);
  $('Lval').innerHTML = tex(`\\textcolor{#840025}{L = ${texNum(L)}\\ \\mathrm{m}}`);
  $('gval').innerHTML = tex(`\\gamma = ${texNum(gamma(b))}`);
  $('tval').innerHTML = tex(sh ? `\\Delta t = ${texNum(pt.ship * 1e6)}\\ \\mathrm{\\mu s}` : `\\Delta t_0 = ${texNum(pt.observer * 1e6)}\\ \\mathrm{\\mu s}`);
  $('bval').innerHTML = tex(fmt(b, 2));
  $('L0val').innerHTML = tex(`${L0()}\\ \\mathrm{m}`);
}
reads();

stage($('scene'), k => {
  const { el, w, h } = k, q = clamp(Math.min(w / 700, h / 380), 0.75, 1.35), card = cardBox($('scene'));
  el('defs').innerHTML = `
    <linearGradient id="space" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0d1a2e"/><stop offset="1" stop-color="#1d3150"/></linearGradient>
    <linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1f4f7"/><stop offset="0.45" stop-color="#c3ccd5"/><stop offset="1" stop-color="#7d8995"/></linearGradient>
    <linearGradient id="fin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d0d7de"/><stop offset="1" stop-color="#6b7783"/></linearGradient>
    <linearGradient id="flame" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fff6b0"/><stop offset="0.5" stop-color="#ffb347" stop-opacity="0.9"/><stop offset="1" stop-color="#ff6a2b" stop-opacity="0"/></linearGradient>
    <radialGradient id="pane" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#bfe3ff"/><stop offset="1" stop-color="#2f6f9f"/></radialGradient>
    <radialGradient id="beacon" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#e8edf2"/><stop offset="1" stop-color="#6c7884"/></radialGradient>
    <radialGradient id="flash"><stop offset="0" stop-color="#F0E442" stop-opacity="0.95"/><stop offset="1" stop-color="#F0E442" stop-opacity="0"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#space)' });
  const stars = el('g');
  const top = card.b + 8;   // 길이 표시 줄이 읽기 카드 아래에 오게 한다
  // 세로 배치. 길이 표시 줄, 우주선, 화살표 줄, A(표지), 자
  const rulerY = h - 34 * q, aY = rulerY - 40 * q, arrowY = aY - 46 * q;
  const H = clamp((arrowY - 26 * q - top - 50 * q) * 0.9, 40, 120 * q), shipY = arrowY - 26 * q - H / 2, dimY = Math.max(top + 24 * q, shipY - H / 2 - 22 * q);
  S = { el, w, h, q, stars, rulerY, aY, arrowY, shipY, H, dimY, card };
  S.ruler = el('g'); S.dim = el('g');
  S.shipG = el('g'); S.body = el('g', {}, S.shipG);
  S.flash = el('circle', { r: 26 * q, fill: 'url(#flash)', opacity: 0 });
  S.A = el('g');
  el('line', { x1: 0, y1: -H - 70 * q, x2: 0, y2: 10 * q, stroke: '#ffffff', 'stroke-width': 1, 'stroke-dasharray': '4 5', opacity: 0.45 }, S.A);
  el('rect', { x: -4 * q, y: 0, width: 8 * q, height: rulerY - aY, fill: '#8d98a3' }, S.A);
  el('circle', { cx: 0, cy: 0, r: 11 * q, fill: 'url(#beacon)', stroke: '#000000', 'stroke-width': 1.2 }, S.A);
  el('circle', { cx: 0, cy: 0, r: 3.5 * q, fill: '#F0E442', stroke: '#000000', 'stroke-width': 1 }, S.A);
  S.Alab = halo(text(el, it('A'), { x: 16 * q, y: 7 * q, 'font-size': 20 * q, 'font-weight': 700, fill: '#ffffff' }, S.A), 0);
  S.Alab.setAttribute('stroke', 'none');
  S.labB = text(el, it('B'), { 'font-size': 20 * q, 'font-weight': 700, fill: '#ffffff', 'text-anchor': 'start' });
  S.labC = text(el, it('C'), { 'font-size': 20 * q, 'font-weight': 700, fill: '#ffffff', 'text-anchor': 'end' });
  S.arr = bigArrow(k, '#56B4E9', { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  S.arr.g.setAttribute('stroke', '#000000'); S.arr.g.setAttribute('stroke-width', 1.2);
  S.vlab = text(el, it('v'), { 'font-size': 21 * q, 'font-weight': 700, fill: '#ffffff', 'text-anchor': 'middle' });
  for (const [x, y, r, o] of STARS) el('circle', { cx: x * w, cy: y * h, r, fill: '#ffffff', opacity: o }, stars);
  S.starsW = w;
  build();
});

// 우주선 그림. 고유 길이 Lp(px), 높이 H. (0, 0)이 뒤 C의 가운데이고 앞 B가 x = Lp다. 가로 배율로 줄일 때 선 굵기는 그대로 둔다.
function drawShip(Lp) {
  const { el, H, q } = S, g = S.body, e = (n, a) => el(n, a, g), ns = { 'vector-effect': 'non-scaling-stroke' };
  g.replaceChildren();
  const r = H / 2, nose = Math.min(0.28 * Lp, 1.6 * H);
  e('path', { d: `M${-0.32 * H},0 L0,${-0.22 * H} L0,${0.22 * H} Z`, fill: 'url(#flame)' });   // 불꽃
  e('path', { d: `M${0.04 * Lp},${-0.32 * r} L${0.2 * Lp},${-0.32 * r} L${0.06 * Lp},${-r * 1.15} L0,${-r * 1.15} Z`, fill: 'url(#fin)', stroke: '#2b333b', 'stroke-width': 1.2, ...ns });
  e('path', { d: `M${0.04 * Lp},${0.32 * r} L${0.2 * Lp},${0.32 * r} L${0.06 * Lp},${r * 1.15} L0,${r * 1.15} Z`, fill: 'url(#fin)', stroke: '#2b333b', 'stroke-width': 1.2, ...ns });
  e('path', { d: `M0,${-0.62 * r} L${Lp - nose},${-0.62 * r} C${Lp - 0.35 * nose},${-0.62 * r} ${Lp},${-0.2 * r} ${Lp},0 C${Lp},${0.2 * r} ${Lp - 0.35 * nose},${0.62 * r} ${Lp - nose},${0.62 * r} L0,${0.62 * r} Z`,
    fill: 'url(#hull)', stroke: '#2b333b', 'stroke-width': 1.5, ...ns });
  e('rect', { x: 0.05 * Lp, y: -0.62 * r, width: 0.05 * Lp, height: 1.24 * r, fill: '#9aa6b1', opacity: 0.6 });
  e('line', { x1: 0.02 * Lp, y1: 0.18 * r, x2: Lp - nose * 0.6, y2: 0.18 * r, stroke: '#D55E00', 'stroke-width': 2.5 * q, ...ns, opacity: 0.85 });
  const n = Math.max(3, Math.round((Lp - nose) / (0.11 * Lp + 14)));
  for (let i = 0; i < n; i++) e('ellipse', { cx: 0.18 * Lp + i * (Lp - nose - 0.2 * Lp) / Math.max(1, n - 1), cy: -0.2 * r, rx: 0.1 * r, ry: 0.1 * r, fill: 'url(#pane)', stroke: '#1c2733', 'stroke-width': 1, ...ns });
  e('path', { d: `M${Lp - 0.85 * nose},${-0.45 * r} C${Lp - 0.4 * nose},${-0.42 * r} ${Lp - 0.15 * nose},${-0.2 * r} ${Lp - 0.1 * nose},${-0.08 * r} L${Lp - 0.85 * nose},${-0.08 * r} Z`, fill: 'url(#pane)', stroke: '#1c2733', 'stroke-width': 1, ...ns });
}

// L0, β, 기준틀이 바뀌면 배율, 자, 길이 표시를 다시 만든다.
function build() {
  if (!S) return;
  const { el, w, q } = S, b = beta(), L = contract(L0(), b), sh = ship();
  S.px = 0.5 * w / L0();   // m당 px
  S.Lp = L0() * S.px; S.Ld = (sh ? L0() : L) * S.px;
  drawShip(S.Lp);
  S.body.setAttribute('transform', `scale(${(S.Ld / S.Lp).toFixed(4)},1)`);
  // 자: 보고 있는 기준틀에 멈춰 있다. 0을 장면 가운데에 두고 1·2·5 간격 눈금
  S.ruler.replaceChildren();
  el('line', { x1: 0, y1: S.rulerY, x2: w, y2: S.rulerY, stroke: '#cfd8e1', 'stroke-width': 1.5 }, S.ruler);
  const half = w / 2 / S.px, st = stepOf(0, half);
  for (let m = -Math.floor(half / st) * st; m <= half + 1e-9; m += st) {
    const X = w / 2 + m * S.px;
    el('line', { x1: X, y1: S.rulerY, x2: X, y2: S.rulerY + 7 * q, stroke: '#cfd8e1', 'stroke-width': 1.5 }, S.ruler);
    if (X > 20 && X < w - 50 * q) el('text', { x: X, y: S.rulerY + 22 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#cfd8e1' }, S.ruler).textContent = String(m).replace('-', '−');
  }
  text(el, `${it('x')} (m)`, { x: w - 10, y: S.rulerY + 22 * q, 'text-anchor': 'end', 'font-size': 15 * q, fill: '#ffffff' }, S.ruler);
  // 길이 표시(우주선 위 양끝 화살표)
  S.dim.replaceChildren();
  S.dimLine = el('line', { y1: S.dimY, y2: S.dimY, stroke: '#ffffff', 'stroke-width': 1.5, 'marker-start': 'url(#dimh)', 'marker-end': 'url(#dimh)' }, S.dim);
  if (!document.getElementById('dimh')) el('defs', {}, S.dim).innerHTML = `<marker id="dimh" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,1 L10,5 L0,9 z" fill="#ffffff"/></marker>`;
  S.dimTicks = [0, 1].map(() => el('line', { y1: S.dimY - 7 * q, y2: S.shipY - 0.3 * S.H, stroke: '#ffffff', 'stroke-width': 1, opacity: 0.6 }, S.dim));
  S.dimLab = halo(text(el, sh ? sub(it('L'), '0') : it('L'), { y: S.dimY - 8 * q, 'text-anchor': 'middle', 'font-size': 20 * q, 'font-weight': 700, fill: '#ffffff' }, S.dim), 0);
  S.dimLab.setAttribute('stroke', 'none');
  // 처음 자리. 관찰자 기준틀은 앞 B가 A보다 장면 폭 0.1만큼 왼쪽, 우주선 기준틀은 A가 B보다 그만큼 오른쪽
  S.s0 = sh ? w / 2 - S.Ld / 2 - 0.1 * w + 40 * q : 0.4 * w + 40 * q;
  s = S.s0; draw();
}

function draw() {
  if (!S) return;
  const { w, q, set } = { ...S, set: (e, a) => { for (const [k, v] of Object.entries(a)) e.setAttribute(k, typeof v === 'number' ? v.toFixed(1) : v); } };
  const b = beta(), sh = ship(), Ld = S.Ld, g = gamma(b), span = w + Ld + 80 * q;
  const d = s % span;
  // 관찰자 기준틀: A는 가운데, 우주선 뒤 C가 왼쪽 밖에서 출발. 우주선 기준틀: 우주선 가운데, A가 오른쪽 밖에서 출발.
  const xC = sh ? (w - Ld) / 2 : -Ld - 40 * q + d, xA = sh ? w + 40 * q - d : w / 2;
  set(S.shipG, { transform: `translate(${xC.toFixed(1)},${S.shipY.toFixed(1)})` });
  set(S.A, { transform: `translate(${xA.toFixed(1)},${S.aY.toFixed(1)})` });
  // 별(관찰자 기준틀에 멈춤)
  const so = sh ? -(s % w) : 0;
  set(S.stars, { transform: `translate(${so.toFixed(1)},0)` });
  if (!S.stars2) { S.stars2 = S.stars.cloneNode(true); S.stars.parentNode.insertBefore(S.stars2, S.stars.nextSibling); }
  set(S.stars2, { transform: `translate(${(so + w).toFixed(1)},0)` });
  // 앞 B, 뒤 C 이름, 길이 표시
  set(S.labB, { x: xC + Ld + 8 * q, y: S.shipY + 7 * q });
  set(S.labC, { x: xC - 0.3 * S.H - 4 * q, y: S.shipY + 7 * q });
  set(S.dimLine, { x1: xC, x2: xC + Ld });
  S.dimTicks.forEach((t, i) => set(t, { x1: xC + i * Ld, x2: xC + i * Ld }));
  set(S.dimLab, { x: xC + Ld / 2 });
  // 화살표: 관찰자 기준틀은 우주선 가운데 아래(오른쪽), 우주선 기준틀은 A 위(왼쪽)
  const al = 30 * q + 70 * q * b, ax = sh ? xA : xC + Ld / 2;
  S.arr.set(ax - (sh ? 0 : al / 2), S.arrowY, sh ? ax - al : ax + al / 2, S.arrowY);
  set(S.vlab, { x: sh ? ax - al - 14 * q : ax + al / 2 + 14 * q, y: S.arrowY + 7 * q });
  // B나 C가 A를 지날 때 A 둘레가 밝아진다(화면 거리 18 px 안).
  const near = Math.min(Math.abs(xC + Ld - xA), Math.abs(xC - xA));
  set(S.flash, { cx: xA, cy: S.aY, opacity: clamp(1 - near / (18 * q), 0, 1).toFixed(2) });
  reads();
}

function reset() { s = S?.s0 ?? 0; draw(); }
clock({
  step(dt) { s += beta() * S.w / CROSS * dt; draw(); },
  reset,
});
for (const id of ['beta', 'L0']) $(id).addEventListener('input', build);
$('frame').addEventListener('change', build);
reset();
