// 19장 "분자 속력 분포" 시뮬레이션(공용 틀 core/simshell.js). 학생이 알아내는 것 하나
//   "분자끼리 부딪치면 속력이 퍼져서, 처음에 어떻게 시작했든 맥스웰 속력 분포 P(v) (19.6.1)가 된다."
// 정육면체 상자에 분자 400개가 있다. 처음에는 모든 분자가 같은 속력(또는 빠른 절반과 느린 절반)이고 방향만 고르다.
// 분자는 벽과 탄성 충돌하고, "분자끼리 충돌"을 켜면 단단한 공처럼 서로 탄성 충돌한다(3차원, gasmd.js). 충돌에서 두 분자의
// 운동 에너지 합은 그대로라서 (v²)avg와 v_rms는 변하지 않고, 처음 속력은 v_rms = √(3RT/M) (19.6.8)이 되게 정한다.
// 분자 크기는 충돌이 화면에서 보이도록 크게 그렸다. 그래서 상자 크기와 시간은 실제 값이 아니고, 시간은 분자 하나당 충돌 횟수로 센다.
// 위 그래프는 맥스웰 속력 분포 P(v) (19.6.1, 진한 빨강)와 상자 속 400개 속력의 막대그래프다. 막대 높이는 개수/(400Δv)라서
// 막대 넓이의 합이 1이고 곡선과 같은 눈금으로 견줄 수 있다. 세로 점선은 v_P (19.6.9), v_avg (19.6.5), v_rms (19.6.8)이다.
// v_1에서 v_2까지 곡선 아래를 주황으로 칠하고 그 넓이 ∫P(v)dv (19.6.3)를 읽기 카드에 쓴다. 상자에서는 속력이 그 구간에 든 분자를
// 주황으로 칠하고 센다. 아래 그래프는 그 비율을 분자 하나당 충돌 횟수에 따라 찍은 것이고 넓이 ∫P(v)dv를 점선으로 겹친다.
// 그래프의 두 경계선(아래 손잡이)이나 칠한 띠를 끌어 구간을 옮기고, 온도계 기둥 끝을 끌어 T를 바꾼다(slider와 같다).
// T를 바꾸면 모든 분자 속도에 √(T_new/T_old)를, 기체를 바꾸면 √(M_old/M_new)를 곱한다(방향은 그대로). ↺는 처음 상태로 돌린다.
import { GASES, maxwell, frac, vavg, vprob, vrms, rng } from './kinetic.js';
import { makeGas, place, sameSpeed, scaleVel, step, speedOf } from './gasmd.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { paints, cube, cubeBack, cubeFront, thermometer, dragger, setSlider, plotFrame, qname, sub, halo, sym, clamp, SERIF } from './scenery.js';

const N = 400, RAD = 0.02, T_LO = 80, T_HI = 1000, BINS = 25, C_END = 15, VIS = 0.8 / 517;   // 517 m/s가 화면에서 1초에 상자 0.8개
const $ = id => document.getElementById(id);
const T = () => Number($('T').value), gas = () => GASES.find(g => g.key === $('gas').value);
const v1 = () => Number($('v1').value), v2 = () => Number($('v2').value);
let g = null, Tnow = T(), Mnow = gas().M, hot = [], series = [];
let S = null, G = null, Gk = null, AX = axes(gas());
const drag = { scene: dragger($('scene')), graphs: dragger($('graphs')) };
const perMol = () => 2 * g.collisions / N;   // 분자 하나당 충돌 횟수

// 기체마다 고정한 축 끝. vmax는 1000 K의 v_P의 2.5배 이상, ymax(10⁻³ s/m)는 80 K 봉우리의 1.3배 이상인 깔끔한 값.
function axes(gs) {
  const up = x => { const e = 10 ** Math.floor(Math.log10(x)); for (const d of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= x * (1 - 1e-9)) return +(d * e).toPrecision(6); };
  return { vmax: up(2.5 * vprob(T_HI, gs.M)), ymax: up(1.3e3 * maxwell(vprob(T_LO, gs.M), T_LO, gs.M)) };
}

