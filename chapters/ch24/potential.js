// 24장 "전기 퍼텐셜" 시뮬레이션. 간격 d = 5.00 cm인 평행한 두 금속판 사이에 퍼텐셜 차 ΔV를 건다. 왼쪽 판이 ΔV, 오른쪽 판이 0 V이고
// 그 사이 전기장은 균일하다(E = ΔV/d, 오른쪽). 판 사이 아래쪽에 퍼텐셜 눈금과 같은 간격의 등퍼텐셜면(점선)을 그린다.
// 재생(놓기)을 누르면 멈춰 있던 양성자는 왼쪽 판(퍼텐셜 높은 쪽)에서 오른쪽으로, 전자는 오른쪽 판(낮은 쪽)에서 왼쪽으로 가속된다.
// 읽기는 입자 자리의 V(빨간 식), U = qV (24.1.3), K이고 에너지는 eV다. 오른쪽 막대는 K와 U, 점선은 K + U(처음 값 그대로)다.
// 입자가 맞은편 판에 닿으면 멈춘다. 그동안 ΔK = −qΔV (24.1.9). 화면 시간 3 s(1×)에 판 사이를 다 지나게 시간을 늦춰 보인다.
// 그래프는 같은 시간축의 U-t, K-t이고 시간 단위는 걸리는 시간에 따라 ns 또는 μs다.
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, span, qty } from '../../core/simshell.js';
import { E_CH, EV, MP, ME, release } from './epot.js';
import { C, num, numSvg, paints, ball, sym, tGraphs } from './scene.js';

const $ = id => document.getElementById(id);
const D = 0.05;
const dV = () => Number($('dV').value), kind = () => $('kind').value;
const part = () => (kind() === 'p' ? { q: E_CH, m: MP } : { q: -E_CH, m: ME });
let S = null, G = null, mot = null, t = 0, hist = [], unit = { s: 1e-9, name: 'ns' };

