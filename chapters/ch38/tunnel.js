// 38장 "터널 효과" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 38.9.2, 38.9.3처럼 x = 0에서 x = L까지 높이 U_b인 퍼텐셜 장벽에 에너지 E < U_b인 전자를 하나씩 쏜다.
// 장벽에 닿은 전자는 사각 장벽 정상 상태 해(quantum.js barrier)의 투과 계수 T = |t|²의 확률로 장벽을 지나고 나머지는 되돌아간다.
// (2026-12-18) 예전에는 근사식 e^{−2bL}로 판정해 아래 |ψ|² 그림(정확한 해)과 모형이 달랐다. 근사식은 bL ≫ 1에서 기울기만 맞고 크기는 E, U_b에 따라 몇 배 다르다.
// b = √(8π²m(U_b − E)/h²) (38.9.2).
// 지나간 전자는 처음 에너지 E 그대로 같은 높이로 간다. 위 칸은 퍼텐셜 에너지 그림, 아래 칸은 같은 x축의 확률 밀도 |ψ|²다.
// |ψ|²는 들어오는 파동의 진폭을 1로 둔 사각 장벽의 정상 상태 해(quantum.js barrier)로 그리고 세로축은 장벽 앞의 가장 큰 값에 맞춘다.
// 학생이 알아내는 것 하나 "투과 확률은 장벽 두께가 늘면 지수 함수로 줄어 로그 눈금에서 직선이 된다."
// 재생(쏘기)하면 1배속에서 초당 4개를 쏜다. 센 비율 k/N이 투과 계수의 측정값이다. 지나간 전자가 5개를 넘으면 진한 빨강으로 보인다. 그 전에는 회색이다.
// "기록"은 연속 기록이다. 켜 두면 1 s마다 (L, k/N) 점을 오른쪽 로그 그래프에 남긴다. 같은 L의 점은 더 센 값으로 바꾼다.
// "기준선"을 켜면(처음에는 꺼 둔다) 지금 U_b, E에서의 정확한 T 곡선(점선)과 식 (38.9.1)의 직선 e^{−2bL}, b 값을 겹친다. 두꺼운 장벽에서 둘은 나란하다. 무엇을 바꾸든 개수를 처음으로 돌리고,
// U_b나 E를 바꾸면 직선이 달라지므로 기록도 지운다. E는 U_b − 0.1 eV를 넘지 않게 맞춘다. ↺는 설정과 기록을 처음으로 돌린다.
import { bOf, barrier } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { clamp, halo, it, sub, text, plotFrame, texNum, svgNum, qname, cardBox } from './scenery.js';

