// 41장 "발광 다이오드" 시뮬레이션(2026-12-08 고침). 학생이 알아내는 것 하나
//   "LED가 켜지는 전압에 e를 곱하면 에너지 간격 E_g이고, 그 값이 빛의 파장 λ = hc/E_g (41.3.1)를 정한다."
// 가운데는 위가 p형, 아래가 n형인 반도체 결정(p-n 접합)이고 위 전극은 저항 R = 100 Ω과 전류계를 거쳐 전원 장치의 + 단자에,
// 아래 전극은 − 단자에 이었다. 전원 장치의 손잡이를 돌리거나 slider로 기전력 ℰ를 바꾼다(ℰ < 0이면 역방향 바이어스).
// LED는 에너지 간격을 모르는 여섯 개(1–6번) 가운데 고른다. 전류는 문턱 전압 모형(solids.js ledCurrent)으로 구하고
// 꺾임을 0.04 V 폭으로 매끄럽게 했다. 곧은 부분을 늘이면 ℰ = E_g/e에서 0이 된다.
// 양공과 전자가 접합에서 결합할 때마다 광자 하나가 나오고 에너지는 E_g 둘레로 조금 퍼진다(solids.js photonE).
// 왼쪽 분광기가 들어온 광자를 파장 칸으로 세어 아래 화면에 막대를 쌓고, 센 광자 에너지의 평균으로 파장 λ를 읽는다.
// 위 그래프는 ℰ를 바꿀 때마다 찍히는 (ℰ, I) 점이다(지금 LED는 검정, 다른 LED는 회색). 주황 커서를 끌어 켜지는 전압을 정하고
// "기록"을 켜 두면 0.5 s마다 아래 그래프에 (1/λ, eℰ_on) 점을 찍는다(LED마다 점 하나, 새 값으로 바꾼다). "식 (41.3.1)"을 켜면 기울기 hc인 직선을 겹치고,
// 기록 점이 둘 이상이면 원점을 지나는 직선의 기울기를 적는다. ↺는 기전력, LED, 체크를 처음 값으로 돌리고 기록과 분광기를 지운다.
// 커서는 지금 LED의 전류가 흐르는 점(1 mA 넘는 점)이 둘 넘게 찍히고 분광기가 광자를 200개 넘게 센 뒤, 커서가 곧은 부분을 늘인 자리에서
// 0.08 V 안에 있을 때만 이름을 주황으로 보이고 기록을 받는다. 그 밖에서는 회색 "맞추기 전"이고 기록하지 않는다.
// 전류가 10⁻³ mA보다 작으면 0으로 적는다(역방향 바이어스).
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { ledCurrent, LEDS, photonE, rng, H, C, EV } from './solids.js';
import { dragger, setSlider, plotFrame, sub, halo, sym, clamp, it, texNum, svgNum, SERIF } from './scenery.js';

const R = 100, EMF = 5, IMAX = (EMF - 1.4) / R, NP = 14, PHOTON_V = 240;
const L0 = 300, L1 = 1100, NBIN = 80, HC = H * C / EV * 1e9;   // 분광기 파장 구간(nm)과 칸 수, hc (eV·nm)
const $ = id => document.getElementById(id);
const emf = () => Number($('emf').value), led = () => Number($('led').value), Eg = () => LEDS[led()];
const I = () => ledCurrent(emf(), Eg(), R);
const drag = { scene: dragger($('scene')), graphs: dragger($('graphs')) };
let S = null, G = null, pairs = [], photons = [], rnd = null, rph = rng(3);
let spec = new Array(NBIN).fill(0), sumE = 0, nPh = 0;     // 분광기가 센 광자(칸별 개수, 에너지 합, 개수)
let trace = LEDS.map(() => new Map()), von = 1.0, rec = [];   // LED별 (ℰ, I) 점, 켜지는 전압 커서(V), 기록
const lamMeas = () => (nPh ? HC / (sumE / nPh) : null);
const TOLV = 0.08;
function why() {
  if ([...trace[led()].values()].filter(v => v > 1e-3).length < 2) return '전류가 흐르는 점을 둘 넘게 찍으면 기록';
  if (nPh < 200) return '분광기가 광자를 더 센 뒤 기록';
  if (Math.abs(von - Eg()) > TOLV) return '커서를 켜지는 전압에 맞추면 기록';
  return '';
}
const clearSpec = () => { spec = new Array(NBIN).fill(0); sumE = 0; nPh = 0; };
function addTrace() { trace[led()].set(emf(), I()); }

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

