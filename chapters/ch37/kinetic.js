// 37장 "상대론적 운동 에너지" 시뮬레이션(공용 틀 core/simshell.js). 정지해 있던 입자(전자 또는 양성자)에 일 W를 해 주면 운동 에너지가 K = W가 된다.
// 속력은 K = mc²(γ − 1) (37.6.13)을 거꾸로 풀어 γ = 1 + K/mc², β = √(1 − 1/γ²)로 정한다. 질량 에너지는 교재 표 37.6.1의 값이다.
// 장면은 진공 가속관 안에서 같은 출발선을 떠난 빛 펄스(위 칸)와 입자(아래 칸)다. 빛이 끝에 닿는 순간 입자는 관 길이의 v/c만큼만 와 있고
// 그 자리에 흔적을 남긴다. 0.8 s 쉬고 되풀이한다. 일을 아무리 늘려도 입자는 빛을 따라잡지 못한다.
// 오른쪽 그래프는 교재 그림 37.6.1처럼 가로축 v/c, 세로축 K에 상대론 곡선(주황)과 고전 곡선 ½mv² (37.6.12, 초록 점선), v = c 점선이다.
// 지금 입자의 두 점을 찍는다. 속력이 느리면 두 점이 겹치고 빨라질수록 벌어진다. 축은 K에 맞춰 1·2·5 끝값으로 바꾸고 v/c가 0.5보다 작으면 가로축도 좁힌다.
// slider는 W/mc²의 상용로그(10⁻³–10²)다. 그래프 안을 누르거나 끌면 그 속력이 되는 W로 바꾼다.
import { fromK, classicalK, PARTICLES } from './relativity.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, nice } from '../../core/simshell.js';
import { clamp, halo, it, text, dragger, setSlider, plotFrame, texNum, svgNum, qname, SERIF } from './scenery.js';

const RUN = 1.6, HOLD = 0.8;   // 빛이 관을 지나는 화면 시간, 쉬는 시간(s, 1배속)
const REL = '#D55E00', CLS = '#009E73';
const $ = id => document.getElementById(id);
const P = () => PARTICLES[$('part').value];
const K = () => P().mc2 * 10 ** Number($('W').value);   // MeV
let tt = 0, S = null, G = null;   // tt 이번 경주의 화면 시각(s)
const gdrag = dragger($('graphs'));

// 에너지 단위. MeV 값 x를 keV, MeV, GeV 가운데 1 ≤ 값 < 1000이 되는 단위로
function unit(x) { return x < 1 ? ['keV', 1e3] : x < 1000 ? ['MeV', 1] : ['GeV', 1e-3]; }

function reads() {
  const s = fromK(K(), P().mc2);
  $('gval').innerHTML = tex(`\\gamma = ${texNum(s.gamma)}`);
  $('bval').innerHTML = tex(`v/c = ${s.beta > 0.9995 ? s.beta.toFixed(Math.min(8, Math.ceil(-Math.log10(1 - s.beta)) + 1)) : texNum(s.beta)}`);
  const [u, f] = unit(K());
  $('Kval').innerHTML = tex(`\\textcolor{#840025}{K = ${texNum(K() * f)}\\ \\mathrm{${u}}}`);
  $('Wval').innerHTML = tex(`${texNum(K() * f)}\\ \\mathrm{${u}}`);
}
reads();

