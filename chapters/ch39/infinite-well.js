// 39장 "무한 퍼텐셜 우물" 시뮬레이션(2026-12-08 고침). 학생이 알아내는 것 하나
//   "우물에 갇힌 전자의 준위 에너지는 n²에 비례하고 폭 L의 제곱에 반비례한다(39.1.4)."
// 폭 L인 1차원 무한 우물에 전자가 바닥 상태 E_1에 있다. 처음에는 E_1만 보이고 위 준위는 숨어 있다.
// 왼쪽 광원이 파장 λ인 광자를 쏜다. 광자 에너지 hf = hc/λ (39.1.6)가 전자가 있는 준위에서 위 준위까지의 간격과 1 % 안에서 같으면
// 흡수되어 전자가 그 준위로 뛰고 그 준위가 사다리에 드러난다. 아니면 우물을 지나 나간다. 들뜬 전자는 잠시 뒤 아래 준위 하나를 골라 내려오며 광자를 낸다.
// "자동 훑기"를 켜고 재생하면 전자가 바닥 상태에 있을 때마다 λ를 0.9 %씩 줄이며 광자를 쏜다. 그래프 맨 위 띠에 쏜 광자의 hf마다
// 흡수(진한 빨강)와 통과(회색)를 표시하므로 흡수선이 드러난다. "기록"은 연속 기록이다. 켜 두면 0.5 s마다 지금 L에서 흡수된 준위마다
// (n, E_n = E_1 + hf) 점을 가운데 칸에, 1 → 2 흡수가 있으면 (L, E_2 − E_1) 점을 아래 칸(로그 눈금)에 찍는다(같은 L, n의 점은 새 값으로 바꾼다). 읽기 칸 둘째 줄은 마지막 흡수 광자의 hf 값을 수로 적어
// 첫 줄의 지금 광자 hf와 헷갈리지 않게 한다. "식 (39.1.4)"를 켜면 지금 L의 E_n 곡선과 E_2 − E_1 = 3h²/8mL² 곡선을 겹친다.
// 아래 칸에서 기록 점이 둘 이상이면 마지막 두 점을 잇는 선의 기울기를 적는다(−2).
// hf 화살표(파랑)는 전자의 준위에서 위로 hf만큼 뻗고 끝을 끌면 λ가 바뀐다. 오른쪽 벽을 끌면 L이 바뀐다(드러난 준위는 다시 숨는다).
import { wellEnergyEV, photonEV, photonLambda, absorbTo } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, stepOf, minus } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { paints, dragger, setSlider, plotFrame, it, sb, halo, clamp, sig, wavePath, SERIF } from './scenery.js';

const NMAX = 5, V = 560, HOLD = 0.8, MOVE = 0.35, GAP = 1.0, SGAP = 0.06, SSTEP = 0.004;   // 광자 빠르기(px/s), 머무는 시간, 뛰는 시간, 쏘는 간격(s), 훑기 간격(s)과 log λ 걸음
const HF0 = -0.2, HF1 = 3.2;   // 띠의 log10 hf (eV) 구간
const BLUE = COLOR.vel, ORANGE = COLOR.b, WAVE = COLOR.water, RED = COLOR.c, INK = COLOR.ink;
const $ = id => document.getElementById(id);
const Lpm = () => Number($('L').value), Lm = () => Lpm() * 1e-12;
const lamNm = () => 10 ** Number($('lam').value);
const hf = () => photonEV(lamNm() * 1e-9);
const E = n => wellEnergyEV(n, Lm());
const drag = dragger($('scene'));
let S = null, G = null;
// 전자 상태. n은 지금 준위, from → n으로 움직이는 중이면 move < 1. last는 마지막으로 뛴 두 준위와 방향, absorbed는 마지막 흡수.
let n = 1, from = 1, move = 1, hold = 0, wait = GAP, last = null, absorbed = null, photons = [], time = 0, pending = false;
let found = new Set([1]), strip = [], rec = [], absAll = new Map();   // absAll 지금 L에서 흡수된 준위 m → 흡수한 hf

const level = () => (move < 1 ? from : n);
const idle = () => move >= 1 && !pending;

