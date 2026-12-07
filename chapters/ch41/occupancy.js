// 41장 "점유 확률" 시뮬레이션. 구리(E_F = 7.0 eV)의 E_F 근처 6.0–8.0 eV 에너지 준위를 0.1 eV마다 그리고
// 준위마다 전자가 찬 정도 P(E) (41.1.6)만큼 왼쪽부터 칠한다(음전하 채움색). 구리 덩어리에 꽂은 온도계의 액체 끝을 끌어 T를,
// 준위 사다리 위의 주황 선(고른 에너지 E)이나 오른쪽 그래프의 점을 끌어 E를 바꾼다.
// 사다리 오른쪽 괄호는 E_F에서 E_F + kT까지의 폭이다. 오른쪽 그래프는 0 K 계단(회색 점선)과 지금 온도의 P(E) 곡선이다.
// T의 범위 0–1350 K는 구리가 고체인 온도(녹는점 1358 K)다.
import { COLOR, tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { occupancy, K_B } from './solids.js';
import { dragger, setSlider, plotFrame, sub, halo, sym, clamp, it, texNum, SERIF } from './scenery.js';

const EF = 7.0, E0 = 6, E1 = 8, TMAX = 1350, ORANGE = COLOR.b;
const $ = id => document.getElementById(id);
const T = () => Number($('T').value), E = () => Number($('E').value);
const drag = { scene: dragger($('scene')), graphs: dragger($('graphs')) };
let S = null, G = null;

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.8 * w) / 300, 0.8, 1.6), q = Math.sqrt(K);
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="cu" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9a77a"/><stop offset="0.45" stop-color="#c8743f"/><stop offset="1" stop-color="#8f4a22"/></linearGradient>
    <linearGradient id="cutop" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3c3a0"/><stop offset="1" stop-color="#d48a58"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dfe6ec"/><stop offset="0.4" stop-color="#ffffff"/><stop offset="1" stop-color="#c9d2da"/></linearGradient>
    <linearGradient id="liq" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b3261e"/><stop offset="0.5" stop-color="#e4574b"/><stop offset="1" stop-color="#a01f18"/></linearGradient>
    <linearGradient id="lev" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#eef1f4"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight, cardR = card.offsetLeft + card.offsetWidth;

  // 준위 사다리. 읽기 카드와 가로로 겹치면 카드 아래에서 시작한다.
  const Wl = clamp(0.3 * w, 110, 230), xr = w - 110 * q, xl = xr - Wl, xa = xl - 14 * q;
  const top = (xa - 40 * q < cardR ? cardB : 0) + 40 * q, bot = h - 28 * q;
  const ey = v => bot - (bot - top) * (v - E0) / (E1 - E0);
  el('line', { x1: xa, y1: bot + 6, x2: xa, y2: top - 18 * q, stroke: COLOR.ink, 'stroke-width': 1.5 });
  for (let v = E0; v <= E1 + 1e-9; v += 0.5) {
    el('line', { x1: xa - 6, y1: ey(v), x2: xa, y2: ey(v), stroke: COLOR.ink, 'stroke-width': 1.5 });
    el('text', { x: xa - 10, y: ey(v) + 5 * q, 'text-anchor': 'end', 'font-size': 14 * q, fill: '#444444' }).textContent = v.toFixed(1);
  }
  el('text', { x: xa, y: top - 26 * q, 'text-anchor': 'middle', 'font-size': 16 * q }).innerHTML = `${it('E')} (eV)`;
  const sp = (bot - top) / 20, lh = Math.max(3, 0.58 * sp), levels = [];
  for (let i = 0; i <= 20; i++) {
    const v = E0 + 0.1 * i, y = ey(v) - lh / 2;
    el('rect', { x: xl, y, width: Wl, height: lh, rx: Math.min(3, lh / 2), fill: 'url(#lev)', stroke: '#6b7480', 'stroke-width': 1 });
    levels.push({ v, fill: el('rect', { x: xl, y, height: lh, rx: Math.min(3, lh / 2), fill: '#56B4E9', stroke: '#000000', 'stroke-width': 1 }) });
  }
  // E_F 점선과 이름
  el('line', { x1: xa, y1: ey(EF), x2: xr + 22 * q, y2: ey(EF), stroke: '#555555', 'stroke-width': 1.4, 'stroke-dasharray': '6 4' });
  const efLab = halo(sym(el, sub('E', '<tspan font-style="normal">F</tspan>'), { x: xr + 28 * q, 'font-size': 19 * q, fill: COLOR.ink }));
  // kT 괄호(E_F에서 위로 kT)
  const xb = xr + 74 * q;
  const br = el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.6 });
  const brLab = halo(el('text', { x: xb + 8 * q, 'font-size': 17 * q, 'font-family': SERIF, 'font-style': 'italic' }));
  brLab.textContent = 'kT';
  // 고른 에너지 E 선과 손잡이
  const eLine = el('line', { x1: xa, x2: xr + 12 * q, stroke: ORANGE, 'stroke-width': 3 });
  const eLab = halo(sym(el, 'E', { x: xr + 26 * q, 'font-size': 20 * q, 'font-weight': 700, fill: ORANGE }));
  const eGrip = el('circle', { cx: xr + 12 * q, r: 8 * q, fill: '#ffffff', stroke: ORANGE, 'stroke-width': 3, style: 'cursor: ns-resize' });
  drag.scene(eGrip, (X, Y) => setSlider($('E'), E0 + (E1 - E0) * (bot - Y) / (bot - top)));
  drag.scene(eLine, (X, Y) => setSlider($('E'), E0 + (E1 - E0) * (bot - Y) / (bot - top)));
  eLine.style.cursor = 'ns-resize';

  // 구리 덩어리(앞면과 윗면)와 꽂은 온도계
  const bw = clamp(xa - 70 * q - 24, 90, 210), bh = clamp(0.2 * h, 60, 120), bx = 24, by = h - 18 - bh, d = 16 * q;
  el('path', { d: `M${bx},${by} L${bx + d},${by - d} L${bx + bw + d},${by - d} L${bx + bw},${by} Z`, fill: 'url(#cutop)', stroke: '#6b3415', 'stroke-width': 1.2 });
  el('path', { d: `M${bx + bw},${by} L${bx + bw + d},${by - d} L${bx + bw + d},${by + bh - d} L${bx + bw},${by + bh} Z`, fill: '#7a3d1b', stroke: '#6b3415', 'stroke-width': 1.2 });
  el('rect', { x: bx, y: by, width: bw, height: bh, fill: 'url(#cu)', stroke: '#6b3415', 'stroke-width': 1.2 });
  const cuLab = halo(el('text', { x: bx + bw / 2, y: by + bh - 14 * q, 'text-anchor': 'middle', 'font-size': 15 * q, 'font-weight': 700, fill: '#3a1a08' }), 3);
  cuLab.setAttribute('stroke', '#f1c6a6'); cuLab.textContent = '구리 (copper)';
  const tx = bx + 0.38 * bw, tw = 12 * q, bulb = 11 * q, ty0 = by + 0.35 * bh, ty1 = (cardR > tx - 30 ? cardB : 0) + 34 * q;
  const tTop = ty1, tBot = by - d / 2 - 6;   // 눈금 구간(0 K ~ 1350 K)
  const tyOf = v => tBot - (tBot - tTop) * v / TMAX;
  el('rect', { x: tx - tw / 2, y: ty1 - 12 * q, width: tw, height: ty0 - ty1 + 12 * q, rx: tw / 2, fill: 'url(#glass)', stroke: '#6b7480', 'stroke-width': 1.2 });
  el('circle', { cx: tx, cy: ty0, r: bulb, fill: 'url(#liq)', stroke: '#6b1510', 'stroke-width': 1.2 });
  const liq = el('rect', { x: tx - tw / 2 + 3, width: tw - 6, fill: 'url(#liq)' });
  for (let v = 0; v <= TMAX; v += 250) {
    const y = tyOf(v), major = v % 500 === 0;
    el('line', { x1: tx + tw / 2, y1: y, x2: tx + tw / 2 + (major ? 9 : 5) * q, y2: y, stroke: COLOR.ink, 'stroke-width': 1.2 });
    if (major) el('text', { x: tx + tw / 2 + 13 * q, y: y + 5 * q, 'font-size': 13 * q, fill: '#444444' }).textContent = String(v);
  }
  el('text', { x: tx - tw / 2 - 6 * q, y: tTop + 5 * q, 'text-anchor': 'end', 'font-size': 15 * q }).innerHTML = `${it('T')} (K)`;
  const tGrip = el('circle', { cx: tx, r: 8 * q, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5, style: 'cursor: ns-resize' });
  drag.scene(tGrip, (X, Y) => setSlider($('T'), TMAX * (tBot - Y) / (tBot - tTop)));
  S = { el, q, ey, xb, xl, xr, Wl, levels, efLab, br, brLab, eLine, eLab, eGrip, liq, tGrip, tyOf, ty0 };
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.35);
  const ph = Math.min(h, 0.95 * w);
  const P = plotFrame(k, { x: 0, y: (h - ph) / 2, w, h: ph, xr: [E0, E1], yr: [0, 1.1], K: Kg, xticks: [6, 6.5, 7, 7.5, 8], yticks: [0, 0.5, 1],
    xfmt: v => v.toFixed(1), yfmt: v => (v === 0.5 ? '0.5' : String(v)), xname: `${it('E')} (eV)`, yname: `${it('P')}(${it('E')})` });
  for (const v of [0.5, 1]) el('line', { x1: P.L, x2: P.R, y1: P.gy(v), y2: P.gy(v), stroke: COLOR.grid }, P.g);
  el('line', { x1: P.gx(EF), x2: P.gx(EF), y1: P.T, y2: P.B, stroke: '#555555', 'stroke-width': 1.3, 'stroke-dasharray': '6 4' }, P.g);
  el('polyline', { points: `${P.gx(E0)},${P.gy(1)} ${P.gx(EF)},${P.gy(1)} ${P.gx(EF)},${P.gy(0)} ${P.gx(E1)},${P.gy(0)}`, fill: 'none', stroke: '#9a9a9a', 'stroke-width': 2, 'stroke-dasharray': '5 4' }, P.g);
  const curve = el('polyline', { fill: 'none', stroke: COLOR.a, 'stroke-width': 3, 'stroke-linejoin': 'round' }, P.g);
  const eLine = el('line', { y1: P.T, y2: P.B, stroke: ORANGE, 'stroke-width': 2 }, P.g);
  const hLine = el('line', { x1: P.L, stroke: COLOR.c, 'stroke-width': 1.4, 'stroke-dasharray': '4 3' }, P.g);
  P.frame();
  const efLab = halo(sym(el, sub('E', '<tspan font-style="normal">F</tspan>'), { y: P.T + 22 * Kg, 'font-size': 18 * Kg, fill: COLOR.ink }));
  const dot = el('circle', { r: 8 * Kg, fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 2.5, style: 'cursor: ew-resize' });
  drag.graphs(dot, X => setSlider($('E'), P.vx(X)));
  G = { P, curve, eLine, hLine, dot, efLab };
  draw();
});

