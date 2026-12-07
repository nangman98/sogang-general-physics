// 14장 "정지 유체의 압력" 시뮬레이션(공용 틀 core/simshell.js). 위가 열린 세 그릇(곧은 관, 위가 넓은 깔때기, 어깨가 있는 병)에 같은 액체를
// 같은 높이까지 채웠다. 그릇 깊이는 11 m이고 수면은 대기압 p0이 누른다. 액체는 교재 표 14.1.1의 물, 바닷물, 수은에서 고른다.
// 압력 센서(교재 그림 14.1.1)를 끌어 어느 그릇의 어느 점에나 둔다(깊이 0–10 m). 센서 둘레 여덟 화살표는 사방에서 센서를 누르는 힘이고
// 길이가 모두 같다(압력은 방향이 없다). 센서의 깊이 h를 지나는 점선은 세 그릇을 가로지른다. 같은 점선 위라면 그릇 모양이나 가로 위치와 관계없이 압력이 같다.
// 오른쪽 그래프는 세로축이 왼쪽 깊이 자와 같은 깊이 h이고 가로축이 압력 p다. 빨간 직선이 빨간 식 p = p0 + ρgh이고,
// 센서 깊이에서 회색 막대(대기압 p0)와 빨간 막대(액체가 누르는 ρgh)를 이어 그린다. 막대 끝이 절대 압력이다.
// 좁은 화면에서는 그래프를 그릇 아래에 같은 축척으로 둔다.
// 깊이는 slider나 센서 끌기로 바꾼다(0.1 m 단위). 그릇과 가로 위치는 끌기로만 고른다. 장면 축척은 가로세로 같다.
// 읽기 칸은 절대 압력 p(빨간 식)와 계기 압력 ρgh다. 크기와 글자는 장면 높이에 맞춰 키운다(배율 K).
import { P0, LIQUIDS, pressure } from './fluids.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, bigArrow, minus, qty } from '../../core/simshell.js';
import { paints, sym, draggable } from './scene.js';

