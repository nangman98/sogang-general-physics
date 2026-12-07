// 20장 "엔트로피 변화와 제2법칙" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 20.1.5처럼 단열 상자 속에 같은 구리 토막 L, R(질량 m)이
// 단열 칸막이를 사이에 두고 처음 온도 T_iL, T_iR에 있다. 재생(▶)하면 칸막이를 들어 올리고, 따뜻한 토막에서 차가운 토막으로 열이 옮겨 가
// 두 토막이 같은 온도 T_f = (T_iL + T_iR)/2가 되면 멈춘다. 상자가 단열이라 두 토막이 닫힌계다.
// 토막의 온도는 Q = mcΔT (18.4.3), 토막 하나의 엔트로피 변화는 같은 처음·나중 온도 사이의 가역 과정으로 바꿔 20.1.1을 적분한 ΔS = mc ln(T/T_i)다.
// 토막 색은 온도다(두 처음 온도 가운데 낮은 쪽이 파랑, 높은 쪽이 주황, 평형 온도는 그 사이 보라). 열 Q 화살표(주황)는 두 토막의 온도 차가 줄수록 가늘어진다.
// 오른쪽 그래프의 가로축은 옮겨 간 열 |Q|이고 위 칸은 두 토막의 온도, 아래 칸은 ΔS_L, ΔS_R과 그 합 ΔS(진한 빨강)다.
// 그래프를 끌면 |Q|를 0부터 평형까지 직접 바꿀 수 있다. 처음 온도나 질량을 바꾸면 칸막이를 내리고 처음으로 돌아간다.
// 열이 옮겨 가는 빠르기는 교재가 주지 않으므로 시간축과 t 읽기를 두지 않는다. 재생은 |Q|가 평형값으로 다가가는 모습만 보여 준다.
// 구리 비열 c = 386 J/(kg·K)은 교재 표 18.4.1 값이다. 물체·글자는 장면 크기에 맞춰 함께 키운다(배율 K).
import { blocks, equilibrium } from './thermo.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, span } from '../../core/simshell.js';
import { paints, dragger, plotFrame, qname, sub, halo, sym, clamp, tColor, SERIF } from './scenery.js';

const LIFT = 0.5, TAU = 1.1;   // 칸막이 드는 시간(s), 다가가는 빠르기(s)
const CL = '#E69F00', CR = '#0072B2';                // 그래프의 토막 L, R 색
const $ = id => document.getElementById(id);
const par = () => ({ m: Number($('m').value), TiL: Number($('TiL').value), TiR: Number($('TiR').value) });
let q = 0, lift = 0;   // 따뜻한 쪽에서 차가운 쪽으로 옮겨 간 열 |Q|(J), 칸막이를 든 정도(0–1)
let S = null, G = null;
const drag = { graphs: dragger($('graphs')) };
const Q = () => { const p = par(); return Math.sign(p.TiL - p.TiR) * q; };   // L → R이 +
const Qeq = () => Math.abs(equilibrium(par()).Qeq);

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.75 * w) / 240, 1, 1.8), q2 = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const wall = 16 * q2, Wb = Math.min(0.92 * w, 2.3 * Math.min((h - 22 + 1.8 * wall) / 1.9, 0.92 * w / 2.3));
  const Hb = Wb / 2.3, cx = w / 2, bx = cx - Wb / 2, by = h - 16 - Hb, Hi = Hb - 2 * wall, floor = by + Hb - wall;
  // 단열 상자(빗금 친 벽)와 안쪽
  el('rect', { x: bx, y: by, width: Wb, height: Hb, rx: 4, fill: 'url(#hatch)', stroke: '#6f6655', 'stroke-width': 1.5 });
  el('rect', { x: bx + wall, y: by + wall, width: Wb - 2 * wall, height: Hi, fill: '#fbfcfd', stroke: '#6f6655', 'stroke-width': 1.2 });
  halo(el('text', { x: bx + Wb - 12 * q2, y: by - 8 * q2, 'text-anchor': 'end', 'font-size': 15 * q2, fill: '#4a4033' })).textContent = '단열';
  // 구리 토막 두 개. 색은 온도.
  const bs = Math.min(0.62 * Hi, 0.3 * Wb), xL = cx - 0.24 * Wb - bs / 2, xR = cx + 0.24 * Wb - bs / 2, yb = floor - bs;
  const block = (x, name) => {
    const g = el('g');
    const face = el('rect', { x, y: yb, width: bs, height: bs, rx: 4, stroke: '#7a4a24', 'stroke-width': 2 }, g);
    el('rect', { x, y: yb, width: bs, height: bs, rx: 4, fill: 'url(#shine)' }, g);
    el('text', { x: x + bs / 2, y: yb + bs / 2 + 9 * q2, 'text-anchor': 'middle', 'font-size': 26 * q2, 'font-weight': 700, fill: '#2b2b2b' }, g).textContent = name;
    return face;
  };
  const faceL = block(xL, 'L'), faceR = block(xR, 'R');
  // 칸막이(단열판). 들어 올리면 상자 위 틈으로 빠져나가며 흐려진다.
  const sw = 10 * q2, shutter = el('rect', { x: cx - sw / 2, width: sw, height: Hi + wall, fill: 'url(#hatch)', stroke: '#6f6655', 'stroke-width': 1.5, style: 'cursor: pointer' });
  shutter.addEventListener('pointerdown', ev => { ev.preventDefault(); if (!ck.running && lift === 0) ck.start(); });
  const arrow = bigArrow(k, COLOR.b, { bw: 10 * K, hl: 20 * K, hw: 26 * K });
  const qLab = halo(sym(el, 'Q', { 'font-size': 24 * q2, 'font-weight': 700, fill: COLOR.b, 'text-anchor': 'middle' }));
  S = { K, q2, faceL, faceR, shutter, arrow, qLab, by, wall, Hi, xL, xR, bs, yb, cx };
  draw();
});

