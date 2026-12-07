// 38장 "광전 효과" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 38.2.1처럼 진공관 속 표적 T에 진동수 f의 빛을 비춘다.
// 광자 하나의 에너지는 hf (38.1.2)이고 hf > Φ이면 광자 하나가 전자 하나를 떼어 낸다. 떼어 낸 전자의 운동 에너지는 0과 K_max = hf − Φ (38.2.2) 사이에
// 고르게 퍼져 있다고 보고 그린다. 바깥 회로의 전위차 V는 집전기 C를 T보다 V만큼 낮게 하므로 T에서 C까지 가는 동안 전자는 eV만큼 에너지를 잃는다.
// K > eV인 전자만 C에 닿고 나머지는 되돌아온다. 전류는 i = eR(1 − V/V_stop) (R 초당 광자 수)이고 V ≥ V_stop = K_max/e (38.2.1)이면 0이다.
// 장면의 광자 점과 전자는 보이기 위한 표본이다(초당 광자 10¹⁰개마다 화면에 12개). 전자의 화면 속력은 √K에 비례하고 감속은 V에 비례한다.
// 오른쪽 위는 지금 f, 세기에서 V에 따른 전류 i, 아래는 V_stop–f 그래프다. V를 올려 전류가 막 0이 되면 그 진동수의 V_stop을 점으로 찍고
// 같은 금속의 점이 둘 이상이면 기울기 h/e인 직선 V_stop = (h/e)f − Φ/e (38.2.3)를 긋는다. 금속을 바꾸면 그 금속의 점을 따로 모은다.
import { HEV, C, E, photonEnergy, kmax, vstop, cutoff, current } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { clamp, halo, it, sub, text, plotFrame, texNum, svgNum, qname, lightColor, rgb, cardBox, SERIF } from './scenery.js';

const $ = id => document.getElementById(id);
const f = () => Number($('f').value) * 1e14, phi = () => Number($('metal').value), R = () => Number($('R').value) * 1e10, V = () => Number($('V').value);
const MARK = { '2.28': '#E69F00', '4.50': '#56B4E9' };   // 금속별 점 채움
const pts = { '2.28': [], '4.50': [] };
let S = null, G = null, photons = [], elec = [], acc = 0, lastI = 0;
let seed = 5; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function reads() {
  $('hfval').innerHTML = tex(`hf = ${texNum(photonEnergy(f()))}\\ \\mathrm{eV}`);
  $('Kval').innerHTML = tex(`\\textcolor{#840025}{K_{\\text{max}} = ${kmax(f(), phi()) > 0 ? texNum(kmax(f(), phi())) : '0'}\\ \\mathrm{eV}}`);
  $('Vsval').innerHTML = tex(`V_{\\text{stop}} = ${kmax(f(), phi()) > 0 ? texNum(vstop(f(), phi())) : '0'}\\ \\mathrm{V}`);
  $('fval').innerHTML = tex(`${texNum(f())}\\ \\mathrm{Hz}`);
  $('Rval').innerHTML = tex(R() > 0 ? `${texNum(R())}\\ \\mathrm{s^{-1}}` : '0');
  $('Vval').innerHTML = tex(`${texNum(V())}\\ \\mathrm{V}`);
}
reads();

