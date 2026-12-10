// 28장 "자기장 속 원운동" 시뮬레이션(측정 도우미 lab.js, 계산 magnet.js, 2026-12-08 고침).
// 학생이 알아내는 것: 속력을 키우면 원의 반지름 r은 v에 비례해 커지지만(28.4.3) 한 바퀴 시간 T는 그대로다(28.4.4).
// 장면: 위에서 내려다본 자석 극면(정사각형 자기장 영역, B는 종이 안쪽, 분홍 ×). 입자(양성자, 전자)가 영역 아래 가운데
// (전자는 위 가운데)에서 +x 방향으로 들어와 자기력 qv × B만 받으며 움직인다(보리스 걸음, magnet.js). 영역 밖에서는 곧게 간다.
// 영역 한 변은 양성자 50.0 cm, 전자 0.300 mm다(전자는 같은 v, B에서 반지름이 1/1830이라 확대해 보인다). 화면 시간은 실제 시간에
// 비례하고 B = 0.5 T일 때 한 바퀴가 1× 배속에서 3 s다(B를 바꾸면 화면에서도 빨라지거나 느려진다).
// 초시계(읽기 칸)는 입자가 들어온 뒤의 실제 시간 t와, 입자가 출발점을 다시 지날 때마다 잰 한 바퀴 시간 T를 보인다.
// 끌 수 있는 자로 궤적의 지름을 잴 수 있다. "기록"은 연속 기록이다. 켜 두면 한 바퀴를 마친 뒤부터 0.5 s마다 그 바퀴의 궤적 가로 폭의 절반(잰 r)과 잰 T를
// (v, r), (v, T) 두 그래프에 찍는다(같은 입자, B, v의 점은 새 값으로 바꾼다). 기준선은 r = mv/|q|B (28.4.3)와 T = 2πm/|q|B (28.4.4)다. 같은 입자와 B인 점은 채운다.
// v, B, 입자를 바꾸면 입자를 다시 들여보낸다. ↺는 기록을 지우고 처음 설정으로 돌린다.
// (2026-12-09) 반지름이 영역 반 변보다 커서 입자가 한 바퀴를 못 돌고 나가면 기록이 켜져 있는 동안 단추 옆에 그 이유를 적는다. 기준선은 체크로 켠다(처음에 꺼 둠).
import { PARTICLES, borisStep, circulate } from './magnet.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { scaleOf, particle, BFLD, VEL, INK } from './view.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numTxt, numShort, upTo, italic, grip, recPlot, legend, readoutBox, GREEN, MONO } from './lab.js';

const START = { kind: 'p', v: 6, B: 0.5 }, LAP = 3, SIDE = { p: 0.5, e: 3e-4 };
const $ = id => document.getElementById(id);
const kind = () => $('kind').value, P = () => PARTICLES[kind()], v = () => Number($('v').value) * 1e6, B = () => Number($('B').value);
let S = null, G = null, run = null, recs = [], ruler = null;   // run: 지금 들어간 입자의 상태, ruler: 자 자리(영역 한 변에 대한 비율)

// 입자를 다시 들여보낸다. 물리 좌표(m)는 영역 가운데가 원점이고 y가 위다.
function launch() {
  const Lr = SIDE[kind()], sg = Math.sign(P().q), y0 = -sg * 0.47 * Lr;
  run = { x: [0, y0, 0], v: [v(), 0, 0], y0, t: 0, trail: [[0, y0]], lastCross: 0, T: null, r: null, xmin: 0, xmax: 0, laps: 0, out: false, left: false };
}
const Tref = () => 2 * Math.PI * P().m / (Math.abs(P().q) * 0.5);   // B = 0.5 T일 때 한 바퀴(화면 3 s)