stage($('graphs'), k => { G = { k }; buildGraph(); });
// 두 칸(온도, 엔트로피 변화). 축이 처음 온도와 질량에 따라 달라서 그것들을 바꾸면 다시 짓는다.
function buildGraph() {
  if (!G) return;
  const Gk = G.k;
  G.root?.remove();
  const root = Gk.el('g'), k = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = k;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.35), qg = Math.sqrt(Kg), p = par(), eq = Qeq();
  const up = x => { const e = 10 ** Math.floor(Math.log10(x)); for (const d of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= x * (1 - 1e-9)) return +(d * e).toPrecision(6); };
  const xmax = eq > 0 ? up(eq / 1000) : 1, xst = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10, 20, 25, 50, 100].find(d => xmax / d <= 5 + 1e-9);
  const xticks = Array.from({ length: Math.round(xmax / xst) + 1 }, (_, i) => +(i * xst).toPrecision(6));
  const end = blocks({ ...p, Q: Math.sign(p.TiL - p.TiR) * eq });
  const tlo = Math.min(p.TiL, p.TiR), thi = Math.max(p.TiL, p.TiR), tpad = Math.max(10, 0.12 * (thi - tlo));
  const st = x => (x <= 20 ? 5 : x <= 50 ? 10 : x <= 100 ? 20 : x <= 200 ? 50 : 100);
  const s0 = st(thi - tlo + 2 * tpad), tr = [Math.floor((tlo - tpad) / s0) * s0, Math.ceil((thi + tpad) / s0) * s0];
  const sr = span(Math.min(end.dSL, end.dSR, 0), Math.max(end.dSL, end.dSR, end.dS, 0), 1);
  const gap = 26 * Kg, h1 = (h - gap) * 0.46, xname = `|${qname('Q')}| (kJ)`;
  const PT = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [0, xmax], yr: tr, xticks, K: Kg, yname: qname('T', 'K') });
  const PS = plotFrame(k, { x: 0, y: h1 + gap, w, h: h - h1 - gap, xr: [0, xmax], yr: sr, xticks, K: Kg, xname, yname: `<tspan font-family="${SERIF}" font-size="1.15em">Δ<tspan font-style="italic">S</tspan></tspan> (J/K)`, color: COLOR.c });
  const pl = (g, c, wd, dash) => el('polyline', { fill: 'none', stroke: c, 'stroke-width': wd, 'stroke-linejoin': 'round', ...(dash ? { 'stroke-dasharray': dash, 'stroke-opacity': 0.55 } : {}) }, g);
  el('line', { x1: PS.L, x2: PS.R, y1: PS.gy(0), y2: PS.gy(0), stroke: '#c8c8c8' }, PS.g);
  const L = {
    TL: [pl(PT.g, CL, 1.6, '5 4'), pl(PT.g, CL, 3 * qg)], TR: [pl(PT.g, CR, 1.6, '5 4'), pl(PT.g, CR, 3 * qg)],
    sL: [pl(PS.g, CL, 1.6, '5 4'), pl(PS.g, CL, 3 * qg)], sR: [pl(PS.g, CR, 1.6, '5 4'), pl(PS.g, CR, 3 * qg)], sT: [pl(PS.g, COLOR.c, 1.8, '5 4'), pl(PS.g, COLOR.c, 4 * qg)],
  };
  PT.frame(); PS.frame();
  // 지금 |Q| 세로선은 칸마다 따로 그어 위 칸의 가로축 숫자와 아래 칸 이름을 가로지르지 않게 한다.
  const cursor = [0, 1].map(() => el('line', { stroke: '#8a8a8a', 'stroke-dasharray': '4 4' }));
  const dots = {}, names = {};
  for (const [key, c] of [['TL', CL], ['TR', CR], ['sL', CL], ['sR', CR], ['sT', COLOR.c]]) dots[key] = el('circle', { r: 5.5 * qg, fill: c, stroke: '#ffffff', 'stroke-width': 1.5 });
  const lab = (key, html, c) => { names[key] = halo(el('text', { 'font-size': 17 * Kg, 'font-weight': 700, fill: c })); names[key].innerHTML = html; };
  lab('TL', `${sub('<tspan font-style="italic" font-family="' + SERIF + '">T</tspan>', 'L')}`, CL);
  lab('TR', `${sub('<tspan font-style="italic" font-family="' + SERIF + '">T</tspan>', 'R')}`, CR);
  lab('sL', `Δ${sub('<tspan font-style="italic" font-family="' + SERIF + '">S</tspan>', 'L')}`, CL);
  lab('sR', `Δ${sub('<tspan font-style="italic" font-family="' + SERIF + '">S</tspan>', 'R')}`, CR);
  lab('sT', `Δ<tspan font-style="italic" font-family="${SERIF}">S</tspan>`, COLOR.c);
  // 그래프 칸 어디든 누르고 끌면 |Q|를 바꾼다.
  const pad = el('rect', { x: PT.L, y: PT.T, width: PT.R - PT.L, height: PS.B - PT.T, fill: 'transparent', style: 'cursor: ew-resize' });
  drag.graphs(pad, X => { ck.stop(); lift = 1; q = clamp(PT.vx(X) * 1000, 0, eq); draw(); });
  G = { k: Gk, root, PT, PS, L, cursor, dots, names, eq, Kg, qg };
  draw();
}

