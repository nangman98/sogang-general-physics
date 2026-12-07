// 19장 "분자 속력 분포" 시뮬레이션(공용 틀 core/simshell.js). 벽이 온도 T로 유지되는 정육면체 상자에 분자 200개가 있다.
// 분자 속도는 맥스웰 분포에서 뽑는다(성분마다 평균 0, 분산 RT/M인 정규 분포). 분자끼리의 충돌은 무시하고 벽과는 탄성 충돌하므로 속력은 변하지 않는다.
// 오른쪽 그래프는 맥스웰 속력 분포 P(v) (19.6.1, 진한 빨강)와 상자 속 200개 속력의 막대그래프다. 막대 높이는 개수/(200Δv)라서 막대 넓이의 합이 1이고
// 곡선과 같은 눈금으로 견줄 수 있다. 세로 점선은 가장 그럴듯한 속력 v_P (19.6.9), 평균 속력 v_avg (19.6.5), rms 속력 v_rms (19.6.8)이다.
// v_1에서 v_2까지 곡선 아래를 주황으로 칠하고 그 넓이 ∫P(v)dv (19.6.3)를 읽기 카드에 쓴다. 상자에서는 속력이 그 구간에 든 분자를 주황으로 칠하고 그 수를 센다.
// 그래프의 두 경계선(아래 손잡이)을 끌거나 칠한 띠를 끌어 옮기고, 온도계 기둥 끝을 끌어 T를 바꾼다(slider와 같다).
// T를 바꾸면 모든 분자 속도에 √(T_new/T_old)를 곱하고 기체를 바꾸면 √(M_old/M_new)를 곱한다(방향은 그대로). ↺는 분자를 새로 뽑는다.
// 온도가 300 K가 아니면 300 K 곡선을 회색 점선으로 남긴다(교재 그림 19.6.1b처럼 두 온도를 견준다).
// 가로축 끝은 기체마다 1000 K의 v_P의 2.5배 이상인 깔끔한 값이고, 세로축 끝은 80 K 곡선의 봉우리와 그 위 이름이 들어가는 값이다.
// 두 축을 온도와 상관없이 고정해 온도에 따라 곡선이 옮겨 가고 높이가 바뀌는 것이 보이게 한다. 기체를 바꾸면 축과 v_1, v_2를 같은 비율로 바꾼다.
// 분자는 실제 속력으로 한 변 0.30 m인 상자를 움직이고 시간만 느리게 돌린다(화면 1 s = 실제 0.5 ms).
import { GASES, maxwell, frac, vavg, vprob, vrms, rng, sampleVelocities, speed } from './kinetic.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { paints, cube, cubeBack, cubeFront, swarm, thermometer, dragger, setSlider, plotFrame, sub, halo, sym, clamp, SERIF } from './scenery.js';

const N = 200, L = 0.30, SLOW = 5e-4, T0 = 300, T_LO = 80, T_HI = 1000, BINS = 25;
const $ = id => document.getElementById(id);
const T = () => Number($('T').value), gas = () => GASES.find(g => g.key === $('gas').value);
const v1 = () => Number($('v1').value), v2 = () => Number($('v2').value);
let seed = 1, Tnow = T(), Mnow = gas().M, pos = [], vel = [], hot = [];
let S = null, G = null, Gk = null, mol = null, AX = axes(gas());
const drag = { scene: dragger($('scene')), graphs: dragger($('graphs')) };

// 기체마다 고정한 축 끝. vmax는 1000 K의 v_P의 2.5배 이상, ymax(10⁻³ s/m)는 80 K 봉우리의 1.3배 이상(봉우리 위에 세 속력 이름 자리)인 1·1.2·1.5·2·2.5·3·4·5·6·8 × 10^k 값.
function axes(g) {
  const up = x => { const e = 10 ** Math.floor(Math.log10(x)); for (const d of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= x * (1 - 1e-9)) return +(d * e).toPrecision(6); };
  return { vmax: up(2.5 * vprob(T_HI, g.M)), ymax: up(1.3e3 * maxwell(vprob(T_LO, g.M), T_LO, g.M)) };
}

