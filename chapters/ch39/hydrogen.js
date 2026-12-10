// 39장 "수소 원자의 에너지 준위" 시뮬레이션(2026-12-08 고침). 학생이 알아내는 것 하나
//   "수소 방전관이 내는 선의 파장은 모두 한 식 1/λ = R(1/n_low² − 1/n_high²) (39.5.15)에 맞고, 선 하나하나가 E_n (39.5.12) 두 준위 사이의 전이다."
// 왼쪽 방전관 속 수소 원자들은 방전의 전자와 부딪혀 무작위로 n = 2…6으로 들뜨고(확률 ∝ 1/n³), 아래 준위 하나를 같은 확률로 골라
// 뛰어내리기를 되풀이해 바닥 상태로 돌아온다(quantum.js excite, cascade). 뛸 때마다 광자 하나가 나와 분광기로 들어간다.
// 오른쪽 준위 도표에는 화면 속 원자들의 최근 전이를 화살표로 그린다. 위 그래프는 분광기가 센 광자 수를 파장(로그 눈금) 칸마다 쌓은 것이라
// 선 스펙트럼이 저절로 생긴다(화면 원자 말고도 관 속 많은 원자의 광자를 함께 센다). 세로축은 광자 수의 로그 눈금이다.
// 주황 커서를 끌거나 slider로 선의 파장을 재고, 그 선이 어느 전이인지 n_high, n_low를 골라 "기록"하면 아래 그래프에
// (1/n_high², 1/λ) 점을 찍는다. 맞게 고른 점은 기울기 −R인 직선(n_low마다 하나) 위에 놓인다. "식 (39.5.15)"를 켜면 그 직선들을 겹친다.
// 고른 n_low와 같은 기록 점이 둘 이상이면 그 점들에 맞춘 직선의 기울기를 아래 칸 오른쪽 위에 적는다.
// 커서가 광자가 쌓인 선(칸 다섯 개 넘게 센 봉우리)에서 log λ로 0.005(약 1 %) 안에 있을 때만 커서 λ와 hc/λ를 검정으로 보이고 기록을 받는다.
// 그 밖에서는 회색으로 "맞추기 전"을 보인다. "기록"은 연속 기록이다. 켜 두면 커서가 선에 맞고 n_high > n_low일 때 0.4 s마다 점을 찍는다
// (같은 n_high, n_low의 점은 새 점으로 바꾼다). 식 체크는 처음에 꺼 둔다. ↺는 커서, n, 체크를 처음 값으로 돌리고 기록을 끄고 지운다.
import { hydrogenEV, rydbergLambda, photonEV, excite, cascade, rng, RYD } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { paints, dragger, setSlider, plotFrame, it, sb, halo, clamp, sig, wavePath } from './scenery.js';

const NTOP = 6, NA = 12, LG0 = 1.903, LG1 = 3.903, NB = 240, CAS = 160;   // 그리는 준위, 화면 원자 수, log10 λ(nm) 구간, 칸 수, 1초에 더 세는 관 속 원자 수
const RED = COLOR.c, ORANGE = COLOR.b, BLUE = COLOR.vel, INK = COLOR.ink;
const $ = id => document.getElementById(id);
const nh = () => Number($('nh').value), nl = () => Number($('nl').value), cur = () => 10 ** Number($('cur').value);
const drag = dragger($('graphs'));
let S = null, G = null, rand = rng(39), atoms, arrows, flying, hist, carry, rec = [], time = 0;

function fresh() {
  atoms = Array.from({ length: NA }, (_, i) => ({ n: 1, t: 0.3 + 2 * rand(), path: [], i }));
  arrows = []; flying = []; hist = new Array(NB).fill(0); carry = 0; time = 0;
}
// 광자 하나를 분광기 칸에 센다. 분광기 분해능 때문에 파장이 0.15 % 남짓 퍼진다.
function count(lo, hi) {
  const g = Math.sqrt(-2 * Math.log(Math.max(1e-12, rand()))) * Math.cos(2 * Math.PI * rand());
  const L = Math.log10(rydbergLambda(lo, hi) * 1e9 * (1 + 0.0015 * g)), b = Math.floor((L - LG0) / (LG1 - LG0) * NB);
  if (b >= 0 && b < NB) hist[b]++;
}
fresh();
// 커서 자리의 선. 커서 둘레 ±0.005(log10) 안 칸들의 개수 합이 5를 넘으면 선 위에 있다고 본다
const TOLG = 0.005;
function onLine() {
  const c = Number($('cur').value), b0 = Math.floor((c - TOLG - LG0) / (LG1 - LG0) * NB), b1 = Math.floor((c + TOLG - LG0) / (LG1 - LG0) * NB);
  let n = 0; for (let b = Math.max(0, b0); b <= Math.min(NB - 1, b1); b++) n += hist[b];
  if (n <= 5) return false;
  // 봉우리 가운데에 있는가(가까운 기록 가능한 이론선이 아니라 센 칸의 무게 중심으로 판단)
  let s = 0, m = 0; for (let b = Math.max(0, b0 - 2); b <= Math.min(NB - 1, b1 + 2); b++) { s += hist[b]; m += hist[b] * (LG0 + (b + 0.5) * (LG1 - LG0) / NB); }
  return Math.abs(m / s - c) <= TOLG;
}