const HMAX = 10, VD = 11, RIM = 0.7, GAP = 1.2;   // m. 센서가 갈 수 있는 깊이, 그릇 깊이, 수면 위로 솟은 테두리, 그릇 사이
const $ = id => document.getElementById(id);
const liq = () => LIQUIDS[$('liq').value], depth = () => Number($('h').value);
// 그릇 셋. hw(d)는 수면에서 깊이 d(m, 아래가 +, 테두리는 −RIM)인 곳의 안쪽 반폭(m)이다.
const VESSELS = [
  { hw: () => 0.8 },
  { hw: d => 0.8 + 1.4 * (VD - d) / (VD + RIM) },
  { hw: d => (d >= 3.6 ? 2.0 : d >= 2.4 ? 0.6 + 1.4 * (d - 2.4) / 1.2 : 0.6) },
];
{ let x = 0; for (const v of VESSELS) { const m = Math.max(v.hw(-RIM), v.hw(VD), v.hw(5)); v.c = x + m; x += 2 * m + GAP; VESSELS.W = x - GAP; } }
const probe = { i: 2, u: 0 };   // 그릇 번호와 그릇 가운데에서 잰 가로 위치(m)
let S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240));
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room14)' });
  readout();   // 읽기 칸의 높이를 재기 전에 내용을 채운다
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const cb = rb.bottom - box.top, narrow = w < 600, rulerW = 70 * K, fs = 13 * Math.sqrt(K);
  // 배치. 넓은 화면은 그릇 | 그래프를 나란히(세로축 공유), 좁은 화면은 그릇 위, 그래프 아래.
  let PXM, Ys, Yb, X0, gx0, gx1, gYs, gYb;
  if (!narrow) {
    const GW = Math.min(470, 0.36 * w), gapG = 90 * K;
    Yb = h - 34 * K;
    PXM = Math.min((Yb - cb - 16) / (VD + RIM), (w - 24 - GW - gapG - rulerW) / VESSELS.W);
    Ys = Yb - VD * PXM;
    X0 = Math.max(12, (w - (rulerW + VESSELS.W * PXM + gapG + GW)) / 2) + rulerW;
    gx0 = X0 + VESSELS.W * PXM + gapG; gx1 = gx0 + GW; gYs = Ys; gYb = Yb;
  } else {
    const below = 2.6 * fs + 30;
    PXM = Math.min((w - 24 - rulerW) / VESSELS.W, (h - cb - 16 - 40 - below) / (2 * VD + RIM));
    Ys = cb + 16 + Math.max(RIM * PXM, 28 * K); Yb = Ys + VD * PXM;
    X0 = (w - VESSELS.W * PXM - rulerW) / 2 + rulerW;
    gx0 = X0; gx1 = w - 20; gYs = Yb + 40; gYb = gYs + VD * PXM;
  }
  el('rect', { x: 0, y: Yb, width: w, height: narrow ? 6 : h - Yb, fill: 'url(#floor14)' });
  el('line', { x1: 0, y1: Yb, x2: w, y2: Yb, stroke: '#9c8a6c', 'stroke-width': 2 });
  S = { k, el, set: k.set, K, w, h, Ys, Yb, PXM, X0, gx0, gx1, gYs, gYb, fs, narrow,
    fills: el('g'), glass: el('g'), ruler: el('g'), graph: el('g'), line: el('line', { stroke: '#555555', 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }), probe: el('g') };
  // 그릇 벽(유리). 안쪽 반폭을 따라 왼쪽·오른쪽 벽과 바닥을 그린다.
  const wall = 4 * Math.sqrt(K);
  for (const v of VESSELS) {
    const L = [], R = [];
    for (let i = 0; i <= 60; i++) { const d = -RIM + (VD + RIM) * i / 60; L.push([vx(v, -v.hw(d) - 0.08), Ys + d * PXM]); R.push([vx(v, v.hw(d) + 0.08), Ys + d * PXM]); }
    const P = [...L, [L.at(-1)[0], Yb], [R.at(-1)[0], Yb], ...R.reverse()];
    el('polyline', { points: P.map(p => p.map(c => c.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: '#8fa4b8', 'stroke-width': wall, 'stroke-linejoin': 'round' }, S.glass);
  }
  // 깊이 자. 0이 수면이고 아래로 1 m마다 눈금, 2 m마다 숫자.
  const rx = X0 - 44 * K;
  el('line', { x1: rx, y1: Ys, x2: rx, y2: Yb, stroke: '#444b52', 'stroke-width': 1.5 }, S.ruler);
  for (let d = 0; d <= VD; d++) {
    const Y = Ys + d * PXM;
    el('line', { x1: rx - (d % 2 ? 4 : 7) * K, y1: Y, x2: rx, y2: Y, stroke: '#444b52', 'stroke-width': 1.3 }, S.ruler);
    if (d % 2 === 0) el('text', { x: rx - 10 * K, y: Y + fs * 0.35, 'text-anchor': 'end', 'font-size': fs, fill: '#444b52' }, S.ruler).textContent = String(d);
  }
  el('text', { x: rx, y: Ys - 10 * K, 'text-anchor': 'middle', 'font-size': 15 * Math.sqrt(K) }, S.ruler).innerHTML = qty('h', 'm');
  // 수면 위 대기압 이름
  sym(el, '#555555', 'p', '0', 17 * K).setAttribute('transform', `translate(${(vx(VESSELS[1], 0)).toFixed(1)},${(Ys - 0.25 * PXM - 4).toFixed(1)})`);
  // 센서. 쇠 통 안에 피스톤과 용수철(교재 그림 14.1.1b). 사방을 누르는 힘 화살표 여덟 개.
  const r = 11 * K;
  S.arrows = [];
  for (let i = 0; i < 8; i++) S.arrows.push(bigArrow(k, COLOR.b, { bw: 4 * K, hl: 9 * K, hw: 11 * K }));
  for (const a of S.arrows) S.probe.appendChild(a.g);
  S.body = el('g', {}, S.probe);
  el('rect', { x: -r, y: -0.62 * r, width: 2 * r, height: 1.24 * r, rx: 0.3 * r, fill: 'url(#steelv14)', stroke: '#4c565f', 'stroke-width': 1.2 }, S.body);
  el('rect', { x: -r - 2, y: -0.5 * r, width: 0.32 * r, height: r, fill: COLOR.c }, S.body);
  let zz = `M${-0.6 * r},0`;
  for (let i = 1; i <= 6; i++) zz += ` L${(-0.6 + 1.35 * i / 6) * r},${(i % 2 ? -0.32 : 0.32) * r}`;
  el('path', { d: zz, fill: 'none', stroke: '#3b4248', 'stroke-width': 1.3 }, S.body);
  S.grip = el('circle', { r: 2.2 * r, fill: '#ffffff', 'fill-opacity': 0.01 }, S.probe);
  draggable($('scene'), S.grip, k.toSvg, { move: p => {
    const d = Math.max(0, Math.min(HMAX, Math.round((p.y - S.Ys) / S.PXM * 10) / 10));
    // 포인터 가로 위치에 가장 가까운 그릇. 그 깊이의 안쪽 반폭 안으로 들인다.
    const X = (p.x - S.X0) / S.PXM;
    let best = 0;
    VESSELS.forEach((v, i) => { if (Math.abs(X - v.c) - v.hw(d) < Math.abs(X - VESSELS[best].c) - VESSELS[best].hw(d)) best = i; });
    probe.i = best; probe.u = X - VESSELS[best].c;
    if (d !== depth()) $('h').value = d;
    draw();
  } });
  draw();
});

