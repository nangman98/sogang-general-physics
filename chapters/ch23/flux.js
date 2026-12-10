// 23장 "전기 선속" 시뮬레이션(2026-12-08 고침). 오른쪽 앞(+x)으로 향하는 균일한 전기장 E를 비스듬히 위에서 본 3차원 장면이다.
// 눈은 E에서 45° 돌아가 있어 판이 E에 수직(θ = 0, 선속이 가장 큼)일 때 판 앞면이 넓게 보인다. 판이 옆으로 서는 각은 θ = 135°다.
// 학생이 알아내는 것: 판을 지나는 선속은 판을 뚫는 전기력선의 수에 비례하고 그 수는 A cos θ를 따른다.
// 전기력선 한 가닥이 10 N·m²/C를 나르도록 E에 수직인 평면에서 선 밀도를 E/10 (가닥/m²)로 둔다(gausslaw.js fieldLines, 칸마다 한 가닥, 칸 안 자리는 고정된 흔들림).
// 평평한 면: 한 변 √A인 정사각형 판이 세로축(y) 둘레로 돌아 넓이 벡터 A가 E와 각 θ를 이룬다. 판을 뚫는 선은 뚫는 자리에 점을 찍고
//   읽기 칸에 그 수 N을 센다(넓이 벡터 쪽으로 지나면 +). "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (θ, N)을 그래프에 찍고 같은 설정의 점은 다시 찍지 않는다. E와 A가 지금과 같은 기록만 채운 점이다.
//   "식 (23.1.3)"을 켜면 Φ/(10 N·m²/C) = (E cos θ)A/10 곡선을 겹친다. 넓이 벡터 끝을 끌어 θ를 바꾼다.
// 닫힌 원통 모드는 뺐다(2026-12-09, 닫힌 면의 알짜 선속은 가우스 법칙 쪽에서 다룬다).
import { tex, fmt } from '../../core/simkit.js';
import { stage, bigArrow, nice, stepOf, minus, qty } from '../../core/simshell.js';
import { plateFlux, fieldLines, pierces, countPierce, PER_LINE } from './gausslaw.js';
import { C, num, paints, sym, draggable, poly } from './scene.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const E = () => Number($('E').value), A = () => Number($('A').value), th = () => Number($('th').value);
const XL = 1.3, YM = 0.62, ZM = 0.62, VEC = 0.62;
// 위에서 비스듬히 내려다본 정사영. 세로축 둘레로 −45°, 가로축 둘레로 18° 돌린 눈.
const YAW = -45 * Math.PI / 180, PITCH = 18 * Math.PI / 180;
const cy = Math.cos(YAW), sy = Math.sin(YAW), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
// 세계 (x, y, z) → 화면 회전 좌표. 셋째 값(깊이)이 클수록 보는 사람 쪽.
const rot = ([x, y, z]) => { const x1 = x * cy + z * sy, z1 = -x * sy + z * cy; return [x1, y * cp - z1 * sp, y * sp + z1 * cp]; };
const CAM = [-sy * cp, sp, cy * cp];   // 보는 사람 쪽 단위 벡터(세계 좌표)
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
let S = null, G = null, rec = [];

function build(k) {
  const { el, w, h } = k;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grid23)', opacity: 0.6 });
  // 축척. 장면 상자의 여덟 꼭짓점이 들어가게.
  const corners = [];
  for (const x of [-XL, XL]) for (const y of [-YM, YM]) for (const z of [-ZM, ZM]) corners.push(rot([x, y, z]));
  const wx = Math.max(...corners.map(p => p[0])) - Math.min(...corners.map(p => p[0]));
  const wy = Math.max(...corners.map(p => p[1])) - Math.min(...corners.map(p => p[1]));
  const narrow = w < 700, top = narrow ? 92 : 16;
  const s = Math.min((w - 80) / wx, (h - top - 14) / wy);
  const ox = w / 2 + (narrow ? 0 : Math.min(90, (w - wx * s) / 2 - 10)), oy = top + (h - top - 10) / 2;
  const P = p => { const r = rot(p); return [ox + s * r[0], oy - s * r[1]]; };
  S = { k, el, set: k.set, w, h, s, P, K: Math.max(1, Math.min(1.5, h / 380)),
    back: el('g'), body: el('g'), front: el('g'), lab: el('g') };
  S.AV = bigArrow(k, C.A, { bw: 7 * S.K, hl: 17 * S.K, hw: 20 * S.K }); S.front.appendChild(S.AV.g);
  S.grip = el('circle', { r: 9 * S.K, fill: '#ffffff', stroke: C.A, 'stroke-width': 3 });
  let lastTh = th();
  draggable($('scene'), S.grip, k.toSvg, { cursor: 'grab', start: () => { lastTh = th(); }, move: p => {
    let best = lastTh, bd = Infinity;
    for (let t = 0; t <= 180; t++) { const [X, Y] = P(nrm(t).map(v => v * VEC)); const d = Math.hypot(X - p.x, Y - p.y) + 0.02 * Math.abs(t - lastTh); if (d < bd) { bd = d; best = t; } }
    lastTh = best;
    if (best !== th()) { $('th').value = best; draw(); }
  } });
  draw();
}

