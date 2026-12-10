// 29장 "솔레노이드" 시뮬레이션(공용 틀 core/simshell.js, 측정 도우미 lab.js, 2026-12-08 고침). 지름 D = 4 cm인 솔레노이드를 축을 지나는 면으로 자른 단면을 1 cm 모눈 판 위에서 본다.
// 학생이 알아내는 것: 긴 솔레노이드 안의 자기장은 자리에 상관없이 고르고 n과 i에만 비례하며(B = μ0 i n, 29.4.3) 밖은 거의 0이다.
// 짧은 솔레노이드나 끝 근처에서는 고르지 않고 끝에서 가운데의 절반쯤이 된다는 것도 측정으로 드러난다.
// 위 줄 도선은 종이 면에서 나오는 전류(⊙), 아래 줄은 들어가는 전류(⊗)이고(i > 0) 단위 길이당 n번 감았다. 도선은 길이 방향으로 1/n 간격이다.
// 자기장선은 두 줄을 단위 길이당 전류 in인 전류 판으로 본 2차원 모형의 A 등고선이다(magfield.js solenoidA, 그림용).
// 자기장 측정기를 단면 어디로나 끈다(도선 줄에서 0.4 cm 안으로는 들어가지 않는다). 측정기 값은 감은 고리 N = round(n·길이)개가
// 그 점에 만드는 자기장을 고리마다 비오–사바르 법칙으로 구해 더한 것이다(magfield.js coilField). 분홍 화살표는 그 방향이다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (자리 x 또는 n, 잰 B)를 오른쪽 그래프에 찍되 직전 점과 같으면 건너뛴다. 기준선은 B = μ0 i n (29.4.3)이다. 가로축이 x이면 솔레노이드 양 끝을 점선으로 보이고
// 같은 i, n, 길이인 점을 채운다. 가로축이 n이면 같은 i, 길이인 점을 채운다. 읽기 칸은 측정기 자리와 잰 B다. ↺는 기록을 지우고 처음으로 돌린다.
import { solenoidA, solenoidB, coilField } from './magfield.js';
import { num, numTxt, upTo, italic, halo, recPlot, legend, GREEN } from './lab.js';
import { autoRecord } from '../../core/autorec.js';
import { sig } from './fieldlines.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { paints, board, wireDot, sym, note, draggable, fieldLines, chevron, grip, BF, INK } from './scenery.js';

const D = 4, DA = 3.5e-6, BTOP = 2 * Math.PI * 1e-3, YB_MIN = -0.5, YT_MAX = 4.6;   // cm, T·m, T
const $ = id => document.getElementById(id);
const I = () => Number($('i').value), N = () => Number($('n').value), LEN = () => Number($('len').value);
const START = { i: 2, n: 5, len: 20, axis: 'x' }, PROBE0 = { x: -3, y: 0.8 };
let pr = { ...PROBE0 }, S = null, G = null, recs = [];   // pr: 측정기 자리(cm)
// 측정기 자리의 자기장(T)
const meas = () => { const [bx, by] = coilField(I(), N() * 100, LEN() / 100, D / 100, pr.x / 100, pr.y / 100); return { bx, by, B: Math.hypot(bx, by) }; };

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.7, h / 320)), rb = readBox();
  const s = Math.min((w - 40) / 27, (h - rb.b - 20) / (YT_MAX + 0.4 + 3.2)), cx = w / 2, cy = Math.max(h / 2, rb.b + 10 + (YT_MAX + 0.4) * s);
  const X = x => cx + x * s, Y = y => cy - y * s;
  paints(el);
  board(el, w, h, X, Y, -cx / s, (w - cx) / s, (cy - h) / s, cy / s);
  S = { k, el, set: k.set, K, w, h, s, X, Y, cx, cy, toCm: p => ({ x: (p.x - cx) / s, y: (cy - p.y) / s }), x0: -cx / s, x1: (w - cx) / s, y0: (cy - h) / s, y1: cy / s };
  S.lines = el('g'); S.coil = el('g'); S.loopG = el('g');
  S.probe = el('g'); S.Pa = bigArrow(k, BF, { bw: 6 * K, hl: 15 * K, hw: 18 * K });
  S.move = el('circle', { r: 22 * K, fill: '#ffffff', 'fill-opacity': 0.01 });
  draggable($('scene'), S.move, k.toSvg, { cursor: 'move', move: p => { pr = clampProbe(S.toCm(p)); draw(); } });
  pr = clampProbe(pr);
  drawLines(); draw();
});
function readBox() {
  const a = document.querySelector('.readout').getBoundingClientRect(), b = $('scene').getBoundingClientRect();
  return { r: a.right - b.left, b: a.bottom - b.top };
}

