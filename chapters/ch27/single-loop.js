// 27장 "단일 고리 회로" 시뮬레이션(공용 틀 core/simshell.js, 장면 그림 scenery.js, 계산 circuit.js).
// 왼쪽 장면은 내부 저항 r과 기전력 ℰ인 실제 전지(점선 상자)에 저항 R을 이은 회로다(교재 그림 27.1.4a). 전류 i는 시계 방향이고
// 전류 방향으로 움직이는 전하 운반자(노란 점)의 속력은 i에 비례한다(화면에서 1 A에 초당 24 px, 초당 360 px에서 멈춘다).
// 주황 점은 점 a에서 출발해 회로를 시계 방향으로 한 바퀴 8 s에 돌고(1× 배속) 끝없이 반복한다. 점을 끌어 회로 위 아무 곳에나 둘 수 있다.
// 오른쪽 그래프는 a에서 시계 방향으로 회로를 따라 간 길이에 따른 전위 V이고 V_a = 0으로 잡는다(교재 그림 27.1.4b).
// 전지를 지나며 ℰ만큼 오르고 r에서 ir, R에서 iR만큼 내려 a로 돌아오면 0이다(고리 법칙 27.1.3). 그래프의 점은 주황 점의 전위다.
// 읽기 칸은 i(빨간 식), 단자 전위차 V = ℰ − ir (27.1.13), P = iV (27.1.14)와 P_r = i²r (27.1.16)이다.
import { singleLoop, sigTex } from './circuit.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, nice } from '../../core/simshell.js';
import { paints, scaleOf, sym, txt, wire, joint, battery, resistor, polyLen, pointAt, nearestS, carriers, yTicks, INK } from './scenery.js';

const LAP = 8, CUR = COLOR.vel, PROBE = '#D55E00';
const $ = id => document.getElementById(id);
const E = () => Number($('E').value), r = () => Number($('r').value), R = () => Number($('R').value);
let S = null, G = null, s = 0, phase = 0;   // s: 주황 점이 a에서 시계 방향으로 간 길이(px), phase: 전하 운반자 위치(px)