function nrm(t) { const r = t * Math.PI / 180; return [Math.cos(r), 0, Math.sin(r)]; }

// 전기력선의 (y, z) 자리(gausslaw.js). 선 밀도가 E/10 가닥/m²
const lattice = () => fieldLines(E(), YM);

function line(g, a, b, wd, op) {
  const [X0, Y0] = S.P(a), [X1, Y1] = S.P(b);
  S.el('line', { x1: X0, y1: Y0, x2: X1, y2: Y1, stroke: C.E, 'stroke-width': wd, 'stroke-opacity': op, 'stroke-linecap': 'round' }, g);
}
function head(g, a, b, op) {
  const [X0, Y0] = S.P(a), [X1, Y1] = S.P(b);
  const L = Math.hypot(X1 - X0, Y1 - Y0), ux = (X1 - X0) / L, uy = (Y1 - Y0) / L, sz = 7 * S.K;
  S.el('path', { d: `M${X1 - ux * sz - uy * sz * 0.6},${Y1 - uy * sz + ux * sz * 0.6} L${X1},${Y1} L${X1 - ux * sz + uy * sz * 0.6},${Y1 - uy * sz - ux * sz * 0.6} Z`, fill: C.E, 'fill-opacity': op }, g);
}
const dotAt = (g, p) => { const [X, Y] = S.P(p); S.el('circle', { cx: X, cy: Y, r: 3.6 * S.K, fill: C.mark, stroke: '#000000', 'stroke-width': 1.2 }, g); };

function draw() {
  if (!S) return;
  for (const g of [S.back, S.body, S.front, S.lab]) g.replaceChildren();
  S.front.appendChild(S.AV.g);
  drawPlate();
  drawGraph();
  $('Eval').innerHTML = tex(`${E()}\\ \\mathrm{N/C}`);
  $('Aval').innerHTML = tex(`${fmt(A(), 2)}\\ \\mathrm{m^2}`);
  $('thval').innerHTML = tex(`${th()}^\\circ`);
}

// E 이름. 가장 안쪽 맨 위 줄의 오른쪽 끝 위. 장면 오른쪽 끝을 넘지 않게 한다.
function eLabel() {
  const [X, Y] = S.P([XL, YM, -ZM]);
  const t = sym(S.el, C.E, 'E', '', 24 * S.K, S.lab, { vec: true });
  S.set(t, { x: Math.min(X + 8 * S.K, S.w - 20 * S.K), y: Y - 14 * S.K });
}

