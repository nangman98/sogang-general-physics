// 24장 "등퍼텐셜면" 시뮬레이션(2026-12-09 고침). 학생이 알아내는 것 하나
//   "전기장이 시험 전하에 한 일 W는 지나온 경로와 상관없이 두 끝점의 퍼텐셜 차로만 정해진다(W = −q0(V_f − V_i), 24.2.4)."
// 장면: 간격 20 cm인 두 판 사이 균일한 전기장 E(오른쪽). 오른쪽 판을 0 V로 잡아 V = E·(오른쪽 판까지 거리)이고 등퍼텐셜면 단면(파란 점선)은
// 2.5 cm마다 그리고 값을 적는다. E = 0이면 판 사이 전체가 한 퍼텐셜이라 등퍼텐셜면을 그리지 않는다.
// 시험 전하 q0 = +1.00 nC를 끌어 옮기면 점 i에서 지금 자리 f까지 지나온 경로를 그리고, 그 경로를 따라 전기장이 한 일
// W = q0∫E·ds를 수치 적분(epot.js pathWork)해 보인다. 읽기 칸은 경로 길이 s, V_f − V_i, W 셋이다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (V_f − V_i, W)를 오른쪽 그래프에 찍고 이미 찍은 점은 다시 찍지 않는다. 같은 끝점을 다른 경로로 가도 점은 한자리에 온다.
// "식 (24.2.4)"를 켜면 W = −q0(V_f − V_i) 직선을 겹친다(처음에는 꺼 둔다). E를 바꿔 기록해도 같은 직선 위다.
// 점 i(빈 고리)도 끌어 옮길 수 있고, 옮기면 경로가 새로 시작한다. ↺는 E와 i, f를 처음 자리로 돌리고 기록을 지운다.
// 점전하 모드는 뺐다(2026-12-09, 점전하의 등퍼텐셜면은 다음 쪽 "점전하의 퍼텐셜"에서 다룬다).
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { pathWork } from './epot.js';
import { recPanel, legendRow, upTo, it, subs, INK, BLUE } from './recplot.js';
import { C, num, numSvg, paints, ball, sym, draggable, chevrons, poly } from './scene.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const Q0 = 1e-9, HALF = 10, E0 = 1000;   // C, cm, V/m
const Ef = () => Number($('E').value);
const START = { i: [-6, -3], f: [4, 2] };
let S = null, G = null, I = [...START.i], path = [[...START.i], [...START.f]], recs = [];

// 퍼텐셜(V)과 전기장(V/m). 자리는 cm.
const V = (x, y) => Ef() * (HALF - x) / 100;
const Efield = () => [Ef(), 0];
const pathLen = () => path.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - path[i - 1][0], p[1] - path[i - 1][1]) : 0), 0);   // cm
const work = () => pathWork(Q0, path.map(([x, y]) => [x / 100, y / 100]), Efield);   // J

