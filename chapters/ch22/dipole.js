// 22장 "쌍극자의 전기장" 시뮬레이션(계산 efield.js, 장면 도우미 view.js·probe.js, 2026-12-08 다시 만듦).
// 학생이 알아내는 것: 쌍극자의 전기장은 두 전하가 만든 전기장의 벡터 합이고, 축 위 먼 점에서는 1/z³으로 줄어
// 같은 q인 점전하(1/z²)보다 빨리 준다. 그 거리에서는 정확한 값(22.3.1)과 근삿값 p/2πε0z³(22.3.5)이 만난다.
// 장면: 쌍극자 축 위에 거리 d만큼 떨어진 −q, +q와 쌍극자 모멘트 p. 전기장 측정기를 평면 어디로나 끌 수 있고
// 그 점에서 +q가 만든 E(+), −q가 만든 E(−)(옅은 화살표, 평행사변형 점선)와 합 E(굵은 화살표)를 그린다.
// 측정기를 축 가까이 놓으면 축에 붙고 두 전하 바깥이면 중심에서의 거리 z와 근삿값을 읽는다. "기록"은 연속 기록이다.
// 켜 두면 0.3 s마다 (z, E)를 찍는다(직전 점과 자리, q, d가 같으면 건너뛴다).
// 그래프는 로그 눈금 E–z. 기록한 점과, "교재 식"을 켜면(처음에는 꺼 둠) 정확한 값 곡선, 근삿값(진한 빨강 점선), 같은 q인 점전하 곡선을 겹치고
// 측정기가 축 밖이면 찍지 않고 읽기 칸에 회색으로 "축 밖, 기록은 축 위에서"를 적는다.
// 마지막 두 기록을 잇는 선의 기울기를 적는다(멀리서 −3, 점전하는 −2). ↺는 기록을 지우고 처음 설정으로 돌린다.
import { dipoleAt, dipoleAxis, dipoleFar, pointE, axisZ, logSlope } from './efield.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numTxt, arrowScale, barValue, numShort, halo, sym, ballDefs, ball, grip, scaleBar, placeLabels, arrowBoxes, readoutBox, scaleOf, EFLD, FORCE, BLUE, PINK, CRIMSON, INK, SERIF } from './view.js';
import { fieldLines, meterDefs, meter, italic } from './probe.js';