function drawPlate() {
  const t = th(), n = nrm(t), L = Math.sqrt(A()), c = Math.cos(t * Math.PI / 180), facing = dot(n, CAM);
  const tv = [-n[2], 0, n[0]];   // 판 위 가로 방향
  // 전기력선. 판의 평면에서 둘로 나누어 판 뒤 부분은 판보다 먼저 그린다.
  for (const [y, z] of lattice()) {
    const a = [-XL, y, z], b = [XL, y, z];
    let xh = null;
    if (Math.abs(c) > 1e-6) { const x = -z * n[2] / n[0]; if (x > -XL && x < XL) xh = x; }
    const pierce = xh !== null && pierces(A(), t, [y, z]);
    const op = pierce ? 1 : 0.3, wd = (pierce ? 2.2 : 1.2) * S.K;
    const side = p => (dot(n, p) * facing > 0 ? S.front : S.back);
    if (xh === null) { line(side([0, y, z]), a, b, wd, op); head(side([0, y, z]), [XL - 0.3, y, z], [XL - 0.05, y, z], op); continue; }
    const m = [xh, y, z];
    line(side([(xh - XL) / 2, y, z]), a, m, wd, op);
    line(side([(xh + XL) / 2, y, z]), m, b, wd, op);
    head(side([(xh + XL) / 2, y, z]), [XL - 0.3, y, z], [XL - 0.05, y, z], op);
    if (pierce) dotAt(S.front, m);
  }
  // 판. 금속 테가 두른 반투명 판.
  const q = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([u, v]) => [u * L / 2 * tv[0], v * L / 2, u * L / 2 * tv[2]]);
  S.el('path', { d: poly(q.map(S.P)) + ' Z', fill: facing > 0 ? '#c9d6e4' : '#a9b6c4', 'fill-opacity': 0.62, stroke: '#000000', 'stroke-width': 2, 'stroke-linejoin': 'round' }, S.body);
  // 판의 E 방향 기준선과 각 θ 호
  const [X0, Y0] = S.P([0, 0, 0]);
  const [Xr, Yr] = S.P([VEC, 0, 0]);
  S.el('line', { x1: X0, y1: Y0, x2: Xr, y2: Yr, stroke: '#000000', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, S.front);
  const arc = [];
  for (let i = 0; i <= 24; i++) arc.push(S.P(nrm(t * i / 24).map(v => v * 0.3)));
  if (t >= 3) S.el('path', { d: poly(arc), fill: 'none', stroke: '#000000', 'stroke-width': 1.5 }, S.front);
  // 넓이 벡터와 손잡이
  const tip = n.map(v => v * VEC), [Xt, Yt] = S.P(tip);
  S.AV.set(X0, Y0, Xt, Yt);
  S.set(S.grip, { cx: Xt, cy: Yt }); S.front.appendChild(S.grip);
  S.el('circle', { cx: X0, cy: Y0, r: 3.5 * S.K, fill: '#000000' }, S.front);
  const la = sym(S.el, C.A, 'A', '', 24 * S.K, S.lab, { vec: true });
  const ux = (Xt - X0) / (Math.hypot(Xt - X0, Yt - Y0) || 1), uy = (Yt - Y0) / (Math.hypot(Xt - X0, Yt - Y0) || 1);
  S.set(la, { x: Xt + ux * 26 * S.K, y: Yt + uy * 26 * S.K + 8 * S.K });
  // θ 이름은 호 가운데 바깥. 호가 짧으면 기준선 아래.
  const mid = S.P(nrm(t / 2).map(v => v * 0.3 + (t < 25 ? 0 : 0))), [Xm, Ym] = mid;
  const lt = sym(S.el, '#000000', 'θ', '', 20 * S.K, S.lab);
  const vx = Xm - X0, vy = Ym - Y0, vl = Math.hypot(vx, vy) || 1;
  lt.style.display = t < 3 ? 'none' : '';
  if (t < 25) S.set(lt, { x: (X0 + Xr) / 2 + 10 * S.K, y: (Y0 + Yr) / 2 + 26 * S.K });
  else S.set(lt, { x: Xm + vx / vl * 16 * S.K, y: Ym + vy / vl * 16 * S.K + 7 * S.K });
  eLabel();
  const ph = plateFlux(E(), A(), t), N = countPierce(E(), A(), t, YM);
  $('ro').innerHTML = `<div class="read">뚫는 선 ${tex(`N = ${minus(N)}`)}</div>`
    + `<div class="read">${tex(`\\textcolor{#840025}{\\Phi = ${num(Math.abs(ph) < 1e-9 ? 0 : ph)}\\ \\mathrm{N\\cdot m^2/C}}`)}</div>`;
}

// 그래프. 가로축 θ (0–180°), 세로축 뚫는 선의 수 N. 세로 끝은 지금 EA/10에 맞춘 1·2·5 값이고 ± 대칭이다.
function buildGraph(k) {
  const { el, w, h } = k, svg = $('graphs');
  const L = 60, R = w - 20, T = 78, B = h - 50;
  G = { k, L, R, T, B, gx: th => L + (R - L) * th / 180, ticks: el('g') };
  let cp = svg.querySelector('#clip23f');
  if (!cp) cp = el('clipPath', { id: 'clip23f' }, svg.querySelector('defs'));
  cp.innerHTML = `<rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/>`;
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: C.ink, 'stroke-width': 1.2 });
  const small = { 'font-size': 13, fill: '#555555' };
  for (let a = 0; a <= 180; a += 30) {
    el('line', { x1: G.gx(a), y1: T, x2: G.gx(a), y2: B, stroke: '#efefef' });
    el('line', { x1: G.gx(a), y1: B, x2: G.gx(a), y2: B + 5, stroke: C.ink });
    el('text', { x: G.gx(a), y: B + 19, 'text-anchor': 'middle', ...small }).textContent = `${a}`;
  }
  el('text', { x: R, y: B + 38, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = qty('θ', '°');
  el('text', { x: L - 44, y: T - 14, 'font-size': 16 }).innerHTML = `뚫는 선 ${qty('N')}`;
  G.zero = el('line', { x1: L, x2: R, stroke: '#bdbdbd' });
  G.ref = el('polyline', { fill: 'none', stroke: C.E, 'stroke-width': 2.5, 'clip-path': 'url(#clip23f)' });
  G.dots = el('g', { 'clip-path': 'url(#clip23f)' });
  G.now = el('circle', { r: 7, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.6 });
  const lx = L + 60, y1 = T - 52, y2 = T - 30;
  el('circle', { cx: lx, cy: y1, r: 5, fill: C.ink });
  el('text', { x: lx + 12, y: y1 + 5, 'font-size': 14 }).textContent = '기록';
  el('circle', { cx: lx + 66, cy: y1, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 });
  el('text', { x: lx + 78, y: y1 + 5, 'font-size': 14 }).textContent = '지금';
  G.key = el('g');
  el('line', { x1: lx - 12, x2: lx + 14, y1: y2, y2, stroke: C.E, 'stroke-width': 2.5 }, G.key);
  el('text', { x: lx + 20, y: y2 + 5, 'font-size': 14 }, G.key).innerHTML = `식 (23.1.3)의 ${qty('Φ')} ÷ ${PER_LINE} N·m²/C`;
  drawGraph();
}

function drawGraph() {
  if (!G) return;
  const { k, L, R, T, B, gx } = G, el = k.el, top = nice(Math.max(1, E() * A() / PER_LINE * 1.1));
  const gy = v => B - (B - T) * (v + top) / (2 * top);
  G.ticks.replaceChildren();
  const st = stepOf(-top, top);
  for (let v = -top; v <= top + 1e-9; v += st) {
    el('line', { x1: L - 5, y1: gy(v), x2: L, y2: gy(v), stroke: C.ink }, G.ticks);
    el('text', { x: L - 9, y: gy(v) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#555555' }, G.ticks).textContent = minus(v);
  }
  k.set(G.zero, { y1: gy(0), y2: gy(0) });
  const on = $('ref').checked;
  G.ref.style.display = G.key.style.display = on ? '' : 'none';
  if (on) {
    const pts = [];
    for (let i = 0; i <= 180; i++) pts.push(`${gx(i).toFixed(1)},${gy(plateFlux(E(), A(), i) / PER_LINE).toFixed(1)}`);
    G.ref.setAttribute('points', pts.join(' '));
  }
  G.dots.replaceChildren();
  for (const r of rec) {
    const m = r.E === E() && r.A === A();
    el('circle', { cx: gx(r.th), cy: gy(r.N), r: 5, fill: m ? C.ink : '#ffffff', stroke: C.ink, 'stroke-width': 1.4, opacity: m ? 1 : 0.55 }, G.dots);
  }
  k.set(G.now, { cx: gx(th()), cy: gy(countPierce(E(), A(), th(), YM)) });
}

for (const id of ['E', 'A', 'th']) $(id).addEventListener('input', draw);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 설정의 점을 찍는다. 이미 찍은 설정이면 건너뛴다.
autoRecord({ every: 0.4, take() {
  const r = { th: th(), N: countPierce(E(), A(), th(), YM), E: E(), A: A() };
  if (rec.some(c => c.th === r.th && c.E === r.E && c.A === r.A)) return false;
  rec.push(r); if (rec.length > 120) rec.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  $('E').value = 500; $('A').value = 0.5; $('th').value = 60; $('ref').checked = false; rec = []; draw();
});
stage($('scene'), build);
stage($('graphs'), buildGraph);