function vx(v, u) { return S.X0 + (v.c + u) * S.PXM; }
// 압력 축 끝값과 눈금 간격(kPa). 그릇 바닥의 압력을 6칸 이하로 담는 10·20·25·50·100·200·250·500 단위.
function pAxis() {
  const m = pressure(P0, liq().rho, VD) / 1e3;
  for (const st of [10, 20, 25, 50, 100, 200, 250, 500]) if (m / st <= 6) return [Math.ceil(m / st - 1e-9) * st, st];
  return [Math.ceil(m / 1000) * 1000, 1000];
}

function draw() {
  if (!S) return;
  const { el, set, K, Ys, PXM, gx0, gx1, gYs, gYb, fs } = S, L = liq(), d = depth(), p = pressure(P0, L.rho, d), id = $('liq').value;
  // 액체. 수면(깊이 0)부터 바닥까지 안쪽 반폭을 따라 채운다.
  S.fills.replaceChildren();
  for (const v of VESSELS) {
    const Lp = [], Rp = [];
    for (let i = 0; i <= 50; i++) { const dd = VD * i / 50; Lp.push(`${vx(v, -v.hw(dd)).toFixed(1)},${(Ys + dd * PXM).toFixed(1)}`); Rp.push(`${vx(v, v.hw(dd)).toFixed(1)},${(Ys + dd * PXM).toFixed(1)}`); }
    el('polygon', { points: [...Lp, ...Rp.reverse()].join(' '), fill: `url(#${id === 'water' ? 'water14' : id === 'sea' ? 'sea14' : 'mercury14'})` }, S.fills);
    el('line', { x1: vx(v, -v.hw(0)), y1: Ys, x2: vx(v, v.hw(0)), y2: Ys, stroke: '#ffffff', 'stroke-width': 2, opacity: 0.8 }, S.fills);
  }
  // 센서 자리. 그 깊이의 안쪽 반폭 안으로 들인다.
  const v = VESSELS[probe.i], room = Math.max(0, v.hw(d) - 0.35);
  probe.u = Math.max(-room, Math.min(room, probe.u));
  const X = vx(v, probe.u), Y = Ys + d * PXM, gy = gYs + d * PXM;
  // 넓은 화면에서 깊이 점선은 그래프 세로축 숫자 앞에서 끊는다(칸 안 점선은 그래프에서 따로 긋는다).
  set(S.line, { x1: S.X0 - 44 * K, y1: Y, x2: S.narrow ? S.X0 + VESSELS.W * PXM : gx0 - 12 - 2.2 * fs, y2: Y });
  // 사방을 누르는 힘. 길이는 압력에 비례하고 그릇 바닥의 압력에서 28K px이다.
  const pm = pressure(P0, L.rho, VD), len = 28 * K * p / pm, r0 = 14 * K, on = $('arrows').checked;
  S.arrows.forEach((a, i) => {
    const t = i * Math.PI / 4, c = Math.cos(t), s = Math.sin(t);
    a.set((r0 + len) * c, (r0 + len) * s, r0 * c, r0 * s);
    a.g.style.display = on ? '' : 'none';
  });
  set(S.probe, { transform: `translate(${X.toFixed(1)},${Y.toFixed(1)})` });
  // 그래프. 세로축은 깊이(왼쪽 자와 같은 축척), 가로축은 압력.
  S.graph.replaceChildren();
  const g = S.graph, [top, st] = pAxis(), xp = q => gx0 + (gx1 - gx0) * q / top, ink = '#1a1a1a';
  el('rect', { x: gx0, y: gYs, width: gx1 - gx0, height: gYb - gYs, fill: '#ffffff', stroke: ink, 'stroke-width': 1.2 }, g);
  for (let q = 0; q <= top + 1e-9; q += st) {
    el('line', { x1: xp(q), y1: gYb, x2: xp(q), y2: gYb + 5, stroke: ink }, g);
    el('text', { x: xp(q), y: gYb + 7 + fs, 'text-anchor': 'middle', 'font-size': fs, fill: '#555555' }, g).textContent = minus(q);
  }
  for (let dd = 0; dd <= VD; dd += 2) {
    const yy = gYs + dd * PXM;
    el('line', { x1: gx0 - 5, y1: yy, x2: gx0, y2: yy, stroke: ink }, g);
    el('text', { x: gx0 - 8, y: yy + fs * 0.35, 'text-anchor': 'end', 'font-size': fs, fill: '#555555' }, g).textContent = String(dd);
  }
  el('text', { x: gx1, y: gYb + 10 + 2.2 * fs, 'text-anchor': 'end', 'font-size': 15 * Math.sqrt(K) }, g).innerHTML = qty('p', 'kPa');
  el('text', { x: gx0, y: gYs - 10 * K, 'text-anchor': 'middle', 'font-size': 15 * Math.sqrt(K) }, g).innerHTML = qty('h', 'm');
  const x0 = xp(P0 / 1e3);
  el('line', { x1: x0, y1: gYs, x2: x0, y2: gYb, stroke: '#8a8a8a', 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }, g);
  el('line', { x1: x0, y1: gYs, x2: xp(pm / 1e3), y2: gYb, stroke: COLOR.c, 'stroke-width': 3 }, g);
  if (!S.narrow) el('line', { x1: gx0, y1: gy, x2: gx1, y2: gy, stroke: '#555555', 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, g);
  // 센서 깊이의 막대. 대기압 p0(회색) + 액체가 누르는 ρgh(빨강)
  const bh = 18 * K, xpp = xp(p / 1e3);
  el('rect', { x: gx0, y: gy - bh / 2, width: x0 - gx0, height: bh, fill: '#9aa3ad' }, g);
  if (xpp - x0 > 0.5) el('rect', { x: x0, y: gy - bh / 2, width: xpp - x0, height: bh, fill: COLOR.c, 'fill-opacity': 0.35, stroke: COLOR.c, 'stroke-width': 1 }, g);
  const lab = (x, y, base, sub, col) => { const t = sym(el, col, base, sub, 16 * K, g); set(t, { x, y }); return t; };
  if (x0 - gx0 > 22 * K) lab((gx0 + x0) / 2, gy - bh / 2 - 6 * K, 'p', '0', '#4a525a');
  if (xpp - x0 > 40 * K) lab((x0 + xpp) / 2, gy - bh / 2 - 6 * K, 'ρgh', '', COLOR.c);
  el('circle', { cx: xpp, cy: gy, r: 6 * Math.sqrt(K), fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 1.5 }, g);
  $('hval').innerHTML = tex(`${fmt(d, 1)}\\ \\mathrm{m}`);
  $('rhoval').innerHTML = tex(`\\rho = ${(L.rho / 1e3).toFixed(L.rho < 1e4 ? 3 : 1)}\\times10^{3}\\ \\mathrm{kg/m^3}`);
  readout();
}
// 읽기 칸. 절대 압력 p(빨간 식)와 계기 압력 ρgh.
function readout() {
  const p = pressure(P0, liq().rho, depth());
  $('pval').innerHTML = `절대 압력 ${tex(`\\textcolor{#840025}{p = ${fmt(p / 1e3, 1)}\\ \\mathrm{kPa}}`)}`;
  $('gval').innerHTML = `계기 압력 ${tex(`\\rho g h = ${fmt((p - P0) / 1e3, 1)}\\ \\mathrm{kPa}`)}`;
}

$('h').addEventListener('input', draw);
$('liq').addEventListener('change', draw);
$('arrows').addEventListener('change', draw);
