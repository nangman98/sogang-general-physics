// 21장 "쿨롱 법칙" 시뮬레이션(계산 coulomblaw.js, 장면 도우미 view.js). 실험대 위 알루미늄 레일에 절연 막대로 세운 대전 구슬 두 개.
// 구슬 1은 눈금 0 cm에 고정하고 구슬 2는 끌거나 slider로 옮겨 거리 r(5–50 cm)을 바꾼다. 각 구슬이 받는 힘을 구슬에 꼬리를 붙인 굵은 화살표로 그린다.
// 구슬 1의 힘이 F, 구슬 2의 힘이 −F다(이론 쪽 그림과 같은 이름). 크기는 (21.1.4) F = k|q1||q2|/r²이고 두 화살표는 늘 길이가 같고 방향이 반대다.
// 화살표 길이는 F에 비례하고 눈금 막대가 나타내는 값은 1·2·5 단위다. 화살표가 칸을 넘을 때만 단위를 키우고 아주 짧아지면 다시 맞춰
// 거리를 두 배로 하면 화살표가 1/4로 주는 것이 보인다. 다른 부호로 끌어당겨 두 화살표가 마주 겹치면 하나는 위, 하나는 아래로 비켜 그린다.
import { force } from './coulomblaw.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { num, numShort, arrowScale, barValue, halo, sym, ballDefs, ball, grip, scaleBar, placeLabels, readoutBox, scaleOf, FORCE, INK, SERIF } from './view.js';

const START = { q1: 2, q2: 3, r: 20 }, R_MIN = 5, R_MAX = 50;
const $ = id => document.getElementById(id);
const q1 = () => Number($('q1').value), q2 = () => Number($('q2').value), r = () => Number($('r').value);
const Fnow = () => force(q1() * 1e-6, q2() * 1e-6, r() * 1e-2);
let S = null, sc = 0;   // sc: 화살표 축척(px/N)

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
    <linearGradient id="base21" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d646b"/><stop offset="1" stop-color="#33383d"/></linearGradient>`;
  const GY = h * 0.88, railH = 26 * q, railY = GY - railH;
  el('rect', { x: 0, y: 0, width: w, height: GY, fill: 'url(#wall21)' });
  el('rect', { x: 0, y: GY, width: w, height: h - GY, fill: 'url(#bench21)' });
  el('line', { x1: 0, y1: GY, x2: w, y2: GY, stroke: '#7d5a36', 'stroke-width': 2 });
  // 레일과 cm 눈금(구슬 1이 0 cm). 화살표가 들어갈 자리를 양옆에 남긴다.
  const R = Math.min(20 * q, 0.42 * 5 * (w * 0.6) / 50), Lmax = Math.min(0.17 * w, 240 * q);
  const margin = Math.max(Lmax + R + 16, 40), U = (w - 2 * margin) / R_MAX, x0 = margin;
  el('rect', { x: x0 - 30 * q, y: railY, width: R_MAX * U + 60 * q, height: railH, rx: 3, fill: 'url(#rail21)', stroke: '#6f777f', 'stroke-width': 1.2 });
  const ticks = el('g');
  const big = U * 10 > 34 * q ? 10 : 20;
  for (let c = 0; c <= R_MAX; c++) {
    const X = x0 + c * U, major = c % 10 === 0, mid = c % 5 === 0;
    if (U < 4 && !mid) continue;
    el('line', { x1: X, y1: railY, x2: X, y2: railY + (major ? 11 : mid ? 8 : 5) * q, stroke: '#2b2f33', 'stroke-width': major ? 1.4 : 1 }, ticks);
    if (c % big === 0) el('text', { x: X, y: railY + railH - 3 * q, 'text-anchor': 'middle', 'font-size': 11 * q, fill: '#2b2f33' }, ticks).textContent = c;
  }
  el('text', { x: x0 + R_MAX * U + 34 * q, y: railY + railH - 3 * q, 'font-size': 12 * q, fill: '#2b2f33' }).textContent = 'cm';
  const cy = Math.max(readoutBox($('scene')).height + 60 * q + R, railY - 170 * q);
  // 받침(막대와 바닥 집게). (0, 0)이 구슬 중심
  const stand = () => {
    const g = el('g');
    el('rect', { x: -4 * q, y: 0, width: 8 * q, height: railY - cy, fill: 'url(#rod21)', stroke: '#8fb3c4', 'stroke-width': 1 }, g);
    el('rect', { x: -15 * q, y: railY - cy - 14 * q, width: 30 * q, height: 14 * q, rx: 3, fill: 'url(#base21)' }, g);
    el('rect', { x: -1, y: railY - cy, width: 2, height: 10 * q, fill: '#d62b2b' }, g);   // 눈금 읽는 표시
    return g;
  };
  S = { k, K, q, R, U, x0, cy, railY, Lmax, ref: Lmax / 2 };
  S.st1 = stand(); S.st2 = stand();
  S.b1 = el('g'); S.b2 = el('g');
  S.dim = el('g');
  S.ar1 = bigArrow(k, FORCE, { bw: 9 * q, hl: 20 * q, hw: 24 * q });
  S.ar2 = bigArrow(k, FORCE, { bw: 9 * q, hl: 20 * q, hw: 24 * q });
  S.L1 = sym(k, FORCE, 'F', { size: 22 * q });
  S.L2 = sym(k, FORCE, 'F', { size: 22 * q, pre: '−' });
  const qn = (i) => halo(el('text', { 'font-size': 20 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3);
  S.n1 = qn(); S.n1.innerHTML = 'q<tspan font-size="0.7em" dy="0.3em">1</tspan>';
  S.n2 = qn(); S.n2.innerHTML = 'q<tspan font-size="0.7em" dy="0.3em">2</tspan>';
  S.bar = scaleBar(k, { x: w - 24 * q, y: 34 * q, size: 14 * q });
  // 구슬 2를 끌면 r이 바뀐다(0.5 cm 단위). 방향키는 0.5 cm씩.
  S.grip = grip(k, INK, { name: '구슬 2, 끌어서 거리 r을 바꿈', K: q, ring: false, body: S.b2,
    move: X => setR((X - x0) / U), key: dx => setR(r() + 0.5 * dx) });
  S.b2.style.cursor = 'grab';
  draw();
});