function draw() {
  if (!S || !G?.PT) return;
  const p = par(), sgn = Math.sign(p.TiL - p.TiR), s = blocks({ ...p, Q: sgn * q }), eq = G.eq, K = S.K;
  // 장면
  const lo = Math.min(p.TiL, p.TiR), hi = Math.max(p.TiL, p.TiR);
  S.faceL.setAttribute('fill', tColor(s.TL, lo, hi)); S.faceR.setAttribute('fill', tColor(s.TR, lo, hi));
  const up = lift * (S.Hi + S.wall);
  S.shutter.setAttribute('y', (S.by + S.wall - up).toFixed(1));
  S.shutter.setAttribute('opacity', (1 - 0.85 * lift).toFixed(2));
  S.shutter.style.display = lift >= 1 ? 'none' : '';
  const f = eq > 0 ? Math.abs(s.TL - s.TR) / Math.abs(p.TiL - p.TiR) : 0, on = lift >= 1 && f > 0.01;
  S.arrow.g.style.display = S.qLab.style.display = on ? '' : 'none';
  if (on) {
    const y = S.yb + 0.5 * S.bs, a = S.xL + S.bs + 6 * S.q2, b = S.xR - 6 * S.q2, from = sgn > 0 ? a : b, to = sgn > 0 ? b : a;
    const k2 = 0.35 + 0.65 * f;
    S.arrow.g.setAttribute('transform', `translate(0,${y.toFixed(1)}) scale(1,${k2.toFixed(3)}) translate(0,${(-y).toFixed(1)})`);
    S.arrow.set(from, y, to, y);
    S.arrow.g.style.opacity = (0.45 + 0.55 * f).toFixed(2);
    S.qLab.setAttribute('x', S.cx.toFixed(1)); S.qLab.setAttribute('y', (y - 22 * K * k2 - 4).toFixed(1));
  }
  // 그래프
  const { PT, PS, L, dots, names } = G, n = 120, xs = Array.from({ length: n + 1 }, (_, i) => eq * i / n);
  const pts = (P, f2, qs) => qs.map(u => `${P.gx(u / 1000).toFixed(1)},${P.gy(f2(blocks({ ...p, Q: sgn * u }))).toFixed(1)}`).join(' ');
  const done = xs.filter(u => u <= q).concat([q]);
  const F = { TL: [PT, b => b.TL], TR: [PT, b => b.TR], sL: [PS, b => b.dSL], sR: [PS, b => b.dSR], sT: [PS, b => b.dS] };
  for (const key in F) {
    const [P, g] = F[key];
    L[key][0].setAttribute('points', pts(P, g, xs));
    L[key][1].setAttribute('points', pts(P, g, done));
    dots[key].setAttribute('cx', P.gx(q / 1000).toFixed(1)); dots[key].setAttribute('cy', P.gy(g(s)).toFixed(1));
  }
  // 이름은 곡선 끝(평형) 오른쪽 아래·위에 단다. 온도 두 줄은 처음 값 옆(왼쪽)에 둔다.
  const nm = (key, x, y, anchor) => { names[key].setAttribute('x', x.toFixed(1)); names[key].setAttribute('y', y.toFixed(1)); names[key].setAttribute('text-anchor', anchor); };
  const T0 = blocks({ ...p, Q: 0 });
  // 두 줄 사이(쐐기 안)에 단다. 처음 온도가 가까워 쐐기가 이름 둘을 담지 못하면 높은 줄 이름은 위, 낮은 줄 이름은 아래(쐐기 밖)로 옮긴다.
  const wide = Math.abs(PT.gy(T0.TL) - PT.gy(T0.TR)) > 62 * G.Kg, hiL = T0.TL >= T0.TR;
  nm('TL', PT.L + 8 * G.qg, PT.gy(T0.TL) + ((hiL === wide) ? 22 : -9) * G.Kg, 'start');
  nm('TR', PT.L + 8 * G.qg, PT.gy(T0.TR) + ((!hiL === wide) ? 22 : -9) * G.Kg, 'start');
  // ΔS 세 곡선의 이름은 평형 끝 왼쪽에 단다. 가장 높은 곡선은 위, 가장 낮은 곡선은 아래, 가운데는 위에 두고 서로 22 px 이상 떨어뜨린다.
  const E = blocks({ ...p, Q: sgn * eq }), xe = PS.gx(eq / 1000), ends = [['sL', E.dSL], ['sR', E.dSR], ['sT', E.dS]].sort((u, v) => v[1] - u[1]);
  const ys = ends.map(([, v], i) => PS.gy(v) + (i === 2 ? 22 : -10) * G.Kg);
  for (let i = 1; i < 3; i++) ys[i] = Math.max(ys[i], ys[i - 1] + 22 * G.Kg);
  const over = ys[2] - (PS.B - 4);
  if (over > 0) for (let i = 2; i >= 0; i--) ys[i] = Math.min(ys[i], (i === 2 ? PS.B - 4 : ys[i + 1] - 22 * G.Kg));
  ends.forEach(([key], i) => { nm(key, xe - 6, ys[i], 'end'); names[key].style.display = eq > 0 ? '' : 'none'; });
  const X = PT.gx(q / 1000);
  [PT, PS].forEach((P, i) => { const c = G.cursor[i]; c.setAttribute('x1', X.toFixed(1)); c.setAttribute('x2', X.toFixed(1)); c.setAttribute('y1', P.T); c.setAttribute('y2', P.B); });
  $('sL').innerHTML = tex(`\\Delta S_L = ${fmt(s.dSL, 2)}\\ \\mathrm{J/K}`);
  $('sR').innerHTML = tex(`\\Delta S_R = ${fmt(s.dSR, 2)}\\ \\mathrm{J/K}`);
  $('sT').innerHTML = tex(`\\textcolor{#840025}{\\Delta S = \\Delta S_L + \\Delta S_R = ${fmt(s.dS, 2)}\\ \\mathrm{J/K}}`);
  $('TiLval').innerHTML = tex(`${p.TiL}\\ \\mathrm{K}`);
  $('TiRval').innerHTML = tex(`${p.TiR}\\ \\mathrm{K}`);
  $('mval').innerHTML = tex(`${fmt(p.m, 1)}\\ \\mathrm{kg}`);
}

function reset() { q = 0; lift = 0; draw(); }
// 칸막이를 LIFT 초 동안 들고, 그 뒤 |Q|가 평형값에 다가간다(dq/dt = (Q_eq − q)/TAU). 평형값의 0.1 % 안이면 평형에 닿은 것으로 한다.
const ck = clock({
  step(dt) {
    dt = Math.max(0, dt);   // 첫 프레임의 dt가 조금 음수일 수 있다
    const eq = Qeq();
    if (lift < 1) { lift = Math.min(1, lift + dt / LIFT); draw(); return true; }
    q += (eq - q) * (1 - Math.exp(-dt / TAU));
    if (eq - q < 1e-3 * eq || eq === 0) q = eq;
    draw();
    return q < eq;
  },
  reset,
  ended: () => lift >= 1 && q >= Qeq(),
});
for (const id of ['TiL', 'TiR', 'm']) $(id).addEventListener('input', () => { ck.stop(); q = 0; lift = 0; buildGraph(); draw(); });
draw();
