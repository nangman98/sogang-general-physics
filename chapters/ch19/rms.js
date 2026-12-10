// 19장 "압력, 온도, rms 속력" 시뮬레이션(공용 틀 core/simshell.js). 학생이 알아내는 것 하나
//   "압력은 분자가 벽에 준 운동량에서 생기고 v_rms²에 비례한다 (19.3.4). 그래서 v_rms = √(3RT/M) (19.3.5)이다."
// 장면 높이·깊이 0.300 m, 가로 L_x인 상자(빗금 친 오른쪽 벽 넓이 A = 0.0900 m²)에 기체 n mol이 있다. 점 하나가 0.0100 mol이다
// (같은 속도로 움직이는 분자 6.02×10²¹개 묶음). 분자끼리의 충돌은 교재처럼 무시하고 벽과는 탄성 충돌한다(교재 19.3).
// 압력계는 식을 쓰지 않는다. 빗금 벽에 점이 부딪칠 때마다 벽이 받은 운동량 2(nM/N)v_x를 더해 두고(gasmd.js onWall)
//   바늘 = 최근 0.5 ms 동안 받은 충격량 / (A · 0.5 ms), 읽기 카드 p = 처음부터 받은 충격량 / (A · t)
// 로 잰다. 처음 충돌 전에는 0이고 바늘은 흔들리며, 처음부터 평균은 nRT/V로 모인다.
// 속도는 맥스웰 분포에서 뽑은 뒤 세 성분 제곱합을 같게 맞추고 rms가 √(3RT/M)이 되게 한다(kinetic.js와 gasmd.js isotropize).
// T를 바꾸면 모든 속도에 √(T_new/T_old)를, 기체를 바꾸면 √(M_old/M_new)를 곱한다. 오른쪽 벽을 끌거나 slider로 부피를 바꾸면
// 점의 가로 자리만 같은 비율로 옮긴다(속도는 그대로). 무엇이든 바꾸면 측정을 처음부터 다시 한다.
// 오른쪽 위 칸은 압력의 시간 그래프, 아래 칸은 "기록"으로 찍은 점(측정 p 대 v_rms² 또는 nMv_rms²/3V)이다. "기록"은 연속 기록이다.
// 켜 두면 3 ms 넘게 잰 뒤 1 s마다 지금 설정의 점을 처음부터 평균한 p로 고쳐 찍고, 설정을 바꾸면 새 점을 찍는다. "식 (19.3.4)"를 켜면
// 두 칸에 기준선(위 nRT/V, 아래 p = nMv_rms²/3V)을 겹친다(처음에는 꺼 둔다).
// 분자는 실제 속력으로 실제 크기의 상자를 움직이고 시간만 느리게 돌린다(화면 1 s = 실제 1 ms, t 읽기는 실제 시간).
import { GASES, R, vrms, rng } from './kinetic.js';
import { makeGas, place, maxwellVel, isotropize, scaleVel, step, sumV2 } from './gasmd.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { paints, box, cubeBack, cubeFront, thermometer, dragger, setSlider, plotFrame, qname, sub, halo, sym, clamp, SERIF } from './scenery.js';

const LY = 0.3, LZ = 0.3, A = LY * LZ, DOT = 0.01, SLOW = 1e-3, WIN = 5e-4, T_END = 0.06, LX_MAX = 0.6, TREC = 3e-3, MAXREC = 60;
const $ = id => document.getElementById(id);
// 유효숫자 3자리(0은 0.0). 1000 kPa 넘으면 10 단위로 반올림
const sig3 = x => { if (x === 0) return '0.0'; const d = 2 - Math.floor(Math.log10(Math.abs(x))); return d >= 0 ? fmt(x, d) : fmt(Math.round(x * 10 ** d) / 10 ** d, 0); };
const T = () => Number($('T').value), nMol = () => Number($('n').value), Vol = () => Number($('V').value), gas = () => GASES.find(g => g.key === $('gas').value);
const Lx = () => Vol() / A;
let g = null, Tnow = T(), Mnow = gas().M, t = 0, J = 0, hits = [], series = [], recs = [], run = 0;   // run: 측정을 처음부터 다시 한 횟수
let S = null, G = null, Gk = null, kick = null;
const drag = { scene: dragger($('scene')) };
const it = s => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.12em">${s}</tspan>`;

