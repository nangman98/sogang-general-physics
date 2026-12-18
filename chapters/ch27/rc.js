// 27장 "RC 회로" 시뮬레이션(공용 틀 core/simshell.js, 장면 그림 scenery.js, 측정 도우미 lab.js, 계산 circuit.js, 2026-12-08 고침).
// 학생이 알아내는 것: 충전에서 q가 Cℰ의 63 %(1 − 1/e)에 이르는 시각, 곧 시간 상수 τ는 R과 C의 곱이다(27.4.7).
// 왼쪽 장면은 기전력 ℰ인 이상적인 전지, 칼 스위치 S, 저항 R, 축전기 C의 회로다(교재 그림 27.4.1). 스위치를 a에 닫으면 전지, R, C가 한 고리가 되어 충전되고
// b에 닫으면 전지가 빠지고 R과 C만의 고리가 되어 방전된다. 스위치 날을 누르거나 아래 선택으로 바꾸며 재생 중에도 바꿀 수 있다.
// 전하는 정확한 해로 진행한다. 충전 q = Cℰ + (q₀ − Cℰ)e^{−t/RC} (q₀ = 0이면 27.4.4), 방전 q = q₀e^{−t/RC} (27.4.10). 전류 i = dq/dt는 방전 때 음수다.
// 축전기 위 판의 + 표시(주황 채움)와 아래 판의 − 표시(하늘색 채움) 개수는 q/(C × 24 V)에 비례한다(가장 많을 때 12개).
// 전하 운반자(노란 점)는 전류가 흐르는 고리에서 전류 방향으로 움직이고 속력은 R 양끝 전위차 |i|R에 비례한다(1 V에 초당 12 px).
// 오른쪽 위는 q-t 그래프다. 시간축 끝은 4RC 이상인 가장 작은 1·2·5 값이고 1× 배속에서 화면 10 s에 지나간다. τ 점선은 긋지 않는다.
// 그래프를 누르거나 끌면 검정 커서가 그 시각으로 가고 커서 시각의 q/Cℰ (%)를 적는다. "기록"은 연속 기록이다. 켜 두고 커서를 63 %에 맞추면
// 0.3 s마다 오른쪽 아래 로그 그래프에 (RC, 커서 시각)을 찍는다(같은 RC의 점은 새 값으로 바꾼다). 기준선은 τ = RC (27.4.7) 직선이다. 점이 둘 이상이면 잰 τ/RC의 평균을 적는다.
// R은 10 Ω–1 MΩ, C는 1 nF–1 mF이고 slider는 로그 눈금이다. ℰ, R, C를 바꾸면 충전을 처음부터 다시 시작한다(기록은 남는다).
// ↺는 ℰ, R, C, 스위치를 처음 값으로 돌리고 기록을 지운다.
// 읽기 칸은 q(빨간 식), 커서 시각, 커서 시각의 q/Cℰ다(2026-12-09 i를 뺌, 전류는 장면 화살표로 본다).
// 커서는 처음에 시간축 가운데(대개 63 %가 아닌 곳)에 있다. 커서 시각의 q/Cℰ가 63.2 % ± 1.5 %p 안에 있고 그 시각까지 스위치를 a에서
// 옮기지 않았을 때만 점을 찍는다. 그 밖에는 기록이 켜져 있는 동안 이유를 짧게 적는다. 기준선 τ = RC는 체크로 켠다(처음에 꺼 둠).
import { rcAdvance, rcCurrent, tau, sigTex, sigTxt } from './circuit.js';
import { COLOR, tex as tex0 } from '../../core/simkit.js';
const tex = s => tex0(s).replace(/<mi mathvariant="normal">Z<\/mi><mi mathvariant="normal">Z<\/mi><mi mathvariant="normal">M<\/mi><mi mathvariant="normal">U<\/mi>/g, '<mi mathvariant="normal">μ</mi>').replaceAll('ZZMU', 'μ');   // 단위 앞붙이 μ를 세워 쓴다(KaTeX \\mu는 기울어짐)
import { stage, clock, bigArrow, nice, stepOf, minus, condLine } from '../../core/simshell.js';
import { paints, scaleOf, sym, txt, wire, joint, battery, resistor, carriers, halo, INK } from './scenery.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numTxt, italic, recPlot, legend, GREEN, BLACK } from './lab.js';

