// 29장 "직선 도선의 자기장" 시뮬레이션(공용 틀 core/simshell.js, 측정 도우미 lab.js, 2026-12-08 고침). 종이 면에 수직인 긴 구리 도선의 단면을 1 cm 모눈 판 위에서 본다.
// 학생이 알아내는 것: 도선 둘레 자기장의 세기는 거리 R에 반비례한다(B = μ0i/2πR, 29.1.4). 1/R 축으로 바꾸면 기록 점이 원점을 지나는 직선이 된다.
// 전류 i > 0은 종이 면에서 나오는 쪽(⊙)이고 자기장선은 반시계, i < 0(⊗)이면 시계 방향이다.
// 자기장선은 도선을 중심으로 한 동심원이고 반지름이 일정한 비율로 커지게 그린다(선 간격이 R에 비례, 전류가 크면 촘촘하다).
// 측정기는 자기장 측정기를 단 나침반이고 끌어 옮긴다. 바늘과 굵은 B 화살표는 그 점의 알짜 자기장 방향이고 측정기는 그 크기를 잰다.
// "지구 자기장"을 켜면 화면 위쪽(북쪽)으로 B_E = 30.0 μT가 더해져 바늘이 두 장의 합을 가리키고 먼 곳의 측정값이 식에서 벗어난다.
// 도선에서 측정점까지 수직 거리 R을 점선으로 잇는다. R은 1.5 cm 이상이다. B 화살표는 나침반 테에서 시작하고 133 μT가 장면 높이의 0.55배다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (R, 잰 B)를 오른쪽 그래프에 찍되 직전 점과 같으면 건너뛴다. 가로축은 R이나 1/R이고 기준선은 μ0i/2πR (29.1.4)다. 같은 i, 같은 지구 자기장 설정인 점은 채운다.
// 읽기 칸은 R과 잰 B다. ↺는 기록을 지우고 처음 설정으로 돌린다.
import { wireB, wiresB } from './magfield.js';
import { sig } from './fieldlines.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { numTxt, upTo, italic, recPlot, legend, GREEN } from './lab.js';
import { autoRecord } from '../../core/autorec.js';
import { paints, board, wireDot, sym, draggable, chevron, BF, INK } from './scenery.js';

const RW = 0.35, RMIN = 1.5, B_REF = 133;   // cm 도선 반지름, 측정점 최소 거리, 화살표 기준(μT, 10 A에서 1.5 cm)
const DLNR = 0.3, I_REF = 5;              // 전류 5 A에서 이웃한 자기장선 반지름 비 e^0.3
const $ = id => document.getElementById(id);
const I = () => Number($('i').value);
const BE = 30;   // μT, 지구 자기장(화면 위쪽)
let P = { x: 3, y: 0 }, S = null, G = null, recs = [];
// 측정점의 알짜 자기장(μT, 화면 위 +y)과 R(cm)
function meas() {
  const R = Math.hypot(P.x, P.y), [bx, by] = wiresB([{ x: 0, y: 0, i: I() }], P.x, P.y), f = wireB(I(), R / 100) * 1e6 / (Math.hypot(bx, by) || 1);
  const B = [bx * f, by * f + ($('earth').checked ? BE : 0)];
  return { R, B, mag: Math.hypot(...B) };
}

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.7, h / 320)), s = Math.min(w, h) / 11, cx = w / 2, cy = h / 2;
  const X = x => cx + x * s, Y = y => cy - y * s;
  paints(el);
  board(el, w, h, X, Y, -w / 2 / s, w / 2 / s, -h / 2 / s, h / 2 / s);
  S = { k, el, set: k.set, K, w, h, s, X, Y, cx, cy, toCm: p => ({ x: (p.x - cx) / s, y: (cy - p.y) / s }) };
  S.lines = el('g'); S.rline = el('g'); S.wire = el('g');
  S.compass = el('g');
  S.B = bigArrow(k, BF, { bw: 7 * K, hl: 17 * K, hw: 20 * K });
  S.lb = sym(el, BF, 'B', '', 21 * K);
  S.lr = sym(el, INK, 'R', '', 19 * K);
  S.li = sym(el, INK, 'i', '', 21 * K);
  S.grab = el('circle', { r: 22 * K, fill: '#ffffff', 'fill-opacity': 0.01 });
  draggable($('scene'), S.grab, k.toSvg, { move: p => { P = clampProbe(S.toCm(p)); draw(); } });
  drawLines();
  draw();
});