// 점 N개를 새로 뽑는다(씨앗 고정). 처음 자리는 상자 안 아무 곳.
function newGas() {
  const rand = rng(5), N = Math.round(nMol() / DOT);
  g = makeGas({ N, L: [Lx(), LY, LZ] });
  place(g, rand);
  maxwellVel(g, Math.sqrt(R * T() / gas().M), rand);
  isotropize(g, vrms(T(), gas().M));
  Tnow = T(); Mnow = gas().M;
  S?.redots();
}
newGas();

// 지금 점들의 rms 속력 √((v²)avg)
const vNow = () => Math.sqrt(sumV2(g) / g.N);
// 처음부터 평균 압력(Pa)과 최근 0.5 ms 평균 압력(Pa). 점 하나의 질량은 (n/N)·M이다.
const mDot = () => nMol() / g.N * gas().M;
const pCum = () => t > 0 ? mDot() * J / (A * t) : 0;
// hits는 걸음마다 [시작 시각, 그 걸음에 빗금 벽이 받은 Σ2v_x]이고 최근 0.5 ms 안에 시작한 걸음만 남긴다.
const pWin = () => { const w = hits.length ? t - hits[0][0] : 0; return w > 0 ? mDot() * hits.reduce((s, h) => s + h[1], 0) / (A * w) : 0; };
const pRef = () => nMol() * R * T() / Vol();   // (19.2.1) p = nRT/V