function top() {   // 에너지 축 끝값. E_5의 1.08배 이상인 가장 작은 1·1.5·2·2.5·3·4·5·6·8 × 10^k
  const want = 1.08 * E(NMAX), e = 10 ** Math.floor(Math.log10(want));
  for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= want - 1e-12) return d * e;
}

$('hfval').innerHTML = tex('hf = 0000\\ \\mathrm{eV}'); $('dEval').innerHTML = tex('E_5 = E_1 + hf = 0000\\ \\mathrm{eV}');
stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.7 * w) / 330, 0.85, 1.5), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg39)' });
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const fs = 15 * q, T = rb.bottom - box.top + 30 * q, B = h - 30 * q;
  const Ax = 56 * q, wall = 18 * q, Wl = Ax + 64 * q, labW = 118 * q, Wmax = Math.max(80, w - Wl - 2 * wall - labW - 16);
  const lamp = { x: 14 * q, y: B - 54 * q };
  S = { k, el, K, q, fs, w, h, T, B, Ax, wall, Wl, Wmax, lamp };
  reads();
  // 에너지 축
  S.axis = el('g');
  el('line', { x1: Ax, y1: B, x2: Ax, y2: T - 8 * q, stroke: INK, 'stroke-width': 1.5 });
  el('text', { x: 6, y: T - 14 * q, 'font-size': 16 * q }).innerHTML = `${it('E')} (eV)`;
  // 광원. 금속 상자와 렌즈, 쏠 때 빛난다.
  const lw = 54 * q, lh = 36 * q;
  S.lampG = el('g', { transform: `translate(${lamp.x},${lamp.y})` });
  el('rect', { x: 0, y: -lh / 2, width: lw, height: lh, rx: 6 * q, fill: 'url(#steelv39)', stroke: '#4f5861', 'stroke-width': 1.5 }, S.lampG);
  el('rect', { x: 5 * q, y: -lh / 2 + 5 * q, width: lw - 20 * q, height: lh - 10 * q, rx: 3, fill: '#3b4248' }, S.lampG);
  for (let i = 0; i < 3; i++) el('line', { x1: 10 * q + i * 9 * q, y1: -lh / 2 + 9 * q, x2: 10 * q + i * 9 * q, y2: lh / 2 - 9 * q, stroke: '#6b747d', 'stroke-width': 2 }, S.lampG);
  el('rect', { x: lw - 2, y: -8 * q, width: 10 * q, height: 16 * q, rx: 3, fill: '#c9d6e2', stroke: '#4f5861', 'stroke-width': 1.2 }, S.lampG);
  S.flash = el('circle', { cx: lw + 8 * q, cy: 0, r: 18 * q, fill: 'url(#glow39)', opacity: 0 }, S.lampG);
  S.lampEnd = { x: lamp.x + lw + 8 * q, y: lamp.y };
  S.well = el('g'); S.levels = el('g'); S.labels = el('g'); S.psi = el('path', { fill: 'none', stroke: WAVE, 'stroke-width': 2.5 * q });
  S.trans = bigArrow(k, ORANGE, { bw: 4 * q, hl: 12 * q, hw: 13 * q });
  S.electron = el('circle', { r: 7 * q, fill: 'url(#elec39)', stroke: '#1a1a1a', 'stroke-width': 1.3 });
  S.ph = el('g');
  S.hfA = bigArrow(k, BLUE, { bw: 5 * q, hl: 14 * q, hw: 16 * q });
  S.hfLab = halo(el('text', { 'font-size': 20 * q, fill: BLUE, 'font-family': SERIF, 'font-style': 'italic', 'font-weight': 700 }));
  S.hfLab.textContent = 'hf';
  S.grip = el('circle', { r: 9 * q, fill: '#ffffff', stroke: BLUE, 'stroke-width': 3, style: 'cursor: ns-resize' });
  drag(S.grip, (X, Y) => {
    const y0 = S.Y(E(level())), dE = Math.max(0.02 * E(1), (y0 - Y) / S.scale);
    setSlider($('lam'), Math.log10(photonLambda(dE) * 1e9));
  });
  // 오른쪽 벽을 끌면 L
  S.wallGrab = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: ew-resize' });
  drag(S.wallGrab, X => setSlider($('L'), 1000 * (X - wall / 2 - S.Wl - wall) / S.Wmax));
  build(); draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.3);
  const sh = 116 * Kg, h2 = Math.round((h - sh) * 0.5);
  // 맨 위 띠. 가로축 log hf
  const SP = plotFrame(k, { x: 0, y: 0, w, h: sh, xr: [HF0, HF1], yr: [0, 1], K: Kg, yticks: [], xticks: [0, 1, 2, 3],
    xfmt: v => String(10 ** v), xname: `${it('hf')} (eV)`, yname: '쏜 광자' });
  const ticks = el('g', {}, SP.g); SP.frame();
  const EP = plotFrame(k, { x: 0, y: sh + 4, w, h: h2, xr: [0, 5.5], yr: [0, 1], K: Kg, xticks: [1, 2, 3, 4, 5], yticks: [], xname: `${it('n')}`, yname: `${it('E')}${sb(it('n', '1em'))} (eV)` });
  const eyt = el('g'), eref = el('polyline', { fill: 'none', stroke: RED, 'stroke-width': 2.5 }, EP.g), ept = el('g', {}, EP.g);
  EP.frame();
  const LP = plotFrame(k, { x: 0, y: sh + 8 + h2, w, h: h - sh - 8 - h2, xr: [2, 3], yr: [-1, 3], K: Kg, xticks: [2, Math.log10(200), Math.log10(500), 3], yticks: [-1, 0, 1, 2, 3],
    xfmt: v => String(Math.round(10 ** v)), yfmt: v => String(+(10 ** v).toPrecision(2)), xname: `${it('L')} (pm)`, yname: `${it('E')}${sb('2')} − ${it('E')}${sb('1')} (eV)` });
  const lref = el('line', { stroke: RED, 'stroke-width': 2.5 }, LP.g), lpt = el('g', {}, LP.g);
  LP.frame();
  const slope = halo(el('text', { x: LP.R - 10, y: LP.T + 20 * Kg, 'text-anchor': 'end', 'font-size': 14 * Kg, fill: INK }), 3);
  G = { k, Kg, SP, EP, LP, ticks, eyt, eref, ept, lref, lpt, slope };
  draw();
});