// 읽기 칸을 가장 긴 글로 채워 둔 뒤 장면을 짓는다(칸 크기를 재서 장면을 그 아래에 둔다).
$('ival').innerHTML = tex('I = 00.0\\ \\mathrm{mA}');
$('lval').innerHTML = `분광기 ${tex('\\lambda = 0000\\ \\mathrm{nm}')}`;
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
    <linearGradient id="spec" x1="0" y1="0" x2="1" y2="0">${[300, 380, 400, 440, 490, 510, 580, 645, 700, 780, 1100].map(l => `<stop offset="${((l - L0) / (L1 - L0)).toFixed(3)}" stop-color="${specColor(l) ?? '#b9bec4'}"/>`).join('')}</linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;

  // 아래 분광기 화면(300–1100 nm). 어두운 화면에 센 광자 수 막대, 그 밑에 파장 띠와 눈금
  const sx0 = 40 * q, sx1 = w - 84 * q, sh = 10 * q, sy = h - 38 * q, scrH = clamp(0.16 * h, 46, 90), scrY = sy - scrH - 2;
  const sxOf = l => sx0 + (sx1 - sx0) * (l - L0) / (L1 - L0);
  el('rect', { x: sx0 - 8 * q, y: scrY - 8 * q, width: sx1 - sx0 + 16 * q, height: scrH + sh + 12 * q, rx: 6 * q, fill: 'url(#case)', stroke: '#22272c', 'stroke-width': 1.2 });
  el('rect', { x: sx0, y: scrY, width: sx1 - sx0, height: scrH, fill: '#14181c' });
  el('rect', { x: sx0, y: sy, width: sx1 - sx0, height: sh, fill: 'url(#spec)', stroke: '#000000', 'stroke-width': 1 });
  for (const l of [400, 600, 800, 1000]) {
    el('line', { x1: sxOf(l), y1: sy + sh, x2: sxOf(l), y2: sy + sh + 5, stroke: COLOR.ink });
    el('text', { x: sxOf(l), y: sy + sh + 18 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#444444' }).textContent = String(l);
  }
  el('text', { x: sx1 + 10 * q, y: sy + sh + 2, 'font-size': 15 * q }).innerHTML = `${it('λ')} (nm)`;
  const bars = Array.from({ length: NBIN }, () => el('rect', { fill: '#f0f0f0' }));
  const lMark = el('line', { stroke: '#ffffff', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' });

  // 회로 틀. 위 전선 yT, 아래 전선 yB, 결정은 가운데(cx), 전원 장치는 오른쪽, 분광기 입구는 왼쪽.
  const yT = Math.max(cardB + 26 * q, 0.12 * h), yB = scrY - 40 * q;
  const cw = clamp(0.3 * w, 140, 240), cx = 0.46 * w, c0 = yT + 34 * q, c1 = yB - 30 * q, ch = c1 - c0, cl = cx - cw / 2;
  const glow = el('ellipse', { cx, cy: (c0 + c1) / 2, rx: cw * 0.9, ry: ch * 0.5, fill: 'url(#glow)' });
  const px = w - 76 * q, pw = 92 * q, ph = Math.min(120 * q, yB - yT - 30 * q), py = (yT + yB) / 2 - ph / 2;
  const wire = d => el('path', { d, fill: 'none', stroke: '#2b2b2b', 'stroke-width': 3, 'stroke-linejoin': 'round' });
  const rx0 = cx + 0.5 * cw + 10 * q, rx1 = rx0 + 62 * q, ax = (rx1 + px - pw / 2) / 2;
  wire(`M${cx},${c0 - 8 * q} V${yT} H${rx0} M${rx1},${yT} H${px} V${py}`);
  wire(`M${cx},${c1 + 8 * q} V${yB} H${px} V${py + ph}`);
  // 저항(색띠 100 Ω, 갈색·검정·갈색·금색)
  el('rect', { x: rx0, y: yT - 9 * q, width: rx1 - rx0, height: 18 * q, rx: 8 * q, fill: 'url(#res)', stroke: '#7a6235', 'stroke-width': 1.2 });
  [['#7b4a1e', 0.2], ['#1a1a1a', 0.34], ['#7b4a1e', 0.48], ['#c9a227', 0.8]].forEach(([c, f]) => el('rect', { x: rx0 + f * (rx1 - rx0), y: yT - 9 * q, width: 5 * q, height: 18 * q, fill: c }));
  halo(el('text', { x: (rx0 + rx1) / 2, y: yT - 16 * q, 'text-anchor': 'middle', 'font-size': 15 * q })).innerHTML = `${it('R')} = 100 Ω`;
  // 전류계(아래 전선 위, 결정과 전원 장치 사이)
  const am = { x: ax, y: yB, r: 22 * q };
  el('circle', { cx: am.x, cy: am.y, r: am.r, fill: '#f7f7f2', stroke: '#2b2b2b', 'stroke-width': 2.5 });
  el('text', { x: am.x, y: am.y - 5 * q, 'text-anchor': 'middle', 'font-size': 14 * q, 'font-weight': 700 }).textContent = 'A';
  const amT = el('text', { x: am.x, y: am.y + 11 * q, 'text-anchor': 'middle', 'font-size': 10.5 * q, 'font-family': 'Menlo, Consolas, monospace', fill: '#1a1a1a' });
  // 결정(p 위, n 아래)과 전극판
  const pR = el('rect', { x: cl, y: c0, width: cw, fill: 'url(#pside)', stroke: '#3d3d4a', 'stroke-width': 1.2 });
  const nR = el('rect', { x: cl, width: cw, fill: 'url(#nside)', stroke: '#3d4a55', 'stroke-width': 1.2 });
  const dz = el('rect', { x: cl, width: cw, fill: '#ffffff', 'fill-opacity': 0.55 });
  const jl = el('line', { x1: cl, x2: cl + cw, stroke: '#555555', 'stroke-width': 1, 'stroke-dasharray': '4 3' });
  for (const [y, hh] of [[c0 - 8 * q, 8 * q], [c1, 8 * q]]) el('rect', { x: cl + 0.15 * cw, y, width: 0.7 * cw, height: hh, fill: 'url(#plate)', stroke: '#555c63', 'stroke-width': 1 });
  for (const [t, y] of [['p', c0 + ch / 4 + 8 * q], ['n', c1 - ch / 4 + 8 * q]]) halo(el('text', { x: cl + cw + 10 * q, y, 'font-size': 22 * q, 'font-weight': 700, fill: '#1a1a1a' }), 3).textContent = t;
  // 분광기 입구(왼쪽). 빛이 들어가 아래 화면으로 간다.
  const slitX = 22 * q, yj = (c0 + c1) / 2;
  el('rect', { x: slitX - 14 * q, y: yj - 26 * q, width: 28 * q, height: scrY - 8 * q - (yj - 26 * q), rx: 4 * q, fill: 'url(#case)', stroke: '#22272c', 'stroke-width': 1.2 });
  el('rect', { x: slitX + 11 * q, y: yj - 9 * q, width: 4 * q, height: 18 * q, fill: '#e9edf1', stroke: '#22272c' });
  const carriers = el('g'), photonG = el('g');
  // 전원 장치(액정 창, 손잡이, + − 단자)
  el('rect', { x: px - pw / 2, y: py, width: pw, height: ph, rx: 8 * q, fill: 'url(#case)', stroke: '#22272c', 'stroke-width': 1.5 });
  el('rect', { x: px - pw / 2 + 10 * q, y: py + 12 * q, width: pw - 20 * q, height: 26 * q, rx: 3, fill: '#c9d6b0', stroke: '#22272c' });
  const lcd = el('text', { x: px + pw / 2 - 16 * q, y: py + 31 * q, 'text-anchor': 'end', 'font-size': 15 * q, 'font-weight': 700, fill: '#1a1a1a', 'font-family': 'Menlo, Consolas, monospace' });
  const kr = Math.min(22 * q, (ph - 52 * q) / 2), kc = [px, py + 44 * q + kr];
  el('circle', { cx: kc[0], cy: kc[1], r: kr + 4 * q, fill: '#2b3036' });
  const knob = el('g', { style: 'cursor: grab' });
  el('circle', { cx: 0, cy: 0, r: kr, fill: 'url(#knob)', stroke: '#4b5259', 'stroke-width': 1.2 }, knob);
  el('line', { x1: 0, y1: -4 * q, x2: 0, y2: -kr + 4 * q, stroke: '#1a1a1a', 'stroke-width': 3, 'stroke-linecap': 'round' }, knob);
  for (const [t, y] of [['+', py - 6 * q], ['−', py + ph + 18 * q]]) halo(el('text', { x: px + 12 * q, y, 'font-size': 20 * q, 'font-weight': 700 }), 3).textContent = t;
  halo(sym(el, 'ℰ', { x: px - pw / 2 - 8 * q, y: py + ph / 2 + 7 * q, 'font-size': 20 * q, 'text-anchor': 'end' })).style.fontStyle = 'normal';
  drag.scene(knob, (X, Y) => {   // 손잡이 각 −135°(−5 V)부터 +135°(+5 V)
    const a = Math.atan2(X - kc[0], kc[1] - Y) * 180 / Math.PI;
    setSlider($('emf'), clamp(a, -135, 135) / 135 * EMF);
  });
  // 전류 화살표(아래 전선 밑, 전류는 결정의 n쪽에서 전류계를 지나 − 단자로 가므로 오른쪽)
  const iArr = bigArrow(k, COLOR.b, { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  const iLab = halo(sym(el, 'I', { 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.b, 'text-anchor': 'middle' }));
  S = { el, q, w, cl, cw, c0, c1, ch, cx, pR, nR, dz, jl, carriers, photonG, glow, lcd, knob, kc, iArr, iLab, yT, ax0: cx + 12 * q, ax1: ax - am.r - 10 * q, yB, amT,
    bars, lMark, sxOf, scrY, scrH, slitX, reachR: px - pw / 2 - (cl + cw) - 90 * q };
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.3), gap = 10 * Kg, h1 = (h - gap) / 2;
  const PI = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [0, 5], yr: [0, 40], K: Kg, xticks: [0, 1, 2, 3, 4, 5], yticks: [0, 10, 20, 30, 40],
    xname: `ℰ (V)`, yname: `${it('I')} (mA)` });
  const others = el('g', {}, PI.g), mine = el('g', {}, PI.g);
  const cur = el('line', { y1: PI.T, y2: PI.B, stroke: COLOR.b, 'stroke-width': 2.5, style: 'cursor: ew-resize' }, PI.g);
  const dot = el('circle', { r: 6 * Kg, fill: COLOR.b, stroke: '#ffffff', 'stroke-width': 2 }, PI.g);
  PI.frame();
  const cgrip = el('circle', { cy: PI.B - 14 * Kg, r: 9 * Kg, fill: '#ffffff', stroke: COLOR.b, 'stroke-width': 3, style: 'cursor: ew-resize' });
  const clab = halo(el('text', { y: PI.T + 22 * Kg, 'font-size': 15 * Kg, fill: COLOR.b }), 4);
  const setV = X => { von = Math.round(clamp(PI.vx(X), 0, 5) * 100) / 100; draw(); };
  drag.graphs(cgrip, setV); drag.graphs(cur, setV);
  const PR = plotFrame(k, { x: 0, y: h1 + gap, w, h: h - h1 - gap, xr: [0, 3], yr: [0, 4], K: Kg, xticks: [0, 1, 2, 3], yticks: [0, 1, 2, 3, 4],
    xname: `1/${it('λ')} (μm<tspan baseline-shift="super" font-size="0.7em">−1</tspan>)`, yname: `${it('e')}ℰ<tspan baseline-shift="sub" font-size="0.7em">on</tspan> (eV)` });
  const ref = el('line', { stroke: COLOR.a, 'stroke-width': 2.5 }, PR.g), pts = el('g', {}, PR.g);
  PR.frame();
  const slope = halo(el('text', { x: PR.R - 10, y: PR.B - 12, 'text-anchor': 'end', 'font-size': 14 * Kg, fill: COLOR.ink }), 3);
  G = { k, PI, PR, others, mine, cur, dot, cgrip, clab, ref, pts, slope, Kg };
  draw();
});

function draw() {
  const e = emf(), g = Eg(), i = I(), lam = HC / g, col = specColor(lam), f = clamp(i / IMAX, 0, 1), lm = lamMeas();
  if (S) {
    const s = S, q = s.q, dzh = depl() * s.ch, yj = (s.c0 + s.c1) / 2;
    s.pR.setAttribute('height', (yj - s.c0).toFixed(1));
    s.nR.setAttribute('y', yj.toFixed(1)); s.nR.setAttribute('height', (s.c1 - yj).toFixed(1));
    s.dz.setAttribute('y', (yj - dzh).toFixed(1)); s.dz.setAttribute('height', (2 * dzh).toFixed(1));
    s.jl.setAttribute('y1', yj.toFixed(1)); s.jl.setAttribute('y2', yj.toFixed(1));
    s.glow.style.display = col && i > 2e-4 ? '' : 'none';
    if (col) { document.getElementById('g0')?.setAttribute('stop-color', col); document.getElementById('g1')?.setAttribute('stop-color', col); }
    s.glow.setAttribute('opacity', (0.25 + 0.75 * f).toFixed(2));
    // 운반자. d = 0이면 공핍층 끝, d = 1이면 전극.
    s.carriers.replaceChildren();
    const r = 6 * q, span = s.ch / 2 - dzh - 2 * r - 8;
    for (const p of pairs) {
      const X = s.cl + r + 2 + p.x * (s.cw - 2 * r - 4);
      const yh = yj - dzh - r - 2 - p.d * span + p.jh, ye = yj + dzh + r + 2 + p.d * span + p.je;
      s.el('circle', { cx: X.toFixed(1), cy: yh.toFixed(1), r, fill: '#E69F00', stroke: '#000000', 'stroke-width': 1.2 }, s.carriers);
      s.el('path', { d: `M${X - r * 0.5},${yh} H${X + r * 0.5} M${X},${yh - r * 0.5} V${yh + r * 0.5}`, stroke: '#000000', 'stroke-width': 1.4 }, s.carriers);
      s.el('circle', { cx: X.toFixed(1), cy: ye.toFixed(1), r, fill: '#56B4E9', stroke: '#000000', 'stroke-width': 1.2 }, s.carriers);
      s.el('path', { d: `M${X - r * 0.5},${ye} H${X + r * 0.5}`, stroke: '#000000', 'stroke-width': 1.4 }, s.carriers);
    }
    // 빛. 물결의 화면 파장은 λ(nm) × 0.03 px. 왼쪽으로 간 빛은 분광기 입구로 들어간다.
    s.photonG.replaceChildren();
    const amp = 5 * q;
    for (const ph of photons) {
      const wl = clamp(ph.lam * 0.03 * q, 9, 34), py = yj + ph.u * s.ch;
      const x0 = ph.dir > 0 ? s.cl + s.cw + ph.s : s.cl - ph.s, L = 46 * q, pts = [];
      for (let j = 0; j <= 40; j++) { const u = L * j / 40; pts.push(`${(x0 + ph.dir * u).toFixed(1)},${(py + amp * Math.sin(2 * Math.PI * u / wl) * Math.min(1, (L - u) / 8)).toFixed(1)}`); }
      s.el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#000000', 'stroke-width': 2 }, s.photonG);
      const xe = x0 + ph.dir * (L + 8 * q);
      s.el('path', { d: `M${xe},${py} L${xe - ph.dir * 10 * q},${py - 6 * q} L${xe - ph.dir * 10 * q},${py + 6 * q} Z`, fill: '#000000' }, s.photonG);
    }
    // 전류 화살표와 이름. 전류가 없으면 숨긴다.
    const L = f * (s.ax1 - s.ax0), ya = s.yB + 15 * q;
    s.iArr.set(s.ax0, ya, s.ax0 + L, ya);
    s.iLab.setAttribute('x', (s.ax0 - 18 * q).toFixed(1)); s.iLab.setAttribute('y', (ya + 7 * q).toFixed(1));
    s.iLab.style.display = L >= 1 ? '' : 'none';
    s.lcd.textContent = `${e.toFixed(2).replace('-', '−')} V`;
    s.amT.textContent = `${(i * 1000).toFixed(i * 1000 >= 9.995 ? 1 : 2)} mA`;
    s.knob.setAttribute('transform', `translate(${s.kc[0]},${s.kc[1]}) rotate(${(135 * e / EMF).toFixed(1)})`);
    // 분광기 화면. 칸마다 센 광자 수, 가장 많은 칸이 화면 높이의 90 %.
    const mx = Math.max(1, ...spec), bw = (s.sxOf(L1) - s.sxOf(L0)) / NBIN;
    s.bars.forEach((b, j) => {
      const hh = 0.9 * s.scrH * spec[j] / mx, l = L0 + (j + 0.5) * (L1 - L0) / NBIN;
      b.setAttribute('x', (s.sxOf(L0) + j * bw + 0.5).toFixed(1)); b.setAttribute('width', Math.max(0.5, bw - 1).toFixed(1));
      b.setAttribute('y', (s.scrY + s.scrH - hh).toFixed(1)); b.setAttribute('height', hh.toFixed(1));
      b.setAttribute('fill', specColor(l) ?? '#d9dde1');
    });
    s.lMark.style.display = lm ? '' : 'none';
    if (lm) { const X = s.sxOf(clamp(lm, L0, L1)); s.lMark.setAttribute('x1', X.toFixed(1)); s.lMark.setAttribute('x2', X.toFixed(1)); s.lMark.setAttribute('y1', s.scrY + 2); s.lMark.setAttribute('y2', s.scrY + s.scrH); }
  }
  if (G) {
    const { PI, PR, k } = G, el = k.el;
    G.others.replaceChildren(); G.mine.replaceChildren();
    trace.forEach((m, j) => { for (const [x, y] of m) if (y * 1000 <= 40) el('circle', { cx: PI.gx(x).toFixed(1), cy: PI.gy(y * 1000).toFixed(1), r: j === led() ? 2.6 : 2, fill: j === led() ? COLOR.ink : '#b0b0b0' }, j === led() ? G.mine : G.others); });
    G.dot.style.display = e >= 0 && i * 1000 <= 40 ? '' : 'none';
    G.dot.setAttribute('cx', PI.gx(Math.max(0, e)).toFixed(1)); G.dot.setAttribute('cy', PI.gy(Math.min(40, i * 1000)).toFixed(1));
    const X = PI.gx(von);
    for (const a of ['x1', 'x2']) G.cur.setAttribute(a, X.toFixed(1));
    G.cgrip.setAttribute('cx', X.toFixed(1));
    const right = X < (PI.L + PI.R) / 2;
    G.clab.setAttribute('x', (X + (right ? 8 : -8)).toFixed(1)); G.clab.setAttribute('text-anchor', right ? 'start' : 'end');
    const ok = !why();
    G.clab.setAttribute('fill', ok ? COLOR.b : '#8a8a8a');
    G.clab.innerHTML = `ℰ<tspan baseline-shift="sub" font-size="0.7em">on</tspan> = ${von.toFixed(2)} V${ok ? '' : ' 맞추기 전'}`;
    const on = $('ref').checked, hc = HC / 1000;   // eV·μm
    G.ref.style.display = on ? '' : 'none';
    G.ref.setAttribute('x1', PR.gx(0)); G.ref.setAttribute('y1', PR.gy(0)); G.ref.setAttribute('x2', PR.gx(3)); G.ref.setAttribute('y2', PR.gy(3 * hc));
    G.pts.replaceChildren();
    for (const p of rec) el('circle', { cx: PR.gx(1000 / p.lam).toFixed(1), cy: PR.gy(p.V).toFixed(1), r: 5.5, fill: COLOR.ink }, G.pts);
    const sl = rec.length >= 2 ? rec.reduce((a, p) => a + p.V / p.lam, 0) / rec.reduce((a, p) => a + 1 / p.lam ** 2, 0) / 1000 : null;
    G.slope.style.display = sl === null ? 'none' : '';
    if (sl !== null) G.slope.innerHTML = `기록 점 기울기 ${svgNum(sl)} eV·μm`;
  }
  $('ival').innerHTML = tex(`I = ${i * 1000 < 1e-3 ? '0' : texNum(i * 1000)}\\ \\mathrm{mA}`);
  $('lval').innerHTML = lm ? `분광기 ${tex(`\\textcolor{#840025}{\\lambda = ${texNum(lm)}\\ \\mathrm{nm}}`)}` : '분광기 센 광자 없음';
  $('egval').style.display = $('show').checked ? '' : 'none';
  $('egval').innerHTML = $('show').checked ? tex(`E_g = ${g.toFixed(2)}\\ \\mathrm{eV}`) : '';
  $('emfval').innerHTML = tex(`${e.toFixed(2)}\\ \\mathrm{V}`);
}

// 한 걸음. 운반자는 전류에 비례한 속력으로 접합에 다가가고(전류가 없으면 제자리에서 떨기만 한다), 접합에 닿은 짝은 결합해 빛 하나를 낸다.
// 분광기는 결합마다 나온 광자를 센다(그리는 물결은 그 가운데 일부다). 1 mA에서 1초에 광자 600개를 센다.
let carry = 0;
function step(dt) {
  const i = I(), f = clamp(i / IMAX, 0, 1), v = 1.4 * f;
  for (const p of pairs) {
    p.d -= v * dt;
    p.jh = clamp(p.jh + (rnd() - 0.5) * 3, -3, 3); p.je = clamp(p.je + (rnd() - 0.5) * 3, -3, 3);
    if (p.d <= 0) {
      photons.push({ dir: rnd() < 0.5 ? -1 : 1, u: (rnd() - 0.5) * 0.1, s: 0, lam: HC / photonE(Eg(), rph) });
      p.d = 1; p.x = 0.06 + 0.88 * rnd();
    }
  }
  carry += 600 * i * 1000 * dt;
  const n = Math.min(4000, Math.floor(carry)); carry -= Math.floor(carry);
  for (let j = 0; j < n; j++) {
    const E = photonE(Eg(), rph), l = HC / E, b = Math.floor((l - L0) / (L1 - L0) * NBIN);
    if (b >= 0 && b < NBIN) spec[b]++;
    sumE += E; nPh++;
  }
  for (const ph of photons) ph.s += PHOTON_V * dt;
  photons = photons.filter(ph => ph.s < (S ? (ph.dir > 0 ? S.reachR : S.cl - S.slitX - 60 * S.q) : 150));
}
function reset() { $('emf').value = 2.5; $('led').value = '1'; $('ref').checked = false; $('show').checked = false; seedAll(); clearSpec(); trace = LEDS.map(() => new Map()); rec = []; von = 1.0; addTrace(); for (let j = 0; j < 30; j++) step(0.05); draw(); }
const ck = clock({ step(dt) { step(dt); draw(); return true; }, reset });
$('emf').addEventListener('input', () => { if (I() < 1e-5) photons = []; addTrace(); draw(); });
$('led').addEventListener('change', () => { photons = []; clearSpec(); addTrace(); draw(); });
for (const id of ['ref', 'show']) $(id).addEventListener('change', draw);
// 기록을 켜 두면 0.5 s마다 (LED, 분광기 λ, 커서 ℰ_on)을 찍는다. 셋 다 같으면 건너뛰고 같은 LED의 다른 값은 바꾼다.
autoRecord({ clock: ck, every: 0.5, ready: () => (lamMeas() ? why() : '분광기가 광자를 더 센 뒤 기록'), take() {
  const p = { led: led(), lam: lamMeas(), V: von };
  if (rec.some(o => o.led === p.led && o.lam === p.lam && o.V === p.V)) return false;
  rec = rec.filter(o => o.led !== p.led); rec.push(p);
  draw(); return true;
} });
reset();