// 측정점은 R ≥ 1 cm, 장면 안, 읽기 칸 아래에 둔다.
function clampProbe(q) {
  const { w, h, s, X, Y } = S, m = 26 * S.K;
  let x = Math.max((m - S.cx) / s, Math.min((w - m - S.cx) / s, q.x)), y = Math.max((S.cy - h + m) / s, Math.min((S.cy - m) / s, q.y));
  const r = Math.hypot(x, y);
  if (r < RMIN) { const a = r > 1e-6 ? Math.atan2(y, x) : 0; x = RMIN * Math.cos(a); y = RMIN * Math.sin(a); }
  const rb = readBox();
  if (rb && X(x) < rb.r + m && Y(y) < rb.b + m) y = (S.cy - (rb.b + m)) / s;
  return { x, y };
}
function readBox() {
  const a = document.querySelector('.readout').getBoundingClientRect(), b = $('scene').getBoundingClientRect();
  return a.width ? { r: a.right - b.left, b: a.bottom - b.top } : null;
}

// 동심원 자기장선. 반지름이 도선 표면에서 e^(DLNR·I_REF/|i|)배씩 커진다. 원마다 화살촉 세 개를 엇갈려 단다.
function drawLines() {
  if (!S) return;
  const { el, X, Y, s, K } = S, g = S.lines, i = I();
  g.replaceChildren();
  if (Math.abs(i) < 1e-9) return;
  const q = Math.exp(DLNR * I_REF / Math.abs(i)), far = Math.hypot(S.w, S.h) / 2 / s;
  let n = 0;
  for (let r = RW * q; r < far; r *= q, n++) {
    el('circle', { cx: X(0), cy: Y(0), r: r * s, fill: 'none', stroke: BF, 'stroke-width': 1.6, opacity: 0.85 }, g);
    if (r * s < 14) continue;
    for (let j = 0; j < 3; j++) {
      const a = (j * 120 + 37 * n + 20) * Math.PI / 180, ux = -Math.sin(a) * Math.sign(i), uy = Math.cos(a) * Math.sign(i);
      chevron(el, g, X(r * Math.cos(a)), Y(r * Math.sin(a)), ux, -uy, 9 * Math.sqrt(K), BF);
    }
  }
}