const X0 = -1.2e-9, X1 = 2.6e-9, V = 1.4e-9, GAP = 0.25, UMAX = 11.5, KMIN = 5;   // 보이는 x(m), 화면 속력(m/s, 1배속), 쏘는 간격(s), 에너지 축 끝(eV)
const $ = id => document.getElementById(id);
const L = () => Number($('L').value) * 1e-9, Ub = () => Number($('Ub').value), En = () => Number($('E').value);
let S = null, G = null, el2 = [], shot = 0, passed = 0, acc = GAP, recs = [], Tnow = null;   // Tnow: 지금 U_b, E, L의 투과 계수(입력이 바뀔 때 한 번 계산)
let seed = 9; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function reads() {
  const ok = passed > KMIN, T = `T = k/N = ${shot ? texNum(passed / shot) : '\\text{—}'}`;
  $('cnt').innerHTML = `통과 ${tex(`k = ${passed}`)}, 쏜 전자 ${tex(`N = ${shot}`)}`;
  $('Tval').innerHTML = ok ? tex(`\\textcolor{#840025}{${T}}`) : `${tex(`\\textcolor{#8a8a8a}{${T}}`)} <span style="color:#8a8a8a">세는 중</span>`;
  $('Lv').innerHTML = tex(`${texNum(L() * 1e9)}\\ \\mathrm{nm}`);
  $('Uv').innerHTML = tex(`${texNum(Ub())}\\ \\mathrm{eV}`);
  $('Ev').innerHTML = tex(`${texNum(En())}\\ \\mathrm{eV}`);
}
reads();

stage($('scene'), k => {
  const { el, w, h } = k, q = clamp(Math.min(w / 640, h / 440), 0.8, 1.35), card = cardBox($('scene'));
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9aa3ab"/><stop offset="0.5" stop-color="#cdd3d8"/><stop offset="1" stop-color="#9aa3ab"/></linearGradient>
    <radialGradient id="eball" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#d4ecfa"/><stop offset="1" stop-color="#56B4E9"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const xl = 56 * q, xr = w - 20 * q, gx = x => xl + (xr - xl) * (x - X0) / (X1 - X0);
  const eT = card.b + 16 * q, eB = eT + (h - eT - 34 * q) * 0.56, pT = eB + 34 * q, pB = h - 34 * q;
  const ge = u => eB - (eB - eT) * u / UMAX;
  S = { el, w, h, q, gx, ge, xl, xr, eT, eB, pT, pB, dyn: el('g'), balls: el('g') };
  S.dyn.remove(); S.balls.remove();
  // 축: 에너지(위 칸 왼쪽), x(아래)
  el('line', { x1: xl, y1: eT, x2: xl, y2: eB, stroke: '#000000', 'stroke-width': 1.2 });
  for (const u of [0, 2, 4, 6, 8, 10]) {
    el('line', { x1: xl - 5 * q, x2: xl, y1: ge(u), y2: ge(u), stroke: '#000000' });
    el('text', { x: xl - 8 * q, y: ge(u) + 4 * q, 'text-anchor': 'end', 'font-size': 12 * q, fill: '#555555' }).textContent = String(u);
  }
  text(el, `${it('U')} (eV)`, { x: xl + 6 * q, y: eT + 2 * q, 'font-size': 14 * q, fill: COLOR.ink });
  el('line', { x1: xl, y1: eB, x2: xr, y2: eB, stroke: '#000000', 'stroke-width': 1.2 });
  el('line', { x1: xl, y1: pB, x2: xr, y2: pB, stroke: '#000000', 'stroke-width': 1.2 });
  for (let x = -1; x <= 2; x++) {
    el('line', { x1: gx(x * 1e-9), x2: gx(x * 1e-9), y1: pB, y2: pB + 5 * q, stroke: '#000000' });
    el('text', { x: gx(x * 1e-9), y: pB + 18 * q, 'text-anchor': 'middle', 'font-size': 12 * q, fill: '#555555' }).textContent = String(x).replace('-', '−');
  }
  text(el, `${it('x')} (nm)`, { x: xr, y: pB + 30 * q, 'text-anchor': 'end', 'font-size': 14 * q, fill: COLOR.ink });
  el('g').appendChild(S.dyn); el('g').appendChild(S.balls);
  build();
});

// 장벽, E 선, |ψ|² 곡선. 매개변수가 바뀔 때 다시 그린다.
function build() {
  if (!S) return;
  const { el, q, gx, ge, eB, pT, pB, xl, xr } = S, g = S.dyn, e = (n, a) => el(n, a, g);
  g.replaceChildren();
  const xb0 = gx(0), xb1 = gx(L()), yU = ge(Ub()), yE = ge(En());
  e('rect', { x: xb0, y: yU, width: xb1 - xb0, height: eB - yU, fill: 'url(#wall)', stroke: '#000000', 'stroke-width': 1.3 });
  e('rect', { x: xb0, y: pT - 4 * q, width: xb1 - xb0, height: pB - pT + 4 * q, fill: '#cdd3d8', opacity: 0.45 });
  e('line', { x1: xl, x2: xr, y1: yE, y2: yE, stroke: COLOR.a, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' });
  // 이름. U_b는 장벽 위(장벽이 좁으면 오른쪽, E 선과 가까우면 전자 위로 올린다), E는 오른쪽 끝 선 아래(선 위로 전자가 지나간다)
  const nar = xb1 - xb0 < 34 * q;
  halo(text(el, sub(it('U'), 'b'), { x: nar ? xb1 + 6 * q : (xb0 + xb1) / 2, y: Math.min(yU - 7 * q, yE - 14 * q), 'text-anchor': nar ? 'start' : 'middle', 'font-size': 18 * q, fill: COLOR.ink }, g));
  halo(text(el, it('E'), { x: xr - 6 * q, y: yE + 27 * q, 'text-anchor': 'end', 'font-size': 18 * q, fill: COLOR.a, 'font-weight': 700 }, g));
  // L 표시(장벽 아래 x축 위)
  e('line', { x1: xb0, x2: xb1, y1: eB + 14 * q, y2: eB + 14 * q, stroke: '#000000', 'stroke-width': 1.2 });
  for (const x of [xb0, xb1]) e('line', { x1: x, x2: x, y1: eB + 8 * q, y2: eB + 20 * q, stroke: '#000000', 'stroke-width': 1.2 });
  halo(text(el, it('L'), { x: nar ? xb1 + 6 * q : (xb0 + xb1) / 2, y: eB + 30 * q, 'text-anchor': nar ? 'start' : 'middle', 'font-size': 16 * q, fill: COLOR.ink }, g));
  // |ψ|²
  const s = barrier(Ub(), En(), L()), n = 500, xs = Array.from({ length: n + 1 }, (_, i) => X0 + (X1 - X0) * i / n), ys = xs.map(s.psi2);
  const top = Math.max(...ys.filter((_, i) => xs[i] < 0)), gp = v => pB - (pB - pT - 16 * q) * v / top;
  e('polyline', { points: xs.map((x, i) => `${gx(x).toFixed(1)},${gp(ys[i]).toFixed(1)}`).join(' '), fill: 'none', stroke: '#D55E00', 'stroke-width': 2.6 * q, 'stroke-linejoin': 'round' });
  halo(text(el, `|${it('ψ')}|²`, { x: xl + 8 * q, y: pT + 6 * q, 'font-size': 17 * q, fill: '#D55E00', 'font-weight': 700 }, g));
  graph();
}

function draw() {
  if (!S) return;
  const { el, q, gx, ge } = S;
  S.balls.replaceChildren();
  const y = ge(En());
  for (const b of el2) {
    const inside = b.x > 0 && b.x < L();
    el('circle', { cx: gx(b.x), cy: y, r: 8 * q, fill: 'url(#eball)', stroke: '#000000', 'stroke-width': 1, opacity: inside ? 0.5 : 1 }, S.balls);
  }
}

stage($('graphs'), k => { G = { k }; graph(); });
function graph() {
  if (!G) return;
  G.root?.remove();
  const Gk = G.k, root = Gk.el('g'), kk = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = kk;
  G.root = root;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.3), b = bOf(Ub(), En());
  const lo = Math.min(-2, Math.floor(Math.min(-2 * b * 1e-9 / Math.LN10, Math.log10(barrier(Ub(), En(), 1e-9).t2)) / 2) * 2);   // 1 nm에서 근사식과 정확한 T의 log를 모두 담는 짝수 지수
  const pow = v => v === 0 ? '1' : `10<tspan baseline-shift="super" font-size="0.75em">${String(v).replace('-', '−')}</tspan>`;
  const step = lo <= -12 ? 4 : 2, yt = []; for (let v = 0; v >= lo; v -= step) yt.push(v);
  const F = plotFrame(kk, { x: 0, y: 10, w, h: Math.min(h - 10, 0.85 * w), xr: [0, 1], yr: [lo, 0], K: Kg, yticks: yt, yfmt: pow, xticks: [0, 0.25, 0.5, 0.75, 1],
    xname: qname('L', 'nm'), yname: qname('T', '') });
  const ref = $('ref').checked;
  if (ref) el('line', { x1: F.gx(0), y1: F.gy(0), x2: F.gx(1), y2: F.gy(-2 * b * 1e-9 / Math.LN10), stroke: '#009E73', 'stroke-width': 2.4 * Kg }, F.g);
  if (ref) {   // 정확한 T(L) 곡선. 로그 눈금에서 얇은 장벽 쪽은 직선이 아니다
    const pts = []; for (let i = 0; i <= 100; i++) { const x = i / 100, T = x ? barrier(Ub(), En(), x * 1e-9).t2 : 1; pts.push(`${F.gx(x).toFixed(1)},${F.gy(Math.max(lo, Math.log10(T))).toFixed(1)}`); }
    el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#000000', 'stroke-width': 2 * Kg, 'stroke-dasharray': `${6 * Kg} ${5 * Kg}` }, F.g);
  }
  for (const [x, t] of recs) el('rect', { x: F.gx(x) - 6 * Kg, y: F.gy(Math.log10(t)) - 6 * Kg, width: 12 * Kg, height: 12 * Kg, fill: '#56B4E9', stroke: '#000000', 'stroke-width': 1.2 }, F.g);
  if (passed > 0) {   // 지금 센 비율(빈 네모)
    const yv = F.gy(Math.log10(passed / shot));
    el('rect', { x: F.gx(L() * 1e9) - 7 * Kg, y: yv - 7 * Kg, width: 14 * Kg, height: 14 * Kg, fill: 'none', stroke: '#000000', 'stroke-width': 2.2 }, F.g);
  }
  F.frame();
  // 범례. 왼쪽 아래(곡선은 왼쪽 위에서 오른쪽 아래로 내려가므로 그 아래가 빈다)
  const lx = F.L + 22 * Kg, ly = F.B - (ref ? 86 : 38) * Kg;
  el('rect', { x: lx - 6 * Kg, y: ly - 11 * Kg, width: 12 * Kg, height: 12 * Kg, fill: '#56B4E9', stroke: '#000000', 'stroke-width': 1.2 });
  text(el, `기록한 ${it('k')}/${it('N')}`, { x: lx + 12 * Kg, y: ly, 'font-size': 15 * Kg, fill: COLOR.ink });
  el('rect', { x: lx - 7 * Kg, y: ly + 14 * Kg, width: 14 * Kg, height: 14 * Kg, fill: 'none', stroke: '#000000', 'stroke-width': 2.2 });
  text(el, `지금 센 ${it('k')}/${it('N')}`, { x: lx + 12 * Kg, y: ly + 26 * Kg, 'font-size': 15 * Kg, fill: COLOR.ink });
  if (ref) {
    el('line', { x1: lx - 10 * Kg, x2: lx + 6 * Kg, y1: ly + 47 * Kg, y2: ly + 47 * Kg, stroke: '#009E73', 'stroke-width': 2.4 * Kg });
    text(el, `${it('e')}<tspan baseline-shift="super" font-size="0.75em">−2${it('bL')}</tspan>, ${it('b')} = ${svgNum(b)} m<tspan baseline-shift="super" font-size="0.75em">−1</tspan>`, { x: lx + 12 * Kg, y: ly + 52 * Kg, 'font-size': 15 * Kg, fill: COLOR.ink });
    el('line', { x1: lx - 10 * Kg, x2: lx + 6 * Kg, y1: ly + 73 * Kg, y2: ly + 73 * Kg, stroke: '#000000', 'stroke-width': 2 * Kg, 'stroke-dasharray': `${4 * Kg} ${3 * Kg}` });
    text(el, `정확한 ${it('T')} (사각 장벽)`, { x: lx + 12 * Kg, y: ly + 78 * Kg, 'font-size': 15 * Kg, fill: COLOR.ink });
  }
}

function zero() { Tnow = barrier(Ub(), En(), L()).t2; el2 = []; shot = 0; passed = 0; acc = GAP; reads(); draw(); graph(); }
const ck = clock({
  step(dt) {
    acc += dt;
    while (acc >= GAP) { acc -= GAP; el2.push({ x: X0, v: V, fate: null }); }
    const T = Tnow;
    for (const b of el2) {
      const x0 = b.x; b.x += b.v * dt;
      if (b.fate === null && x0 < 0 && b.x >= 0) {   // 장벽에 닿은 순간 지날지 정한다
        shot++; b.fate = rnd() < T;
        if (b.fate) passed++; else { b.v = -b.v; b.x = -b.x; }
        reads(); graph();
      }
    }
    el2 = el2.filter(b => b.x <= X1 && b.x >= X0);
    draw();
  },
  reset() {
    for (const [id, v] of [['L', 0.2], ['Ub', 6.8], ['E', 5.1]]) $(id).value = v;
    $('ref').checked = false; recs = []; zero(); build();
  },
});
function clampE() { const m = +(Ub() - 0.1).toFixed(1); if (En() > m) $('E').value = m; }
for (const id of ['L', 'Ub', 'E']) $(id).addEventListener('input', () => { clampE(); if (id !== 'L') recs = []; zero(); build(); });
$('ref').addEventListener('change', graph);
// 기록을 켜 두면 1 s마다 지금 센 비율을 찍는다. 같은 L의 점은 새로 센 값으로 바꾸고, 그사이 개수가 그대로면 건너뛴다.
autoRecord({ clock: ck, every: 1, ready: () => (passed > KMIN ? '' : `지나간 전자가 ${KMIN}개를 넘으면 기록`), take() {
  const x = L() * 1e9, y = passed / shot, j = recs.findIndex(r => Math.abs(r[0] - x) < 1e-9);
  if (j >= 0 && recs[j][1] === y) return false;
  if (j >= 0) recs.splice(j, 1);
  recs.push([x, y]); if (recs.length > 60) recs.shift(); graph(); return true;
} });
zero();