// 축과 우물, 드러난 준위처럼 L에 따라 바뀌는 것을 다시 그린다.
function build() {
  if (!S) return;
  const { el, q, fs, T, B, Ax, wall, Wl } = S, tp = top(), st = stepOf(0, tp);
  S.scale = (B - T) / tp; S.Y = e => B - e * S.scale;
  S.axis.replaceChildren();
  for (let v = 0; v <= tp + 1e-9; v += st) {
    el('line', { x1: Ax - 6 * q, y1: S.Y(v), x2: Ax, y2: S.Y(v), stroke: INK }, S.axis);
    el('text', { x: Ax - 10 * q, y: S.Y(v) + 0.35 * 13 * q, 'text-anchor': 'end', 'font-size': 13 * q, fill: '#555555' }, S.axis).textContent = minus(+v.toPrecision(6));
  }
  const inner = S.Wmax * Lpm() / 1000, x0 = Wl + wall, x1 = x0 + inner;
  S.x0 = x0; S.x1 = x1; S.cx = (x0 + x1) / 2;
  S.well.replaceChildren();
  const g = S.well;
  el('rect', { x: Wl, y: T - 10 * q, width: wall, height: B - T + 10 * q, fill: 'url(#hatch39)', stroke: '#5b5548', 'stroke-width': 1.4 }, g);
  el('rect', { x: x1, y: T - 10 * q, width: wall, height: B - T + 10 * q, fill: 'url(#hatch39)', stroke: '#5b5548', 'stroke-width': 1.4 }, g);
  el('rect', { x: x0, y: B, width: inner, height: 4 * q, fill: '#5b5548' }, g);
  el('rect', { x: x0, y: T - 10 * q, width: inner, height: B - T + 10 * q, fill: '#ffffff', 'fill-opacity': 0.55 }, g);
  const yd = B + 16 * q;
  el('line', { x1: x0, y1: yd, x2: x1, y2: yd, stroke: INK, 'stroke-width': 1.2 }, g);
  for (const x of [x0, x1]) el('line', { x1: x, y1: yd - 5 * q, x2: x, y2: yd + 5 * q, stroke: INK, 'stroke-width': 1.2 }, g);
  halo(el('text', { x: S.cx, y: yd + 5 * q, 'text-anchor': 'middle', 'font-size': fs }, g)).innerHTML = it('L');
  S.k.set(S.wallGrab, { x: x1 - 6, y: T - 10 * q, width: wall + 12, height: B - T + 10 * q });
  levels();
}