// 측정기는 장면 안, 읽기 칸 밖에 두고 도선 줄(|y| = D/2, 솔레노이드 길이 안)에서 0.4 cm 안으로는 들어가지 않는다. 0.1 cm 단위.
function clampProbe(q) {
  const m = 0.5, rb = readBox();
  let x = Math.round(Math.max(S.x0 + m, Math.min(S.x1 - m, q.x)) * 10) / 10, y = Math.round(Math.max(S.y0 + m, Math.min(S.y1 - m, q.y)) * 10) / 10;
  if (Math.abs(x) <= LEN() / 2 + 0.4 && Math.abs(Math.abs(y) - D / 2) < 0.4) y = Math.sign(y || 1) * (Math.abs(y) < D / 2 ? D / 2 - 0.4 : D / 2 + 0.4);
  if (S.X(x) < rb.r + 10 && S.Y(y) < rb.b + 10) y = Math.round((S.cy - rb.b - 10) / S.s * 10 - 1) / 10;
  return { x, y };
}

function drawLines() {
  if (!S) return;
  const { el, X, Y, w, h, K } = S, i = I(), n = N() * 100, len = LEN() / 100, d = D / 100;
  S.lines.replaceChildren();
  if (i === 0) return;
  const B = (x, y) => { const e = 1e-5; return [(solenoidA(i, n, len, d, x, y + e) - solenoidA(i, n, len, d, x, y - e)) / (2 * e), -(solenoidA(i, n, len, d, x + e, y) - solenoidA(i, n, len, d, x - e, y)) / (2 * e)]; };
  fieldLines(el, S.lines, { A: (x, y) => solenoidA(i, n, len, d, x / 100, y / 100), Bdir: (x, y) => B(x / 100, y / 100), X, Y,
    x0: S.x0, x1: S.x1, y0: S.y0, y1: S.y1, nx: Math.round(w / 4), ny: Math.round(h / 4), dA: DA, width: 1.5, arrow: 9 * Math.sqrt(K), maxLevels: 100 });
  // 코일 단면. 종이 관(심) 위에 구리 도선.
  S.coil.replaceChildren();
  const s = S.s, half = LEN() / 2, nn = Math.round(N() * LEN()), r = Math.min(0.42 * s / N(), 0.28 * s);
  for (const y of [D / 2, -D / 2]) el('rect', { x: X(-half) - 2, y: Y(y) - 0.13 * s + (y > 0 ? r + 1 : -r - 1) * 0, width: LEN() * s + 4, height: 0.26 * s, rx: 2, fill: 'url(#tube29)', stroke: '#9a8058', 'stroke-width': 0.8 }, S.coil);
  for (let j = 0; j < nn; j++) {
    const x = -half + (j + 0.5) / N();
    wireDot(el, S.coil, X(x), Y(D / 2), r, i, r < 6);
    wireDot(el, S.coil, X(x), Y(-D / 2), r, -i, r < 6);
  }
}

