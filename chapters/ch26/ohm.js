// 26장 "옴의 법칙" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "충돌 사이 평균 시간 τ가 짧을수록 비저항 ρ = m/(e²nτ) (26.4.5)가 크고, 그래도 전류 i는 V에 비례한다(옴의 법칙)."
// 장면: 금속 이온 사이를 움직이는 전도 전자. 전자 300개(그림은 40개)가 충돌 빈도 1/τ(지수 분포의 평균 자유 시간)로 이온과 충돌해
// 무작위 방향으로 다시 출발하고, 충돌 사이에는 a = eE/m (26.4.1)로 −E 방향으로 가속된다(current.js의 drudeGas, stepDrude).
// 화면 1초는 실제 1.00×10⁻¹³ s다. 그림의 열운동 빠르기와 떠밀림 빠르기는 보이도록 정한 값이고(실제 비율은 10¹⁰배쯤 다르다),
// 잰 값은 모형의 충돌 기록에서 낸다. 평균 자유 시간은 (전자 수 × 시간)/(충돌 수), 유동 속력은 충돌 뒤 전기장이 더해 준 속도
// a·(마지막 충돌 뒤 시간)의 평균이다. 읽기 칸은 잰 τ, 잰 v_d, 잰 τ로 구한 ρ = m/(e²nτ)다. 전류계는 i = neAv_d (26.2.4)를 보인다.
// (2026-12-09) 충돌을 3000번 넘게 센 뒤에만 기록이 점을 찍는다. 처음 나이(마지막 충돌 뒤 시간)는 평형 분포에서 뽑는다.
// "기록"은 연속 기록이다. 켜 두면 0.5 s마다 (V, i, 1/τ)를 i–V 그래프에 찍는다. 같은 V, 1/τ의 점은 새로 잰 값으로 바꾼다. 충돌 빈도가 지금과 같은 점은 채우고 기준선(체크로 켬, 처음에 꺼 둠)은 지금 충돌 빈도의 i = (ne²τA/mL)V다.
// 충돌 빈도를 바꿔 기록하면 기울기(1/R)가 τ에 비례해 바뀐다. 설정을 바꾸면 측정을 처음부터 다시 한다. ↺는 기록도 지운다.
import { N_CU, E_CHARGE, M_E, rhoFree, currentDensity, current, drudeGas, stepDrude, resetDrude, tauMeasured, driftMeasured, mulberry, sig, sigText } from './current.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, sym, chargeDot, EFLD, INK } from './scenery.js';
import { autoRecord } from '../../core/autorec.js';
import { recPanel, legendRow, slopeThroughOrigin, upTo, it, BLUE } from './recplot.js';

const LEN = 1, AREA = 1e-6, V_MAX = 0.1, TS = 1e-13, NV = 40, TAU_REF = 1 / 4e13;   // m, m², V, 실제 s / 화면 s, 그림 전자 수
const U_VIS = 120, D_VIS = 70, TRAIL = 3;   // px/s 열운동, px/s 떠밀림(V = 0.1 V, 1/τ = 4×10¹³ s⁻¹ 평균), s 자취 길이
const START = { V: 0.05, rate: 4 };
const $ = id => document.getElementById(id);
const V = () => Number($('V').value), tau = () => 1e-13 / Number($('rate').value);
const accel = () => E_CHARGE * (V() / LEN) / M_E;   // 크기, 전자는 −E 방향
let S = null, G = null, gas = drudeGas({ tau: tau() }), vis = [], trail = [], recs = [], vt = 0;   // vt 화면 시각(자취 길이에 쓴다)
const ready = () => gas.T >= 2e-13 && gas.hits >= 3000;   // 충돌 3000번(전자마다 약 10번) 넘게 재야 잰 v_d가 5 % 안으로 든다
const meas = () => {
  const tm = tauMeasured(gas), vd = driftMeasured(gas, accel());
  return tm === null ? null : { tau: tm, vd, rho: rhoFree(tm), i: Math.sign(V()) * current(currentDensity(N_CU, Math.abs(vd)), AREA) };
};

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  el('defs').insertAdjacentHTML('beforeend', `<radialGradient id="ion26" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffe2c8"/><stop offset="0.55" stop-color="#d08a55"/><stop offset="1" stop-color="#8a4f26"/></radialGradient>
    <linearGradient id="amm26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c24f"/><stop offset="1" stop-color="#c8951c"/></linearGradient>
    <linearGradient id="lcd26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>`);
  texts();
  el('rect', { x: 0, y: 0, width: w, height: h, fill: '#f6efe8' });
  const sp = 64;
  for (let y = sp / 2; y < h; y += sp) for (let x = sp / 2 + ((y / sp | 0) % 2) * sp / 2; x < w; x += sp) el('circle', { cx: x, cy: y, r: 10, fill: 'url(#ion26)', opacity: 0.9 });
  S = { k, el, w, h, trailG: el('g'), dots: el('g'), fg: el('g') };
  S.E = bigArrow(k, EFLD, { bw: 8, hl: 18, hw: 22 });
  S.El = sym(el, EFLD, 'E', '', 22); S.El.setAttribute('font-weight', 700);
  // 전류계(오른쪽 아래)
  const mw = 132, mh = 62, mx = w - mw - 12, my = h - mh - 12;
  el('rect', { x: mx, y: my, width: mw, height: mh, rx: 8, fill: 'url(#amm26)', stroke: '#5c4510', 'stroke-width': 1.2 }, S.fg);
  el('rect', { x: mx + 8, y: my + 8, width: mw - 16, height: 28, rx: 3, fill: 'url(#lcd26)', stroke: '#1f2327' }, S.fg);
  S.lcd = el('text', { x: mx + mw - 14, y: my + 28, 'text-anchor': 'end', 'font-size': 15, 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK }, S.fg);
  el('text', { x: mx + mw / 2, y: my + mh - 8, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 700, fill: '#3a2a05' }, S.fg).textContent = 'A';
  S.meter = { x: mx, y: my, w: mw, h: mh };
  const rnd = mulberry(5);
  vis = Array.from({ length: NV }, () => ({ x: rnd() * w, y: rnd() * h }));
  trail = [];
  draw();
}

