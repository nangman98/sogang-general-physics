// 38장 "물질파" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 38.3.4, 38.5.1처럼 전자총에서 운동 에너지 K인 전자를 하나씩 이중 슬릿으로 쏜다.
// 전자는 느리므로 p = √(2mK)이고 드브로이 파장은 λ = h/p (38.5.1)다. 슬릿 간격 d = 1.00 μm, 화면 거리 D = 1.00 m이다.
// 전자는 화면의 한 점에 하나씩 찍히고 위치 y에 찍힐 확률은 빛의 이중 슬릿 무늬와 같은 cos²(πdy/λD)에 비례한다(밝은 무늬 간격 λD/d, 35장).
// 화면은 |y| ≤ 1.00 mm만 보인다. 왼쪽은 옆에서 본 장치, 오른쪽은 앞에서 본 화면이다. 날아가는 전자는 초당 수가 적을 때만 하나씩 보인다.
// 학생이 알아내는 것 하나 "전자 하나는 한 점에 찍히지만 쌓이면 간섭 무늬가 되고, 그 간격에서 얻은 파장이 h/p와 같다."
// 오른쪽 위 그래프는 y를 120칸으로 나눈 칸마다 찍힌 전자 수 막대와 끌어 옮기는 두 표시선 y₁, y₂다. 두 표시선을 이웃한 밝은 무늬 가운데에 맞추면
// (무늬 간격의 15 % 안, 전자 300개 넘게 쌓인 뒤) 간격 Δy에서 얻은 λ = dΔy/D (35장 무늬 간격)를 진한 빨강으로 보인다.
// "기록"은 연속 기록이다. 켜 두면 맞춘 동안 0.4 s마다 (1/p, λ) 점을 아래 그래프에 찍는다. 같은 K의 점은 새 값으로 바꾼다. "식 (38.5.1) 직선"을 켜면(처음에는 꺼 둔다) 기울기 h인 직선 λ = h/p와 위 그래프의 기댓값 곡선을 겹친다.
// K를 바꾸면 화면을 비운다. ↺는 K, 초당 수, 표시선, 체크를 처음 값으로 돌리고 기록까지 지운다. 20 000개가 찍히면 멈춘다.
import { momentum, deBroglie, prob } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, nice } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { clamp, halo, it, sub, text, plotFrame, texNum, svgNum, qname, cardBox, dragger } from './scenery.js';

const d = 1e-6, D = 1, Y = 1e-3, BINS = 120, NMAX = 20000, FLY = 0.5;   // m, 보이는 화면 반폭, 칸 수, 최대 수, 비행 화면 시간(s)
const $ = id => document.getElementById(id);
const K = () => Number($('K').value), rate = () => Number($('rate').value);
let hits = [], bins = new Array(BINS).fill(0), fly = [], acc = 0, S = null, G = null, chunk = null, chunkN = 0, chunkD = '';
let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const lam = () => deBroglie(momentum(K()));
const NMIN = 300, TOLF = 0.15;   // 맞춤 판정 전 전자 수, 무늬 간격에 대한 허용 오차
let cur = { a: -0.6, b: 0.45 }, recs = [];   // 두 표시선(mm), 기록 [1/p (10²³), λ (nm)]
const gdrag = dragger($('graphs'));
// 두 표시선이 이웃한 밝은 무늬 가운데에 있는가. 아니면 그 까닭 글
function why() {
  if (hits.length < NMIN) return `전자가 ${NMIN}개 넘게 쌓인 뒤 기록`;
  const s = lam() * D / d * 1e3, ma = cur.a / s, mb = cur.b / s;
  const on = m => Math.abs(m - Math.round(m)) <= TOLF;
  if (!on(ma) || !on(mb) || Math.abs(Math.round(ma) - Math.round(mb)) !== 1) return '두 표시선을 이웃한 밝은 무늬 가운데에 맞추면 기록';
  return '';
}
const lamMeas = () => d * Math.abs(cur.b - cur.a) * 1e-3 / D;   // m

