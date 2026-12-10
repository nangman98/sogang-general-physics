// 21장 "쿨롱 법칙" 시뮬레이션(계산 coulomblaw.js, 장면 도우미 view.js). 광학대 레일에 세운 대전 구슬 두 개를 힘 센서로 잰다.
// 구슬 1은 눈금 0 cm에 고정하고 구슬 2는 끌거나 slider로 옮겨 거리 r(5–50 cm)을 바꾼다. 구슬마다 절연 막대 밑에 힘 센서가 있고
// 센서 화면은 구슬이 받는 힘의 +x 성분을 보인다. 두 센서 값은 전하 크기가 달라도 늘 크기가 같고 부호가 반대다(F와 −F).
// "기록"은 연속 기록이다. 켜 두면 0.3 s마다 지금 (q1, q2, r, F)를 오른쪽 그래프에 점으로 찍는다(이미 찍은 설정은 건너뛴다).
// 가로축은 r, 1/r², |q1||q2| 가운데 고른다.
// r와 1/r² 축에서는 |q1||q2|가 지금과 같은 점, |q1||q2| 축에서는 r가 지금과 같은 점을 채워 그리고 나머지는 속 빈 점으로 둔다.
// 교재 식 (21.1.4)를 가로축의 함수로 그린 기준선을 켜고 끌 수 있다. 1/r²와 |q1||q2| 축에서 채운 점이 둘 이상이면
// 원점을 지나는 직선으로 맞춘 기울기를 적는다(1/r² 축에서 k|q1||q2|). ↺는 기록을 지우고 처음 값으로 돌린다.
import { force, sensors, pointF, AXES, sameSet, curve, slopeThroughOrigin } from './coulomblaw.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow, qty } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numTxt, numShort, nice125, arrowScale, barValue, halo, sym, ballDefs, ball, grip, scaleBar, placeLabels, readoutBox, scaleOf, FORCE, BLUE, INK, SERIF } from './view.js';

const START = { q1: 2, q2: 3, r: 20 }, R_MIN = 5, R_MAX = 50, MAXREC = 120;
const $ = id => document.getElementById(id);
const q1 = () => Number($('q1').value), q2 = () => Number($('q2').value), r = () => Number($('r').value);
const now = () => ({ q1: q1(), q2: q2(), r: r() });
const Fnow = () => force(q1() * 1e-6, q2() * 1e-6, r() * 1e-2);
const MONO = 'ui-monospace, Menlo, Consolas, monospace';
let S = null, G = null, sc = 0, rec = [];   // sc: 화살표 축척(px/N), rec: 기록한 점

