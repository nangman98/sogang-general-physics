// 37장 "길이 수축" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "움직이는 물체의 길이는 두 끝 자리를 같은 시각에 표시해야 재지고, 그렇게 잰 길이는 L0/γ다."
// 관찰자 기준틀에서 고유 길이 L0인 우주선이 속력 v로 점 A의 관찰자 옆을 지나간다. 땅의 자를 따라 시계를 맞춘 표시기들이 있고
// 시계들은 모두 같은 시각을 보인다. 학생이 "동시에 표시"를 누르면 그 시각에 우주선 앞 B와 뒤 C 아래의 표시기가 자에 자국을 찍는다.
// 자국 사이 거리가 관찰자 기준틀에서 잰 길이 L이다. 앞의 자리는 식 (37.2.1)이 아니라 우주선 기준틀의 앞(x′ = L0)을 로런츠 변환해 구한다
// (relativity.js shipEnds). A의 시계는 B와 C가 A를 지나는 두 순간을 찍어 그 간격 Δt0(A의 고유 시간)로 vΔt0도 잰다.
// "뒤 끝은 0.2 µs 늦게 표시"를 켜면 뒤 자국을 0.2 µs 늦게 찍어 동시가 아닌 표시로 잰 길이가 틀리는 것을 본다.
// "기록"은 연속 기록이다. 켜 두면 자국을 찍을 때마다 (β, L/L0)를 오른쪽 그래프에 찍고 1/γ = √(1 − β²) (37.2.1) 곡선을 기준선으로 겹친다. ↺는 자국과 기록을 지운다.
import { gamma, C, shipEnds, passA } from './relativity.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, stepOf } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { clamp, halo, it, sub, text, cardBox, texNum, plotFrame, qname, SERIF } from './scenery.js';

const CROSS = 2.2, LATE = 0.2e-6;   // 빛이 장면 폭을 지나는 화면 시간(s, 1배속), 늦게 찍는 시간(s)
const PINK = '#CC79A7';
const $ = id => document.getElementById(id);
const beta = () => Number($('beta').value), L0 = () => Number($('L0').value), late = () => $('late').checked;
let s = 0, S = null, G = null, mark = null, recs = [];   // s 지금까지 움직인 화면 거리(px), mark 찍은 자국 { back, front, t, late }
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const STARS = Array.from({ length: 140 }, () => [rnd(), rnd(), 0.4 + 1.4 * rnd() ** 3, 0.35 + 0.6 * rnd()]);
// 관찰자 시각(s). 화면 거리 s를 화면 속력으로 나눠 물리 시각으로 바꾼다. 뒤 C는 t = 0에 x0(m)에 있다.
const tNow = () => (S ? (s % S.span) / S.px / (beta() * C) : 0);
const ends = t => shipEnds(t, L0(), beta(), S?.x0 ?? 0);

