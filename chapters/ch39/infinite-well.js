// 39장 "무한 퍼텐셜 우물" 시뮬레이션. 폭 L인 1차원 무한 우물의 에너지 준위 E_1–E_5 (39.1.4)를 에너지 축 위에 사다리로 그린다.
// 왼쪽 광원이 파장 λ인 광자를 쏜다. 광자 에너지 hf = hc/λ (39.1.6)가 전자가 있는 준위에서 위 준위까지의 간격과 1 % 안에서 같으면
// 흡수되어 전자가 그 준위로 뛰고, 아니면 우물을 지나 나간다. 들뜬 전자는 잠시 뒤 아래 준위 하나를 골라(곧장 또는 중간 준위로) 내려오며 광자를 낸다. 낸 광자는 준위 이름을 가리지 않게 위로 나간다.
// 전자가 있는 준위에는 그 준위의 정상파 ψ_n (양 끝이 마디)을 그린다. 에너지 축은 E_5가 들어가는 끝값(1·1.5·2·2.5·3·4·5·6·8 × 10^k)으로 잡아 L을 줄이면 사다리가 위로 벌어진다.
// hf 화살표(파랑)는 전자의 준위에서 위로 hf만큼 뻗는다. 끝을 끌면 λ가 바뀌고 준위에 가까우면 그 간격에 맞춘다. 오른쪽 벽을 끌면 L이 바뀐다.
// 재생 중에는 광원이 1 s마다 광자를 쏜다. 쏘기는 곧바로 하나를 쏜다. 내놓은 광자와 내려오는 화살표는 주황이다.
import { wellEnergyEV, photonEV, photonLambda, absorbTo } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, stepOf, minus } from '../../core/simshell.js';
import { paints, dragger, setSlider, it, sb, halo, clamp, sig, wavePath, SERIF } from './scenery.js';

const NMAX = 5, V = 520, HOLD = 0.8, MOVE = 0.35, GAP = 1.0;   // 광자 빠르기(px/s), 들뜬 뒤 머무는 시간, 뛰는 시간, 쏘는 간격(s)
const BLUE = COLOR.vel, ORANGE = COLOR.b, WAVE = COLOR.water, RED = COLOR.c;
const $ = id => document.getElementById(id);
const Lpm = () => Number($('L').value), Lm = () => Lpm() * 1e-12;
const lamNm = () => 10 ** Number($('lam').value);
const hf = () => photonEV(lamNm() * 1e-9);
const E = n => wellEnergyEV(n, Lm());
const drag = dragger($('scene'));
let S = null;
// 전자 상태. n은 지금 준위, from → n으로 움직이는 중이면 move < 1. last는 마지막으로 뛴 두 준위와 방향.
let n = 1, from = 1, move = 1, hold = 0, wait = GAP, last = null, photons = [], time = 0;

const level = () => (move < 1 ? from : n);

