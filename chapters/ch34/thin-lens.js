// 34장 "얇은 렌즈" 시뮬레이션(2026-12-08 고침, 계산 optics.js, 그림 scenery.js, 기록 그래프 recplot.js).
// 학생이 알아내는 것 하나: 초점 거리를 모르는 렌즈도 물체 거리 p와 상 거리 i를 몇 쌍 재면 f를 구한다. 1/p + 1/i가 늘 같은 값 1/f라서
// (1/p, 1/i) 점들이 기울기 −1 직선 위에 놓이고 그 절편이 1/f다(34.4.1). 렌즈 위쪽 절반을 가려도 상은 어두워질 뿐 그대로 남는다.
// 장면: 광학대 위 얇은 렌즈와 촛불(물체 O). 불꽃 끝에서 렌즈의 여러 높이로 광선 7개가 가고 렌즈 면에서 한 번 꺾인다(optics.js lensRays).
// 상은 그려 주지 않는다. 꺾인 광선이 렌즈 뒤에서 모이면 실상, 물체 쪽으로 이은 연장선(점선)만 모이면 허상이다.
// 측정: 상 찾는 도구를 광학대 따라 끈다. 렌즈 뒤에서는 스크린(광선이 닿은 점), 물체 쪽에서는 핀(연장선이 지나는 점)이다.
// 점이 한 점으로 모이는 자리(흐림 폭이 가장 작은 자리)에서 i를 읽고(렌즈 뒤 +, 물체 쪽 −) "기록"으로 (1/p, 1/i)를 찍는다.
// 같은 렌즈의 기록이 둘 이상이면 기울기 −1 직선을 맞춰 절편 1/f와 f를 적는다. 미지 렌즈는 f를 숨기고 식 직선도 숨긴다.
// 도구가 상 자리에서 1 cm 넘게 벗어나 있으면 i를 회색 "맞추기 전"으로 두고 찍지 않는다(2026-12-09). "기록"은 연속 기록이라 켜 두면 0.4 s마다 찍는다.
// 촛불을 끌면 p, 초점을 끌면 |f|가 바뀐다. ↺는 기록을 지우고 처음 설정으로 돌린다.
import { lensFocal, imageDistance, lensRays, heightsAt, spreadAt, bestFocus, sig } from './optics.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { paints, candle, bench, ray, toEdge, sym, place, cardBox, benchBoxes, dragHub, finder } from './scenery.js';
import { panel, legend, dot, it, INK } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const HO = 10, PMAX = 100, RIGHT = 90, NR = 7, F_UNKNOWN = 16, RAYC = '#D55E00', START = { kind: 'converging', p: 45, fa: 20, xt: 50 };
const $ = id => document.getElementById(id);
const kind = () => $('kind').value, p = () => +$('p').value, fa = () => +$('fa').value, unknown = () => kind() === 'unknown';
const f = () => (unknown() ? F_UNKNOWN : lensFocal(fa(), kind()));
let S = null, G = null, xt = START.xt, recs = [];   // xt: 도구 자리(cm, 렌즈 0, 물체 쪽 −)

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
  const { el, w, h, K, fs } = S, fo = f(), conv = fo > 0, block = $('block').checked;
  S.layer.replaceChildren();
  const g = el('g', {}, S.layer);
  const railY = h - 22 - 1.2 * fs;
  document.getElementById('cliprect34').setAttribute('height', Math.max(0, railY));   // 광선은 광학대 위에서 끝난다
  const s = Math.min((w - 24) / (PMAX + 6 + RIGHT), (railY - 30) / (2 * (HO + 8)) * 2.2);
  const X0 = 12 + (PMAX + 6) * s, AY = Math.max(0.52 * railY, railY - 26 * s), A = Math.min(14, (AY - 14) / s, (railY - AY - 6) / s);
  const X = x => X0 + x * s, Y = y => AY - y * s, P = (x, y) => [X(x), Y(y)];
  S.X0 = X0; S.s = s;
  bench(el, g, { X, s, y: railY, x0: -(PMAX + 5), x1: (w - X0) / s - 2, fs, both: true });
  el('line', { x1: 0, y1: AY, x2: w, y2: AY, stroke: '#8a8a8a', 'stroke-width': 1.2 }, g);
  // 렌즈(|f|가 작을수록 두껍게)
  const af = Math.abs(fo), tc = Math.max(1.2, Math.min(5, 60 / af)), te = 0.5, half = conv ? [tc / 2, te / 2] : [te / 2, tc / 2];
  el('rect', { x: X0 - 4, y: Y(-A), width: 8, height: Math.max(0, railY - Y(-A)), fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 1 }, g);
  const hx = y => half[0] + (half[1] - half[0]) * (y / A) ** 2, ys = Array.from({ length: 41 }, (_, j) => -A + 2 * A * j / 40);
  const pts = [...ys.map(y => P(hx(y), y)), ...ys.slice().reverse().map(y => P(-hx(y), y))];
  el('polygon', { points: pts.map(q => q.map(v => v.toFixed(1)).join(',')).join(' '), fill: 'url(#glass34)', stroke: '#3d6f8a', 'stroke-width': 1.5 }, g);
  el('rect', { x: X(-half[1]) - 3, y: Y(A) - 5, width: 2 * half[1] * s + 6, height: 5, rx: 2, fill: '#6f7881' }, g);
  el('rect', { x: X(-half[1]) - 3, y: Y(-A), width: 2 * half[1] * s + 6, height: 5, rx: 2, fill: '#6f7881' }, g);
  // 촛불
  const po = p(), Hpx = HO * s;
  el('rect', { x: X(-po) - 3, y: AY, width: 6, height: railY - AY, fill: 'url(#rail34)', stroke: '#6f7881', 'stroke-width': 0.8 }, g);
  el('rect', { x: X(-po) - 0.25 * Hpx, y: AY - 1, width: 0.5 * Hpx, height: 4, rx: 1.5, fill: '#7d6a4f' }, g);
  candle(el, g, Hpx).setAttribute('transform', `translate(${X(-po).toFixed(1)},${AY.toFixed(1)})`);
  // 초점(미지 렌즈는 숨김)
  const marks = [];
  if (!unknown()) for (const [x, nm] of [[-fo, '1'], [fo, '2']]) { el('circle', { cx: X(x), cy: AY, r: 4.5, fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 1.5 }, g); marks.push([x, nm]); }
  // 광선
  const R = lensRays(po, HO, fo, A, NR, block), screen = xt > 0, halfT = (HO + 4) * s, virt = bestFocus(R) < 0;
  const rays = el('g', { 'clip-path': 'url(#clip34)' }, g);
  R.forEach((q, j) => {
    const hs = P(0, q.hit[1]), head = j % 3 === 1;
    ray(el, rays, P(-po, HO), hs, RAYC, { w: 1.6, head });
    if (q.blocked) return;
    let end = toEdge(hs, [q.dir[0], -q.dir[1]], w, h);
    if (screen) { const yAt = q.hit[1] + xt * q.dir[1] / q.dir[0]; if (Math.abs(yAt) * s < halfT - 2) end = P(xt, yAt); }
    ray(el, rays, hs, end, RAYC, { w: 1.6, head });
    if (!virt && screen) return;
    const xb = -X0 / s, yb = q.hit[1] + xb * q.dir[1] / q.dir[0];
    el('line', { x1: hs[0], y1: hs[1], x2: X(xb), y2: Y(yb), stroke: RAYC, 'stroke-width': 1.1, 'stroke-dasharray': '5 5', opacity: 0.75 }, rays);
  });
  // 가림판(렌즈 위쪽 절반)
  if (block) {
    el('rect', { x: X0 - 5 - tc * s / 2, y: Y(A) - 6, width: 10 + tc * s, height: A * s + 6, rx: 2, fill: '#2b3036', stroke: '#111417' }, g);
  }
  // 도구
  finder(el, g, { X: X(xt), AY, half: halfT, railY, screen, ys: heightsAt(R, xt).map(Y), K: Math.sqrt(K) });
  // 끌기 손잡이
  el('rect', { x: X(-po) - Math.max(10, 0.3 * Hpx), y: AY - Hpx - 4, width: 2 * Math.max(10, 0.3 * Hpx), height: Hpx + 8, fill: '#ffffff', 'fill-opacity': 0.01, 'data-drag': 'p', style: 'cursor: ew-resize' }, g);
  for (const [x] of marks) el('circle', { cx: X(x), cy: AY, r: 12, fill: '#ffffff', 'fill-opacity': 0.01, stroke: '#1a1a1a', 'stroke-width': 1, 'stroke-dasharray': '3 3', 'data-drag': 'f', style: 'cursor: ew-resize' }, g);
  // 이름
  const taken = [...cardBox($('scene')), ...benchBoxes($('scene')), { x: X(xt) - 10, y: AY - halfT - 8, width: 20, height: 2 * halfT + 8 }], lab = el('g', { 'pointer-events': 'none' }, g), sz = 19 * Math.sqrt(K);
  for (const [x, nm] of marks) if (X(x) > 0 && X(x) < w) place(sym(el, lab, 'F', nm, sz), [[X(x), AY + sz + 8], [X(x), AY - 12], [X(x) - 16, AY + sz + 8], [X(x) + 16, AY + sz + 8]], taken);
  place(sym(el, lab, 'O', '', sz), [[X(-po) - 0.22 * Hpx - 12, AY - 0.4 * Hpx], [X(-po) + 0.22 * Hpx + 12, AY - 0.4 * Hpx], [X(-po), AY - Hpx - 10]], taken);
  const tn = el('text', { 'font-size': 14 * Math.sqrt(K), 'text-anchor': 'middle', fill: INK, stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, lab);
  tn.textContent = screen ? '스크린' : '핀';
  place(tn, [[X(xt), AY - halfT - 14], [X(xt), AY + halfT + 18], [X(xt) + 30, AY - halfT + 4], [X(xt) - 30, AY - halfT + 4]], taken);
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
  return Number.isFinite(i) && Math.abs(xt - i) <= 1 + 1e-9;
}

