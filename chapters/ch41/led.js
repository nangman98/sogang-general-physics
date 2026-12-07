// 41장 "발광 다이오드" 시뮬레이션. 가운데는 위가 p형, 아래가 n형인 반도체 결정(p-n 접합, 교재 그림 41.3.5)이고
// 위 전극은 저항 R = 100 Ω을 거쳐 전원 장치의 + 단자에, 아래 전극은 − 단자에 이었다. 전원 장치의 손잡이를 돌리거나 slider로 기전력 ℰ를 바꾼다.
// ℰ > 0이면 p쪽이 + 극에 이어진 순방향 바이어스, ℰ < 0이면 역방향 바이어스다.
// 전류는 문턱 전압 모형으로 구한다. 접합은 순방향 전압이 E_g/e에 이르러야 전류를 흘리고 그 뒤로 접합 전압이 E_g/e에 머물러
// I = (ℰ − E_g/e)/R, 그 아래와 역방향에서는 I = 0이다(solids.js ledCurrent).
// 양공(양전하 채움색)은 아래로, 전자(음전하 채움색)는 위로 전류에 비례한 속력으로 접합에 와서 짝지어 결합하고 그 자리에서 빛(물결 화살표)이 양옆으로 나간다.
// 물결의 화면 파장은 빛의 파장 λ = hc/E_g (41.3.1)에 비례하고 결정 둘레의 빛 번짐 색은 λ의 색이다(가시광선 밖이면 번짐이 없다).
// 공핍층 폭은 그림으로만 바꾼다(역방향이면 넓고 순방향이면 좁다). 아래 띠는 파장 축과 그 위의 λ 표시다.
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { wavelength, ledCurrent } from './solids.js';
import { dragger, setSlider, plotFrame, sub, halo, sym, clamp, it, texNum, SERIF } from './scenery.js';

const R = 100, EMF = 5, IMAX = (EMF - 1.2) / R, NP = 14, PHOTON_V = 240;
const $ = id => document.getElementById(id);
const emf = () => Number($('emf').value), Eg = () => Number($('Eg').value);
const I = () => ledCurrent(emf(), Eg(), R);
const drag = dragger($('scene'));
let S = null, G = null, pairs = [], photons = [], rnd = null;

// 파장(nm)의 색. 가시광선(380–780 nm) 밖이면 null.
function specColor(l) {
  if (l < 380 || l > 780) return null;
  let r = 0, g = 0, b = 0;
  if (l < 440) { r = (440 - l) / 60; b = 1; } else if (l < 490) { g = (l - 440) / 50; b = 1; } else if (l < 510) { g = 1; b = (510 - l) / 20; }
  else if (l < 580) { r = (l - 510) / 70; g = 1; } else if (l < 645) { r = 1; g = (645 - l) / 65; } else r = 1;
  const f = l < 420 ? 0.3 + 0.7 * (l - 380) / 40 : l > 700 ? 0.3 + 0.7 * (780 - l) / 80 : 1;
  return `rgb(${[r, g, b].map(c => Math.round(255 * (c * f) ** 0.8)).join(',')})`;
}
// 공핍층 반폭(결정 높이에 대한 비). 그림용이다. 접합 전압 V_j = min(ℰ, E_g/e).
const depl = () => { const vj = Math.min(emf(), Eg()); return 0.07 * Math.sqrt(clamp((Eg() - vj) / Eg(), 0.2, 4)); };

