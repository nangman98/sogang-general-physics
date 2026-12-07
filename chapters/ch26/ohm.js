// 26장 "옴의 법칙" 시뮬레이션(공용 틀 core/simshell.js). 왼쪽 장면은 구리 원자(금속색 공) 사이를 움직이는 전도 전자들이다(자유 전자 모형).
// 전자는 일정한 빠르기로 날다가 평균 자유 시간마다 원자와 충돌해 무작위 방향으로 튕긴다. 충돌 사이에는 전기장 때문에 a = eE/m (26.4.1)로
// −E 방향으로 가속되어 경로가 조금씩 휜다. 그림의 빠르기와 시간은 실제 비율이 아니다(그림에서는 V = 0.1 V일 때 유동 빠르기가 무작위 빠르기의 0.53배).
// 굵게 그린 전자 하나는 A에서 여섯 번 충돌하는 같은 충돌 순서를 두 번 따라간다. 점선은 전기장이 없을 때의 경로(끝 B), 실선은 지금 전기장에서의 경로(끝 B′)다.
// 한 번 다 가면 잠깐 멈췄다가 새 충돌 순서로 다시 한다(멈추지 않고 반복).
// 길이 L = 1.00 m, 단면적 A = 1.00 mm²인 구리 도선 양 끝에 V를 걸면 E = V/L, v_d = eEτ/m (26.4.2), i = (ne v_d) A (26.2.4, 26.2.2)이다.
// τ는 구리의 표 비저항과 26.4.5로 맞춘 2.48×10⁻¹⁴ s이고 읽기 칸의 ρ = m/(e²nτ)가 빨간 식 값이다.
// 오른쪽 i–V 그래프에는 지금까지 고른 V마다 점이 남는다. V가 양이면 E는 오른쪽, 음이면 왼쪽이다.
import { N_CU, driftSpeed, rhoFree, currentDensity, current, sig } from './current.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, stepOf } from '../../core/simshell.js';
import { paints, sym, chargeDot, axes, EFLD, INK } from './scenery.js';

const TAU = 2.48e-14, LEN = 1, AREA = 1e-6, V_MAX = 0.1;
const U = 150, TV = 0.45, DRIFT = 80, HOLD = 1.2, NBG = 18;   // 그림 px/s, s, px/s(V = 0.1 V), s, 배경 전자 수
const $ = id => document.getElementById(id);
const V = () => Number($('V').value);
const phys = () => { const vd = driftSpeed(V() / LEN, TAU); return { vd, i: current(currentDensity(N_CU, vd), AREA), rho: rhoFree(TAU) }; };
let S = null, G = null, rnd = mulberry(11), bg = [], cyc = null, t = 0, seen = new Map();
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let x = Math.imul(a ^ a >>> 15, 1 | a); x = x + Math.imul(x ^ x >>> 7, 61 | x) ^ x; return ((x ^ x >>> 14) >>> 0) / 4294967296; }; }
const accel = () => -DRIFT / TV * V() / V_MAX;   // 그림 가속도(px/s²), 전자는 −E 방향