stage($('scene'), k => {
  const { el, w, h } = k, q = clamp(Math.min(w / 620, h / 420), 0.8, 1.35), card = cardBox($('scene'));
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="0.15" stop-color="#e4eef6" stop-opacity="0.6"/><stop offset="0.85" stop-color="#dbe7f1" stop-opacity="0.6"/><stop offset="1" stop-color="#b7c7d4" stop-opacity="0.9"/></linearGradient>
    <linearGradient id="plate" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c8691"/><stop offset="0.5" stop-color="#dfe4e9"/><stop offset="1" stop-color="#7c8691"/></linearGradient>
    <linearGradient id="lamp" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6670"/><stop offset="1" stop-color="#23292f"/></linearGradient>
    <radialGradient id="eball" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#d4ecfa"/><stop offset="1" stop-color="#56B4E9"/></radialGradient>
    <radialGradient id="meter" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d6dce2"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  // 진공관과 두 판. 관 위쪽은 읽기 카드 아래
  const tubeT = Math.max(card.b + 70 * q, 0.34 * h), tubeB = Math.min(h - 120 * q, tubeT + 190 * q), tx0 = 0.16 * w, tx1 = 0.86 * w;
  const xT = tx0 + 0.12 * (tx1 - tx0), xC = tx1 - 0.1 * (tx1 - tx0), pw = 12 * q, py0 = tubeT + 18 * q, py1 = tubeB - 18 * q;
  const yW = h - 40 * q;   // 회로 아래 줄
  // 회로 도선(관 뒤)
  const wire = { stroke: '#3a3f44', 'stroke-width': 3 * q, fill: 'none', 'stroke-linejoin': 'round' };
  el('polyline', { points: `${xT},${py1} ${xT},${yW} ${xC},${yW} ${xC},${py1}`, ...wire });
  el('rect', { x: tx0, y: tubeT, width: tx1 - tx0, height: tubeB - tubeT, rx: (tubeB - tubeT) / 2.4, fill: 'url(#glass)', stroke: '#7d8b98', 'stroke-width': 2 });
  const beam = el('polygon', { opacity: 0.55 });
  el('rect', { x: xT - pw, y: py0, width: pw, height: py1 - py0, fill: 'url(#plate)', stroke: '#3d454d', 'stroke-width': 1.2 });
  el('rect', { x: xC, y: py0, width: pw, height: py1 - py0, fill: 'url(#plate)', stroke: '#3d454d', 'stroke-width': 1.2 });
  const lab = (x, y, s) => halo(text(el, it(s), { x, y, 'text-anchor': 'middle', 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.ink }));
  lab(xT - pw - 16 * q, (py0 + py1) / 2 + 7 * q, 'T'); lab(xC + pw + 16 * q, (py0 + py1) / 2 + 7 * q, 'C');
  // 광원. 관 위에서 T의 앞면을 비스듬히 비춘다.
  const lx = Math.max(card.r + 70 * q, 0.42 * w), ly = Math.max(card.b * 0.55, 62 * q);
  const ang = Math.atan2((py0 + py1) / 2 - ly, xT + 2 - lx);
  const lampG = el('g', { transform: `translate(${lx.toFixed(1)},${ly.toFixed(1)}) rotate(${(ang * 180 / Math.PI).toFixed(1)})` });
  el('rect', { x: -56 * q, y: -20 * q, width: 56 * q, height: 40 * q, rx: 6 * q, fill: 'url(#lamp)', stroke: '#000000', 'stroke-width': 1.2 }, lampG);
  el('rect', { x: -4 * q, y: -16 * q, width: 8 * q, height: 32 * q, rx: 3 * q, fill: '#c7d3de', stroke: '#000000', 'stroke-width': 1 }, lampG);
  const hfLab = text(el, `${it('hf')}`, { 'font-size': 20 * q, 'font-weight': 700, 'text-anchor': 'middle', fill: COLOR.ink });
  halo(hfLab);
  // 빛줄기: 광원 앞에서 T 앞면 py0+..py1- 로 퍼진다.
  const bx = lx + 4 * q * Math.cos(ang), by = ly + 4 * q * Math.sin(ang), hy0 = py0 + 0.12 * (py1 - py0), hy1 = py1 - 0.12 * (py1 - py0);
  const n = [-Math.sin(ang), Math.cos(ang)];
  beam.setAttribute('points', `${bx + n[0] * 14 * q},${by + n[1] * 14 * q} ${bx - n[0] * 14 * q},${by - n[1] * 14 * q} ${xT},${hy1} ${xT},${hy0}`);
  const mx = (bx + xT) / 2, my = (by + (hy0 + hy1) / 2) / 2;
  hfLab.setAttribute('x', (mx + 34 * q).toFixed(1)); hfLab.setAttribute('y', (my - 6 * q).toFixed(1));
  // 전류계와 전원
  const ax = xT + 0.3 * (xC - xT), bxx = xT + 0.72 * (xC - xT), ar = 24 * q;
  el('circle', { cx: ax, cy: yW, r: ar, fill: 'url(#meter)', stroke: '#000000', 'stroke-width': 1.8 });
  el('path', { d: `M${ax - ar * 0.7},${yW + 2} A${ar * 0.75},${ar * 0.75} 0 0 1 ${ax + ar * 0.7},${yW + 2}`, fill: 'none', stroke: '#8a8a8a', 'stroke-width': 1.2 });
  text(el, 'A', { x: ax, y: yW + ar * 0.62, 'text-anchor': 'middle', 'font-size': 12 * q, 'font-weight': 700, fill: COLOR.ink });
  const needle = el('line', { x1: ax, y1: yW + 4 * q, stroke: '#D55E00', 'stroke-width': 2.2, 'stroke-linecap': 'round' });
  const iLab = halo(text(el, '', { x: ax, y: yW - ar - 8 * q, 'text-anchor': 'middle', 'font-size': 16 * q, fill: COLOR.ink }));
  el('rect', { x: bxx - 14 * q, y: yW - 20 * q, width: 28 * q, height: 40 * q, fill: '#f9fbfd' });
  // 전원 기호: 긴 판(+)은 T 쪽, 짧은 판(−)은 C 쪽. 가변 화살표
  el('line', { x1: bxx - 6 * q, y1: yW - 18 * q, x2: bxx - 6 * q, y2: yW + 18 * q, stroke: '#000000', 'stroke-width': 2.5 });
  el('line', { x1: bxx + 6 * q, y1: yW - 9 * q, x2: bxx + 6 * q, y2: yW + 9 * q, stroke: '#000000', 'stroke-width': 5 });
  el('line', { x1: bxx - 20 * q, y1: yW + 20 * q, x2: bxx + 18 * q, y2: yW - 20 * q, stroke: '#000000', 'stroke-width': 1.5, 'marker-end': 'url(#h-ink)' });
  const vLab = halo(text(el, '', { x: bxx, y: yW - ar - 8 * q, 'text-anchor': 'middle', 'font-size': 16 * q, fill: COLOR.ink }));
  S = { el, w, h, q, xT, xC, py0, py1, hy0, hy1, bx, by, beam, needle, ax, ar, yW, iLab, vLab, pl: el('g'), el2: el('g'), gap: xC - xT };
  paint();
});

