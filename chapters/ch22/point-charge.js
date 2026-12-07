// 22장 "점전하의 전기장" 시뮬레이션(계산 efield.js, 장면 도우미 view.js). 1 cm 격자 평면 위 (−8, 0) cm에 점전하 q,
// "두 번째 전하"를 켜면 (8, 0) cm에 q2가 놓인다(q2 slider를 움직여도 켜진다). 2.5 cm마다 격자점에 전기장 방향 화살표를 그리고
// 셀수록 진하게 칠한다. 전기력선은 양전하에서 나와 음전하로 들어가거나 평면 밖으로 나간다(전하 크기 1 nC당 1.6가닥).
// 양전하가 하나도 없으면 음전하로 들어오는 선을 거꾸로 따라 그리고, 양전하가 있으면 그 선 가운데 양전하에서 나온 선과 겹치는 것은 뺀다.
// 노란 시험 전하 q0를 끌면 그 자리의 전기장 E(초록 굵은 화살표)와 q까지 거리 r을 보인다. 전하가 하나면 E = |q|/(4πε0 r²) (22.2.2)이고
// 둘이면 두 전기장의 벡터 합(22.2.3)이다. 화살표 축척은 E가 칸을 넘거나 아주 짧아질 때만 바꿔 r을 두 배로 하면 화살표가 1/4로 주는 것이 보인다.
import { fieldAt, pointE, traceLine } from './efield.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { num, numShort, arrowScale, barValue, halo, sym, ballDefs, ball, grip, scaleBar, placeLabels, arrowBoxes, readoutBox, scaleOf, EFLD, INK, SERIF } from './view.js';