function draw() {
  if (!S) return;
  const { el, set, K, X, Y, s } = S, i = I();
  P = clampProbe(P);
  const M = meas(), R = M.R, B = M.mag, [bx, by] = M.B, m = Math.hypot(bx, by);
  const ux = m ? bx / m : 0, uy = m ? -by / m : 0;   // 화면 방향(y 아래)
  const px = X(P.x), py = Y(P.y), L = B / B_REF * 0.55 * Math.min(S.w, S.h);
  // 도선과 R 점선
  S.wire.replaceChildren(); wireDot(el, S.wire, X(0), Y(0), RW * s, i);
  S.rline.replaceChildren();
  el('line', { x1: X(0), y1: Y(0), x2: px, y2: py, stroke: INK, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, S.rline);
  // R 이름은 R 선 가운데에서 B와 반대쪽으로 비킨다(B는 R 선에 수직). 전류가 0이면 위쪽으로.
  const rx = P.x / R, ry = -P.y / R, nx = m ? -ux : -ry, ny = m ? -uy : rx, side = ny > 0 ? 1 : -1;
  set(S.lr, { x: (X(0) + px) / 2 + nx * 16 * K, y: (Y(0) + py) / 2 + ny * 16 * K + 7 * K });
  // 전류 이름 i는 도선 왼쪽 위. 측정점이 그쪽에 있으면 오른쪽 아래로.
  const iq = P.x < 0 && P.y > 0 ? 1 : -1;
  set(S.li, { x: X(0) + iq * (RW * s + 14 * K), y: Y(0) - iq * (RW * s + 6 * K) + 7 * K });
  // 나침반. 놋쇠 테, 흰 판, 바늘(N쪽 진한 회색)이 B를 가리킨다.
  const g = S.compass, rc = 15 * K;
  g.replaceChildren();
  el('circle', { cx: px, cy: py, r: rc + 3, fill: 'url(#brass29)', stroke: '#6b5422', 'stroke-width': 1 }, g);
  el('circle', { cx: px, cy: py, r: rc, fill: '#fdfcf7', stroke: '#b8a46a', 'stroke-width': 1 }, g);
  const nu = m ? [ux, uy] : [0, -1], vx = -nu[1], vy = nu[0], nl = rc * 0.85, nw = rc * 0.22;
  el('path', { d: `M${px + nu[0] * nl},${py + nu[1] * nl} L${px + vx * nw},${py + vy * nw} L${px - vx * nw},${py - vy * nw} Z`, fill: '#3a3a3a', stroke: INK, 'stroke-width': 0.8 }, g);
  el('path', { d: `M${px - nu[0] * nl},${py - nu[1] * nl} L${px + vx * nw},${py + vy * nw} L${px - vx * nw},${py - vy * nw} Z`, fill: '#ffffff', stroke: INK, 'stroke-width': 0.8 }, g);
  el('circle', { cx: px, cy: py, r: 2.2, fill: INK }, g);
  set(S.grab, { cx: px, cy: py });
  // B 화살표와 이름. 화살표가 짧으면 이름을 나침반 바깥(도선 반대쪽)에 둔다.
  const r0 = rc + 4;
  S.B.set(px + ux * r0, py + uy * r0, px + ux * (r0 + L), py + uy * (r0 + L));
  S.lb.style.display = L < 1 ? 'none' : '';
  if (L > 26 * K) set(S.lb, { x: px + ux * (r0 + L + 16 * K), y: py + uy * (r0 + L + 16 * K) + 7 * K });
  else set(S.lb, { x: px + (rx * 1) * (rc + 22 * K) - ux * 14 * K, y: py + ry * (rc + 22 * K) - uy * 14 * K + 7 * K });
  $('ival').innerHTML = tex(`${sig(i)}\\ \\mathrm{A}`) + (i > 0 ? ' ' + tex('\\odot') : i < 0 ? ' ' + tex('\\otimes') : '');
  $('Rval').innerHTML = tex(`R = ${sig(R)}\\ \\mathrm{cm}`);
  $('Bval').innerHTML = `측정기 ${tex(`\\textcolor{#840025}{B = ${sig(B)}\\ \\mu\\mathrm{T}}`)}`;
  drawGraph();
}
stage($('graphs'), k => {
  const { w, h } = k, T = 54;
  G = { k, P: recPlot(k, { L: 66, T, R: w - 18, B: h - 50, xname: '', yname: `잰 ${italic('B')} (μT)`, id: 'clip29w' }) };
  const lg1 = legend(k, w - 18, T - 32, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }]);
  G.lg = legend(k, lg1.getBBox().x - 14, T - 32, [{ kind: 'line', color: GREEN, text: `${italic('μ')}<tspan font-size="0.75em" dy="0.3em">0</tspan><tspan dy="-0.3em">${italic('i')}/2π${italic('R')} (29.1.4)</tspan>` }]);   // 식 기준선 범례(체크로 켬)
  drawGraph();
});
function drawGraph() {
  if (!G || !S) return;
  G.lg.style.display = $('ref').checked ? '' : 'none';
  const inv = $('axis').value === 'inv', M = meas(), same = c => c.i === I() && c.earth === $('earth').checked;
  G.P.xn.innerHTML = inv ? `1/${italic('R')} (cm⁻¹)` : `${italic('R')} (cm)`;
  const X = c => (inv ? 1 / c.R : c.R), Rmax = Math.hypot(S.w, S.h) / 2 / S.s;
  const xr = inv ? [0, upTo(1 / RMIN)] : [0, upTo(Rmax)];
  const ys = [M.mag, ...recs.map(c => c.B)], top = upTo(Math.max(wireB(I(), 0.02) * 1e6, ...ys, 1) * 1.05);
  G.P.draw({ xr, yr: [0, top], curves: !$('ref').checked ? [] : [{ f: x => { const R = inv ? 1 / x : x; return R > 0 ? wireB(I(), R / 100) * 1e6 : NaN; }, color: GREEN }],
    pts: recs.map(c => ({ x: X(c), y: c.B, on: same(c) })), cur: { x: X(M), y: M.mag } });
}
$('i').addEventListener('input', () => { drawLines(); draw(); });
$('earth').addEventListener('change', draw);
$('axis').addEventListener('change', drawGraph);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 점을 찍는다. 직전 점과 설정, 측정기 자리, 값이 같으면 건너뛴다(가만히 있으면 점이 쌓이지 않는다).
autoRecord({ every: 0.4, take() {
  const M = meas(), r = { i: I(), earth: $('earth').checked, R: M.R, B: M.mag }, last = recs[recs.length - 1];
  if (last && last.i === r.i && last.earth === r.earth && last.R === r.R && last.B === r.B) return false;
  recs.push(r); if (recs.length > 120) recs.shift(); drawGraph(); return true;
} });
$('reset').addEventListener('click', () => { $('ref').checked = false; $('i').value = 5; $('earth').checked = false; $('axis').value = 'R'; P = { x: 3, y: 0 }; recs = []; drawLines(); draw(); });
draw();
