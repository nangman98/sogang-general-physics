// 40장 "X선 스펙트럼" 시뮬레이션. 왼쪽은 X선관이다. 달군 필라멘트(음극)에서 나온 전자가 전압 V로 가속되어 운동 에너지 K_0 = eV로
// 오른쪽 표적(양극)을 때리고 표적에서 X선(주황 물결)이 아래 창으로 나간다. 재생하면 전자와 X선이 흐른다.
// 오른쪽 그래프는 파장 λ에 따른 X선 세기(상대값)다. 연속 스펙트럼은 차단 파장 λ_min = hc/K_0 (40.6.1, 진한 빨강 점선)에서 시작하고
// 모양은 크라머스 꼴 (λ/λ_min − 1)/λ²로 그렸다. 그 위에 표적의 K_α, K_β 봉우리(측정 파장)를 얹는다.
// 세기는 상대값이라 연속 스펙트럼의 꼭대기와 봉우리 높이를 일정하게 두고 눈금을 달지 않는다.
// K_0를 올리면 λ_min이 짧아지고 연속 스펙트럼이 왼쪽으로 늘어나지만 봉우리 자리는 그대로다. 표적을 바꾸면 봉우리만 옮겨 간다.
// K_0의 아래 끝 30 keV는 세 표적 가운데 K 껍질 전자를 떼어 내기 가장 어려운 은(약 25.5 keV)보다 커서 언제나 봉우리가 생기는 값이다.
// 그래프의 λ_min 선을 끌어도 K_0가 바뀐다.
import { lambdaMin, TARGETS, continuum } from './atoms.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { paints, dragger, setSlider, plotFrame, it, sb, halo, clamp, sig, wavePath, SERIF } from './scenery.js';

const XMAX = 180, SIG = 1.3, HC = 0.45, HA = 0.6, HB = 0.3;   // 파장 축 끝(pm), 봉우리 폭(pm), 연속 꼭대기·K_α·K_β 높이(상대값)
const RED = COLOR.c, ORANGE = COLOR.b;
const $ = id => document.getElementById(id);
const K0 = () => Number($('K0').value), tg = () => TARGETS[$('target').value];
const lm = () => lambdaMin(K0()) * 1e12;   // pm
let S = null, G = null, time = 0, els = [], xs = [], acc = 0, xacc = 0;
const dragG = dragger($('graphs'));

