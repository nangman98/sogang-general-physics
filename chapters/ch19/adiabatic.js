// 19장 "단열 팽창" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 19.9.1처럼 단열 받침 위 단열 실린더에 이상 기체 n = 1.00 mol이 들어 있고
// 피스톤 위에 납 알갱이가 얹혀 있다. 처음 상태 i는 V_i = 0.0100 m³, T_i = 400 K다.
// 재생하면 알갱이를 하나씩 덜어 내며 부피가 0.0300 m³까지 천천히 늘어난다(1배속에서 약 6 s). 열 출입이 없으므로(Q = 0) 상태는 단열선
// pV^γ = 일정 (19.9.1)을 따라가고 p_iV_i^γ = pV^γ (19.9.2), T_iV_i^(γ−1) = TV^(γ−1) (19.9.4)이다.
// 피스톤을 위아래로 끌거나, 오른쪽 p-V 도표의 상태 점을 끌거나, slider로 부피를 바꾼다. 처음보다 작게 하면 알갱이를 다시 얹는 단열 압축이다.
// 피스톤 위 알갱이 수는 압력에 비례하게 그리고(알갱이와 피스톤의 무게가 기체 압력과 맞선다), 덜어 낸 알갱이는 옆 쟁반에 둔다.
// 실린더 속 분자 30개는 화면 속력이 √T에 비례해 움직인다(온도가 내려가면 느려진다).
// 읽기 카드는 p, T와 기체가 한 일 W = −ΔE_int = nC_V(T_i − T) (표 19.9.1, 19.7.9)다. 도표에서 V_i부터 지금 V까지 단열선 아래를 칠한 넓이가 W다.
// 기체는 교재 표 19.8.1의 단원자 기체(C_V = 3R/2, γ = 5/3)와 이원자 기체(C_V = 5R/2, γ = 7/5) 가운데 고른다.
// 등온선 p = nRT/V (19.2.6)는 200, 300, 400, 500 K이다. 물체·글자는 장면 크기에 맞춰 함께 키운다(배율 K).
import { KINDS, adiabatic, isotherm, rng } from './kinetic.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { paints, dragger, setSlider, plotFrame, halo, sym, clamp, SERIF } from './scenery.js';