// 처음 상태. 자리는 씨앗 고정, 속력은 모두 v_rms이거나 √1.5 v_rms와 √0.5 v_rms 반반(어느 쪽이든 (v²)avg = v_rms²).
function newGas() {
  const rand = rng(9), vr = vrms(T(), gas().M);
  g = makeGas({ N, L: [1, 1, 1], r: RAD });
  place(g, rand);
  sameSpeed(g, vr, rand);
  if ($('start').value === 'two') for (let i = 0; i < N; i++) for (let a = 0; a < 3; a++) g.v[3 * i + a] *= Math.sqrt(i % 2 ? 0.5 : 1.5);
  Tnow = T(); Mnow = gas().M; hot = []; series = [[0, inBand()]];
  S?.redots();
}
function inBand() { let c = 0; for (let i = 0; i < N; i++) { const s = speedOf(g, i); if (s >= v1() && s <= v2()) c++; } return c / N; }
newGas();

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.75 * w) / 240, 1, 1.8), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const CARD = 136, thx = 24 + 12 * q, xL = thx + 50 * q, bot = 16 * q;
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
  S = { el, th, C, Sz, molLayer, dots: [] };
  S.redots = () => { S.molLayer.replaceChildren(); S.dots = Array.from({ length: N }, () => el('circle', { fill: 'url(#mol)' }, S.molLayer)); hot = []; };
  S.redots();
  draw();
});

stage($('graphs'), k => { Gk = k; buildGraph(); });

// 그래프 두 칸. 축이 기체마다 달라서 기체를 바꾸면 다시 짓는다.
function buildGraph() {
  if (!Gk) return;
  Gk.root?.remove();
  const root = Gk.el('g'), k = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = k;
  Gk.root = root;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.35), q = Math.sqrt(Kg), { vmax, ymax } = AX, h1 = Math.round(0.62 * h);
  const P = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [0, vmax], yr: [0, ymax], K: Kg,
    xname: qname('v', 'm/s'),
    yname: `${qname('P')}(<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">v</tspan>) (10<tspan baseline-shift="super" font-size="0.72em">−3</tspan> s/m)`,
    color: COLOR.c });
  const gP = P.g;
  const bars = Array.from({ length: BINS }, () => el('rect', { fill: '#56B4E9', 'fill-opacity': 0.75, stroke: COLOR.ink, 'stroke-width': 0.8 }, gP));
  // 구간 띠는 주황 빗금(채움 전용 색을 불투명하게, 틈은 비움)이라 아래 막대 색과 섞이지 않는다.
  el('defs').innerHTML = `<pattern id="band19" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3.2" height="7" fill="#E69F00"/></pattern>`;
  const band = el('path', { fill: 'url(#band19)', stroke: COLOR.ink, 'stroke-width': 0.8, style: 'cursor: grab' }, gP);
  const curve = el('polyline', { fill: 'none', stroke: COLOR.c, 'stroke-width': 3 * q, 'stroke-linejoin': 'round' }, gP);
  const lines = [0, 1, 2].map(() => el('polyline', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.3, 'stroke-dasharray': '4 3' }, gP));
  const edges = [0, 1].map(() => el('line', { stroke: COLOR.b, 'stroke-width': 2.5, style: 'cursor: ew-resize' }, gP));
  P.frame();
  const labs = ['P', 'avg', 'rms'].map(s => halo(sym(el, sub('v', s), { 'font-size': 18 * Kg, fill: COLOR.ink })));
  const grips = [0, 1].map(i => {
    const c = el('circle', { r: 9 * q, fill: '#ffffff', stroke: COLOR.b, 'stroke-width': 3, style: 'cursor: ew-resize' });
    drag.graphs(c, X => setSlider($(i ? 'v2' : 'v1'), P.vx(X)));
    drag.graphs(edges[i], X => setSlider($(i ? 'v2' : 'v1'), P.vx(X)));
    return c;
  });
  const glabs = [1, 2].map(i => halo(sym(el, sub('v', i), { 'font-size': 18 * Kg, 'font-weight': 700, fill: COLOR.b, 'text-anchor': 'middle' })));
  let grab = null;
  band.addEventListener('pointerdown', () => { grab = null; });
  drag.graphs(band, X => {
    const v = P.vx(X);
    if (!grab) grab = { v, a: v1(), b: v2() };
    const d = clamp(v - grab.v, -grab.a, vmax - grab.b);
    setSlider($('v1'), grab.a + d); setSlider($('v2'), grab.b + d);
  });
  // 아래 칸. 구간 [v1, v2]에 든 분자 비율과 충돌 횟수
  const Q = plotFrame(k, { x: 0, y: h1 + 4, w, h: h - h1 - 4, xr: [0, C_END], yr: [0, 1], K: Kg, xticks: [0, 5, 10, 15], yticks: [0, 0.5, 1],
    xname: '분자 하나당 충돌 횟수', yname: `${qname('v')}<tspan font-size="0.8em" baseline-shift="sub">1</tspan>–${qname('v')}<tspan font-size="0.8em" baseline-shift="sub">2</tspan> 구간 분자 비율`, color: COLOR.b });
  const ref = el('line', { x1: Q.L, x2: Q.R, stroke: COLOR.ink, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }, Q.g);
  const trace = el('polyline', { fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, Q.g);
  const tdot = el('circle', { r: 4.5 * q, fill: COLOR.b }, Q.g);
  Q.frame();
  const refLab = halo(el('text', { 'font-size': 14 * Kg, fill: '#333333', 'text-anchor': 'end' }));
  refLab.innerHTML = `∫${qname('P')}(<tspan font-style="italic" font-family="${SERIF}">v</tspan>)<tspan font-style="italic" font-family="${SERIF}">dv</tspan>`;
  G = { P, Q, band, bars, curve, lines, edges, labs, grips, glabs, ref, refLab, trace, tdot, Kg, q };
  draw();
}