function seedAll() {
  let a = 5; rnd = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  pairs = Array.from({ length: NP }, () => ({ x: 0.06 + 0.88 * rnd(), d: 0.1 + 0.85 * rnd(), jx: 0, jh: 0, je: 0 }));   // d는 접합에서 떨어진 거리(0–1, 1이면 전극)
  photons = [];
}

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.8 * w) / 300, 0.8, 1.5), q = Math.sqrt(K);
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="pside" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d9d4e4"/><stop offset="1" stop-color="#a89fbb"/></linearGradient>
    <linearGradient id="nside" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#cfdbe4"/><stop offset="1" stop-color="#93a6b6"/></linearGradient>
    <linearGradient id="plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8eaec"/><stop offset="1" stop-color="#9097a0"/></linearGradient>
    <linearGradient id="case" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c646d"/><stop offset="1" stop-color="#383e45"/></linearGradient>
    <linearGradient id="res" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f1dfb8"/><stop offset="0.5" stop-color="#dcc08a"/><stop offset="1" stop-color="#b89a62"/></linearGradient>
    <radialGradient id="knob" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#f4f5f6"/><stop offset="1" stop-color="#8d949b"/></radialGradient>
    <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop id="g0" offset="0" stop-opacity="0.85"/><stop id="g1" offset="1" stop-opacity="0"/></radialGradient>
    <linearGradient id="spec" x1="0" y1="0" x2="1" y2="0">${[300, 380, 400, 440, 490, 510, 580, 645, 700, 780, 1100].map(l => `<stop offset="${((l - 300) / 800).toFixed(3)}" stop-color="${specColor(l) ?? '#b9bec4'}"/>`).join('')}</linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;

  // 아래 파장 띠(300–1100 nm)
  const sx0 = 40 * q, sx1 = w - 84 * q, sh = 14 * q, sy = h - 40 * q;
  const sxOf = l => sx0 + (sx1 - sx0) * (l - 300) / 800;
  el('rect', { x: sx0, y: sy, width: sx1 - sx0, height: sh, fill: 'url(#spec)', stroke: '#000000', 'stroke-width': 1 });
  for (const l of [400, 600, 800, 1000]) {
    el('line', { x1: sxOf(l), y1: sy + sh, x2: sxOf(l), y2: sy + sh + 5, stroke: COLOR.ink });
    el('text', { x: sxOf(l), y: sy + sh + 18 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#444444' }).textContent = String(l);
  }
  el('text', { x: sx1 + 8 * q, y: sy + sh - 1, 'font-size': 15 * q }).innerHTML = `${it('λ')} (nm)`;
  const lMark = el('path', { fill: COLOR.ink });

  // 회로 틀. 위 전선 yT, 아래 전선 yB, 결정은 가운데(cx), 전원 장치는 오른쪽.
  const yT = Math.max(cardB + 22 * q, 0.12 * h), yB = sy - 50 * q;
  const cw = clamp(0.34 * w, 150, 260), cx = 0.42 * w, c0 = yT + 36 * q, c1 = yB - 36 * q, ch = c1 - c0, cl = cx - cw / 2;
  const glow = el('ellipse', { cx, cy: (c0 + c1) / 2, rx: cw * 0.95, ry: ch * 0.5, fill: 'url(#glow)' });
  const px = w - 76 * q, pw = 92 * q, ph = 120 * q, py = (yT + yB) / 2 - ph / 2;
  const wire = d => el('path', { d, fill: 'none', stroke: '#2b2b2b', 'stroke-width': 3, 'stroke-linejoin': 'round' });
  const rx0 = (cx + px) / 2 - 34 * q, rx1 = rx0 + 68 * q;
  wire(`M${cx},${c0 - 8 * q} V${yT} H${rx0} M${rx1},${yT} H${px} V${py}`);
  wire(`M${cx},${c1 + 8 * q} V${yB} H${px} V${py + ph}`);
  // 저항(색띠 100 Ω, 갈색·검정·갈색·금색)
  el('rect', { x: rx0, y: yT - 9 * q, width: rx1 - rx0, height: 18 * q, rx: 8 * q, fill: 'url(#res)', stroke: '#7a6235', 'stroke-width': 1.2 });
  [['#7b4a1e', 0.2], ['#1a1a1a', 0.34], ['#7b4a1e', 0.48], ['#c9a227', 0.8]].forEach(([c, f]) => el('rect', { x: rx0 + f * (rx1 - rx0), y: yT - 9 * q, width: 5 * q, height: 18 * q, fill: c }));
  halo(el('text', { x: (rx0 + rx1) / 2, y: yT - 16 * q, 'text-anchor': 'middle', 'font-size': 16 * q })).innerHTML = `${it('R')} = 100 Ω`;
  // 결정(p 위, n 아래)과 전극판
  const pR = el('rect', { x: cl, y: c0, width: cw, fill: 'url(#pside)', stroke: '#3d3d4a', 'stroke-width': 1.2 });
  const nR = el('rect', { x: cl, width: cw, fill: 'url(#nside)', stroke: '#3d4a55', 'stroke-width': 1.2 });
  const dz = el('rect', { x: cl, width: cw, fill: '#ffffff', 'fill-opacity': 0.55 });
  const jl = el('line', { x1: cl, x2: cl + cw, stroke: '#555555', 'stroke-width': 1, 'stroke-dasharray': '4 3' });
  for (const [y, hh] of [[c0 - 8 * q, 8 * q], [c1, 8 * q]]) el('rect', { x: cl + 0.15 * cw, y, width: 0.7 * cw, height: hh, fill: 'url(#plate)', stroke: '#555c63', 'stroke-width': 1 });
  for (const [t, y] of [['p', c0 + ch / 4 + 8 * q], ['n', c1 - ch / 4 + 8 * q]]) halo(el('text', { x: cl - 12 * q, y, 'text-anchor': 'end', 'font-size': 24 * q, 'font-weight': 700, fill: '#1a1a1a' }), 3).textContent = t;
  const carriers = el('g'), photonG = el('g');
  // 전원 장치(액정 창, 손잡이, + − 단자)
  el('rect', { x: px - pw / 2, y: py, width: pw, height: ph, rx: 8 * q, fill: 'url(#case)', stroke: '#22272c', 'stroke-width': 1.5 });
  el('rect', { x: px - pw / 2 + 10 * q, y: py + 14 * q, width: pw - 20 * q, height: 28 * q, rx: 3, fill: '#c9d6b0', stroke: '#22272c' });
  const lcd = el('text', { x: px + pw / 2 - 16 * q, y: py + 34 * q, 'text-anchor': 'end', 'font-size': 16 * q, 'font-weight': 700, fill: '#1a1a1a', 'font-family': 'Menlo, Consolas, monospace' });
  const kc = [px, py + 80 * q], kr = 22 * q;
  el('circle', { cx: kc[0], cy: kc[1], r: kr + 5 * q, fill: '#2b3036' });
  const knob = el('g', { style: 'cursor: grab' });
  el('circle', { cx: 0, cy: 0, r: kr, fill: 'url(#knob)', stroke: '#4b5259', 'stroke-width': 1.2 }, knob);
  el('line', { x1: 0, y1: -4 * q, x2: 0, y2: -kr + 4 * q, stroke: '#1a1a1a', 'stroke-width': 3, 'stroke-linecap': 'round' }, knob);
  for (const [t, y] of [['+', py - 6 * q], ['−', py + ph + 20 * q]]) halo(el('text', { x: px + 12 * q, y, 'font-size': 20 * q, 'font-weight': 700 }), 3).textContent = t;
  halo(sym(el, 'ℰ', { x: px - pw / 2 + 4 * q, y: py - 8 * q, 'font-size': 20 * q })).style.fontStyle = 'normal';
  drag(knob, (X, Y) => {   // 손잡이 각 −135°(−5 V)부터 +135°(+5 V)
    const a = Math.atan2(X - kc[0], kc[1] - Y) * 180 / Math.PI;
    setSlider($('emf'), clamp(a, -135, 135) / 135 * EMF);
  });
  // 전류 화살표(아래 전선 위, 전류 방향 오른쪽)
  const iArr = bigArrow(k, COLOR.b, { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  const iLab = halo(sym(el, 'I', { 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.b, 'text-anchor': 'middle' }));
  S = { el, q, w, cl, cw, c0, c1, ch, cx, pR, nR, dz, jl, carriers, photonG, glow, lcd, knob, kc, iArr, iLab, yB, ax0: cl, ax1: px - pw / 2 - 40 * q, lMark, sxOf, sy, sh,
    reachL: cl - 30 * q, reachR: px - pw / 2 - (cl + cw) - 70 * q };
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.3), gap = 14 * Kg, h1 = (h - gap) / 2;
  const PL = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [1, 3.5], yr: [0, 1200], K: Kg, xticks: [1, 1.5, 2, 2.5, 3, 3.5], yticks: [0, 400, 800, 1200],
    xfmt: v => v.toFixed(1), xname: `${sub(it('E'), it('g'))} (eV)`, yname: `${it('λ')} (nm)` });
  const lp = []; for (let i = 0; i <= 200; i++) { const e = 1 + 2.5 * i / 200; lp.push(`${PL.gx(e).toFixed(1)},${PL.gy(wavelength(e)).toFixed(1)}`); }
  el('polyline', { points: lp.join(' '), fill: 'none', stroke: COLOR.a, 'stroke-width': 3 }, PL.g);
  const lh = el('polyline', { fill: 'none', stroke: COLOR.c, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }, PL.g);
  PL.frame();
  const PI = plotFrame(k, { x: 0, y: h1 + gap, w, h: h - h1 - gap, xr: [-5, 5], yr: [0, 40], K: Kg, xticks: [-5, -2.5, 0, 2.5, 5], yticks: [0, 10, 20, 30, 40],
    xfmt: v => String(v).replace('-', '−'), xname: `ℰ (V)`, yname: `${it('I')} (mA)` });
  const ic = el('polyline', { fill: 'none', stroke: COLOR.b, 'stroke-width': 3, 'stroke-linejoin': 'round' }, PI.g);
  el('line', { x1: PI.gx(0), x2: PI.gx(0), y1: PI.T, y2: PI.B, stroke: '#d0d0d0' }, PI.g);
  PI.frame();
  const ld = el('circle', { r: 7.5 * Kg, fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 2.5 });
  const id = el('circle', { r: 7.5 * Kg, fill: COLOR.b, stroke: '#ffffff', 'stroke-width': 2.5 });
  G = { PL, PI, lh, ic, ld, id };
  draw();
});

