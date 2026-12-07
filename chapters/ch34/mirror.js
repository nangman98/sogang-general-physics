// 34장 "구면 거울" 시뮬레이션(공용 틀 core/simshell.js). 광학대 위에 거울을 세우고 중심축 위 거리 p에 촛불(물체 O)을 둔다(교재 그림 34.2.5).
// 불꽃 끝에서 특별한 광선 네 개를 그린다. 1 축에 나란히 들어와 F를 지남, 2 F를 지나(향해) 들어와 축에 나란히 나감,
// 3 곡률 중심 C를 지나(향해) 들어와 제자리로 돌아감, 4 거울 꼭짓점 c에서 축과 같은 각으로 반사. 평면 거울은 1과 4만 있다.
// 상 거리는 1/p + 1/i = 1/f (34.2.2), f = r/2 (34.2.1, 볼록 거울은 음수), 배율은 m = −i/p (34.2.4)다. 평면 거울은 i = −p (34.1.2).
// 상 I는 촛불을 그 자리(x = −i)에 가로 |m|배, 세로 m배로 다시 그린 것이다. 허상은 흐리게 그리고 반사 광선의 연장선을 점선으로 잇는다.
// 근축 광선만 다루므로 반사점의 높이는 꼭짓점 평면에서 정하고(광선이 상 끝에 정확히 모인다) 반사점은 거울 면 위에 찍는다.
// 거울 면은 가장자리 처짐이 2 cm를 넘지 않게 그린다. 촛불을 끌면 p가, F를 끌면 r가 바뀐다. 장면 축척은 가로세로가 같다.
import { mirrorFocal, image, sig } from './optics.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { paints, candle, bench, ray, toEdge, sym, place, cardBox, benchBoxes, dragHub } from './scenery.js';

const HO = 10, PMAX = 100, RAYC = ['#D55E00', '#0072B2', '#009E73', '#CC79A7'];   // 촛불 높이(cm), 광선 1–4 색
const $ = id => document.getElementById(id);
const kind = () => $('kind').value, p = () => +$('p').value, r = () => +$('r').value;
const f = () => mirrorFocal(r(), kind());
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

// 거울 면의 x(cm). 오목 거울은 가장자리가 물체 쪽(−x)으로, 볼록 거울은 뒤쪽(+x)으로 휜다.
function surf(y, A) {
  if (kind() === 'plane') return 0;
  const sag = y * y / (2 * r()) * Math.min(1, 4 * r() / (A * A));
  return kind() === 'concave' ? -sag : sag;
}

