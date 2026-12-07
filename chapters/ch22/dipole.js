// 22장 "쌍극자의 전기장" 시뮬레이션(계산 efield.js, 장면 도우미 view.js). 왼쪽 장면은 쌍극자 축(z축) 위에 거리 d만큼 떨어진 −q, +q와
// 쌍극자 모멘트 p(−q에서 +q로), 중심에서 z인 점 P. P에 +q가 만든 E(+)(오른쪽), −q가 만든 E(−)(왼쪽)를 축 위에, 두 전기장의 합 E를 축 아래에 그린다.
// P는 끌거나 slider로 옮긴다(3–20 cm). 화살표 축척은 E(+)가 칸을 넘거나 아주 짧아질 때만 바꾼다.
// 오른쪽 그래프는 로그 눈금의 E–z다. 쌍극자의 정확한 값 E = E(+) − E(−) (22.3.1, 초록), 먼 점 근삿값 p/(2πε0 z³) (22.3.5, 진한 빨강 점선),
// 같은 q인 점전하의 q/(4πε0 z²) (22.2.2, 파랑). 기울기가 −3과 −2라 z를 두 배로 하면 쌍극자는 1/8, 점전하는 1/4이 된다.
import { dipoleAxis, dipoleFar, pointE } from './efield.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { num, numShort, arrowScale, barValue, halo, sym, ballDefs, ball, grip, scaleBar, placeLabels, readoutBox, scaleOf, EFLD, BLUE, CRIMSON, INK, SERIF } from './view.js';