function readout() {
  $('pval').innerHTML = tex(`${p()}\\ \\mathrm{cm}`);
  $('fa').disabled = unknown();
  $('faval').innerHTML = unknown() ? tex('?') : tex(`${fa()}\\ \\mathrm{cm}`);
  $('pread').innerHTML = tex(`p = ${p()}\\ \\mathrm{cm}`);
  // 도구가 상 자리에서 1 cm(광학대 눈금 한 칸) 안이면 맞춘 것으로 본다. 맞추기 전에는 i를 회색으로 두고 기록하지 않는다.
  const ok = fitted();
  $('iread').innerHTML = ok ? `${xt > 0 ? '스크린' : '핀'} 자리 ${tex(`\\textcolor{#840025}{i = ${sig(xt)}\\ \\mathrm{cm}}`)}`
    : `<span class="gray">${xt > 0 ? '스크린' : '핀'} 자리 ${tex(`i = ${sig(xt)}\\ \\mathrm{cm}`)} 상에 맞추기 전</span>`;
  $('wread').innerHTML = Number.isFinite(S.spread) ? `흐림 폭 ${tex(`${sig(S.spread)}\\ \\mathrm{cm}`)}` : '흐림 폭 없음';
}

// 그래프. 가로 1/p 0–0.2 cm⁻¹, 세로 1/i −0.2…0.2 cm⁻¹
stage($('graphs'), k => {
  const { el, w, h } = k, L = 66, R = w - 18, T = 70, B = h - 56;
  const P = panel(k, { L, T, R, B, id: 'clip34l', xname: `1/${it('p')} (cm⁻¹)`, yname: `1/${it('i')} (cm⁻¹)` });
  P.set(0, 0.2, -0.2, 0.2, 0.05, 0.05);
  legend(k, R, T - 44, [{ mark: 'ring', color: RAYC, text: '지금' }, { mark: 'dot', color: INK, text: '기록' }]);
  G = { k, P };
  G.refKey = legend(k, R, T - 20, [{ mark: 'line', color: '#0072B2', text: '식 (34.4.1)' }]);
  G.ref = el('path', { fill: 'none', stroke: '#0072B2', 'stroke-width': 2.2 }, P.layer);
  G.fit = el('line', { stroke: INK, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, P.layer);
  G.pts = el('g', {}, P.layer);
  G.cur = el('circle', { r: 7, fill: 'none', stroke: RAYC, 'stroke-width': 2.5 }, P.layer);
  const tx = { 'font-size': 15, fill: INK, stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' };
  G.t1 = el('text', { x: L + 12, y: B - 34, ...tx }); G.t2 = el('text', { x: L + 12, y: B - 12, ...tx });
  drawGraph();
});

function drawGraph() {
  if (!G) return;
  const { k, P } = G, fo = f(), key = `${kind()}|${unknown() ? '' : fa()}`;
  $('ref').disabled = unknown();
  const on = $('ref').checked && !unknown();
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) G.ref.setAttribute('d', P.path(x => 1 / fo - x, 0, 0.2, 40));
  G.pts.replaceChildren();
  const same = recs.filter(q => q.key === key);
  for (const q of recs) dot(k, P, 1 / q.p, 1 / q.i, q.key === key, INK, G.pts);
  k.set(G.cur, { cx: P.gx(1 / p()), cy: P.gy(1 / xt) });
  const b = same.length >= 2 ? same.reduce((a, q) => a + 1 / q.p + 1 / q.i, 0) / same.length : null;
  G.fit.style.display = G.t1.style.display = G.t2.style.display = b === null ? 'none' : '';
  if (b !== null) {
    k.set(G.fit, { x1: P.gx(0), y1: P.gy(b), x2: P.gx(0.2), y2: P.gy(b - 0.2) });
    G.t1.innerHTML = `기록 점 절편 1/${it('f')} = ${sig(b).replace('-', '−')} cm⁻¹`;
    G.t2.innerHTML = `${it('f')} = ${sig(1 / b).replace('-', '−')} cm`;
  }
}

dragHub($('scene'), () => S.k.toSvg, {
  p: q => setVal('p', Math.round(-(q.x - S.X0) / S.s)),
  f: q => setVal('fa', Math.round(Math.abs(q.x - S.X0) / S.s)),
  tool: q => { let v = Math.round((q.x - S.X0) / S.s * 2) / 2; v = Math.max(-(PMAX + 4), Math.min(RIGHT - 3, v)); if (Math.abs(v) < 1) v = v < 0 ? -1 : 1; if (v !== xt) { xt = v; draw(); } },
});
for (const id of ['kind', 'p', 'fa', 'block']) { $(id).addEventListener('input', draw); $(id).addEventListener('change', draw); }
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 (p, i)를 찍는다. 직전 점과 렌즈, p, i가 모두 같으면 건너뛴다.
autoRecord({ every: 0.4, ready: () => (fitted() ? '' : '상에 맞추기 전'), take() {
  const q = { p: p(), i: xt, key: `${kind()}|${unknown() ? '' : fa()}` }, last = recs[recs.length - 1];
  if (last && last.p === q.p && last.i === q.i && last.key === q.key) return false;
  recs.push(q);
  if (recs.length > 40) recs.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  for (const id of ['kind', 'p', 'fa']) $(id).value = START[id];
  $('block').checked = false; $('ref').checked = false; xt = START.xt; recs = []; draw();
});