function setR(v) {
  v = Math.min(R_MAX, Math.max(R_MIN, Math.round(v * 2) / 2));
  if (v !== r()) { $('r').value = v; draw(); }
}

function draw() {
  if (!S) return;
  const { k, q, R, U, x0, cy, Lmax } = S;
  const x2 = x0 + r() * U, F = Fnow(), s = Math.sign(q1() * q2());
  ball(k, S.b1, Math.sign(q1()), R, 'c21'); ball(k, S.b2, Math.sign(q2()), R, 'c21');
  k.set(S.b1, { transform: `translate(${x0.toFixed(1)},${cy.toFixed(1)})` });
  k.set(S.b2, { transform: `translate(${x2.toFixed(1)},${cy.toFixed(1)})` });
  k.set(S.st1, { transform: `translate(${x0.toFixed(1)},${cy.toFixed(1)})` });
  k.set(S.st2, { transform: `translate(${x2.toFixed(1)},${cy.toFixed(1)})` });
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
  const yd = cy + R + 34 * q, e = k.el;
  e('path', { d: `M${x0},${yd - 6 * q} V${yd + 6 * q} M${x2},${yd - 6 * q} V${yd + 6 * q} M${x0},${yd} H${x2}`, stroke: INK, 'stroke-width': 1.3, fill: 'none' }, S.dim);
  for (const [x, d] of [[x0, 1], [x2, -1]]) e('path', { d: `M${x},${yd} l${8 * q * d},${-4 * q} v${8 * q} z`, fill: INK }, S.dim);
  const rl = halo(e('text', { x: (x0 + x2) / 2, y: yd - 8 * q, 'text-anchor': 'middle', 'font-size': 20 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK }, S.dim), 3);
  rl.textContent = 'r';
  // 이름 자리. q1, q2는 구슬 바깥 위, 힘 이름은 화살표 가운데 위(아래로 비킨 화살표는 아래)
  const obst = [readoutBox($('scene')), rl.getBBox(),
    { x: x0 - R, y: cy - R, width: 2 * R, height: 2 * R }, { x: x2 - R, y: cy - R, width: 2 * R, height: 2 * R }];
  for (const [a, y] of [[a1, cy - dy], [a2, cy + dy]]) if (L >= 1) obst.push({ x: Math.min(...a) - 2, y: y - 13 * q, width: Math.abs(a[1] - a[0]) + 4, height: 26 * q });
  const box = { x: 4, y: 4, width: k.w - 8, height: S.railY - 4 };
  placeLabels([
    { t: S.n1, at: [x0, cy], dir: [-0.6, -1], r: R + 16 * q },
    { t: S.n2, at: [x2, cy], dir: [0.6, -1], r: R + 16 * q },
    { t: S.L1, at: [(a1[0] + a1[1]) / 2, cy - dy], dir: [0, clash ? -1 : -1], r: 26 * q },
    { t: S.L2, at: [(a2[0] + a2[1]) / 2, cy + dy], dir: [0, clash ? 1 : -1], r: 26 * q },
  ], obst, box);
  texts();
}
function texts() {
  $('q1val').innerHTML = tex(`${num(q1(), true)}\\ \\text{μC}`);
  $('q2val').innerHTML = tex(`${num(q2(), true)}\\ \\text{μC}`);
  $('rval').innerHTML = tex(`${num(r())}\\ \\mathrm{cm}`);
  $('Fread').innerHTML = tex(`\\textcolor{#840025}{F = ${num(Fnow())}\\ \\mathrm{N}}`);
}

for (const id of ['q1', 'q2', 'r']) $(id).addEventListener('input', draw);
$('reset').addEventListener('click', () => { for (const key in START) $(key).value = START[key]; sc = 0; draw(); });