stage($('scene'), k => {
  const { el, set, w, h } = k, K = clamp(Math.min(h, 0.75 * w) / 240, 1, 1.8), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  // 왼쪽 온도계, 가운데 상자, 오른쪽 2mv_x 화살표 자리, 오른쪽 위 압력계. 상자 윗면은 읽기 카드(높이 약 118 px) 아래에 둔다.
  const CARD = 134, thx = 24 + 12 * q, xL = thx + 50 * q, right = Math.min(84 * K, 0.18 * w), bot = 32 * q;
  const Sz = Math.max(50, Math.min((h - CARD - 26 - bot) / 1.24, (w - xL - right) / (LX_MAX / LY + 0.34)));   // 0.300 m의 화면 길이
  const x0 = xL, y0 = h - bot;
  el('rect', { x: x0 - 16 * q, y: y0 - 2, width: (LX_MAX / LY) * Sz + 0.34 * Sz + 32 * q, height: 7 * q, rx: 2, fill: '#c9ced3', stroke: '#9aa2a9' });
  const back = el('g'), molLayer = el('g'), flashLayer = el('g'), front = el('g');
  // 압력계. 오른쪽 위에 고정하고 관으로 빗금 벽 윗모서리와 잇는다. 눈금 끝은 기준값의 2배쯤인 깔끔한 값이다.
  const rg = clamp(Math.min(0.2 * Sz, (CARD - 14) / 2), 30, 60), gx = w - rg - 14, gy = 10 + rg;
  const tube = el('polyline', { fill: 'none', stroke: '#8d97a1', 'stroke-width': 7 * q, 'stroke-linejoin': 'round' });
  const tubeIn = el('polyline', { fill: 'none', stroke: '#e2e6ea', 'stroke-width': 3 * q, 'stroke-linejoin': 'round' });
  el('circle', { cx: gx, cy: gy, r: rg + 4 * q, fill: '#59636c' });
  el('circle', { cx: gx, cy: gy, r: rg, fill: 'url(#dial)', stroke: '#2f363d', 'stroke-width': 1.2 });
  const dialTicks = el('g');
  const unit = el('text', { x: gx, y: gy + 0.8 * rg, 'text-anchor': 'middle', 'font-size': 0.22 * rg, fill: '#555555' });
  unit.textContent = 'kPa';
  const needle = el('line', { x1: gx, y1: gy, stroke: COLOR.ink, 'stroke-width': 2.2 * q, 'stroke-linecap': 'round' });
  el('circle', { cx: gx, cy: gy, r: 3.5 * q, fill: COLOR.ink });
  // 상자 아래 가로 길이 L_x
  const lxLab = halo(el('text', { y: y0 + 24 * q, 'text-anchor': 'middle', 'font-size': 16 * q, fill: '#2b3138' }));
  // 온도계. 붉은 기둥 끝을 위아래로 끈다.
  const th = thermometer(el, { x: thx, top: CARD + 22, bottom: h - 12, lo: 0, hi: 1000, ticks: [0, 200, 400, 600, 800, 1000], K });
  halo(el('text', { x: thx, y: CARD + 12, 'text-anchor': 'middle', 'font-size': 15 * q, fill: '#3a4148' })).innerHTML = `${it('T')} (K)`;
  drag.scene(th.grip, (X, Y) => setSlider($('T'), th.Tof(Y)));
  // 흰 분자의 v 화살표와 벽에 넘겨준 2mv_x 화살표
  const vArr = bigArrow(k, COLOR.vel, { bw: 5 * K, hl: 12 * K, hw: 15 * K }), kArr = bigArrow(k, COLOR.b, { bw: 6 * K, hl: 14 * K, hw: 17 * K });
  const vLab = halo(sym(el, 'v', { 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.vel, 'text-anchor': 'middle' }));
  const kLab = halo(sym(el, `<tspan font-style="normal">2</tspan>mv<tspan dy="0.3em" font-size="0.68em">x</tspan>`, { 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.b, 'text-anchor': 'middle' }));
  const flashes = Array.from({ length: 30 }, () => el('circle', { r: 0, fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5, opacity: 0 }, flashLayer));
  for (const f of flashes) f.age = 9;
  // 오른쪽 벽 손잡이. 끌면 가로 길이(부피)가 바뀐다.
  const grip = el('g', { style: 'cursor: ew-resize' });
  el('rect', { x: -7 * q, y: -22 * q, width: 14 * q, height: 44 * q, rx: 6 * q, fill: '#ffffff', 'fill-opacity': 0.92, stroke: COLOR.ink, 'stroke-width': 2 }, grip);
  for (const d of [-6, 0, 6]) el('line', { x1: -3 * q, x2: 3 * q, y1: d * q, y2: d * q, stroke: COLOR.ink, 'stroke-width': 1.4 }, grip);
  S = { el, set, K, q, Sz, x0, y0, back, front, molLayer, dots: [], th, vArr, kArr, vLab, kLab, flashes, fi: 0, needle, gx, gy, rg, dialTicks, tube, tubeIn, lxLab, grip, right, pTop: 0, C: null };
  drag.scene(grip, X => setSlider($('V'), clamp((X - S.x0 - 0.17 * Sz) / Sz * LY, 0.1, LX_MAX) * A));
  S.redots = () => {
    S.molLayer.replaceChildren();
    S.dots = Array.from({ length: g.N }, (_, i) => S.el('circle', i === 0 ? { fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2 } : { fill: 'url(#mol)' }, S.molLayer));
    S.dots[0] && S.molLayer.appendChild(S.dots[0]);   // 흰 분자를 맨 위에
  };
  S.redots();
  buildBox(); buildDial();
  draw();
});

