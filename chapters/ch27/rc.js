// 27장 "RC 회로" 시뮬레이션(공용 틀 core/simshell.js, 장면 그림 scenery.js, 계산 circuit.js).
// 왼쪽 장면은 기전력 ℰ인 이상적인 전지, 칼 스위치 S, 저항 R, 축전기 C의 회로다(교재 그림 27.4.1). 스위치를 a에 닫으면 전지, R, C가 한 고리가 되어 충전되고
// b에 닫으면 전지가 빠지고 R과 C만의 고리가 되어 방전된다. 스위치 날을 누르거나 아래 선택으로 바꾸며 재생 중에도 바꿀 수 있다.
// 전하는 정확한 해로 진행한다. 충전 q = Cℰ + (q₀ − Cℰ)e^{−t/RC} (q₀ = 0이면 27.4.4), 방전 q = q₀e^{−t/RC} (27.4.10). 전류 i = dq/dt는 방전 때 음수다.
// 축전기 위 판의 + 표시(주황 채움)와 아래 판의 − 표시(하늘색 채움) 개수는 q/(C × 24 V)에 비례한다(가장 많을 때 12개).
// 전하 운반자(노란 점)는 전류가 흐르는 고리에서 전류 방향으로 움직이고 속력은 R 양끝 전위차 |i|R에 비례한다(1 V에 초당 12 px).
// 오른쪽은 같은 시간축의 q-t, i-t 그래프이고 τ = RC마다 점선을 긋는다. 시간축 끝은 4τ 이상인 가장 작은 1·2·5 값이고 1× 배속에서 화면 10 s에 지나간다.
// R은 10 Ω–1 MΩ, C는 1 nF–1 mF이고 slider는 로그 눈금이다. ℰ, R, C를 바꾸면 처음으로 돌아간다. 읽기 칸은 q(빨간 식), i, τ다.
import { rcAdvance, rcCurrent, tau, sigTex, sigTxt } from './circuit.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, nice, stepOf, minus } from '../../core/simshell.js';
import { paints, scaleOf, sym, txt, wire, joint, battery, resistor, carriers, halo, INK } from './scenery.js';

const $ = id => document.getElementById(id);
const E = () => Number($('E').value), R = () => 10 ** Number($('R').value), C = () => 10 ** Number($('C').value);
const sw = () => $('sw').value, SCREEN = 10, CUR = COLOR.vel, QC = COLOR.b, IC = COLOR.vel;
let S = null, G = null, t = 0, q = 0, hist = [{ t: 0, q: 0, i: 0 }], tEnd = 5;

// 단위 앞붙이. 값 x(기본 단위)를 1 이상 1000 미만이 되게 나눈 [배수, 앞붙이 TeX, 앞붙이 글자].
const PRE = [[1e6, '\\mathrm{M}', 'M'], [1e3, '\\mathrm{k}', 'k'], [1, '', ''], [1e-3, '\\mathrm{m}', 'm'], [1e-6, '\\mu', 'µ'], [1e-9, '\\mathrm{n}', 'n'], [1e-12, '\\mathrm{p}', 'p']];
const pre = x => PRE.find(([f]) => Math.abs(x) >= f * 0.9995) ?? PRE[PRE.length - 1];
const siTex = (x, u) => {   // u는 단위 TeX. 시간은 1 s 이상이면 앞붙이 없이 쓴다.
  if (x === 0) return `0\\ ${u}`;
  const [f, p] = u === '\\mathrm{s}' && Math.abs(x) >= 1 ? [1, ''] : pre(x);
  return `${sigTex(x / f)}\\ ${p}${u}`;
};

function restart() { t = 0; q = 0; $('sw').value = 'a'; tEnd = nice(4 * tau(R(), C()), 1e-12); hist = [{ t: 0, q: 0, i: rcCurrent(0, 'a', E(), R(), C()) }]; buildGraphs(); draw(); }

