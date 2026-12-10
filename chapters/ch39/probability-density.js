// 39장 "갇힌 전자의 확률 밀도" 시뮬레이션. 폭 L = 100 pm인 무한 우물에 양자수 n인 전자가 갇혀 있다.
// 위는 우물(양 끝 금속 벽 사이의 관)과 그 안의 확률 구름(진하기가 ψ_n²에 비례)이고 재생하면 전자를 한 번씩 검출한 자리가 잠깐 빛난다.
// 아래 그래프는 확률 밀도 ψ_n²(x) = A² sin²(nπx/L), A = √(2/L) (39.2.3, 진한 빨강)와 검출 자리를 칸(n에 따라 40–150칸)으로 나눠 쌓은 막대다.
// 막대 높이는 (칸의 검출 수)/(전체 검출 수 × 칸 폭)이라 검출이 많아지면 곡선에 다가간다.
// 노란 띠는 검출 구간 x_1–x_2이고 그 구간의 검출 확률 ∫ψ_n² dx (39.2.4)와 실제로 그 구간에서 검출된 비율을 읽기 칸에 보인다.
// 구간 끝은 slider나 그래프 아래 세모 손잡이를 끌어 바꾼다. 검출 횟수에 이르면 멈춘다. 1× 배속에서 약 6 s 걸린다. n을 바꾸면 처음으로 돌아간다.
// 학생이 알아내는 것 하나 "같은 구간에서 검출되는 비율은 n에 따라 달라지고 n이 크면 균일 분포의 값 (x₂ − x₁)/L에 다가간다."
// "기록"은 연속 기록이다. 켜 두면 검출 횟수를 다 채울 때마다 (n, 구간 검출 비율) 점을 오른쪽 그래프에 찍는다(같은 n의 점은 새 값으로 바꾼다).
// 기록이 켜져 있으면 n을 바꿀 때 검출을 처음부터 다시 재생한다. 구간을 바꾸면 기록한 점을 지운다.
// "식 (39.2.4)"를 켜면(처음에는 꺼 둔다) 읽기 칸에 지금 구간의 ∫ψ_n² dx를, 오른쪽 그래프에 n = 1…15의 ∫ψ_n² dx 점선과 (x₂ − x₁)/L 선을 보인다.
// ↺는 n, 구간, 검출 횟수, 체크를 처음 값으로 돌리고 기록을 지운다.
import { density, probability, sampleX } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { paints, dragger, setSlider, plotFrame, it, sb, halo, clamp, sig, SERIF } from './scenery.js';