function setup() {
  const p = part();
  mot = release(p.q, p.m, dV(), D);
  unit = Number.isFinite(mot.T) && mot.T >= 1e-6 ? { s: 1e-6, name: 'μs' } : { s: 1e-9, name: 'ns' };
}
const endT = () => (Number.isFinite(mot.T) ? mot.T : 0);
const tEnd = () => (Number.isFinite(mot.T) ? niceUp(mot.T / unit.s) : 10);
function niceUp(v) { const e = 10 ** Math.floor(Math.log10(v)), m = v / e; return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e; }

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  el('defs', {}).innerHTML = `<linearGradient id="metal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d969f"/><stop offset="0.45" stop-color="#e5e9ed"/><stop offset="1" stop-color="#7b848d"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  const ro = $('ro').getBoundingClientRect(), box = $('scene').getBoundingClientRect(), roB = ro.bottom - box.top;
  const K = Math.max(1, Math.min(1.4, h / 420)), barW = 150 * K;
  const x0 = 40 * K, x1 = w - barW - 50 * K, top = roB + 46 * K, bot = h - 56 * K;
  S = { k, el, set: k.set, w, h, K, top, bot, PL: x0 + 18 * K, PR: x1 - 18 * K, bx: x1 + 30 * K, barW, dyn: el('g'), lab: el('g'), bars: el('g') };
  S.X = x => S.PL + (S.PR - S.PL) * x / D;
  S.V = bigArrow(k, C.A, { bw: 6 * K, hl: 15 * K, hw: 18 * K });
  S.lv = sym(el, C.A, 'v', '', 20 * K, undefined, { vec: true });
  draw();
}
function buildGraph(k) {
  G = tGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, panels: [
    { key: 'U', name: qty('U', 'eV'), color: '#CC79A7' },
    { key: 'K', name: qty('K', 'eV'), color: C.A },
  ] });
  ranges(); draw();
}
function ranges() {
  if (!G) return;
  const a = mot.at(0).U / EV, b = mot.at(endT()).U / EV;
  G.range('U', ...span(Math.min(a, b, 0), Math.max(a, b, 0), 10));
  G.range('K', ...span(0, Math.max(dV(), 0), 10));
  G.time(tEnd(), qty('t', unit.name));
}

function drawStatic() {
  const { el, K, top, bot, PL, PR } = S, g = S.dyn, mid = (top + bot) / 2, v0 = dV();
  g.replaceChildren();
  // 판 사이 등퍼텐셜면과 눈금(5등분)
  for (let i = 0; i <= 4; i++) {
    const X = PL + (PR - PL) * i / 4;
    if (i > 0 && i < 4) el('line', { x1: X, y1: top, x2: X, y2: bot, stroke: '#000000', 'stroke-opacity': 0.45, 'stroke-width': 1.2, 'stroke-dasharray': '6 5' }, g);
    el('line', { x1: X, y1: bot + 8 * K, x2: X, y2: bot + 16 * K, stroke: '#000000', 'stroke-width': 1.4 }, g);
    const t = el('text', { x: X, y: bot + 34 * K, 'text-anchor': 'middle', 'font-size': 14 * K, fill: '#1a1a1a' }, g);
    t.innerHTML = numSvg(v0 * (1 - i / 4));
  }
  el('line', { x1: PL, y1: bot + 12 * K, x2: PR, y2: bot + 12 * K, stroke: '#000000', 'stroke-width': 1.4 }, g);
  el('text', { x: PR + 16 * K, y: bot + 34 * K, 'font-size': 15 * K, fill: '#1a1a1a' }, g).innerHTML = qty('V', 'V');
  // 판 간격 d
  const yd = top - 26 * K;
  el('path', { d: `M${PL},${yd - 6 * K} L${PL},${yd + 6 * K} M${PR},${yd - 6 * K} L${PR},${yd + 6 * K} M${PL},${yd} L${PR},${yd}`, stroke: '#000000', 'stroke-width': 1.3 }, g);
  el('text', { x: PR - 8 * K, y: yd - 6 * K, 'text-anchor': 'end', 'font-size': 15 * K, fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, g).innerHTML =
    '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">d</tspan> = 5.00 cm';
  // 전기력선(오른쪽)
  if (v0 > 0) for (let i = 0; i < 5; i++) {
    const Y = top + (bot - top) * (i + 0.5) / 5;
    if (Math.abs(Y - mid) < 4) continue;
    el('line', { x1: PL + 4, y1: Y, x2: PR - 4, y2: Y, stroke: C.E, 'stroke-width': 2 }, g);
    const Xa = (PL + PR) / 2 + 8 * K, s = 8 * K;
    el('path', { d: `M${Xa - s},${Y - s * 0.6} L${Xa},${Y} L${Xa - s},${Y + s * 0.6} Z`, fill: C.E }, g);
  }
  if (v0 > 0) { const le = sym(el, C.E, 'E', '', 22 * K, g, { vec: true }); S.set(le, { x: (PL + PR) / 2 + 10 * K, y: top + (bot - top) * 0.1 - 6 * K }); }
  // 금속판과 표면 전하
  for (const [X, sg] of [[PL, 1], [PR, -1]]) {
    el('rect', { x: X - (sg > 0 ? 14 : 0) * K, y: top - 14 * K, width: 14 * K, height: bot - top + 28 * K, rx: 2, fill: 'url(#metal)', stroke: '#000000', 'stroke-width': 1.5 }, g);
    if (v0 > 0) for (let i = 0; i < 7; i++) {
      const Y = top + (bot - top) * (i + 0.5) / 7, cx = X + (sg > 0 ? 7 : -7) * K, s = 4 * K;
      el('path', { d: `M${cx - s},${Y} L${cx + s},${Y}` + (sg > 0 ? ` M${cx},${Y - s} L${cx},${Y + s}` : ''), stroke: '#000000', 'stroke-width': 2 }, g);
    }
  }
}

function drawBars(st) {
  const { el, K, top, bot, bx, barW } = S, g = S.bars;
  g.replaceChildren();
  const lo = Math.min(0, mot.at(0).U / EV, mot.at(endT()).U / EV), hi = Math.max(dV(), 1);
  const span0 = Math.max(hi - lo, 1), Y = v => bot - (bot - top) * (v - lo) / span0;
  const Kv = st.K / EV, Uv = st.U / EV, bw = barW / 3.2;
  el('line', { x1: bx - 8, y1: Y(0), x2: bx + barW, y2: Y(0), stroke: '#000000', 'stroke-width': 1.4 }, g);
  const bar = (i, v, fill, name) => {
    const X = bx + 8 + i * (bw + bw * 0.8), y0 = Y(Math.max(0, v)), y1 = Y(Math.min(0, v));
    if (Math.abs(y1 - y0) > 0.5) el('rect', { x: X, y: y0, width: bw, height: y1 - y0, fill, stroke: '#000000', 'stroke-width': 1.2 }, g);
    const t = el('text', { x: X + bw / 2, y: Math.max(Y(lo), Y(0)) + 24 * K, 'text-anchor': 'middle', 'font-size': 20 * K, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'font-weight': 700, fill: '#1a1a1a' }, g);
    t.textContent = name;
  };
  bar(0, Kv, C.A, 'K'); bar(1, Uv, '#CC79A7', 'U');
  const tot = (mot.at(0).K + mot.at(0).U) / EV;
  el('line', { x1: bx - 8, y1: Y(tot), x2: bx + barW, y2: Y(tot), stroke: '#000000', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }, g);
  const tl = el('text', { x: bx + barW, y: Y(tot) - 8, 'text-anchor': 'end', 'font-size': 14 * K, fill: '#1a1a1a' }, g);
  tl.innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">K</tspan> + <tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">U</tspan>';
  // 0 이름: 0 선과 K + U 선이 가까우면 생략
  if (Math.abs(Y(tot) - Y(0)) > 18) el('text', { x: bx - 12, y: Y(0) + 5, 'text-anchor': 'end', 'font-size': 13 * K, fill: '#555555' }, g).textContent = '0';
}

function draw() {
  if (!S || !mot) return;
  if (!S.drawn) { drawStatic(); S.drawn = true; }
  const st = mot.at(t), { K } = S, mid = (S.top + S.bot) / 2, X = S.X(st.x), p = part();
  S.lab.replaceChildren();
  const b = ball(S.el, S.lab, 14 * K, p.q);
  S.set(b, { transform: `translate(${X.toFixed(1)},${mid.toFixed(1)})` });
  const vmax = Number.isFinite(mot.T) ? Math.abs(mot.a * mot.T) : 1, len = 90 * K * st.v / (vmax || 1);
  S.V.set(X, mid - 30 * K, X + len, mid - 30 * K);
  if (Math.abs(len) < 1) S.V.g.removeAttribute('points');   // 숨긴 화살표에 지난 모양을 남기지 않는다
  S.lab.appendChild(S.V.g);
  S.lab.appendChild(S.lv);
  S.set(S.lv, { x: X + len + (len >= 0 ? 16 : -16) * K, y: mid - 24 * K });
  S.lv.style.display = Math.abs(len) < 4 ? 'none' : '';
  drawBars(st);
  if (G) G.draw({ U: hist.map(h => [h.t / unit.s, h.U]), K: hist.map(h => [h.t / unit.s, h.K]) }, t / unit.s);
  $('ro').innerHTML = [`\\textcolor{#840025}{V = ${num(st.V)}\\ \\mathrm{V}}`, `U = qV = ${num(st.U / EV)}\\ \\mathrm{eV}`, `K = ${num(st.K / EV)}\\ \\mathrm{eV}`]
    .map(s => `<div class="read">${tex(s)}</div>`).join('');
  $('tval').innerHTML = tex(`t = ${num(t / unit.s)}\\ \\text{${unit.name}}`);
  $('dVval').innerHTML = tex(`${dV()}\\ \\mathrm{V}`);
  $('mval').innerHTML = tex(`m = ${kind() === 'p' ? '1.67\\times10^{-27}' : '9.11\\times10^{-31}'}\\ \\mathrm{kg}`);
}

function reset() {
  setup(); t = 0;
  const s0 = mot.at(0); hist = [{ t: 0, U: s0.U / EV, K: s0.K / EV }];
  if (S) S.drawn = false;
  ranges(); draw();
}
const ck = clock({
  step(dt) {
    if (!Number.isFinite(mot.T)) return false;
    t = Math.min(mot.T, t + dt * mot.T / 3);
    const s = mot.at(t); hist.push({ t, U: s.U / EV, K: s.K / EV });
    draw();
    return t < mot.T;
  },
  reset,
  ended: () => !Number.isFinite(mot.T) || t >= mot.T,
});
$('dV').addEventListener('input', () => { ck.stop(); reset(); });
$('kind').addEventListener('change', () => { ck.stop(); reset(); });
reset();
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