texts();   // 장면을 그리기 전에 읽기 칸을 채워 그 높이를 잰다
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K);
  ballDefs($('scene'), 'c21');
  el('defs').innerHTML = `
    <linearGradient id="wall21" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7eef6"/><stop offset="1" stop-color="#f6f8fb"/></linearGradient>
    <linearGradient id="bench21" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfa77a"/><stop offset="1" stop-color="#a87a4c"/></linearGradient>
    <linearGradient id="rail21" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f4f6"/><stop offset="0.5" stop-color="#c3c9cf"/><stop offset="1" stop-color="#9aa2aa"/></linearGradient>
    <linearGradient id="rod21" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9ecf5" stop-opacity="0.9"/><stop offset="0.4" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="1" stop-color="#b9d3e0" stop-opacity="0.9"/></linearGradient>
    <linearGradient id="sens21" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b636b"/><stop offset="1" stop-color="#2f343a"/></linearGradient>
    <linearGradient id="lcd21" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>`;
  const GY = h * 0.9, railH = 24 * q, railY = GY - railH;
  el('rect', { x: 0, y: 0, width: w, height: GY, fill: 'url(#wall21)' });
  el('rect', { x: 0, y: GY, width: w, height: h - GY, fill: 'url(#bench21)' });
  el('line', { x1: 0, y1: GY, x2: w, y2: GY, stroke: '#7d5a36', 'stroke-width': 2 });
  // 레일과 cm 눈금(구슬 1이 0 cm). 화살표가 들어갈 자리를 양옆에 남긴다.
  const R = Math.min(18 * q, 0.42 * 5 * (w * 0.6) / 50), Lmax = Math.min(0.17 * w, 220 * q);
  const margin = Math.max(Lmax + R + 16, 40), U = (w - 2 * margin) / R_MAX, x0 = margin;
  el('rect', { x: 6, y: railY, width: w - 12, height: railH, rx: 3, fill: 'url(#rail21)', stroke: '#6f777f', 'stroke-width': 1.2 });
  const big = U * 10 > 34 * q ? 10 : 20;
  for (let c = 0; c <= R_MAX; c++) {
    const X = x0 + c * U, major = c % 10 === 0, mid = c % 5 === 0;
    if (U < 4 && !mid) continue;
    el('line', { x1: X, y1: railY, x2: X, y2: railY + (major ? 10 : mid ? 7 : 4) * q, stroke: '#2b2f33', 'stroke-width': major ? 1.4 : 1 });
    if (c % big === 0) el('text', { x: X, y: railY + railH - 3 * q, 'text-anchor': 'middle', 'font-size': 11 * q, fill: '#2b2f33' }).textContent = c;
  }
  el('text', { x: x0 + R_MAX * U + 22 * q, y: railY + railH - 3 * q, 'font-size': 12 * q, fill: '#2b2f33' }).textContent = 'cm';
  // 힘 센서(레일 위 상자와 화면)와 절연 막대. side −1이면 상자가 막대 왼쪽, +1이면 오른쪽으로 뻗는다. (0, 0)이 구슬 중심
  const bw = Math.min(124 * q, x0 - 8 + 12 * q), bh = 38 * q, cy = Math.max(readoutBox($('scene')).height + 50 * q + R, railY - bh - 150 * q);
  const stand = side => {
    const g = el('g'), bx = side < 0 ? -bw + 12 * q : -12 * q, by = railY - bh - cy;
    el('rect', { x: -4 * q, y: 0, width: 8 * q, height: by, fill: 'url(#rod21)', stroke: '#8fb3c4', 'stroke-width': 1 }, g);
    el('rect', { x: bx, y: by, width: bw, height: bh, rx: 5 * q, fill: 'url(#sens21)', stroke: '#1f2327', 'stroke-width': 1.2 }, g);
    el('rect', { x: -7 * q, y: by - 5 * q, width: 14 * q, height: 6 * q, rx: 2, fill: '#8a9198', stroke: '#1f2327', 'stroke-width': 1 }, g);   // 막대 집게
    el('rect', { x: bx + 7 * q, y: by + 7 * q, width: bw - 14 * q, height: bh - 14 * q, rx: 3 * q, fill: 'url(#lcd21)', stroke: '#1f2327', 'stroke-width': 1 }, g);
    el('path', { d: `M${-4 * q},${by + bh} h${8 * q} l${-4 * q},${6 * q} z`, fill: '#D55E00' }, g);   // 눈금 읽는 표시
    const t = el('text', { x: bx + bw - 12 * q, y: by + bh / 2 + 5 * q, 'text-anchor': 'end', 'font-size': 14 * q, 'font-family': MONO, fill: '#1a1a1a' }, g);
    return { g, t, room: bw - 24 * q, size: 14 * q };
  };
  S = { k, K, q, R, U, x0, cy, railY, Lmax };
  S.s1 = stand(-1); S.s2 = stand(1);
  S.b1 = el('g'); S.b2 = el('g');
  S.dim = el('g');
  S.ar1 = bigArrow(k, FORCE, { bw: 9 * q, hl: 20 * q, hw: 24 * q });
  S.ar2 = bigArrow(k, FORCE, { bw: 9 * q, hl: 20 * q, hw: 24 * q });
  S.L1 = sym(k, FORCE, 'F', { size: 22 * q });
  S.L2 = sym(k, FORCE, 'F', { size: 22 * q, pre: '−' });
  const qn = () => halo(el('text', { 'font-size': 20 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3);
  S.n1 = qn(); S.n1.innerHTML = 'q<tspan font-size="0.7em" dy="0.3em">1</tspan>';
  S.n2 = qn(); S.n2.innerHTML = 'q<tspan font-size="0.7em" dy="0.3em">2</tspan>';
  S.bar = scaleBar(k, { x: w - 24 * q, y: 34 * q, size: 14 * q });
  // 구슬 2를 끌면 r이 바뀐다(0.5 cm 단위). 방향키는 0.5 cm씩.
  S.grip = grip(k, INK, { name: '구슬 2, 끌어서 거리 r을 바꿈', K: q, ring: false, body: S.b2,
    move: X => setR((X - x0) / U), key: dx => setR(r() + 0.5 * dx) });
  S.b2.style.cursor = 'grab';
  draw();
});