// 상자(부피가 바뀔 때마다 다시 그린다)
function buildBox() {
  const { el, Sz, x0, y0, q } = S, C = box(x0, y0, Sz, Lx() / LY);
  S.C = C;
  S.back.replaceChildren(); S.front.replaceChildren();
  cubeBack((n, a) => el(n, a, S.back), C);
  cubeFront((n, a) => el(n, a, S.front), C);
  const [wx, wy] = C.P(1, 0.5, 0.5);
  S.grip.setAttribute('transform', `translate(${wx.toFixed(1)},${wy.toFixed(1)})`);
  const [tx, ty] = C.P(1, 1, 0.5), yb = C.P(1, 1, 0)[1] - 12 * q;   // 관의 가로 부분은 상자 윗면 바로 위(읽기 카드 아래)
  const pts = `${S.gx.toFixed(1)},${(S.gy + S.rg).toFixed(1)} ${S.gx.toFixed(1)},${yb.toFixed(1)} ${tx.toFixed(1)},${yb.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`;
  S.tube.setAttribute('points', pts); S.tubeIn.setAttribute('points', pts);
  S.lxLab.setAttribute('x', (x0 + C.wx * Sz / 2).toFixed(1));
  S.lxLab.innerHTML = `${it('L')}<tspan baseline-shift="sub" font-size="0.7em">x</tspan> = ${fmt(Lx(), 3)} m`;
}
// 압력계 눈금. 끝값은 nRT/V의 1.6배 이상인 1·1.5·2·3·4·5·6·8 × 10^k kPa, 270°.
function dialMax() { const x = 1.6 * pRef() / 1000, e = 10 ** Math.floor(Math.log10(x)); for (const d of [1, 1.5, 2, 3, 4, 5, 6, 8, 10]) if (d * e >= x) return d * e; }
function buildDial() {
  const { el, gx, gy, rg } = S, top = dialMax();
  S.pTop = top; S.dialTicks.replaceChildren();
  for (let i = 0; i <= 8; i++) {
    const a = (-225 + 270 * i / 8) * Math.PI / 180, r1 = rg * (i % 2 ? 0.86 : 0.78), r2 = rg * 0.94;
    el('line', { x1: gx + r1 * Math.cos(a), y1: gy + r1 * Math.sin(a), x2: gx + r2 * Math.cos(a), y2: gy + r2 * Math.sin(a), stroke: '#2f363d', 'stroke-width': i % 2 ? 1 : 1.6 }, S.dialTicks);
    if (i % 4 === 0) el('text', { x: gx + 0.56 * rg * Math.cos(a), y: gy + 0.56 * rg * Math.sin(a) + 0.08 * rg, 'text-anchor': 'middle', 'font-size': 0.24 * rg, fill: '#2f363d' }, S.dialTicks).textContent = String(+(top * i / 8).toPrecision(3));
  }
}

stage($('graphs'), k => { Gk = k; buildGraphs(); });