const n = 1, Ti = 400, Vi = 0.01, V_MIN = 0.007, V_MAX = 0.03, P_TOP = 700, ISO = [200, 300, 400, 500];
const ROW = 9, P_PER = P_TOP / (5 * ROW), RATE = (V_MAX - Vi) / 6;   // 알갱이 하나가 맞서는 압력(kPa), 재생 때 부피 증가율(m³/s)
const $ = id => document.getElementById(id);
const kind = () => KINDS[$('kind').value];
let vol = Vi;   // 지금 부피(m³). slider는 0.0002 m³ 단위로 보여 주고, 재생 중에는 이어서 늘어난다.
const V = () => vol;
const now = () => adiabatic({ n, Ti, Vi, kind: kind(), V: V() });
const shots = p => Math.round(p / P_PER);   // 피스톤 위 알갱이 수
let S = null, G = null;
const drag = { scene: dragger($('scene')), graphs: dragger($('graphs')) };
// 분자 30개. 위치는 기체 칸 안의 비율, 방향은 각도, 속력 배수는 0.6–1.4.
// ↺를 누르면 같은 씨앗으로 다시 뽑아 처음 자리에 놓는다.
const mols = [];
function placeMols() {
  const rand = rng(11);
  mols.length = 0;
  for (let i = 0; i < 30; i++) mols.push({ x: rand(), y: rand(), a: 2 * Math.PI * rand(), s: 0.6 + 0.8 * rand() });
}
placeMols();

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.75 * w) / 240, 1, 1.8), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const CARD = 124, CARD_W = 236, tw = 14 * q, Wc = clamp(0.3 * w, 96, 230), Wo = Wc + 2 * tw, rs = Wc / (2 * ROW);
  const cx = Math.min(w - Wo / 2 - 0.62 * Wc - 30 * q, Math.max(0.46 * w, CARD_W + Wo / 2 + 16));
  const left = cx - Wc / 2, hs = 24 * q, standTop = h - 10 - hs, tb = 14 * q, floorY = standTop - tb, tp = 15 * q;
  const top = cx - Wo / 2 < CARD_W + 10 ? CARD + 12 : 14;   // 실린더 벽 위 끝(읽기 카드와 겹치면 그 아래로)
  const Hmax = floorY - top - tp - 4.6 * rs;                 // V = 0.0300 m³일 때 기체 칸 높이
  // 단열 받침과 실린더(벽과 바닥은 빗금 친 단열재)
  el('rect', { x: cx - Wo / 2 - 30 * q, y: standTop, width: Wo + 60 * q, height: hs, fill: 'url(#hatch)', stroke: '#8d826f', 'stroke-width': 1.5 });
  halo(el('text', { x: cx, y: standTop + hs / 2 + 5.5 * q, 'text-anchor': 'middle', 'font-size': 15 * q, fill: '#4a4033' }), 5).textContent = '단열';
  el('rect', { x: cx - Wo / 2, y: floorY, width: Wo, height: tb, fill: 'url(#hatch)', stroke: '#6f6655', 'stroke-width': 1.5 });
  for (const s of [-1, 1]) el('rect', { x: s < 0 ? cx - Wo / 2 : cx + Wc / 2, y: top, width: tw, height: floorY - top, fill: 'url(#hatch)', stroke: '#6f6655', 'stroke-width': 1.5 });
  const gas = el('rect', { x: left, width: Wc, fill: '#e3edf7' });
  const molLayer = el('g');
  const dots = mols.map(() => el('circle', { r: 4.2 * q, fill: 'url(#mol)' }, molLayer));
  // 피스톤과 그 위 알갱이 더미
  const piston = el('g', { style: 'cursor: ns-resize' });
  el('rect', { x: left, y: 0, width: Wc, height: tp, fill: 'url(#steel)', stroke: '#59636c', 'stroke-width': 1.5 }, piston);
  el('rect', { x: left, y: tp * 0.38, width: Wc, height: tp * 0.24, fill: '#7b858f', opacity: 0.5 }, piston);
  const pile = el('g', {}, piston);
  // 쟁반(덜어 낸 알갱이). 실린더 오른쪽 받침 높이에 둔다.
  const trW = 0.62 * Wc, trX = cx + Wo / 2 + 24 * q, trY = standTop;
  el('path', { d: `M${trX},${trY - 9 * q} L${trX + 5 * q},${trY} L${trX + trW - 5 * q},${trY} L${trX + trW},${trY - 9 * q}`, fill: '#cfd5da', stroke: '#6f7a84', 'stroke-width': 1.5 });
  const tray = el('g');
  // 실린더 속 기체의 몰수
  const lab = halo(el('text', { x: cx, y: floorY - 10 * q, 'text-anchor': 'middle', 'font-size': 15 * q, fill: '#2b3138' }));
  lab.innerHTML = `<tspan font-style="italic" font-family="${SERIF}" font-size="1.12em">n</tspan> = 1.00 mol`;
  S = { el, K, q, cx, left, Wc, floorY, tp, rs, Hmax, gas, dots, piston, pile, tray, trX, trW, trY, lab };
  // 피스톤을 끌면 피스톤이 손가락을 따라간다(누른 자리와 피스톤 사이 거리를 그대로 둔다).
  let off = null;
  piston.addEventListener('pointerdown', () => { off = null; });
  drag.scene(piston, (X, Y) => {
    const yb = pistonY();
    if (off === null) off = yb - Y;
    setSlider($('V'), V_MAX * (S.floorY - (Y + off)) / S.Hmax);
  });
  draw();
});
const pistonY = () => S.floorY - S.Hmax * V() / V_MAX;   // 피스톤 아랫면 높이

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.35), q = Math.sqrt(Kg);
  const P = plotFrame(k, { x: 0, y: 0, w, h, xr: [0, 0.035], yr: [0, P_TOP], xticks: [0, 0.01, 0.02, 0.03], yticks: [0, 100, 200, 300, 400, 500, 600, 700], K: Kg,
    xname: `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">V</tspan> (m³)`,
    yname: `<tspan font-style="italic" font-family="${SERIF}" font-size="1.15em">p</tspan> (kPa)`, color: COLOR.c });
  const g = P.g, curve = (f, a, b, m = 200) => Array.from({ length: m + 1 }, (_, i) => { const v = a + (b - a) * i / m; return `${P.gx(v).toFixed(1)},${P.gy(f(v)).toFixed(1)}`; }).join(' ');
  for (const T of ISO) {
    el('polyline', { points: curve(v => isotherm(n, T, v) / 1000, 0.002, 0.035), fill: 'none', stroke: '#9a9a9a', 'stroke-width': 1.4 }, g);
    halo(el('text', { x: P.gx(0.0312), y: P.gy(isotherm(n, T, 0.0312) / 1000) + 4.5 * Kg, 'font-size': 13.5 * Kg, fill: '#6b6b6b' }, g)).textContent = `${T} K`;
  }
  const area = el('path', { fill: COLOR.b, 'fill-opacity': 0.22 }, g);
  const full = el('polyline', { fill: 'none', stroke: COLOR.c, 'stroke-width': 1.6, 'stroke-opacity': 0.4, 'stroke-dasharray': '6 4' }, g);
  const path = el('polyline', { fill: 'none', stroke: COLOR.c, 'stroke-width': 3.5 * q, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, g);
  const Wl = halo(sym(el, 'W', { 'font-size': 22 * Kg, 'font-weight': 700, fill: COLOR.b, 'text-anchor': 'middle' }, g));
  P.frame();
  const iDot = el('circle', { r: 5 * q, fill: COLOR.ink });
  const iLab = halo(sym(el, 'i', { 'font-size': 20 * Kg, fill: COLOR.ink }));
  const dot = el('circle', { r: 8 * q, fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 2.5, style: 'cursor: ew-resize' });
  drag.graphs(dot, X => setSlider($('V'), P.vx(X)));
  G = { P, area, full, path, Wl, iDot, iLab, dot, curve, Kg, q };
  draw();
});