fill();
stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg27)' });
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const cb = rb.bottom - box.top;
  // 회로 사각형. 왼쪽 변에 아래부터 a, 전지, r, b. 오른쪽 변에 R.
  const X0 = Math.max(80 * K, 0.16 * w), X1 = w - Math.max(90 * K, 0.16 * w), Y0 = cb + 46 * K, Y1 = h - 34 * K, H = Y1 - Y0;
  el('rect', { x: X0 - 50 * K, y: Y0 - 26 * K, width: X1 - X0 + 100 * K, height: H + 52 * K, rx: 10, fill: 'url(#board27)', stroke: '#cdbb98', 'stroke-width': 1 });
  const ya = Y0 + 0.94 * H, yb = Y0 + 0.06 * H, bat = [Y0 + 0.84 * H, Y0 + 0.5 * H], rr = [Y0 + 0.4 * H, Y0 + 0.16 * H], RR = [Y0 + 0.24 * H, Y0 + 0.76 * H];
  // 시계 방향 고리(a에서 위로). 각 부품의 시작과 끝 길이를 기록해 전위 그래프와 전하 운반자에 쓴다.
  const loop = [[X0, ya], [X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, ya]];
  const sOf = (x, y) => nearestS(loop, [x, y]);
  const marks = { bat: [sOf(X0, bat[0]), sOf(X0, bat[1])], r: [sOf(X0, rr[0]), sOf(X0, rr[1])], b: sOf(X0, yb), R: [sOf(X1, RR[0]), sOf(X1, RR[1])], L: polyLen(loop) };
  const g = el('g');
  el('rect', { x: X0 - 40 * K, y: Y0 + 0.11 * H, width: 92 * K, height: 0.78 * H, rx: 6, fill: 'none', stroke: '#6f6f6f', 'stroke-width': 1.3, 'stroke-dasharray': '6 5' }, g);
  wire(el, g, [[X0, bat[1]], [X0, rr[0]]], K);
  wire(el, g, [[X0, rr[1]], [X0, Y0], [X1, Y0], [X1, RR[0]]], K);
  wire(el, g, [[X1, RR[1]], [X1, Y1], [X0, Y1], [X0, bat[0]]], K);
  battery(el, g, X0, bat[1], bat[0], K);
  resistor(el, g, X0, rr[0], X0, rr[1], K, 0.8);
  resistor(el, g, X1, RR[0], X1, RR[1], K, 0.7);
  joint(el, g, X0, ya, K); joint(el, g, X0, yb, K);
  const fs = 17 * Math.sqrt(K);
  txt(el, 'a', X0 - 14 * K, ya + 6 * K, fs, g, { 'text-anchor': 'end', 'font-weight': 700 });
  txt(el, 'b', X0 - 14 * K, yb + 6 * K, fs, g, { 'text-anchor': 'end', 'font-weight': 700 });
  sym(el, INK, 'r', '', 21 * Math.sqrt(K), g, { x: X0 + 30 * K, y: (rr[0] + rr[1]) / 2 + 7 * K });
  sym(el, INK, '\u2130', '', 22 * Math.sqrt(K), g, { x: X0 + 32 * K, y: (bat[0] + bat[1]) / 2 + 8 * K, 'font-family': 'Cambria Math, STIX Two Math, serif' });
  sym(el, INK, 'R', '', 21 * Math.sqrt(K), g, { x: X1 + 30 * K, y: (RR[0] + RR[1]) / 2 + 7 * K });
  // 전류 방향 화살표(위 도선 오른쪽, 아래 도선 왼쪽)
  const A = { bw: 5 * K, hl: 13 * K, hw: 16 * K }, mx = (X0 + X1) / 2, al = Math.min(70 * K, 0.25 * (X1 - X0));
  const up = bigArrow(k, CUR, A), dn = bigArrow(k, CUR, A);
  up.set(mx - al / 2, Y0 - 16 * K, mx + al / 2, Y0 - 16 * K); dn.set(mx + al / 2, Y1 + 16 * K, mx - al / 2, Y1 + 16 * K);
  const li = sym(el, CUR, 'i', '', 20 * Math.sqrt(K), undefined, { x: mx + al / 2 + 14 * K, y: Y0 - 10 * K });
  const lo = sym(el, CUR, 'i', '', 20 * Math.sqrt(K), undefined, { x: mx - al / 2 - 14 * K, y: Y1 + 22 * K });
  S = { k, el, K, loop, marks, up, dn, li, lo, flow: carriers(el, undefined, K), pieces: [] };
  // 전하 운반자가 다니는 도선 구간(부품 위는 지나지 않는다). off는 고리 위 시작 길이의 음수다.
  const piece = (a, b) => { const pts = [pointAt(loop, a)]; for (let i = 1; i < loop.length; i++) { const si = nearestS(loop, loop[i]); if (si > a && si < b) pts.push(loop[i]); } pts.push(pointAt(loop, b)); return { pts, off: -a }; };
  S.pieces = [piece(0, marks.bat[0]), piece(marks.bat[1], marks.r[0]), piece(marks.r[1], marks.R[0]), piece(marks.R[1], marks.L)];
  // 회로를 도는 점(끌 수 있다)
  S.dot = el('circle', { r: 8 * K, fill: PROBE, stroke: '#ffffff', 'stroke-width': 2.5, style: 'cursor: grab' });
  let drag = false;
  S.dot.addEventListener('pointerdown', ev => { ev.preventDefault(); drag = true; S.dot.setPointerCapture(ev.pointerId); });
  S.dot.addEventListener('pointermove', ev => { if (!drag) return; const p = k.toSvg(ev); s = nearestS(loop, [p.x, p.y]); draw(); });
  for (const e of ['pointerup', 'pointercancel']) S.dot.addEventListener(e, () => { drag = false; });
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k;
  const L = 62, Rt = w - 30, T = 34, B = h - 58;
  G = { k, el, L, Rt, T, B, g: el('g') };
  draw();
});

// a에서 시계 방향으로 길이 u만큼 간 곳의 전위(V_a = 0)
function potential(u) {
  const { i } = singleLoop(E(), r(), R()), m = S.marks, lin = (u0, u1, v0, v1) => v0 + (v1 - v0) * (u - u0) / (u1 - u0);
  if (u <= m.bat[0]) return 0;
  if (u <= m.bat[1]) return lin(m.bat[0], m.bat[1], 0, E());
  if (u <= m.r[0]) return E();
  if (u <= m.r[1]) return lin(m.r[0], m.r[1], E(), E() - i * r());
  if (u <= m.R[0]) return E() - i * r();
  if (u <= m.R[1]) return lin(m.R[0], m.R[1], E() - i * r(), 0);
  return 0;
}