function draw() {
  if (!S) return;
  const { el, set, K, X, Y, s } = S, i = I(), n = N(), m = meas();
  pr = clampProbe(pr);
  // 측정기(놋쇠 테와 유리, 손잡이)와 그 점의 B 방향 화살표(길이는 6.28 mT가 6 cm)
  const px = X(pr.x), py = Y(pr.y), R = 13 * K;
  S.probe.replaceChildren();
  el('line', { x1: px + R * 0.7, y1: py + R * 0.7, x2: px + R * 2.2, y2: py + R * 2.2, stroke: '#3a3f45', 'stroke-width': 7 * K, 'stroke-linecap': 'round' }, S.probe);
  el('circle', { cx: px, cy: py, r: R, fill: 'url(#brass29)', stroke: INK, 'stroke-width': 1 }, S.probe);
  el('circle', { cx: px, cy: py, r: R * 0.72, fill: '#f4f8fb', 'fill-opacity': 0.85, stroke: '#55595e' }, S.probe);
  el('path', { d: `M${px - R * 0.6},${py} H${px + R * 0.6} M${px},${py - R * 0.6} V${py + R * 0.6}`, stroke: INK, 'stroke-width': 1 }, S.probe);
  const L = Math.min(8 * s, m.B / BTOP * 6 * s), ux = m.B ? m.bx / m.B : 0, uy = m.B ? -m.by / m.B : 0;
  S.Pa.set(px + ux * (R + 2), py + uy * (R + 2), px + ux * (R + 2 + L), py + uy * (R + 2 + L));
  if (L < 3) S.Pa.g.style.display = 'none';
  set(S.move, { cx: px, cy: py });
  for (const e of [S.Pa.g, S.probe, S.move]) e.parentNode.appendChild(e);
  $('ival').innerHTML = tex(`${sig(i)}\\ \\mathrm{A}`);
  $('nval').innerHTML = tex(`${n}\\ \\mathrm{cm^{-1}}`);
  $('lenval').innerHTML = tex(`${LEN()}\\ \\mathrm{cm}`);
  $('Pval').innerHTML = `측정기 자리 ${tex(`x = ${num(pr.x)}\\ \\mathrm{cm},\\ y = ${num(pr.y)}\\ \\mathrm{cm}`)}`;
  $('Bval').innerHTML = `측정기 ${tex(`\\textcolor{#840025}{B = ${num(m.B * 1e3)}\\ \\mathrm{mT}}`)}`;
  drawGraph();
}

stage($('graphs'), k => {
  const { w, h } = k, T = 54;
  G = { k, P: recPlot(k, { L: 70, T, R: w - 18, B: h - 50, xname: '', yname: `잰 ${italic('B')} (mT)`, id: 'clip29s' }), ends: k.el('g') };
  const lg1 = legend(k, w - 18, T - 32, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }]);
  G.lg = legend(k, lg1.getBBox().x - 14, T - 32, [{ kind: 'line', color: GREEN, text: `${italic('μ')}<tspan font-size="0.75em" dy="0.3em">0</tspan><tspan dy="-0.3em">${italic('i')}${italic('n')} (29.4.3)</tspan>` }]);   // 식 기준선 범례(체크로 켬)
  drawGraph();
});
function drawGraph() {
  if (!G || !S) return;
  G.lg.style.display = $('ref').checked ? '' : 'none';
  const byN = $('axis').value === 'n', m = meas(), c = { i: I(), n: N(), len: LEN() }, ideal = n => Math.abs(solenoidB(I(), n * 100)) * 1e3;
  const same = d => d.i === c.i && d.len === c.len && (byN || d.n === c.n);
  G.P.xn.innerHTML = byN ? `${italic('n')} (cm⁻¹)` : `측정기 자리 ${italic('x')} (cm)`;
  const xr = byN ? [0, 10] : [Math.floor(S.x0), Math.ceil(S.x1)];
  const top = upTo(Math.max(byN ? ideal(10) : ideal(N()), m.B * 1e3, ...recs.filter(same).map(d => d.B), 0.1) * 1.15);
  G.P.draw({ xr, yr: [0, top], curves: !$('ref').checked ? [] : [{ f: u => (byN ? ideal(u) : ideal(N())), color: GREEN }],
    pts: recs.map(d => ({ x: byN ? d.n : d.x, y: d.B, on: same(d) })), cur: { x: byN ? N() : pr.x, y: m.B * 1e3 } });
  G.ends.replaceChildren();
  if (!byN) for (const e of [-LEN() / 2, LEN() / 2]) G.k.el('line', { x1: G.P.gx(e), x2: G.P.gx(e), y1: G.P.T, y2: G.P.B, stroke: '#000000', 'stroke-dasharray': '3 4', 'stroke-width': 1.2 }, G.ends);
}

$('i').addEventListener('input', () => { drawLines(); draw(); });
for (const id of ['n', 'len']) $(id).addEventListener('input', () => { drawLines(); draw(); });
$('axis').addEventListener('change', drawGraph);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 점을 찍는다. 직전 점과 설정, 측정기 자리가 같으면 건너뛴다(가만히 있으면 점이 쌓이지 않는다).
autoRecord({ every: 0.4, take() {
  const r = { i: I(), n: N(), len: LEN(), x: pr.x, y: pr.y }, last = recs[recs.length - 1];
  if (last && ['i', 'n', 'len', 'x', 'y'].every(q => last[q] === r[q])) return false;
  recs.push({ ...r, B: meas().B * 1e3 }); if (recs.length > 120) recs.shift(); drawGraph(); return true;
} });
$('reset').addEventListener('click', () => { $('ref').checked = false; for (const key in START) $(key).value = START[key]; pr = { ...PROBE0 }; recs = []; drawLines(); draw(); });
