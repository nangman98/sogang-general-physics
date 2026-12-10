// 37장 "상대론적 운동 에너지" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "운동 에너지를 아무리 늘려도 속력은 c를 넘지 않는다."
// 베르토치(Bertozzi) 실험처럼 전자총에서 나온 입자(전자 또는 양성자)를 가속 전압 V로 가속해 운동 에너지 K = eV를 준다. 가속관 안의 움직임은
// 식 (37.6.13)이 아니라 일정한 힘 F와 p = γmv (37.6.2)로 시간 단계마다 푼다(relativity.js accelerate). 입자는 비행관의 두 검출기 D1, D2 사이
// 8.40 m를 지나고 D1이 켠 타이머를 D2가 멈춘다. 잰 시간 Δt로 v = 8.40 m/Δt를 구한다. 위 칸에는 D1에서 함께 떠난 빛 펄스가 간다.
// "기록"은 연속 기록이다. 켜 두면 입자가 D2에 닿아 Δt를 잰 뒤 (K/mc², v/c)를 오른쪽 그래프에 찍는다. 가속 전압을 바꿔 가면 점이 이어진다. ½mv²로 기대한 속력 √(2K/m)(초록 점선)은 c를 넘지만 잰 점은 c 점선 아래 식 (37.6.13) 곡선 위에 놓인다.
// slider는 K/mc²의 상용로그(10⁻²–10²)다. "식 (37.6.13)"을 켜면(처음에는 꺼 둔다) 그 곡선과 범례를 보인다.
// ↺는 입자, 가속 전압, 체크를 처음 값으로 돌리고 기록을 지운다. 세로축 0 눈금 숫자는 가로축 10⁻² 숫자와 겹쳐 적지 않는다.
import { accelerate, PARTICLES, FLIGHT, C } from './relativity.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { clamp, halo, it, text, texNum, svgNum, plotFrame, qname, SERIF } from './scenery.js';

const ACC = 0.8, RUN = 1.2, HOLD = 0.8;   // 가속 구간 화면 시간, 빛이 비행관을 지나는 화면 시간, 쉬는 시간(s, 1배속)
const REL = '#D55E00', CLS = '#009E73';
const $ = id => document.getElementById(id);
const P = () => PARTICLES[$('part').value];
const K = () => P().mc2 * 10 ** Number($('W').value);   // MeV
let tt = 0, S = null, G = null, done = false, recs = [], run = null;   // tt 이번 회의 화면 시각(s)
const unit = x => (x < 1 ? ['keV', 1e3] : x < 1000 ? ['MeV', 1] : ['GeV', 1e-3]);
const vunit = x => (x < 1 ? ['kV', 1e3] : x < 1000 ? ['MV', 1] : ['GV', 1e-3]);
// 지금 설정으로 가속관을 돌린 결과(설정마다 한 번)
function result() {
  const key = `${$('part').value}${$('W').value}`;
  if (!run || run.key !== key) { const a = accelerate(K(), P().mc2); run = { key, ...a, dt: FLIGHT / (a.beta * C) }; }
  return run;
}
const flightScreen = () => RUN / result().beta;   // 비행관을 지나는 화면 시간

function reads() {
  const r = result(), [u, f] = unit(K()), [vu, vf] = vunit(K());
  $('Kval').innerHTML = tex(`\\textcolor{#840025}{K = eV = ${texNum(K() * f)}\\ \\mathrm{${u}}}`);
  $('tval').innerHTML = `타이머 ${tex(`\\Delta t = ${done ? texNum(r.dt * 1e9) : '\\ldots'}\\ \\mathrm{ns}`)}`;
  $('bval').innerHTML = tex(`v = \\dfrac{8.40\\ \\mathrm{m}}{\\Delta t} = ${done ? texNum(FLIGHT / r.dt / C) : '\\ldots'}\\,c`);
  $('Wval').innerHTML = tex(`${texNum(K() * vf)}\\ \\mathrm{${vu}}`);
}
reads();