// 그래프. 가로축 이름, 눈금, 기록 점, 지금 점, 기준선, 기울기
stage($('graphs'), k => {
  const { el, w, h } = k, svg = $('graphs');
  let cp = svg.querySelector('#clip21');
  if (!cp) cp = el('clipPath', { id: 'clip21' }, svg.querySelector('defs'));
  const L = 70, R = w - 22, T = 52, B = h - 58;
  cp.innerHTML = `<rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/>`;
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  el('text', { x: L - 52, y: T - 16, 'font-size': 16 }).innerHTML = qty('F', 'N');
  // 범례(그래프 위 오른쪽)
  const lg = el('g'), y = T - 21;
  let x = R;
  const item = (txt, mark, g = lg) => {
    const t = el('text', { x, y: y + 5, 'text-anchor': 'end', 'font-size': 14, fill: INK }, g); t.textContent = txt;
    x -= t.getBBox().width + 8; mark(x - 9, g); x -= 30;
  };
  item('지금', (cx, g) => el('circle', { cx, cy: y, r: 6, fill: '#ffffff', stroke: FORCE, 'stroke-width': 2.5 }, g));
  item('기록', (cx, g) => el('circle', { cx, cy: y, r: 5, fill: INK }, g));
  G = { k, L, R, T, B };
  G.refKey = el('g', {}, lg);   // 기준선을 끄면 범례도 숨긴다
  item('식 (21.1.4)', (cx, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: y, y2: y, stroke: BLUE, 'stroke-width': 2.5 }, g), G.refKey);
  G.ticks = el('g'); G.xname = el('text', { x: R, y: B + 44, 'text-anchor': 'end', 'font-size': 16 });
  G.plot = el('g', { 'clip-path': 'url(#clip21)' });
  G.ref = el('polyline', { fill: 'none', stroke: BLUE, 'stroke-width': 2.5 }, G.plot);
  G.pts = el('g', {}, G.plot);
  G.cur = el('circle', { r: 7, fill: 'none', stroke: FORCE, 'stroke-width': 2.5 });
  G.slope = halo(el('text', { x: R - 10, y: B - 12, 'text-anchor': 'end', 'font-size': 15, fill: INK }), 3);
  drawGraph();
});

function setR(v) {
  v = Math.min(R_MAX, Math.max(R_MIN, Math.round(v * 2) / 2));
  if (v !== r()) { $('r').value = v; draw(); }
}
function lcd(F) { return (F === 0 ? '0.00' : (F > 0 ? '+' : '') + numTxt(F)) + ' N'; }