// 축 끝값. x 이상인 1·1.2·1.5·2·2.5·3·4·5·6·8 × 10^k
function up(x) { const e = 10 ** Math.floor(Math.log10(x)); for (const d of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= x * (1 - 1e-9)) return +(d * e).toPrecision(6); }
function xOf(r) { return $('axis').value === 'v2' ? r.v2 / 1e6 : r.kin / 1000; }
function buildGraphs() {
  if (!Gk) return;
  Gk.root?.remove();
  const root = Gk.el('g'), k = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = k;
  Gk.root = root;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.3), q = Math.sqrt(Kg), half = (h - 12 * Kg) / 2;
  // 위 칸 p(t)
  const yTop = up(1.7 * pRef() / 1000);
  const P1 = plotFrame(k, { x: 0, y: 0, w, h: half, xr: [0, T_END * 1000], yr: [0, yTop], K: Kg, xticks: [0, 10, 20, 30, 40, 50, 60],
    xname: qname('t', 'ms'), yname: qname('p', 'kPa') });
  const ref = el('line', { x1: P1.L, x2: P1.R, y1: P1.gy(pRef() / 1000), y2: P1.gy(pRef() / 1000), stroke: COLOR.ink, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }, P1.g);
  const win = el('polyline', { fill: 'none', stroke: COLOR.a, 'stroke-width': 1.4, 'stroke-linejoin': 'round' }, P1.g);
  const cum = el('polyline', { fill: 'none', stroke: COLOR.b, 'stroke-width': 3 * q, 'stroke-linejoin': 'round' }, P1.g);
  P1.frame();
  // 범례(칸 이름 줄 오른쪽)
  const lg = (x, color, dash, html) => {
    el('line', { x1: x, x2: x + 22 * Kg, y1: P1.T - 0.65 * P1.big - 5 * Kg, y2: P1.T - 0.65 * P1.big - 5 * Kg, stroke: color, 'stroke-width': dash ? 1.6 : 3, ...(dash ? { 'stroke-dasharray': '6 4' } : {}) });
    const t = el('text', { x: x + 27 * Kg, y: P1.T - 0.65 * P1.big, 'font-size': 13 * Kg, fill: '#333333' }); t.innerHTML = html; return t;
  };
  let lx = P1.R;
  const on = $('ref').checked;
  ref.style.display = on ? '' : 'none';
  for (const [color, dash, html] of [[COLOR.ink, true, `${it('nRT')}/${it('V')}`], [COLOR.b, false, '처음부터 평균'], [COLOR.a, false, '0.5 ms 평균']].filter(x => on || !x[1])) {
    const tmp = lg(0, color, dash, html), wd = tmp.getBBox().width + 27 * Kg; tmp.previousSibling.remove(); tmp.remove();
    lx -= wd; lg(lx, color, dash, html); lx -= 14 * Kg;
  }
  // 아래 칸, 기록한 점
  const kin = $('axis').value === 'kin', cur = now();
  const xs = recs.map(xOf).concat([xOf(cur)]), ys = recs.map(r => r.p / 1000).concat([pRef() / 1000, cur.p / 1000]);
  const xMax = up(1.15 * Math.max(...xs, 1e-9)), yMax = kin ? Math.max(up(1.15 * Math.max(...ys)), xMax) : up(1.15 * Math.max(...ys));
  const X2 = kin ? Math.max(xMax, yMax) : xMax;
  const P2 = plotFrame(k, { x: 0, y: half + 12 * Kg, w, h: half, xr: [0, X2], yr: [0, kin ? X2 : yMax], K: Kg,
    xname: kin ? `${it('nM')}${it('v')}<tspan baseline-shift="sub" font-size="0.7em">rms</tspan><tspan baseline-shift="super" font-size="0.7em">2</tspan>/3${it('V')} (kPa)` : `${it('v')}<tspan baseline-shift="sub" font-size="0.7em">rms</tspan><tspan baseline-shift="super" font-size="0.7em">2</tspan> (10<tspan baseline-shift="super" font-size="0.7em">6</tspan> m²/s²)`,
    yname: `측정한 ${qname('p', 'kPa')}` });
  // 기준선. nMv_rms²/3V 축이면 기울기 1, v_rms² 축이면 지금 n, M, V의 기울기 nM/3V (19.3.4)
  const slope = kin ? 1 : nMol() * gas().M / (3 * Vol()) * 1e6 / 1000;
  const line = el('line', { x1: P2.gx(0), y1: P2.gy(0), x2: P2.gx(X2), y2: P2.gy(slope * X2), stroke: COLOR.ink, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }, P2.g);
  const lineLab = halo(el('text', { 'font-size': 14 * Kg, fill: '#333333' }, P2.g));
  lineLab.innerHTML = `${it('p')} = ${it('nM')}${it('v')}<tspan baseline-shift="sub" font-size="0.7em">rms</tspan><tspan baseline-shift="super" font-size="0.7em">2</tspan>/3${it('V')}`;
  // 이름은 칸 왼쪽 위 구석. 기준선과 점들은 원점에서 오른쪽 위로 가므로 이 자리와 겹치지 않는다.
  line.style.display = lineLab.style.display = on ? '' : 'none';
  lineLab.setAttribute('text-anchor', 'start'); lineLab.setAttribute('x', (P2.L + 10 * Kg).toFixed(1)); lineLab.setAttribute('y', (P2.T + 22 * Kg).toFixed(1));
  // v_rms² 축에서는 지금과 nM/V가 같은 점만 채우고 나머지는 속 빈 점이다(기준선의 기울기 nM/3V가 다르다).
  const key = nMol() * gas().M / Vol();
  for (const r of recs) {
    const same = kin || Math.abs(r.key - key) <= 1e-9 * key;
    el('circle', { cx: P2.gx(xOf(r)), cy: P2.gy(r.p / 1000), r: 5.5 * q, fill: same ? COLOR.b : '#ffffff', stroke: same ? '#ffffff' : COLOR.b, 'stroke-width': same ? 1.5 : 2 }, P2.g);
  }
  const mark = el('circle', { r: 7 * q, fill: 'none', stroke: COLOR.b, 'stroke-width': 2.2 }, P2.g);
  P2.frame();
  G = { P1, P2, win, cum, ref, mark, X2, yMax: kin ? X2 : yMax };
  draw();
}