// 빛 색과 밝기, 전류계, 전원 글. f, 세기, V가 바뀔 때마다 부른다.
function paint() {
  if (!S) return;
  const nm = C / f() * 1e9, c = lightColor(nm), a = 0.12 + 0.5 * R() / 2e10;
  S.beam.setAttribute('fill', rgb(c, R() > 0 ? a : 0));
  const i = current(f(), phi(), R(), V()), th = -Math.PI / 2 + (Math.PI * 0.75) * (i / 3.2e-9 - 0.5) * 1.0;
  S.needle.setAttribute('x2', (S.ax + 0.82 * S.ar * Math.cos(th)).toFixed(1)); S.needle.setAttribute('y2', (S.yW + 4 * S.q + 0.82 * S.ar * Math.sin(th)).toFixed(1));
  S.iLab.innerHTML = `${it('i')} = ${i > 0 ? svgNum(i * 1e9) : '0'} nA`;
  S.vLab.innerHTML = `${it('V')} = ${svgNum(V())} V`;
  graph();
}

stage($('graphs'), k => { G = { k }; graph(); });
function graph() {
  if (!G) return;
  G.root?.remove();
  const Gk = G.k, root = Gk.el('g'), kk = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = kk;
  G.root = root;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.3), gap = 14 * Kg, h1 = (h - gap) * 0.45;
  // 위: i–V
  const A = plotFrame(kk, { x: 0, y: 0, w, h: h1, xr: [0, 8], yr: [0, 4], K: Kg, xname: qname('V', 'V'), yname: qname('i', 'nA') });
  const isat = current(f(), phi(), R(), 0) * 1e9, Ks = kmax(f(), phi());
  const line = Ks > 0 && R() > 0 ? `${A.gx(0)},${A.gy(isat)} ${A.gx(Math.min(8, Ks))},${A.gy(Math.max(0, isat * (1 - 8 / Ks)))} ${A.gx(8)},${A.gy(Math.max(0, isat * (1 - 8 / Ks)))}` : `${A.gx(0)},${A.gy(0)} ${A.gx(8)},${A.gy(0)}`;
  el('polyline', { points: line, fill: 'none', stroke: COLOR.b, 'stroke-width': 3 * Kg, 'stroke-linejoin': 'round' }, A.g);
  const i = current(f(), phi(), R(), V()) * 1e9;
  el('circle', { cx: A.gx(V()), cy: A.gy(i), r: 6 * Kg, fill: COLOR.b, stroke: '#ffffff', 'stroke-width': 1.5 }, A.g);
  A.frame();
  // 아래: V_stop–f. 가로축 f(10¹⁴ Hz)
  const B = plotFrame(kk, { x: 0, y: h1 + gap, w, h: h - h1 - gap, xr: [0, 20], yr: [0, 8], K: Kg, xname: `${qname('f', '')} (10<tspan baseline-shift="super" font-size="0.7em">14</tspan> Hz)`, yname: `${sub(qname('V', ''), 'stop')} (V)` });
  for (const [m, arr] of Object.entries(pts)) {
    if (arr.length >= 2) {   // 기울기 h/e인 직선. 차단 진동수에서 0
      const f0 = cutoff(Number(m)) / 1e14;
      el('line', { x1: B.gx(f0), y1: B.gy(0), x2: B.gx(20), y2: B.gy(HEV * 20e14 - Number(m)), stroke: COLOR.ink, 'stroke-width': 1.8, 'stroke-dasharray': '7 5' }, B.g);
    }
    for (const [ff, vs] of arr) el('circle', { cx: B.gx(ff / 1e14), cy: B.gy(vs), r: 6 * Kg, fill: MARK[m], stroke: '#000000', 'stroke-width': 1.3 }, B.g);
  }
  // 지금 진동수 자리(세로 점선)
  el('line', { x1: B.gx(f() / 1e14), x2: B.gx(f() / 1e14), y1: B.T, y2: B.B, stroke: COLOR.gray, 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }, B.g);
  B.frame();
  // 금속 이름(점이 있는 금속만). 아래 칸 왼쪽 위
  let ly = B.T + 22 * Kg;
  for (const [m, arr] of Object.entries(pts)) if (arr.length) {
    el('circle', { cx: B.L + 16 * Kg, cy: ly - 5 * Kg, r: 5.5 * Kg, fill: MARK[m], stroke: '#000000', 'stroke-width': 1.2 });
    text(el, m === '2.28' ? '나트륨' : '텅스텐', { x: B.L + 28 * Kg, y: ly, 'font-size': 15 * Kg, fill: COLOR.ink });
    ly += 22 * Kg;
  }
}

