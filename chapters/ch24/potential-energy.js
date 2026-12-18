// 24장 "전하 계의 퍼텐셜 에너지" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "계의 퍼텐셜 에너지 U는 전하를 무한히 먼 곳에서 하나씩 데려오는 데 손이 한 일의 합 W_app이고, 데려오는 순서와 상관없다."
// 장면: 오른쪽 칸은 무한히 먼 곳이다. 전하를 끌어 모눈 평면에 놓는 동안 손은 다른 전하들이 주는 전기력과 크기가 같고 방향이 반대인 힘
// F_app을 준다(천천히 옮겨 ΔK = 0). 끄는 길을 따라 W_app = −q∫E·ds를 쌓는다(칸에서 나올 때는 +x 쪽 1 km에서 곧게 데려온 일을 더한다).
// 칸으로 되돌리면 그 전하를 무한히 먼 곳으로 데려가는 일을 더한다. 위 그래프 칸은 전하마다 손이 한 일 W_1, W_2, W_3과
// 놓인 전하 짝으로 계산한 U = ΣU_ij (24.7.4), 운동 에너지 K 막대이고 점선이 W_app 합이다. 첫 전하는 일이 0이고 둘째부터 일이 생긴다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (U, W_app)을 아래 칸에 찍고 직전 점과 같으면 건너뛴다. 놓는 순서를 바꿔 다시 놓아도 점은 W_app = U 직선 위에 온다(직선은 체크로 켬, 처음에는 꺼 둠).
// ▶(놓기)를 누르면 손을 놓은 것이다. 놓인 전하가 둘이 되기 전에는 ▶을 막고 안내 글을 보인다. 전하(각 1.00 g)는 쿨롱 힘만 받아 움직이고 U가 줄어든 만큼 K가 생긴다(U + K = W_app).
// 전하가 평면 밖으로 나가거나 서로 닿으면 멈춘다. 전하 크기는 칸에 있을 때만 바꿀 수 있다. ↺는 모두 칸으로 돌리고 기록을 지운다.
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, stepOf } from '../../core/simshell.js';
import { pairU, systemU, pointE, handWork, fromFar, stepCharges, kinetic } from './epot.js';
import { C, num, numSvg, paints, ball, sym, draggable } from './scene.js';
import { recPanel, legendRow, upTo, it, subs, INK, BLUE } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const GAP = 1.5, MASS = 1e-3, START_Q = [3, 2, -4];
const Q = [0, 1, 2].map(() => ({ on: false, x: 0, y: 0, W: 0, drag: null }));
let S = null, G = null, grab = -1, released = false, ended = false, ps = null, recs = [], order = [];
const qv = i => Number($(`q${i + 1}`).value);
const placed = () => Q.map((c, i) => ({ c, i })).filter(o => o.c.on);
const others = i => placed().filter(o => o.i !== i).map(o => ({ q: qv(o.i) * 1e-9, x: o.c.x / 100, y: o.c.y / 100 }));
const Wtot = () => Q.reduce((s, c) => s + c.W, 0);
const Unow = () => systemU(placed().map(o => ({ q: qv(o.i) * 1e-9, x: o.c.x / 100, y: o.c.y / 100 }))).U;
const Know = () => (released && ps ? kinetic(ps) : 0);

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  const K = Math.max(1, Math.min(1.35, h / 420)), narrow = w < 700, trayW = (narrow ? 84 : 120) * K, tx = w - trayW - 10;
  const s = Math.min((tx - 20) / 22, (h - 20) / 13);
  S = { k, el, w, h, K, s, tx, trayW, ox: (tx + 10) / 2 + 1.5 * s, oy: h / 2 + 0.8 * s };
  S.X = x => S.ox + s * x; S.Y = y => S.oy - s * y; S.wx = X => (X - S.ox) / s; S.wy = Y => (S.oy - Y) / s;
  for (let i = Math.ceil(S.wx(0)); i <= S.wx(tx); i++) el('line', { x1: S.X(i), y1: 0, x2: S.X(i), y2: h, stroke: i % 5 ? '#e6ebf1' : '#d3dae2' });
  for (let j = Math.ceil(S.wy(h)); j <= S.wy(0); j++) el('line', { x1: 0, y1: S.Y(j), x2: tx, y2: S.Y(j), stroke: j % 5 ? '#e6ebf1' : '#d3dae2' });
  el('rect', { x: tx, y: 10, width: trayW, height: h - 20, rx: 10, fill: '#eef1f5', stroke: '#000000', 'stroke-width': 1.4, 'stroke-dasharray': '7 5' });
  const tl = el('text', { x: tx + trayW / 2, y: 34 * K, 'text-anchor': 'middle', 'font-size': 14 * K, fill: INK });
  tl.innerHTML = `<tspan x="${tx + trayW / 2}">무한히</tspan><tspan x="${tx + trayW / 2}" dy="1.2em">먼 곳</tspan>`;
  S.slot = i => [tx + trayW / 2, 80 * K + (h - 110 * K) * (i + 0.5) / 3];
  // 처음 안내. 놓인 전하가 둘이 되기 전에는 ▶을 막고 모눈 가운데에 할 일을 적는다(2026-12-18).
  S.hint = el('text', { x: tx / 2, y: h / 2 - 20 * K, 'text-anchor': 'middle', 'font-size': (narrow ? 14 : 16) * K, fill: '#5d5d5d' });
  S.hint.innerHTML = ['오른쪽 전하를 모눈으로', '둘 이상 끌어 놓은 뒤', '재생을 누르면 손을 놓는다'].map((t, i) => `<tspan x="${tx / 2}" dy="${i ? 1.4 : 0}em">${t}</tspan>`).join('');
  S.lines = el('g'); S.lab = el('g'); S.balls = el('g'); S.arrows = el('g');
  S.F = bigArrow(k, '#D55E00', { bw: 6 * K, hl: 15 * K, hw: 18 * K });
  S.Fl = sym(el, '#D55E00', 'F', 'app', 20 * K, undefined, { vec: true });
  S.v = [0, 1, 2].map(() => bigArrow(k, BLUE, { bw: 5 * K, hl: 13 * K, hw: 16 * K }));
  S.cg = Q.map((c, i) => {
    const g = el('g', {}, S.balls);
    draggable($('scene'), g, k.toSvg, { cursor: 'grab', start: () => { if (!released) grab = i; }, move: p => moveTo(i, p), end: () => { grab = -1; Q[i].drag = null; draw(); } });
    return g;
  });
  // 축척 막대 2 cm
  const bx = 16, by = h - 14;
  el('path', { d: `M${bx},${by - 5} V${by} H${bx + 2 * s} V${by - 5}`, fill: 'none', stroke: '#000000', 'stroke-width': 1.4 });
  el('text', { x: bx + s, y: by - 8, 'text-anchor': 'middle', 'font-size': 13, fill: '#333333' }).textContent = '2 cm';
  draw();
}

