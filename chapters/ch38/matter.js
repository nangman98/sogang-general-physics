// 38장 "물질파" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 38.3.4, 38.5.1처럼 전자총에서 운동 에너지 K인 전자를 하나씩 이중 슬릿으로 쏜다.
// 전자는 느리므로 p = √(2mK)이고 드브로이 파장은 λ = h/p (38.5.1)다. 슬릿 간격 d = 1.00 μm, 화면 거리 D = 1.00 m이다.
// 전자는 화면의 한 점에 하나씩 찍히고 위치 y에 찍힐 확률은 빛의 이중 슬릿 무늬와 같은 cos²(πdy/λD)에 비례한다(밝은 무늬 간격 λD/d, 35장).
// 화면은 |y| ≤ 1.00 mm만 보인다. 왼쪽은 옆에서 본 장치, 오른쪽은 앞에서 본 화면이다. 날아가는 전자는 초당 수가 적을 때만 하나씩 보인다.
// 오른쪽 그래프는 y를 120칸으로 나눈 칸마다 찍힌 전자 수 막대와, 같은 수의 전자가 확률대로 찍힐 때의 기댓값 곡선이다.
// K를 바꾸거나 지우기(↺)를 누르면 화면을 비운다. 20 000개가 찍히면 멈춘다.
import { momentum, deBroglie, prob } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, nice } from '../../core/simshell.js';
import { clamp, halo, it, text, plotFrame, texNum, qname, cardBox } from './scenery.js';

const d = 1e-6, D = 1, Y = 1e-3, BINS = 120, NMAX = 20000, FLY = 0.5;   // m, 보이는 화면 반폭, 칸 수, 최대 수, 비행 화면 시간(s)
const $ = id => document.getElementById(id);
const K = () => Number($('K').value), rate = () => Number($('rate').value);
let hits = [], bins = new Array(BINS).fill(0), fly = [], acc = 0, S = null, G = null, chunk = null, chunkN = 0, chunkD = '';
let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lam = () => deBroglie(momentum(K()));

function reads() {
  $('Nval').innerHTML = tex(`N = ${hits.length}`);
  $('pval').innerHTML = tex(`p = ${texNum(momentum(K()))}\\ \\mathrm{kg\\cdot m/s}`);
  $('lval').innerHTML = tex(`\\textcolor{#840025}{\\lambda = ${texNum(lam() * 1e9)}\\ \\mathrm{nm}}`);
  $('Kv').innerHTML = tex(`${K()}\\ \\mathrm{eV}`);
  $('rv').innerHTML = tex(`${rate()}\\ \\mathrm{s^{-1}}`);
}
reads();

// 확률 cos²에 따라 y(m)를 뽑는다(거부 표본).
function sample() { for (;;) { const y = (2 * rnd() - 1) * Y; if (rnd() < prob(y, lam(), d, D)) return y; } }