function advance(dtScreen) {
  const { m, q } = P(), Lr = SIDE[kind()], h = Lr / 2, Bv = [0, 0, -B()];
  const Treal = B() > 0 ? 2 * Math.PI * m / (Math.abs(q) * B()) : Infinity;
  let left = dtScreen * Tref() / LAP;
  const step = Math.min(Treal / 400, Tref() / 400);
  while (left > 0 && !run.out) {
    const dt = Math.min(step, left); left -= dt;
    const inside = Math.abs(run.x[0]) <= h && Math.abs(run.x[1]) <= h;
    const v1 = inside ? borisStep(run.v, q / m, Bv, dt) : run.v;
    const x1 = [run.x[0] + (run.v[0] + v1[0]) / 2 * dt, run.x[1] + (run.v[1] + v1[1]) / 2 * dt, 0];
    // 출발점을 +x 쪽으로 다시 지나면 한 바퀴. 지난 시각은 선형으로 맞춘다.
    if (run.x[0] < 0 && x1[0] >= 0 && v1[0] > 0 && Math.abs(x1[1] - run.y0) < 0.05 * Lr) {
      const tc = run.t + dt * (-run.x[0]) / (x1[0] - run.x[0]);
      run.T = tc - run.lastCross; run.r = (run.xmax - run.xmin) / 2; run.lastCross = tc; run.laps++;
      run.xmin = run.xmax = 0; run.trail = [[0, run.y0]];
    }
    run.x = x1; run.v = v1; run.t += dt;
    if (run.laps === 0 && (Math.abs(x1[0]) > h || Math.abs(x1[1]) > h) && Math.abs(x1[1] - run.y0) > 1e-3 * Lr) run.left = true;   // 들어온 뒤 영역 밖으로 나감(곧게 가므로 돌아오지 않는다)
    run.xmin = Math.min(run.xmin, x1[0]); run.xmax = Math.max(run.xmax, x1[0]);
    if (Math.abs(x1[0]) > 1.6 * h || Math.abs(x1[1]) > 1.6 * h) run.out = true;
    const last = run.trail[run.trail.length - 1];
    if (Math.hypot(x1[0] - last[0], x1[1] - last[1]) > Lr / 300) run.trail.push([x1[0], x1[1]]);
  }
}