function draw() {
  const e = emf(), g = Eg(), i = I(), lam = wavelength(g), col = specColor(lam), f = i / IMAX;
  if (S) {
    const s = S, q = s.q, dzh = depl() * s.ch, yj = (s.c0 + s.c1) / 2;
    s.pR.setAttribute('height', (yj - s.c0).toFixed(1));
    s.nR.setAttribute('y', yj.toFixed(1)); s.nR.setAttribute('height', (s.c1 - yj).toFixed(1));
    s.dz.setAttribute('y', (yj - dzh).toFixed(1)); s.dz.setAttribute('height', (2 * dzh).toFixed(1));
    s.jl.setAttribute('y1', yj.toFixed(1)); s.jl.setAttribute('y2', yj.toFixed(1));
    s.glow.style.display = col && i > 0 ? '' : 'none';
    if (col) { document.getElementById('g0')?.setAttribute('stop-color', col); document.getElementById('g1')?.setAttribute('stop-color', col); }
    s.glow.setAttribute('opacity', (0.25 + 0.75 * f).toFixed(2));
    // 운반자. d = 0이면 공핍층 끝, d = 1이면 전극.
    s.carriers.replaceChildren();
    const r = 6.5 * q, span = s.ch / 2 - dzh - 2 * r - 8;
    for (const p of pairs) {
      const X = s.cl + r + 2 + p.x * (s.cw - 2 * r - 4);
      const yh = yj - dzh - r - 2 - p.d * span + p.jh, ye = yj + dzh + r + 2 + p.d * span + p.je;
      const hole = s.el('circle', { cx: X.toFixed(1), cy: yh.toFixed(1), r, fill: '#E69F00', stroke: '#000000', 'stroke-width': 1.2 }, s.carriers);
      s.el('path', { d: `M${X - r * 0.5},${yh} H${X + r * 0.5} M${X},${yh - r * 0.5} V${yh + r * 0.5}`, stroke: '#000000', 'stroke-width': 1.4 }, s.carriers);
      s.el('circle', { cx: X.toFixed(1), cy: ye.toFixed(1), r, fill: '#56B4E9', stroke: '#000000', 'stroke-width': 1.2 }, s.carriers);
      s.el('path', { d: `M${X - r * 0.5},${ye} H${X + r * 0.5}`, stroke: '#000000', 'stroke-width': 1.4 }, s.carriers);
      void hole;
    }
    // 빛. 물결의 화면 파장은 λ(nm) × 0.03 px.
    s.photonG.replaceChildren();
    const wl = clamp(lam * 0.03 * q, 9, 34), amp = 5 * q;
    for (const ph of photons) {
      const py = yj + ph.u * s.ch;
      const x0 = ph.dir > 0 ? s.cl + s.cw + ph.s : s.cl - ph.s, L = 46 * q, pts = [];
      for (let j = 0; j <= 40; j++) { const u = L * j / 40; pts.push(`${(x0 + ph.dir * u).toFixed(1)},${(py + amp * Math.sin(2 * Math.PI * u / wl) * Math.min(1, (L - u) / 8)).toFixed(1)}`); }
      s.el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#000000', 'stroke-width': 2 }, s.photonG);
      const xe = x0 + ph.dir * (L + 8 * q);
      s.el('path', { d: `M${xe},${py} L${xe - ph.dir * 10 * q},${py - 6 * q} L${xe - ph.dir * 10 * q},${py + 6 * q} Z`, fill: '#000000' }, s.photonG);
    }
    // 전류 화살표와 이름. 전류가 없으면 숨긴다.
    const L = f * (s.ax1 - s.ax0);
    s.iArr.set(s.ax0, s.yB + 16 * q, s.ax0 + L, s.yB + 16 * q);
    s.iLab.setAttribute('x', (s.ax0 + L + 14 * q).toFixed(1)); s.iLab.setAttribute('y', (s.yB + 23 * q).toFixed(1));
    s.iLab.style.display = L >= 1 ? '' : 'none';
    s.lcd.textContent = `${e.toFixed(1).replace('-', '−')} V`;
    s.knob.setAttribute('transform', `translate(${s.kc[0]},${s.kc[1]}) rotate(${(135 * e / EMF).toFixed(1)})`);
    const lx = s.sxOf(lam);
    s.lMark.setAttribute('d', `M${lx},${s.sy - 1} l${-7 * q},${-11 * q} h${14 * q} Z M${lx - 1},${s.sy} h2 v${s.sh} h-2 Z`);
  }
  if (G) {
    const { PL, PI } = G, X = PL.gx(g), Y = PL.gy(lam);
    G.ld.setAttribute('cx', X.toFixed(1)); G.ld.setAttribute('cy', Y.toFixed(1));
    G.lh.setAttribute('points', `${PL.L},${Y.toFixed(1)} ${X.toFixed(1)},${Y.toFixed(1)} ${X.toFixed(1)},${PL.B}`);
    G.ic.setAttribute('points', `${PI.gx(-5)},${PI.gy(0)} ${PI.gx(g).toFixed(1)},${PI.gy(0)} ${PI.gx(5)},${PI.gy(ledCurrent(5, g, R) * 1000).toFixed(1)}`);
    G.id.setAttribute('cx', PI.gx(e).toFixed(1)); G.id.setAttribute('cy', PI.gy(i * 1000).toFixed(1));
  }
  $('ival').innerHTML = tex(`I = ${texNum(i * 1000)}\\ \\mathrm{mA}`);
  $('lval').innerHTML = tex(`\\textcolor{#840025}{\\lambda = ${texNum(lam)}\\ \\mathrm{nm}}`);
  $('emfval').innerHTML = tex(`${e.toFixed(1)}\\ \\mathrm{V}`);
  $('Egval').innerHTML = tex(`${g.toFixed(2)}\\ \\mathrm{eV}`);
}