function top() {   // 에너지 축 끝값. E_5의 1.08배 이상인 가장 작은 1·1.5·2·2.5·3·4·5·6·8 × 10^k
  const want = 1.08 * E(NMAX), e = 10 ** Math.floor(Math.log10(want));
  for (const d of [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= want - 1e-12) return d * e;
}

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.6 * w) / 330, 0.85, 1.5), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg39)' });
  // 읽기 칸이 가장 넓을 때의 폭으로 배치를 정한다.
  $('hfval').innerHTML = tex('hf = 0000\\ \\mathrm{eV}'); $('dEval').innerHTML = tex('\\Delta E = E_{5} - E_{1} = 0000\\ \\mathrm{eV}');
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700, fs = 15 * q;
  const T = narrow ? rb.bottom - box.top + 34 * q : 40 * q, B = h - 30 * q;
  const Ax = narrow ? 58 : Math.max(0.25 * w, rb.right - box.left + 90), wall = 20 * q;
  const Wl = Ax + 78 * q, labW = 130 * q, Wmax = Math.min(0.5 * w, w - Wl - 2 * wall - labW - 30);
  const lamp = narrow ? { x: 14, y: B - 60 * q } : { x: 24, y: T + 0.62 * (B - T) };
  S = { k, el, K, q, fs, w, h, T, B, Ax, wall, Wl, Wmax, lamp, narrow };
  reads();
  // 에너지 축
  S.axis = el('g');
  el('line', { x1: Ax, y1: B, x2: Ax, y2: T - 8 * q, stroke: COLOR.ink, 'stroke-width': 1.5 });
  el('text', { x: Ax + 8 * q, y: T - 10 * q, 'font-size': 16 * q }).innerHTML = `${it('E')} (eV)`;
  // 광원. 금속 상자와 렌즈, 쏠 때 빛난다.
  const lw = 74 * q, lh = 44 * q;
  S.lampG = el('g', { transform: `translate(${lamp.x},${lamp.y})` });
  el('rect', { x: 0, y: -lh / 2, width: lw, height: lh, rx: 6 * q, fill: 'url(#steelv39)', stroke: '#4f5861', 'stroke-width': 1.5 }, S.lampG);
  el('rect', { x: 6 * q, y: -lh / 2 + 6 * q, width: lw - 26 * q, height: lh - 12 * q, rx: 3, fill: '#3b4248' }, S.lampG);
  for (let i = 0; i < 4; i++) el('line', { x1: 12 * q + i * 10 * q, y1: -lh / 2 + 10 * q, x2: 12 * q + i * 10 * q, y2: lh / 2 - 10 * q, stroke: '#6b747d', 'stroke-width': 2 }, S.lampG);
  el('rect', { x: lw - 2, y: -10 * q, width: 12 * q, height: 20 * q, rx: 3, fill: '#c9d6e2', stroke: '#4f5861', 'stroke-width': 1.2 }, S.lampG);
  S.flash = el('circle', { cx: lw + 10 * q, cy: 0, r: 22 * q, fill: 'url(#glow39)', opacity: 0 }, S.lampG);
  S.lampEnd = { x: lamp.x + lw + 10 * q, y: lamp.y };
  S.well = el('g'); S.levels = el('g'); S.labels = el('g'); S.psi = el('path', { fill: 'none', stroke: WAVE, 'stroke-width': 2.5 * q });
  S.trans = bigArrow(k, ORANGE, { bw: 4 * q, hl: 12 * q, hw: 13 * q });
  S.electron = el('circle', { r: 7 * q, fill: 'url(#elec39)', stroke: '#1a1a1a', 'stroke-width': 1.3 });
  S.ph = el('g');
  S.hfA = bigArrow(k, BLUE, { bw: 5 * q, hl: 14 * q, hw: 16 * q });
  S.hfLab = halo(el('text', { 'font-size': 20 * q, fill: BLUE, 'font-family': SERIF, 'font-style': 'italic', 'font-weight': 700 }));
  S.hfLab.textContent = 'hf';
  S.grip = el('circle', { r: 9 * q, fill: '#ffffff', stroke: BLUE, 'stroke-width': 3, style: 'cursor: ns-resize' });
  drag(S.grip, (X, Y) => {
    const s = S.scale, y0 = S.Y(E(level())), dE = Math.max(0.02 * E(1), (y0 - Y) / s);
    let pick = dE;
    for (let m = level() + 1; m <= NMAX; m++) { const g = E(m) - E(level()); if (Math.abs(g - dE) * s < 8) pick = g; }
    setSlider($('lam'), Math.log10(photonLambda(pick) * 1e9));
  });
  // 오른쪽 벽을 끌면 L
  S.wallGrab = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: ew-resize' });
  drag(S.wallGrab, X => setSlider($('L'), 1000 * (X - wall / 2 - S.Wl - wall) / S.Wmax));
  build(); draw();
});