launch(); fill();
stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h), q = Math.sqrt(K), rb = readoutBox($('scene'));
  el('defs').innerHTML = `<radialGradient id="pole28c" cx="0.45" cy="0.4" r="0.8"><stop offset="0" stop-color="#eef0f3"/><stop offset="1" stop-color="#c9ced4"/></radialGradient>
    <linearGradient id="rule28c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6d6" stop-opacity="0.92"/><stop offset="1" stop-color="#f1dc9a" stop-opacity="0.92"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: '#e9ecf1' });
  // 자기장 영역은 읽기 칸 오른쪽에 둔다(읽기 칸 폭은 CSS로 고정해 값이 길어져도 영역을 덮지 않는다). 자리가 모자라면 읽기 칸 아래에 둔다.
  const right = rb.x + rb.width, room = w - right - 40 * q;
  let side, cx, cy;
  if (room >= 0.55 * (h - 90 * q)) { side = Math.min(h - 90 * q, room); cx = Math.min(w - side / 2 - 20 * q, right + 14 * q + side / 2 + Math.max(0, room - side) / 2); cy = 14 + side / 2 + Math.max(0, h - 90 * q - side) / 2; }
  else { const top = rb.y + rb.height + 26 * q; side = Math.max(60, Math.min(h - top - 70 * q, w - 60 * q)); cx = w / 2; cy = top + side / 2; }
  const below = room < 0.55 * (h - 90 * q);   // 읽기 칸 아래에 둔 배치면 영역 한 변 글은 영역 위 왼쪽에 쓴다
  // 자석 극면(자기장 영역)과 그림자
  el('rect', { x: cx - side / 2 + 5, y: cy - side / 2 + 6, width: side, height: side, rx: 6, fill: '#000000', 'fill-opacity': 0.12 });
  el('rect', { x: cx - side / 2, y: cy - side / 2, width: side, height: side, rx: 6, fill: 'url(#pole28c)', stroke: '#5f6870', 'stroke-width': 1.4 });
  const n = 7;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const x = cx - side / 2 + side * (i + 0.5) / n, y = cy - side / 2 + side * (j + 0.5) / n, s = 5 * q;
    el('path', { d: `M${x - s},${y - s} L${x + s},${y + s} M${x + s},${y - s} L${x - s},${y + s}`, stroke: BFLD, 'stroke-width': 1.8, 'stroke-opacity': 0.7 });
  }
  const lb = el('text', { x: cx + side / 2 - 8, y: cy - side / 2 + 22 * q, 'text-anchor': 'end', 'font-size': 20 * q, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: BFLD });
  lb.textContent = 'B';
  const sz = el('text', below ? { x: cx - side / 2, y: cy - side / 2 - 8, 'font-size': 12 * q, fill: '#444444' } : { x: cx - side / 2 - 10, y: cy + side / 2, 'text-anchor': 'end', 'font-size': 12 * q, fill: '#444444' });
  S = { k, el, K, q, cx, cy, side, sz, trail: el('polyline', { fill: 'none', stroke: '#000000', 'stroke-width': 2, 'stroke-opacity': 0.6, 'stroke-linejoin': 'round' }), dot: particle(el), vA: bigArrow(k, VEL, { bw: 5 * q, hl: 12 * q, hw: 15 * q }) };
  // 끌 수 있는 자(가로). 눈금은 cm(양성자)나 0.01 mm(전자)
  S.rul = el('g');
  ruler ??= [-0.42, -0.52];
  S.rg = grip(k, INK, { name: '자, 끌어서 옮김', K: q, ring: false, body: S.rul,
    move: (x, y) => { ruler = [(x - cx) / side, (cy - y) / side]; drawRuler(); }, key: (dx, dy) => { ruler = [ruler[0] + 0.01 * dx, ruler[1] + 0.01 * dy]; drawRuler(); } });
  drawRuler();
  draw();
});

function drawRuler() {
  if (!S) return;
  const { el, q, cx, cy, side } = S, g = S.rul, Lr = SIDE[kind()], len = side * 0.84, hgt = 30 * q;
  ruler = [Math.max((14 - cx) / side, Math.min((S.k.w - 14 - cx) / side - 0.84, ruler[0])), Math.max((cy - S.k.h + hgt + 4) / side, Math.min((cy - 4) / side, ruler[1]))];
  const x0 = cx + ruler[0] * side, y0 = cy - ruler[1] * side;
  g.replaceChildren();
  el('rect', { x: x0, y: y0, width: len, height: hgt, rx: 3, fill: 'url(#rule28c)', stroke: '#7a6a3a', 'stroke-width': 1 }, g);
  const [unit, f, minor, major] = kind() === 'p' ? ['cm', 100, 1, 5] : ['mm', 1000, 0.01, 0.05];
  const span = Lr * 0.84 * f;   // 자 길이(단위)
  for (let i = 0; i * minor <= span + 1e-9; i++) {
    const X = x0 + len * i * minor / span, big = Math.abs((i * minor / major) - Math.round(i * minor / major)) < 1e-6;
    el('line', { x1: X, y1: y0, x2: X, y2: y0 + (big ? 11 : 6) * q, stroke: '#3b3220', 'stroke-width': 1 }, g);
    if (big && i > 0 && i * minor <= span - 0.6 * major) el('text', { x: X, y: y0 + 24 * q, 'text-anchor': 'middle', 'font-size': 10 * q, fill: '#3b3220' }, g).textContent = numShort(+(i * minor).toFixed(3));
  }
  el('text', { x: x0 + 3, y: y0 + 24 * q, 'font-size': 10 * q, fill: '#3b3220' }, g).textContent = '0';
  el('text', { x: x0 + len - 4, y: y0 + 24 * q, 'text-anchor': 'end', 'font-size': 10 * q, fill: '#3b3220' }, g).textContent = unit;
  S.rg.at(x0 + len / 2, y0 + hgt / 2);
}

stage($('graphs'), k => {
  const { el, w, h } = k, mid = h / 2;
  const xn = `${italic('v')} (10⁶ m/s)`;
  G = { k,
    r: recPlot(k, { L: 76, T: 44, R: w - 18, B: mid - 44, xname: xn, yname: `잰 ${italic('r')} (m)`, id: 'clip28r' }),
    T: recPlot(k, { L: 76, T: mid + 50, R: w - 18, B: h - 46, xname: xn, yname: `잰 ${italic('T')} (s)`, id: 'clip28T' }) };
  legend(k, w - 18, 20, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }]);
  G.refKey = [legend(k, w - 148, 20, [{ kind: 'line', color: GREEN, text: '식 (28.4.3)' }]), legend(k, w - 18, mid + 22, [{ kind: 'line', color: GREEN, text: '식 (28.4.4)' }])];
  drawGraph();
});

function drawGraph() {
  if (!G) return;
  const { m, q } = P(), same = c => c.kind === kind() && c.B === B(), c0 = circulate(m, q, 1e7, B() || 1e-9, 90);
  const rTop = upTo(Math.max(Math.min(c0.r, SIDE[kind()] * 0.6), ...recs.filter(same).map(c => c.r)) * 1.1);
  const T0 = 2 * Math.PI * m / (Math.abs(q) * (B() || 1e-9));
  const tTop = upTo(Math.max(T0, ...recs.filter(same).map(c => c.T)) * 1.6);
  const done = run.T !== null, on = $('ref').checked;
  for (const g of G.refKey) g.style.display = on ? '' : 'none';
  G.r.draw({ xr: [0, 10], yr: [0, rTop], curves: on ? [{ f: x => m * x * 1e6 / (Math.abs(q) * B()), color: GREEN }] : [],
    pts: recs.map(c => ({ x: c.v / 1e6, y: c.r, on: same(c) })), cur: done ? { x: v() / 1e6, y: run.r } : null });
  G.T.draw({ xr: [0, 10], yr: [0, tTop], curves: on ? [{ f: () => T0, color: GREEN }] : [],
    pts: recs.map(c => ({ x: c.v / 1e6, y: c.T, on: same(c) })), cur: done ? { x: v() / 1e6, y: run.T } : null });
}

function fill() {
  $('tval').innerHTML = `초시계 ${tex(`t = ${num(run.t)}\\ \\mathrm{s}`)}`;
  $('Tval').innerHTML = `한 바퀴 ${tex(run.T === null ? 'T = \\text{—}' : `T = ${num(run.T)}\\ \\mathrm{s}`)}`;
  $('vv').innerHTML = tex(`${num(v())}\\ \\mathrm{m/s}`);
  $('Bv').innerHTML = tex(`${num(B())}\\ \\mathrm{T}`);
}

function draw() {
  fill(); drawGraph();
  if (!S) return;
  const { q, cx, cy, side } = S, Lr = SIDE[kind()], s = side / Lr, P2 = ([x, y]) => [cx + x * s, cy - y * s];
  S.sz.textContent = `자기장 영역 한 변 ${kind() === 'p' ? '50.0 cm' : '0.300 mm'}`;
  S.trail.setAttribute('points', [...run.trail, run.x].map(p => P2(p).map(c => c.toFixed(1)).join(',')).join(' '));
  const [X, Y] = P2(run.x), sp = Math.hypot(run.v[0], run.v[1]) || 1, L = 34 * q;
  S.dot.set(X, Y, 10 * q, Math.sign(P().q));
  S.vA.set(X, Y, X + run.v[0] / sp * L, Y - run.v[1] / sp * L);
  if (!(v() > 0) || run.out) S.vA.g.style.display = 'none';
  for (const e of [S.trail, S.vA.g, S.dot.g, S.rul, S.rg.g]) e.parentNode.appendChild(e);
}

const ck = clock({
  step(dt) { if (v() > 0) advance(dt); draw(); return true; },
  reset() { for (const id in START) $(id).value = START[id]; $('ref').checked = false; recs = []; ruler = [-0.42, -0.52]; launch(); drawRuler(); draw(); },
});
for (const id of ['v', 'B']) $(id).addEventListener('input', () => { launch(); draw(); });
$('kind').addEventListener('change', () => { launch(); drawRuler(); draw(); });
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 한 바퀴를 마친 뒤 0.5 s마다 점을 찍는다. 같은 입자, B, v의 점은 새 값으로 바꾸고 값까지 같으면 건너뛴다.
autoRecord({ clock: ck, every: 0.5,
  ready: () => (run.T !== null ? '' : run.left ? '입자가 자기장 영역을 벗어나 한 바퀴를 못 돎' : '한 바퀴를 도는 중'),
  take() {
    const c = { kind: kind(), B: B(), v: v(), r: run.r, T: run.T };
    const j = recs.findIndex(d => d.kind === c.kind && d.B === c.B && d.v === c.v);
    if (j >= 0 && recs[j].r === c.r && recs[j].T === c.T) return false;
    if (j >= 0) recs[j] = c; else { recs.push(c); if (recs.length > 120) recs.shift(); }
    drawGraph(); return true;
  } });