const $ = id => document.getElementById(id);
const E = () => Number($('E').value), R = () => 10 ** Number($('R').value), C = () => 10 ** Number($('C').value);
const cond = condLine;   // 조건이 이론 쪽 빨간 식과 다를 때 읽기 칸에 그 조건의 식(core/simshell.js)
const sw = () => $('sw').value, SCREEN = 10, CUR = COLOR.vel, QC = COLOR.b, IC = COLOR.vel;
const START = { E: 12, R: 4, C: -4 }, TARGET = 100 * (1 - Math.exp(-1)), TOL = 1.5;   // %, 맞춤 허용 %p
let lastSw = null;   // 마지막으로 스위치를 옮긴 순간의 { t, q }
let S = null, G = null, t = 0, q = 0, hist = [{ t: 0, q: 0, i: 0 }], tEnd = 5, cur = 0.5, recs = [], swAt = Infinity;   // cur: 커서 시각(tEnd에 대한 비율), recs: 기록, swAt: 스위치를 처음 옮긴 시각

// 단위 앞붙이. 값 x(기본 단위)를 1 이상 1000 미만이 되게 나눈 [배수, 앞붙이 TeX, 앞붙이 글자].
const PRE = [[1e6, '\\mathrm{M}', 'M'], [1e3, '\\mathrm{k}', 'k'], [1, '', ''], [1e-3, '\\mathrm{m}', 'm'], [1e-6, '\\mathrm{ZZMU}', 'µ'], [1e-9, '\\mathrm{n}', 'n'], [1e-12, '\\mathrm{p}', 'p']];
const pre = x => PRE.find(([f]) => Math.abs(x) >= f * 0.9995) ?? PRE[PRE.length - 1];
const siTex = (x, u) => {   // u는 단위 TeX. 시간은 1 s 이상이면 앞붙이 없이 쓴다.
  if (x === 0) return `0\\ ${u}`;
  const [f, p] = u === '\\mathrm{s}' && Math.abs(x) >= 1 ? [1, ''] : pre(x);
  return `${sigTex(x / f)}\\ ${p}${u}`;
};

function restart() { t = 0; q = 0; swAt = Infinity; lastSw = null; $('sw').value = 'a'; tEnd = nice(4 * tau(R(), C()), 1e-12); hist = [{ t: 0, q: 0, i: rcCurrent(0, 'a', E(), R(), C()) }]; buildGraphs(); draw(); }

stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h), sq = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg27)' });
  fill();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect(), cb = rb.bottom - box.top;
  const X0 = Math.max(70 * K, 0.13 * w), X1 = w - Math.max(145 * K, 0.2 * w), Y0 = cb + 54 * K, Y1 = h - 30 * K, H = Y1 - Y0;
  el('rect', { x: X0 - 50 * K, y: Y0 - 32 * K, width: X1 - X0 + 150 * K, height: H + 58 * K, rx: 10, fill: 'url(#board27)', stroke: '#cdbb98', 'stroke-width': 1 });
  // 스위치. 접점 a(위)와 b(아래), 날의 축 P. a는 전지 + 극으로, b는 아래 도선으로 잇는다.
  const Xa = X0 + 0.22 * (X1 - X0), Ya = Y0, Yb = Y0 + 0.3 * H, Px = Xa + Math.min(80 * K, 0.17 * (X1 - X0)), Py = (Ya + Yb) / 2;
  const bat = [Y0 + 0.75 * H, Y0 + 0.45 * H], Rx = [Px + 0.18 * (X1 - Px), Px + 0.78 * (X1 - Px)], cap = Y0 + 0.62 * H, gap = 7 * K, pw = 46 * K;
  const g = el('g');
  wire(el, g, [[X0, bat[1]], [X0, Ya], [Xa, Ya]], K);
  wire(el, g, [[Xa, Yb], [Xa, Y1]], K);
  wire(el, g, [[Px, Py], [Rx[0], Py]], K);
  wire(el, g, [[Rx[1], Py], [X1, Py], [X1, cap - gap]], K);
  wire(el, g, [[X1, cap + gap], [X1, Y1], [X0, Y1], [X0, bat[0]]], K);
  joint(el, g, Xa, Y1, K);
  battery(el, g, X0, bat[1], bat[0], K);
  resistor(el, g, Rx[0], Py, Rx[1], Py, K, 0.7);
  sym(el, INK, 'ℰ', '', 22 * sq, g, { x: X0 + 34 * K, y: (bat[0] + bat[1]) / 2 + 8 * K, 'font-family': 'Cambria Math, STIX Two Math, serif' });
  sym(el, INK, 'R', '', 21 * sq, g, { x: (Rx[0] + Rx[1]) / 2, y: Py - 18 * K });
  sym(el, INK, 'C', '', 21 * sq, g, { x: X1 - pw / 2 - 18 * K, y: cap + 7 * K });
  // 축전기 판
  for (const y of [cap - gap, cap + gap]) el('rect', { x: X1 - pw / 2, y: y - (y < cap ? 5 * K : 0), width: pw, height: 5 * K, rx: 1.5, fill: 'url(#plate27)', stroke: '#4b5258', 'stroke-width': 1 }, g);
  // 접점과 축(놋쇠 단자)
  for (const [x, y, nm] of [[Xa, Ya, 'a'], [Xa, Yb, 'b']]) {
    el('rect', { x: x - 7 * K, y: y - 7 * K, width: 14 * K, height: 14 * K, rx: 3, fill: 'url(#cap27)', stroke: '#5a4223', 'stroke-width': 1 }, g);
    if (nm === 'a') txt(el, nm, x, y - 13 * K, 17 * sq, g, { 'text-anchor': 'middle', 'font-weight': 700 });
    else txt(el, nm, x - 14 * K, y + 6 * K, 17 * sq, g, { 'text-anchor': 'end', 'font-weight': 700 });
  }
  el('circle', { cx: Px, cy: Py, r: 7 * K, fill: 'url(#cap27)', stroke: '#5a4223', 'stroke-width': 1 }, g);
  txt(el, 'S', Px + 4 * K, Py + 26 * K, 17 * sq, g, { 'font-weight': 700 });
  const blade = el('g', { style: 'cursor: pointer' });
  el('line', { x1: Px, y1: Py, x2: Xa, y2: Ya, stroke: '#4b5258', 'stroke-width': 6 * K, 'stroke-linecap': 'round' }, blade);
  el('line', { x1: Px, y1: Py, x2: Xa, y2: Ya, stroke: '#c9d0d6', 'stroke-width': 3 * K, 'stroke-linecap': 'round' }, blade);
  el('circle', { cx: (Px + Xa) / 2, cy: (Py + Ya) / 2, r: 7 * K, fill: '#2d3640', stroke: '#111111', 'stroke-width': 1 }, blade);
  el('circle', { cx: (Px + Xa) / 2, cy: (Py + Ya) / 2, r: 24 * K, fill: '#ffffff', 'fill-opacity': 0.01 }, blade);
  blade.addEventListener('click', () => { $('sw').value = sw() === 'a' ? 'b' : 'a'; $('sw').dispatchEvent(new Event('change')); });
  // 전류 화살표(R 위), 판 위 전하 표시, V_C 글
  const A = { bw: 5 * K, hl: 13 * K, hw: 16 * K };
  S = { k, el, K, sq, X0, X1, Xa, Ya, Yb, Px, Py, Rx, cap, gap, pw, blade, bat, Y1,
    ar: bigArrow(k, CUR, A), li: sym(el, CUR, 'i', '', 20 * sq), signs: el('g'), vc: txt(el, '', X1 + pw / 2 + 12 * K, cap + 6 * K, 16 * sq),
    flow: carriers(el, undefined, K), ph: 0 };
  el('g').appendChild(blade);
  draw();
});