$('lamval').innerHTML = `커서 ${tex('\\lambda = 0000\\ \\mathrm{nm}')}`; $('hcval').innerHTML = tex('hc/\\lambda = 00.0\\ \\mathrm{eV}');
$('dEval').innerHTML = tex('E_6 - E_5 = 00.0\\ \\mathrm{eV}');
stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.7 * w) / 330, 0.85, 1.4), q = Math.sqrt(K), fs = 14 * q;
  paints(el, `<linearGradient id="tube39" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e9f5"/><stop offset="0.5" stop-color="#e7b9e3"/><stop offset="1" stop-color="#f3e0f1"/></linearGradient>
    <radialGradient id="atom39" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#b9a3c9"/></radialGradient>
    <radialGradient id="hot39" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="#f6a6d8" stop-opacity="0.8"/><stop offset="1" stop-color="#f6a6d8" stop-opacity="0"/></radialGradient>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg39)' });
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect(), rbt = rb.bottom - box.top;
  // 준위 도표(오른쪽)
  const T = 34 * q, B = h - 26 * q, ax = Math.min(w - 150 * q, Math.max(w - 220 * q, rb.right - box.left + 52 * q)), lx0 = ax + 42 * q, lx1 = w - 24 * q;
  const Emin = -14.2, Emax = 0.9, Y = e => B - (B - T) * (e - Emin) / (Emax - Emin);
  el('line', { x1: ax, y1: B, x2: ax, y2: T - 6 * q, stroke: INK, 'stroke-width': 1.5 });
  for (let v = -14; v <= 0; v += 2) {
    el('line', { x1: ax - 6 * q, y1: Y(v), x2: ax, y2: Y(v), stroke: INK });
    el('text', { x: ax - 10 * q, y: Y(v) + 0.35 * 13 * q, 'text-anchor': 'end', 'font-size': 13 * q, fill: '#555555' }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: ax + 8 * q, y: T - 4 * q, 'font-size': 16 * q, 'text-anchor': 'start' }).innerHTML = `${it('E')} (eV)`;
  for (let n = 1; n <= NTOP; n++) el('line', { x1: lx0, y1: Y(hydrogenEV(n)), x2: lx1, y2: Y(hydrogenEV(n)), stroke: '#555555', 'stroke-width': 1.4 });
  el('line', { x1: lx0, y1: Y(0), x2: lx1, y2: Y(0), stroke: INK, 'stroke-width': 1.6, 'stroke-dasharray': '6 4' });
  for (const n of [1, 2, 3]) el('text', { x: lx0 - 5 * q, y: Y(hydrogenEV(n)) + 0.35 * fs, 'text-anchor': 'end', 'font-size': fs }).innerHTML = `${it('n')} = ${n}`;
  el('text', { x: lx1, y: Y(0) - 6 * q, 'text-anchor': 'end', 'font-size': fs }).innerHTML = `${it('n')} = ∞`;
  const arrowG = el('g');
  // 방전관(왼쪽 위)과 전원
  const tx0 = 30 * q, tx1 = ax - 70 * q, ty = Math.max(rbt + 70 * q, 0.38 * h), th = 54 * q;
  el('rect', { x: tx0, y: ty - th / 2, width: tx1 - tx0, height: th, rx: th / 2, fill: 'url(#tube39)', stroke: '#8a7a96', 'stroke-width': 2 });
  for (const x of [tx0 + 10 * q, tx1 - 22 * q]) el('rect', { x, y: ty - 12 * q, width: 12 * q, height: 24 * q, rx: 2, fill: 'url(#steelv39)', stroke: '#4f5861' });
  el('path', { d: `M${tx0 + 4 * q},${ty} H${tx0 - 12 * q} V${ty - th} H${tx1 + 12 * q} V${ty} H${tx1 - 4 * q}`, fill: 'none', stroke: INK, 'stroke-width': 1.8 });
  el('rect', { x: (tx0 + tx1) / 2 - 46 * q, y: ty - th - 13 * q, width: 92 * q, height: 26 * q, rx: 4 * q, fill: 'url(#steelv39)', stroke: '#4f5861' });
  el('text', { x: (tx0 + tx1) / 2, y: ty - th + 5 * q, 'text-anchor': 'middle', 'font-size': 13 * q }).textContent = '고전압';
  halo(el('text', { x: tx0 + 6 * q, y: ty + th / 2 + 18 * q, 'font-size': fs }), 3).textContent = '수소 (H₂) 방전관';
  // 분광기(아래). 광자가 슬릿으로 들어간다.
  const sy = h - 70 * q, sw = Math.min(200 * q, tx1 - tx0), sx = (tx0 + tx1) / 2 - sw / 2;
  el('rect', { x: sx, y: sy, width: sw, height: 46 * q, rx: 6 * q, fill: 'url(#steelv39)', stroke: '#4f5861', 'stroke-width': 1.5 });
  el('rect', { x: sx + sw / 2 - 16 * q, y: sy - 3 * q, width: 32 * q, height: 6 * q, fill: '#22272c' });
  el('text', { x: sx + sw / 2, y: sy + 29 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#1a1a1a' }).textContent = '분광기';
  const atomG = el('g'), phG = el('g');
  const pos = Array.from({ length: NA }, (_, i) => [tx0 + 34 * q + (tx1 - tx0 - 68 * q) * (i + 0.5) / NA, ty + ((i % 3) - 1) * th * 0.22]);
  S = { el, q, Y, lx0, lx1, arrowG, atomG, phG, pos, slit: [sx + sw / 2, sy], k };
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.3), h1 = Math.round(0.52 * h);
  const P = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [LG0, LG1], yr: [0, 4.2], K: Kg, xticks: [2, Math.log10(200), Math.log10(500), 3, Math.log10(2000), Math.log10(5000)], yticks: [0, 1, 2, 3, 4],
    xfmt: v => String(Math.round(10 ** v)), yfmt: v => String(10 ** v), xname: `${it('λ')} (nm)`, yname: '광자 수' });
  const vis = [[380, '#7a3fc4'], [440, '#3557e0'], [490, '#2fb3d6'], [530, '#4cc24a'], [580, '#e8d832'], [610, '#f08a2a'], [700, '#d6302a'], [750, '#8c1d1d']], x0 = P.gx(Math.log10(380)), x1 = P.gx(Math.log10(750));
  el('linearGradient', { id: 'rain39', x1: x0, x2: x1, gradientUnits: 'userSpaceOnUse' }, el('defs')).innerHTML = vis.map(([l, c]) => `<stop offset="${((P.gx(Math.log10(l)) - x0) / (x1 - x0)).toFixed(3)}" stop-color="${c}"/>`).join('');
  el('rect', { x: x0, y: P.B - 7 * Kg, width: x1 - x0, height: 7 * Kg, fill: 'url(#rain39)', opacity: 0.8 }, P.g);
  const bars = el('path', { fill: '#E69F00', stroke: INK, 'stroke-width': 0.6 }, P.g);
  const cl = el('line', { y1: P.T, y2: P.B, stroke: ORANGE, 'stroke-width': 2.5, style: 'cursor: ew-resize' }, P.g);
  P.frame();
  const cg = el('circle', { cy: P.T + 12 * Kg, r: 9 * Kg, fill: '#ffffff', stroke: ORANGE, 'stroke-width': 3, style: 'cursor: ew-resize' });
  const clab = halo(el('text', { y: P.T + 34 * Kg, 'font-size': 15 * Kg, fill: ORANGE }), 4);
  const set = X => setSlider($('cur'), P.vx(X));
  drag(cg, set); drag(cl, set);
  const Q = plotFrame(k, { x: 0, y: h1 + 2, w, h: h - h1 - 14, xr: [0, 0.27], yr: [0, 12], K: Kg, xticks: [0, 0.05, 0.1, 0.15, 0.2, 0.25], yticks: [0, 4, 8, 12],
    xfmt: v => (v === 0 ? '0' : v.toFixed(2)), xname: `1/${it('n')}${sb('high')}<tspan baseline-shift="super" font-size="0.7em">2</tspan>`, yname: `1/${it('λ')} (μm<tspan baseline-shift="super" font-size="0.7em">−1</tspan>)` });
  const refs = el('g', {}, Q.g), pts = el('g', {}, Q.g);
  Q.frame();
  const refLab = el('g');
  const slope = halo(el('text', { x: Q.R - 10, y: Q.T + 20 * Kg, 'text-anchor': 'end', 'font-size': 14 * Kg, fill: INK }), 3);
  G = { k, P, Q, bars, cl, cg, clab, refs, refLab, pts, slope, Kg };
  draw();
});

function draw() {
  const lam = cur(), a = nh(), b = nl();
  if (S) {
    const { q, Y, el } = S;
    S.arrowG.replaceChildren();
    for (const r of arrows) {
      const f = Math.max(0, 1 - (time - r.t) / 1.2), x = S.lx0 + 14 * q + (S.lx1 - S.lx0 - 28 * q) * r.slot;
      const y1 = Y(hydrogenEV(r.hi)), y2 = Y(hydrogenEV(r.lo));
      const A = bigArrow({ el: (n, at) => el(n, at, S.arrowG) }, r.up ? BLUE : ORANGE, { bw: 3.5 * q, hl: 10 * q, hw: 11 * q });
      if (r.up) A.set(x, y2, x, y1); else A.set(x, y1, x, y2);
      A.g.setAttribute('opacity', f.toFixed(2));
    }
    S.atomG.replaceChildren();
    for (const at of atoms) {
      const [x, y] = S.pos[at.i], hot = at.n > 1;
      if (hot) el('circle', { cx: x, cy: y, r: 13 * q, fill: 'url(#hot39)' }, S.atomG);
      el('circle', { cx: x, cy: y, r: 5 * q, fill: 'url(#atom39)', stroke: '#4a3d57', 'stroke-width': 1 }, S.atomG);
    }
    S.phG.replaceChildren();
    for (const p of flying) {
      const [x0, y0] = S.pos[p.i], [x1, y1] = S.slit, u = p.s, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u;
      const ang = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI, wl = clamp(5 + 7 * Math.log10(p.lam), 6, 28) * q;
      el('path', { d: wavePath(32 * q, wl, 4.5 * q, -u * 30), transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${ang.toFixed(1)})`, fill: 'none', stroke: ORANGE, 'stroke-width': 2 * q, 'stroke-linecap': 'round' }, S.phG);
    }
  }
  if (G) {
    const { P, Q, k, Kg } = G, el = k.el, on = $('ref').checked;
    // 막대(칸마다 log10(1 + 개수))
    let d = '';
    const bw = (P.R - P.L) / NB;
    hist.forEach((c, i) => { if (!c) return; const y = P.gy(Math.min(4.2, Math.log10(1 + c))); d += `M${(P.L + i * bw).toFixed(1)},${P.B} V${y.toFixed(1)} h${bw.toFixed(2)} V${P.B} Z`; });
    G.bars.setAttribute('d', d);
    const X = P.gx(Math.log10(lam));
    for (const at of ['x1', 'x2']) G.cl.setAttribute(at, X.toFixed(1));
    G.cg.setAttribute('cx', X.toFixed(1));
    const right = X < P.L + 0.62 * (P.R - P.L);
    G.clab.setAttribute('x', (X + (right ? 10 : -10)).toFixed(1)); G.clab.setAttribute('text-anchor', right ? 'start' : 'end');
    G.clab.innerHTML = `${it('λ')} = ${sig(lam, false)} nm`;
    // 아래 칸. 기준선은 n_low = 1…5의 직선 1/λ = R(1/n_low² − x), x는 0부터 1/(n_low + 1)²까지
    G.refs.replaceChildren(); G.refLab.replaceChildren();
    if (on) for (let m = 1; m <= 5; m++) {
      const R = RYD / 1e6, xe = 1 / (m + 1) ** 2, sel = m === b;
      el('line', { x1: Q.gx(0), y1: Q.gy(R / m ** 2), x2: Q.gx(xe), y2: Q.gy(R * (1 / m ** 2 - xe)), stroke: BLUE, 'stroke-width': sel ? 3 : 1.6, 'stroke-opacity': sel ? 1 : 0.55 }, G.refs);
      if (m <= 2) halo(el('text', { x: Q.gx(0.004), y: Q.gy(R / m ** 2) + (m === 1 ? 17 : -7) * Kg, 'font-size': 13 * Kg, fill: BLUE }, G.refLab), 3).innerHTML = `${it('n')}${sb('low')} = ${m}`;
    }
    G.pts.replaceChildren();
    for (const p of rec) el('circle', { cx: Q.gx(1 / p.h ** 2).toFixed(1), cy: Q.gy(1000 / p.lam).toFixed(1), r: 5, fill: p.l === b ? INK : '#ffffff', stroke: INK, 'stroke-width': 1.5 }, G.pts);
    const same = rec.filter(p => p.l === b && p.h !== undefined), xs = same.map(p => 1 / p.h ** 2), ys = same.map(p => 1000 / p.lam);
    let sl = null;
    if (new Set(xs).size >= 2) {
      const mx = xs.reduce((s, v) => s + v, 0) / xs.length, my = ys.reduce((s, v) => s + v, 0) / ys.length;
      sl = xs.reduce((s, v, i) => s + (v - mx) * (ys[i] - my), 0) / xs.reduce((s, v) => s + (v - mx) ** 2, 0) * 1e6;   // m⁻¹
    }
    G.slope.style.display = sl === null ? 'none' : '';
    if (sl !== null) G.slope.innerHTML = `${it('n')}${sb('low')} = ${b} 기록 점 기울기 ${sig(sl, false)} m⁻¹`;
  }
  const ok = onLine(), gc = s => ok ? s : `\\textcolor{#8a8a8a}{${s}}`;
  $('lamval').innerHTML = `${ok ? '커서' : '<span style="color:#8a8a8a">맞추기 전</span>'} ${tex(gc(`\\lambda = ${sig(lam)}\\ \\mathrm{nm}`))}`;
  $('hcval').innerHTML = tex(gc(`hc/\\lambda = ${sig(photonEV(lam * 1e-9))}\\ \\mathrm{eV}\\ \\ {\\scriptsize (hc = 1240\\ \\mathrm{eV\\cdot nm})}`));
  $('dEval').innerHTML = a > b ? tex(`\\textcolor{#840025}{E_{${a}} - E_{${b}} = ${sig(hydrogenEV(a) - hydrogenEV(b))}\\ \\mathrm{eV}}`) : tex(`n_{\\text{high}} > n_{\\text{low}}\\text{로 고른다}`);
}