function draw() {
  if (!S || !G) return;
  const gs = gas(), M = gs.M, Tk = T(), { P, Q, Kg, q } = G, { vmax } = AX, a = v1(), b = v2(), C = S.C;
  // 분자. 속력이 [v1, v2]에 들면 주황.
  const sp = [];
  let count = 0;
  for (let i = 0; i < N; i++) {
    const z = g.x[3 * i + 2], [X, Y] = C.P(g.x[3 * i], g.x[3 * i + 1], z), d = S.dots[i], s = speedOf(g, i);
    d.setAttribute('cx', X.toFixed(1)); d.setAttribute('cy', Y.toFixed(1)); d.setAttribute('r', (RAD * S.Sz * (0.85 + 0.3 * z)).toFixed(2));
    sp.push(s);
    const on = s >= a && s <= b;
    if (on) count++;
    if (hot[i] !== on) { hot[i] = on; d.setAttribute('fill', on ? 'url(#molhot)' : 'url(#mol)'); }
  }
  S.th.set(Tk);
  // 막대그래프(높이 = 개수/(NΔv), 단위 10⁻³ s/m)
  const dv = vmax / BINS, cnt = new Array(BINS).fill(0);
  for (const s of sp) if (s < vmax) cnt[Math.floor(s / dv)]++;
  G.bars.forEach((r, i) => {
    const y = P.gy(1e3 * cnt[i] / (N * dv));
    r.setAttribute('x', P.gx(i * dv).toFixed(1)); r.setAttribute('width', (P.gx(dv) - P.gx(0)).toFixed(1));
    r.setAttribute('y', Math.max(P.T - 2, y).toFixed(1)); r.setAttribute('height', Math.max(0, P.B - Math.max(P.T - 2, y)).toFixed(1));
    r.style.display = cnt[i] ? '' : 'none';
  });
  G.curve.setAttribute('points', Array.from({ length: 241 }, (_, i) => { const v = vmax * i / 240; return `${P.gx(v).toFixed(1)},${P.gy(1e3 * maxwell(v, Tk, M)).toFixed(1)}`; }).join(' '));
  const pts = [`M${P.gx(a).toFixed(1)},${P.B}`];
  for (let i = 0; i <= 80; i++) { const v = a + (b - a) * i / 80; pts.push(`L${P.gx(v).toFixed(1)},${P.gy(1e3 * maxwell(v, Tk, M)).toFixed(1)}`); }
  pts.push(`L${P.gx(b).toFixed(1)},${P.B} Z`);
  G.band.setAttribute('d', pts.join(' '));
  [a, b].forEach((v, i) => {
    const X = P.gx(v);
    G.edges[i].setAttribute('x1', X.toFixed(1)); G.edges[i].setAttribute('x2', X.toFixed(1));
    G.edges[i].setAttribute('y1', P.T); G.edges[i].setAttribute('y2', P.B);
    G.grips[i].setAttribute('cx', X.toFixed(1)); G.grips[i].setAttribute('cy', (P.B - 14 * q).toFixed(1));
    const side = i ? (X > P.R - 34 * q ? -1 : 1) : (X < P.L + 34 * q ? 1 : -1);
    G.glabs[i].setAttribute('x', (X + side * 15 * q).toFixed(1)); G.glabs[i].setAttribute('y', (P.B - (i ? 56 : 34) * q).toFixed(1));
    G.glabs[i].setAttribute('text-anchor', side > 0 ? 'start' : 'end');
  });
  // 세 속력의 세로 점선. 봉우리 위 한 줄에 이름을 나란히 달고 점선을 그 이름까지 꺾어 잇는다.
  const sv = [vprob(Tk, M), vavg(Tk, M), vrms(Tk, M)], top = P.gy(1e3 * maxwell(sv[0], Tk, M)), row = Math.max(P.T + 22 * Kg, top - 30 * Kg);
  const gap = 40 * Kg, mid = Math.max(P.gx(sv[1]), P.L + gap + 16 * Kg);
  sv.forEach((v, i) => {
    const X = P.gx(v), lx = mid + (i - 1) * gap;
    G.lines[i].setAttribute('points', `${X.toFixed(1)},${P.B} ${X.toFixed(1)},${(top - 6 * Kg).toFixed(1)} ${lx.toFixed(1)},${(row + 5 * Kg).toFixed(1)}`);
    const l = G.labs[i];
    l.setAttribute('text-anchor', 'middle'); l.setAttribute('x', lx.toFixed(1)); l.setAttribute('y', (row - 1).toFixed(1));
  });
  const hit = (e, o) => { const A = e.getBBox(), B = o.getBBox(); return A.width > 0 && B.width > 0 && Math.min(A.x + A.width, B.x + B.width) - Math.max(A.x, B.x) > 2 && Math.min(A.y + A.height, B.y + B.height) - Math.max(A.y, B.y) > 2; };
  {
    // v_1 이름 왼쪽에 세 속력 점선이 지나면 선 오른쪽으로 넘긴다. 두 이름이 겹치면 v_2를 v_1 위로 올린다.
    const X = P.gx(a), wl = G.glabs[0].getBBox().width, Xb = P.gx(b);
    const crossL = sv.some(v => P.gx(v) < X - 4 * q && P.gx(v) > X - 15 * q - wl - 4 * q);
    const roomR = X + 15 * q + wl + 6 * q < Math.min(P.R, Xb - 4 * q) && !sv.some(v => P.gx(v) > X + 4 * q && P.gx(v) < X + 15 * q + wl + 4 * q);
    if (G.glabs[0].getAttribute('text-anchor') === 'end' && crossL && roomR) { G.glabs[0].setAttribute('x', (X + 15 * q).toFixed(1)); G.glabs[0].setAttribute('text-anchor', 'start'); }
    if (hit(G.glabs[0], G.glabs[1])) {
      const b1 = G.glabs[0].getBBox(), b2 = G.glabs[1].getBBox();
      G.glabs[1].setAttribute('y', (+G.glabs[1].getAttribute('y') - (b2.y + b2.height - b1.y + 2)).toFixed(1));
    }
  }
  // 아래 칸
  const f = frac(a, b, Tk, M);
  G.ref.setAttribute('y1', Q.gy(f).toFixed(1)); G.ref.setAttribute('y2', Q.gy(f).toFixed(1));
  G.refLab.setAttribute('x', (Q.R - 8 * Kg).toFixed(1));
  G.refLab.setAttribute('y', (f > 0.75 ? Q.gy(f) + 19 * Kg : Q.gy(f) - 7 * Kg).toFixed(1));
  G.trace.setAttribute('points', series.map(([c, v]) => `${Q.gx(Math.min(c, C_END)).toFixed(1)},${Q.gy(v).toFixed(1)}`).join(' '));
  const [cl, vl] = series[series.length - 1];
  G.tdot.setAttribute('cx', Q.gx(Math.min(cl, C_END)).toFixed(1)); G.tdot.setAttribute('cy', Q.gy(vl).toFixed(1));
  $('fval').innerHTML = tex(`\\textcolor{#840025}{\\int_{v_1}^{v_2} P(v)\\,dv = ${fmt(f, 3)}}`);
  $('cval').innerHTML = `상자 속 분자 ${tex(`${count}/${N} = ${fmt(count / N, 3)}`)}`;
  $('nval').innerHTML = `분자 하나당 충돌 ${tex(fmt(perMol(), 1))}번`;
  $('Tval').innerHTML = tex(`${Tk}\\ \\mathrm{K}`);
  $('v1val').innerHTML = tex(`${a}\\ \\mathrm{m/s}`);
  $('v2val').innerHTML = tex(`${b}\\ \\mathrm{m/s}`);
}