function draw() {
  if (!S || !G) return;
  const s = now(), v = V(), q = S.q, p = s.p / 1000;
  // 기체 칸, 피스톤, 알갱이 더미
  const yb = pistonY();
  S.gas.setAttribute('y', yb.toFixed(1)); S.gas.setAttribute('height', (S.floorY - yb).toFixed(1));
  S.piston.setAttribute('transform', `translate(0,${(yb - S.tp).toFixed(1)})`);
  const all = shots(adiabatic({ n, Ti, Vi, kind: kind(), V: V_MIN }).p / 1000), on = shots(p), rs = S.rs;
  const heap = (g, N, x0, y0, row) => {
    g.replaceChildren();
    for (let i = 0; i < N; i++) {
      const j = Math.floor(i / row), c = i % row, odd = j % 2;
      if (odd && c === row - 1) { N++; continue; }   // 홀수 줄은 하나 적다
      S.el('circle', { cx: x0 + rs + 2 * rs * c + odd * rs, cy: y0 - rs - j * 1.75 * rs, r: rs * 0.92, fill: 'url(#lead)', stroke: '#3e444a', 'stroke-width': 0.6 }, g);
    }
  };
  heap(S.pile, on, S.left, 0, ROW);
  heap(S.tray, Math.max(0, all - on), S.trX + 6 * q, S.trY - 3 * q, Math.max(3, Math.floor((S.trW - 12 * q) / (2 * rs))));
  S.lab.setAttribute('y', Math.min(S.floorY - 10 * q, yb + (S.floorY - yb) / 2 + 6 * q).toFixed(1));
  drawMols();
  // p-V 도표
  const { P } = G, f = u => adiabatic({ n, Ti, Vi, kind: kind(), V: u }).p / 1000;
  G.full.setAttribute('points', G.curve(f, V_MIN, V_MAX));
  G.path.setAttribute('points', G.curve(f, Vi, v, 120));
  G.area.setAttribute('d', `M${P.gx(Vi).toFixed(1)},${P.B} L${G.curve(f, Vi, v, 120).replaceAll(' ', ' L')} L${P.gx(v).toFixed(1)},${P.B} Z`);
  const wide = Math.abs(P.gx(v) - P.gx(Vi)) > 34 * G.Kg;
  G.Wl.style.display = wide ? '' : 'none';
  G.Wl.setAttribute('x', P.gx((Vi + v) / 2).toFixed(1)); G.Wl.setAttribute('y', (P.B - 0.3 * (P.B - P.gy(f((Vi + v) / 2)))).toFixed(1));
  G.iDot.setAttribute('cx', P.gx(Vi).toFixed(1)); G.iDot.setAttribute('cy', P.gy(f(Vi)).toFixed(1));
  G.iLab.setAttribute('x', (P.gx(Vi) - 16 * G.q).toFixed(1)); G.iLab.setAttribute('y', (P.gy(f(Vi)) - 6 * G.q).toFixed(1));
  G.dot.setAttribute('cx', P.gx(v).toFixed(1)); G.dot.setAttribute('cy', P.gy(p).toFixed(1));
  $('pval').innerHTML = tex(`\\textcolor{#840025}{p = ${fmt(p, 1)}\\ \\mathrm{kPa}}`);
  $('Tval').innerHTML = tex(`T = ${fmt(s.T, 0)}\\ \\mathrm{K}`);
  $('Wval').innerHTML = tex(`W = ${fmt(s.W, 0)}\\ \\mathrm{J}`);
  $('Vval').innerHTML = tex(`${v.toFixed(4)}\\ \\mathrm{m^3}`);
}