function draw() {
  if (!S) return;
  const { el, w, h, K, fs } = S, plane = kind() === 'plane';
  S.layer.replaceChildren();
  const g = el('g', {}, S.layer);
  // 배치. 평면 거울은 상이 거울 뒤 p 자리에 생기므로 거울을 가운데에 둔다.
  const railY = h - 22 - 1.2 * fs, behind = plane ? PMAX + 6 : 48;
  const s = Math.min((w - 24) / (PMAX + 6 + behind), (railY - 30) / (2 * (HO + 8)) * 2.2);
  const X0 = 12 + (PMAX + 6) * s, AY = Math.max(0.5 * railY, railY - 24 * s), A = Math.min(24, (AY - 14) / s, (railY - AY - 6) / s);
  const X = x => X0 + x * s, Y = y => AY - y * s, P = (x, y) => [X(x), Y(y)];
  bench(el, g, { X, s, y: railY, x0: -(PMAX + 5), x1: Math.min(behind - 2, (w - X0) / s - 2), fs });
  el('line', { x1: 0, y1: AY, x2: w, y2: AY, stroke: '#8a8a8a', 'stroke-width': 1.2 }, g);
  // 거울. 앞면은 은빛 곡선, 뒤는 빗금 친 받침, 아래로 광학대까지 기둥.
  const ys = Array.from({ length: 41 }, (_, j) => -A + 2 * A * j / 40), th = 1.4;
  const front = ys.map(y => P(surf(y, A), y)), back = ys.slice().reverse().map(y => P(surf(y, A) + th, y));
  el('rect', { x: X(th / 2) - 4, y: Y(-A), width: 8, height: Math.max(0, railY - Y(-A)), fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 1 }, g);
  el('polygon', { points: [...front, ...back].map(q => q.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'url(#silver34)', stroke: '#4f5861', 'stroke-width': 1 }, g);
  for (let y = -A + 1.5; y < A; y += 2.2) el('line', { x1: X(surf(y, A) + th), y1: Y(y), x2: X(surf(y, A) + th) + 7, y2: Y(y) - 6, stroke: '#7b858e', 'stroke-width': 1 }, g);
  el('polyline', { points: front.map(q => q.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: '#1a1a1a', 'stroke-width': 2.2 }, g);
  // 물체(촛불)와 받침
  const po = p(), fo = f(), im = image(po, fo), Hpx = HO * s;
  el('rect', { x: X(-po) - 3, y: AY, width: 6, height: railY - AY, fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 0.8 }, g);
  el('rect', { x: X(-po) - 0.25 * Hpx, y: AY - 1, width: 0.5 * Hpx, height: 4, rx: 1.5, fill: '#7d6a4f' }, g);
  const obj = candle(el, g, Hpx); obj.setAttribute('transform', `translate(${X(-po).toFixed(1)},${AY.toFixed(1)})`);
  // 상. 화면 밖으로 크게 나가면 장면 가장자리에서 자른다.
  const clip = el('g', { 'clip-path': 'url(#clip34)' }, g);
  const finite = Number.isFinite(im.i);
  if (finite) {
    const ig = candle(el, clip, Hpx);
    ig.setAttribute('transform', `translate(${X(-im.i).toFixed(1)},${AY.toFixed(1)}) scale(${Math.abs(im.m).toFixed(4)},${im.m.toFixed(4)})`);
    ig.setAttribute('opacity', im.real ? 0.9 : 0.42);
  }
  // 점 C, F와 꼭짓점 c
  const marks = [];
  if (!plane) {
    for (const [x, nm] of [[-2 * fo, 'C'], [-fo, 'F']]) {
      el('circle', { cx: X(x), cy: AY, r: 4.5, fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 1.5 }, g);
      marks.push([x, nm]);
    }
  }
  el('circle', { cx: X(0), cy: AY, r: 3, fill: '#1a1a1a' }, g);
  // 광선
  const rays = el('g', {}, g), O = [-po, HO], I = finite ? [-im.i, im.m * HO] : null;
  const Fp = plane ? null : [-fo, 0], Cp = plane ? null : [-2 * fo, 0];
  const list = [];
  list.push({ n: 1, yh: HO, thru: Fp, out: true });
  if (!plane) list.push({ n: 2, yh: Math.abs(po - fo) < 1e-9 ? NaN : -HO * fo / (po - fo), thru: Fp });
  if (!plane) list.push({ n: 3, yh: Math.abs(po - 2 * fo) < 0.5 ? NaN : -HO * 2 * fo / (po - 2 * fo), thru: Cp });
  list.push({ n: 4, yh: 0 });
  const starts = [];
  for (const R of list) {
    if (!Number.isFinite(R.yh) || Math.abs(R.yh) > A) continue;
    const c = RAYC[R.n - 1], Hw = [surf(R.yh, A), R.yh], Hs = P(...Hw), Os = P(...O);
    ray(el, rays, Os, Hs, c);
    // 들어오는 광선이 지나는(향하는) 점이 거울 뒤나 물체 뒤에 있으면 그 점까지 점선
    if (R.thru && !R.out) {
      if (R.thru[0] > 0) ray(el, rays, Hs, P(...R.thru), c, { dash: true });
      else if (R.thru[0] < -po) ray(el, rays, P(...R.thru), Os, c, { dash: true });
    }
    // 반사 광선. 실상이면 상 끝을 지나고 허상이면 상 끝에서 오는 것처럼 나간다. 상이 없으면(p = f) 모두 광선 4와 나란하다.
    let d;
    if (!finite) d = [X(-po) - X(0), Y(-HO) - Y(0)];
    else if (im.real) d = [X(I[0]) - Hs[0], Y(I[1]) - Hs[1]];
    else d = [Hs[0] - X(I[0]), Hs[1] - Y(I[1])];
    ray(el, rays, Hs, toEdge(Hs, d, w, h), c);
    if (finite && !im.real) {
      // 연장선. 광선 1은 F도 지나므로 F와 상 끝 가운데 먼 쪽까지 잇는다.
      const far = R.out && Fp && Fp[0] > I[0] ? Fp : I;
      ray(el, rays, Hs, P(...far), c, { dash: true });
    }
    starts.push({ n: R.n, c, a: Os, b: Hs });
  }
  // 끌기 손잡이. 촛불 몸통 전체(물체 거리 p)와 F 점(곡률 반지름 r).
  S.X0 = X0; S.s = s;
  el('rect', { x: X(-po) - Math.max(10, 0.3 * Hpx), y: AY - Hpx - 4, width: 2 * Math.max(10, 0.3 * Hpx), height: Hpx + 8, fill: '#ffffff', 'fill-opacity': 0.01, 'data-drag': 'p', style: 'cursor: ew-resize' }, g);
  if (!plane) el('circle', { cx: X(-fo), cy: AY, r: 12, fill: '#ffffff', 'fill-opacity': 0.01, stroke: '#1a1a1a', 'stroke-width': 1, 'stroke-dasharray': '3 3', 'data-drag': 'r', style: 'cursor: ew-resize' }, g);
  // 라벨. 읽기 칸, 점 이름, O와 I, 광선 번호 순으로 겹치지 않는 자리를 고른다.
  const taken = [...cardBox($('scene')), ...benchBoxes($('scene'))], lab = el('g', { 'pointer-events': 'none' }, g), sz = 19 * Math.sqrt(K);
  for (const [x, nm] of marks) {
    if (X(x) < 0 || X(x) > w) continue;
    place(sym(el, lab, nm, '', sz), [[X(x), AY + sz + 6], [X(x), AY - 10], [X(x) - 14, AY + sz + 6], [X(x) + 14, AY + sz + 6]], taken);
  }
  place(sym(el, lab, 'c', '', sz * 0.9), [[X(0) + (kind() === 'convex' ? -12 : 14), AY + sz + 4], [X(0) + 14, AY - 10]], taken);
  place(sym(el, lab, 'O', '', sz), [[X(-po) - 0.22 * Hpx - 10, AY - 0.4 * Hpx], [X(-po) + 0.22 * Hpx + 12, AY - 0.4 * Hpx], [X(-po), AY - Hpx - 10]], taken);
  if (finite && X(-im.i) > 0 && X(-im.i) < w) {
    const top = Y(im.m * HO * 0.55), ox = 0.22 * Hpx * Math.abs(im.m) + 12;
    const yI = Math.max(sz + 4, Math.min(h - 8, top + sz * 0.35));
    const tip = Y(im.m * HO), cI = [[X(-im.i) + ox, yI], [X(-im.i) - ox, yI], [X(-im.i) + ox, AY + (im.m > 0 ? sz + 6 : -10)], [X(-im.i) - ox, AY + (im.m > 0 ? sz + 6 : -10)], [X(-im.i), tip + (im.m > 0 ? -10 : sz + 6)], [X(-im.i) + ox + 16, yI], [X(-im.i) - ox - 16, yI]];
    place(sym(el, lab, 'I', '', sz), cI, taken);
  }
  for (const q of starts) {
    const L = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]), ux = (q.b[0] - q.a[0]) / L, uy = (q.b[1] - q.a[1]) / L;
    const cands = [];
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
  const fo = f(), plane = kind() === 'plane';
  $('pval').innerHTML = tex(`${p()}\\ \\mathrm{cm}`);
  $('r').disabled = plane;
  $('rval').innerHTML = tex(plane ? '\\infty' : `${r()}\\ \\mathrm{cm}`);
  $('fval').innerHTML = tex(plane ? 'f = \\infty' : `f = ${sig(fo)}\\ \\mathrm{cm}`);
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
  r: q => setVal('r', 2 * Math.round(Math.abs(q.x - S.X0) / S.s)),
});
for (const id of ['kind', 'p', 'r']) $(id).addEventListener('input', draw);
$('kind').addEventListener('change', draw);