function draw() {
  const t = T(), e = E(), p = occupancy(e, EF, t), kT = K_B * t;
  if (S) {
    const s = S;
    for (const L of s.levels) L.fill.setAttribute('width', (s.Wl * occupancy(L.v, EF, t)).toFixed(1));
    const yF = s.ey(EF), yE = s.ey(e);
    for (const a of [s.eLine]) { a.setAttribute('y1', yE.toFixed(1)); a.setAttribute('y2', yE.toFixed(1)); }
    s.eGrip.setAttribute('cy', yE.toFixed(1)); s.eLab.setAttribute('y', (yE + 7 * s.q).toFixed(1));
    // E_F 이름은 E 선과 가까우면 E 선의 반대쪽으로 비킨다.
    const near = Math.abs(yE - yF) < 20 * s.q;
    s.efLab.setAttribute('y', (near ? yE + 7 * s.q + (yE < yF ? 26 : -26) * s.q : yF + 6 * s.q).toFixed(1));
    const yk = s.ey(EF + kT), show = yF - yk >= 3;
    s.br.style.display = s.brLab.style.display = show ? '' : 'none';
    s.br.setAttribute('d', `M${s.xb - 6 * s.q},${yF.toFixed(1)} H${s.xb} V${yk.toFixed(1)} H${s.xb - 6 * s.q}`);
    s.brLab.setAttribute('y', ((yF + yk) / 2 + 6 * s.q).toFixed(1));
    const yl = s.tyOf(t);
    s.liq.setAttribute('y', yl.toFixed(1)); s.liq.setAttribute('height', (s.ty0 - yl).toFixed(1));
    s.tGrip.setAttribute('cy', yl.toFixed(1));
  }
  if (G) {
    const { P } = G, pts = [];
    for (let i = 0; i <= 400; i++) { const v = E0 + (E1 - E0) * i / 400; pts.push(`${P.gx(v).toFixed(1)},${P.gy(occupancy(v, EF, t)).toFixed(1)}`); }
    G.curve.setAttribute('points', pts.join(' '));
    const X = P.gx(e), Y = P.gy(p);
    for (const [a, v] of [['x1', X], ['x2', X]]) G.eLine.setAttribute(a, v.toFixed(1));
    G.hLine.setAttribute('x2', X.toFixed(1)); G.hLine.setAttribute('y1', Y.toFixed(1)); G.hLine.setAttribute('y2', Y.toFixed(1));
    // E_F 이름은 E 선의 반대쪽에 단다.
    const right = e < EF; G.efLab.setAttribute('x', (P.gx(EF) + (right ? 6 : -6)).toFixed(1)); G.efLab.setAttribute('text-anchor', right ? 'start' : 'end');
    G.dot.setAttribute('cx', X.toFixed(1)); G.dot.setAttribute('cy', Y.toFixed(1));
  }
  $('ktval').innerHTML = tex(`kT = ${texNum(kT)}\\ \\mathrm{eV}`);
  $('dEval').innerHTML = tex(`E - E_{\\text{F}} = ${texNum(+(e - EF).toFixed(2))}\\ \\mathrm{eV}`);
  $('pval').innerHTML = tex(`\\textcolor{#840025}{P(E) = ${texNum(p)}}`);
  $('Tval').innerHTML = tex(`${t}\\ \\mathrm{K}`);
  $('Eval').innerHTML = tex(`${e.toFixed(2)}\\ \\mathrm{eV}`);
}
for (const id of ['T', 'E']) $(id).addEventListener('input', draw);
draw();