stage($('scene'), k => {
  const { el, w, h } = k;
  paints(el);
  el('defs').insertAdjacentHTML('beforeend', `<radialGradient id="ion26" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffe2c8"/><stop offset="0.55" stop-color="#d08a55"/><stop offset="1" stop-color="#8a4f26"/></radialGradient>`);
  readout();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  el('rect', { x: 0, y: 0, width: w, height: h, fill: '#f6efe8' });
  const sp = 72;
  for (let y = sp / 2; y < h; y += sp) for (let x = sp / 2 + ((y / sp | 0) % 2) * sp / 2; x < w; x += sp) el('circle', { cx: x, cy: y, r: 9, fill: 'url(#ion26)', opacity: 0.85 });
  S = { k, el, w, h, box: { x0: 30, x1: w - 30, y0: rb.bottom - box.top + 34, y1: h - 64 }, bgG: el('g'), pathG: el('g'), fg: el('g') };
  S.E = bigArrow(k, EFLD, { bw: 7, hl: 16, hw: 20 });
  S.El = sym(el, EFLD, 'E', '', 22); S.El.setAttribute('font-weight', 700);
  S.mk = { A: lbl('A'), B: lbl('B'), Bp: lbl('B′') };
  if (!bg.length) seedBg();
  newCycle(); draw();
});
function lbl(s) { const t = S.el('text', { 'font-size': 19, fill: INK, 'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }); t.textContent = s; return t; }
stage($('graphs'), k => { G = { k, g: k.el('g') }; graph(); });

function seedBg() {
  bg = [];
  for (let i = 0; i < NBG; i++) { const a = rnd() * 2 * Math.PI; bg.push({ x: rnd() * S.w, y: rnd() * S.h, vx: U * Math.cos(a), vy: U * Math.sin(a), t: -Math.log(1 - rnd()) * TV }); }
}
// 같은 충돌 순서(방향, 자유 시간 6개)의 두 경로. 둘 다 상자 안에 들어가는 순서를 고른다.
function newCycle() {
  const a = accel(), { x0, x1, y0, y1 } = S.box;
  for (let tries = 0; tries < 60; tries++) {
    const seg = Array.from({ length: 6 }, () => ({ th: rnd() * 2 * Math.PI, dt: Math.min(0.75, Math.max(0.18, -Math.log(1 - rnd()) * TV)) }));
    const T = seg.reduce((s, q) => s + q.dt, 0), shift = -0.5 * a * TV * T;   // 떠밀림의 반만큼 반대쪽에서 시작
    const A0 = { x: (x0 + x1) / 2 + shift * 0.9, y: (y0 + y1) / 2 };
    const c = { seg, T, A: A0 };
    const pts = [...sample(c, 0), ...sample(c, a)];
    if (pts.every(p => p.x > x0 && p.x < x1 && p.y > y0 && p.y < y1)) { cyc = c; t = 0; return; }
  }
  cyc = { seg: [{ th: 0, dt: 0.5 }], T: 0.5, A: { x: (x0 + x1) / 2, y: (y0 + y1) / 2 } }; t = 0;
}
// 경로의 점들(충돌 점마다, 그 사이 4칸). 가속도 a(px/s², x 방향).
function sample(c, a, upto = Infinity) {
  let p = { ...c.A }, s = 0; const out = [{ ...p }];
  for (const q of c.seg) {
    const d = Math.min(q.dt, upto - s); if (d <= 0) break;
    const vx = U * Math.cos(q.th), vy = U * Math.sin(q.th);
    for (let j = 1; j <= 4; j++) { const u = d * j / 4; out.push({ x: p.x + vx * u + 0.5 * a * u * u, y: p.y + vy * u }); }
    p = out[out.length - 1]; s += d;
  }
  return out;
}

function step(dt) {
  t += dt;
  if (t > cyc.T + HOLD) newCycle();
  const a = accel();
  for (const e of bg) {
    e.t -= dt;
    if (e.t <= 0) { const th = rnd() * 2 * Math.PI; e.vx = U * Math.cos(th); e.vy = U * Math.sin(th); e.t = -Math.log(1 - rnd()) * TV; }
    e.x += e.vx * dt + 0.5 * a * dt * dt; e.vx += a * dt; e.y += e.vy * dt;
    e.x = (e.x + S.w) % S.w; e.y = (e.y + S.h) % S.h;
  }
}

function draw() {
  if (!S) return;
  const { el, k } = S, a = accel();
  S.bgG.replaceChildren(); S.pathG.replaceChildren(); S.fg.replaceChildren();
  for (const e of bg) chargeDot(el, S.bgG, e.x, e.y, -1, 4.5);
  const poly = pts => pts.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const full0 = sample(cyc, 0), fullE = sample(cyc, a), now0 = sample(cyc, 0, t), nowE = sample(cyc, a, t);
  el('polyline', { points: poly(full0), fill: 'none', stroke: '#000000', 'stroke-width': 1.4, 'stroke-dasharray': '5 4', opacity: 0.35 }, S.pathG);
  el('polyline', { points: poly(nowE), fill: 'none', stroke: '#000000', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, S.pathG);
  el('polyline', { points: poly(now0), fill: 'none', stroke: '#000000', 'stroke-width': 2, 'stroke-dasharray': '5 4', opacity: 0.7 }, S.pathG);
  const A0 = cyc.A, B = full0[full0.length - 1], Bp = fullE[fullE.length - 1], pe = nowE[nowE.length - 1], p0 = now0[now0.length - 1];
  el('circle', { cx: A0.x, cy: A0.y, r: 5, fill: INK }, S.fg);
  el('circle', { cx: B.x, cy: B.y, r: 4.5, fill: '#ffffff', stroke: '#000000', 'stroke-width': 1.5 }, S.fg);
  if (t >= cyc.T) el('circle', { cx: Bp.x, cy: Bp.y, r: 5, fill: INK }, S.fg);
  chargeDot(el, el('g', { opacity: 0.45 }, S.fg), p0.x, p0.y, -1, 6);
  chargeDot(el, S.fg, pe.x, pe.y, -1, 7);
  // 끝점 이름. 점 둘레 여덟 자리 가운데 두 경로의 점과 먼저 놓은 이름에서 가장 먼 자리에 둔다.
  const avoid = [...full0, ...fullE, ...nowE], placed = [];
  const put = (lb, p, show) => {
    lb.style.display = show ? '' : 'none';
    if (!show) return;
    let best = null, bs = -1;
    for (let j = 0; j < 8; j++) {
      const th = j * Math.PI / 4, c = { x: p.x + 20 * Math.cos(th), y: p.y + 20 * Math.sin(th) };
      const d = Math.min(...avoid.map(q => Math.hypot(q.x - c.x, q.y - c.y)), ...placed.map(q => Math.hypot(q.x - c.x, q.y - c.y) - 8));
      if (d > bs) { bs = d; best = c; }
    }
    placed.push(best);
    k.set(lb, { x: best.x, y: best.y + 6 });
  };
  put(S.mk.A, A0, true);
  put(S.mk.B, B, true);
  put(S.mk.Bp, Bp, t >= cyc.T && V() !== 0);
  // 전기장 화살표(아래 가운데). 길이는 |V|에 비례(0.1 V에서 140 px).
  const ex = S.w / 2, ey = S.h - 30, len = 140 * V() / V_MAX;
  S.E.set(ex - len / 2, ey, ex + len / 2, ey);
  S.El.style.display = Math.abs(len) < 1 ? 'none' : '';
  k.set(S.El, { x: ex + Math.abs(len) / 2 + 22, y: ey + 7 });
  readout();
}

function graph() {
  if (!G) return;
  const { k, g } = G, { w, h } = k;
  g.replaceChildren();
  const ax = axes(k.el, g, { L: 70, R: w - 24, T: 40, B: h - 60, x0: -0.1, x1: 0.1, y0: -8, y1: 8, stepOf,
    xname: `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">V</tspan> (V)`,
    yname: `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">i</tspan> (A)` });
  for (const [v, i] of seen) k.el('circle', { cx: ax.X(v), cy: ax.Y(i), r: 4.5, fill: '#000000', opacity: 0.6 }, g);
  const p = phys();
  k.el('circle', { cx: ax.X(V()), cy: ax.Y(p.i), r: 7.5, fill: INK, stroke: '#ffffff', 'stroke-width': 2 }, g);
}

function readout() {
  const p = phys(), R = V() !== 0 ? V() / p.i : p.rho * LEN / AREA;
  $('rhoval').innerHTML = tex(`\\textcolor{#840025}{\\rho = ${sig(p.rho)}\\ \\Omega{\\cdot}\\mathrm{m}}`);
  $('vval').innerHTML = tex(`v_d = ${sig(Math.abs(p.vd))}\\ \\mathrm{m/s}`);
  $('ival').innerHTML = tex(`i = ${sig(p.i)}\\ \\mathrm{A}`);
  $('Rval').innerHTML = tex(`R = ${sig(R)}\\ \\Omega`);
  $('Vval').innerHTML = tex(`${sig(V())}\\ \\mathrm{V}`);
}
function record() { seen.set(V(), phys().i); }

clock({ step(dt) { step(dt); draw(); return true; }, reset() { seen = new Map(); record(); rnd = mulberry(11); if (S) { seedBg(); newCycle(); } draw(); graph(); } });
$('V').addEventListener('input', () => { record(); if (S) newCycle(); draw(); graph(); });
record(); graph(); readout();