// 드러난 준위와 이름(진한 빨강). 이름은 겹치지 않게 위로 민다.
function levels() {
  if (!S) return;
  const { el, q, fs, x0, x1, wall } = S;
  S.levels.replaceChildren(); S.labels.replaceChildren();
  const ms = [...found].sort((a, b) => a - b), ys = ms.map(m => S.Y(E(m)));
  for (const y of ys) el('line', { x1: x0, y1: y, x2: x1, y2: y, stroke: INK, 'stroke-width': 2 }, S.levels);
  const gap = 1.25 * fs, ly = ys.map(y => y + 0.35 * fs);
  for (let i = 1; i < ly.length; i++) ly[i] = Math.min(ly[i], ly[i - 1] - gap);
  const lx = x1 + wall + 10 * q;
  ms.forEach((m, i) => {
    if (Math.abs(ly[i] - 0.35 * fs - ys[i]) > 2) el('line', { x1: x1 + wall + 2, y1: ys[i], x2: lx - 2, y2: ly[i] - 0.35 * fs, stroke: '#999999' }, S.labels);
    halo(el('text', { x: lx, y: ly[i], 'font-size': fs, fill: RED }, S.labels)).innerHTML = `${it('E')}${sb(m)} = ${sig(E(m), false)} eV`;
  });
  S.ph.parentNode.appendChild(S.ph);
}