const START = { q: 5, d: 2, z: 10 }, ZMIN = 3, ZMAX = 20;
const $ = id => document.getElementById(id);
const val = id => Number($(id).value);
const state = () => {
  const q = val('q') * 1e-9, d = val('d') / 100, z = val('z') / 100;
  return { q, d, z, ...dipoleAxis(q, d, z), far: dipoleFar(q * d, z) };
};
let S = null, G = null, sc = 0;

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K);
  ballDefs($('scene'), 'c22');
  el('defs').innerHTML = `<linearGradient id="bg22d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#f8fafc"/></linearGradient>
    <linearGradient id="rod22d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset="0.5" stop-color="#c9c9c9"/><stop offset="1" stop-color="#9a9a9a"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg22d)' });
  const rb = readoutBox($('scene'));
  const XC = 40 * q + 2 * 0.04 * w, room = Math.max(0.22 * w, 90 * q), U = (w - XC - room) / ZMAX;
  const AY = Math.max(rb.y + rb.height + 80 * q, (rb.y + rb.height + h) / 2 - 20 * q), RY = AY + 62 * q;   // RY: cm 눈금 줄
  S = { k, q, XC, U, AY, RY, R: Math.min(14 * q, 0.42 * U), Lmax: room - 20 * q };
  // z축과 cm 눈금(쌍극자 중심이 0)
  el('line', { x1: 8, y1: AY, x2: w - 8, y2: AY, stroke: '#555555', 'stroke-width': 1.3 });
  for (let c = 0; c <= ZMAX; c++) {
    const X = XC + c * U, major = c % 5 === 0;
    el('line', { x1: X, y1: RY, x2: X, y2: RY + (major ? 9 : 5) * q, stroke: '#555555', 'stroke-width': 1 });
    if (major) el('text', { x: X, y: RY + 22 * q, 'text-anchor': 'middle', 'font-size': 12 * q, fill: '#555555' }).textContent = c;
  }
  el('line', { x1: XC, y1: RY, x2: XC + ZMAX * U, y2: RY, stroke: '#555555', 'stroke-width': 1 });
  S.zname = halo(el('text', { x: XC + ZMAX * U + 10 * q, y: RY + 22 * q, 'font-size': 14 * q, fill: '#333333' }), 3);
  S.zname.innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">z</tspan> (cm)';
  S.dip = el('g');
  S.rod = el('rect', { fill: 'url(#rod22d)', stroke: '#777777', 'stroke-width': 1 }, S.dip);
  S.bm = el('g', {}, S.dip); S.bp = el('g', {}, S.dip);
  S.dim = el('g');
  S.p = bigArrow(k, BLUE, { bw: 5 * q, hl: 13 * q, hw: 15 * q });
  S.Ep = bigArrow(k, EFLD, { bw: 7 * q, hl: 17 * q, hw: 21 * q }); S.Ep.g.setAttribute('fill-opacity', 0.55);
  S.Em = bigArrow(k, EFLD, { bw: 7 * q, hl: 17 * q, hw: 21 * q }); S.Em.g.setAttribute('fill-opacity', 0.55);
  S.E = bigArrow(k, EFLD, { bw: 9 * q, hl: 19 * q, hw: 24 * q });
  S.Pdot = el('circle', { r: 5 * q, fill: INK, stroke: '#ffffff', 'stroke-width': 1.5 });
  const nm = (html, c = INK, it = true) => { const t = halo(el('text', { 'font-size': 19 * q, 'font-style': it ? 'italic' : 'normal', 'font-family': SERIF, fill: c, 'text-anchor': 'middle' }), 3); t.innerHTML = html; return t; };
  S.nP = nm('P'); S.nm = nm('−<tspan font-style="italic">q</tspan>', INK, false); S.np = nm('+<tspan font-style="italic">q</tspan>', INK, false); S.nd = nm('d');
  S.npv = sym(k, BLUE, 'p', { size: 20 * q });
  S.nEp = sym(k, EFLD, 'E', { sub: '(+)', size: 20 * q }); S.nEm = sym(k, EFLD, 'E', { sub: '(−)', size: 20 * q }); S.nE = sym(k, EFLD, 'E', { size: 22 * q });
  S.bar = scaleBar(k, { x: w - 18 * q, y: h - 18 * q, size: 13 * q });
  S.grip = grip(k, INK, { name: '점 P, 끌어서 z를 바꿈', K: q, move: X => setZ((X - XC) / U), key: dx => setZ(val('z') + 0.1 * dx) });
  draw();
});

// 그래프. 가로 z 2–20 cm, 세로 E 10–10⁶ N/C, 둘 다 로그 눈금
const ZL = 2, ZH = 20, EL = 1, EH = 6;
stage($('graphs'), k => {
  const { el, w, h } = k;
  const L = 66, R = w - 20, T = 26, B = h - 46;
  const gx = z => L + (R - L) * Math.log10(z / ZL) / Math.log10(ZH / ZL), gy = E => B - (B - T) * (Math.log10(E) - EL) / (EH - EL);
  G = { k, gx, gy, L, R, T, B };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const small = { 'font-size': 13, fill: '#555555' };
  for (const z of [2, 3, 5, 10, 20]) {
    el('line', { x1: gx(z), y1: T, x2: gx(z), y2: B, stroke: '#ececec' });
    el('line', { x1: gx(z), y1: B, x2: gx(z), y2: B + 5, stroke: INK });
    el('text', { x: gx(z), y: B + 19, 'text-anchor': 'middle', ...small }).textContent = z;
  }
  for (let e = EL; e <= EH; e++) {
    el('line', { x1: L, y1: gy(10 ** e), x2: R, y2: gy(10 ** e), stroke: '#ececec' });
    el('line', { x1: L - 5, y1: gy(10 ** e), x2: L, y2: gy(10 ** e), stroke: INK });
    el('text', { x: L - 8, y: gy(10 ** e) + 4, 'text-anchor': 'end', ...small }).innerHTML = `10<tspan dy="-6" font-size="10">${e}</tspan>`;
  }
  el('text', { x: R, y: B + 38, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">z</tspan> (cm)';
  el('text', { x: L, y: T - 8, 'font-size': 16 }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">E</tspan> (N/C)';
  G.clip = `clip22d`;
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id: G.clip }));
  G.cursor = el('line', { y1: T, y2: B, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' });
  G.point = el('polyline', { fill: 'none', stroke: BLUE, 'stroke-width': 2.5, 'clip-path': `url(#${G.clip})` });
  G.exact = el('polyline', { fill: 'none', stroke: EFLD, 'stroke-width': 3, 'clip-path': `url(#${G.clip})` });
  G.far = el('polyline', { fill: 'none', stroke: CRIMSON, 'stroke-width': 2.2, 'stroke-dasharray': '7 5', 'clip-path': `url(#${G.clip})` });
  G.dots = [BLUE, EFLD, CRIMSON].map(c => el('circle', { r: 5, fill: c, stroke: '#ffffff', 'stroke-width': 1.5 }));
  // 범례(오른쪽 위. z가 큰 쪽에서는 세 곡선 모두 아래에 있다)
  const lg = [[EFLD, '', '쌍극자 (22.3.1)'], [CRIMSON, '7 5', '근삿값 (22.3.5)'], [BLUE, '', '같은 q인 점전하 (22.2.2)']];
  el('rect', { x: R - 240, y: T + 6, width: 232, height: 74, rx: 4, fill: '#ffffff', 'fill-opacity': 0.92, stroke: '#d9d9d9' });
  lg.forEach(([c, dash, txt], i) => {
    const y = T + 26 + i * 22, x = R - 230;
    el('line', { x1: x, y1: y - 4, x2: x + 30, y2: y - 4, stroke: c, 'stroke-width': 3, ...(dash ? { 'stroke-dasharray': dash } : {}) });
    el('text', { x: x + 38, y, 'font-size': 14, fill: INK }).textContent = txt;
  });
  drawGraph();
});

