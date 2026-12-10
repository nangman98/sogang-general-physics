// 22장 "점전하의 전기장" 시뮬레이션(계산 efield.js, 장면 도우미 view.js·probe.js, 2026-12-08 다시 만듦).
// 학생이 알아내는 것: 점전하의 전기장 크기는 거리 제곱에 반비례하고(E ∝ 1/r²) |q|에 비례하며, 방향은 q의 부호로 정해진다.
// 1 cm 격자 평면 가운데에 점전하 q. 전기장 측정기를 끌어 옮기면 그 점의 전기장 E(초록 굵은 화살표)와 q까지 거리 r을 읽는다.
// "기록"은 연속 기록이다. 켜 두면 0.3 s마다 (r, E)를 오른쪽 그래프에 점으로 찍는다(직전 점과 자리, q가 같으면 건너뛴다). 가로축은 r와 1/r² 가운데 고른다(2026-12-09 두 칸을 한 칸으로 줄임).
// "식 (22.2.2)"를 켜면 지금 q의 교재 식 곡선(가로축 r)이나 직선(가로축 1/r², 기울기 |q|/4πε0)을 겹친다. 처음에는 꺼 둔다.
// 1/r² 가로축은 SI(m⁻²)라 기울기가 바로 |q|/4πε0이다. 기록한 점이 원점을 지나는 직선 위에 오면 E ∝ 1/r²이다.
// q를 바꾸면 전에 기록한 점은 속 빈 점이 되고 직선의 기울기가 |q|에 비례해 바뀐다. ↺는 기록을 지우고 처음 설정으로 돌린다.
import { fieldAt } from './efield.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numShort, arrowScale, barValue, halo, sym, ballDefs, ball, grip, scaleBar, placeLabels, arrowBoxes, readoutBox, scaleOf, EFLD, FORCE, CRIMSON, INK, SERIF } from './view.js';
import { fieldGrid, fieldLines, meterDefs, meter, upTo, linPanel, italic } from './probe.js';