function newMolecules() {
  const rand = rng(seed);
  pos = Array.from({ length: N }, () => [rand(), rand(), rand()]);
  vel = sampleVelocities(N, T(), gas().M, rand);
  Tnow = T(); Mnow = gas().M; hot = [];
  mol?.reset(pos, vel);
}
function rescale() {
  const f = Math.sqrt((T() / Tnow) * (Mnow / gas().M));
  for (const v of vel) for (let a = 0; a < 3; a++) v[a] *= f;
  Tnow = T(); Mnow = gas().M;
}
newMolecules();

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.75 * w) / 240, 1, 1.8), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const CARD = 112, thx = 26 + 12 * q, xL = thx + 50 * q, bot = 16 * q;
  const Sz = Math.max(60, Math.min((h - CARD - 14 - bot) / 1.24, (w - xL - 24) / 1.34));
  const x0 = xL + Math.max(0, (w - xL - 24 - 1.34 * Sz) / 2), y0 = h - bot, C = cube(x0, y0, Sz);
  el('rect', { x: x0 - 16 * q, y: y0 - 2, width: C.W + 32 * q, height: 7 * q, rx: 2, fill: '#c9ced3', stroke: '#9aa2a9' });
  cubeBack(el, C, { shade: false });
  const molLayer = el('g');
  cubeFront(el, C);
  const th = thermometer(el, { x: thx, top: CARD + 22, bottom: h - 12, lo: 0, hi: 1000, ticks: [0, 200, 400, 600, 800, 1000], K });
  halo(el('text', { x: thx, y: CARD + 12, 'text-anchor': 'middle', 'font-size': 15 * q, fill: '#3a4148' })).innerHTML =
    `<tspan font-style="italic" font-family="${SERIF}" font-size="1.12em">T</tspan> (K)`;
  drag.scene(th.grip, (X, Y) => setSlider($('T'), th.Tof(Y)));
  S = { th };
  mol = swarm(el, molLayer, C, { r: 0.019 * Sz });
  mol.reset(pos, vel); hot = [];
  draw();
});

stage($('graphs'), k => { Gk = k; buildGraph(); });

// P(v) 그래프. 축이 기체마다 달라서 기체를 바꾸면 다시 짓는다.
function buildGraph() {
  if (!Gk) return;
  Gk.root?.remove();
  const root = Gk.el('g'), k = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = k;
  Gk.root = root;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.35), q = Math.sqrt(Kg), { vmax, ymax } = AX;
  const P = plotFrame(k, { x: 0, y: 0, w, h, xr: [0, vmax], yr: [0, ymax], K: Kg,
    xname: `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">v</tspan> (m/s)`,
    yname: `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">P</tspan>(<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">v</tspan>) (10<tspan baseline-shift="super" font-size="0.72em">−3</tspan> s/m)`,
    color: COLOR.c });
  const g = P.g;
  const bars = Array.from({ length: BINS }, () => el('rect', { fill: '#7fa3c2', 'fill-opacity': 0.5, stroke: '#ffffff', 'stroke-width': 1 }, g));
  const band = el('path', { fill: COLOR.b, 'fill-opacity': 0.32, style: 'cursor: grab' }, g);
  const ghost = el('polyline', { fill: 'none', stroke: '#8a8a8a', 'stroke-width': 2, 'stroke-dasharray': '7 5' }, g);
  const curve = el('polyline', { fill: 'none', stroke: COLOR.c, 'stroke-width': 3 * q, 'stroke-linejoin': 'round' }, g);
  const lines = [0, 1, 2].map(() => el('polyline', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }, g));
  const edges = [0, 1].map(() => el('line', { stroke: COLOR.b, 'stroke-width': 2.5, style: 'cursor: ew-resize' }, g));
  P.frame();
  const ghostLab = halo(el('text', { 'font-size': 14 * Kg, fill: '#6b6b6b', 'text-anchor': 'start' }));
  ghostLab.textContent = `${T0} K`;
  const labs = ['P', 'avg', 'rms'].map(s => halo(sym(el, sub('v', s), { 'font-size': 18 * Kg, fill: COLOR.ink })));
  const grips = [0, 1].map(i => {
    const c = el('circle', { r: 9 * q, fill: '#ffffff', stroke: COLOR.b, 'stroke-width': 3, style: 'cursor: ew-resize' });
    drag.graphs(c, X => setSlider($(i ? 'v2' : 'v1'), P.vx(X)));
    drag.graphs(edges[i], X => setSlider($(i ? 'v2' : 'v1'), P.vx(X)));
    return c;
  });
  const glabs = [1, 2].map(i => halo(sym(el, sub('v', i), { 'font-size': 18 * Kg, 'font-weight': 700, fill: COLOR.b, 'text-anchor': 'middle' })));
  // 칠한 띠를 끌면 폭을 그대로 두고 옮긴다.
  let grab = null;
  band.addEventListener('pointerdown', () => { grab = null; });
  drag.graphs(band, X => {
    const v = P.vx(X);
    if (!grab) grab = { v, a: v1(), b: v2() };
    const d = clamp(v - grab.v, -grab.a, vmax - grab.b);
    setSlider($('v1'), grab.a + d); setSlider($('v2'), grab.b + d);
  });
  G = { P, band, bars, ghost, curve, lines, edges, ghostLab, labs, grips, glabs, Kg, q };
  draw();
}

