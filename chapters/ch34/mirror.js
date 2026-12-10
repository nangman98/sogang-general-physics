// 34장 "구면 거울" 시뮬레이션(2026-12-08 고침, 계산 optics.js, 그림 scenery.js, 기록 그래프 recplot.js).
// 학생이 알아내는 것 하나: 오목 거울에서 물체가 초점 F를 지나 거울 쪽으로 오면 상이 거울 앞 실상에서 거울 뒤 허상으로 바뀌고
// 그 사이에서 상 거리 i가 한없이 커진다. 기록한 (p, i) 점은 거울 식 1/p + 1/i = 1/f (34.2.2)의 쌍곡선 위에 놓인다.
// 장면: 광학대 위 거울과 촛불(물체 O). 불꽃 끝에서 거울의 여러 높이로 광선 7개가 가고 반사 법칙(근축 광선, optics.js mirrorRays)으로 꺾인다.
// 상은 그려 주지 않는다. 반사 광선이 실제로 모이면 거울 앞에, 연장선(점선, 거울 뒤)만 모이면 거울 뒤에 상이 있다.
// 측정: 상 찾는 도구를 광학대 따라 끈다. 거울 앞에서는 흰 스크린이라 광선이 닿은 점이 찍히고 거울 뒤에서는 핀이라 연장선이 지나는 점이 찍힌다.
// 점들이 한 점으로 모이는 자리(읽기 칸의 흐림 폭이 가장 작은 자리)가 상이다. 도구 자리로 i를 읽고(거울 앞 +, 뒤 −) "기록"으로 (p, i)를 찍는다.
// 도구가 상 자리에서 1 cm 넘게 벗어나 있으면 i를 회색 "맞추기 전"으로 두고 찍지 않는다(2026-12-09). "기록"은 연속 기록이라 켜 두면 0.4 s마다 찍는다.
// 촛불을 끌면 p, F를 끌면 r가 바뀐다. 평면 거울은 r가 무한대다. ↺는 기록을 지우고 처음 설정으로 돌린다.
import { mirrorFocal, imageDistance, mirrorRays, heightsAt, spreadAt, bestFocus, sig } from './optics.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { paints, candle, bench, ray, toEdge, sym, place, cardBox, benchBoxes, dragHub, finder } from './scenery.js';
import { panel, legend, dot, it, INK } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const HO = 10, PMAX = 100, NR = 7, RAYC = '#D55E00', START = { kind: 'concave', p: 60, r: 40, xt: -45 };
const $ = id => document.getElementById(id);
const kind = () => $('kind').value, p = () => +$('p').value, r = () => +$('r').value;
const f = () => mirrorFocal(r(), kind());
let S = null, G = null, xt = START.xt, recs = [];   // xt: 도구 자리(cm, 거울 꼭짓점 0, 물체 쪽 −)

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.6, h / 300)), fs = 14 * Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room34)' });
  document.getElementById('cliprect34').setAttribute('width', w); document.getElementById('cliprect34').setAttribute('height', h);
  S = { k, el, w, h, K, fs, layer: el('g') };
  draw();
});

// 거울 면 그림의 x(cm). 오목은 가장자리가 물체 쪽으로, 볼록은 뒤로 휜다. 처짐은 2 cm를 넘지 않게 그린다(광선 계산은 꼭짓점 면).
function surf(y, A) {
  if (kind() === 'plane') return 0;
  const sag = y * y / (2 * r()) * Math.min(1, 4 * r() / (A * A));
  return kind() === 'concave' ? -sag : sag;
}
function behindOf() { return kind() === 'plane' ? PMAX + 6 : 48; }
function toolRange() { return [-(PMAX + 4), behindOf() - 3]; }