stage($('scene'), k => {
  const { el, w, h } = k, q = clamp(Math.min(w / 640, h / 440), 0.8, 1.35), card = cardBox($('scene'));
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="gun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfd5db"/><stop offset="0.5" stop-color="#8f99a3"/><stop offset="1" stop-color="#4f5961"/></linearGradient>
    <linearGradient id="plate" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7c8691"/><stop offset="0.5" stop-color="#d7dce1"/><stop offset="1" stop-color="#7c8691"/></linearGradient>
    <linearGradient id="phos" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1c2a22"/><stop offset="1" stop-color="#0c1410"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  // 앞에서 본 화면(오른쪽)
  // 좁은 화면에서는 읽기 카드 아래에 둔다.
  const narrow = w < 600, fx0 = narrow ? 0.5 * w : Math.max(0.5 * w, card.r + 60 * q), fx1 = w - 14 * q, fy0 = narrow ? card.b + 14 * q : 14 * q, fy1 = h - 36 * q;
  el('rect', { x: fx0 - 6 * q, y: fy0 - 6 * q, width: fx1 - fx0 + 12 * q, height: fy1 - fy0 + 12 * q, rx: 6 * q, fill: '#3b4249', stroke: '#000000', 'stroke-width': 1.2 });
  el('rect', { x: fx0, y: fy0, width: fx1 - fx0, height: fy1 - fy0, fill: 'url(#phos)' });
  const dots = el('g');
  // 화면 옆 y 눈금(mm)
  const fy = y => (fy0 + fy1) / 2 - y / Y * (fy1 - fy0) / 2;
  for (const v of [-1, -0.5, 0, 0.5, 1]) {
    el('line', { x1: fx0 - 6 * q, x2: fx0 - 12 * q, y1: fy(v * 1e-3), y2: fy(v * 1e-3), stroke: '#000000' });
    el('text', { x: fx0 - 15 * q, y: fy(v * 1e-3) + 4 * q, 'text-anchor': 'end', 'font-size': 12 * q, fill: '#555555' }).textContent = String(v).replace('-', '−');
  }
  text(el, `${it('y')} (mm)`, { x: fx0 - 15 * q, y: fy1 + 26 * q, 'text-anchor': 'end', 'font-size': 14 * q, fill: COLOR.ink });
  // 옆에서 본 장치(왼쪽 아래). 전자총, 이중 슬릿, 화면
  const sy = Math.max(card.b + 40 * q, (h + card.b) / 2 - 10 * q), gx = 14 * q, px = 0.42 * (fx0 - 30 * q), sx = fx0 - 70 * q, half = Math.min(80 * q, (h - sy) - 40 * q, sy - card.b - 20 * q);
  el('rect', { x: gx, y: sy - 16 * q, width: 52 * q, height: 32 * q, rx: 5 * q, fill: 'url(#gun)', stroke: '#000000', 'stroke-width': 1.2 });
  el('rect', { x: gx + 52 * q, y: sy - 8 * q, width: 10 * q, height: 16 * q, fill: '#6d7782', stroke: '#000000', 'stroke-width': 1 });
  const beam = { stroke: '#56B4E9', 'stroke-width': 1.2, opacity: 0.7, 'stroke-dasharray': '3 4' };
  el('line', { x1: gx + 62 * q, y1: sy, x2: px, y2: sy - 8 * q, ...beam }); el('line', { x1: gx + 62 * q, y1: sy, x2: px, y2: sy + 8 * q, ...beam });
  el('polygon', { points: `${px + 3},${sy - 8 * q} ${sx},${sy - half} ${sx},${sy + half} ${px + 3},${sy + 8 * q}`, fill: '#56B4E9', opacity: 0.12 });
  for (const [a, b] of [[sy - half - 10 * q, sy - 11 * q], [sy - 5 * q, sy + 5 * q], [sy + 11 * q, sy + half + 10 * q]]) el('rect', { x: px - 3 * q, y: a, width: 6 * q, height: b - a, fill: 'url(#plate)', stroke: '#000000', 'stroke-width': 1 });
  el('rect', { x: sx, y: sy - half - 6 * q, width: 7 * q, height: 2 * half + 12 * q, fill: '#1c2a22', stroke: '#000000', 'stroke-width': 1 });
  // d와 D
  halo(text(el, `${it('d')} = 1.00 μm`, { x: px, y: sy - half - 18 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: COLOR.ink }));
  const dy = sy + half + 24 * q;
  el('line', { x1: px, x2: sx, y1: dy, y2: dy, stroke: '#000000', 'stroke-width': 1.2, 'marker-start': 'url(#h-ink)', 'marker-end': 'url(#h-ink)' });
  halo(text(el, `${it('D')} = 1.00 m`, { x: (px + sx) / 2, y: dy + 18 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: COLOR.ink }));
  const side = el('g'), flyG = el('g');
  S = { el, w, h, q, fx0, fx1, fy0, fy1, fy, dots, sy, gx: gx + 62 * q, px, sx, half, side, flyG };
  redraw();
});

// 화면을 처음부터 다시 그린다(크기가 바뀌었을 때).
function redraw() {
  if (!S) return;
  S.dots.replaceChildren(); S.side.replaceChildren(); chunk = null;
  for (const hh of hits) dot(hh);
  graph(); draw();
}
// 점 하나. 400개마다 새 path를 연다.
function dot([u, y]) {
  if (!chunk || chunkN >= 400) { chunk = S.el('path', { stroke: '#d9ffe6', 'stroke-width': 2.8 * S.q, 'stroke-linecap': 'round', fill: 'none' }, S.dots); chunkN = 0; chunkD = ''; }
  chunkD += `M${(S.fx0 + 4 + u * (S.fx1 - S.fx0 - 8)).toFixed(1)},${S.fy(y).toFixed(1)}h0`;
  chunk.setAttribute('d', chunkD); chunkN++;
}