function draw() {
  if (!S || !G) return;
  const g = gas(), M = g.M, Tk = T(), { P, Kg, q } = G, { vmax } = AX, a = v1(), b = v2();
  mol.draw();
  S.th.set(Tk);
  // 상자 속 분자 가운데 구간 [v1, v2]에 든 것을 주황으로 칠하고 센다.
  const sp = vel.map(speed);
  let count = 0;
  sp.forEach((s, i) => {
    const on = s >= a && s <= b;
    if (on) count++;
    if (hot[i] !== on) { hot[i] = on; mol.dots[i]?.setAttribute('fill', on ? 'url(#molhot)' : 'url(#mol)'); }
  });
  // 막대그래프(높이 = 개수/(NΔv), 단위 10⁻³ s/m)
  const dv = vmax / BINS, cnt = new Array(BINS).fill(0);
  for (const s of sp) if (s < vmax) cnt[Math.floor(s / dv)]++;
  G.bars.forEach((r, i) => {
    const y = P.gy(1e3 * cnt[i] / (N * dv));
    r.setAttribute('x', P.gx(i * dv).toFixed(1)); r.setAttribute('width', (P.gx(dv) - P.gx(0)).toFixed(1));
    r.setAttribute('y', y.toFixed(1)); r.setAttribute('height', Math.max(0, P.B - y).toFixed(1));
  });
  const line = (Tt, n = 240) => Array.from({ length: n + 1 }, (_, i) => { const v = vmax * i / n; return `${P.gx(v).toFixed(1)},${P.gy(1e3 * maxwell(v, Tt, M)).toFixed(1)}`; }).join(' ');
  G.curve.setAttribute('points', line(Tk));
  G.ghost.setAttribute('points', line(T0));
  G.ghost.style.display = G.ghostLab.style.display = Tk === T0 ? 'none' : '';
  // 칠한 띠(곡선 아래 v1–v2)
  const pts = [`M${P.gx(a).toFixed(1)},${P.B}`];
  for (let i = 0; i <= 80; i++) { const v = a + (b - a) * i / 80; pts.push(`L${P.gx(v).toFixed(1)},${P.gy(1e3 * maxwell(v, Tk, M)).toFixed(1)}`); }
  pts.push(`L${P.gx(b).toFixed(1)},${P.B} Z`);
  G.band.setAttribute('d', pts.join(' '));
  [a, b].forEach((v, i) => {
    const X = P.gx(v);
    G.edges[i].setAttribute('x1', X.toFixed(1)); G.edges[i].setAttribute('x2', X.toFixed(1));
    G.edges[i].setAttribute('y1', P.T); G.edges[i].setAttribute('y2', P.B);
    G.grips[i].setAttribute('cx', X.toFixed(1)); G.grips[i].setAttribute('cy', (P.B - 14 * q).toFixed(1));
    // v_1 이름은 선 왼쪽, v_2는 오른쪽에 단다. 칸 끝에 닿으면 반대쪽으로 넘기고, 둘이 가까울 때 겹치지 않게 v_2를 조금 높이 단다.
    const side = i ? (X > P.R - 34 * q ? -1 : 1) : (X < P.L + 34 * q ? 1 : -1);
    G.glabs[i].setAttribute('x', (X + side * 15 * q).toFixed(1)); G.glabs[i].setAttribute('y', (P.B - (i ? 56 : 34) * q).toFixed(1));
    G.glabs[i].setAttribute('text-anchor', side > 0 ? 'start' : 'end');
  });
  // 세 속력의 세로 점선. 봉우리 위 한 줄에 이름을 나란히 달고 점선을 그 이름까지 꺾어 잇는다. 낮은 온도에서도 v_P 이름이 칸 왼쪽 테두리에 걸리지 않게 한다.
  const sv = [vprob(Tk, M), vavg(Tk, M), vrms(Tk, M)], top = P.gy(1e3 * maxwell(sv[0], Tk, M)), row = Math.max(P.T + 22 * Kg, top - 30 * Kg);
  const gap = 40 * Kg, mid = Math.max(P.gx(sv[1]), P.L + gap + 16 * Kg);
  sv.forEach((v, i) => {
    const X = P.gx(v), lx = mid + (i - 1) * gap;
    G.lines[i].setAttribute('points', `${X.toFixed(1)},${P.B} ${X.toFixed(1)},${(top - 6 * Kg).toFixed(1)} ${lx.toFixed(1)},${(row + 5 * Kg).toFixed(1)}`);
    const l = G.labs[i];
    l.setAttribute('text-anchor', 'middle'); l.setAttribute('x', lx.toFixed(1)); l.setAttribute('y', (row - 1).toFixed(1));
  });
  // 겹침 검사. 글자 상자가 2 px 넘게 서로 들어가면 겹친 것으로 본다.
  const hit = (e, o) => { const A = e.getBBox(), B = o.getBBox(); return A.width > 0 && B.width > 0 && Math.min(A.x + A.width, B.x + B.width) - Math.max(A.x, B.x) > 2 && Math.min(A.y + A.height, B.y + B.height) - Math.max(A.y, B.y) > 2; };
  // v_1 이름 왼쪽에 세 속력 점선이 지나면 선 오른쪽으로 넘긴다(v_2 선과 칸 끝이 막지 않을 때).
  {
    const X = P.gx(a), w = G.glabs[0].getBBox().width, Xb = P.gx(b);
    const crossL = sv.some(v => P.gx(v) < X - 4 * q && P.gx(v) > X - 15 * q - w - 4 * q);
    const roomR = X + 15 * q + w + 6 * q < Math.min(P.R, Xb - 4 * q) && !sv.some(v => P.gx(v) > X + 4 * q && P.gx(v) < X + 15 * q + w + 4 * q);
    if (G.glabs[0].getAttribute('text-anchor') === 'end' && crossL && roomR) { G.glabs[0].setAttribute('x', (X + 15 * q).toFixed(1)); G.glabs[0].setAttribute('text-anchor', 'start'); }
    // 두 이름이 겹치면 v_2를 v_1 위로 올린다.
    if (hit(G.glabs[0], G.glabs[1])) {
      const b1 = G.glabs[0].getBBox(), b2 = G.glabs[1].getBBox();
      G.glabs[1].setAttribute('y', (+G.glabs[1].getAttribute('y') - (b2.y + b2.height - b1.y + 2)).toFixed(1));
    }
  }
  // 처음 온도 곡선 이름. 봉우리 오른쪽 기본 자리가 세 속력 이름에 걸리면 곡선을 따라 다른 자리를 찾는다.
  if (G.ghost.style.display !== 'none') {
    const vp0 = vprob(T0, M), gl = G.ghostLab;
    for (const [f, side] of [[1.2, 1], [1.6, 1], [2.1, 1], [0.6, -1]]) {
      const v = f * vp0;
      gl.setAttribute('text-anchor', side > 0 ? 'start' : 'end');
      gl.setAttribute('x', (P.gx(v) + side * 6 * q).toFixed(1)); gl.setAttribute('y', (P.gy(1e3 * maxwell(v, T0, M)) - 6 * q).toFixed(1));
      if (!G.labs.some(l => hit(gl, l)) && !G.glabs.some(l => hit(gl, l))) break;
    }
  }
  const f = frac(a, b, Tk, M);
  $('fval').innerHTML = tex(`\\textcolor{#840025}{\\int_{v_1}^{v_2} P(v)\\,dv = ${fmt(f, 3)}}`);
  $('cval').innerHTML = `상자 속 분자 ${tex(`${count}/${N} = ${fmt(count / N, 3)}`)}`;
  $('Tval').innerHTML = tex(`${Tk}\\ \\mathrm{K}`);
  $('v1val').innerHTML = tex(`${a}\\ \\mathrm{m/s}`);
  $('v2val').innerHTML = tex(`${b}\\ \\mathrm{m/s}`);
}

function reset() { seed++; newMolecules(); draw(); }
clock({
  step(dt) { mol?.step(Math.max(0, dt) * SLOW, L); mol?.draw(); return true; },
  reset,
});
$('T').addEventListener('input', () => { rescale(); draw(); });
// 기체를 바꾸면 분자 속도와 축, 구간 경계를 같은 비율로 바꾼다.
$('gas').addEventListener('input', () => {
  const old = AX.vmax;
  rescale(); AX = axes(gas());
  const r = AX.vmax / old, a = v1() * r, b = v2() * r;
  for (const id of ['v1', 'v2']) { $(id).max = AX.vmax; $(id).step = AX.vmax / 100; }
  $('v1').value = Math.round(a / (AX.vmax / 100)) * (AX.vmax / 100); $('v2').value = Math.round(b / (AX.vmax / 100)) * (AX.vmax / 100);
  buildGraph(); draw();
});
$('v1').addEventListener('input', () => { if (v1() > v2()) $('v2').value = v1(); draw(); });
$('v2').addEventListener('input', () => { if (v2() < v1()) $('v1').value = v2(); draw(); });
draw();