function setZ(v) {
  v = Math.min(ZMAX, Math.max(ZMIN, Math.round(v * 10) / 10));
  if (v !== val('z')) { $('z').value = v; draw(); }
}

function drawGraph() {
  if (!G) return;
  const { gx, gy } = G, s = state(), pts = f => {
    const out = [];
    for (let i = 0; i <= 200; i++) { const z = ZL * (ZH / ZL) ** (i / 200); if (z / 100 <= s.d / 2 + 1e-4) continue; const E = f(z / 100); if (E > 0) out.push(`${gx(z).toFixed(1)},${gy(Math.min(E, 1e9)).toFixed(1)}`); }
    return out.join(' ');
  };
  G.point.setAttribute('points', pts(z => pointE(s.q, z)));
  G.exact.setAttribute('points', pts(z => dipoleAxis(s.q, s.d, z).E));
  G.far.setAttribute('points', pts(z => dipoleFar(s.q * s.d, z)));
  const z = val('z');
  G.k.set(G.cursor, { x1: gx(z), x2: gx(z) });
  [pointE(s.q, s.z), s.E, s.far].forEach((E, i) => G.k.set(G.dots[i], { cx: gx(z), cy: gy(E) }));
}

function draw() {
  if (!S) return;
  const { k, q, XC, U, AY, R, Lmax } = S, s = state(), z = val('z'), d = val('d');
  const xm = XC - d / 2 * U, xp = XC + d / 2 * U, P = XC + z * U;
  k.set(S.rod, { x: xm, y: AY - 3 * q, width: xp - xm, height: 6 * q });
  ball(k, S.bm, -1, R, 'c22'); ball(k, S.bp, 1, R, 'c22');
  k.set(S.bm, { transform: `translate(${xm.toFixed(1)},${AY.toFixed(1)})` }); k.set(S.bp, { transform: `translate(${xp.toFixed(1)},${AY.toFixed(1)})` });
  // d 치수선(위)과 p 화살표(아래)
  S.dim.replaceChildren();
  const yd = AY - R - 44 * q;
  k.el('path', { d: `M${xm},${yd - 5 * q} V${yd + 5 * q} M${xp},${yd - 5 * q} V${yd + 5 * q} M${xm},${yd} H${xp}`, stroke: INK, 'stroke-width': 1.2, fill: 'none' }, S.dim);
  const yp = AY + R + 14 * q;
  S.p.set(xm, yp, xp, yp);
  k.set(S.Pdot, { cx: P, cy: AY }); S.grip.at(P, AY);
  // 전기장 화살표. E(+), E(−)는 축 위 한 줄(서로 반대쪽), 합 E는 축 아래
  sc = arrowScale(sc, s.Ep, Lmax);
  const yE = AY - 26 * q, yN = AY + 30 * q;
  S.Ep.set(P, yE, P + s.Ep * sc, yE); S.Em.set(P, yE, P - s.Em * sc, yE); S.E.set(P, yN, P + s.E * sc, yN);
  for (const [a, t, v] of [[S.Ep, S.nEp, s.Ep], [S.Em, S.nEm, s.Em], [S.E, S.nE, s.E]]) t.style.display = v * sc < 10 ? 'none' : '';   // 아주 짧은 화살표는 이름을 달지 않는다
  const bv = barValue(sc, Lmax);
  S.bar.set(bv * sc, `${numShort(bv)} N/C`);
  const obst = [readoutBox($('scene')), S.bar.g.getBBox(), S.zname.getBBox(), { x: 0, y: S.RY, width: k.w, height: 30 * q },
    { x: xm - R, y: AY - R, width: xp - xm + 2 * R, height: 2 * R }, { x: xm, y: yp - 8 * q, width: xp - xm, height: 16 * q },
    { x: P - s.Em * sc, y: yE - 11 * q, width: (s.Ep + s.Em) * sc, height: 22 * q }, { x: P, y: yN - 12 * q, width: s.E * sc, height: 24 * q },
    { x: P - 6 * q, y: AY - 6 * q, width: 12 * q, height: 12 * q }, { x: xm, y: yd - 6 * q, width: xp - xm, height: 12 * q }];
  placeLabels([
    { t: S.nd, at: [XC, yd], dir: [0, -1], r: 12 * q },
    { t: S.nm, at: [xm, AY], dir: [-0.35, -1], r: R + 12 * q },
    { t: S.np, at: [xp, AY], dir: [0.35, -1], r: R + 12 * q },
    { t: S.npv, at: [XC, yp], dir: [0, 1], r: 14 * q },
    { t: S.nP, at: [P, AY], dir: [-0.6, 1], r: 16 * q },
    { t: S.nEp, at: [P + s.Ep * sc, yE], dir: [0.4, -1], r: 18 * q },
    { t: S.nEm, at: [P - s.Em * sc, yE], dir: [-0.4, -1], r: 18 * q },
    { t: S.nE, at: [P + s.E * sc, yN], dir: [0.4, 1], r: 18 * q },
  ], obst, { x: 4, y: 4, width: k.w - 8, height: k.h - 8 });
  drawGraph();
  texts();
}

function texts() {
  const s = state();
  $('qval').innerHTML = tex(`${num(val('q'))}\\ \\mathrm{nC}`);
  $('dval').innerHTML = tex(`${num(val('d'))}\\ \\mathrm{cm}`);
  $('zread').innerHTML = tex(`z = ${num(val('z'))}\\ \\mathrm{cm}`);
  $('Eread').innerHTML = tex(`E = E_{(+)} - E_{(-)} = ${num(s.E)}\\ \\mathrm{N/C}`);
  $('Efar').innerHTML = tex(`\\textcolor{#840025}{p/2\\pi\\varepsilon_0 z^3 = ${num(s.far)}\\ \\mathrm{N/C}}`);
}

for (const id of ['q', 'd', 'z']) $(id).addEventListener('input', draw);
$('reset').addEventListener('click', () => { for (const key in START) $(key).value = START[key]; sc = 0; draw(); });