function draw() {
  if (!S) return;
  const { el, q } = S;
  S.flyG.replaceChildren();
  for (const e of fly) {
    const v = e.t / FLY, s1 = 0.45;   // 0–0.45 전자총에서 슬릿, 0.45–1 슬릿에서 화면
    let x, y;
    if (v < s1) { x = S.gx + (S.px - S.gx) * v / s1; y = S.sy + e.slit * 8 * q * v / s1; }
    else { const r = (v - s1) / (1 - s1); x = S.px + (S.sx - S.px) * r; y = S.sy + e.slit * 8 * q + (e.y / Y * S.half - e.slit * 8 * q) * r; }
    el('circle', { cx: x, cy: y, r: 3.2 * q, fill: '#56B4E9', stroke: '#000000', 'stroke-width': 0.8 }, S.flyG);
  }
}

stage($('graphs'), k => { G = { k }; graph(); });
function graph() {
  if (!G) return;
  G.root?.remove();
  const Gk = G.k, root = Gk.el('g'), kk = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = kk;
  G.root = root;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.3), N = hits.length;
  // 기댓값: 칸 가운데 확률 × N / (칸 확률의 합)
  const P = Array.from({ length: BINS }, (_, i) => prob(-Y + (i + 0.5) * 2 * Y / BINS, lam(), d, D)), sp = P.reduce((a, b) => a + b, 0);
  const top = nice(Math.max(5, ...bins, ...P.map(p => N * p / sp)) * 1.05, 5);
  const F = plotFrame(kk, { x: 0, y: 10, w, h: Math.min(h - 10, 0.8 * w), xr: [-1, 1], yr: [0, top], K: Kg, xticks: [-1, -0.5, 0, 0.5, 1], xname: qname('y', 'mm'), yname: '칸마다 찍힌 전자 수' });
  const bw = (F.R - F.L) / BINS;
  for (let i = 0; i < BINS; i++) if (bins[i]) el('rect', { x: F.L + i * bw + 0.5, y: F.gy(bins[i]), width: bw - 1, height: F.B - F.gy(bins[i]), fill: '#56B4E9', stroke: '#000000', 'stroke-width': 0.6 }, F.g);
  if (N) {
    const pts = Array.from({ length: 401 }, (_, i) => { const y = -Y + 2 * Y * i / 400; return `${F.gx(y * 1e3).toFixed(1)},${F.gy(N * prob(y, lam(), d, D) / sp).toFixed(1)}`; }).join(' ');
    el('polyline', { points: pts, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.2 * Kg }, F.g);
  }
  F.frame();
}

function reset() { hits = []; bins = new Array(BINS).fill(0); fly = []; acc = 0; reads(); redraw(); }
clock({
  step(dt) {
    if (!S) return;
    acc += rate() * dt;
    const show = rate() <= 40;   // 초당 40개 이하일 때만 날아가는 전자를 하나씩 그린다
    let added = 0;
    while (acc >= 1 && hits.length + fly.length < NMAX) {
      acc -= 1;
      const y = sample();
      if (show) fly.push({ t: 0, y, slit: rnd() < 0.5 ? -1 : 1, u: rnd() });
      else { land([rnd(), y]); added++; }
    }
    if (hits.length + fly.length >= NMAX) acc = 0;
    for (const e of fly) e.t += dt;
    for (const e of fly.filter(e => e.t >= FLY)) { land([e.u, e.y]); added++; }
    fly = fly.filter(e => e.t < FLY);
    draw();
    if (added) { reads(); graph(); }
    return hits.length < NMAX || fly.length > 0;
  },
  reset,
  ended: () => hits.length >= NMAX,
});
function land(hh) {
  hits.push(hh); dot(hh);
  const i = Math.min(BINS - 1, Math.floor((hh[1] + Y) / (2 * Y) * BINS)); bins[i]++;
}
$('K').addEventListener('input', () => { reset(); });
$('rate').addEventListener('input', reads);
reset();