// 세기(상대값). 연속 스펙트럼은 꼭대기가 HC가 되게 맞추고 봉우리는 가우스 꼴로 더한다.
function intensity(l) {
  const a = lm(), peak = continuum(1.5 * a, a);   // (λ/λ_min − 1)/λ²는 λ = 1.5 λ_min에서 가장 크다
  const g = (c, hgt) => hgt * Math.exp(-((l - c) ** 2) / (2 * SIG * SIG));
  return HC * continuum(l, a) / peak + g(tg().Ka, HA) + g(tg().Kb, HB);
}

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.8 * w) / 330, 0.85, 1.5), q = Math.sqrt(K), fs = 15 * q;
  paints(el, `<radialGradient id="tubeglass40" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="1" stop-color="#bcd3e0" stop-opacity="0.75"/></radialGradient>
    <linearGradient id="cu40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7a47a"/><stop offset="1" stop-color="#9c5634"/></linearGradient>
    <linearGradient id="mo40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3c7cc"/><stop offset="1" stop-color="#6d737a"/></linearGradient>
    <linearGradient id="ag40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f4f6"/><stop offset="1" stop-color="#a4abb2"/></linearGradient>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg40)' });
  reads();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const rbt = rb.bottom - box.top;
  // 관. 가운데 높이 yc, 왼쪽 음극 cx0, 오른쪽 표적 면 cx1
  const yc = clamp(rbt + 0.32 * (h - rbt), rbt + 60 * q, h - 150 * q), tw = Math.min(w - 130 * q, 520 * q), tx0 = (w - tw) / 2 - 10 * q, th = 110 * q;
  const cx0 = tx0 + 70 * q, cx1 = tx0 + tw - 110 * q;
  S = { k, el, set: k.set, q, fs, w, h, yc, cx0, cx1, th };
  el('rect', { x: tx0, y: yc - th / 2, width: tw, height: th, rx: th / 2, fill: 'url(#tubeglass40)', stroke: '#7d93a3', 'stroke-width': 2 });
  // 음극. 금속 컵과 달궈진 필라멘트
  el('rect', { x: tx0 - 26 * q, y: yc - 9 * q, width: 40 * q, height: 18 * q, fill: 'url(#steelv40)', stroke: '#4f5861' });
  el('path', { d: `M${cx0 - 22 * q},${yc - 26 * q} L${cx0},${yc - 26 * q} L${cx0},${yc - 8 * q} M${cx0 - 22 * q},${yc + 26 * q} L${cx0},${yc + 26 * q} L${cx0},${yc + 8 * q}`, fill: 'none', stroke: '#4f5861', 'stroke-width': 4 * q });
  el('path', { d: `M${cx0 - 26 * q},${yc} ` + Array.from({ length: 5 }, (_, i) => `l${2 * q},${(i % 2 ? 8 : -8) * q}`).join(' '), fill: 'none', stroke: '#ff9a3c', 'stroke-width': 2.5 });
  el('circle', { cx: cx0 - 20 * q, cy: yc, r: 16 * q, fill: 'url(#glow40)', opacity: 0.6 });
  // 양극(표적). 비스듬히 깎은 면이 전자를 맞는다.
  S.anode = el('path', { d: `M${cx1},${yc - 24 * q} L${cx1 + 28 * q},${yc - 24 * q} L${tx0 + tw + 30 * q},${yc - 24 * q} L${tx0 + tw + 30 * q},${yc + 16 * q} L${cx1 + 36 * q},${yc + 16 * q} Z`, stroke: '#3b2a1e', 'stroke-width': 1.5 });
  S.tlab = halo(el('text', { x: cx1 + 30 * q, y: yc - th / 2 - 10 * q, 'text-anchor': 'middle', 'font-size': fs }));
  // X선 창
  el('rect', { x: cx1 - 20 * q, y: yc + th / 2 - 4 * q, width: 70 * q, height: 8 * q, rx: 3, fill: '#d8ecf4', stroke: '#4f7f93' });
  // 고전압 전원과 도선
  const py = Math.min(h - 40 * q, yc + th / 2 + 110 * q), pw = 180 * q, px = (cx0 + cx1) / 2 - pw / 2;
  el('path', { d: `M${tx0 - 26 * q},${yc} L${tx0 - 40 * q},${yc} L${tx0 - 40 * q},${py} L${px},${py}`, fill: 'none', stroke: COLOR.ink, 'stroke-width': 2 });
  el('path', { d: `M${tx0 + tw + 30 * q},${yc - 4 * q} L${tx0 + tw + 46 * q},${yc - 4 * q} L${tx0 + tw + 46 * q},${py} L${px + pw},${py}`, fill: 'none', stroke: COLOR.ink, 'stroke-width': 2 });
  el('rect', { x: px, y: py - 24 * q, width: pw, height: 48 * q, rx: 6 * q, fill: 'url(#steelv40)', stroke: '#4f5861', 'stroke-width': 1.5 });
  el('text', { x: px + 14 * q, y: py + 7 * q, 'font-size': 20 * q, 'font-weight': 700 }).textContent = '−';
  el('text', { x: px + pw - 14 * q, y: py + 7 * q, 'text-anchor': 'end', 'font-size': 20 * q, 'font-weight': 700 }).textContent = '+';
  S.vlab = el('text', { x: px + pw / 2, y: py + 6 * q, 'text-anchor': 'middle', 'font-size': fs });
  S.parts = el('g');
  build(); draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, K = clamp(Math.min(w, h) / 420, 1, 1.3);
  G = { k, el, K };
  const P = plotFrame(k, { x: 0, y: 0, w, h, xr: [0, XMAX], yr: [0, 1.12], K, yticks: [], xticks: [0, 30, 60, 90, 120, 150, 180],
    xname: `${it('λ')} (pm)`, yname: '세기 (상대값)' });
  G.P = P;
  G.fill = el('path', { fill: '#56B4E9', 'fill-opacity': 0.35, stroke: 'none' }, P.g);
  G.curve = el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, P.g);
  G.cut = el('line', { y1: P.T, y2: P.B, stroke: RED, 'stroke-width': 2.2, 'stroke-dasharray': '6 4' }, P.g);
  G.grab = el('rect', { y: P.T, height: P.B - P.T, width: 18, fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: ew-resize' });
  P.frame();
  const lab = () => halo(el('text', { 'font-size': 17 * K, 'text-anchor': 'middle' }));
  G.lc = lab(); G.la = lab(); G.lb = lab();
  dragG(G.grab, X => { const l = clamp(P.vx(X), 1, XMAX); setSlider($('K0'), lambdaMin(1) * 1e12 / l); });
  build(); draw();
});

// 표적과 K_0에 따라 바뀌는 것.
function build() {
  if (S) {
    S.anode.setAttribute('fill', `url(#${$('target').value.toLowerCase()}40)`);
    S.tlab.textContent = `${tg().name} 표적`;
    S.vlab.innerHTML = `${it('V')} = ${K0()} kV`;
  }
  if (G) {
    const { P, K } = G, pts = [];
    for (let i = 0; i <= 900; i++) { const l = XMAX * i / 900; pts.push([P.gx(l), P.gy(intensity(l))]); }
    const d = 'M' + pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' L');
    G.curve.setAttribute('d', d);
    G.fill.setAttribute('d', `${d} L${P.gx(XMAX)},${P.gy(0)} L${P.gx(0)},${P.gy(0)} Z`);
    const xc = P.gx(lm());
    G.k.set(G.cut, { x1: xc, x2: xc }); G.k.set(G.grab, { x: xc - 9 });
    // 이름. λ_min은 선 위쪽, K_β와 K_α는 봉우리 위. 봉우리 두 이름이 가까우면(구리 아닌 표적에서 8 pm 남짓) 가로로 비켜 단다.
    G.lc.innerHTML = `<tspan fill="${RED}">${it('λ')}${sb('min')}</tspan>`;
    G.k.set(G.lc, { x: xc + 26 * K, y: P.gy(1.02) });
    const xa = P.gx(tg().Ka), xb = P.gx(tg().Kb), sep = xa - xb, need = 44 * K, off = sep < need ? (need - sep) / 2 : 0;
    G.la.innerHTML = `${it('K')}${sb('α')}`; G.lb.innerHTML = `${it('K')}${sb('β')}`;
    G.k.set(G.la, { x: xa + off, y: P.gy(intensity(tg().Ka)) - 8 * K });
    G.k.set(G.lb, { x: xb - off, y: P.gy(intensity(tg().Kb)) - 8 * K });
    // λ_min 이름이 K_β 이름과 겹치면 선 왼쪽으로 옮긴다.
    if (Math.abs(xc + 26 * K - (xb - off)) < 50 * K && P.gy(1.02) > P.gy(intensity(tg().Kb)) - 30 * K) G.k.set(G.lc, { x: xc - 26 * K });
  }
  reads();
}