// 전위차를 올려 전류가 막 0이 되면 그 진동수의 V_stop을 찍는다.
function record() {
  const i = current(f(), phi(), R(), V());
  if (lastI > 0 && i === 0 && kmax(f(), phi()) > 0) {
    const arr = pts[$('metal').value], ff = f();
    if (!arr.some(p => Math.abs(p[0] - ff) < 1e10)) arr.push([ff, vstop(ff, phi())]);
  }
  lastI = i;
}

function draw() {
  if (!S) return;
  const { el, q } = S;
  S.pl.replaceChildren(); S.el2.replaceChildren();
  const c = lightColor(C / f() * 1e9);
  for (const p of photons) {
    const x = S.bx + (S.xT - S.bx) * p.u, y = S.by + (p.y - S.by) * p.u;
    el('circle', { cx: x, cy: y, r: 4 * q, fill: rgb(c), stroke: '#000000', 'stroke-width': 1 }, S.pl);
  }
  for (const e of elec) el('circle', { cx: S.xT + e.x, cy: e.y, r: 5 * q, fill: 'url(#eball)', stroke: '#000000', 'stroke-width': 1 }, S.el2);
}

function reset() { photons = []; elec = []; acc = 0; draw(); }
clock({
  step(dt) {
    if (!S) return;
    // 광자 표본: 초당 10¹⁰개마다 12개. 0.5 s 만에 T에 닿는다.
    acc += 12 * R() / 1e10 * dt;
    while (acc >= 1) { acc -= 1; photons.push({ u: 0, y: S.hy0 + (S.hy1 - S.hy0) * rnd() }); }
    const Km = kmax(f(), phi()), s = S.gap / 0.9, a = s * s * V() / (2 * S.gap);
    for (const p of photons) {
      p.u += dt / 0.5;
      if (p.u >= 1 && Km > 0) { const K = Km * rnd(); elec.push({ x: 0, y: p.y, v: s * Math.sqrt(K), t: 0 }); }
    }
    photons = photons.filter(p => p.u < 1);
    for (const e of elec) { e.t += dt; e.x = e.v * e.t - a * e.t * e.t / 2; }
    elec = elec.filter(e => e.x >= 0 && e.x < S.gap && e.t < 6);
    draw();
  },
  reset,
});
for (const id of ['f', 'R', 'V']) $(id).addEventListener('input', () => { if (id === 'V') record(); else lastI = current(f(), phi(), R(), V()); reads(); paint(); });
$('metal').addEventListener('change', () => { lastI = current(f(), phi(), R(), V()); elec = []; reads(); paint(); });
lastI = current(f(), phi(), R(), V());
reset();