function build(k) {
  const { el, w, h } = k;
  paints(el);
  el('defs', {}).innerHTML = `<linearGradient id="metal24" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d969f"/><stop offset="0.45" stop-color="#e5e9ed"/><stop offset="1" stop-color="#7b848d"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grid24)', opacity: 0.7 });
  const narrow = w < 700, s = narrow ? (w - 30) / 22 : Math.min((w - 120) / 23, (h - 24) / 16);
  const ox = narrow ? w / 2 : w / 2 + 40, oy = narrow ? h - 8 * s - 10 : h / 2;
  S = { k, el, set: k.set, w, h, s, ox, oy, K: Math.max(1, Math.min(1.4, h / 420)), X: x => ox + s * x, Y: y => oy - s * y,
    wx: X => (X - ox) / s, wy: Y => (oy - Y) / s, base: el('g'), pathg: el('g'), top: el('g'), lab: el('g') };
  S.ring = el('circle', { r: 9 * S.K, fill: '#ffffff', 'fill-opacity': 0.6, stroke: '#000000', 'stroke-width': 2.5 }, S.top);
  S.ball = ball(el, S.top, 11 * S.K, 1);
  draggable($('scene'), S.ring, k.toSvg, { cursor: 'grab', move: p => { const c = clamp(S.wx(p.x), S.wy(p.y)); I = c; path = [[...c]]; draw(); } });
  draggable($('scene'), S.ball, k.toSvg, { cursor: 'grab', move: p => {
    const c = clamp(S.wx(p.x), S.wy(p.y)), last = path[path.length - 1];
    if (Math.hypot(c[0] - last[0], c[1] - last[1]) * S.s < 3) return;
    path.push(c); draw();
  } });
  draw();
}

// 장면 안, 판 사이
function clamp(x, y) {
  const L = { x0: Math.max(S.wx(16), -HALF + 0.6), x1: Math.min(S.wx(S.w - 16), HALF - 0.6), y0: S.wy(S.h - 16), y1: S.wy(16) };
  return [Math.max(L.x0, Math.min(L.x1, x)), Math.max(L.y0, Math.min(L.y1, y))];
}

function drawBase() {
  const { el, X, Y, s, K, w, h } = S, g = S.base, eqp = { fill: 'none', stroke: C.A, 'stroke-width': 2, 'stroke-dasharray': '8 6' };
  g.replaceChildren();
  const labels = [];
  const E = Ef();
  // 전기력선
  if (E > 0) for (let yy = -6; yy <= 6; yy += 2) {
    const pts = [[X(-HALF), Y(yy)], [X(HALF), Y(yy)]];
    el('line', { x1: pts[0][0], y1: pts[0][1], x2: pts[1][0], y2: pts[1][1], stroke: C.E, 'stroke-width': 2 }, g);
    el('path', { d: chevrons(pts, 5 * s, 8 * K), fill: C.E }, g);
  }
  // 등퍼텐셜면과 값(E = 0이면 판 사이 전체가 한 퍼텐셜이라 그리지 않는다)
  if (E > 0) for (let i = 1; i < 8; i++) {
    const x = -HALF + 2.5 * i;
    el('line', { x1: X(x), y1: 6, x2: X(x), y2: h - 6, ...eqp }, g);
    labels.push({ x: X(x), y: Y(-7.1) + 5, v: E * (HALF - x) / 100, anchor: 'middle' });   // 값은 아래쪽(위 왼쪽에 읽기 칸)
  }
  // 판
  for (const [x, sg] of [[-HALF, 1], [HALF, -1]]) {
    el('rect', { x: X(x) - (sg > 0 ? 12 * K : 0), y: 4, width: 12 * K, height: h - 8, fill: 'url(#metal24)', stroke: '#000000', 'stroke-width': 1.5 }, g);
    if (E > 0) for (let i = 0; i < 9; i++) {
      const cx = X(x) + (sg > 0 ? -6 : 6) * K, cy = 30 + (h - 60) * i / 8, d = 4 * K;
      el('path', { d: `M${cx - d},${cy} L${cx + d},${cy}` + (sg > 0 ? ` M${cx},${cy - d} L${cx},${cy + d}` : ''), stroke: '#000000', 'stroke-width': 2 }, g);
    }
  }
  if (E > 0) { const le = sym(el, C.E, 'E', '', 24 * K, g, { vec: true }); S.set(le, { x: X(HALF - 1.25), y: Y(6) - 16 * K }); }
  return labels;
}

function draw() {
  if (!S) return;
  const { el, X, Y, K } = S;
  const vlabels = drawBase();
  // 경로
  S.pathg.replaceChildren();
  if (path.length > 1) el('path', { d: poly(path.map(([x, y]) => [X(x), Y(y)])), fill: 'none', stroke: '#000000', 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, S.pathg);
  const f = path[path.length - 1];
  S.set(S.ring, { cx: X(I[0]), cy: Y(I[1]) });
  S.set(S.ball, { transform: `translate(${X(f[0]).toFixed(1)},${Y(f[1]).toFixed(1)})` });
  // 읽기
  const Vi = V(...I), Vf = V(...f), W = work();
  $('ro').innerHTML = [`\\text{경로 길이 } s = ${num(pathLen())}\\ \\mathrm{cm}`, `\\textcolor{#840025}{V_f - V_i = ${num(Vf - Vi)}\\ \\mathrm{V}}`,
    `W = q_0\\!\\int_i^f \\vec E\\cdot d\\vec s = ${num(W * 1e9)}\\ \\mathrm{nJ}`].map(s => `<div class="read">${tex(s)}</div>`).join('');
  $('Eval').innerHTML = tex(`${Ef()}\\ \\mathrm{V/m}`);
  // 이름 i, f(q0). 서로, 읽기 칸과 겹치지 않는 자리
  S.lab.replaceChildren();
  const ro = box($('ro')), used = [ro];
  const put = (t, cx, cy, wdt, hgt) => {
    for (const [dx, dy] of [[0, -20], [0, 30], [26, 6], [-26, 6], [22, -16], [-22, -16]]) {
      const x = cx + dx * K, y = cy + dy * K, b = { x0: x - wdt / 2, x1: x + wdt / 2, y0: y - hgt, y1: y + 4 };
      if (b.x0 > 2 && b.x1 < S.w - 2 && b.y0 > 2 && b.y1 < S.h - 2 && used.every(o => b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1)) { S.set(t, { x, y }); used.push(b); return; }
    }
    S.set(t, { x: cx, y: cy - 20 * K });
  };
  // 공 자체도 비운다
  for (const [x, y] of [I, f]) used.push({ x0: X(x) - 12 * K, x1: X(x) + 12 * K, y0: Y(y) - 12 * K, y1: Y(y) + 12 * K });
  const li = sym(el, '#000000', 'i', '', 22 * K, S.lab); put(li, X(I[0]), Y(I[1]), 12 * K, 18 * K);
  const lf = sym(el, '#000000', 'f', '', 22 * K, S.lab); put(lf, X(f[0]), Y(f[1]), 12 * K, 18 * K);
  // 등퍼텐셜 값 이름. 다른 이름·읽기 칸과 겹치면 감춘다.
  for (const L of vlabels) {
    const t = el('text', { x: L.x, y: L.y, 'text-anchor': L.anchor, 'font-size': 14 * K, fill: C.A, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, S.lab);
    t.innerHTML = `${numSvg(L.v)} V`;
    const wd = (num(L.v).length * 7.5 + 22) * K, x0 = L.anchor === 'middle' ? L.x - wd / 2 : L.x, b = { x0, x1: x0 + wd, y0: L.y - 14 * K, y1: L.y + 4 };
    if (used.some(o => !(b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1)) || b.y0 < 0 || b.y1 > S.h || b.x1 > S.w) t.remove();
    else used.push(b);
  }
  drawGraph();
}
function box(e) { const r = e.getBoundingClientRect(), b = $('scene').getBoundingClientRect(); return { x0: r.left - b.left - 4, x1: r.right - b.left + 4, y0: r.top - b.top - 4, y1: r.bottom - b.top + 4 }; }

// 기록 그래프. 가로축 V_f − V_i (V), 세로축 W (nJ). 기준선 W = −q0(V_f − V_i)
function buildGraph(k) {
  const { el, w, h } = k;
  G = recPanel(k, { L: 70, T: 52, R: w - 22, B: h - 56, id: 'clip24e' });
  G.k = k;
  G.xname.innerHTML = `${it('V')}${subs(it('f', '1em'))} − ${it('V')}${subs(it('i', '1em'))} (V)`;
  G.yname.innerHTML = `${it('W')} (nJ)`;
  G.refKey = el('g');
  legendRow(k, [
    ['지금', (cx, cy, g) => el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['기록', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: INK }, g)],
  ], { x: w - 22, y: 18, g: el('g') });
  legendRow(k, [['식 (24.2.4)', (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)]], { x: w - 22, y: 38, g: G.refKey });
  drawGraph();
}
function drawGraph() {
  if (!G) return;
  const now = { dV: V(...path[path.length - 1]) - V(...I), W: work() * 1e9 }, all = [...recs, now];
  const m = upTo(Math.max(100, ...all.map(c => Math.max(Math.abs(c.dV), Math.abs(c.W)))) * 1.1);
  G.set(-m, m, -m, m);
  const on = $('ref').checked;
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) G.curve(G.ref, x => -Q0 * 1e9 * x, -m, m, 2);
  G.pts.replaceChildren();
  for (const c of recs) G.dot(c.dV, c.W);
  G.cur.style.display = path.length > 1 ? '' : 'none';
  G.k.set(G.cur, { cx: G.gx(now.dV), cy: G.gy(now.W) });
}

$('reset').addEventListener('click', () => { $('E').value = E0; $('ref').checked = false; I = [...START.i]; path = [[...START.i], [...START.f]]; recs = []; draw(); });
$('E').addEventListener('input', draw);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 끝점의 점을 찍는다. 이미 찍은 점이면 건너뛴다.
autoRecord({ every: 0.4, ready: () => (path.length < 2 ? 'f를 끌면 기록' : ''), take() {
  const c = { dV: V(...path[path.length - 1]) - V(...I), W: work() * 1e9 };
  if (recs.some(o => Math.abs(o.dV - c.dV) < 1e-9 && Math.abs(o.W - c.W) < 1e-9)) return false;
  recs.push(c); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
stage($('scene'), build);
stage($('graphs'), buildGraph);