// ↺는 설정(T, 기체, 처음 속력, 충돌, 구간 v_1·v_2)을 처음 값으로 돌리고 분자를 새로 놓는다.
function reset() {
  $('T').value = 300; $('start').value = 'same'; $('coll').checked = true;
  if ($('gas').value !== 'N2') { $('gas').value = 'N2'; AX = axes(gas()); for (const id of ['v1', 'v2']) { $(id).max = AX.vmax; $(id).step = AX.vmax / 100; } buildGraph(); }
  $('v1').value = 600; $('v2').value = 900;
  newGas(); draw();
}
clock({
  step(dt) {
    step(g, dt * VIS, { collide: $('coll').checked });
    const c = perMol();
    if (c > series[series.length - 1][0] + 0.02) series.push([c, inBand()]);
    draw();
    return c < C_END;
  },
  reset,
  ended: () => perMol() >= C_END,
});
// 구간을 옮기면 아래 칸은 지금 비율에서 새로 시작한다.
const bandMoved = () => { series = [[perMol(), inBand()]]; draw(); };
$('T').addEventListener('input', () => { scaleVel(g, Math.sqrt(T() / Tnow)); Tnow = T(); bandMoved(); });
$('start').addEventListener('input', () => { newGas(); draw(); });
$('gas').addEventListener('input', () => {
  const old = AX.vmax;
  scaleVel(g, Math.sqrt(Mnow / gas().M)); Mnow = gas().M; AX = axes(gas());
  const r = AX.vmax / old, a = v1() * r, b = v2() * r;
  for (const id of ['v1', 'v2']) { $(id).max = AX.vmax; $(id).step = AX.vmax / 100; }
  $('v1').value = Math.round(a / (AX.vmax / 100)) * (AX.vmax / 100); $('v2').value = Math.round(b / (AX.vmax / 100)) * (AX.vmax / 100);
  buildGraph(); bandMoved();
});
$('v1').addEventListener('input', () => { if (v1() > v2()) $('v2').value = v1(); bandMoved(); });
$('v2').addEventListener('input', () => { if (v2() < v1()) $('v1').value = v2(); bandMoved(); });
draw();