function reads() {
  const b = beta(), t = tNow();
  const L = mark ? mark.front - mark.back : null;
  $('Lval').innerHTML = `자국 간격 ${tex(`\\textcolor{#840025}{L = ${L === null ? '\\ldots' : texNum(L)}\\ \\mathrm{m}}`)}`;
  let pa = null; if (S) { const p = passA(L0(), b, S.x0); if (t >= p.back) pa = p.back - p.front; }
  $('tval').innerHTML = `A의 시계 ${tex(`v\\Delta t_0 = ${pa === null ? '\\ldots' : texNum(b * C * pa)}\\ \\mathrm{m}`)}`;
  $('rval').innerHTML = tex(`L/L_0 = ${L === null ? '\\ldots' : texNum(L / L0())}`);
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
  for (const [x, y, r, o] of STARS) el('circle', { cx: x * w, cy: y * h, r, fill: '#ffffff', opacity: o }, stars);
  const top = card.b + 8;
  const rulerY = h - 30 * q, markY = rulerY - 54 * q, aY = markY - 34 * q, arrowY = aY - 40 * q;
  const H = clamp((arrowY - 22 * q - top) * 0.75, 36, 110 * q), shipY = arrowY - 22 * q - H / 2;
  S = { el, k, w, h, q, rulerY, markY, aY, arrowY, shipY, H, card };
  S.ground = el('rect', { x: 0, y: markY - 8 * q, width: w, height: h - markY + 8 * q, fill: '#2a3442', opacity: 0.85 });
  S.ruler = el('g'); S.marks = el('g'); S.clocks = el('g');
  S.shipG = el('g'); S.body = el('g', {}, S.shipG);
  S.flash = el('circle', { r: 26 * q, fill: 'url(#flash)', opacity: 0 });
  S.A = el('g');
  el('line', { x1: 0, y1: -H - 50 * q, x2: 0, y2: 10 * q, stroke: '#ffffff', 'stroke-width': 1, 'stroke-dasharray': '4 5', opacity: 0.45 }, S.A);
  el('rect', { x: -4 * q, y: 0, width: 8 * q, height: markY - aY - 8 * q, fill: '#8d98a3' }, S.A);
  el('circle', { cx: 0, cy: 0, r: 11 * q, fill: 'url(#beacon)', stroke: '#000000', 'stroke-width': 1.2 }, S.A);
  el('circle', { cx: 0, cy: 0, r: 3.5 * q, fill: '#F0E442', stroke: '#000000', 'stroke-width': 1 }, S.A);
  text(el, it('A'), { x: 16 * q, y: 7 * q, 'font-size': 20 * q, 'font-weight': 700, fill: '#ffffff' }, S.A);
  S.labB = text(el, it('B'), { 'font-size': 20 * q, 'font-weight': 700, fill: '#ffffff', 'text-anchor': 'start' });
  S.labC = text(el, it('C'), { 'font-size': 20 * q, 'font-weight': 700, fill: '#ffffff', 'text-anchor': 'end' });
  S.arr = bigArrow(k, '#56B4E9', { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  S.arr.g.setAttribute('stroke', '#000000'); S.arr.g.setAttribute('stroke-width', 1.2);
  S.vlab = text(el, it('v'), { 'font-size': 21 * q, 'font-weight': 700, fill: '#ffffff', 'text-anchor': 'middle' });
  build();
});

// 기록 그래프. 가로 β, 세로 L/L0, 1/γ 곡선
stage($('graphs'), k => {
  const { el, w, h } = k;
  const P = plotFrame(k, { x: 0, y: 30, w, h: h - 30, xr: [0, 1], yr: [0, 1.2], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2],
    xname: qname('β'), yname: `${qname('L')}/${qname('L')}<tspan baseline-shift="sub" font-size="0.7em">0</tspan>` });
  const pts = [];
  for (let i = 0; i <= 400; i++) { const b = i / 400; pts.push(`${P.gx(b).toFixed(1)},${P.gy(Math.sqrt(1 - b * b)).toFixed(1)}`); }
  const refG = el('g', {}, P.g), refL = el('g');
  el('polyline', { points: pts.join(' '), fill: 'none', stroke: COLOR.vel, 'stroke-width': 2.5 }, refG);
  G = { k, P, refG, refL, dots: el('g', {}, P.g), now: el('circle', { r: 7, fill: 'none', stroke: PINK, 'stroke-width': 2.5 }, P.g) };
  P.frame();
  const lg = (x, y, mk, txt, p) => { mk(x, y, p); text(el, txt, { x: x + 16, y: y + 5, 'font-size': 14, fill: COLOR.ink }, p); };
  lg(P.L + 18, P.B - 64, (x, y, p) => el('line', { x1: x - 10, x2: x + 10, y1: y, y2: y, stroke: COLOR.vel, 'stroke-width': 2.5 }, p), `1/${it('γ')} = √(1 − ${it('β')}²) (37.2.1)`, refL);
  lg(P.L + 18, P.B - 40, (x, y) => el('circle', { cx: x, cy: y, r: 5, fill: COLOR.ink }), '기록');
  lg(P.L + 18, P.B - 16, (x, y) => el('circle', { cx: x, cy: y, r: 7, fill: 'none', stroke: PINK, 'stroke-width': 2.5 }), '지금 잰 값');
  drawGraph();
});
function drawGraph() {
  if (!G) return;
  const { k, P } = G;
  for (const g of [G.refG, G.refL]) g.style.display = $('ref').checked ? '' : 'none';
  G.dots.replaceChildren();
  for (const r of recs) k.el('circle', { cx: P.gx(r.b), cy: P.gy(r.r), r: 5, fill: r.late ? '#ffffff' : COLOR.ink, stroke: COLOR.ink, 'stroke-width': 1.5 }, G.dots);
  G.now.style.display = mark ? '' : 'none';
  if (mark) k.set(G.now, { cx: P.gx(beta()), cy: P.gy((mark.front - mark.back) / L0()) });
}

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

// L0, β가 바뀌면 배율과 자를 다시 만들고 자국을 지운다. 화면 배율은 고유 길이가 장면 폭의 0.45가 되게 L0에 따라 정한다.
function build() {
  if (!S) return;
  const { el, w, q } = S, b = beta(), g = gamma(b);
  S.px = 0.45 * w / L0();   // m당 px
  S.Lp = L0() * S.px; S.Ld = S.Lp / g;
  drawShip(S.Lp);
  S.body.setAttribute('transform', `scale(${(1 / g).toFixed(4)},1)`);
  S.span = w + S.Ld + 80 * q;
  S.x0 = (-S.Ld - 40 * q - w / 2) / S.px;   // t = 0에 뒤 C의 자리(m, A가 0)
  // 자(관찰자 기준틀). A가 0
  S.ruler.replaceChildren();
  el('line', { x1: 0, y1: S.rulerY, x2: w, y2: S.rulerY, stroke: '#cfd8e1', 'stroke-width': 1.5 }, S.ruler);
  const half = w / 2 / S.px, st = stepOf(0, half / 2);
  for (let m = -Math.floor(half / st) * st; m <= half + 1e-9; m += st / 5) {
    const X = w / 2 + m * S.px, big = Math.abs(m / st - Math.round(m / st)) < 1e-6;
    el('line', { x1: X, y1: S.rulerY, x2: X, y2: S.rulerY - (big ? 9 : 4) * q, stroke: '#cfd8e1', 'stroke-width': big ? 1.5 : 1 }, S.ruler);
    if (big && X > 20 && X < w - 50 * q) el('text', { x: X, y: S.rulerY + 17 * q, 'text-anchor': 'middle', 'font-size': 12 * q, fill: '#cfd8e1' }, S.ruler).textContent = String(Math.round(m)).replace('-', '−');
  }
  text(el, `${it('x')} (m)`, { x: w - 10, y: S.rulerY + 17 * q, 'text-anchor': 'end', 'font-size': 14 * q, fill: '#ffffff' }, S.ruler);
  // 시계를 맞춘 표시기(자 위에 고르게 다섯 개)
  S.clocks.replaceChildren(); S.clockT = [];
  for (let i = 0; i < 5; i++) {
    const X = w * (i + 0.5) / 5;
    el('rect', { x: X - 30 * q, y: S.markY + 6 * q, width: 60 * q, height: 18 * q, rx: 3, fill: '#11161c', stroke: '#6b7682' }, S.clocks);
    S.clockT.push(el('text', { x: X, y: S.markY + 19 * q, 'text-anchor': 'middle', 'font-size': 11.5 * q, fill: '#ffffff' }, S.clocks));
  }
  mark = null; s = 0; draw();
}

function draw() {
  if (!S) return;
  const { w, q, el, px } = S, set = (e, a) => { for (const [k, v] of Object.entries(a)) e.setAttribute(k, typeof v === 'number' ? v.toFixed(1) : v); };
  const b = beta(), t = tNow(), E = ends(t), X = x => w / 2 + x * px;
  const xC = X(E.back), xB = X(E.front), Ld = xB - xC;
  set(S.shipG, { transform: `translate(${xC.toFixed(1)},${S.shipY.toFixed(1)})` });
  set(S.A, { transform: `translate(${(w / 2).toFixed(1)},${S.aY.toFixed(1)})` });
  set(S.labB, { x: xB + 8 * q, y: S.shipY + 7 * q });
  set(S.labC, { x: xC - 0.3 * S.H - 4 * q, y: S.shipY + 7 * q });
  const al = 30 * q + 70 * q * b, ax = xC + Ld / 2;
  S.arr.set(ax - al / 2, S.arrowY, ax + al / 2, S.arrowY);
  set(S.vlab, { x: ax + al / 2 + 14 * q, y: S.arrowY + 7 * q });
  S.vlab.style.display = ax + al / 2 + 14 * q < 14 * q ? 'none' : '';   // 장면 왼쪽 끝에 글자 조각만 보이지 않게
  $('mark').disabled = xC < 0 || xB > w;   // 두 끝이 모두 자 위에 있을 때만 표시한다
  const near = Math.min(Math.abs(xB - w / 2), Math.abs(xC - w / 2));
  set(S.flash, { cx: w / 2, cy: S.aY, opacity: clamp(1 - near / (18 * q), 0, 1).toFixed(2) });
  for (const c of S.clockT) c.textContent = `${(t * 1e6).toFixed(3)} µs`;
  // 자국
  S.marks.replaceChildren();
  if (mark) {
    const mb = X(mark.back), mf = X(mark.front);
    for (const [x, nm] of [[mb, 'C'], [mf, 'B']]) {
      el('path', { d: `M${x},${S.markY - 6 * q} L${x - 6 * q},${S.markY - 18 * q} H${x + 6 * q} Z`, fill: PINK, stroke: '#000', 'stroke-width': 1 }, S.marks);
      el('line', { x1: x, y1: S.markY - 6 * q, x2: x, y2: S.rulerY, stroke: PINK, 'stroke-width': 2.5 }, S.marks);
    }
    const yd = S.rulerY - 16 * q;
    el('line', { x1: mb, y1: yd, x2: mf, y2: yd, stroke: '#ffffff', 'stroke-width': 1.3 }, S.marks);
    const t2 = text(el, it('L'), { x: (mb + mf) / 2, y: yd - 4 * q, 'text-anchor': 'middle', 'font-size': 17 * q, 'font-weight': 700, fill: '#ffffff' }, S.marks);
    t2.style.display = Math.abs(mf - mb) > 24 * q ? '' : 'none';
  }
  reads();
  drawGraph();
}

// 동시에 표시. 지금 시각에 앞뒤 자리를 찍는다(뒤 끝을 늦게 표시하면 뒤는 LATE 뒤 자리).
function doMark() {
  markAt(tNow());
}
function markAt(t) {
  const E = ends(t), Eb = late() ? ends(t + LATE) : E;
  mark = { t, back: Eb.back, front: E.front, late: late() };
  draw();
}

function reset() { s = 0; mark = null; draw(); }
const ck = clock({
  step(dt) { s += beta() * S.w / CROSS * dt; draw(); },
  reset() { recs = []; $('beta').value = 0.8; $('L0').value = 230; $('late').checked = false; $('ref').checked = false; build(); reset(); },
});
for (const id of ['beta', 'L0']) $(id).addEventListener('input', build);
$('mark').addEventListener('click', doMark);
$('late').addEventListener('change', () => { if (mark) markAt(mark.t); });
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 자국으로 잰 점을 찍는다. 이미 찍은 (β, L/L0)는 건너뛴다. β나 L0을 바꾸면 자국이 지워지므로 다시 표시해야 한다.
autoRecord({ clock: ck, every: 0.4, ready: () => (mark ? '' : '"동시에 표시"를 누르면 기록'), take() {
  const r = (mark.front - mark.back) / L0(), b = beta();
  if (recs.some(x => x.b === b && Math.abs(x.r - r) < 1e-9)) return false;
  recs.push({ b, r, late: mark.late }); if (recs.length > 120) recs.shift(); drawGraph(); return true;
} });
reset();