function draw() {
  if (S) {
    const { q, k } = S, set = k.set;
    const u = move < 1 ? move * move * (3 - 2 * move) : 1, eNow = E(from) + (E(n) - E(from)) * u, y = S.Y(eNow);
    set(S.electron, { cx: S.cx, cy: y });
    const amp = 11 * q * Math.cos(5 * time), inner = S.x1 - S.x0, nn = move < 1 ? from : n, pts = [];
    for (let i = 0; i <= 80; i++) { const s = i / 80; pts.push(`${(S.x0 + s * inner).toFixed(1)},${(y - amp * Math.sin(nn * Math.PI * s)).toFixed(1)}`); }
    S.psi.setAttribute('d', 'M' + pts.join(' L'));
    if (last) {
      const a = S.Y(E(last.a)), b = S.Y(E(last.b)), xa = S.cx + Math.min(26 * q, inner / 2 - 8 * q);
      S.trans.g.setAttribute('fill', last.up ? BLUE : ORANGE);
      S.trans.set(xa, a, xa, b);
    } else S.trans.set(0, 0, 0, 0);
    const yl = S.Y(E(level())), ax = S.Ax + 30 * q, yt = Math.max(S.T + 4 * q, yl - hf() * S.scale);
    S.hfA.set(ax, yl, ax, yt);
    set(S.grip, { cx: ax, cy: yt });
    set(S.hfLab, { x: ax + 14 * q, y: Math.max(yt + 16 * q, (yl + yt) / 2 + 6 * q) });
    S.hfLab.style.display = yl - yt < 34 * q ? 'none' : '';
    S.ph.replaceChildren();
    for (const p of photons) {
      const len = 56 * q, wl = clamp(6 + 8 * Math.log10(p.lam), 7, 30) * q;
      S.el('path', { d: wavePath(len, wl, 6 * q, -p.s / wl * 2 * Math.PI), transform: `translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${(p.ang * 180 / Math.PI).toFixed(2)})`,
        fill: 'none', stroke: p.kind === 'out' ? ORANGE : BLUE, 'stroke-width': 2.4 * q, 'stroke-linecap': 'round' }, S.ph);
    }
    S.flash.setAttribute('opacity', Math.max(0, 1 - (time - (S.fired ?? -9)) / 0.25).toFixed(2));
  }
  if (G) {
    const { k, SP, EP, LP, Kg } = G, el = k.el, on = $('ref').checked;
    // 띠. 통과는 짧은 회색, 흡수는 긴 진한 빨강. 지금 hf는 파랑 삼각형
    G.ticks.replaceChildren();
    for (const s of strip) {
      const X = SP.gx(Math.log10(s.hf));
      if (X < SP.L || X > SP.R) continue;
      el('line', { x1: X, x2: X, y1: s.abs ? SP.T + 2 : SP.B - 0.35 * (SP.B - SP.T), y2: SP.B, stroke: s.abs ? RED : '#9a9a9a', 'stroke-width': s.abs ? 2.4 : 1 }, G.ticks);
    }
    const Xh = SP.gx(Math.log10(hf()));
    if (Xh >= SP.L && Xh <= SP.R) el('path', { d: `M${Xh},${SP.T} l${-5 * Kg},${-8 * Kg} h${10 * Kg} Z`, fill: BLUE }, G.ticks);
    // 가운데 칸. 세로축은 지금 L의 E_5가 들어가게
    const tp = top(), gy = v => EP.B - (EP.B - EP.T) * v / tp;
    G.eyt.replaceChildren();
    const st = stepOf(0, tp);
    for (let v = 0; v <= tp + 1e-9; v += st) {
      el('line', { x1: EP.L - 5 * Kg, x2: EP.L, y1: gy(v), y2: gy(v), stroke: INK }, G.eyt);
      el('text', { x: EP.L - 9 * Kg, y: gy(v) + 4.5 * Kg, 'text-anchor': 'end', 'font-size': 13 * Kg, fill: '#555555' }, G.eyt).textContent = minus(+v.toPrecision(6));
    }
    G.eref.style.display = on ? '' : 'none';
    const r = [];
    for (let i = 0; i <= 110; i++) { const x = 5.5 * i / 110; r.push(`${EP.gx(x).toFixed(1)},${Math.max(EP.T - 40, gy(E(1) * x * x)).toFixed(1)}`); }
    G.eref.setAttribute('points', r.join(' '));
    G.ept.replaceChildren();
    el('circle', { cx: EP.gx(1), cy: gy(E(1)), r: 5, fill: INK }, G.ept);
    for (const p of rec) {
      const same = p.L === Lpm(), yv = gy(p.E);
      if (yv < EP.T - 4) continue;
      el('circle', { cx: EP.gx(p.n).toFixed(1), cy: yv.toFixed(1), r: 5, fill: same ? INK : '#ffffff', stroke: same ? INK : '#8a8a8a', 'stroke-width': 1.5 }, G.ept);
    }
    // 아래 칸(로그). 기준선 3h²/8mL²는 로그 눈금에서 기울기 −2인 직선
    G.lref.style.display = on ? '' : 'none';
    const d21 = Lp => 3 * wellEnergyEV(1, Lp * 1e-12), ly = v => LP.gy(Math.log10(v));
    G.lref.setAttribute('x1', LP.gx(2)); G.lref.setAttribute('y1', ly(d21(100)).toFixed(1)); G.lref.setAttribute('x2', LP.gx(3)); G.lref.setAttribute('y2', ly(d21(1000)).toFixed(1));
    G.lpt.replaceChildren();
    const r21 = rec.filter(p => p.n === 2);
    for (const p of r21) el('circle', { cx: LP.gx(Math.log10(p.L)).toFixed(1), cy: ly(p.hf).toFixed(1), r: 5, fill: INK }, G.lpt);
    const two = r21.slice(-2);
    const sl = two.length === 2 && two[0].L !== two[1].L ? Math.log(two[1].hf / two[0].hf) / Math.log(two[1].L / two[0].L) : null;
    G.slope.style.display = sl === null ? 'none' : '';
    if (sl !== null) G.slope.textContent = `마지막 두 점 기울기 ${sig(sl, false)}`;
  }
  reads();
}