// 그림 속도(px/s). 전자 j의 열운동 방향과 마지막 충돌 뒤 시간으로 정한다.
function visVel(p) {
  const drift = -Math.sign(V()) * D_VIS * (Math.abs(V()) / V_MAX) * (p.age / TAU_REF);
  return [U_VIS * Math.cos(p.th) + drift, U_VIS * Math.sin(p.th)];
}
function advance(dt) {
  const n = Math.max(1, Math.ceil(dt * TS / (tau() / 6)));
  for (let j = 0; j < n; j++) {
    stepDrude(gas, dt * TS / n); vt += dt / n;
    for (let i = 0; i < NV; i++) {
      const p = gas.P[i], v = vis[i], [vx, vy] = visVel(p);
      v.x += vx * dt / n; v.y += vy * dt / n;
      if (i === 0) { trail.push([v.x, v.y, vt]); }
      if (v.x < 0 || v.x > S.w || v.y < 0 || v.y > S.h) {
        v.x = (v.x + S.w) % S.w; v.y = (v.y + S.h) % S.h;
        if (i === 0) trail.push(null);
      }
    }
  }
  while (trail.length && (trail[0] === null || vt - trail[0][2] > TRAIL)) trail.shift();
}

function draw() {
  if (!S) return;
  const { el, k } = S;
  S.dots.replaceChildren(); S.trailG.replaceChildren();
  // 굵게 그린 전자의 자취(꺾인 곳이 충돌)
  let seg = [];
  const flush = () => { if (seg.length > 1) el('polyline', { points: seg.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '), fill: 'none', stroke: '#000000', 'stroke-width': 1.8, 'stroke-opacity': 0.75, 'stroke-linejoin': 'round' }, S.trailG); seg = []; };
  // 장면 경계를 넘어 반대편으로 옮겨진 곳(null)과 한 걸음에 40 px 넘게 뛴 곳에서는 선을 끊는다.
  for (const p of trail) {
    if (p === null) { flush(); continue; }
    const q = seg[seg.length - 1];
    if (q && Math.hypot(p[0] - q[0], p[1] - q[1]) > 40) flush();
    seg.push(p);
  }
  flush();
  for (let i = 1; i < NV; i++) chargeDot(el, S.dots, vis[i].x, vis[i].y, -1, 4.5);
  chargeDot(el, S.dots, vis[0].x, vis[0].y, -1, 7.5);
  // 전기장 화살표(위 가운데, 읽기 칸 오른쪽). 길이는 |V|에 비례(0.1 V에서 140 px)
  const rb = document.querySelector('.readout').getBoundingClientRect(), bx = $('scene').getBoundingClientRect();
  const ex = Math.max(rb.right - bx.left + 110, S.w * 0.62), ey = 34, len = 140 * V() / V_MAX;
  S.E.set(ex - len / 2, ey, ex + len / 2, ey);
  S.El.style.display = Math.abs(len) < 1 ? 'none' : '';
  k.set(S.El, { x: ex + Math.abs(len) / 2 + 22, y: ey + 7 });
  const m = meas();
  S.lcd.textContent = m ? `${sigText(m.i)} A` : '— A';
  texts();
  drawGraph();
}

function texts() {
  const m = ready() ? meas() : null;
  $('tauval').innerHTML = tex(m ? `\\tau = ${sig(m.tau)}\\ \\mathrm{s}` : '\\tau = \\text{—}');
  $('vval').innerHTML = tex(m ? `v_d = ${sig(Math.abs(m.vd))}\\ \\mathrm{m/s}` : 'v_d = \\text{—}');
  $('rhoval').innerHTML = tex(m ? `\\textcolor{#840025}{\\rho = ${sig(m.rho)}\\ \\Omega{\\cdot}\\mathrm{m}}` : '\\textcolor{#840025}{\\rho = \\text{—}}');
  $('Vval').innerHTML = tex(`${sig(V())}\\ \\mathrm{V}`);
  $('rateval').innerHTML = tex(`${sig(Number($('rate').value) * 1e13)}\\ \\mathrm{s^{-1}}`);
}

// i–V 그래프
function buildGraph(k) {
  const { el, w, h } = k;
  G = recPanel(k, { L: 66, T: 52, R: w - 22, B: h - 56, id: 'clip26o' });
  G.k = k;
  G.xname.innerHTML = `${it('V')} (V)`;
  G.yname.innerHTML = `${it('i')} (A)`;
  legendRow(k, [
    ['지금', (cx, cy, g) => el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['기록', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: INK }, g)],
  ], { x: w - 22, y: 30, g: el('g') });
  G.refKey = el('g');
  legendRow(k, [[`${it('i')} = (${it('ne', '1em')}²${it('τA', '1em')}/${it('mL', '1em')})${it('V', '1em')}`, (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)]], { x: w - 150, y: 30, g: G.refKey });
  drawGraph();
}
function drawGraph() {
  if (!G) return;
  const rate = Number($('rate').value), slope = N_CU * E_CHARGE ** 2 * tau() * AREA / (M_E * LEN), m = ready() ? meas() : null;
  const ym = upTo(1.1 * Math.max(1, ...recs.map(r => Math.abs(r.i)), slope * V_MAX));
  G.set(-V_MAX, V_MAX, -ym, ym);
  const on = $('ref').checked;
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) G.curve(G.ref, x => slope * x, -V_MAX, V_MAX, 2);
  G.pts.replaceChildren();
  for (const r of recs) { const s = r.rate === rate; G.dot(r.V, r.i, { fill: s ? INK : null, op: s ? 1 : 0.55 }); }
  G.cur.style.display = m ? '' : 'none';
  if (m) G.k.set(G.cur, { cx: G.gx(V()), cy: G.gy(m.i) });
  const same = recs.filter(r => r.rate === rate), a = same.filter(r => r.V !== 0).length >= 2 ? slopeThroughOrigin(same.map(r => [r.V, r.i])) : null;
  G.slope.style.display = a === null ? 'none' : '';
  if (a !== null) G.slope.textContent = `기록 점 기울기 ${sigText(a)} A/V`;
}

const ck = clock({
  step(dt) { if (!S) return true; advance(dt); draw(); return true; },
  reset() {
    for (const key in START) $(key).value = START[key];
    $('ref').checked = false; recs = []; gas = drudeGas({ tau: tau() }); trail = []; vt = 0;
    if (S) { const rnd = mulberry(5); vis = Array.from({ length: NV }, () => ({ x: rnd() * S.w, y: rnd() * S.h })); }
    draw();
  },
});
$('V').addEventListener('input', () => { resetDrude(gas); draw(); });
$('rate').addEventListener('input', () => {   // 지수 분포는 기억이 없으므로 다음 충돌까지 시간을 새 τ로 다시 뽑는다
  gas.tau = tau(); for (const p of gas.P) { p.next = -Math.log(1 - gas.rnd()) * gas.tau; p.age = -Math.log(1 - gas.rnd()) * gas.tau; }   // 마지막 충돌 뒤 시간도 새 τ의 평형 분포로
  resetDrude(gas); draw();
});
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.5 s마다 점을 찍는다. 같은 V, 1/τ의 점은 더 오래 잰 값으로 바꾸므로 가만히 있으면 점 수가 늘지 않는다.
autoRecord({ clock: ck, every: 0.5, ready: () => (ready() && meas() ? '' : '충돌을 더 세는 중'), take() {
  const m = meas();
  recs = recs.filter(r => !(r.V === V() && r.rate === Number($('rate').value)));
  recs.push({ V: V(), i: m.i, rate: Number($('rate').value) }); if (recs.length > 120) recs.shift();
  drawGraph();
} });
texts();
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