function box(e) { const r = e.getBoundingClientRect(), b = $('scene').getBoundingClientRect(); return { x0: r.left - b.left - 6, x1: r.right - b.left + 6, y0: r.top - b.top - 6, y1: r.bottom - b.top + 6 }; }
// 선분 a–b가 점 c에 가장 가까이 가는 거리(cm)
function segDist(a, b, c) {
  const dx = b[0] - a[0], dy = b[1] - a[1], L2 = dx * dx + dy * dy, t = L2 ? Math.max(0, Math.min(1, ((c[0] - a[0]) * dx + (c[1] - a[1]) * dy) / L2)) : 0;
  return Math.hypot(a[0] + t * dx - c[0], a[1] + t * dy - c[1]);
}
function moveTo(i, p) {
  if (released || grab !== i) return;
  const c = Q[i], R0 = 16 * S.K, q = qv(i) * 1e-9, oth = others(i);
  const X = Math.max(R0, Math.min(S.w - R0, p.x)), Y = Math.max(R0, Math.min(S.h - R0, p.y));
  if (X >= S.tx - R0) {   // 칸 안: 무한히 먼 곳
    if (c.on) { c.W -= fromFar(q, oth, [c.x / 100, c.y / 100]); c.on = false; order = order.filter(j => j !== i); }
    c.drag = [X, Y]; draw(); return;
  }
  let x = Math.round(S.wx(X) * 10) / 10, y = Math.round(S.wy(Y) * 10) / 10;
  const ro = box(document.querySelector('.readout'));
  if (S.X(x) < ro.x1 + R0 && S.Y(y) < ro.y1 + R0) return;
  const pts = placed().filter(o => o.i !== i).map(o => [o.c.x, o.c.y]);
  if (pts.some(o => Math.hypot(x - o[0], y - o[1]) < GAP)) return;
  if (!c.on) { c.W += fromFar(q, oth, [x / 100, y / 100]); c.on = true; order.push(i); }
  else {
    if (pts.some(o => segDist([c.x, c.y], [x, y], o) < GAP * 0.8)) return;
    c.W += handWork(q, [[c.x / 100, c.y / 100], [x / 100, y / 100]], oth);
  }
  c.x = x; c.y = y; c.drag = null;
  draw();
}