const L = 100, DUR = 6, YMAX = 0.03;   // pm, 1× 배속에서 다 검출하는 시간(s), 세로축 끝(pm⁻¹)
// 막대 칸 수. 봉우리 하나(폭 L/n)에 칸이 10개쯤 들어가게 n에 따라 40–150칸으로 나눈다.
const bn = () => clamp(10 * n(), 40, 150);
const RED = COLOR.c;
const $ = id => document.getElementById(id);
const n = () => Number($('n').value), Nt = () => Number($('N').value);
const xs = () => { const a = Number($('x1').value), b = Number($('x2').value); return [Math.min(a, b), Math.max(a, b)]; };
const drag = dragger($('scene'));
let log = [], S = null, G = null, BINS = 40, bins = [], N = 0, hits = 0, acc = 0, recent = [], time = 0, recs = [];

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.6 * w) / 330, 0.85, 1.4), q = Math.sqrt(K);
  paints(el, `<linearGradient id="tube39" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="#eef3f7"/><stop offset="1" stop-color="#d6dee6"/></linearGradient>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg39)' });
  // 읽기 칸이 가장 넓을 때의 폭으로 배치를 정한다.
  $('Pval').style.display = ''; $('Pval').innerHTML = tex('\\textstyle\\int_{x_1}^{x_2}\\psi_n^2\\,dx = 0.000'); $('fval').innerHTML = tex('\\text{구간 검출 비율 } 10000/10000 = 0.000');
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700, rr = rb.right - box.left, rbt = rb.bottom - box.top;
  // 관은 읽기 칸 아래, 그래프 칸은 그 아래 전체 폭이다. 관과 그래프의 x는 같다.
  const gx0 = 0, gw = w, tubeH = 40 * q, tubeY = rbt + 16 * q;
  const P = plotFrame(k, { x: gx0, y: tubeY + tubeH + 14 * q, w: gw, h: h - (tubeY + tubeH + 14 * q), xr: [0, L], yr: [0, YMAX], K: q,
    xname: `${it('x')} (pm)`, yname: `${it('ψ')}${sb(it('n', '1em'))}<tspan dy="-7" font-size="0.7em">2</tspan><tspan dy="7"> (pm⁻¹)</tspan>`, color: RED,
    xticks: [0, 25, 50, 75, 100], yticks: [0, 0.01, 0.02, 0.03], yfmt: v => (v === 0 ? '0' : v.toFixed(2)) });
  S = { k, el, set: k.set, K, q, P, tubeY, tubeH };
  // 위 관. 금속 벽 둘과 유리 관, 확률 구름, 검출 섬광. 관의 x는 그래프 x와 맞춘다.
  const x0 = P.gx(0), x1 = P.gx(L), wl = 16 * q;
  el('rect', { x: x0, y: tubeY, width: x1 - x0, height: tubeH, fill: 'url(#tube39)', stroke: '#8a96a3', 'stroke-width': 1.2 });
  S.cloud = el('g');
  el('rect', { x: x0, y: tubeY, width: x1 - x0, height: tubeH, fill: 'none', stroke: '#8a96a3', 'stroke-width': 1.2 });
  for (const x of [x0 - wl, x1]) el('rect', { x, y: tubeY - 8 * q, width: wl, height: tubeH + 16 * q, rx: 3, fill: 'url(#steel39)', stroke: '#4f5861', 'stroke-width': 1.3 });
  S.flash = el('g');
  // 검출 구간 띠와 경계선
  S.band = el('rect', { y: P.T, height: P.B - P.T, fill: '#F0E442', 'fill-opacity': 0.45 }, P.g);
  S.bars = el('g', {}, P.g);
  S.curve = el('path', { fill: 'none', stroke: RED, 'stroke-width': 3 * q, 'stroke-linejoin': 'round' }, P.g);
  S.e1 = el('line', { y1: P.T, y2: P.B, stroke: COLOR.ink, 'stroke-width': 1.5 }, P.g);
  S.e2 = el('line', { y1: P.T, y2: P.B, stroke: COLOR.ink, 'stroke-width': 1.5 }, P.g);
  P.frame();
  // 손잡이(가로축 위 세모)와 이름. 가까우면 x_1은 왼쪽, x_2는 오른쪽으로 비켜 단다.
  const tri = () => el('path', { d: `M0,0 L${-8 * q},${-14 * q} L${8 * q},${-14 * q} Z`, fill: '#F0E442', stroke: COLOR.ink, 'stroke-width': 1.3, style: 'cursor: ew-resize' });
  S.h1 = tri(); S.h2 = tri();
  S.l1 = halo(el('text', { 'font-size': 15 * q, 'text-anchor': 'middle' })); S.l1.innerHTML = `${it('x')}${sb(1)}`;
  S.l2 = halo(el('text', { 'font-size': 15 * q, 'text-anchor': 'middle' })); S.l2.innerHTML = `${it('x')}${sb(2)}`;
  const toX = X => clamp(Math.round(P.vx(X)), 0, L);
  drag(S.h1, X => setSlider($('x1'), toX(X)));
  drag(S.h2, X => setSlider($('x2'), toX(X)));
  drawCurve(); draw();
});

function drawCurve() {
  if (!S) return;
  const { P } = S, pts = [];
  for (let i = 0; i <= 400; i++) { const x = L * i / 400; pts.push(`${P.gx(x).toFixed(1)},${P.gy(density(n(), x, L)).toFixed(1)}`); }
  S.curve.setAttribute('d', 'M' + pts.join(' L'));
  // 확률 구름. 관을 120줄로 나눠 ψ_n²에 비례하는 진하기로 칠한다.
  S.cloud.replaceChildren();
  const x0 = P.gx(0), dx = (P.gx(L) - x0) / 120;
  for (let i = 0; i < 120; i++) {
    const o = density(n(), (i + 0.5) * L / 120, L) / (2 / L);
    if (o > 0.01) S.el('rect', { x: x0 + i * dx, y: S.tubeY + 3, width: dx + 0.4, height: S.tubeH - 6, fill: '#56B4E9', 'fill-opacity': (0.75 * o).toFixed(3) }, S.cloud);
  }
}

function draw() {
  if (!S) return;
  const { P, set, q } = S, [a, b] = xs(), X1 = P.gx(a), X2 = P.gx(b);
  set(S.band, { x: X1, width: Math.max(0, X2 - X1) });
  set(S.e1, { x1: X1, x2: X1 }); set(S.e2, { x1: X2, x2: X2 });
  const xa = P.gx(Number($('x1').value)), xb = P.gx(Number($('x2').value)), hy = P.B;   // 세모 끝이 가로축에 닿고 몸통은 칸 안에 있어 눈금 숫자를 가리지 않는다
  S.h1.setAttribute('transform', `translate(${xa.toFixed(1)},${hy.toFixed(1)})`);
  S.h2.setAttribute('transform', `translate(${xb.toFixed(1)},${hy.toFixed(1)})`);
  // 이름은 눈금 숫자, 세로축 이름과 겹치지 않게 그래프 칸 안 위쪽에 둔다. 둘이 가까우면 서로 비킨다.
  const close = Math.abs(xb - xa) < 26 * q, left = xa <= xb ? 1 : -1;
  let p1 = xa - (close ? 12 * q * left : 0), p2 = xb + (close ? 12 * q * left : 0);
  const lo = P.L + 12 * q - Math.min(p1, p2), hi = Math.max(p1, p2) - (P.R - 12 * q);   // 둘을 함께 칸 안으로 민다
  if (lo > 0) { p1 += lo; p2 += lo; } else if (hi > 0) { p1 -= hi; p2 -= hi; }
  set(S.l1, { x: p1, y: P.T + 18 * q });
  set(S.l2, { x: p2, y: P.T + 18 * q });
  // 막대그래프
  S.bars.replaceChildren();
  if (N > 0) {
    const bw = L / BINS;
    for (let i = 0; i < BINS; i++) {
      if (!bins[i]) continue;
      const v = Math.min(YMAX * 1.05, bins[i] / (N * bw)), x = P.gx(i * bw);
      S.el('rect', { x, y: P.gy(v), width: P.gx(bw) - P.gx(0), height: P.B - P.gy(v), fill: '#56B4E9', stroke: COLOR.ink, 'stroke-width': 0.8 }, S.bars);
    }
  }
  // 검출 섬광. 최근 0.5 s 안의 검출만 흐려지며 남는다.
  S.flash.replaceChildren();
  for (const d of recent) {
    const o = 1 - (time - d.t) / 0.5;
    if (o <= 0) continue;
    const cx = P.gx(d.x), cy = S.tubeY + S.tubeH * d.y;
    S.el('circle', { cx, cy, r: 6 * q, fill: '#F0E442', stroke: COLOR.ink, 'stroke-width': 1, opacity: o.toFixed(2) }, S.flash);
  }
  reads();
}

function reads() {
  const [a, b] = xs(), sw = Number($('x1').value) > Number($('x2').value), lim = sw ? '_{x_2}^{x_1}' : '_{x_1}^{x_2}', done = N >= Nt();
  $('Pval').style.display = $('ref').checked ? '' : 'none';
  $('Pval').innerHTML = tex(`\\textstyle\\int${lim}\\psi_n^2\\,dx = ${sig(probability(n(), a, b, L))}`);
  $('fval').innerHTML = N ? tex(`\\textcolor{${done ? '#840025' : '#8a8a8a'}}{\\text{구간 검출 비율 } ${hits}/${N} = ${sig(hits / N)}}`) : tex('\\textcolor{#8a8a8a}{\\text{구간 검출 비율 (검출 전)}}');
  $('nval').innerHTML = tex(String(n()));
  $('Nval').textContent = `${N}/${Nt()}`;
  $('x1val').innerHTML = tex(`${$('x1').value}\\ \\mathrm{pm}`);
  $('x2val').innerHTML = tex(`${$('x2').value}\\ \\mathrm{pm}`);
}

function detect() {
  const x = sampleX(n(), L, Math.random), [a, b] = xs();
  bins[Math.min(BINS - 1, Math.floor(x / (L / BINS)))]++;
  N++; log.push(x); if (x >= a && x <= b) hits++;
  recent.push({ x, y: 0.2 + 0.6 * Math.random(), t: time });
}

const text = (el, html, at) => { const t = el('text', at); t.innerHTML = html; return t; };
// 오른쪽 그래프. 가로축 n, 세로축 구간 검출 비율
stage($('graphs'), k => { G = { k }; graph(); });
function graph() {
  if (!G) return;
  G.root?.remove();
  const Gk = G.k, root = Gk.el('g'), kk = { ...Gk, el: (nm, a = {}, p = root) => Gk.el(nm, a, p) }, { el, w, h } = kk;
  G.root = root;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.2), [a, b] = xs(), uni = (b - a) / L, ref = $('ref').checked;
  const th = Array.from({ length: 15 }, (_, i) => probability(i + 1, a, b, L));
  const want = Math.max(0.05, uni * 1.6, ...th, ...recs.map(r => r[1])) * 1.08, ymax = Math.min(1, [0.1, 0.2, 0.25, 0.4, 0.5, 0.6, 0.8, 1].find(v => v >= want) ?? 1);
  const yt = [0, ymax / 2, ymax];
  const F = plotFrame(kk, { x: 0, y: 0, w, h: Math.min(h, 0.95 * w), xr: [0, 16], yr: [0, ymax], K: Kg, xticks: [1, 5, 10, 15], yticks: yt, yfmt: v => (v === 0 ? '0' : sig(v, false)),
    xname: `${it('n')}`, yname: `구간 ${it('x')}${sb(1)}–${it('x')}${sb(2)} 검출 비율` });
  if (ref) {
    el('line', { x1: F.gx(0), x2: F.gx(16), y1: F.gy(uni), y2: F.gy(uni), stroke: COLOR.ink, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }, F.g);
    el('polyline', { points: th.map((v, i) => `${F.gx(i + 1).toFixed(1)},${F.gy(v).toFixed(1)}`).join(' '), fill: 'none', stroke: '#009E73', 'stroke-width': 2, 'stroke-dasharray': '3 4' }, F.g);
    for (let i = 0; i < 15; i++) el('circle', { cx: F.gx(i + 1), cy: F.gy(th[i]), r: 4 * Kg, fill: '#ffffff', stroke: '#009E73', 'stroke-width': 2 }, F.g);
  }
  for (const [m, v] of recs) el('circle', { cx: F.gx(m), cy: F.gy(v), r: 5.5 * Kg, fill: '#56B4E9', stroke: '#000000', 'stroke-width': 1.3 }, F.g);
  F.frame();
  // 범례(그래프 아래 바깥이 아니라 칸 오른쪽 위). 점이 많은 높이를 피해 위쪽 3줄
  const lx = F.R - 196 * Kg; let ly = F.T + 18 * Kg;
  const row = (mk, txt) => { mk(lx, ly - 5 * Kg); text(el, txt, { x: lx + 16 * Kg, y: ly, 'font-size': 14 * Kg, fill: COLOR.ink }); ly += 21 * Kg; };
  row((x, y) => el('circle', { cx: x, cy: y, r: 5.5 * Kg, fill: '#56B4E9', stroke: '#000000', 'stroke-width': 1.3 }), '기록한 검출 비율');
  if (ref) {
    row((x, y) => el('circle', { cx: x, cy: y, r: 4 * Kg, fill: '#ffffff', stroke: '#009E73', 'stroke-width': 2 }), `∫${it('ψ')}${sb(it('n'))}² ${it('dx')} (39.2.4)`);
    row((x, y) => el('line', { x1: x - 8 * Kg, x2: x + 8 * Kg, y1: y, y2: y, stroke: COLOR.ink, 'stroke-width': 1.6, 'stroke-dasharray': '7 5' }), `(${it('x')}${sb(2)} − ${it('x')}${sb(1)})/${it('L')} = ${sig(uni, false)}`);
  }
}

const ck = clock({
  step(dt) {
    time += dt; acc += dt * Nt() / DUR;
    while (acc >= 1 && N < Nt()) { detect(); acc -= 1; }
    recent = recent.filter(d => time - d.t < 0.5).slice(-80);
    draw();
    return N < Nt();
  },
  reset,
  ended: () => N >= Nt(),
});
function reset() { log = []; BINS = bn(); bins = new Array(BINS).fill(0); N = 0; hits = 0; acc = 0; recent = []; time = 0; draw(); }
// 구간을 바꾸면 기록해 둔 검출 자리로 그 구간의 비율을 다시 센다.
function recount() { const [a, b] = xs(); hits = log.filter(x => x >= a && x <= b).length; }
$('n').addEventListener('input', () => { ck.stop(); reset(); drawCurve(); draw(); if (ar.on) ck.start(); });
for (const id of ['x1', 'x2']) $(id).addEventListener('input', () => { recount(); recs = []; draw(); graph(); });
$('ref').addEventListener('change', () => { draw(); graph(); });
// 기록을 켜 두면 검출 횟수를 다 채웠을 때 (n, 구간 검출 비율)을 찍는다. 같은 n, 같은 값이면 건너뛰고 같은 n의 다른 값은 바꾼다.
// 다 채운 뒤 기록을 켜면 처음부터 다시 재생하지 않고 그 결과를 찍는다(clock.start는 다 채운 뒤에 처음으로 돌린다).
const ar = autoRecord({ every: 0.3,
  clock: { get running() { return ck.running || N >= Nt(); }, start() { ck.start(); } },
  ready: () => (N < Nt() ? '검출 횟수를 다 채우면 기록' : ''),
  take() {
    const v = hits / N;
    if (recs.some(r => r[0] === n() && r[1] === v)) return false;
    recs = recs.filter(r => r[0] !== n()); recs.push([n(), v]); graph(); return true;
  } });
$('reset').addEventListener('click', () => {   // clock의 reset 다음에 불린다. 설정과 기록까지 처음으로
  $('n').value = 2; $('x1').value = 0; $('x2').value = 25; $('N').value = '1000'; $('ref').checked = false; recs = [];
  reset(); drawCurve(); draw(); graph();
});
$('N').addEventListener('change', () => { if (N >= Nt()) ck.stop(); draw(); });   // 이미 그만큼 검출했으면 멈춘다
reset();
