// 19장 "단열 팽창" 시뮬레이션(공용 틀 core/simshell.js). 학생이 알아내는 것 하나
//   "열 출입 없이 팽창하면 기체가 피스톤에 일을 하느라 식고, 상태는 단열선 pV^γ = 일정 (19.9.1)을 따른다.
//    열 저장체와 닿은 같은 기체를 같이 팽창시키면 열 Q가 들어와 온도가 그대로이고 등온선을 따른다."
// 두 실린더(단면 A = 0.100 m²)에 아르곤(단원자, M = 39.9 g/mol) 1.00 mol씩 들어 있고 처음 상태는 V_i = 0.0100 m³, T_i = 400 K다.
// 실린더마다 분자 2000개를 3차원으로 움직이고(gasmd.js) 그 가운데 150개를 그린다. 그린 150개는 서로 부딪치고 나머지 1850개는
// 벽과 피스톤에 부딪치며 분자끼리의 충돌은 실제 초당 2×10⁴번 꼴로 방향만 바꾸는 것으로 대신한다(scatter). 온도, 열, 일은 2000개 모두에서 잰다(분자 150개만으로 재면 등온 쪽 T가 360–420 K를 오갔다).
// 두 피스톤은 한 막대에 묶여 같은 부피가 된다.
//   왼쪽 단열 실린더. 벽은 거친 단열 벽이라 부딪친 분자의 속력은 그대로이고 방향만 바뀐다(Q = 0).
//   오른쪽 등온 실린더. 피스톤 말고 다섯 벽이 400 K 열 저장체와 닿아 있어 부딪친 분자를 400 K 맥스웰 분포로 다시 내보낸다.
//   피스톤은 움직이는 벽이다. 올라가는 피스톤(속도 u)에 부딪친 분자는 v_y′ = 2u − v_y로 느려지고 그만큼 기체가 피스톤에 일을 한다.
// 온도는 분자 운동에서 잰다. T = M(v²)avg/(3R) (19.3.5를 T에 대해 푼 것). 압력은 p = nRT/V (19.2.1)로 그 T에서 낸다.
// 등온 실린더의 T는 남은 출렁임을 줄이려고 최근 1 s(화면 시간) 평균을 쓴다.
// 재생하면 막대가 부피 0.0100 m³에서 0.0300 m³까지 천천히 올라간다(1배속 30 s). 막대 손잡이를 끌거나 slider로 부피를 고르면
// 피스톤이 재생 때와 같은 빠르기로 그 부피까지 움직인다. 처음보다 작게 하면 압축이다.
// 오른쪽 위는 p-V, 아래는 T-V 도표다. 분자 운동에서 잰 상태가 선을 긋고, 교재 식 단열선(19.9.2, 19.9.4)과 400 K 등온선을 점선으로 겹친다.
// 분자 크기는 충돌이 보이도록 크게 했고 시간은 느리게 돌린다(화면 1 s = 실제 2 ms). 피스톤이 분자보다 아주 느려야
// 교재의 느린 과정에 가까워진다(실제 피스톤 속력 3.3 m/s, 아르곤 400 K의 v_rms 500 m/s).
import { R, KINDS, adiabatic, isotherm, rng, vrms } from './kinetic.js';
import { makeGas, place, maxwellVel, isotropize, step, sumV2, scatter } from './gasmd.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, dragger, setSlider, plotFrame, qname, halo, sym, clamp, SERIF } from './scenery.js';

const n = 1, Ti = 400, Vi = 0.01, V_MIN = 0.007, V_MAX = 0.03, AREA = 0.1, SIDE = Math.sqrt(AREA), M = 39.9e-3;
const N = 150, NH = 1850, NU = 2e4, NT = N + NH, RAD = 0.004, SLOW = 2e-3, U_AUTO = (V_MAX - Vi) / AREA / (30 * SLOW), U_HAND = U_AUTO, AVG = 1;
const kind = KINDS.mono, gam = kind.Cp / kind.CV;
const $ = id => document.getElementById(id);
let ad = null, iso = null, adH = null, isoH = null, Q = 0, W = [0, 0], mode = 'auto', target = V_MAX, tS = 0, isoHist = [], trace = [];
let S = null, G = null;
const drag = { scene: dragger($('scene')), graphs: dragger($('graphs')) };
const V = () => ad.L[1] * AREA;
const Tkin = (g, gh) => M * (sumV2(g) + sumV2(gh)) / (3 * R * NT);
const Tad = () => Tkin(ad, adH);
const Tiso = () => isoHist.length ? isoHist.reduce((s, h) => s + h[1], 0) / isoHist.length : Tkin(iso, isoH);
const pOf = T => n * R * T / V();   // Pa