const P1 = [-8, 0], P2 = [8, 0], START = { q: 5, q2: -5, test: [0, 6] }, RMIN = 1;
const $ = id => document.getElementById(id);
let test = [...START.test], S = null, sc = 0;
const charges = () => {
  const c = [{ p: P1, q: Number($('q').value) }];
  if ($('two').checked) c.push({ p: P2, q: Number($('q2').value) });
  return c.filter(x => x.q !== 0);
};
const si = c => c.map(x => ({ p: [x.p[0] / 100, x.p[1] / 100], q: x.q * 1e-9 }));   // cm, nC → m, C
const Eat = p => fieldAt([p[0] / 100, p[1] / 100], si(charges()));

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K), U = Math.min(h / 26, w / 34);
  ballDefs($('scene'), 'c22');
  el('defs').innerHTML = `<linearGradient id="bg22p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f7fa"/><stop offset="1" stop-color="#e9eef3"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg22p)' });
  const CX = w / 2, CY = h / 2, XR = w / 2 / U, YR = h / 2 / U;
  for (let i = Math.ceil(-XR); i <= XR; i++) el('line', { x1: CX + i * U, y1: 0, x2: CX + i * U, y2: h, stroke: i % 5 ? '#e1e6eb' : '#d0d7de', 'stroke-width': 1 });
  for (let j = Math.ceil(-YR); j <= YR; j++) el('line', { x1: 0, y1: CY - j * U, x2: w, y2: CY - j * U, stroke: j % 5 ? '#e1e6eb' : '#d0d7de', 'stroke-width': 1 });
  S = { k, q, U, CX, CY, XR, YR, R: 15 * q, Lmax: Math.min(170 * q, 0.22 * w) };
  S.toP = ([x, y]) => [CX + x * U, CY - y * U];
  S.grid = el('g'); S.fl = el('g');
  S.rline = el('line', { stroke: INK, 'stroke-width': 1.4, 'stroke-dasharray': '6 5' });
  S.b1 = el('g'); S.b2 = el('g');
  S.tb = el('g'); ball(k, S.tb, 1, 9 * q, 'c22', 'test');
  S.E = bigArrow(k, EFLD, { bw: 8 * q, hl: 19 * q, hw: 23 * q });
  const nm = sub => { const t = halo(el('text', { 'font-size': 19 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); t.innerHTML = `q${sub ? `<tspan font-size="0.7em" dy="0.3em">${sub}</tspan>` : ''}`; return t; };
  S.n1 = nm(''); S.n2 = nm('2'); S.n0 = nm('0');
  S.rn = halo(el('text', { 'font-size': 19 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); S.rn.textContent = 'r';
  S.En = sym(k, EFLD, 'E', { size: 22 * q });
  S.bar = scaleBar(k, { x: w - 20 * q, y: h - 20 * q, size: 13 * q });
  // 시험 전하 끌기(0.5 cm 단위). 전하에서 1 cm 안으로는 못 들어가고 화살표가 들어갈 만큼 가장자리를 남긴다.
  S.grip = grip(k, INK, { name: '시험 전하 q0, 끌어서 옮김', K: q, ring: false, body: S.tb,
    move: (X, Y) => moveTest([(X - CX) / U, (CY - Y) / U]), key: (dx, dy) => moveTest([test[0] + 0.5 * dx, test[1] + 0.5 * dy]) });
  S.key = '';
  draw();
});

function moveTest([x, y]) {
  const m = 30 * S.q / S.U;
  x = Math.min(S.XR - m, Math.max(-S.XR + m, Math.round(x * 2) / 2)); y = Math.min(S.YR - m, Math.max(-S.YR + m, Math.round(y * 2) / 2));
  if ([P1, P2].some((p, i) => (i === 0 || $('two').checked) && Math.hypot(p[0] - x, p[1] - y) < RMIN)) return;
  if (x === test[0] && y === test[1]) return;
  test = [x, y]; draw();
}

// 격자 화살표와 전기력선(전하가 바뀔 때만 다시 그린다)
function drawField() {
  const { k, U, XR, YR, q, toP } = S, ch = charges(), key = JSON.stringify([ch, $('lines').checked]);
  if (key === S.key) return;
  S.key = key;
  S.grid.replaceChildren(); S.fl.replaceChildren();
  if (!ch.length) return;
  const sp = 2.5, len = Math.min(0.62 * sp * U, 34 * q);
  for (let x = Math.ceil(-XR / sp) * sp; x <= XR; x += sp) for (let y = Math.ceil(-YR / sp) * sp; y <= YR; y += sp) {
    if (ch.some(c => Math.hypot(c.p[0] - x, c.p[1] - y) < 1.6)) continue;
    const [ex, ey] = fieldAt([x / 100, y / 100], si(ch)), E = Math.hypot(ex, ey);
    if (!(E > 0)) continue;
    const a = Math.min(0.6, Math.max(0.08, (Math.log10(E) - 1.5) / 3.5)), ux = ex / E, uy = -ey / E, [X, Y] = toP([x, y]);
    const x1 = X - ux * len / 2, y1 = Y - uy * len / 2, x2 = X + ux * len / 2, y2 = Y + uy * len / 2, hl = 7 * q, hw = 4 * q;
    k.el('path', { d: `M${x1.toFixed(1)},${y1.toFixed(1)} L${(x2 - ux * hl).toFixed(1)},${(y2 - uy * hl).toFixed(1)} M${x2.toFixed(1)},${y2.toFixed(1)} L${(x2 - ux * hl - uy * hw).toFixed(1)},${(y2 - uy * hl + ux * hw).toFixed(1)} L${(x2 - ux * hl + uy * hw).toFixed(1)},${(y2 - uy * hl - ux * hw).toFixed(1)} Z`,
      stroke: EFLD, fill: EFLD, 'stroke-width': 1.6 * q, 'stroke-opacity': a, 'fill-opacity': a, 'stroke-linejoin': 'round' }, S.grid);
  }
  if (!$('lines').checked) return;
  const box = [-XR - 2, -YR - 2, XR + 2, YR + 2], opt = { ds: 0.12, stopR: 0.45, box, n: 3000 };
  const pos = ch.filter(c => c.q > 0), neg = ch.filter(c => c.q < 0), lines = [];
  const start = (c, i, n) => { const a = 2 * Math.PI * (i + 0.5) / n; return [c.p[0] + 0.5 * Math.cos(a), c.p[1] + 0.5 * Math.sin(a)]; };
  for (const c of pos) { const n = Math.max(4, Math.round(1.6 * c.q)); for (let i = 0; i < n; i++) lines.push({ ...traceLine(start(c, i, n), ch, opt), dir: 1 }); }
  // 양전하에서 나온 선이 음전하마다 몇 가닥 들어갔는지 세고 모자란 만큼 음전하에서 거꾸로 그린다.
  for (const c of neg) {
    const n = Math.max(4, Math.round(1.6 * -c.q)), idx = ch.indexOf(c), got = lines.filter(l => l.end === 'charge' && l.hit === idx).length;
    if (got >= n) continue;
    const back = [];
    for (let i = 0; i < n; i++) { const l = traceLine(start(c, i, n), ch, { ...opt, dir: -1 }); if (l.end !== 'charge') back.push(l); }
    const need = n - got, pick = back.length <= need ? back : Array.from({ length: need }, (_, i) => back[Math.floor(i * back.length / need)]);
    for (const l of pick) lines.push({ ...l, dir: -1 });
  }
  for (const l of lines) {
    const P = l.pts.map(toP);
    k.el('polyline', { points: P.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), fill: 'none', stroke: EFLD, 'stroke-width': 1.5, 'stroke-opacity': 0.75 }, S.fl);
    // 선 가운데쯤에 방향 촉(화면 안에 있는 부분의 가운데)
    const inside = P.filter(([x, y]) => x > 0 && y > 0 && x < k.w && y < k.h);
    if (inside.length < 12) continue;
    const m = Math.floor(inside.length / 2), [ax, ay] = inside[m - 2], [bx, by] = inside[m + 2];
    let ux = bx - ax, uy = by - ay; const n = Math.hypot(ux, uy) || 1; ux *= l.dir / n; uy *= l.dir / n;
    const [cx, cy] = inside[m], s = 6 * q;
    k.el('path', { d: `M${(cx + ux * s).toFixed(1)},${(cy + uy * s).toFixed(1)} L${(cx - ux * s - uy * s * 0.7).toFixed(1)},${(cy - uy * s + ux * s * 0.7).toFixed(1)} L${(cx - ux * s + uy * s * 0.7).toFixed(1)},${(cy - uy * s - ux * s * 0.7).toFixed(1)} Z`, fill: EFLD }, S.fl);
  }
}

function draw() {
  if (!S) return;
  const { k, q, R, toP, Lmax } = S, two = $('two').checked, q1 = Number($('q').value), q2 = Number($('q2').value);
  drawField();
  ball(k, S.b1, Math.sign(q1), R, 'c22'); k.set(S.b1, { transform: `translate(${toP(P1).map(v => v.toFixed(1)).join(',')})` });
  ball(k, S.b2, Math.sign(q2), R, 'c22'); k.set(S.b2, { transform: `translate(${toP(P2).map(v => v.toFixed(1)).join(',')})` });
  S.b2.style.display = two ? '' : 'none'; S.n2.style.display = two ? '' : 'none';
  const T = toP(test), A = toP(P1);
  k.set(S.tb, { transform: `translate(${T[0].toFixed(1)},${T[1].toFixed(1)})` }); S.grip.at(...T);
  k.set(S.rline, { x1: A[0], y1: A[1], x2: T[0], y2: T[1] });
  const [ex, ey] = Eat(test), E = Math.hypot(ex, ey);
  // 화살표가 장면 밖으로 나가지 않게 그 방향으로 가장자리까지 남은 길이를 넘지 않게 한다.
  const ux = E > 0 ? ex / E : 0, uy = E > 0 ? -ey / E : 0, pad = 12 * q;
  const room = Math.min(ux > 0 ? (k.w - pad - T[0]) / ux : ux < 0 ? (pad - T[0]) / ux : Infinity, uy > 0 ? (k.h - pad - T[1]) / uy : uy < 0 ? (pad - T[1]) / uy : Infinity);
  sc = arrowScale(sc, E, Math.min(Lmax, room));
  const tip = E > 0 ? [T[0] + ex * sc, T[1] - ey * sc] : T, gap = E > 0 ? 11 * q / E : 0;
  S.E.set(T[0] + ex * gap, T[1] - ey * gap, ...tip);
  if (!(E > 0) || Math.hypot(tip[0] - T[0], tip[1] - T[1]) < 11 * q + 2) S.E.g.style.display = 'none';
  S.En.style.display = S.E.g.style.display;
  const bv = barValue(sc, Lmax);
  S.bar.set(bv * sc, E > 0 && bv * sc < 0.3 * k.w ? `${numShort(bv)} N/C` : '');
  const obst = [readoutBox($('scene')), S.bar.g.getBBox()];
  for (const p of [P1, ...(two ? [P2] : [])]) { const [x, y] = toP(p); obst.push({ x: x - R, y: y - R, width: 2 * R, height: 2 * R }); }
  obst.push({ x: T[0] - 10 * q, y: T[1] - 10 * q, width: 20 * q, height: 20 * q });
  if (E > 0) obst.push(...arrowBoxes(T[0], T[1], ...tip, 14 * q));
  obst.push(...arrowBoxes(A[0], A[1], T[0], T[1], 4));
  const d = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y) || 1; return [x / n, y / n]; };
  const rn = d(A, T);
  placeLabels([
    { t: S.En, at: tip, dir: d(T, tip), r: 18 * q },
    { t: S.n1, at: A, dir: [-0.7, -0.7], r: R + 14 * q },
    { t: S.n2, at: toP(P2), dir: [0.7, -0.7], r: R + 14 * q },
    { t: S.n0, at: T, dir: [-rn[0] * 0.3 - rn[1], -rn[1] * 0.3 + rn[0]].map(v => v || -0.7), r: 22 * q },
    { t: S.rn, at: [(A[0] + T[0]) / 2, (A[1] + T[1]) / 2], dir: [rn[1], -rn[0]], r: 14 * q },
  ], obst, { x: 4, y: 4, width: k.w - 8, height: k.h - 8 });
  texts();
}

function texts() {
  const two = $('two').checked, r = Math.hypot(test[0] - P1[0], test[1] - P1[1]), E = Math.hypot(...Eat(test));
  $('qval').innerHTML = tex(`${num(Number($('q').value), true)}\\ \\mathrm{nC}`);
  $('q2val').innerHTML = tex(`${num(Number($('q2').value), true)}\\ \\mathrm{nC}`);
  $('rread').innerHTML = tex(`r = ${num(r)}\\ \\mathrm{cm}`);
  const e = `E = ${num(E)}\\ \\mathrm{N/C}`;
  $('Eread').innerHTML = tex(two ? e : `\\textcolor{#840025}{${e}}`);   // 전하가 둘이면 E는 (22.2.2) 하나가 아니라 두 전기장의 합이다
}

$('q').addEventListener('input', draw);
$('q2').addEventListener('input', () => { $('two').checked = true; draw(); });
$('lines').addEventListener('change', draw);
$('two').addEventListener('change', () => {   // 시험 전하가 q2 자리에 있으면 비킨다
  if ($('two').checked && Math.hypot(test[0] - P2[0], test[1] - P2[1]) < RMIN) test = [test[0], test[1] + 2];
  draw();
});
$('reset').addEventListener('click', () => {
  $('q').value = START.q; $('q2').value = START.q2; $('two').checked = false; $('lines').checked = true;
  test = [...START.test]; sc = 0; draw();
});