stage($('scene'), k => {
  const { el, w, h } = k, q = clamp(Math.min(w / 640, h / 420), 0.8, 1.35);
  const card = document.querySelector('.readout'), cb = card.offsetTop + card.offsetHeight;
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="pipe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa4ae"/><stop offset="0.12" stop-color="#e3e7eb"/><stop offset="0.2" stop-color="#f7f9fb" stop-opacity="0.7"/><stop offset="0.8" stop-color="#e6edf3" stop-opacity="0.7"/><stop offset="0.88" stop-color="#d3d9df"/><stop offset="1" stop-color="#7f8a95"/></linearGradient>
    <linearGradient id="flange" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d8792"/><stop offset="0.5" stop-color="#d8dde2"/><stop offset="1" stop-color="#6d7782"/></linearGradient>
    <radialGradient id="pulse"><stop offset="0" stop-color="#F0E442" stop-opacity="0.95"/><stop offset="1" stop-color="#F0E442" stop-opacity="0"/></radialGradient>
    <radialGradient id="ballE" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#c9e7f9"/><stop offset="1" stop-color="#56B4E9"/></radialGradient>
    <radialGradient id="ballP" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffe0a3"/><stop offset="1" stop-color="#E69F00"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const ph = 50 * q, lh = 32 * q, top = Math.max(cb + 34 * q, (h - ph - lh - 120 * q) / 2 + 10 * q);
  const yl = top, yp = top + lh + 34 * q;   // 빛 칸, 입자 칸 윗변
  const xg = 14 * q, xa = Math.round(0.28 * w), xd1 = xa + 26 * q, xd2 = w - 30 * q;
  // 빛 칸(비행 구간만)
  el('rect', { x: xd1 - 6 * q, y: yl, width: xd2 - xd1 + 12 * q, height: lh, rx: 5 * q, fill: 'url(#pipe)', stroke: '#59636c', 'stroke-width': 1.1 });
  // 전자총, 가속관(고리 전극), 비행관
  el('rect', { x: xg, y: yp - 6 * q, width: 34 * q, height: ph + 12 * q, rx: 4, fill: '#4a525b', stroke: '#1f2327' });
  el('rect', { x: xg + 34 * q, y: yp, width: xd2 - xg - 34 * q + 6 * q, height: ph, rx: 6 * q, fill: 'url(#pipe)', stroke: '#59636c', 'stroke-width': 1.2 });
  for (let x = xg + 48 * q; x < xa; x += 18 * q) el('rect', { x, y: yp - 7 * q, width: 7 * q, height: ph + 14 * q, rx: 2, fill: 'url(#flange)', stroke: '#3d454d', 'stroke-width': 0.8 });
  halo(text(el, '가속관', { x: (xg + 34 * q + xa) / 2, y: yp + ph + 24 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#333' }));
  // 검출기 D1, D2
  for (const [x, n] of [[xd1, 1], [xd2, 2]]) {
    el('line', { x1: x, x2: x, y1: yl - 8 * q, y2: yp + ph + 8 * q, stroke: COLOR.ink, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' });
    el('rect', { x: x - 9 * q, y: yp + ph + 4 * q, width: 18 * q, height: 14 * q, rx: 2, fill: '#3e454d', stroke: '#111' });
    halo(text(el, `D<tspan baseline-shift="sub" font-size="0.7em">${n}</tspan>`, { x, y: yp + ph + 36 * q, 'text-anchor': 'middle', 'font-size': 15 * q, fill: COLOR.ink }));
  }
  // 8.40 m 치수와 타이머
  const ydim = yl - 18 * q;
  el('path', { d: `M${xd1},${ydim - 5 * q} v${10 * q} M${xd1},${ydim} H${xd2} M${xd2},${ydim - 5 * q} v${10 * q}`, stroke: COLOR.ink, 'stroke-width': 1.2, fill: 'none' });
  halo(text(el, '8.40 m', { x: (xd1 + xd2) / 2, y: ydim - 6 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: COLOR.ink }));
  const tx = (xd1 + xd2) / 2, ty = yp + ph + 52 * q;
  el('rect', { x: tx - 74 * q, y: ty, width: 148 * q, height: 30 * q, rx: 4, fill: '#20262c', stroke: '#000' });
  const timer = el('text', { x: tx, y: ty + 21 * q, 'text-anchor': 'middle', 'font-size': 16 * q, fill: '#ffffff', 'font-variant-numeric': 'tabular-nums' });
  el('line', { x1: xd1, y1: yp + ph + 18 * q, x2: tx - 74 * q, y2: ty + 15 * q, stroke: '#666', 'stroke-width': 1 });
  el('line', { x1: xd2, y1: yp + ph + 18 * q, x2: tx + 74 * q, y2: ty + 15 * q, stroke: '#666', 'stroke-width': 1 });
  const pulse = el('g');
  el('ellipse', { rx: 22 * q, ry: 12 * q, fill: 'url(#pulse)' }, pulse);
  el('ellipse', { rx: 7 * q, ry: 5 * q, fill: '#F0E442', stroke: '#000000', 'stroke-width': 1.2 }, pulse);
  const clab = halo(text(el, it('c'), { 'font-size': 18 * q, 'font-weight': 700, fill: COLOR.ink, 'text-anchor': 'middle' }));
  const ball = el('g');
  S = { el, w, h, q, xg, xa, xd1, xd2, yl, yp, ph, lh, timer, pulse, clab, ball };
  ballPaint(); draw();
});
function ballPaint() {
  if (!S) return;
  const { el, q } = S, e = $('part').value === 'electron';
  S.ball.replaceChildren();
  el('circle', { r: 11 * q, fill: `url(#${e ? 'ballE' : 'ballP'})`, stroke: '#000000', 'stroke-width': 1.3 }, S.ball);
  el('text', { y: 5.5 * q, 'text-anchor': 'middle', 'font-size': 17 * q, 'font-weight': 700, fill: COLOR.ink }, S.ball).textContent = e ? '−' : '+';
}

// 기록 그래프. 가로 log(K/mc²), 세로 v/c
stage($('graphs'), k => {
  const { el, w, h } = k;
  const F = plotFrame(k, { x: 0, y: 30, w, h: h - 30, xr: [-2, 2], yr: [0, 2], xticks: [-2, -1, 0, 1, 2], yticks: [0, 0.5, 1, 1.5, 2],
    xfmt: v => `10<tspan baseline-shift="super" font-size="0.75em">${String(v).replace('-', '−')}</tspan>`,
    xname: `${qname('K')}/${qname('mc')}²`, yname: `${qname('v')}/${qname('c')}`, yfmt: v => (v === 0 ? '' : String(v)) });
  const refG = el('g', {}, F.g), refL = el('g');
  const pts = fn => Array.from({ length: 241 }, (_, i) => { const x = -2 + 4 * i / 240, kk = 10 ** x; return `${F.gx(x).toFixed(1)},${F.gy(Math.min(2.2, fn(kk))).toFixed(1)}`; }).join(' ');
  el('polyline', { points: pts(kk => Math.sqrt(2 * kk)), fill: 'none', stroke: CLS, 'stroke-width': 2.4, 'stroke-dasharray': '8 5' }, F.g);
  el('polyline', { points: pts(kk => Math.sqrt(1 - 1 / (1 + kk) ** 2)), fill: 'none', stroke: REL, 'stroke-width': 2.6 }, refG);
  el('line', { x1: F.L, x2: F.R, y1: F.gy(1), y2: F.gy(1), stroke: COLOR.ink, 'stroke-width': 1.4, 'stroke-dasharray': '6 5' }, F.g);
  G = { k, F, refG, refL, dots: el('g', {}, F.g), now: el('circle', { r: 7, fill: 'none', stroke: COLOR.vel, 'stroke-width': 2.5 }, F.g) };
  F.frame();
  halo(text(el, `${it('v')} = ${it('c')}`, { x: F.L + 8, y: F.gy(1) - 7, 'font-size': 14, fill: COLOR.ink }));
  const lg = (y, mk, txt, p) => { mk(F.L + 22, y, p); text(el, txt, { x: F.L + 40, y: y + 5, 'font-size': 14, fill: COLOR.ink }, p); };
  lg(F.T + 18, (x, y) => el('line', { x1: x - 11, x2: x + 11, y1: y, y2: y, stroke: CLS, 'stroke-width': 2.4, 'stroke-dasharray': '6 4' }), `${it('K')} = ½${it('mv')}² (37.6.12)로 기대한 속력`);
  lg(F.T + 40, (x, y) => el('circle', { cx: x, cy: y, r: 5, fill: COLOR.ink }), '기록');
  lg(F.T + 62, (x, y) => el('circle', { cx: x, cy: y, r: 7, fill: 'none', stroke: COLOR.vel, 'stroke-width': 2.5 }), '지금 잰 값');
  lg(F.T + 84, (x, y, p) => el('line', { x1: x - 11, x2: x + 11, y1: y, y2: y, stroke: REL, 'stroke-width': 2.6 }, p), `${it('K')} = ${it('mc')}²(${it('γ')} − 1) (37.6.13)`, refL);
  drawGraph();
});
function drawGraph() {
  if (!G) return;
  const { k, F } = G, r = result();
  for (const g of [G.refG, G.refL]) g.style.display = $('ref').checked ? '' : 'none';
  G.dots.replaceChildren();
  for (const p of recs) k.el('circle', { cx: F.gx(p.x), cy: F.gy(p.y), r: 5, fill: COLOR.ink, stroke: '#ffffff', 'stroke-width': 1 }, G.dots);
  G.now.style.display = done ? '' : 'none';
  if (done) k.set(G.now, { cx: F.gx(Number($('W').value)), cy: F.gy(FLIGHT / r.dt / C) });
}

function draw() {
  if (!S) return;
  const { q, xg, xa, xd1, xd2, yl, yp, ph, lh } = S, set = (e, a) => { for (const [kk, v] of Object.entries(a)) e.setAttribute(kk, typeof v === 'number' ? v.toFixed(1) : v); };
  const r = result(), fs = flightScreen();
  let xp, xl = null, tphys = 0;
  if (tt < ACC) { const u = tt / ACC; xp = xg + 40 * q + (xd1 - xg - 40 * q) * u * u; }
  else {
    const u = Math.min(1, (tt - ACC) / fs);
    xp = xd1 + (xd2 - xd1) * u; tphys = u * r.dt;
    const ul = Math.min(1, (tt - ACC) / RUN); xl = xd1 + (xd2 - xd1) * ul;
    if (u >= 1) done = true;
  }
  set(S.ball, { transform: `translate(${xp.toFixed(1)},${(yp + ph / 2).toFixed(1)})` });
  S.pulse.style.display = S.clab.style.display = xl === null ? 'none' : '';
  if (xl !== null) { set(S.pulse, { transform: `translate(${xl.toFixed(1)},${(yl + lh / 2).toFixed(1)})` }); set(S.clab, { x: xl - 30 * q, y: yl + lh / 2 + 6 * q }); }
  S.timer.textContent = `Δt = ${tphys > 0 ? (tphys * 1e9 >= 100 ? (tphys * 1e9).toFixed(1) : (tphys * 1e9).toFixed(2)) : '0.00'} ns`;
  reads(); drawGraph();
}

function reset() { tt = 0; done = false; draw(); }
const ck = clock({
  step(dt) { tt += dt; if (tt >= ACC + flightScreen() + HOLD) tt = 0; draw(); },
  reset() { recs = []; $('part').value = 'electron'; $('W').value = 0.29; $('ref').checked = false; ballPaint(); reset(); },
});
$('W').addEventListener('input', () => { tt = 0; done = false; draw(); reads(); drawGraph(); });
$('part').addEventListener('change', () => { tt = 0; done = false; ballPaint(); draw(); reads(); drawGraph(); });
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 잰 점을 찍는다. 이미 찍은 K/mc²는 건너뛴다(같은 설정에서는 값이 같다).
autoRecord({ clock: ck, every: 0.4, ready: () => (done ? '' : '입자가 D2에 닿으면 기록'), take() {
  const x = Number($('W').value), y = FLIGHT / result().dt / C;
  if (recs.some(p => p.x === x)) return false;
  recs.push({ x, y }); if (recs.length > 120) recs.shift(); drawGraph(); return true;
} });
reset();