// 지금 설정과 측정값. v2는 점들의 v_rms², kin은 nMv_rms²/3V(Pa), p는 처음부터 평균 압력(Pa), key는 nM/V
function now() { const v = vNow(); return { v2: v * v, kin: nMol() * gas().M * v * v / (3 * Vol()), p: pCum(), key: nMol() * gas().M / Vol() }; }

function draw() {
  if (!S || !G || !S.C) return;
  const K = S.K, q = S.q, C = S.C, gs = gas();
  // 점들
  const pad = x => 0.02 + 0.96 * x;
  for (let i = 0; i < g.N; i++) {
    const [X, Y] = C.P(pad(g.x[3 * i] / g.L[0]), pad(g.x[3 * i + 1] / LY), g.x[3 * i + 2] / LZ), d = S.dots[i];
    d.setAttribute('cx', X.toFixed(1)); d.setAttribute('cy', Y.toFixed(1)); d.setAttribute('r', ((0.022 * S.Sz) * (0.8 + 0.35 * g.x[3 * i + 2] / LZ)).toFixed(2));
  }
  S.th.set(T());
  const pw = pWin() / 1000, a = (-225 + 270 * Math.min(pw, S.pTop) / S.pTop) * Math.PI / 180, r = 0.78 * S.rg;
  S.set(S.needle, { x2: S.gx + r * Math.cos(a), y2: S.gy + r * Math.sin(a) });
  // 흰 분자의 속도 화살표. 1000 m/s가 화면 30K px(최대 70K px).
  if (g.N) {
    const [X, Y] = C.P(pad(g.x[0] / g.L[0]), pad(g.x[1] / LY), g.x[2] / LZ), u = [g.v[0], g.v[1], g.v[2]], sp = Math.hypot(...u);
    const dX = u[0] - u[2] * C.dx / S.Sz, dY = -u[1] - u[2] * C.dy / S.Sz, dl = Math.hypot(dX, dY) || 1;
    const len = Math.min(70 * K, 30 * K * sp / 1000), rr = 0.03 * S.Sz;
    S.vArr.set(X + dX / dl * rr, Y + dY / dl * rr, X + dX / dl * (rr + len), Y + dY / dl * (rr + len));
    S.set(S.vLab, { x: X + dX / dl * (rr + len + 14 * q), y: Y + dY / dl * (rr + len + 14 * q) + 7 * q });
    S.vLab.style.display = len < 14 ? 'none' : '';
  }
  const show = kick && kick.age < 0.8;
  S.kArr.g.style.display = S.kLab.style.display = show ? '' : 'none';
  if (show) {
    const L2 = Math.min(S.right - 12 * q, 2 * 30 * K * kick.vx / 1000);
    S.kArr.set(kick.X, kick.Y, kick.X + L2, kick.Y);
    S.set(S.kLab, { x: kick.X + Math.max(L2, 30 * q) / 2, y: kick.Y - 14 * K });
    S.kArr.g.style.opacity = S.kLab.style.opacity = String(Math.min(1, 2.5 * (0.8 - kick.age)));
  }
  for (const f of S.flashes) {
    const on = f.age < 0.35;
    f.setAttribute('opacity', on ? (0.9 * (1 - f.age / 0.35)).toFixed(2) : 0);
    if (on) f.setAttribute('r', (3 * q + 10 * q * f.age / 0.35).toFixed(1));
  }
  // 그래프
  const { P1, P2 } = G, pts = s => s.map(([u, v]) => `${P1.gx(u).toFixed(1)},${P1.gy(v).toFixed(1)}`).join(' ');
  G.win.setAttribute('points', pts(series.map(s => [s[0], s[1]])));
  G.cum.setAttribute('points', pts(series.map(s => [s[0], s[2]])));
  const c = now(), xm = xOf(c);
  G.mark.style.display = t > 0 ? '' : 'none';
  G.mark.setAttribute('cx', P2.gx(Math.min(xm, G.X2)).toFixed(1)); G.mark.setAttribute('cy', P2.gy(Math.min(c.p / 1000, G.yMax)).toFixed(1));
  // 읽기
  $('vval').innerHTML = tex(`\\textcolor{#840025}{v_{rms} = ${fmt(vNow(), 0)}\\ \\mathrm{m/s}}`);
  $('pval').innerHTML = `벽 충격량으로 잰 ${tex(`p = ${sig3(c.p / 1000)}\\ \\mathrm{kPa}`)}`;
  $('rval').innerHTML = tex(`nRT/V = ${sig3(pRef() / 1000)}\\ \\mathrm{kPa}`);
  $('tval').innerHTML = tex(`t = ${fmt(t * 1000, 2)}\\ \\mathrm{ms}`);
  $('Tval').innerHTML = tex(`${T()}\\ \\mathrm{K}`);
  $('nval').innerHTML = tex(`${fmt(nMol(), 2)}\\ \\mathrm{mol}`);
  $('Vval').innerHTML = tex(`${fmt(Vol(), 4)}\\ \\mathrm{m^3}`);
  $('Mval').innerHTML = tex(`M = ${fmt(gs.M * 1000, gs.M < 0.003 ? 2 : 1)}\\ \\mathrm{g/mol}`);
}