function draw() {
  drawGraph();
  if (!S) return;
  const { k, q, R, U, x0, cy, Lmax } = S;
  const x2 = x0 + r() * U, F = Fnow(), s = Math.sign(q1() * q2());
  ball(k, S.b1, Math.sign(q1()), R, 'c21'); ball(k, S.b2, Math.sign(q2()), R, 'c21');
  for (const [g, x] of [[S.b1, x0], [S.b2, x2], [S.s1.g, x0], [S.s2.g, x2]]) k.set(g, { transform: `translate(${x.toFixed(1)},${cy.toFixed(1)})` });
  const [F1, F2] = sensors(q1(), q2(), r());
  for (const [d, v] of [[S.s1, F1], [S.s2, F2]]) {   // 센서 화면 글이 넘치면 글자를 줄인다
    d.t.textContent = lcd(v); d.t.setAttribute("font-size", d.size);
    const tw = d.t.getBBox().width;
    if (tw > d.room) d.t.setAttribute("font-size", (d.size * d.room / tw).toFixed(1));
  }
  S.grip.at(x2, cy);
  sc = arrowScale(sc, F, Lmax);
  const L = F > 0 ? F * sc : 0, gap = 3 * q;
  // 밀힘이면 바깥쪽, 끌힘이면 안쪽. 끌힘 화살표 둘이 마주 겹치면 구슬 1은 위로, 구슬 2는 아래로 비킨다.
  const clash = s < 0 && 2 * (L + R + gap) > r() * U - 2;
  const dy = clash ? 13 * q : 0;
  const a1 = s > 0 ? [x0 - R - gap, x0 - R - gap - L] : [x0 + R + gap, x0 + R + gap + L];
  const a2 = s > 0 ? [x2 + R + gap, x2 + R + gap + L] : [x2 - R - gap, x2 - R - gap - L];
  S.ar1.set(a1[0], cy - dy, a1[1], cy - dy);
  S.ar2.set(a2[0], cy + dy, a2[1], cy + dy);
  if (L < 1) { S.ar1.g.style.display = 'none'; S.ar2.g.style.display = 'none'; }
  for (const t of [S.L1, S.L2]) t.style.display = L < 1 ? 'none' : '';
  const bv = barValue(sc, Lmax);
  S.bar.set(bv * sc, F > 0 ? `${numShort(bv)} N` : '');
  // 거리 r 치수선(두 구슬 중심 사이, 구슬 아래)
  S.dim.replaceChildren();
  const yd = cy + R + (clash ? 68 : 30) * q, e = k.el;
  e('path', { d: `M${x0},${yd - 6 * q} V${yd + 6 * q} M${x2},${yd - 6 * q} V${yd + 6 * q} M${x0},${yd} H${x2}`, stroke: INK, 'stroke-width': 1.3, fill: 'none' }, S.dim);
  for (const [x, d] of [[x0, 1], [x2, -1]]) e('path', { d: `M${x},${yd} l${8 * q * d},${-4 * q} v${8 * q} z`, fill: INK }, S.dim);
  const rl = halo(e('text', { x: (x0 + x2) / 2, y: yd - 8 * q, 'text-anchor': 'middle', 'font-size': 20 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK }, S.dim), 3);
  rl.textContent = 'r';
  // 이름 자리. q1, q2는 구슬 바깥 위, 힘 이름은 화살표 가운데 위(아래로 비킨 화살표는 아래)
  const obst = [readoutBox($('scene')), rl.getBBox(), S.bar.g.getBBox(),
    { x: x0 - R, y: cy - R, width: 2 * R, height: 2 * R }, { x: x2 - R, y: cy - R, width: 2 * R, height: 2 * R }];
  for (const [a, y] of [[a1, cy - dy], [a2, cy + dy]]) if (L >= 1) obst.push({ x: Math.min(...a) - 2, y: y - 13 * q, width: Math.abs(a[1] - a[0]) + 4, height: 26 * q });
  const box = { x: 4, y: 4, width: k.w - 8, height: yd - 14 * q };
  placeLabels([
    { t: S.n1, at: [x0, cy], dir: [-0.6, -1], r: R + 16 * q },
    { t: S.n2, at: [x2, cy], dir: [0.6, -1], r: R + 16 * q },
    { t: S.L1, at: [(a1[0] + a1[1]) / 2, cy - dy], dir: [0, -1], r: 26 * q },
    { t: S.L2, at: [(a2[0] + a2[1]) / 2, cy + dy], dir: [0, clash ? 1 : -1], r: 26 * q },
  ], obst, box);
  texts();
}