// 축과 우물, 준위처럼 L에 따라 바뀌는 것을 다시 그린다.
function build() {
  if (!S) return;
  const { el, q, fs, T, B, Ax, wall, Wl } = S, tp = top(), st = stepOf(0, tp);
  S.scale = (B - T) / tp; S.Y = e => B - e * S.scale;
  S.axis.replaceChildren();
  for (let v = 0; v <= tp + 1e-9; v += st) {
    el('line', { x1: Ax - 6 * q, y1: S.Y(v), x2: Ax, y2: S.Y(v), stroke: COLOR.ink }, S.axis);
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
  // 폭 L 치수선
  const yd = B + 16 * q;
  el('line', { x1: x0, y1: yd, x2: x1, y2: yd, stroke: COLOR.ink, 'stroke-width': 1.2 }, g);
  for (const x of [x0, x1]) el('line', { x1: x, y1: yd - 5 * q, x2: x, y2: yd + 5 * q, stroke: COLOR.ink, 'stroke-width': 1.2 }, g);
  const lt = halo(el('text', { x: S.cx, y: yd + 5 * q, 'text-anchor': 'middle', 'font-size': fs }, g));
  lt.innerHTML = it('L');
  S.set = S.k.set;
  S.set(S.wallGrab, { x: x1 - 6, y: T - 10 * q, width: wall + 12, height: B - T + 10 * q });
  // 준위와 이름(진한 빨강). 이름은 겹치지 않게 위로 민다.
  S.levels.replaceChildren(); S.labels.replaceChildren();
  const ys = [];
  for (let m = 1; m <= NMAX; m++) {
    const y = S.Y(E(m));
    el('line', { x1: x0, y1: y, x2: x1, y2: y, stroke: COLOR.ink, 'stroke-width': 2 }, S.levels);
    ys.push(y);
  }
  const gap = 1.25 * fs, ly = ys.map(y => y + 0.35 * fs);
  for (let i = 1; i < ly.length; i++) ly[i] = Math.min(ly[i], ly[i - 1] - gap);
  const lx = x1 + wall + 12 * q;
  for (let m = 1; m <= NMAX; m++) {
    if (Math.abs(ly[m - 1] - 0.35 * fs - ys[m - 1]) > 2) el('line', { x1: x1 + wall + 2, y1: ys[m - 1], x2: lx - 2, y2: ly[m - 1] - 0.35 * fs, stroke: '#999999' }, S.labels);
    const t = halo(el('text', { x: lx, y: ly[m - 1], 'font-size': fs, fill: RED }, S.labels));
    t.innerHTML = `${it('E')}${sb(m)} = ${sig(E(m), false)} eV`;
  }
  S.ph.parentNode.appendChild(S.ph);
}

function draw() {
  if (!S) return;
  const { q, set } = S;
  const u = move < 1 ? move * move * (3 - 2 * move) : 1, eNow = E(from) + (E(n) - E(from)) * u, y = S.Y(eNow);
  set(S.electron, { cx: S.cx, cy: y });
  // 정상파 ψ_n. 재생 중에는 시간에 따라 진폭이 흔들린다.
  const amp = 11 * q * Math.cos(5 * time), inner = S.x1 - S.x0, nn = move < 1 ? from : n, pts = [];
  for (let i = 0; i <= 80; i++) { const s = i / 80; pts.push(`${(S.x0 + s * inner).toFixed(1)},${(y - amp * Math.sin(nn * Math.PI * s)).toFixed(1)}`); }
  S.psi.setAttribute('d', 'M' + pts.join(' L'));
  // 마지막으로 뛴 화살표
  if (last) {
    const a = S.Y(E(last.a)), b = S.Y(E(last.b)), xa = S.cx + Math.min(26 * q, inner / 2 - 8 * q);
    S.trans.g.setAttribute('fill', last.up ? BLUE : ORANGE);
    S.trans.set(xa, a, xa, b);
  } else S.trans.set(0, 0, 0, 0);
  // hf 화살표
  const yl = S.Y(E(level())), ax = S.Ax + 36 * q, yt = Math.max(S.T - 6 * q, yl - hf() * S.scale);
  S.hfA.set(ax, yl, ax, yt);
  set(S.grip, { cx: ax, cy: yt });
  set(S.hfLab, { x: ax + 14 * q, y: Math.max(yt + 16 * q, (yl + yt) / 2 + 6 * q) });
  S.hfLab.style.display = yl - yt < 34 * q ? 'none' : '';
  // 광자
  S.ph.replaceChildren();
  for (const p of photons) {
    const len = 70 * q, wl = clamp(6 + 8 * Math.log10(p.lam), 7, 32) * q;
    S.el('path', { d: wavePath(len, wl, 7 * q, -p.s / wl * 2 * Math.PI), transform: `translate(${p.x.toFixed(1)},${p.y.toFixed(1)}) rotate(${(p.ang * 180 / Math.PI).toFixed(2)})`,
      fill: 'none', stroke: p.kind === 'out' ? ORANGE : BLUE, 'stroke-width': 2.6 * q, 'stroke-linecap': 'round' }, S.ph);
  }
  S.flash.setAttribute('opacity', Math.max(0, 1 - (time - (S.fired ?? -9)) / 0.3).toFixed(2));
  reads();
}

function reads() {
  $('hfval').innerHTML = tex(`hf = ${sig(hf())}\\ \\mathrm{eV}`);
  const t = last ?? { a: level(), b: Math.min(NMAX, level() + 1), up: true };
  const hi = Math.max(t.a, t.b), lo = Math.min(t.a, t.b);
  $('dEval').innerHTML = hi === lo ? tex('\\Delta E = 0') : tex(`\\Delta E = E_{${hi}} - E_{${lo}} = ${sig(E(hi) - E(lo))}\\ \\mathrm{eV}`);
  $('Lval').innerHTML = tex(`${Lpm()}\\ \\mathrm{pm}`);
  $('lamval').innerHTML = tex(`${sig(lamNm())}\\ \\mathrm{nm}`);
}

// 광원에서 광자 하나를 쏜다. 전자가 있는 자리로 곧게 날아간다.
function fire() {
  if (!S) return;
  const x = S.lampEnd.x, y = S.lampEnd.y, tx = S.cx, ty = S.Y(E(level()));
  photons.push({ kind: 'in', x, y, ang: Math.atan2(ty - y, tx - x), s: 0, lam: lamNm(), hf: hf(), dist: Math.hypot(tx - x, ty - y) });
  S.fired = time; wait = 0;
}

function step(dt) {
  time += dt;
  if (move < 1) { move = Math.min(1, move + dt / MOVE); if (move >= 1) from = n; }
  if (move >= 1 && n > 1) {
    hold += dt;
    if (hold >= HOLD) {   // 아래 준위 하나로 내려오며 광자를 낸다
      const to = 1 + Math.floor(Math.random() * (n - 1));
      last = { a: n, b: to, up: false };
      const y = S.Y(E(n));
      photons.push({ kind: 'out', x: S.cx - 14 * S.q, y, ang: -Math.PI / 2, s: 0, lam: photonLambda(E(n) - E(to)) * 1e9 });
      from = n; n = to; move = 0; hold = 0;
    }
  }
  for (const p of photons) {
    const d = V * dt;
    p.x += d * Math.cos(p.ang); p.y += d * Math.sin(p.ang); p.s += d;
    if (p.kind === 'in' && p.s >= p.dist) {
      const m = move >= 1 ? absorbTo(p.hf, n, Lm(), NMAX) : 0;
      if (m) { last = { a: n, b: m, up: true }; from = n; n = m; move = 0; hold = 0; p.gone = true; }
      else p.kind = 'pass';
    }
  }
  photons = photons.filter(p => !p.gone && p.x < S.w + 80 && p.y > -80 && p.y < S.h + 80);
  if (!photons.some(p => p.kind === 'in') && move >= 1 && n === 1) { wait += dt; if (wait >= GAP) fire(); }
  draw();
  return true;
}

function reset() { n = 1; from = 1; move = 1; hold = 0; wait = GAP; last = null; photons = []; time = 0; if (S) S.fired = -9; draw(); }
const ck = clock({ step, reset });
$('fire').addEventListener('click', () => { fire(); if (!ck.running) ck.start(); });
$('L').addEventListener('input', () => { last = null; photons = photons.filter(p => p.kind !== 'in'); build(); draw(); });
$('lam').addEventListener('input', draw);
reset();