function reads() {
  $('hfval').innerHTML = tex(`hf = ${sig(hf())}\\ \\mathrm{eV}`);
  $('dEval').innerHTML = absorbed
    ? `마지막 흡수 ${tex(`\\textcolor{#840025}{E_{${absorbed.m}} = E_1 + ${sig(absorbed.hf)}\\ \\mathrm{eV} = ${sig(E(1) + absorbed.hf)}\\ \\mathrm{eV}}`)}`
    : tex(`\\textcolor{#840025}{E_1 = ${sig(E(1))}\\ \\mathrm{eV}}`);
  $('Lval').innerHTML = tex(`${Lpm()}\\ \\mathrm{pm}`);
  $('lamval').innerHTML = tex(`${sig(lamNm())}\\ \\mathrm{nm}`);
}

// 광원에서 광자 하나를 쏜다. 흡수될지는 쏠 때 정하고(전자가 그 사이 움직이지 않게 기다린다) 띠에 적는다.
function fire() {
  if (!S) return;
  const x = S.lampEnd.x, y = S.lampEnd.y, tx = S.cx, ty = S.Y(E(level())), h = hf();
  const m = idle() ? absorbTo(h, n, Lm(), NMAX) : 0;
  if (n === 1 && idle()) { strip.push({ hf: h, abs: m > 0 }); if (strip.length > 3000) strip.shift(); }
  if (m) pending = true;
  photons.push({ kind: 'in', x, y, ang: Math.atan2(ty - y, tx - x), s: 0, lam: lamNm(), hf: h, m, dist: Math.hypot(tx - x, ty - y) });
  S.fired = time; wait = 0;
}

function step(dt) {
  time += dt;
  if (move < 1) { move = Math.min(1, move + dt / MOVE); if (move >= 1) from = n; }
  if (move >= 1 && n > 1 && !pending) {
    hold += dt;
    if (hold >= HOLD) {   // 아래 준위 하나로 내려오며 광자를 낸다
      const to = 1 + Math.floor(Math.random() * (n - 1));
      last = { a: n, b: to, up: false };
      photons.push({ kind: 'out', x: S.cx - 14 * S.q, y: S.Y(E(n)), ang: -Math.PI / 2, s: 0, lam: photonLambda(E(n) - E(to)) * 1e9 });
      from = n; n = to; move = 0; hold = 0;
    }
  }
  for (const p of photons) {
    const d = V * dt;
    p.x += d * Math.cos(p.ang); p.y += d * Math.sin(p.ang); p.s += d;
    if (p.kind === 'in' && p.s >= p.dist) {
      if (p.m) { last = { a: n, b: p.m, up: true }; absorbed = { m: p.m, hf: p.hf, L: Lpm() }; absAll.set(p.m, p.hf); found.add(p.m); from = n; n = p.m; move = 0; hold = 0; p.gone = true; pending = false; levels(); }
      else p.kind = 'pass';
    }
  }
  photons = photons.filter(p => !p.gone && p.x < S.w + 80 && p.y > -80 && p.y < S.h + 80);
  const scan = $('scan').checked;
  if (n === 1 && idle()) {
    wait += dt;
    if (wait >= (scan ? SGAP : GAP)) {
      if (scan) {
        const v = Number($('lam').value) - SSTEP;
        if (v < Number($('lam').min)) $('scan').checked = false; else $('lam').value = v.toFixed(3);
      }
      fire();
    }
  }
  draw();
  return true;
}

function reset() { n = 1; from = 1; move = 1; hold = 0; wait = GAP; last = null; absorbed = null; photons = []; time = 0; pending = false; found = new Set([1]); strip = []; absAll = new Map(); if (S) S.fired = -9; }
const ck = clock({ step, reset() { reset(); rec = []; $('lam').value = 3.3; $('scan').checked = true; $('ref').checked = false; $('L').value = 300; build(); levels(); draw(); } });
$('L').addEventListener('input', () => { reset(); build(); draw(); });
$('lam').addEventListener('input', draw);
$('ref').addEventListener('change', draw);
// 기록을 켜 두면 0.5 s마다 지금 L에서 흡수된 준위를 모두 찍는다. 같은 L, n의 점은 새 값으로 바꾸고, 값까지 같으면 건너뛴다.
autoRecord({ clock: ck, every: 0.5, ready: () => (absAll.size ? '' : '흡수가 일어나면 기록'), take() {
  let added = false;
  for (const [m, h] of absAll) {
    const p = { L: Lpm(), n: m, hf: h, E: E(1) + h };
    if (rec.some(o => o.L === p.L && o.n === p.n && o.hf === p.hf)) continue;
    rec = rec.filter(o => !(o.L === p.L && o.n === p.n)); rec.push(p); added = true;
  }
  if (rec.length > 120) rec = rec.slice(-120);
  if (added) draw();
  return added;
} });
reset(); draw();