const START = { q: 5, at: [4.5, 6] }, RMIN = 2, MAXREC = 40;
const $ = id => document.getElementById(id);
// 화살표 축척. view.js의 arrowScale처럼 가장 긴 화살표가 칸을 넘을 때 다시 맞추되, 칸의 1/12보다 짧아져도 다시 맞춘다
// (거리를 두 배로 하면 1/4이나 1/8로 주는 것은 한 번은 그대로 보인다).
const fitScale = (s, v, max) => arrowScale(s && v * s < max / 12 ? 0 : s, v, max);
let at = [...START.at], S = null, G = null, sc = 0, recs = [];
const qnC = () => Number($('q').value);
const ch = () => (qnC() ? [{ p: [0, 0], q: qnC() * 1e-9 }] : []);
const Evec = p => fieldAt([p[0] / 100, p[1] / 100], ch());
const meas = () => { const [ex, ey] = Evec(at); return { r: Math.hypot(...at), E: Math.hypot(ex, ey), ex, ey }; };

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K), U = Math.min(w / 30, h / 22);
  ballDefs($('scene'), 'c22'); meterDefs($('scene'));
  el('defs').innerHTML = `<linearGradient id="bg22p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fa"/><stop offset="1" stop-color="#e9eef3"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg22p)' });
  const CX = w / 2, CY = h / 2, XR = w / 2 / U, YR = h / 2 / U;
  for (let i = Math.ceil(-XR); i <= XR; i++) el('line', { x1: CX + i * U, y1: 0, x2: CX + i * U, y2: h, stroke: i % 5 ? '#e1e6eb' : '#d0d7de', 'stroke-width': 1 });
  for (let j = Math.ceil(-YR); j <= YR; j++) el('line', { x1: 0, y1: CY - j * U, x2: w, y2: CY - j * U, stroke: j % 5 ? '#e1e6eb' : '#d0d7de', 'stroke-width': 1 });
  S = { k, q, U, CX, CY, XR, YR, w, h, R: 15 * q, MR: 14 * q, Lmax: Math.min(150 * q, 0.3 * w) };
  S.toP = ([x, y]) => [CX + x * U, CY - y * U];
  S.grid = el('g'); S.fl = el('g'); S.marks = el('g');
  S.rline = el('line', { stroke: INK, 'stroke-width': 1.4, 'stroke-dasharray': '6 5' });
  S.b = el('g');
  S.m = el('g'); meter(k, S.m, S.MR);
  S.E = bigArrow(k, EFLD, { bw: 8 * q, hl: 19 * q, hw: 23 * q });
  S.nq = halo(el('text', { 'font-size': 20 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); S.nq.textContent = 'q';
  S.nr = halo(el('text', { 'font-size': 19 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); S.nr.textContent = 'r';
  S.nE = sym(k, EFLD, 'E', { size: 22 * q });
  S.bar = scaleBar(k, { x: w - 20 * q, y: h - 20 * q, size: 13 * q });
  S.grip = grip(k, INK, { name: '전기장 측정기, 끌어서 옮김', K: q, ring: false, body: S.m,
    move: (X, Y) => moveTo([(X - CX) / U, (CY - Y) / U]), key: (dx, dy) => moveTo([at[0] + 0.5 * dx, at[1] + 0.5 * dy]) });
  S.key = '';
  draw();
});

// 그래프 한 칸. 가로축은 고른 것(r 또는 1/r²), 세로축 E. 끝값은 기록한 값과 지금 측정값 가운데 큰 것에 맞춘다.
const XNAME = { r: `${italic('r')} (cm)`, inv: `1/${italic('r')}<tspan dy="-6" font-size="11">2</tspan><tspan dy="6"> (m</tspan><tspan dy="-6" font-size="11">−2</tspan><tspan dy="6">)</tspan>` };
stage($('graphs'), k => {
  const { el, w, h } = k;
  const L = 74, R = w - 18, T = 40, B = h - 56;
  G = { k };
  G.P = linPanel(k, { L, T, R, B, xname: '', yname: `${italic('E')} (N/C)`, id: 'c22pt' });
  G.xname = el('text', { x: R, y: B + 36, 'text-anchor': 'end', 'font-size': 15, fill: INK });
  const P = G.P;
  P.line = el('polyline', { fill: 'none', stroke: CRIMSON, 'stroke-width': 2.6, 'clip-path': P.clip });
  P.dots = el('g', { 'clip-path': P.clip });
  P.now = el('circle', { r: 7, fill: 'none', stroke: FORCE, 'stroke-width': 2.6 });
  // 범례(칸 오른쪽 위. E–r 곡선은 왼쪽 위에서 내려오고 E–1/r² 직선은 원점에서 오른쪽 위로 가므로 범례 자리를 가로축에 따라 옮긴다)
  G.leg = el('g');
  el('rect', { x: 0, y: 0, width: 168, height: 76, rx: 4, fill: '#ffffff', 'fill-opacity': 0.92, stroke: '#d9d9d9' }, G.leg);
  el('line', { x1: 10, y1: 18, x2: 38, y2: 18, stroke: CRIMSON, 'stroke-width': 2.6 }, G.leg);
  el('text', { x: 46, y: 23, 'font-size': 14, fill: INK }, G.leg).textContent = '식 (22.2.2)';
  el('circle', { cx: 24, cy: 40, r: 5, fill: INK, stroke: '#ffffff', 'stroke-width': 1.2 }, G.leg);
  el('text', { x: 46, y: 45, 'font-size': 14, fill: INK }, G.leg).textContent = '기록';
  el('circle', { cx: 24, cy: 61, r: 7, fill: 'none', stroke: FORCE, 'stroke-width': 2.6 }, G.leg);
  el('text', { x: 46, y: 66, 'font-size': 14, fill: INK }, G.leg).textContent = '지금 측정값';
  G.legAt = { r: [R - 178, T + 10], inv: [L + 12, T + 10] };
  drawGraph();
});

function moveTo([x, y]) {
  const m = (S.MR + 6 * S.q) / S.U, mb = (S.MR * 3.2) / S.U;   // 아래와 오른쪽에는 손잡이 자리를 더 남긴다
  x = Math.min(S.XR - mb, Math.max(-S.XR + m, Math.round(x * 2) / 2)); y = Math.min(S.YR - m, Math.max(-S.YR + mb, Math.round(y * 2) / 2));
  if (Math.hypot(x, y) < RMIN - 1e-9) return;
  if (x === at[0] && y === at[1]) return;
  at = [x, y]; draw();
}

function drawField() {
  const key = JSON.stringify([qnC(), $('grid').checked, $('lines').checked]);
  if (key === S.key) return;
  S.key = key;
  const c = ch().map(x => ({ p: [0, 0], q: x.q }));
  if ($('grid').checked && c.length) fieldGrid(S.k, S.grid, { ch: c, XR: S.XR, YR: S.YR, U: S.U, q: S.q, toP: S.toP }); else S.grid.replaceChildren();
  if ($('lines').checked && c.length) fieldLines(S.k, S.fl, { ch: c, XR: S.XR, YR: S.YR, q: S.q, toP: S.toP, w: S.w, h: S.h, perNC: 2.4 }); else S.fl.replaceChildren();
}

function draw() {
  if (!S) return;
  const { k, q, R, toP, Lmax } = S, Q = qnC(), m = meas();
  drawField();
  const O = toP([0, 0]), T = toP(at);
  ball(k, S.b, Math.sign(Q), R, 'c22'); k.set(S.b, { transform: `translate(${O[0].toFixed(1)},${O[1].toFixed(1)})` });
  k.set(S.m, { transform: `translate(${T[0].toFixed(1)},${T[1].toFixed(1)})` }); S.grip.at(...T);
  k.set(S.rline, { x1: O[0], y1: O[1], x2: T[0], y2: T[1] });
  // 기록한 자리
  S.marks.replaceChildren();
  for (const r of recs) { const [X, Y] = toP([r.x, r.y]); k.el('circle', { cx: X, cy: Y, r: 3.5 * q, fill: r.q === Q ? INK : '#ffffff', stroke: INK, 'stroke-width': 1.3 }, S.marks); }
  // E 화살표. 꼬리는 측정기 가운데(재는 점). 장면 밖으로 나가지 않게 남은 길이를 넘지 않는다.
  const E = m.E, ux = E > 0 ? m.ex / E : 0, uy = E > 0 ? -m.ey / E : 0, pad = 10 * q;
  const room = Math.min(ux > 0 ? (k.w - pad - T[0]) / ux : ux < 0 ? (pad - T[0]) / ux : Infinity, uy > 0 ? (k.h - pad - T[1]) / uy : uy < 0 ? (pad - T[1]) / uy : Infinity);
  // 음전하를 향하는 화살표는 전하 구슬을 넘지 않게 한다.
  const t = (O[0] - T[0]) * ux + (O[1] - T[1]) * uy, dp = Math.abs((O[0] - T[0]) * uy - (O[1] - T[1]) * ux);
  const room2 = t > 0 && dp < R + 4 ? Math.max(12 * q, t - R - 6 * q) : Infinity;
  sc = fitScale(sc, E, Math.min(Lmax, room, room2));
  const tip = E > 0 ? [T[0] + ux * E * sc, T[1] + uy * E * sc] : T;
  S.E.set(...T, ...tip);
  if (!(E > 0) || E * sc < 8 * q) S.E.g.style.display = 'none';
  S.nE.style.display = S.E.g.style.display;
  const bv = barValue(sc, Lmax);
  S.bar.set(bv * sc, E > 0 && bv * sc < 0.3 * k.w ? `${numShort(bv)} N/C` : '');
  const obst = [readoutBox($('scene')), S.bar.g.getBBox(), { x: O[0] - R, y: O[1] - R, width: 2 * R, height: 2 * R }, S.m.getBBox()];
  obst[3] = { x: T[0] + obst[3].x, y: T[1] + obst[3].y, width: obst[3].width, height: obst[3].height };
  if (S.E.g.style.display !== 'none') obst.push(...arrowBoxes(...T, ...tip, 12 * q));
  obst.push(...arrowBoxes(...O, ...T, 4));
  const d = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
  const rn = d(O, T);
  placeLabels([
    { t: S.nE, at: tip, dir: d(T, tip), r: 18 * q },
    { t: S.nq, at: O, dir: [-rn[0] - 0.3 * rn[1], -rn[1] + 0.3 * rn[0]], r: R + 13 * q },
    { t: S.nr, at: [(O[0] + T[0]) / 2, (O[1] + T[1]) / 2], dir: [rn[1], -rn[0]], r: 14 * q },
  ], obst, { x: 4, y: 4, width: k.w - 8, height: k.h - 8 });
  drawGraph();
  texts();
}

function drawGraph() {
  if (!G) return;
  const { k, P } = G, Q = qnC(), m = meas(), kq = Math.abs(fieldAt([0.01, 0], ch())[0]);   // kq = |q|/(4πε0) / (1 cm)² … E(r cm) = kq / r²
  const ax = $('axis').value, ym = upTo(1.08 * Math.max(10, m.E, ...recs.map(r => r.E)));
  const inv = r => 1e4 / r ** 2, f = ax === 'r' ? (o => o.r) : (o => inv(o.r));
  const xm = ax === 'r' ? 20 : upTo(1.08 * Math.max(25, inv(m.r), ...recs.map(r => inv(r.r))));   // 1/r² (m⁻²)
  P.set(xm, ym);
  G.xname.innerHTML = XNAME[ax];
  k.set(G.leg, { transform: `translate(${G.legAt[ax][0]},${G.legAt[ax][1]})` });
  if (ax === 'r') {
    const pts = [];
    for (let i = 0; i <= 160; i++) { const r = 0.6 + (20 - 0.6) * i / 160, E = kq / (r * r); pts.push(`${P.gx(r).toFixed(1)},${P.gy(Math.min(E, 3 * ym)).toFixed(1)}`); }
    P.line.setAttribute('points', kq ? pts.join(' ') : '');
  } else P.line.setAttribute('points', `${P.gx(0)},${P.gy(0)} ${P.gx(xm).toFixed(1)},${P.gy(kq * 1e-4 * xm).toFixed(1)}`);
  P.line.style.display = $('ref').checked ? '' : 'none';
  P.dots.replaceChildren();
  for (const r of recs) k.el('circle', { cx: P.gx(f(r)), cy: P.gy(r.E), r: 5, fill: r.q === Q ? INK : '#ffffff', stroke: INK, 'stroke-width': 1.4 }, P.dots);
  k.set(P.now, { cx: P.gx(f(m)), cy: P.gy(m.E) });
}

function texts() {
  const m = meas();
  $('qval').innerHTML = tex(`${num(qnC(), true)}\\ \\mathrm{nC}`);
  $('rread').innerHTML = tex(`r = ${num(m.r)}\\ \\mathrm{cm}`);
  $('Eread').innerHTML = tex(`\\textcolor{#840025}{E = ${num(m.E)}\\ \\mathrm{N/C}}`);
}

$('q').addEventListener('input', draw);
for (const id of ['axis', 'ref']) $(id).addEventListener('change', drawGraph);
for (const id of ['grid', 'lines']) $(id).addEventListener('change', draw);
// 연속 기록. 측정기를 끄는 동안 점이 이어지고 가만히 있으면 직전 점과 같아 늘지 않는다.
autoRecord({ every: 0.3, take() {
  const m = meas(), last = recs[recs.length - 1];
  if (last && last.x === at[0] && last.y === at[1] && last.q === qnC()) return false;
  recs.push({ x: at[0], y: at[1], r: m.r, E: m.E, q: qnC() });
  if (recs.length > MAXREC) recs.shift();
  draw(); return true;
} });
$('reset').addEventListener('click', () => {
  $('q').value = START.q; $('grid').checked = true; $('lines').checked = false; $('axis').value = 'r'; $('ref').checked = false;
  at = [...START.at]; sc = 0; recs = []; draw();
});