stage($('graphs'), k => {
  G = { k };
  const svg = $('graphs');
  // q 칸 위를 누르거나 끌면 커서가 그 시각으로 간다. 커서 손잡이는 방향키로도 옮긴다(가로 1/200씩).
  let down = false;
  const at = ev => { if (!G.panel) return; const p = k.toSvg(ev); cur = Math.max(0, Math.min(1, (p.x - G.L) / (G.Rt - G.L))); draw(); };
  svg.addEventListener('pointerdown', ev => { const p = k.toSvg(ev); if (!G.panel || p.y < G.panel.T - 10 || p.y > G.panel.B + 24) return; down = true; svg.setPointerCapture(ev.pointerId); at(ev); });
  svg.addEventListener('pointermove', ev => { if (down) at(ev); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { down = false; });
  buildGraphs(); draw();
});

// 위 칸은 q-t 그래프와 끄는 커서, 아래 칸은 기록한 (RC, 잰 τ) 점의 로그 그래프. 단위 앞붙이는 칸의 최댓값으로 고른다.
function buildGraphs() {
  if (!G) return;
  const { k } = G, { w, h } = k, layer = G.layer ?? (G.layer = k.el('g'));
  layer.replaceChildren();
  const el = (n, a = {}, p = layer) => k.el(n, a, p), kk = { ...k, el };
  const L = 66, Rt = w - 22, T = 30, B = T + Math.min(220, 0.4 * h), fs = 13;
  const gx = u => L + (Rt - L) * u / tEnd, qf = C() * E(), [fq, , sq] = pre(qf);
  const P = { T, B, f: fq, hi: qf / fq };
  P.gy = v => B - (B - T) * (v / fq / P.hi * 0.88 + 0.04);
  el('rect', { x: L, y: T, width: Rt - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const st = stepOf(0, P.hi);
  for (let v = 0; v <= P.hi + 1e-9; v += st) {
    const Y = P.gy(v * fq);
    el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: INK });
    el('text', { x: L - 9, y: Y + 4, 'text-anchor': 'end', 'font-size': fs, fill: '#555555' }).textContent = minus(+v.toPrecision(6));
  }
  el('text', { x: L, y: T - 9, 'font-size': 16, fill: QC }).innerHTML = `${italic('q')} (${sq}C)`;
  const [ft, , stx] = tEnd >= 1 ? [1, '', ''] : pre(tEnd), ts = stepOf(0, tEnd / ft);
  P.tl = [];   // 가로 눈금 글. 커서 손잡이가 덮으면 숨긴다
  for (let u = 0; u <= tEnd / ft * (1 + 1e-9); u += ts) {
    el('line', { x1: gx(u * ft), y1: B, x2: gx(u * ft), y2: B + 5, stroke: INK });
    const tx = el('text', { x: gx(u * ft), y: B + 19, 'text-anchor': 'middle', 'font-size': fs, fill: '#555555' });
    tx.textContent = minus(+u.toPrecision(6)); P.tl.push([gx(u * ft), tx]);
  }
  el('text', { x: Rt, y: B + 38, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = `${italic('t')} (${stx}s)`;
  el('line', { x1: L, x2: Rt, y1: P.gy(qf), y2: P.gy(qf), stroke: QC, 'stroke-width': 1.2, 'stroke-dasharray': '6 4' });
  halo(el('text', { x: Rt - 6, y: P.gy(qf) + 20, 'text-anchor': 'end', 'font-size': 16, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: QC }), 3).textContent = 'Cℰ';
  P.trail = el('polyline', { fill: 'none', stroke: QC, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
  P.dot = el('circle', { r: 4.5, fill: QC });
  P.now = el('line', { y1: T, y2: B, stroke: '#b5b5b5', 'stroke-dasharray': '4 4' });
  // 커서. 세로선과 q 높이의 가로 점선, 아래 손잡이, 위 글
  P.cx = el('line', { y1: T, y2: B, stroke: BLACK, 'stroke-width': 1.6 });
  P.cy = el('line', { x1: L, stroke: BLACK, 'stroke-width': 1, 'stroke-dasharray': '3 3' });
  P.handle = el('path', { fill: BLACK, style: 'cursor: ew-resize', tabindex: 0, role: 'slider', 'aria-label': '커서 시각, 방향키로 옮김' });
  P.handle.addEventListener('keydown', ev => { const d = { ArrowRight: 1, ArrowLeft: -1 }[ev.key]; if (!d) return; ev.preventDefault(); cur = Math.max(0, Math.min(1, cur + d / 200)); draw(); });
  P.ct = halo(el('text', { y: T + 18, 'font-size': 14, fill: INK }), 3);
  // 기록 그래프
  const T2 = B + 92;
  G.rp = recPlot(kk, { L, T: T2, R: Rt, B: h - 48, xname: `${italic('R')}${italic('C')} (s)`, yname: `잰 시간 상수 ${italic('τ')} (s)`, id: 'clip27c', log: [true, true] });
  legend(kk, Rt, T2 - 30, [{ kind: 'now', text: '지금' }, { kind: 'dot', text: '기록' }]);
  G.refKey = legend(kk, Rt - 130, T2 - 30, [{ kind: 'line', color: GREEN, text: `${italic('τ')} = ${italic('R')}${italic('C')} (27.4.7)` }]);
  G.fitTxt = halo(el('text', { x: L + 10, y: T2 + 22, 'font-size': 14, fill: INK }), 3);
  Object.assign(G, { gx, panel: P, L, Rt });
}

// 기록 그래프의 로그 축 끝(10의 거듭제곱). 지금 RC와 기록을 모두 담고 적어도 두 자릿수를 보인다.
function decades(vals) {
  let lo = Math.floor(Math.log10(Math.min(...vals)) - 0.3), hi = Math.ceil(Math.log10(Math.max(...vals)) + 0.3);
  if (hi - lo < 2) { lo -= 1; hi += 1; }
  return [10 ** lo, 10 ** hi];
}
// 커서 시각의 전하(기록한 점 사이를 잇는다). 아직 지나지 않은 시각이면 null
function qAt(u) {
  if (u > t + 1e-15) return null;
  for (let j = 1; j < hist.length; j++) if (hist[j].t >= u) { const a = hist[j - 1], b = hist[j], f = b.t > a.t ? (u - a.t) / (b.t - a.t) : 1; return a.q + (b.q - a.q) * f; }
  return hist[hist.length - 1].q;
}

// 커서가 충전 곡선의 63 %에 맞았는가. 맞지 않으면 이유 글을 돌려준다.
function aimed() {
  const tc = cur * tEnd, qc = qAt(tc);
  if (!(tc > 0) || qc === null) return '곡선 위에 커서를 둬야 기록됨';
  if (tc > swAt) return '스위치를 a에 둬야 기록됨';
  if (Math.abs(100 * qc / (C() * E()) - TARGET) > TOL) return '커서를 63 %에 맞춰야 기록됨';
  return '';
}
function fill() {
  // 스위치를 옮긴 뒤에는 그 순간을 새 t = 0, 그때 전하를 q_0으로 둔 식(27.4.10 방전, 충전은 처음 전하가 q_0인 해)
  cond(!lastSw ? '' : sw() === 'b' ? `b로 바꾼 순간부터 ${tex('q = q_0e^{-t/RC}')} (27.4.10)`
    : Math.abs(lastSw.q) > 1e-15 ? `a로 바꾼 순간부터 ${tex('q = C\\mathscr{E} + (q_0 - C\\mathscr{E})e^{-t/RC}')}` : '');
  $('qval').innerHTML = `전하 ${tex(`\\textcolor{#840025}{q = ${siTex(q, '\\mathrm{C}')}}`)}`;
  const tc = cur * tEnd, qc = qAt(tc);
  $('ival').innerHTML = `커서 ${tex(`t = ${siTex(tc, '\\mathrm{s}')}`)}`;
  $('tauval').innerHTML = `커서 ${qc === null ? tex('q/C\\mathscr{E} = \\text{—}') : tex(`q/C\\mathscr{E} = ${num(100 * qc / (C() * E()))}\\ \\%`)}`;
  $('tval').innerHTML = tex(`t = ${siTex(t, '\\mathrm{s}')}`);
  $('Eval').innerHTML = tex(`${sigTex(E())}\\ \\mathrm{V}`);
  $('Rval').innerHTML = tex(siTex(R(), '\\Omega'));
  $('Cval').innerHTML = tex(siTex(C(), '\\mathrm{F}'));
}

function draw() {
  fill();
  if (S) {
    const { el, K, Xa, Ya, Yb, Px, Py, Rx, X0, X1, cap, gap, pw, bat, Y1 } = S, i = rcCurrent(q, sw(), E(), R(), C());
    // 스위치 날
    const ty = sw() === 'a' ? Ya : Yb, ang = Math.atan2(ty - Py, Xa - Px) - Math.atan2(Ya - Py, Xa - Px);
    S.blade.setAttribute('transform', `rotate(${(ang * 180 / Math.PI).toFixed(2)} ${Px.toFixed(1)} ${Py.toFixed(1)})`);
    // 전류 화살표(R 위, 크기는 i/(ℰ/R)에 비례)
    const rel = i * R() / E(), mx = (Rx[0] + Rx[1]) / 2, l = 70 * K * rel, y = Py - 44 * K;
    S.ar.set(mx - l / 2, y, mx + l / 2, y);
    S.li.setAttribute('x', mx + l / 2 + (l >= 0 ? 14 : -14) * K); S.li.setAttribute('y', y + 7 * K); S.li.style.display = Math.abs(l) > 8 ? '' : 'none';
    // 판의 전하 표시
    S.signs.replaceChildren();
    const nq = Math.round(12 * q / (C() * 24)), r0 = 5.5 * S.sq;
    for (let j = 0; j < nq; j++) {
      const cols = Math.min(nq, 6), row = Math.floor(j / 6), col = j % 6, x = X1 - pw / 2 + pw * (col + 0.5) / cols;
      for (const [yy, fillc, s] of [[cap - gap - 5 * K - r0 - 2 - row * 2.2 * r0, '#E69F00', '+'], [cap + gap + 5 * K + r0 + 2 + row * 2.2 * r0, '#56B4E9', '−']]) {
        el('circle', { cx: x, cy: yy, r: r0, fill: fillc, stroke: '#000000', 'stroke-width': 0.8 }, S.signs);
        el('text', { x, y: yy + r0 * 0.45, 'text-anchor': 'middle', 'font-size': r0 * 1.5, 'font-weight': 700, fill: '#1a1a1a' }, S.signs).textContent = s;
      }
    }
    S.vc.innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">V</tspan><tspan font-size="0.75em" dy="4" font-style="italic" font-family="Times New Roman, serif">C</tspan><tspan dy="-4"> = ${sigTxt(q / C())} V</tspan>`;
    // 전하 운반자. 충전 고리는 + 극 → a → S → R → C 위 판, C 아래 판 → − 극. 방전 고리는 C 위 판 → R → S → b → 아래 도선 → C 아래 판(전류 음수면 반대로).
    const charge = [[[X0, bat[1]], [X0, Ya], [Xa, Ya], [Px, Py], [Rx[0], Py]], [[Rx[1], Py], [X1, Py], [X1, cap - gap - 4]], [[X1, cap + gap + 4], [X1, Y1], [X0, Y1], [X0, bat[0]]]];
    const dis = [[[X1, cap - gap - 4], [X1, Py], [Rx[1], Py]], [[Rx[0], Py], [Px, Py], [Xa, Yb], [Xa, Y1], [X1, Y1], [X1, cap + gap + 4]]];
    S.flow.set((sw() === 'a' ? charge : dis).map(pts => ({ pts, off: S.ph })), 0, 30 * K);
  }
  if (G?.panel) {
    const P = G.panel, gx = G.gx;
    P.trail.setAttribute('points', hist.map(p => `${gx(p.t).toFixed(1)},${P.gy(p.q).toFixed(1)}`).join(' '));
    const last = hist[hist.length - 1];
    P.dot.setAttribute('cx', gx(last.t)); P.dot.setAttribute('cy', P.gy(last.q));
    P.now.setAttribute('x1', gx(t)); P.now.setAttribute('x2', gx(t));
    const tc = cur * tEnd, X = gx(tc), qc = qAt(tc);
    for (const [a, v] of [['x1', X], ['x2', X]]) P.cx.setAttribute(a, v);
    P.cy.style.display = qc === null ? 'none' : '';
    if (qc !== null) { P.cy.setAttribute('x2', X); P.cy.setAttribute('y1', P.gy(qc)); P.cy.setAttribute('y2', P.gy(qc)); }
    P.handle.setAttribute('d', `M${X},${P.B + 2} l-8,14 h16 z`);
    for (const [x0, tx] of P.tl) tx.style.visibility = Math.abs(x0 - X) < 16 ? 'hidden' : '';
    P.ct.textContent = `${sigTxt(tc)} s` + (qc === null ? '' : `, ${sigTxt(100 * qc / (C() * E()))} %`);
    const right = X > (G.L + G.Rt) / 2;
    P.ct.setAttribute('x', X + (right ? -8 : 8)); P.ct.setAttribute('text-anchor', right ? 'end' : 'start');
    const RC = tau(R(), C()), xr = decades([RC, ...recs.map(c => c.RC)]), yr = decades([RC, ...recs.map(c => c.tau)]);
    const lo = Math.min(xr[0], yr[0]), hi = Math.max(xr[1], yr[1]);
    const on = $('ref').checked;
    G.refKey.style.display = on ? '' : 'none';
    G.rp.draw({ xr: [lo, hi], yr: [lo, hi], curves: on ? [{ f: x => x, color: GREEN }] : [], pts: recs.map(c => ({ x: c.RC, y: c.tau })), cur: { x: RC, y: tc > 0 ? tc : lo } });
    const ok = recs.length >= 2;
    G.fitTxt.style.display = ok ? '' : 'none';
    if (ok) G.fitTxt.textContent = `기록 점의 잰 τ/RC 평균 ${numTxt(recs.reduce((s, c) => s + c.tau / c.RC, 0) / recs.length)}`;
  }
}

const ck = clock({
  step(dt) {
    const d = Math.min(dt * tEnd / SCREEN, tEnd - t), n = 8;
    // 화면 한 프레임을 n 조각으로 나눠 기록한다(곡선이 매끄럽게). 각 조각은 정확한 해다.
    for (let j = 0; j < n; j++) { q = rcAdvance(q, sw(), E(), R(), C(), d / n); t += d / n; hist.push({ t, q, i: rcCurrent(q, sw(), E(), R(), C()) }); }
    if (tEnd - t < 1e-12 * tEnd) t = tEnd;
    if (S) S.ph += Math.min(360, 12 * Math.abs(rcCurrent(q, sw(), E(), R(), C())) * R()) * S.K * dt;   // 고리마다 꺾은선을 실제 전류 방향으로 잡았다
    draw();
    return t < tEnd;
  },
  reset() { for (const key in START) $(key).value = START[key]; $('ref').checked = false; recs = []; cur = 0.5; restart(); },
  ended: () => t >= tEnd,
});
// 스위치를 바꾸면 그 순간의 전하에서 이어 간다. 기록에 같은 시각의 점을 더해 i 그래프가 세로로 뛴다.
$('sw').addEventListener('change', () => { if (swAt === Infinity) swAt = t; lastSw = { t, q }; hist.push({ t, q, i: rcCurrent(q, sw(), E(), R(), C()) }); draw(); });
for (const id of ['E', 'R', 'C']) $(id).addEventListener('input', () => { restart(); if (!ck.running) ck.start(); });
$('ref').addEventListener('change', draw);
// 연속 기록. 켜 두면 0.3 s마다 지금 RC와 커서 시각(학생이 잰 τ)을 찍는다. 같은 RC의 점은 앞의 값을 바꾸고, 값도 같으면 건너뛴다.
// 켤 때 충전이 멈춰 있으면 재생한다. 충전이 끝난 뒤면 재생하지 않는다(재생 단추는 끝난 충전을 처음으로 돌리며 기록을 지운다).
autoRecord({ every: 0.3, ready: aimed, clock: { get running() { return ck.running || t >= tEnd; }, start: () => ck.start() }, take() {
  const c = { RC: tau(R(), C()), tau: cur * tEnd };
  const j = recs.findIndex(d => Math.abs(d.RC / c.RC - 1) < 1e-9);
  if (j >= 0 && recs[j].tau === c.tau) return false;
  if (j >= 0) recs[j] = c; else { recs.push(c); if (recs.length > 60) recs.shift(); }
  draw(); return true;
} });
restart();