function reads() {
  $('Nval').innerHTML = tex(`N = ${hits.length}`);
  $('pval').innerHTML = tex(`p = ${texNum(momentum(K()))}\\ \\mathrm{kg\\cdot m/s}`);
  const w = why(), t = `\\lambda = d\\,\\Delta y/D = ${texNum(lamMeas() * 1e9)}\\ \\mathrm{nm}`;
  $('lval').innerHTML = tex(`\\textcolor{${w ? '#8a8a8a' : '#840025'}}{${t}}`);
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
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.2), N = hits.length, ref = $('ref').checked, h1 = Math.round(0.56 * h);
  // 위: 칸마다 찍힌 전자 수와 두 표시선. 기댓값은 칸 가운데 확률 × N / (칸 확률의 합)
  const P = Array.from({ length: BINS }, (_, i) => prob(-Y + (i + 0.5) * 2 * Y / BINS, lam(), d, D)), sp = P.reduce((a, b) => a + b, 0);
  const top = nice(Math.max(5, ...bins, ...(ref ? P.map(p => N * p / sp) : [])) * 1.05, 5);
  const F = plotFrame(kk, { x: 0, y: 0, w, h: h1, xr: [-1, 1], yr: [0, top], K: Kg, xticks: [-1, -0.5, 0, 0.5, 1], yticks: [0, top / 2, top], xname: qname('y', 'mm'), yname: '칸마다 찍힌 전자 수' });
  const bw = (F.R - F.L) / BINS;
  for (let i = 0; i < BINS; i++) if (bins[i]) el('rect', { x: F.L + i * bw + 0.5, y: F.gy(bins[i]), width: bw - 1, height: F.B - F.gy(bins[i]), fill: '#56B4E9', stroke: '#000000', 'stroke-width': 0.6 }, F.g);
  if (N && ref) {
    const pts = Array.from({ length: 401 }, (_, i) => { const y = -Y + 2 * Y * i / 400; return `${F.gx(y * 1e3).toFixed(1)},${F.gy(N * prob(y, lam(), d, D) / sp).toFixed(1)}`; }).join(' ');
    el('polyline', { points: pts, fill: 'none', stroke: '#009E73', 'stroke-width': 2 * Kg }, F.g);
  }
  F.frame();
  // 두 표시선. 이름은 서로 바깥쪽에 둔다
  const lo = cur.a <= cur.b ? 'a' : 'b';
  for (const [key, col, nm] of [['a', '#D55E00', '1'], ['b', '#CC79A7', '2']]) {
    const X = F.gx(cur[key]), left = key === lo;
    el('line', { x1: X, x2: X, y1: F.T, y2: F.B, stroke: col, 'stroke-width': 2.2 });
    halo(text(el, sub(it('y'), nm), { x: X + (left ? -5 : 5), y: F.T + 18 * Kg, 'text-anchor': left ? 'end' : 'start', 'font-size': 16 * Kg, fill: col }));
    const g = el('circle', { cx: X, cy: F.B - 12 * Kg, r: 8.5 * Kg, fill: '#ffffff', stroke: col, 'stroke-width': 3, style: 'cursor: ew-resize' });
    gdrag(g, X2 => { cur[key] = clamp(Math.round(((X2 - F.L) / (F.R - F.L) * 2 - 1) * 200) / 200, -1, 1); reads(); graph(); });
  }
  const dy = Math.abs(cur.b - cur.a);
  halo(text(el, `Δ${it('y')} = ${svgNum(dy)} mm`, { x: F.R, y: F.T - 0.65 * F.big, 'text-anchor': 'end', 'font-size': 15 * Kg, fill: COLOR.ink }));
  // 아래: 기록한 (1/p, λ). 가로축 10²³ (kg·m/s)⁻¹, 세로축 nm
  const Q = plotFrame(kk, { x: 0, y: h1 + 4, w, h: h - h1 - 4, xr: [0, 20], yr: [0, 1.4], K: Kg, xticks: [0, 5, 10, 15, 20], yticks: [0, 0.5, 1],
    xname: `1/${qname('p', '')} (10<tspan baseline-shift="super" font-size="0.7em">23</tspan> s/(kg·m))`, yname: qname('λ', 'nm') });
  if (ref) el('line', { x1: Q.gx(0), y1: Q.gy(0), x2: Q.gx(20), y2: Q.gy(6.63e-34 * 20e23 * 1e9), stroke: '#009E73', 'stroke-width': 2.4 * Kg }, Q.g);
  for (const [x, y] of recs) el('circle', { cx: Q.gx(x), cy: Q.gy(y), r: 5.5 * Kg, fill: '#000000', stroke: '#ffffff', 'stroke-width': 1 }, Q.g);
  Q.frame();
  if (ref) {
    const lx = Q.L + 14 * Kg, ly = Q.T + 18 * Kg;
    el('line', { x1: lx, x2: lx + 22 * Kg, y1: ly - 5 * Kg, y2: ly - 5 * Kg, stroke: '#009E73', 'stroke-width': 2.4 * Kg });
    text(el, `${it('λ')} = ${it('h')}/${it('p')} (38.5.1)`, { x: lx + 30 * Kg, y: ly, 'font-size': 14 * Kg, fill: COLOR.ink });
  }
}

function reset() { hits = []; bins = new Array(BINS).fill(0); fly = []; acc = 0; reads(); redraw(); }
function resetAll() { $('K').value = 50; $('rate').value = 40; $('ref').checked = false; cur = { a: -0.6, b: 0.45 }; recs = []; reset(); }
const ck = clock({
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
$('ref').addEventListener('change', graph);
$('reset').addEventListener('click', resetAll);   // 끝난 뒤 재생할 때의 reset은 화면만 비운다
// 기록을 켜 두면 0.4 s마다 맞춘 표시선으로 읽은 점을 찍는다. 같은 K에 같은 λ가 이미 있으면 건너뛰고, λ가 다르면 그 K의 점을 바꾼다.
autoRecord({ clock: ck, every: 0.4, ready: why, take() {
  const x = 1 / momentum(K()) / 1e23, y = lamMeas() * 1e9, j = recs.findIndex(r => Math.abs(r[0] - x) < 1e-9);
  if (j >= 0 && Math.abs(recs[j][1] - y) < 1e-9) return false;
  if (j >= 0) recs.splice(j, 1);
  recs.push([x, y]); if (recs.length > 60) recs.shift(); graph(); return true;
} });
reset();
