// 34장 "얇은 렌즈" 시뮬레이션(공용 틀 core/simshell.js). 광학대 위에 얇은 렌즈를 세우고 중심축 위 거리 p에 촛불(물체 O)을 둔다(교재 그림 34.4.3).
// 불꽃 끝에서 특별한 광선 세 개를 그린다. 1 축에 나란히 들어와 F_2를 지남, 2 F_1을 지나(향해) 들어와 축에 나란히 나감, 3 렌즈 중심을 지나 꺾이지 않음.
// 초점은 F_1이 x = −f, F_2가 x = +f다. 수렴 렌즈(f > 0)는 F_1이 물체 쪽, 발산 렌즈(f < 0)는 F_2가 물체 쪽이다.
// 상 거리는 1/f = 1/p + 1/i (34.4.1), 배율은 m = −i/p (34.2.4)다. 실상(i > 0)은 렌즈 반대쪽, 허상(i < 0)은 물체 쪽에 생긴다.
// 상 I는 촛불을 그 자리에 가로 |m|배, 세로 m배로 다시 그린 것이다. 허상은 흐리게 그리고 나간 광선의 연장선을 점선으로 잇는다.
// 얇은 렌즈라 광선은 렌즈 가운데 평면에서 한 번 꺾는다. 렌즈 두께는 |f|가 작을수록 두껍게 그린다.
// 촛불을 끌면 p가, 초점(F_1이나 F_2)을 끌면 |f|가 바뀐다. 장면 축척은 가로세로가 같다.
import { lensFocal, image, sig } from './optics.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { paints, candle, bench, ray, toEdge, sym, place, cardBox, benchBoxes, dragHub } from './scenery.js';

const HO = 10, PMAX = 100, RIGHT = 90, RAYC = ['#D55E00', '#0072B2', '#009E73'];   // 촛불 높이(cm), 렌즈 오른쪽 장면 폭(cm), 광선 1–3 색
const $ = id => document.getElementById(id);
const kind = () => $('kind').value, p = () => +$('p').value, fa = () => +$('fa').value;
const f = () => lensFocal(fa(), kind());
let S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.6, h / 300)), fs = 14 * Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room34)' });
  document.getElementById('cliprect34').setAttribute('width', w); document.getElementById('cliprect34').setAttribute('height', h);
  S = { k, el, w, h, K, fs, layer: el('g') };
  draw();
});