// 한 걸음. 운반자는 전류에 비례한 속력으로 접합에 다가가고(전류가 없으면 제자리에서 떨기만 한다), 접합에 닿은 짝은 결합해 빛 하나를 낸다.
function step(dt) {
  const f = I() / IMAX, v = 1.4 * f;
  for (const p of pairs) {
    p.d -= v * dt;
    p.jh = clamp(p.jh + (rnd() - 0.5) * 3, -3, 3); p.je = clamp(p.je + (rnd() - 0.5) * 3, -3, 3);
    if (p.d <= 0) {
      photons.push({ dir: rnd() < 0.5 ? -1 : 1, u: (rnd() - 0.5) * 0.1, s: 0 });
      p.d = 1; p.x = 0.06 + 0.88 * rnd();
    }
  }
  for (const ph of photons) ph.s += PHOTON_V * dt;
  photons = photons.filter(ph => ph.s < (S ? (ph.dir > 0 ? S.reachR : S.reachL) : 150));
}
function reset() { seedAll(); for (let j = 0; j < 30; j++) step(0.05); draw(); }   // 처음 화면에도 빛이 보이게 1.5 s 앞서 돌려 둔다
clock({ step(dt) { step(dt); draw(); return true; }, reset });
for (const id of ['emf', 'Eg']) $(id).addEventListener('input', () => { if (I() === 0) photons = []; draw(); });   // 전류가 없으면 날아가던 빛도 지운다
reset();