function drawGraph() {
  if (!G) return;
  const { k, L, R, T, B } = G, el = k.el, mode = $('axis').value, A = AXES[mode], p = now();
  const same = rec.filter(c => sameSet(mode, c, p));
  const ymax = nice125(Math.max(Fnow(), ...same.map(pointF), 1e-9) * 1.1);
  const gx = v => L + (R - L) * v / A.max, gy = v => B - (B - T) * v / ymax;
  // 눈금
  G.ticks.replaceChildren();
  const lead = Math.round(ymax / 10 ** Math.floor(Math.log10(ymax) + 1e-9));   // ymax의 1·2·5
  const xs = { r: 10, inv: 100, qq: 20 }[mode], ys = ymax / (lead === 2 ? 4 : 5);
  for (let v = 0; v <= A.max + 1e-9; v += xs) {
    el('line', { x1: gx(v), x2: gx(v), y1: B, y2: B + 5, stroke: INK }, G.ticks);
    el('text', { x: gx(v), y: B + 20, 'text-anchor': 'middle', 'font-size': 13, fill: '#555555' }, G.ticks).textContent = String(v);
  }
  for (let i = 0; i * ys <= ymax * (1 + 1e-9); i++) {
    const v = i * ys;
    el('line', { x1: L - 5, x2: L, y1: gy(v), y2: gy(v), stroke: INK }, G.ticks);
    el('text', { x: L - 9, y: gy(v) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#555555' }, G.ticks).textContent = numShort(v);
  }
  G.xname.innerHTML = mode === 'r' ? qty('r', 'cm')
    : mode === 'inv' ? `1/${qty('r')}<tspan font-size="0.75em" dy="-0.5em">2</tspan><tspan dy="0.5em"> (m⁻²)</tspan>`
    : `|${qty('q')}<tspan font-size="0.75em" dy="0.3em">1</tspan><tspan dy="-0.3em">||</tspan>${qty('q')}<tspan font-size="0.75em" dy="0.3em">2</tspan><tspan dy="-0.3em">| (μC²)</tspan>`;
  // 기준선
  const on = $('ref').checked, f = curve(mode, p);
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) {
    const pts = [];
    for (let i = 0; i <= 240; i++) {
      const v = mode === 'r' ? R_MIN * 0.6 + (A.max - R_MIN * 0.6) * i / 240 : A.max * i / 240;
      pts.push(`${gx(v).toFixed(1)},${Math.max(T - 50, gy(f(v))).toFixed(1)}`);
    }
    G.ref.setAttribute('points', pts.join(' '));
  }
  // 기록 점. 지금 설정과 같은 묶음은 채우고 나머지는 속 빈 점
  G.pts.replaceChildren();
  for (const c of rec) {
    const m = sameSet(mode, c, p);
    el('circle', { cx: gx(A.x(c)), cy: gy(pointF(c)), r: 5, fill: m ? INK : '#ffffff', stroke: INK, 'stroke-width': 1.5, opacity: m ? 1 : 0.5 }, G.pts);
  }
  k.set(G.cur, { cx: gx(A.x(p)), cy: gy(Fnow()) });
  // 기울기(1/r², |q1||q2| 축)
  const a = mode === 'r' || same.length < 2 ? null : slopeThroughOrigin(same.map(c => [A.x(c), pointF(c)]));
  G.slope.style.display = a === null ? 'none' : '';
  if (a !== null) G.slope.textContent = `기록 점 기울기 ${numTxt(a)} ${mode === 'inv' ? 'N·m²' : 'N/μC²'}`;
}

function texts() {
  $('q1val').innerHTML = tex(`${num(q1(), true)}\\ \\mathrm{μC}`);
  $('q2val').innerHTML = tex(`${num(q2(), true)}\\ \\mathrm{μC}`);
  $('rval').innerHTML = tex(`${num(r())}\\ \\mathrm{cm}`);
  $('Fread').innerHTML = tex(`\\textcolor{#840025}{F = ${num(Fnow())}\\ \\mathrm{N}}`);
  $('rread').innerHTML = tex(`r = ${num(r())}\\ \\mathrm{cm}`);
}

for (const id of ['q1', 'q2', 'r']) $(id).addEventListener('input', draw);
for (const id of ['axis', 'ref']) $(id).addEventListener('change', drawGraph);
// 연속 기록. 끌거나 slider를 움직이는 동안 점이 이어지고 가만히 있으면 같은 설정이라 늘지 않는다.
autoRecord({ every: 0.3, take() {
  const p = now();
  if (rec.some(c => c.q1 === p.q1 && c.q2 === p.q2 && c.r === p.r)) return false;
  rec.push(p); if (rec.length > MAXREC) rec.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => { for (const key in START) $(key).value = START[key]; $('axis').value = 'r'; $('ref').checked = false; rec = []; sc = 0; draw(); });