function draw() {
  if (!S) return;
  const { el, w, h, K, fs } = S, conv = kind() === 'converging';
  S.layer.replaceChildren();
  const g = el('g', {}, S.layer);
  const railY = h - 22 - 1.2 * fs;
  const s = Math.min((w - 24) / (PMAX + 6 + RIGHT), (railY - 30) / (2 * (HO + 8)) * 2.2);
  const X0 = 12 + (PMAX + 6) * s, AY = Math.max(0.5 * railY, railY - 24 * s), A = Math.min(22, (AY - 14) / s, (railY - AY - 6) / s);
  const X = x => X0 + x * s, Y = y => AY - y * s, P = (x, y) => [X(x), Y(y)];
  S.X0 = X0; S.s = s;
  bench(el, g, { X, s, y: railY, x0: -(PMAX + 5), x1: (w - X0) / s - 2, fs, both: true });
  el('line', { x1: 0, y1: AY, x2: w, y2: AY, stroke: '#8a8a8a', 'stroke-width': 1.2 }, g);
  // 렌즈. 가운데(수렴)나 가장자리(발산) 두께 tc는 |f|가 작을수록 두껍다. 받침 기둥과 고리.
  const tc = Math.max(1.2, Math.min(5, 60 / fa())), te = 0.5, half = conv ? [tc / 2, te / 2] : [te / 2, tc / 2];   // [가운데, 가장자리] 반두께(cm)
  el('rect', { x: X0 - 4, y: Y(-A), width: 8, height: Math.max(0, railY - Y(-A)), fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 1 }, g);
  const hx = y => half[0] + (half[1] - half[0]) * (y / A) ** 2;
  const ys = Array.from({ length: 41 }, (_, j) => -A + 2 * A * j / 40);
  const pts = [...ys.map(y => P(hx(y), y)), ...ys.slice().reverse().map(y => P(-hx(y), y))];
  el('polygon', { points: pts.map(q => q.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'url(#glass34)', stroke: '#3d6f8a', 'stroke-width': 1.5 }, g);
  el('rect', { x: X(-half[1]) - 3, y: Y(A) - 5, width: 2 * half[1] * s + 6, height: 5, rx: 2, fill: '#6f7881' }, g);
  el('rect', { x: X(-half[1]) - 3, y: Y(-A), width: 2 * half[1] * s + 6, height: 5, rx: 2, fill: '#6f7881' }, g);
  // 물체(촛불)와 받침
  const po = p(), fo = f(), im = image(po, fo), Hpx = HO * s;
  el('rect', { x: X(-po) - 3, y: AY, width: 6, height: railY - AY, fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 0.8 }, g);
  el('rect', { x: X(-po) - 0.25 * Hpx, y: AY - 1, width: 0.5 * Hpx, height: 4, rx: 1.5, fill: '#7d6a4f' }, g);
  candle(el, g, Hpx).setAttribute('transform', `translate(${X(-po).toFixed(1)},${AY.toFixed(1)})`);
  const clip = el('g', { 'clip-path': 'url(#clip34)' }, g), finite = Number.isFinite(im.i);
  if (finite) {
    const ig = candle(el, clip, Hpx);
    ig.setAttribute('transform', `translate(${X(im.i).toFixed(1)},${AY.toFixed(1)}) scale(${Math.abs(im.m).toFixed(4)},${im.m.toFixed(4)})`);
    ig.setAttribute('opacity', im.real ? 0.9 : 0.42);
  }
  const F1 = [-fo, 0], F2 = [fo, 0];
  for (const q of [F1, F2]) el('circle', { cx: X(q[0]), cy: AY, r: 4.5, fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 1.5 }, g);
  // 광선
  const rays = el('g', {}, g), O = [-po, HO], I = finite ? [im.i, im.m * HO] : null, Os = P(...O), starts = [];
  const list = [{ n: 1, yh: HO }, { n: 2, yh: Math.abs(po - fo) < 1e-9 ? NaN : -HO * fo / (po - fo), thru: F1 }, { n: 3, yh: 0 }];
  for (const R of list) {
    if (!Number.isFinite(R.yh) || Math.abs(R.yh) > A) continue;
    const c = RAYC[R.n - 1], Hs = P(0, R.yh);
    ray(el, rays, Os, Hs, c);
    if (R.thru) {
      if (R.thru[0] > 0) ray(el, rays, Hs, P(...R.thru), c, { dash: true });
      else if (R.thru[0] < -po) ray(el, rays, P(...R.thru), Os, c, { dash: true });
    }
    let d;
    if (!finite) d = [X(po) - X(0), Y(-HO) - Y(0)];
    else if (im.real) d = [X(I[0]) - Hs[0], Y(I[1]) - Hs[1]];
    else d = [Hs[0] - X(I[0]), Hs[1] - Y(I[1])];
    ray(el, rays, Hs, toEdge(Hs, d, w, h), c);
    if (finite && !im.real) {
      const far = R.n === 1 && F2[0] < I[0] ? F2 : I;   // 발산 렌즈의 광선 1 연장선은 F_2도 지난다
      ray(el, rays, Hs, P(...far), c, { dash: true });
    }
    starts.push({ n: R.n, c, a: Os, b: Hs });
  }
  // 끌기 손잡이
  el('rect', { x: X(-po) - Math.max(10, 0.3 * Hpx), y: AY - Hpx - 4, width: 2 * Math.max(10, 0.3 * Hpx), height: Hpx + 8, fill: '#ffffff', 'fill-opacity': 0.01, 'data-drag': 'p', style: 'cursor: ew-resize' }, g);
  for (const q of [F1, F2]) el('circle', { cx: X(q[0]), cy: AY, r: 12, fill: '#ffffff', 'fill-opacity': 0.01, stroke: '#1a1a1a', 'stroke-width': 1, 'stroke-dasharray': '3 3', 'data-drag': 'f', style: 'cursor: ew-resize' }, g);
  // 라벨
  const taken = [...cardBox($('scene')), ...benchBoxes($('scene'))], lab = el('g', { 'pointer-events': 'none' }, g), sz = 19 * Math.sqrt(K);
  for (const [q, sub] of [[F1, '1'], [F2, '2']]) {
    if (X(q[0]) < 0 || X(q[0]) > w) continue;
    place(sym(el, lab, 'F', sub, sz), [[X(q[0]), AY + sz + 6], [X(q[0]), AY - 10], [X(q[0]) - 16, AY + sz + 6], [X(q[0]) + 16, AY + sz + 6]], taken);
  }
  place(sym(el, lab, 'O', '', sz), [[X(-po) - 0.22 * Hpx - 10, AY - 0.4 * Hpx], [X(-po) + 0.22 * Hpx + 12, AY - 0.4 * Hpx], [X(-po), AY - Hpx - 10]], taken);
  if (finite && X(im.i) > 0 && X(im.i) < w) {
    const ox = 0.22 * Hpx * Math.abs(im.m) + 12, yI = Math.max(sz + 4, Math.min(h - 8, Y(im.m * HO * 0.55) + sz * 0.35));
    const tip = Y(im.m * HO), cI = [[X(im.i) + ox, yI], [X(im.i) - ox, yI], [X(im.i) + ox, AY + (im.m > 0 ? sz + 6 : -10)], [X(im.i) - ox, AY + (im.m > 0 ? sz + 6 : -10)], [X(im.i), tip + (im.m > 0 ? -10 : sz + 6)], [X(im.i) + ox + 16, yI], [X(im.i) - ox - 16, yI]];
    place(sym(el, lab, 'I', '', sz), cI, taken);
  }
  for (const q of starts) {
    const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), ux = (q.b[0] - q.a[0]) / L, uy = (q.b[1] - q.a[1]) / L, cands = [];
    for (const off of [13, 28, 44]) for (const fr of [0.3, 0.45, 0.2, 0.6, 0.75, 0.12]) for (const sd of [1, -1]) cands.push([q.a[0] + ux * L * fr - uy * off * sd, q.a[1] + uy * L * fr + ux * off * sd + 5]);
    const t = el('text', { 'font-size': 16 * Math.sqrt(K), 'font-weight': 700, fill: q.c, 'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, lab);
    t.textContent = String(q.n);
    place(t, cands, taken);
  }
  readout(im);
}

function setVal(id, v) {
  const e = $(id), lo = +e.min, hi = +e.max;
  v = Math.max(lo, Math.min(hi, v));
  if (v !== +e.value) { e.value = v; draw(); }
}

function readout(im) {
  $('pval').innerHTML = tex(`${p()}\\ \\mathrm{cm}`);
  $('faval').innerHTML = tex(`${fa()}\\ \\mathrm{cm}`);
  $('fval').innerHTML = tex(`f = ${sig(f())}\\ \\mathrm{cm}`);
  if (!Number.isFinite(im.i)) {
    $('ival').innerHTML = tex('\\textcolor{#840025}{i \\to \\pm\\infty}');
    $('mval').innerHTML = tex('|m| \\to \\infty');
    $('kindval').textContent = '상이 생기지 않음';
    return;
  }
  $('ival').innerHTML = tex(`\\textcolor{#840025}{i = ${sig(im.i)}\\ \\mathrm{cm}}`);
  $('mval').innerHTML = tex(`m = ${sig(im.m)}`);
  $('kindval').textContent = im.real ? '실상' : '허상';
}

dragHub($('scene'), () => S.k.toSvg, {
  p: q => setVal('p', Math.round(-(q.x - S.X0) / S.s)),
  f: q => setVal('fa', Math.round(Math.abs(q.x - S.X0) / S.s)),
});
for (const id of ['kind', 'p', 'fa']) $(id).addEventListener('input', draw);
$('kind').addEventListener('change', draw);