stage($('scene'), k => {
  const { el, w, h } = k, K = scaleOf(w, h), sq = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg27)' });
  fill();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect(), cb = rb.bottom - box.top;
  const X0 = Math.max(70 * K, 0.13 * w), X1 = w - Math.max(110 * K, 0.2 * w), Y0 = cb + 54 * K, Y1 = h - 30 * K, H = Y1 - Y0;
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

stage($('graphs'), k => { G = { k }; buildGraphs(); draw(); });

// 그래프 두 칸(q, i). 시간축 끝 tEnd, τ마다 점선. 단위 앞붙이는 칸의 최댓값으로 고른다.
function buildGraphs() {
  if (!G) return;
  const { k } = G, { w, h } = k, layer = G.layer ?? (G.layer = k.el('g'));
  layer.replaceChildren();
  const el = (n, a = {}, p = layer) => k.el(n, a, p);
  const L = 66, Rt = w - 24, top = 30, bot = h - 46, gap = 40, ph = (bot - top - gap) / 2, fs = 13;
  const gx = u => L + (Rt - L) * u / tEnd, T0 = tau(R(), C()), qf = C() * E(), i0 = E() / R();
  const [fq, pq, sq] = pre(qf), [fi, pi, si] = pre(i0);
  const panels = [
    { key: 'q', T: top, lo: 0, hi: qf / fq, f: fq, name: `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">q</tspan> (${sq}C)`, color: QC },
    { key: 'i', T: top + ph + gap, lo: -i0 / fi, hi: i0 / fi, f: fi, name: `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">i</tspan> (${si}A)`, color: IC },
  ];
  for (const p of panels) {
    p.B = p.T + ph;
    const pad = 0.08 * (p.hi - p.lo);
    p.gy = v => p.B - (p.B - p.T) * (v / p.f - p.lo + pad) / (p.hi - p.lo + 2 * pad);
    el('rect', { x: L, y: p.T, width: Rt - L, height: ph, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
    const st = stepOf(p.lo, p.hi);
    for (let v = Math.ceil(p.lo / st - 1e-9) * st; v <= p.hi + 1e-9; v += st) {
      const Y = p.gy(v * p.f);
      el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: INK });
      el('text', { x: L - 9, y: Y + 4, 'text-anchor': 'end', 'font-size': fs, fill: '#555555' }).textContent = minus(+v.toPrecision(6));
    }
    if (p.lo < 0) el('line', { x1: L, x2: Rt, y1: p.gy(0), y2: p.gy(0), stroke: '#d0d0d0' });
    el('text', { x: L, y: p.T - 9, 'font-size': 16, fill: p.color }).innerHTML = p.name;
    for (let m = 1; m * T0 <= tEnd * (1 + 1e-9); m++) {
      el('line', { x1: gx(m * T0), x2: gx(m * T0), y1: p.T, y2: p.B, stroke: '#9a9a9a', 'stroke-dasharray': '2 4' });
      if (p.key === 'q') halo(el('text', { x: gx(m * T0), y: p.B - 7, 'text-anchor': 'middle', 'font-size': 14, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#555555' }), 3).textContent = m === 1 ? 'τ' : `${m}τ`;
    }
    p.trail = el('polyline', { fill: 'none', stroke: p.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    p.dot = el('circle', { r: 4.5, fill: p.color });
  }
  // q 칸의 Cℰ 선
  const P0 = panels[0];
  el('line', { x1: L, x2: Rt, y1: P0.gy(qf), y2: P0.gy(qf), stroke: QC, 'stroke-width': 1.2, 'stroke-dasharray': '6 4' });
  halo(el('text', { x: Rt - 6, y: P0.gy(qf) + 20, 'text-anchor': 'end', 'font-size': 16, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: QC }), 3).textContent = 'Cℰ';
  const B = panels[1].B, st = stepOf(0, tEnd);
  for (let u = 0; u <= tEnd * (1 + 1e-9); u += st) {
    el('line', { x1: gx(u), y1: B, x2: gx(u), y2: B + 5, stroke: INK });
    el('text', { x: gx(u), y: B + 19, 'text-anchor': 'middle', 'font-size': fs, fill: '#555555' }).textContent = minus(+u.toPrecision(6));
  }
  el('text', { x: Rt, y: B + 38, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">t</tspan> (s)`;
  G.cursor = panels.map(p => el('line', { y1: p.T, y2: p.B, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' }));
  Object.assign(G, { gx, panels });
}

function fill() {
  const i = rcCurrent(q, sw(), E(), R(), C());
  $('qval').innerHTML = `전하 ${tex(`\\textcolor{#840025}{q = ${siTex(q, '\\mathrm{C}')}}`)}`;
  $('ival').innerHTML = `전류 ${tex(`i = ${siTex(i, '\\mathrm{A}')}`)}`;
  $('tauval').innerHTML = `시간 상수 ${tex(`\\tau = RC = ${siTex(tau(R(), C()), '\\mathrm{s}')}`)}`;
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
  if (G?.panels) {
    const [P, Q] = G.panels;
    P.trail.setAttribute('points', hist.map(p => `${G.gx(p.t).toFixed(1)},${P.gy(p.q).toFixed(1)}`).join(' '));
    Q.trail.setAttribute('points', hist.map(p => `${G.gx(p.t).toFixed(1)},${Q.gy(p.i).toFixed(1)}`).join(' '));
    const last = hist[hist.length - 1];
    P.dot.setAttribute('cx', G.gx(last.t)); P.dot.setAttribute('cy', P.gy(last.q));
    Q.dot.setAttribute('cx', G.gx(last.t)); Q.dot.setAttribute('cy', Q.gy(last.i));
    for (const c of G.cursor) { c.setAttribute('x1', G.gx(t)); c.setAttribute('x2', G.gx(t)); }
  }
}

clock({
  step(dt) {
    const d = Math.min(dt * tEnd / SCREEN, tEnd - t), n = 8;
    // 화면 한 프레임을 n 조각으로 나눠 기록한다(곡선이 매끄럽게). 각 조각은 정확한 해다.
    for (let j = 0; j < n; j++) { q = rcAdvance(q, sw(), E(), R(), C(), d / n); t += d / n; hist.push({ t, q, i: rcCurrent(q, sw(), E(), R(), C()) }); }
    if (tEnd - t < 1e-12 * tEnd) t = tEnd;
    if (S) S.ph += Math.min(360, 12 * Math.abs(rcCurrent(q, sw(), E(), R(), C())) * R()) * S.K * dt;   // 고리마다 꺾은선을 실제 전류 방향으로 잡았다
    draw();
    return t < tEnd;
  },
  reset: restart,
  ended: () => t >= tEnd,
});
// 스위치를 바꾸면 그 순간의 전하에서 이어 간다. 기록에 같은 시각의 점을 더해 i 그래프가 세로로 뛴다.
$('sw').addEventListener('change', () => { hist.push({ t, q, i: rcCurrent(q, sw(), E(), R(), C()) }); draw(); });
for (const id of ['E', 'R', 'C']) $(id).addEventListener('input', restart);
restart();