function step(dt) {
  time += dt;
  for (const at of atoms) {
    at.t -= dt;
    if (at.t > 0) continue;
    if (at.n === 1) {   // 방전의 전자와 부딪혀 들뜬다
      const n = excite(rand, NTOP);
      arrows.push({ hi: n, lo: 1, up: true, t: time, slot: 0.08 + 0.84 * rand() });
      at.n = n; at.path = cascade(n, rand); at.t = 0.2 + 0.5 * rand();
    } else {            // 아래 준위로 뛰며 광자를 낸다
      const [hi, lo] = at.path.shift();
      arrows.push({ hi, lo, up: false, t: time, slot: 0.08 + 0.84 * rand() });
      flying.push({ i: at.i, s: 0, lam: rydbergLambda(lo, hi) * 1e9 });
      count(lo, hi);
      at.n = lo; at.t = lo === 1 ? 0.6 + 2.5 * rand() : 0.2 + 0.5 * rand();
    }
  }
  // 관 속 다른 원자들의 광자
  carry += CAS * dt;
  while (carry >= 1) { carry -= 1; for (const [hi, lo] of cascade(excite(rand, NTOP), rand)) count(lo, hi); }
  arrows = arrows.filter(r => time - r.t < 1.2).slice(-14);
  for (const p of flying) p.s += 1.6 * dt;
  flying = flying.filter(p => p.s < 1);
  draw();
  return true;
}

const ck = clock({ step, reset() { fresh(); rec = []; $('cur').value = 2.5; $('nh').value = '3'; $('nl').value = '2'; $('ref').checked = false; draw(); } });
$('cur').addEventListener('input', draw);
for (const id of ['nh', 'nl', 'ref']) $(id).addEventListener('change', draw);
// 기록을 켜 두면 0.4 s마다 (n_high, n_low, 커서 λ)를 찍는다. 같은 n_high, n_low의 점은 새 점으로 바꾸고, 셋 다 같으면 건너뛴다.
autoRecord({ clock: ck, every: 0.4,
  ready: () => (!onLine() ? '커서를 스펙트럼 선에 맞추면 기록' : nh() <= nl() ? 'n_high > n_low로 고르면 기록' : ''),
  take() {
    const p = { h: nh(), l: nl(), lam: cur() };
    if (rec.some(o => o.h === p.h && o.l === p.l && o.lam === p.lam)) return false;
    rec = rec.filter(o => !(o.h === p.h && o.l === p.l)); rec.push(p);
    draw(); return true;
  } });
draw();