function newGases() {
  const make = (seed, Nm = N) => {
    const rand = rng(seed), g = makeGas({ N: Nm, L: [SIDE, Vi / AREA, SIDE], r: RAD, inset: false });
    place(g, rand); maxwellVel(g, 1, rand); isotropize(g, vrms(Ti, M));
    return g;
  };
  ad = make(21); iso = make(21); adH = make(121, NH); isoH = make(121, NH);
  Q = 0; W = [0, 0]; tS = 0; isoHist = []; trace = [[Vi, Ti, Ti]];
  S?.redots();
}
newGases();

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.75 * w) / 240, 1, 1.8), q = Math.sqrt(K);
  paints(el);
  el('defs').innerHTML += `<linearGradient id="hotblock" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a27a"/><stop offset="1" stop-color="#b8582c"/></linearGradient>
    <linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9c1c8"/><stop offset="0.5" stop-color="#eef1f3"/><stop offset="1" stop-color="#a7b0b8"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const CARD = 132;
  const tw = 12 * q, hs = 30 * q, tb = 12 * q, tp = 14 * q, rod = 26 * q, barH = 10 * q, gap = 92 * q, mR = 104 * q, mL = 20;
  const standTop = h - 8 - hs, floorY = standTop - tb;
  const sc = Math.max(120, Math.min((floorY - CARD - 10 - tp - rod - barH) / (V_MAX / AREA), (w - mL - mR - gap - 4 * tw) / (2 * SIDE)));   // px/m
  const Wc = SIDE * sc, x1 = mL + tw + Math.max(0, (w - mL - mR - gap - 4 * tw - 2 * Wc) / 2), x2 = x1 + Wc + 2 * tw + gap;
  const cyl = (left, hot) => {
    const g = el('g'), Wo = Wc + 2 * tw, top = floorY - (V_MAX / AREA) * sc - tp - 6 * q;
    if (hot) {
      el('rect', { x: left - tw - 24 * q, y: standTop, width: Wo + 48 * q, height: hs, rx: 3, fill: 'url(#hotblock)', stroke: '#6e2f12', 'stroke-width': 1.5 }, g);
      halo(el('text', { x: left + Wc / 2, y: standTop + hs / 2 + 5 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#3b1a0a' }, g), 4).textContent = '열 저장체 400 K';
      el('rect', { x: left - tw, y: floorY, width: Wo, height: tb, fill: 'url(#metal)', stroke: '#5b646c', 'stroke-width': 1.3 }, g);
      for (const s of [-1, 1]) el('rect', { x: s < 0 ? left - tw : left + Wc, y: top, width: tw, height: floorY - top, fill: 'url(#metal)', stroke: '#5b646c', 'stroke-width': 1.3 }, g);
    } else {
      el('rect', { x: left - tw - 24 * q, y: standTop, width: Wo + 48 * q, height: hs, fill: 'url(#hatch)', stroke: '#8d826f', 'stroke-width': 1.5 }, g);
      halo(el('text', { x: left + Wc / 2, y: standTop + hs / 2 + 5 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#4a4033' }, g), 4).innerHTML = `단열, <tspan font-style="italic" font-family="${SERIF}" font-size="1.12em">Q</tspan> = 0`;
      el('rect', { x: left - tw, y: floorY, width: Wo, height: tb, fill: 'url(#hatch)', stroke: '#6f6655', 'stroke-width': 1.5 }, g);
      for (const s of [-1, 1]) el('rect', { x: s < 0 ? left - tw : left + Wc, y: top, width: tw, height: floorY - top, fill: 'url(#hatch)', stroke: '#6f6655', 'stroke-width': 1.5 }, g);
    }
    const gasR = el('rect', { x: left, width: Wc, fill: '#e3edf7' });
    const layer = el('g');
    const piston = el('g');
    el('rect', { x: left, y: 0, width: Wc, height: tp, fill: 'url(#steel)', stroke: '#59636c', 'stroke-width': 1.5 }, piston);
    el('rect', { x: left + Wc / 2 - 4 * q, y: -rod, width: 8 * q, height: rod, fill: 'url(#steel)', stroke: '#59636c', 'stroke-width': 1 }, piston);
    return { left, gasR, layer, piston, dots: [] };
  };
  const cA = cyl(x1, false), cI = cyl(x2, true);
  // 두 피스톤을 묶는 막대와 손잡이
  const bar = el('g', { style: 'cursor: ns-resize' });
  el('rect', { x: x1 + Wc / 2 - 10 * q, y: -barH, width: x2 - x1 + 20 * q, height: barH, rx: barH / 2, fill: 'url(#steel)', stroke: '#4a535b', 'stroke-width': 1.3 }, bar);
  const gx = (x1 + x2 + Wc) / 2;
  el('rect', { x: gx - 22 * q, y: -barH - 8 * q, width: 44 * q, height: barH + 16 * q, rx: 7 * q, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2 }, bar);
  for (const d of [-8, 0, 8]) el('line', { x1: gx + d * q, x2: gx + d * q, y1: -barH - 3 * q, y2: 3 * q, stroke: COLOR.ink, 'stroke-width': 1.4 }, bar);
  // 열 Q 화살표와 이름(등온 실린더 오른쪽, 바닥 높이). 단열 쪽 Q = 0은 그 실린더 받침에 적는다
  const qArr = bigArrow(k, COLOR.b, { bw: 6 * K, hl: 12 * K, hw: 16 * K });
  const qx = x2 + Wc + tw + 16 * q;
  const qLab = halo(el('text', { x: qx + 2 * q, y: floorY - 34 * q, 'font-size': 15 * q, fill: COLOR.b }));
  S = { el, q, sc, Wc, floorY, standTop, tp, rod, barH, cA, cI, bar, qArr, qx, qLab };
  S.redots = () => {
    for (const [c, g] of [[cA, ad], [cI, iso]]) { c.layer.replaceChildren(); c.dots = Array.from({ length: g.N }, () => el('circle', { fill: 'url(#mol)' }, c.layer)); }
  };
  S.redots();
  let off = null;
  bar.addEventListener('pointerdown', () => { off = null; });
  drag.scene(bar, (X, Y) => {
    const yb = pistonY();
    if (off === null) off = yb - S.tp - S.rod - Y;
    setSlider($('V'), AREA * (S.floorY - (Y + off + S.tp + S.rod)) / S.sc);
  });
  draw();
});
const pistonY = () => S.floorY - S.sc * V() / AREA;   // 피스톤 아랫면 높이

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.3), q = Math.sqrt(Kg), h1 = Math.round(0.53 * h);
  const vx = [0, 0.01, 0.02, 0.03], f = (fn, a, b, m = 160) => (P => Array.from({ length: m + 1 }, (_, i) => { const v = a + (b - a) * i / m; return `${P.gx(v).toFixed(1)},${P.gy(fn(v)).toFixed(1)}`; }).join(' '));
  const P = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [0, 0.035], yr: [0, 700], xticks: vx, yticks: [0, 200, 400, 600], K: Kg, xname: qname('V', 'm³'), yname: qname('p', 'kPa') });
  const Tq = plotFrame(k, { x: 0, y: h1 + 4, w, h: h - h1 - 4, xr: [0, 0.035], yr: [0, 600], xticks: vx, yticks: [0, 200, 400, 600], K: Kg, xname: qname('V', 'm³'), yname: qname('T', 'K') });
  const adP = V => adiabatic({ n, Ti, Vi, kind, V }).p / 1000, adT = V => adiabatic({ n, Ti, Vi, kind, V }).T, isoP = V => isotherm(n, Ti, V) / 1000;
  const ref = (Pl, fn, color) => el('polyline', { points: f(fn, V_MIN, 0.035)(Pl), fill: 'none', stroke: color, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }, Pl.g);
  const refs = [ref(P, adP, COLOR.a), ref(P, isoP, COLOR.b), ref(Tq, adT, COLOR.a), ref(Tq, () => Ti, COLOR.b)];
  const refKey = el('g');   // 교재 식 점선과 그 범례는 체크로 켠다(처음에는 꺼 둔다)
  const line = (Pl, color) => el('polyline', { fill: 'none', stroke: color, 'stroke-width': 3 * q, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, Pl.g);
  const tr = { pA: line(P, COLOR.a), pI: line(P, COLOR.b), TA: line(Tq, COLOR.a), TI: line(Tq, COLOR.b) };
  const dots = [P, P, Tq, Tq].map((Pl, i) => el('circle', { r: 6 * q, fill: i % 2 ? COLOR.b : COLOR.a, stroke: '#ffffff', 'stroke-width': 2 }, Pl.g));
  P.frame(); Tq.frame();
  // 범례(위 칸 이름 줄 오른쪽). 굵은 선은 분자 운동에서 잰 상태, 점선은 교재 식(단열선 19.9.2·19.9.4, 등온선 19.2.6)이다.
  let lx = P.R;
  for (const [color, dash, html] of [[COLOR.b, false, '등온 실린더'], [COLOR.a, false, '단열 실린더'], [COLOR.ink, true, '교재 식']]) {
    const y = P.T - 0.65 * P.big, par = dash ? refKey : undefined, t = el('text', { x: 0, y, 'font-size': 13 * Kg, fill: '#333333' }, par); t.innerHTML = html;
    const wd = t.getBBox().width; lx -= wd; t.setAttribute('x', lx.toFixed(1));
    el('line', { x1: lx - 27 * Kg, x2: lx - 5 * Kg, y1: y - 5 * Kg, y2: y - 5 * Kg, stroke: color, 'stroke-width': dash ? 1.6 : 3, ...(dash ? { 'stroke-dasharray': '6 4' } : {}) }, par);
    lx -= 27 * Kg + 14 * Kg;
  }
  // 처음 상태 i
  for (const [Pl, y] of [[P, isoP(Vi)], [Tq, Ti]]) {
    el('circle', { cx: Pl.gx(Vi), cy: Pl.gy(y), r: 4.5 * q, fill: COLOR.ink });
    halo(sym(el, 'i', { x: Pl.gx(Vi) - 14 * q, y: Pl.gy(y) - 8 * q, 'font-size': 19 * Kg, fill: COLOR.ink }));
  }
  G = { P, Tq, tr, dots, refs, refKey };
  showRef();
  draw();
});

function draw() {
  if (!S || !G) return;
  const q = S.q, yb = pistonY(), v = V();
  for (const [c, g] of [[S.cA, ad], [S.cI, iso]]) {
    c.gasR.setAttribute('y', yb.toFixed(1)); c.gasR.setAttribute('height', (S.floorY - yb).toFixed(1));
    c.piston.setAttribute('transform', `translate(0,${(yb - S.tp).toFixed(1)})`);
    for (let i = 0; i < g.N; i++) {
      const d = c.dots[i], z = g.x[3 * i + 2] / SIDE;
      d.setAttribute('cx', (c.left + g.x[3 * i] * S.sc).toFixed(1)); d.setAttribute('cy', (S.floorY - g.x[3 * i + 1] * S.sc).toFixed(1));
      d.setAttribute('r', (Math.max(2.2, RAD * S.sc) * (0.85 + 0.3 * z)).toFixed(2));
    }
  }
  S.bar.setAttribute('transform', `translate(0,${(yb - S.tp - S.rod).toFixed(1)})`);
  // 열 Q. 지금까지 들어온 열(측정값)이 있으면 그 방향으로 화살표를 보인다(들어오면 위, 나가면 아래).
  const up = Q > 0, show = Math.abs(Q) > 50;
  S.qArr.g.style.display = show ? '' : 'none';
  if (show) S.qArr.set(S.qx, S.floorY + (up ? 6 : -30) * q, S.qx, S.floorY + (up ? -30 : 6) * q);
  S.qLab.innerHTML = `<tspan font-style="italic" font-family="${SERIF}" font-size="1.12em">Q</tspan> = ${Math.abs(Q) < 5 ? "0" : `${fmt(Q / 1000, 2)} kJ`}`;
  S.qLab.setAttribute('y', (S.floorY - 42 * q).toFixed(1));
  // 도표
  const { P, Tq, tr, dots } = G, line = (Pl, j) => trace.map(r => `${Pl.gx(r[0]).toFixed(1)},${Pl.gy(j === 3 ? r[1] : j === 4 ? r[2] : j === 1 ? n * R * r[1] / r[0] / 1000 : n * R * r[2] / r[0] / 1000).toFixed(1)}`).join(' ');
  tr.pA.setAttribute('points', line(P, 1)); tr.pI.setAttribute('points', line(P, 2));
  tr.TA.setAttribute('points', line(Tq, 3)); tr.TI.setAttribute('points', line(Tq, 4));
  const Ta = Tad(), Tb = Tiso();
  [[P, pOf(Ta) / 1000], [P, pOf(Tb) / 1000], [Tq, Ta], [Tq, Tb]].forEach(([Pl, y], i) => { dots[i].setAttribute('cx', Pl.gx(v).toFixed(1)); dots[i].setAttribute('cy', Pl.gy(clamp(y, 0, Pl === P ? 700 : 600)).toFixed(1)); });
  $('kval').innerHTML = `단열 ${tex(`\\textcolor{#840025}{pV^\\gamma = ${fmt(pOf(Ta) * v ** gam, 0)}\\ \\mathrm{Pa\\cdot m^5}}`)}`;
  $('Taval').innerHTML = `단열 ${tex(`T = ${fmt(Ta, 0)}\\ \\mathrm{K}`)}`;
  $('Tival').innerHTML = `등온 ${tex(`T = ${fmt(Tb, 0)}\\ \\mathrm{K}`)}`;
  $('Vval').innerHTML = tex(`${fmt(v, 4)}\\ \\mathrm{m^3}`);
}

function showRef() { if (G) for (const e of [...G.refs, G.refKey]) e.style.display = $('ref').checked ? '' : 'none'; }
function reset() { mode = 'auto'; target = V_MAX; newGases(); $('V').value = Vi; $('ref').checked = false; showRef(); draw(); }
$('ref').addEventListener('change', showRef);
const ck = clock({
  step(dt) {
    const real = dt * SLOW, H = ad.L[1], Ht = target / AREA, lim = mode === 'auto' ? U_AUTO : U_HAND;
    const u = real > 0 ? clamp((Ht - H) / real, -lim, lim) : 0;
    const a = step(ad, real, { collide: true, piston: u, rough: true });
    const b = step(iso, real, { collide: true, piston: u, thermal: Math.sqrt(R * Ti / M) });
    const pS = 1 - Math.exp(-NU * real);   // 그리지 않는 분자끼리 부딪쳐 방향이 바뀌는 확률
    scatter(adH, pS); scatter(isoH, pS);
    const a2 = step(adH, real, { piston: u, rough: true }), b2 = step(isoH, real, { piston: u, thermal: Math.sqrt(R * Ti / M) });
    iso.L[1] = adH.L[1] = isoH.L[1] = ad.L[1];   // 네 피스톤 높이는 같다
    const per = n / NT * M;
    Q += (b.heat + b2.heat) * per; W[0] += (a.work + a2.work) * per; W[1] += (b.work + b2.work) * per;
    tS += dt;
    isoHist.push([tS, Tkin(iso, isoH)]);
    while (isoHist[0][0] < tS - AVG) isoHist.shift();
    if (Math.abs(V() - trace[trace.length - 1][0]) > 2e-5) trace.push([V(), Tad(), Tiso()]);
    if (mode === 'auto') $('V').value = V();
    draw();
    return mode === 'auto' ? V() < V_MAX - 1e-9 : Math.abs(V() - target) > 1e-7;
  },
  reset,
  ended: () => mode === 'auto' && V() >= V_MAX - 1e-9,
});
// ▶는 끝 부피 0.0300 m³까지 팽창한다(누르기 전에 정한다).
$('play').addEventListener('click', () => { if (!ck.running) { mode = 'auto'; target = V_MAX; } }, true);
$('V').addEventListener('input', () => { mode = 'hand'; target = Number($('V').value); if (!ck.running) ck.start(); });
draw();