function drawGraph() {
  const { el, L, Rt, T, B, g } = G, m = S.marks, fs = 13;
  g.replaceChildren();
  // 가로는 고리 위 길이를 구간마다 늘이거나 줄여 옮긴다(부품 구간을 넓게). 구간 끝 길이 knots와 그래프 위 비율 W.
  const knots = [0, m.bat[0], m.bat[1], m.r[0], m.r[1], m.R[0], m.R[1], m.L], W = [0, 1, 2.2, 2.7, 3.9, 5.9, 7.1, 8.1].map(v => v / 8.1);
  const gx = u => { let j = 1; while (j < knots.length - 1 && u > knots[j]) j++; const f = (u - knots[j - 1]) / (knots[j] - knots[j - 1] || 1); return L + (Rt - L) * (W[j - 1] + (W[j] - W[j - 1]) * Math.max(0, Math.min(1, f))); };
  const top = nice(Math.max(E(), 1), 1), gy = v => B - (B - T) * (v + 0.06 * top) / (1.12 * top);
  el('rect', { x: L, y: T, width: Rt - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 }, g);
  yTicks(el, g, L, 0, top, gy, fs);
  el('line', { x1: L, x2: Rt, y1: gy(0), y2: gy(0), stroke: '#d0d0d0' }, g);
  el('text', { x: L, y: T - 10, 'font-size': 16, fill: PROBE }, g).innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">V</tspan> (V)`;
  // 부품 구간을 옅게 칠하고 이름을 단다
  const band = (u0, u1, name) => {
    el('rect', { x: gx(u0), y: T, width: gx(u1) - gx(u0), height: B - T, fill: '#f1ece2' }, g);
    el('text', { x: (gx(u0) + gx(u1)) / 2, y: B + 38, 'text-anchor': 'middle', 'font-size': 15, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#555555' }, g).textContent = name;
  };
  band(m.bat[0], m.bat[1], '\u2130'); band(m.r[0], m.r[1], 'r'); band(m.R[0], m.R[1], 'R');
  el('rect', { x: L, y: T, width: Rt - L, height: B - T, fill: 'none', stroke: INK, 'stroke-width': 1.2 }, g);
  for (const [u, name] of [[0, 'a'], [m.b, 'b'], [m.L, 'a']]) {
    el('line', { x1: gx(u), y1: B, x2: gx(u), y2: B + 5, stroke: INK }, g);
    el('text', { x: gx(u), y: B + 20, 'text-anchor': 'middle', 'font-size': 15, 'font-weight': 700, fill: INK }, g).textContent = name;
  }
  const pts = [0, m.bat[0], m.bat[1], m.r[0], m.r[1], m.R[0], m.R[1], m.L].map(u => [gx(u), gy(potential(u))]);
  el('polyline', { points: pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), fill: 'none', stroke: PROBE, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, g);
  el('line', { x1: gx(s), x2: gx(s), y1: T, y2: B, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' }, g);
  el('circle', { cx: gx(s), cy: gy(potential(s)), r: 6, fill: PROBE, stroke: '#ffffff', 'stroke-width': 2 }, g);
}

function fill() {
  const q = singleLoop(E(), r(), R());
  $('ival').innerHTML = tex(`\\textcolor{#840025}{i = ${sigTex(q.i)}\\ \\mathrm{A}}`);
  const nr = innerWidth < 700;   // 좁은 화면에서는 읽기 칸 식을 줄인다
  $('Vval').innerHTML = `${nr ? '' : '단자 전위차 '}${tex(`V = \\mathscr{E} - ir = ${sigTex(q.V)}\\ \\mathrm{V}`)}`;
  $('Pval').innerHTML = tex(`P = ${nr ? '' : 'iV = '}${sigTex(q.P)}\\ \\mathrm{W},\\ \\ P_r = ${nr ? '' : 'i^2r = '}${sigTex(q.Pr)}\\ \\mathrm{W}`);
  $('Eval').innerHTML = tex(`${sigTex(E())}\\ \\mathrm{V}`);
  $('rval').innerHTML = tex(`${sigTex(r())}\\ \\Omega`);
  $('Rval').innerHTML = tex(`${sigTex(R())}\\ \\Omega`);
}

function draw() {
  fill();
  if (!S) return;
  const { i } = singleLoop(E(), r(), R()), on = i > 1e-9;
  for (const e of [S.up.g, S.dn.g, S.li, S.lo]) e.style.display = on ? '' : 'none';
  S.flow.set(S.pieces, phase);
  const [x, y] = pointAt(S.loop, s);
  S.dot.setAttribute('cx', x.toFixed(1)); S.dot.setAttribute('cy', y.toFixed(1));
  S.dot.parentNode.appendChild(S.dot);   // 점을 맨 위로
  if (G) drawGraph();
}

clock({
  step(dt) {
    if (!S) return true;
    const { i } = singleLoop(E(), r(), R());
    s = (s + S.marks.L * dt / LAP) % S.marks.L;
    phase += Math.min(360, 24 * i) * S.K * dt;
    draw();
    return true;
  },
  reset() { s = 0; phase = 0; draw(); },
});
for (const id of ['E', 'r', 'R']) $(id).addEventListener('input', draw);