function draw() {
  if (!S) return;
  const { el, q, yc, cx0, cx1, th } = S;
  S.parts.replaceChildren();
  for (const e of els) {
    const x = cx0 + (cx1 + 8 * q - cx0) * e.s;
    el('circle', { cx: x, cy: yc + e.dy * (1 - e.s), r: 4.5 * q, fill: '#56B4E9', stroke: COLOR.ink, 'stroke-width': 1 }, S.parts);
  }
  for (const p of xs) {
    const x = cx1 + 8 * q + p.dx * p.s, y = yc + 4 * q + p.s * (th / 2 + 90 * q);
    el('path', { d: wavePath(40 * q, 9 * q, 5 * q, -p.s * 20), transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(Math.atan2(th / 2 + 90 * q, p.dx) * 180 / Math.PI).toFixed(1)})`,
      fill: 'none', stroke: ORANGE, 'stroke-width': 2.4 * q, 'stroke-linecap': 'round', opacity: (1 - Math.max(0, p.s - 0.75) * 4).toFixed(2) }, S.parts);
  }
}

function reads() {
  $('lmval').innerHTML = tex(`\\textcolor{#840025}{\\lambda_{\\text{min}} = ${sig(lm())}\\ \\mathrm{pm}}`);
  $('kaval').innerHTML = tex(`K_\\alpha\\ \\lambda = ${sig(tg().Ka)}\\ \\mathrm{pm}`);
  $('kbval').innerHTML = tex(`K_\\beta\\ \\lambda = ${sig(tg().Kb)}\\ \\mathrm{pm}`);
  $('K0val').innerHTML = tex(`${K0()}\\ \\mathrm{keV}`);
}

clock({
  step(dt) {
    time += dt;
    // 전자는 빠르기가 √K_0에 비례해 관을 건넌다. X선은 전자가 닿을 때 생긴다.
    const v = 0.9 * Math.sqrt(K0() / 35);
    acc += dt * 14; while (acc >= 1) { els.push({ s: 0, dy: (Math.random() - 0.5) * 14 * S.q }); acc -= 1; }
    for (const e of els) { e.s += v * dt; if (e.s >= 1) { e.gone = true; xacc += 0.6; } }
    els = els.filter(e => !e.gone);
    while (xacc >= 1) { xs.push({ s: 0, dx: (Math.random() - 0.5) * 140 * S.q }); xacc -= 1; }
    for (const p of xs) p.s += 1.1 * dt;
    xs = xs.filter(p => p.s < 1);
    draw();
    return true;
  },
  reset() { els = []; xs = []; acc = 0; xacc = 0; time = 0; draw(); },
});
$('K0').addEventListener('input', build);
$('target').addEventListener('change', build);