function draw() {
  if (!S) return;
  const { el, X, Y, K } = S, R0 = 16 * K;
  const pos = (c, i) => (c.drag ? c.drag : c.on ? [X(c.x), Y(c.y)] : S.slot(i));
  Q.forEach((c, i) => {
    const g = S.cg[i]; g.replaceChildren();
    ball(el, g, R0, qv(i));
    const [x, y] = pos(c, i);
    S.k.set(g, { transform: `translate(${x.toFixed(1)},${y.toFixed(1)})` });
    g.style.cursor = released ? 'default' : 'grab';
  });
  // 손의 힘 F_app = −qE (끄는 동안, 놓인 전하만)
  const gi = grab >= 0 && Q[grab].on && !released ? grab : -1;
  if (gi >= 0) {
    const c = Q[gi], [ex, ey] = pointE(others(gi), c.x / 100, c.y / 100), q = qv(gi) * 1e-9, fx = -q * ex, fy = -q * ey, F = Math.hypot(fx, fy);
    const L = F > 0 ? Math.min(150 * K, 40 * K + 30 * K * Math.log10(1 + F / 1e-5)) : 0, ux = F ? fx / F : 0, uy = F ? -fy / F : 0;
    const x0 = X(c.x) + ux * (R0 + 2), y0 = Y(c.y) + uy * (R0 + 2);
    S.F.set(x0, y0, x0 + ux * L, y0 + uy * L);
    S.Fl.style.display = L > 1 ? '' : 'none';
    S.k.set(S.Fl, { x: x0 + ux * (L + 18 * K) , y: y0 + uy * (L + 18 * K) + 7 * K });
  } else { S.F.g.style.display = 'none'; S.Fl.style.display = 'none'; }
  // 속도(놓은 뒤)
  S.v.forEach((a, j) => {
    const p = released && ps ? ps.find(o => o.i === j) : null;
    if (!p) { a.g.style.display = 'none'; return; }
    const sp = Math.hypot(p.vx, p.vy), L = Math.min(110 * K, 600 * K * sp), ux = sp ? p.vx / sp : 0, uy = sp ? -p.vy / sp : 0, x0 = X(p.x * 100) + ux * (R0 + 2), y0 = Y(p.y * 100) + uy * (R0 + 2);
    a.set(x0, y0, x0 + ux * L, y0 + uy * L);
  });
  // 짝마다 선, 이름 q_i(공 둘레 네 자리 가운데 빈 곳), 거리 r_ij(선 옆 빈 곳) 순서로 놓는다.
  S.lines.replaceChildren(); S.lab.replaceChildren();
  const used = [box(document.querySelector('.readout'))], hit = bb => used.some(o => !(bb.x1 < o.x0 || bb.x0 > o.x1 || bb.y1 < o.y0 || bb.y0 > o.y1));
  const P = Q.map((c, i) => pos(c, i));
  P.forEach(([x, y]) => used.push({ x0: x - R0 - 2, x1: x + R0 + 2, y0: y - R0 - 2, y1: y + R0 + 2 }));
  const pairs = [[0, 1], [0, 2], [1, 2]].filter(([i, j]) => Q[i].on && Q[j].on);
  for (const [i, j] of pairs) el('line', { x1: P[i][0], y1: P[i][1], x2: P[j][0], y2: P[j][1], stroke: '#000000', 'stroke-width': 1.5, 'stroke-opacity': 0.7 }, S.lines);
  // 선분도 장애물(짧은 상자 여러 개)
  for (const [i, j] of pairs) for (let f = 0.1; f < 0.95; f += 0.1) { const x = P[i][0] + (P[j][0] - P[i][0]) * f, y = P[i][1] + (P[j][1] - P[i][1]) * f; used.push({ x0: x - 3, x1: x + 3, y0: y - 3, y1: y + 3 }); }
  Q.forEach((c, i) => {
    const [x, y] = P[i], t = el('text', { 'font-size': 16 * K, 'text-anchor': 'middle', fill: INK, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, S.lab);
    t.innerHTML = `${it('q')}${subs(i + 1)}`;
    for (const [dx, dy] of [[0, 1], [0, -1], [1, 0], [-1, 0], [0.8, 0.8], [-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8]]) {
      const cx = x + dx * (R0 + 14 * K), cy = y + dy * (R0 + 12 * K), bb = { x0: cx - 12 * K, x1: cx + 12 * K, y0: cy - 10 * K, y1: cy + 10 * K };
      if (!hit(bb) && bb.y1 < S.h - 2 && bb.y0 > 2 && bb.x1 < S.w - 2) { S.k.set(t, { x: cx, y: cy + 6 * K }); used.push(bb); return; }
    }
    t.remove();
  });
  for (const [i, j] of pairs) {
    const a = Q[i], b = Q[j], r = Math.hypot(a.x - b.x, a.y - b.y);
    const t = el('text', { 'font-size': 15 * K, 'text-anchor': 'middle', fill: INK, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, S.lab);
    t.innerHTML = `${it('r')}${subs(`${i + 1}${j + 1}`)} = ${num(r)} cm`;
    const L = Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) || 1, nx = -(P[j][1] - P[i][1]) / L, ny = (P[j][0] - P[i][0]) / L, tw = 92 * K, th = 18 * K;
    let ok = false;
    const dn = Math.abs(nx) * tw / 2 + Math.abs(ny) * th / 2 + 6;
    // 선 옆 가까운 자리부터 멀리까지 찾는다. 두 전하가 가까우면 선 옆이 공에 막히므로 더 멀리(공 바깥) 놓는다.
    const ds = [0, 14, 28, 42, 56, 70].flatMap(e => [dn + e, -dn - e]);
    for (const [f, d] of [0.5, 0.35, 0.65, 0.25, 0.75].flatMap(f => ds.map(d => [f, d])).sort((a, b) => Math.abs(a[1]) - Math.abs(b[1]))) {
      const x = P[i][0] + (P[j][0] - P[i][0]) * f + nx * d, y = P[i][1] + (P[j][1] - P[i][1]) * f + ny * d + 5 * K;
      const bb = { x0: x - tw / 2, x1: x + tw / 2, y0: y - th, y1: y + 4 };
      if (bb.x0 > 2 && bb.x1 < S.tx - 4 && bb.y0 > 2 && bb.y1 < S.h - 2 && !hit(bb)) { S.k.set(t, { x, y }); used.push(bb); ok = true; break; }
    }
    if (!ok) {   // 그래도 자리가 없으면 장면 왼쪽 아래 축척 막대 위에 적는다(글자가 사라지지 않게)
      const x = 16 + tw / 2, y = S.h - 34 - 22 * K * pairs.findIndex(([a2, b2]) => a2 === i && b2 === j);
      S.k.set(t, { x, y }); used.push({ x0: x - tw / 2, x1: x + tw / 2, y0: y - th, y1: y + 4 });
    }
  }
  const few = !released && placed().length < 2;
  S.hint.style.display = few && grab < 0 ? '' : 'none';
  $('play').disabled = few;
  texts();
  drawGraph();
}

function texts() {
  $('Wread').innerHTML = tex(`\\textcolor{#840025}{W_\\mathrm{app} = ${num(Wtot() * 1e6)}\\ \\mathrm{μJ}}`);
  $('Kread').innerHTML = tex(`K = ${num(Know() * 1e6)}\\ \\mathrm{μJ}`);
  for (let i = 0; i < 3; i++) {
    const v = qv(i); $(`q${i + 1}val`).innerHTML = tex(`${v > 0 ? '+' : ''}${String(v).replace('-', '−')}\\ \\mathrm{nC}`);
    $(`q${i + 1}`).disabled = Q[i].on || released;
  }
}

// 그래프 두 칸. 위 막대(W_1, W_2, W_3, U, K와 W_app 점선), 아래 기록(U, W_app)
function buildGraph(k) {
  const { el, w, h } = k, hA = Math.round(0.44 * h);
  G = { k, w, h, hA };
  // 막대 채움. W는 채움 전용 노랑, U는 빗금, K는 점무늬(전하 공의 주황·하늘색과 겹치지 않게)
  el('defs').innerHTML = `<pattern id="hatchU" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#ffffff"/><line x1="0" y1="0" x2="0" y2="8" stroke="#000000" stroke-width="2.4"/></pattern>
    <pattern id="dotK" width="7" height="7" patternUnits="userSpaceOnUse"><rect width="7" height="7" fill="#ffffff"/><circle cx="3.5" cy="3.5" r="1.6" fill="#000000"/></pattern>`;
  G.A = { L: 66, R: w - 22, T: 40, B: hA - 40, g: el('g'), ticks: el('g') };
  el('text', { x: 62, y: 26, 'font-size': 15, fill: INK }).innerHTML = `에너지 (μJ)`;
  el('rect', { x: G.A.L, y: G.A.T, width: G.A.R - G.A.L, height: G.A.B - G.A.T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  G.A.ticks = el('g'); G.A.g = el('g');
  legendRow(k, [[`손이 한 일의 합 ${it('W')}${subs('app')}`, (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '6 4' }, g)]], { x: w - 22, y: 21, g: el('g') });
  G.P = recPanel(k, { L: 66, T: hA + 46, R: w - 22, B: h - 56, id: 'clip24u' });
  G.P.k = k;
  G.P.xname.innerHTML = `${it('U')} = Σ${it('U')}${subs('ij')} (μJ)`;
  G.P.yname.innerHTML = `${it('W')}${subs('app')} (μJ)`;
  G.refKey = el('g');
  legendRow(k, [[`${it('W')}${subs('app')} = ${it('U')}`, (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)]], { x: w - 22, y: hA + 24, g: G.refKey });
  legendRow(k, [['기록', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: INK }, g)]], { x: w - 190, y: hA + 24, g: el('g') });
  drawGraph();
}
function drawGraph() {
  if (!G) return;
  const { k } = G, el = k.el, A = G.A, W = Wtot() * 1e6, U = Unow() * 1e6, Kk = Know() * 1e6;
  const vals = [...Q.map(c => c.W * 1e6), U, Kk, W];
  const m = upTo(Math.max(1, ...vals.map(Math.abs)) * 1.1), lo = Math.min(...vals) < -1e-9 ? -m : 0, hi = Math.max(...vals) > 1e-9 || lo === 0 ? m : 0;
  const gy = v => A.B - (A.B - A.T) * (v - lo) / (hi - lo);
  const key = `${lo},${hi}`;
  if (A.key !== key) {
    A.key = key; A.ticks.replaceChildren();
    const st = stepOf(lo, hi);
    for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9 * (hi - lo); v += st) {
      const Yv = gy(v);
      el('line', { x1: A.L - 5, x2: A.L, y1: Yv, y2: Yv, stroke: INK }, A.ticks);
      el('line', { x1: A.L, x2: A.R, y1: Yv, y2: Yv, stroke: Math.abs(v) < 1e-12 ? '#9a9a9a' : '#ececec' }, A.ticks);
      el('text', { x: A.L - 8, y: Yv + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#555555' }, A.ticks).textContent = String(+v.toPrecision(4)).replace('-', '−');
    }
  }
  A.g.replaceChildren();
  const names = [[`${it('W')}${subs(1)}`, Q[0].W * 1e6, '#F0E442'], [`${it('W')}${subs(2)}`, Q[1].W * 1e6, '#F0E442'], [`${it('W')}${subs(3)}`, Q[2].W * 1e6, '#F0E442'],
    [it('U'), U, 'url(#hatchU)'], [it('K'), Kk, 'url(#dotK)']];
  const n = names.length, slot = (A.R - A.L) / (n + 0.6), bw = slot * 0.56;
  names.forEach(([nm, v, fill], i) => {
    const x = A.L + slot * (i + 0.8) + (i >= 3 ? slot * 0.3 : 0) - bw / 2, y0 = gy(Math.max(0, v)), y1 = gy(Math.min(0, v));
    if (y1 - y0 > 0.5) el('rect', { x, y: y0, width: bw, height: y1 - y0, fill, stroke: '#000000', 'stroke-width': 1.2 }, A.g);
    el('text', { x: x + bw / 2, y: A.B + 22, 'text-anchor': 'middle', 'font-size': 16, fill: INK }, A.g).innerHTML = nm;
  });
  el('line', { x1: A.L, x2: A.R, y1: gy(W), y2: gy(W), stroke: INK, 'stroke-width': 2, 'stroke-dasharray': '6 4' }, A.g);
  // 기록
  const P = G.P, pts = [...recs.map(r => [r.U, r.W]), [U, W]], mm = upTo(Math.max(1, ...pts.flat().map(Math.abs)) * 1.1);
  const neg = pts.some(([a, b]) => a < -1e-9 || b < -1e-9), pos = pts.some(([a, b]) => a > 1e-9 || b > 1e-9) || !neg;
  P.set(neg ? -mm : 0, pos ? mm : 0, neg ? -mm : 0, pos ? mm : 0);
  P.ref.style.display = G.refKey.style.display = $('ref').checked ? '' : 'none';
  P.curve(P.ref, x => x, P.x0, P.x1, 2);
  P.pts.replaceChildren();
  for (const r of recs) P.dot(r.U, r.W);
  P.cur.style.display = placed().length >= 2 && !released ? '' : 'none';
  k.set(P.cur, { cx: P.gx(U), cy: P.gy(W) });
}

const ck = clock({
  step(dt) {
    if (ended) return false;
    if (!released) {
      if (placed().length < 2) return false;
      released = true;
      ps = placed().map(o => ({ i: o.i, q: qv(o.i) * 1e-9, m: MASS, x: o.c.x / 100, y: o.c.y / 100, vx: 0, vy: 0 }));
    }
    const n = Math.max(1, Math.ceil(dt / 2e-4));
    for (let j = 0; j < n; j++) {
      stepCharges(ps, dt / n);
      const close = ps.some((a, x) => ps.some((b, y) => x < y && Math.hypot(a.x - b.x, a.y - b.y) < Math.max(0.013, 2 * 16 * S.K / S.s / 100)));   // 공 그림이 닿으면
      const out = ps.some(p => S.X(p.x * 100) < 14 || S.X(p.x * 100) > S.tx - 14 || S.Y(p.y * 100) < 14 || S.Y(p.y * 100) > S.h - 14);
      if (close || out) { ended = true; break; }
    }
    for (const p of ps) { Q[p.i].x = p.x * 100; Q[p.i].y = p.y * 100; }
    draw();
    return !ended;
  },
  reset() {
    Q.forEach((c, i) => Object.assign(c, { on: false, x: 0, y: 0, W: 0, drag: null }));
    START_Q.forEach((v, i) => { $(`q${i + 1}`).value = v; });
    released = false; ended = false; ps = null; recs = []; order = []; $('ref').checked = false;
    draw();
  },
});
for (let i = 1; i <= 3; i++) $(`q${i}`).addEventListener('input', draw);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 배치의 점을 찍는다. 직전 점과 배치, 값이 같으면 건너뛴다.
autoRecord({ every: 0.4, ready: () => (released ? '놓은 뒤에는 기록 안 함' : placed().length < 2 ? '전하 둘 이상 놓으면 기록' : ''), take() {
  const r = { U: Unow() * 1e6, W: Wtot() * 1e6, order: order.join('') }, last = recs[recs.length - 1];
  if (last && last.order === r.order && Math.abs(last.U - r.U) < 1e-9 && Math.abs(last.W - r.W) < 1e-9) return false;
  recs.push(r); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
texts();
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