function draw() {
  if (!S) return;
  const { el, w, h, K, fs } = S, plane = kind() === 'plane';
  S.layer.replaceChildren();
  const g = el('g', {}, S.layer);
  const railY = h - 22 - 1.2 * fs, behind = behindOf();
  document.getElementById('cliprect34').setAttribute('height', Math.max(0, railY));   // 광선은 광학대 위에서 끝난다
  const s = Math.min((w - 24) / (PMAX + 6 + behind), (railY - 30) / (2 * (HO + 8)) * 2.2);
  const X0 = 12 + (PMAX + 6) * s, AY = Math.max(0.52 * railY, railY - 26 * s), A = Math.min(16, (AY - 14) / s, (railY - AY - 6) / s);
  const X = x => X0 + x * s, Y = y => AY - y * s, P = (x, y) => [X(x), Y(y)];
  S.X0 = X0; S.s = s;
  bench(el, g, { X, s, y: railY, x0: -(PMAX + 5), x1: Math.min(behind - 2, (w - X0) / s - 2), fs, both: true });
  el('line', { x1: 0, y1: AY, x2: w, y2: AY, stroke: '#8a8a8a', 'stroke-width': 1.2 }, g);
  // 거울
  const ys = Array.from({ length: 41 }, (_, j) => -A + 2 * A * j / 40), th = 1.4;
  const front = ys.map(y => P(surf(y, A), y)), back = ys.slice().reverse().map(y => P(surf(y, A) + th, y));
  el('rect', { x: X(th / 2) - 4, y: Y(-A), width: 8, height: Math.max(0, railY - Y(-A)), fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 1 }, g);
  el('polygon', { points: [...front, ...back].map(q => q.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'url(#silver34)', stroke: '#4f5861', 'stroke-width': 1 }, g);
  for (let y = -A + 1.5; y < A; y += 2.2) el('line', { x1: X(surf(y, A) + th), y1: Y(y), x2: X(surf(y, A) + th) + 7, y2: Y(y) - 6, stroke: '#7b858e', 'stroke-width': 1 }, g);
  el('polyline', { points: front.map(q => q.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: '#1a1a1a', 'stroke-width': 2.2 }, g);
  // 촛불
  const po = p(), fo = f(), Hpx = HO * s;
  el('rect', { x: X(-po) - 3, y: AY, width: 6, height: railY - AY, fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 0.8 }, g);
  el('rect', { x: X(-po) - 0.25 * Hpx, y: AY - 1, width: 0.5 * Hpx, height: 4, rx: 1.5, fill: '#7d6a4f' }, g);
  candle(el, g, Hpx).setAttribute('transform', `translate(${X(-po).toFixed(1)},${AY.toFixed(1)})`);
  // C, F, 꼭짓점
  const marks = [];
  if (!plane) for (const [x, nm] of [[-2 * fo, 'C'], [-fo, 'F']]) { el('circle', { cx: X(x), cy: AY, r: 4.5, fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 1.5 }, g); marks.push([x, nm]); }
  el('circle', { cx: X(0), cy: AY, r: 3, fill: '#1a1a1a' }, g);
  // 광선. 불꽃 끝에서 거울까지, 반사 광선은 장면 끝까지(스크린에 닿으면 거기서 멈춤), 거울 뒤로 점선 연장선
  const R = mirrorRays(po, HO, r(), kind(), A, NR), screen = xt < 0, half = (HO + 4) * s;
  const rays = el('g', { 'clip-path': 'url(#clip34)' }, g);
  const xBehind = Math.min(behind - 2, (w - X0) / s);
  const virt = bestFocus(R) > 0;   // 반사 광선이 앞에서 모이지 않고 퍼진다
  R.forEach((q, j) => {
    const hy = q.hit[1], hs = P(surf(hy, A), hy), head = j % 3 === 1;
    ray(el, rays, P(-po, HO), hs, RAYC, { w: 1.6, head });
    let end = toEdge(hs, [q.dir[0], -q.dir[1]], w, h);
    if (screen && q.dir[0] < 0) {
      const yAt = hy + (xt - q.hit[0]) * q.dir[1] / q.dir[0];
      if (Math.abs(yAt) * s < half - 2) end = P(xt, yAt);
    }
    ray(el, rays, hs, end, RAYC, { w: 1.6, head });
    if (!virt && screen) return;
    const yb = hy + (xBehind - q.hit[0]) * q.dir[1] / q.dir[0];
    el('line', { x1: hs[0], y1: hs[1], x2: X(xBehind), y2: Y(yb), stroke: RAYC, 'stroke-width': 1.1, 'stroke-dasharray': '5 5', opacity: 0.75 }, rays);
  });
  // 도구
  const hits = heightsAt(R, xt).map(Y);
  finder(el, g, { X: X(xt), AY, half, railY, screen, ys: hits, K: Math.sqrt(K) });
  // 끌기 손잡이
  el('rect', { x: X(-po) - Math.max(10, 0.3 * Hpx), y: AY - Hpx - 4, width: 2 * Math.max(10, 0.3 * Hpx), height: Hpx + 8, fill: '#ffffff', 'fill-opacity': 0.01, 'data-drag': 'p', style: 'cursor: ew-resize' }, g);
  if (!plane) el('circle', { cx: X(-fo), cy: AY, r: 12, fill: '#ffffff', 'fill-opacity': 0.01, stroke: '#1a1a1a', 'stroke-width': 1, 'stroke-dasharray': '3 3', 'data-drag': 'r', style: 'cursor: ew-resize' }, g);
  // 이름
  const taken = [...cardBox($('scene')), ...benchBoxes($('scene')), { x: X(xt) - 10, y: AY - half - 8, width: 20, height: 2 * half + 8 }], lab = el('g', { 'pointer-events': 'none' }, g), sz = 19 * Math.sqrt(K);
  for (const [x, nm] of marks) {
    if (X(x) < 0 || X(x) > w) continue;
    place(sym(el, lab, nm, '', sz), [[X(x), AY + sz + 6], [X(x), AY - 10], [X(x) - 14, AY + sz + 6], [X(x) + 14, AY + sz + 6]], taken);
  }
  place(sym(el, lab, 'O', '', sz), [[X(-po) - 0.22 * Hpx - 12, AY - 0.4 * Hpx], [X(-po) + 0.22 * Hpx + 12, AY - 0.4 * Hpx], [X(-po), AY - Hpx - 10]], taken);
  const tn = el('text', { 'font-size': 14 * Math.sqrt(K), 'text-anchor': 'middle', fill: INK, stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, lab);
  tn.textContent = screen ? '스크린' : '핀';
  place(tn, [[X(xt), AY - half - 14], [X(xt), AY + half + 18], [X(xt) + 30, AY - half + 4], [X(xt) - 30, AY - half + 4]], taken);
  S.spread = spreadAt(R, xt);
  readout();
  drawGraph();
}

function setVal(id, v) {
  const e = $(id), lo = +e.min, hi = +e.max;
  v = Math.max(lo, Math.min(hi, v));
  if (v !== +e.value) { e.value = v; draw(); }
}

function fitted() {
  const i = imageDistance(p(), f());
  return Number.isFinite(i) && Math.abs(-xt - i) <= 1 + 1e-9;
}

function readout() {
  const plane = kind() === 'plane';
  $('pval').innerHTML = tex(`${p()}\\ \\mathrm{cm}`);
  $('r').disabled = plane;
  $('rval').innerHTML = tex(plane ? '\\infty' : `${r()}\\ \\mathrm{cm}`);
  $('fval').innerHTML = tex(plane ? 'f = \\infty' : `f = ${sig(f())}\\ \\mathrm{cm}`);
  $('pread').innerHTML = tex(`p = ${p()}\\ \\mathrm{cm}`);
  // 도구가 상 자리에서 1 cm(광학대 눈금 한 칸) 안이면 맞춘 것으로 본다. 맞추기 전에는 i를 회색으로 두고 기록하지 않는다.
  const ok = fitted();
  $('iread').innerHTML = ok ? `${xt < 0 ? '스크린' : '핀'} 자리 ${tex(`\\textcolor{#840025}{i = ${sig(-xt)}\\ \\mathrm{cm}}`)}`
    : `<span class="gray">${xt < 0 ? '스크린' : '핀'} 자리 ${tex(`i = ${sig(-xt)}\\ \\mathrm{cm}`)} 상에 맞추기 전</span>`;
  $('wread').innerHTML = Number.isFinite(S.spread) ? `흐림 폭 ${tex(`${sig(S.spread)}\\ \\mathrm{cm}`)}` : '흐림 폭 없음';
}

// 그래프. 가로 p 0–100 cm, 세로 i −100…100 cm
stage($('graphs'), k => {
  const { el, w, h } = k, L = 62, R = w - 18, T = 70, B = h - 56;
  const P = panel(k, { L, T, R, B, id: 'clip34m', xname: `${it('p')} (cm)`, yname: `${it('i')} (cm)` });
  P.set(0, 100, -100, 100, 20, 50);
  legend(k, R, T - 44, [{ mark: 'ring', color: RAYC, text: '지금' }, { mark: 'dot', color: INK, text: '기록' }]);
  G = { k, P };
  G.refKey = legend(k, R, T - 20, [{ mark: 'line', color: '#0072B2', text: '식 (34.2.2)' }, { mark: 'dash', color: '#8a8a8a', text: `${it('p')} = ${it('f')}` }]);
  G.asym = el('line', { y1: T, y2: B, stroke: '#8a8a8a', 'stroke-width': 1.4, 'stroke-dasharray': '6 4' }, P.layer);
  G.ref = el('path', { fill: 'none', stroke: '#0072B2', 'stroke-width': 2.2 }, P.layer);
  G.pts = el('g', {}, P.layer);
  G.cur = el('circle', { r: 7, fill: 'none', stroke: RAYC, 'stroke-width': 2.5 }, P.layer);
  drawGraph();
});

function drawGraph() {
  if (!G) return;
  const { k, P } = G, fo = f(), on = $('ref').checked, key = `${kind()}|${r()}`;
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  G.asym.style.display = on && Number.isFinite(fo) && fo > 0 ? '' : 'none';
  if (on) {
    G.ref.setAttribute('d', P.path(x => imageDistance(x, fo), 0.5, 100, 800));
    if (Number.isFinite(fo)) k.set(G.asym, { x1: P.gx(fo), x2: P.gx(fo) });
  }
  G.pts.replaceChildren();
  for (const q of recs) dot(k, P, q.p, q.i, q.key === key, INK, G.pts);
  k.set(G.cur, { cx: P.gx(p()), cy: P.gy(-xt) });
}

dragHub($('scene'), () => S.k.toSvg, {
  p: q => setVal('p', Math.round(-(q.x - S.X0) / S.s)),
  r: q => setVal('r', 2 * Math.round(Math.abs(q.x - S.X0) / S.s)),
  tool: q => { const [lo, hi] = toolRange(); let v = Math.round((q.x - S.X0) / S.s * 2) / 2; v = Math.max(lo, Math.min(hi, v)); if (Math.abs(v) < 1) v = v < 0 ? -1 : 1; if (v !== xt) { xt = v; draw(); } },
});
for (const id of ['kind', 'p', 'r']) $(id).addEventListener('input', () => { const [lo, hi] = toolRange(); xt = Math.max(lo, Math.min(hi, xt)); draw(); });
$('kind').addEventListener('change', () => { const [lo, hi] = toolRange(); xt = Math.max(lo, Math.min(hi, xt)); draw(); });
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 (p, i)를 찍는다. 직전 점과 거울, p, i가 모두 같으면 건너뛴다.
autoRecord({ every: 0.4, ready: () => (fitted() ? '' : '상에 맞추기 전'), take() {
  const q = { p: p(), i: -xt, key: `${kind()}|${r()}` }, last = recs[recs.length - 1];
  if (last && last.p === q.p && last.i === q.i && last.key === q.key) return false;
  recs.push(q);
  if (recs.length > 40) recs.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  for (const id of ['kind', 'p', 'r']) $(id).value = START[id];
  $('ref').checked = false; xt = START.xt; recs = []; draw();
});