const START = { q: 5, d: 2, at: [10, 0] }, ZMAX = 20, SNAP = 0.6, MAXREC = 40;
const $ = id => document.getElementById(id);
// 화살표 축척. view.js의 arrowScale처럼 가장 긴 화살표가 칸을 넘을 때 다시 맞추되, 칸의 1/5보다 짧아져도 다시 맞춘다
// (세 화살표의 상대 길이는 늘 맞고, 거리에 따른 크기는 그래프와 눈금 막대로 읽는다).
const fitScale = (s, v, max) => arrowScale(s && v * s < max / 5 ? 0 : s, v, max);
const val = id => Number($(id).value);
let at = [...START.at], S = null, G = null, sc = 0, recs = [];
const qC = () => val('q') * 1e-9, dM = () => val('d') / 100;
// 측정기 자리의 전기장(SI). z는 축 위 바깥일 때만(cm)
const meas = () => {
  const f = dipoleAt([at[0] / 100, at[1] / 100], qC(), dM()), z = axisZ(at, val('d'));
  return { ...f, E1: Math.hypot(...f.E), z };
};

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K);
  ballDefs($('scene'), 'c22'); meterDefs($('scene'));
  el('defs').innerHTML = `<linearGradient id="bg22d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#f8fafc"/></linearGradient>
    <linearGradient id="rod22d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset="0.5" stop-color="#c9c9c9"/><stop offset="1" stop-color="#9a9a9a"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg22d)' });
  const XC = Math.max(0.24 * w, 90 * q), U = (w - XC - 48 * q) / ZMAX, AY = h / 2 + 24 * q;
  const XL = -XC / U, XR = (w - XC) / U, YT = AY / U, YB = (h - AY) / U;
  S = { k, q, XC, U, AY, XL, XR, YT, YB, w, h, R: Math.min(14 * q, 0.42 * U), MR: 14 * q, Lmax: Math.min(170 * q, 0.3 * w) };
  S.toP = ([x, y]) => [XC + x * U, AY - y * U];
  // 1 cm 격자(옅게)와 쌍극자 축, 축 위 cm 눈금(쌍극자 중심이 0)
  for (let i = Math.ceil(XL); i <= XR; i++) el('line', { x1: XC + i * U, y1: 0, x2: XC + i * U, y2: h, stroke: i % 5 ? '#e4e9ee' : '#d3dae1', 'stroke-width': 1 });
  for (let j = Math.ceil(-YB); j <= YT; j++) el('line', { x1: 0, y1: AY - j * U, x2: w, y2: AY - j * U, stroke: j % 5 ? '#e4e9ee' : '#d3dae1', 'stroke-width': 1 });
  el('line', { x1: 0, y1: AY, x2: w, y2: AY, stroke: '#555555', 'stroke-width': 1.4 });
  S.ticks = [];
  for (let c = 5; c <= ZMAX; c += 5) {
    const X = XC + c * U;
    el('line', { x1: X, y1: AY - 6 * q, x2: X, y2: AY + 6 * q, stroke: '#555555', 'stroke-width': 1.2 });
    const t = halo(el('text', { x: X, y: AY + 21 * q, 'text-anchor': 'middle', 'font-size': 12 * q, fill: '#555555' }), 3); t.textContent = c;
    S.ticks.push(t);
  }
  S.fl = el('g'); S.marks = el('g');
  S.dip = el('g');
  S.rod = el('rect', { fill: 'url(#rod22d)', stroke: '#777777', 'stroke-width': 1 }, S.dip);
  S.bm = el('g', {}, S.dip); S.bp = el('g', {}, S.dip);
  S.dim = el('path', { stroke: INK, 'stroke-width': 1.2, fill: 'none' });
  S.p = bigArrow(k, BLUE, { bw: 5 * q, hl: 13 * q, hw: 15 * q });
  S.par = el('path', { stroke: EFLD, 'stroke-width': 1.3, 'stroke-dasharray': '5 4', fill: 'none' });
  S.m = el('g'); meter(k, S.m, S.MR);
  S.Ep = bigArrow(k, EFLD, { bw: 4.5 * q, hl: 13 * q, hw: 15 * q }); S.Ep.g.setAttribute('fill-opacity', 0.5);
  S.Em = bigArrow(k, EFLD, { bw: 4.5 * q, hl: 13 * q, hw: 15 * q }); S.Em.g.setAttribute('fill-opacity', 0.5);
  S.E = bigArrow(k, EFLD, { bw: 8 * q, hl: 19 * q, hw: 23 * q });
  const nm = (html, it = true) => { const t = halo(el('text', { 'font-size': 19 * q, 'font-style': it ? 'italic' : 'normal', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); t.innerHTML = html; return t; };
  S.nm = nm('−<tspan font-style="italic">q</tspan>', false); S.np = nm('+<tspan font-style="italic">q</tspan>', false); S.nd = nm('d');
  S.npv = sym(k, BLUE, 'p', { size: 20 * q });
  S.nEp = sym(k, EFLD, 'E', { sub: '(+)', size: 19 * q }); S.nEm = sym(k, EFLD, 'E', { sub: '(−)', size: 19 * q }); S.nE = sym(k, EFLD, 'E', { size: 22 * q });
  S.zname = halo(el('text', { x: w - 8, y: AY + 40 * q, 'text-anchor': 'end', 'font-size': 13 * q, fill: '#333333' }), 3);
  S.zname.innerHTML = `<tspan font-style="italic" font-family="${SERIF}">z</tspan> (cm)`;
  S.bar = scaleBar(k, { x: w - 18 * q, y: h - 18 * q, size: 13 * q });
  S.grip = grip(k, INK, { name: '전기장 측정기, 끌어서 옮김', K: q, ring: false, body: S.m,
    move: (X, Y) => moveTo([(X - XC) / U, (AY - Y) / U], true), key: (dx, dy) => moveTo([at[0] + 0.5 * dx, at[1] + 0.5 * dy]) });
  S.key = '';
  draw();
});

// 그래프. 가로 z 1–20 cm, 세로 E 1–10⁷ N/C, 둘 다 로그 눈금
const ZL = 1, ZH = ZMAX, EL = 0, EH = 7;
stage($('graphs'), k => {
  const { el, w, h } = k;
  const L = 66, R = w - 18, T = 30, B = h - 50;
  const gx = z => L + (R - L) * Math.log10(z / ZL) / Math.log10(ZH / ZL), gy = E => B - (B - T) * (Math.log10(E) - EL) / (EH - EL);
  G = { k, gx, gy, L, R, T, B };
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const small = { 'font-size': 13, fill: '#555555' };
  for (const z of [1, 2, 3, 5, 10, 20]) {
    el('line', { x1: gx(z), y1: T, x2: gx(z), y2: B, stroke: '#ececec' });
    el('line', { x1: gx(z), y1: B, x2: gx(z), y2: B + 5, stroke: INK });
    el('text', { x: gx(z), y: B + 19, 'text-anchor': 'middle', ...small }).textContent = z;
  }
  for (let e = EL; e <= EH; e++) {
    el('line', { x1: L, y1: gy(10 ** e), x2: R, y2: gy(10 ** e), stroke: '#ececec' });
    el('line', { x1: L - 5, y1: gy(10 ** e), x2: L, y2: gy(10 ** e), stroke: INK });
    el('text', { x: L - 8, y: gy(10 ** e) + 4, 'text-anchor': 'end', ...small }).innerHTML = `10<tspan dy="-6" font-size="10">${e}</tspan>`;
  }
  el('text', { x: R, y: B + 40, 'text-anchor': 'end', 'font-size': 15, fill: INK }).innerHTML = `${italic('z')} (cm)`;
  el('text', { x: L - 4, y: T - 9, 'font-size': 15, fill: INK }).innerHTML = `${italic('E')} (N/C)`;
  el('rect', { x: L, y: T, width: R - L, height: B - T }, el('clipPath', { id: 'clip22d' }));
  const clip = 'url(#clip22d)';
  G.point = el('polyline', { fill: 'none', stroke: PINK, 'stroke-width': 2.4, 'clip-path': clip });
  G.exact = el('polyline', { fill: 'none', stroke: EFLD, 'stroke-width': 3, 'clip-path': clip });
  G.far = el('polyline', { fill: 'none', stroke: CRIMSON, 'stroke-width': 2.2, 'stroke-dasharray': '7 5', 'clip-path': clip });
  G.seg = el('line', { stroke: INK, 'stroke-width': 1.4, 'stroke-dasharray': '3 3', 'clip-path': clip });
  G.dots = el('g', { 'clip-path': clip });
  G.now = el('circle', { r: 7, fill: 'none', stroke: FORCE, 'stroke-width': 2.6 });
  G.slope = el('text', { x: R - 10, y: T + 24, 'text-anchor': 'end', 'font-size': 15, fill: INK });
  // 범례(왼쪽 아래. z가 작은 쪽의 곡선은 모두 위에 있다)
  const lg = [[EFLD, '', '쌍극자 정확한 값 (22.3.1)'], [CRIMSON, '7 5', '근삿값 (22.3.5)'], [PINK, '', '같은 q인 점전하 (22.2.2)']];
  const lx = L + 10, ly = B - 120;
  G.box = el('rect', { x: lx, y: ly, width: 230, height: 110, rx: 4, fill: '#ffffff', 'fill-opacity': 0.92, stroke: '#d9d9d9' });
  G.refKey = el('g');
  lg.forEach(([c, dash, txt], i) => {
    const y = ly + 22 + i * 21;
    el('line', { x1: lx + 10, y1: y - 4, x2: lx + 38, y2: y - 4, stroke: c, 'stroke-width': 2.6, ...(dash ? { 'stroke-dasharray': dash } : {}) }, G.refKey);
    el('text', { x: lx + 46, y, 'font-size': 14, fill: INK }, G.refKey).textContent = txt;
  });
  G.ly = ly;
  el('circle', { cx: lx + 24, cy: ly + 81, r: 5, fill: INK, stroke: '#ffffff', 'stroke-width': 1.2 });
  el('text', { x: lx + 46, y: ly + 86, 'font-size': 14, fill: INK }).textContent = '기록';
  el('circle', { cx: lx + 104, cy: ly + 81, r: 7, fill: 'none', stroke: FORCE, 'stroke-width': 2.6 });
  el('text', { x: lx + 118, y: ly + 86, 'font-size': 14, fill: INK }).textContent = '지금 측정값';
  drawGraph();
});

// 측정기 옮기기(0.5 cm 단위). 끌 때 축에서 SNAP cm 안이면 축에 붙인다(방향키는 0.5 cm씩 그대로). 전하 구슬 위에는 놓지 않는다.
function moveTo([x, y], snap = false) {
  const m = (S.MR + 6 * S.q) / S.U, mb = (S.MR * 3.2) / S.U, d = val('d');
  x = Math.min(S.XR - mb, Math.max(S.XL + m, Math.round(x * 2) / 2)); y = Math.min(S.YT - m, Math.max(-S.YB + mb, Math.round(y * 2) / 2));
  if (snap && Math.abs(y) < SNAP) y = 0;
  if ([d / 2, -d / 2].some(c => Math.hypot(x - c, y) < 0.8)) return;
  if (x === at[0] && y === at[1]) return;
  at = [x, y]; draw();
}

function draw() {
  if (!S) return;
  const { k, q, XC, U, AY, R, toP, Lmax } = S, d = val('d'), m = meas(), parts = $('parts').checked;
  // 전하가 측정기 자리로 오면(d를 키울 때) 측정기를 비킨다
  if ([d / 2, -d / 2].some(c => Math.hypot(at[0] - c, at[1]) < 0.8)) at = [at[0] >= 0 ? Math.ceil(d / 2 + 1) : -Math.ceil(d / 2 + 1), at[1]];
  const mm = meas(); Object.assign(m, mm);
  const key = JSON.stringify([val('q'), d, $('lines').checked]);
  if (key !== S.key) {
    S.key = key;
    if ($('lines').checked) fieldLines(k, S.fl, { ch: [{ p: [d / 2, 0], q: qC() }, { p: [-d / 2, 0], q: -qC() }], XR: Math.max(-S.XL, S.XR), YR: Math.max(S.YT, S.YB), q, toP, w: k.w, h: k.h });
    else S.fl.replaceChildren();
  }
  const xm = XC - d / 2 * U, xp = XC + d / 2 * U;
  k.set(S.rod, { x: xm, y: AY - 3 * q, width: xp - xm, height: 6 * q });
  ball(k, S.bm, -1, R, 'c22'); ball(k, S.bp, 1, R, 'c22');
  k.set(S.bm, { transform: `translate(${xm.toFixed(1)},${AY.toFixed(1)})` }); k.set(S.bp, { transform: `translate(${xp.toFixed(1)},${AY.toFixed(1)})` });
  const yd = AY - R - 30 * q, yp = AY + R + 34 * q;
  k.set(S.dim, { d: `M${xm},${yd - 5 * q} V${yd + 5 * q} M${xp},${yd - 5 * q} V${yd + 5 * q} M${xm},${yd} H${xp}` });
  S.p.set(xm, yp, xp, yp);
  const T = toP(at);
  k.set(S.m, { transform: `translate(${T[0].toFixed(1)},${T[1].toFixed(1)})` }); S.grip.at(...T);
  // 기록한 자리
  S.marks.replaceChildren();
  for (const r of recs) { const [X, Y] = toP([r.x, 0]); k.el('circle', { cx: X, cy: Y, r: 3.5 * q, fill: r.q === val('q') && r.d === d ? INK : '#ffffff', stroke: INK, 'stroke-width': 1.3 }, S.marks); }
  // 화살표. 축척은 셋 가운데 가장 긴 것이 칸을 넘거나 아주 짧아질 때만 바꾼다. 장면 밖으로 나가지 않게 한다.
  const v = f => [f[0], -f[1]], Ev = [v(m.Ep), v(m.Em), v(m.E)], mag = Ev.map(a => Math.hypot(...a));
  const show = parts ? [0, 1, 2] : [2], vmax = Math.max(...show.map(i => mag[i]));
  const pad = 10 * q, roomOf = ([ux, uy]) => Math.min(ux > 0 ? (k.w - pad - T[0]) / ux : ux < 0 ? (pad - T[0]) / ux : Infinity, uy > 0 ? (k.h - pad - T[1]) / uy : uy < 0 ? (pad - T[1]) / uy : Infinity);
  let lim = Lmax;
  for (const i of show) if (mag[i] > 0) lim = Math.min(lim, roomOf(Ev[i].map(c => c / mag[i])) * vmax / mag[i]);
  sc = fitScale(sc, vmax, lim);
  const tip = i => [T[0] + Ev[i][0] * sc, T[1] + Ev[i][1] * sc], tips = [0, 1, 2].map(tip);
  S.Ep.set(...T, ...tips[0]); S.Em.set(...T, ...tips[1]); S.E.set(...T, ...tips[2]);
  const arrows = [[S.Ep, S.nEp, 0], [S.Em, S.nEm, 1], [S.E, S.nE, 2]];
  for (const [a, t, i] of arrows) {
    if ((i < 2 && !parts) || mag[i] * sc < 9 * q) a.g.style.display = 'none';
    t.style.display = a.g.style.display;
  }
  S.par.style.display = parts && S.Ep.g.style.display !== 'none' && S.Em.g.style.display !== 'none' ? '' : 'none';
  k.set(S.par, { d: `M${tips[0][0].toFixed(1)},${tips[0][1].toFixed(1)} L${tips[2][0].toFixed(1)},${tips[2][1].toFixed(1)} L${tips[1][0].toFixed(1)},${tips[1][1].toFixed(1)}` });
  const bv = barValue(sc, Lmax);
  S.bar.set(bv * sc, bv * sc < 0.3 * k.w ? `${numShort(bv)} N/C` : '');
  // 이름 자리
  const mb = S.m.getBBox();
  const obst = [readoutBox($('scene')), S.bar.g.getBBox(), S.zname.getBBox(), ...S.ticks.map(t => t.getBBox()),
    { x: xm - R, y: AY - R, width: xp - xm + 2 * R, height: 2 * R }, { x: xm, y: yp - 8 * q, width: xp - xm, height: 16 * q },
    { x: xm, y: yd - 6 * q, width: xp - xm, height: 12 * q }, { x: T[0] + mb.x, y: T[1] + mb.y, width: mb.width, height: mb.height }];
  for (const [a, , i] of arrows) if (a.g.style.display !== 'none') obst.push(...arrowBoxes(...T, ...tips[i], (i === 2 ? 12 : 8) * q));
  const dir = i => { const n = mag[i] || 1; return [Ev[i][0] / n, Ev[i][1] / n]; };
  placeLabels([
    { t: S.nE, at: tips[2], dir: dir(2), r: 18 * q },
    { t: S.nEp, at: tips[0], dir: dir(0), r: 18 * q },
    { t: S.nEm, at: tips[1], dir: dir(1), r: 18 * q },
    { t: S.nd, at: [XC, yd], dir: [0, -1], r: 12 * q },
    { t: S.nm, at: [xm, AY], dir: [-0.5, -1], r: R + 12 * q },
    { t: S.np, at: [xp, AY], dir: [0.5, -1], r: R + 12 * q },
    { t: S.npv, at: [XC, yp], dir: [0, 1], r: 14 * q },
  ], obst, { x: 4, y: 4, width: k.w - 8, height: k.h - 8 });
  drawGraph();
  texts();
}

function drawGraph() {
  if (!G) return;
  const { k, gx, gy } = G, q = qC(), d = dM(), Q = val('q'), D = val('d'), m = meas();
  const pts = f => {
    const out = [];
    for (let i = 0; i <= 240; i++) { const z = ZL * (ZH / ZL) ** (i / 240); if (z / 100 <= d / 2 + 2e-4) continue; const E = f(z / 100); if (E > 0) out.push(`${gx(z).toFixed(1)},${gy(Math.min(E, 1e10)).toFixed(1)}`); }
    return out.join(' ');
  };
  const on = $('ref').checked;
  for (const e of [G.point, G.exact, G.far, G.refKey]) e.style.display = on ? '' : 'none';
  k.set(G.box, { y: on ? G.ly : G.ly + 63, height: on ? 110 : 47 });
  G.point.setAttribute('points', pts(z => pointE(q, z)));
  G.exact.setAttribute('points', pts(z => dipoleAxis(q, d, z).E));
  G.far.setAttribute('points', pts(z => dipoleFar(q * d, z)));
  G.dots.replaceChildren();
  for (const r of recs) k.el('circle', { cx: gx(r.z), cy: gy(r.E), r: 5, fill: r.q === Q && r.d === D ? INK : '#ffffff', stroke: INK, 'stroke-width': 1.4 }, G.dots);
  G.now.style.display = m.z === null ? 'none' : '';
  if (m.z !== null) k.set(G.now, { cx: gx(m.z), cy: gy(m.E1) });
  // 마지막 두 기록(같은 q, d이고 z가 다른 것)을 잇는 선과 기울기
  const same = recs.filter(r => r.q === Q && r.d === D), a = same[same.length - 2], b = same[same.length - 1];
  const ok = a && b && a.z !== b.z;
  G.seg.style.display = ok ? '' : 'none'; G.slope.style.display = ok ? '' : 'none';
  if (ok) {
    k.set(G.seg, { x1: gx(a.z), y1: gy(a.E), x2: gx(b.z), y2: gy(b.E) });
    G.slope.innerHTML = `마지막 두 기록의 기울기 ${numTxt(logSlope([a.z, a.E], [b.z, b.E]))}`;
  }
}

function texts() {
  const m = meas();
  $('qval').innerHTML = tex(`${num(val('q'))}\\ \\mathrm{nC}`);
  $('dval').innerHTML = tex(`${num(val('d'))}\\ \\mathrm{cm}`);
  $('zread').innerHTML = m.z === null ? '' : tex(`z = ${num(m.z)}\\ \\mathrm{cm}`);
  $('Eread').innerHTML = tex(`E = ${num(m.E1)}\\ \\mathrm{N/C}`);
  $('Efar').innerHTML = m.z === null ? '' : tex(`\\textcolor{#840025}{p/2\\pi\\varepsilon_0 z^3 = ${num(dipoleFar(qC() * dM(), m.z / 100))}\\ \\mathrm{N/C}}`);
  for (const id of ['zread', 'Efar']) $(id).style.display = m.z === null ? 'none' : '';
  $('offaxis').style.display = m.z === null ? '' : 'none';
}

for (const id of ['q', 'd']) $(id).addEventListener('input', draw);
for (const id of ['parts', 'lines']) $(id).addEventListener('change', draw);
$('ref').addEventListener('change', drawGraph);
// 연속 기록. 측정기를 축 위로 끄는 동안 점이 이어지고 가만히 있으면 직전 점과 같아 늘지 않는다.
autoRecord({ every: 0.3, ready: () => (meas().z === null ? '측정기를 축 위에 놓으면 기록' : ''), take() {
  const m = meas(), last = recs[recs.length - 1];
  if (last && last.x === at[0] && last.q === val('q') && last.d === val('d')) return false;
  recs.push({ x: at[0], z: m.z, E: m.E1, q: val('q'), d: val('d') });
  if (recs.length > MAXREC) recs.shift();
  draw(); return true;
} });
$('reset').addEventListener('click', () => {
  $('q').value = START.q; $('d').value = START.d; $('parts').checked = true; $('lines').checked = false; $('ref').checked = false;
  at = [...START.at]; sc = 0; recs = []; draw();
});