// 측정을 처음부터. 점들은 그대로 둔다.
function restart() { run++; t = 0; J = 0; hits = []; series = []; kick = null; if (S) for (const f of S.flashes) f.age = 9; }
// ↺는 설정(T, n, V, 기체, 가로축, 기준선)을 처음 값으로 돌리고 기록을 지운다.
const START = { T: 300, n: 1, V: 0.027, gas: 'N2', axis: 'v2' };
function reset() {
  for (const id in START) $(id).value = START[id];
  $('ref').checked = false;
  restart(); recs = []; newGas(); S && buildBox(); S && buildDial(); buildGraphs(); draw();
}

const ck = clock({
  step(dt) {
    const real = dt * SLOW;
    if (S) for (const f of S.flashes) f.age += dt;
    if (kick) kick.age += dt;
    const cur = [t, 0];
    hits.push(cur);
    step(g, real, {
      onWall(a, side, dv, i) {
        if (a !== 0 || side !== 1) return;
        J += dv; cur[1] += dv;
        if (!S?.C) return;
        const pad = x => 0.02 + 0.96 * x, [X, Y] = S.C.P(1, pad(g.x[3 * i + 1] / LY), g.x[3 * i + 2] / LZ);
        const f = S.flashes[S.fi++ % S.flashes.length];
        f.age = 0; f.setAttribute('cx', X.toFixed(1)); f.setAttribute('cy', Y.toFixed(1));
        if (i === 0) kick = { X: X + 3, Y, vx: dv / 2, age: 0 };
      },
    });
    t += real;
    while (hits.length && hits[0][0] < t - WIN) hits.shift();
    series.push([t * 1000, pWin() / 1000, pCum() / 1000]);
    draw();
    return t < T_END;
  },
  reset,
  ended: () => t >= T_END,
});

const changed = () => { restart(); S && buildDial(); buildGraphs(); draw(); };
$('T').addEventListener('input', () => { scaleVel(g, Math.sqrt(T() / Tnow)); Tnow = T(); changed(); });
$('gas').addEventListener('input', () => { scaleVel(g, Math.sqrt(Mnow / gas().M)); Mnow = gas().M; changed(); });
$('n').addEventListener('input', () => { newGas(); changed(); });
$('V').addEventListener('input', () => {
  const f = Lx() / g.L[0];
  for (let i = 0; i < g.N; i++) g.x[3 * i] *= f;
  g.L[0] = Lx();
  S && buildBox(); changed();
});
for (const id of ['axis', 'ref']) $(id).addEventListener('input', () => { buildGraphs(); });
// 연속 기록. 같은 측정(설정을 바꾸지 않은 동안)의 점은 하나만 두고 처음부터 평균한 p로 고친다. 설정을 바꾸면 새 점이다.
autoRecord({ clock: ck, every: 1, ready: () => (t < TREC ? `${TREC * 1000} ms 넘게 잰 뒤 기록` : ''), take() {
  const c = { ...now(), run }, last = recs[recs.length - 1];
  if (last && last.run === run) { if (last.p === c.p) return false; recs[recs.length - 1] = c; }
  else { recs.push(c); if (recs.length > MAXREC) recs.shift(); }
  buildGraphs(); return true;
} });
reset();