stage($('scene'), k => {
  const { el, w, h } = k, q = clamp(Math.min(w / 560, h / 360), 0.8, 1.4);
  const card = document.querySelector('.readout'), cb = card.offsetTop + card.offsetHeight;
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="pipe" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa4ae"/><stop offset="0.12" stop-color="#e3e7eb"/><stop offset="0.2" stop-color="#f7f9fb" stop-opacity="0.7"/><stop offset="0.8" stop-color="#e6edf3" stop-opacity="0.7"/><stop offset="0.88" stop-color="#d3d9df"/><stop offset="1" stop-color="#7f8a95"/></linearGradient>
    <linearGradient id="flange" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d8792"/><stop offset="0.5" stop-color="#d8dde2"/><stop offset="1" stop-color="#6d7782"/></linearGradient>
    <radialGradient id="pulse"><stop offset="0" stop-color="#F0E442" stop-opacity="0.95"/><stop offset="1" stop-color="#F0E442" stop-opacity="0"/></radialGradient>
    <radialGradient id="ballE" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#c9e7f9"/><stop offset="1" stop-color="#56B4E9"/></radialGradient>
    <radialGradient id="ballP" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffe0a3"/><stop offset="1" stop-color="#E69F00"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const x0 = 34 * q, x1 = w - 34 * q, ph = 64 * q, top = Math.max(cb + 30 * q, (h - 2 * ph - 36 * q) / 2 - 10 * q);
  const lanes = [top, top + ph + 36 * q];   // 위 칸 빛, 아래 칸 입자
  for (const y of lanes) {
    el('rect', { x: x0 - 10 * q, y, width: x1 - x0 + 20 * q, height: ph, rx: 6 * q, fill: 'url(#pipe)', stroke: '#59636c', 'stroke-width': 1.2 });
    for (const x of [x0 - 14 * q, x1 + 4 * q]) el('rect', { x, y: y - 8 * q, width: 10 * q, height: ph + 16 * q, rx: 2, fill: 'url(#flange)', stroke: '#3d454d', 'stroke-width': 1 });
    for (let x = x0 + 60 * q; x < x1 - 20 * q; x += 120 * q) el('rect', { x, y: y - 3 * q, width: 8 * q, height: ph + 6 * q, fill: 'url(#flange)', opacity: 0.8 });
  }
  // 출발선
  el('line', { x1: x0, y1: lanes[0] - 14 * q, x2: x0, y2: lanes[1] + ph + 14 * q, stroke: COLOR.ink, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
  el('line', { x1: x1, y1: lanes[0] - 14 * q, x2: x1, y2: lanes[1] + ph + 14 * q, stroke: COLOR.ink, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
  const S0 = { el, w, h, q, x0, x1, lanes, ph };
  S0.ghost = el('g');
  S0.pulse = el('g');
  el('ellipse', { rx: 30 * q, ry: 18 * q, fill: 'url(#pulse)' }, S0.pulse);
  el('ellipse', { rx: 9 * q, ry: 6 * q, fill: '#F0E442', stroke: '#000000', 'stroke-width': 1.2 }, S0.pulse);
  S0.clab = text(el, it('c'), { 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.ink, 'text-anchor': 'middle' });
  S0.arr = bigArrow(k, COLOR.vel, { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  S0.vlab = halo(text(el, it('v'), { 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.vel, 'text-anchor': 'middle' }));
  S0.ball = el('g');
  S0.vmark = el('g');
  S = S0; ballPaint(); draw();
});
function ballPaint() {
  if (!S) return;
  const { el, q } = S, e = $('part').value === 'electron';
  S.ball.replaceChildren();
  el('circle', { r: 13 * q, fill: `url(#${e ? 'ballE' : 'ballP'})`, stroke: '#000000', 'stroke-width': 1.3 }, S.ball);
  el('text', { y: 6 * q, 'text-anchor': 'middle', 'font-size': 19 * q, 'font-weight': 700, fill: COLOR.ink }, S.ball).textContent = e ? '−' : '+';
}

stage($('graphs'), k => { G = { k }; graph(); });
// 그래프 축과 곡선은 K, 입자가 바뀔 때마다 다시 짓는다.
function graph() {
  if (!G) return;
  G.root?.remove();
  const Gk = G.k, root = Gk.el('g'), kk = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = kk;
  G.root = root;
  const mc2 = P().mc2, s = fromK(K(), mc2), [u, f] = unit(nice(1.6 * K(), 1e-9));
  const xr = [0, s.beta < 0.5 ? Math.min(1, nice(1.6 * s.beta, 1e-6)) : 1], yr = [0, nice(1.6 * K() * f, 1e-6)];
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.35);
  const F = plotFrame(kk, { x: 0, y: 10, w, h: h - 10, xr, yr, K: Kg, xname: qname('v') + '/' + qname('c'), yname: qname('K', u) });
  const pts = (fn, n = 240) => Array.from({ length: n + 1 }, (_, i) => { const b = xr[1] * Math.min(i / n, 0.99999); return `${F.gx(b).toFixed(1)},${F.gy(Math.min(fn(b) * f, yr[1] * 2)).toFixed(1)}`; }).join(' ');
  const rel = b => mc2 * (1 / Math.sqrt(1 - b * b) - 1);
  el('polyline', { points: pts(b => classicalK(mc2, b)), fill: 'none', stroke: CLS, 'stroke-width': 2.6 * Kg, 'stroke-dasharray': '8 5' }, F.g);
  el('polyline', { points: pts(rel, 600), fill: 'none', stroke: REL, 'stroke-width': 3 * Kg }, F.g);
  if (xr[1] === 1) el('line', { x1: F.gx(1), x2: F.gx(1), y1: F.T, y2: F.B, stroke: COLOR.ink, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, F.g);
  // 지금 입자의 두 점과 잇는 세로 점선
  const Kc = classicalK(mc2, s.beta);
  el('line', { x1: F.gx(s.beta), x2: F.gx(s.beta), y1: F.gy(Kc * f), y2: F.gy(K() * f), stroke: COLOR.gray, 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }, F.g);
  el('circle', { cx: F.gx(s.beta), cy: F.gy(Kc * f), r: 6 * Kg, fill: '#ffffff', stroke: CLS, 'stroke-width': 3 }, F.g);
  el('circle', { cx: F.gx(s.beta), cy: F.gy(K() * f), r: 6.5 * Kg, fill: REL, stroke: '#ffffff', 'stroke-width': 1.5 }, F.g);
  F.frame();
  // 상대론 곡선 이름은 세로 0.78 높이에서 곡선 왼쪽에 단다. 고전 곡선은 점 옆의 값 글이 이름을 겸한다.
  const fs = 16 * Kg, at = (fn, y) => { let lo = 0, hi = xr[1] * 0.99999; for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (fn(m) * f < y) lo = m; else hi = m; } return lo; };
  const yR = 0.78 * yr[1], bR = at(rel, yR);
  halo(text(el, `${it('K')} = ${it('mc')}²(${it('γ')} − 1)`, { x: F.gx(bR) - 10 * Kg, y: F.gy(yR), 'text-anchor': 'end', 'font-size': fs, fill: REL, 'font-weight': 600 }));
  // 고전 점의 값. 점 오른쪽 아래(오른쪽이 모자라면 왼쪽 아래)
  const px = F.gx(s.beta), py = F.gy(Kc * f), right = px < F.R - 150 * Kg;
  G.cval = halo(text(el, `½${it('mv')}² = ${svgNum(Kc * f)} ${u}`, { x: px + (right ? 12 : -12) * Kg, y: Math.min(py + 22 * Kg, F.B - 8), 'text-anchor': right ? 'start' : 'end', 'font-size': 15 * Kg, fill: CLS }));
  G.F = F; G.xr = xr;
  // 끌기 영역
  const hit = el('rect', { x: F.L, y: F.T, width: F.R - F.L, height: F.B - F.T, fill: 'transparent', style: 'cursor: crosshair' });
  gdrag(hit, X => {
    const b = clamp(G.xr[1] * (X - G.F.L) / (G.F.R - G.F.L), 1e-4, 0.99999), g = 1 / Math.sqrt(1 - b * b);
    G.hold = true; setSlider($('W'), Math.log10(g - 1)); G.hold = false;
  });
}
function draw() {
  if (!S) return;
  const { el, q, x0, x1, lanes, ph, set } = { ...S, set: (e, a) => { for (const [k, v] of Object.entries(a)) e.setAttribute(k, typeof v === 'number' ? v.toFixed(1) : v); } };
  const s = fromK(K(), P().mc2), run = Math.min(tt, RUN) / RUN;
  const xl = x0 + (x1 - x0) * run, xp = x0 + (x1 - x0) * run * s.beta, yl = lanes[0] + ph / 2, yp = lanes[1] + ph / 2;
  set(S.pulse, { transform: `translate(${xl.toFixed(1)},${yl.toFixed(1)})` });
  set(S.clab, { x: xl, y: yl + 27 * q });
  set(S.ball, { transform: `translate(${xp.toFixed(1)},${yp.toFixed(1)})` });
  // v 화살표(입자 아래). 길이는 20 + 100β px(배율 1)이고 오른쪽 끝을 넘으면 왼쪽으로 당긴다.
  const al = (20 + 100 * s.beta) * q, ax = Math.min(xp, S.w - 26 * q - al), ay = lanes[1] + ph + 24 * q;
  S.arr.set(ax, ay, ax + al, ay);
  set(S.vlab, { x: ax + al + 13 * q, y: ay + 7 * q });
  // 빛이 끝에 닿은 순간 입자 자리의 흔적
  S.ghost.replaceChildren();
  if (tt >= RUN) {
    const gx = x0 + (x1 - x0) * s.beta;
    el('line', { x1: gx, x2: gx, y1: lanes[1] - 6 * q, y2: lanes[1] + ph + 6 * q, stroke: COLOR.vel, 'stroke-width': 2, 'stroke-dasharray': '4 3' }, S.ghost);
  }
  reads();
}

function reset() { tt = 0; draw(); }
clock({
  step(dt) { tt += dt; if (tt >= RUN + HOLD) tt = 0; draw(); },
  reset,
});
$('W').addEventListener('input', () => { graph(); draw(); });
$('part').addEventListener('change', () => { ballPaint(); graph(); draw(); });
reset();