// 분자. 화면 속력은 처음 온도에서 장면 높이 비례 기준의 √(T/T_i)배다.
function drawMols() {
  const yb = pistonY(), H = S.floorY - yb, r = 4.2 * S.q;
  mols.forEach((m, i) => {
    S.dots[i].setAttribute('cx', (S.left + r + m.x * (S.Wc - 2 * r)).toFixed(1));
    S.dots[i].setAttribute('cy', (S.floorY - r - m.y * Math.max(0, H - 2 * r)).toFixed(1));
  });
}
function moveMols(dt) {
  const H = Math.max(10, S.floorY - pistonY()), base = 0.55 * S.Hmax * Math.sqrt(now().T / Ti);
  for (const m of mols) {
    m.x += Math.cos(m.a) * m.s * base * dt / S.Wc; m.y += Math.sin(m.a) * m.s * base * dt / H;
    if (m.x < 0 || m.x > 1) { m.x = clamp(m.x < 0 ? -m.x : 2 - m.x, 0, 1); m.a = Math.PI - m.a; }
    if (m.y < 0 || m.y > 1) { m.y = clamp(m.y < 0 ? -m.y : 2 - m.y, 0, 1); m.a = -m.a; }
  }
}

function reset() { vol = Vi; $('V').value = Vi; placeMols(); draw(); }
clock({
  step(dt) {
    dt = Math.max(0, dt);   // 첫 프레임의 dt가 조금 음수일 수 있다
    if (!S) return true;
    moveMols(dt);
    vol = Math.min(V_MAX, vol + RATE * dt);
    $('V').value = vol;
    draw();
    return vol < V_MAX;
  },
  reset,
  ended: () => vol >= V_MAX,
});
$('V').addEventListener('input', () => { vol = Number($('V').value); draw(); });
$('kind').addEventListener('input', draw);
draw();
