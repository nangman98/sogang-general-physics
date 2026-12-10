// 33장 "전자기파" 시뮬레이션(2026-12-08 다시 만듦, 계산 em.js, 기록 그래프 recplot.js).
// 학생이 알아내는 것 하나: 안테나의 장은 거리 x만큼 x/c 늦게 도착하므로 이웃한 마루 사이 거리(파장)는 λ = c/f다.
// 장면: 왼쪽 송신 안테나의 전하가 진동수 f로 위아래로 흔들린다(↺ 뒤 ▶로 흔들기 시작). 안테나가 시각 τ에 내보낸 장은 x만큼 떨어진 점에
// 시각 τ + x/c에 도착한다(em.js fieldAt). 그래서 장은 안테나에서 오른쪽으로 퍼져 나가고 한 진동수로 오래 흔들면 x축 위
// 전기장은 E = E_m sin(kx − ωt) (33.1.1), 자기장은 같은 위상의 B = E/c (33.1.5)가 된다. 도중에 f를 바꾸면 새 파장이 안테나에서부터 퍼진다.
// 측정 1: 수신기 P1, P2를 x축 위로 끌어 놓으면 둘이 잰 E–t가 오른쪽 위 그래프에 기록되고 장이 처음 도착한 시각(|E|가 E_m의 5%를 넘는 때)을
// 찍는다. 읽기 칸은 두 수신기 사이 거리 x2 − x1, 도착 시각 차 t2 − t1, 그 비를 보인다. 이미 장이 와 있는 곳으로 옮기면 도착 시각은 ↺ 뒤에 다시 잰다.
// 측정 2: x축 아래 자의 두 표시를 끌어 이웃한 마루에 맞추면 그 사이 길이 ℓ가 나온다. "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (f, ℓ)를
// 오른쪽 아래 그래프에 찍고 교재 식 λ = c/f 곡선을 겹친다(체크, 처음에는 끔). ℓ가 파장에서 0.1 m 넘게 벗어나 있으면 ℓ를 회색으로 두고 찍지 않는다.
// ↺는 안테나를 멈추고(t = 0) 설정을 처음 값으로 돌리고 기록을 지운다. 시간은 1× 배속에서 화면 1 s가 10 ns다.
import { C, antenna, retune, fieldAt, emitted, crossing, sig } from './em.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { panel, legend, dot, it, sb, INK, SERIF } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const XMAX = 12, NS = 48, NSPEED = 10, WIN = 50, THR = 0.05, MAXREC = 30;   // m, 화살표 수, ns/화면 s, 그래프 창(ns), 도착 문턱
const EC = '#009E73', BC = '#CC79A7', PC = ['#0072B2', '#D55E00'];
const $ = id => document.getElementById(id);
const fMHz = () => +$('f').value;
const START = { f: 100, probes: [2, 6], marks: [1, 3] };
let t = 0, ant = antenna(START.f * 1e6), S = null, G = null, recs = [];
let probes = START.probes.map(x => ({ x, tA: null, prev: 0, stale: false, trace: [] }));
let marks = [...START.marks];
const E = x => fieldAt(ant, x, t * 1e-9);   // E/E_m

// SVG 글 수(유효숫자 3자리, 음수 U+2212, 지수는 위첨자)
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
const txt = x => sig(x).replace(/\\times10\^\{(-?\d+)\}/, (_, e) => '×10' + e.split('').map(c => SUP[c]).join('')).replace('-', '−');

function newRun() {
  t = 0; ant = antenna(fMHz() * 1e6);
  for (const p of probes) Object.assign(p, { tA: null, prev: 0, stale: false, trace: [[0, 0]] });
}

stage($('scene'), k => {
  const { el, w, h } = k;
  const q = Math.sqrt(Math.max(1, Math.min(1.8, Math.min(h, 0.75 * w) / 260)));
  el('defs').innerHTML = `<linearGradient id="sky33e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f7"/><stop offset="1" stop-color="#fafbfd"/></linearGradient>
    <linearGradient id="rod33e" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d868f"/><stop offset="0.45" stop-color="#e6eaee"/><stop offset="1" stop-color="#5f6870"/></linearGradient>
    <linearGradient id="box33e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b636b"/><stop offset="1" stop-color="#2f343a"/></linearGradient>
    <radialGradient id="q33e" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#fff3d1"/><stop offset="1" stop-color="#E69F00"/></radialGradient>
    <linearGradient id="rule33e" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf3d6"/><stop offset="1" stop-color="#e9d9a2"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#sky33e)' });
  readout();
  const card = $('scene').parentNode.querySelector('.readout'), cb = card.getBoundingClientRect(), sb0 = $('scene').getBoundingClientRect();
  const cardB = cb.height ? cb.bottom - sb0.top : 110;
  const X0 = 64 * q, X1 = w - 26 * q, sx = (X1 - X0) / XMAX;
  let A = Math.min(0.2 * h, 95 * q);
  const RH = 30 * q, below = 18 * q + RH + 34 * q;   // 자와 그 아래 글
  let AY = cardB + 40 * q + A;
  if (AY + A + below > h - 6) { A = Math.max(30, (h - 6 - below - cardB - 40 * q) / 2); AY = cardB + 40 * q + A; }
  AY = Math.min(AY + 0.25 * Math.max(0, h - 6 - below - AY - A), h - 6 - below - A);
  const P3 = (x, y, z) => [X0 + x * sx - 0.55 * z, AY - y + 0.4 * z];
  S = { k, el, w, h, q, A, X0, X1, sx, AY, P3, RY: AY + A + 18 * q, RH };
  // 축(x, y, z)
  el('line', { x1: X0, y1: AY, x2: X1 + 14 * q, y2: AY, stroke: INK, 'stroke-width': 1.3, 'marker-end': 'url(#h-ink)' });
  const axn = (s, x, y) => { const t2 = el('text', { x, y, 'font-size': 18 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }); t2.textContent = s; };
  axn('x', X1 + 12 * q, AY - 10 * q);
  // 바닥 받침과 안테나(금속 막대, 아래 급전 상자)
  const top = AY - A - 4 * q, bot = AY + A + 4 * q;
  el('rect', { x: X0 - 22 * q, y: bot, width: 44 * q, height: 16 * q, rx: 3 * q, fill: 'url(#box33e)', stroke: '#1f2327' });
  el('rect', { x: X0 - 3.5 * q, y: top, width: 7 * q, height: bot - top, rx: 3 * q, fill: 'url(#rod33e)', stroke: '#4f5861', 'stroke-width': 1 });
  el('circle', { cx: X0, cy: top, r: 5 * q, fill: 'url(#rod33e)', stroke: '#4f5861' });
  S.bead = el('circle', { r: 8 * q, fill: 'url(#q33e)', stroke: INK, 'stroke-width': 1.3 });
  S.beadPlus = el('path', { stroke: INK, 'stroke-width': 1.6 * q, fill: 'none' });
  // 장
  S.curveB = el('polyline', { fill: 'none', stroke: BC, 'stroke-width': 1.6, 'stroke-opacity': 0.9 });
  S.curveE = el('polyline', { fill: 'none', stroke: EC, 'stroke-width': 1.8 });
  S.aB = Array.from({ length: NS }, () => bigArrow(k, BC, { bw: 2.4 * q, hl: 7 * q, hw: 8 * q }));
  S.aE = Array.from({ length: NS }, () => bigArrow(k, EC, { bw: 2.4 * q, hl: 7 * q, hw: 8 * q }));
  for (const a of S.aB) a.g.setAttribute('opacity', 0.75);
  // 이름 E, B
  const vec = (s, c) => { const t2 = el('text', { fill: c, 'font-size': 20 * q, 'font-weight': 700, 'font-style': 'italic', 'font-family': SERIF, 'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }); t2.textContent = s; return t2; };
  S.nE = vec('E', EC); S.nB = vec('B', BC);
  // 진행 방향 c (오른쪽 위)
  const cA = bigArrow(k, INK, { bw: 5 * q, hl: 13 * q, hw: 15 * q }), cy = Math.max(26 * q, AY - A - 34 * q);
  cA.set(X1 - 70 * q, cy, X1, cy);
  const cl = el('text', { x: X1 - 84 * q, y: cy + 6 * q, 'font-size': 20 * q, 'font-style': 'italic', 'font-family': SERIF, 'text-anchor': 'end', fill: INK }); cl.textContent = 'c';
  S.cBox = cl.getBBox(); S.cArrow = { x: X1 - 70 * q, y: cy - 8 * q, width: 70 * q, height: 16 * q };
  // 자(m 눈금)와 두 표시
  const RY = S.RY;
  el('rect', { x: X0 - 6 * q, y: RY, width: X1 - X0 + 12 * q, height: RH, rx: 3 * q, fill: 'url(#rule33e)', stroke: '#8a7a45', 'stroke-width': 1.2 });
  for (let i = 0; i <= XMAX * 10; i++) {
    const X = X0 + i / 10 * sx, big = i % 10 === 0, mid = i % 5 === 0;
    el('line', { x1: X, y1: RY, x2: X, y2: RY + (big ? 12 : mid ? 8 : 4) * q, stroke: '#3a3320', 'stroke-width': big ? 1.3 : 0.8 });
    if (big) el('text', { x: X, y: RY + RH - 4 * q, 'text-anchor': 'middle', 'font-size': 11 * q, fill: '#3a3320' }).textContent = String(i / 10);
  }
  el('text', { x: X1 + 10 * q, y: RY + RH - 4 * q, 'text-anchor': 'start', 'font-size': 12 * q, fill: '#3a3320' }).textContent = 'm';
  S.mk = marks.map(() => {
    const g = el('g', { style: 'cursor: ew-resize' });
    el('line', { x1: 0, y1: AY - A - 6 * q - RY, x2: 0, y2: 0, stroke: INK, 'stroke-width': 1.1, 'stroke-dasharray': '4 4' }, g);
    el('path', { d: `M0,0 l${-8 * q},${-12 * q} h${16 * q} z`, fill: INK, stroke: '#ffffff', 'stroke-width': 1 }, g);
    el('rect', { x: -10 * q, y: -16 * q, width: 20 * q, height: RH + 18 * q, fill: '#ffffff', 'fill-opacity': 0.01 }, g);
    return g;
  });
  S.lbar = el('path', { stroke: INK, 'stroke-width': 1.3, fill: 'none' });
  S.ltxt = el('text', { 'font-size': 15 * q, 'text-anchor': 'middle', fill: '#840025' });
  // 수신기. 축 위 고리와 위로 뻗은 막대 끝 이름표
  S.pr = probes.map((p, i) => {
    const g = el('g', { style: 'cursor: ew-resize' }), c = PC[i];
    el('line', { x1: 0, y1: 0, x2: 0, y2: -A - 18 * q, stroke: c, 'stroke-width': 2 }, g);
    el('rect', { x: -15 * q, y: -A - 40 * q, width: 30 * q, height: 22 * q, rx: 5 * q, fill: '#ffffff', stroke: c, 'stroke-width': 2 }, g);
    const t2 = el('text', { x: 0, y: -A - 24 * q, 'text-anchor': 'middle', 'font-size': 15 * q, 'font-weight': 700, fill: c }, g);
    t2.innerHTML = `P<tspan font-size="0.72em" dy="3">${i + 1}</tspan>`;
    el('circle', { r: 8 * q, fill: '#ffffff', 'fill-opacity': 0.6, stroke: c, 'stroke-width': 2.6 }, g);
    const a = bigArrow(k, EC, { bw: 5.5 * q, hl: 13 * q, hw: 15 * q });
    return { g, a };
  });
  drag(S.mk, i => v => { marks[i] = v; draw(); });
  drag(S.pr.map(p => p.g), i => v => moveProbe(i, v));
  draw();
});

// 끌기(0.05 m 단위). 처음 누른 자리와 요소 자리의 차를 유지한다.
function drag(list, onMove) {
  const svg = $('scene');
  list.forEach((g, i) => {
    let off = null;
    g.addEventListener('pointerdown', ev => {
      ev.preventDefault(); ev.stopPropagation();
      const p = S.k.toSvg(ev), m = g.transform.baseVal.consolidate()?.matrix;
      off = p.x - (m ? m.e : 0); svg.setPointerCapture(ev.pointerId);
      const mv = e => { const P = S.k.toSvg(e); onMove(i)(Math.max(0, Math.min(XMAX, Math.round((P.x - off - S.X0) / S.sx * 20) / 20))); };
      const up = () => { svg.removeEventListener('pointermove', mv); svg.removeEventListener('pointerup', up); svg.removeEventListener('pointercancel', up); };
      svg.addEventListener('pointermove', mv); svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    });
  });
}
function moveProbe(i, v) {
  v = Math.max(0.2, v);
  const p = probes[i];
  if (v === p.x) return;
  // 이미 장이 와 있는 곳(안테나가 흔들린 뒤 그 자리까지 신호가 온 곳)이면 도착 시각을 잴 수 없다.
  p.x = v; p.tA = null; p.prev = Math.abs(E(v)); p.stale = t * 1e-9 - v / C >= 0; p.trace = [[t, E(v)]];
  draw();
}

// 그래프. 위 칸 E–t(수신기 두 개), 아래 칸 λ–f 기록
stage($('graphs'), k => {
  const { el, w, h } = k, L = 62, R = w - 16, gap = 70, ph = (h - 40 - 50 - gap) / 2;
  const T1 = 40, B1 = T1 + ph, T2 = B1 + gap, B2 = T2 + ph;
  const top = panel(k, { L, T: T1, R, B: B1, id: 'clip33e1', xname: `${it('t')} (ns)`, yname: `${it('E')} (V/m)` });
  top.set(0, WIN, -1, 1);
  legend(k, R, T1 - 22, [{ mark: 'line', color: PC[1], text: sb('P', '2') }, { mark: 'line', color: PC[0], text: sb('P', '1') }]);
  const low = panel(k, { L, T: T2, R, B: B2, id: 'clip33e2', xname: `${it('f')} (MHz)`, yname: `${it('ℓ')} (m)` });
  low.set(0, 300, 0, 8);
  G = { k, top, low, R, T2 };
  G.tr = PC.map(c => el('polyline', { fill: 'none', stroke: c, 'stroke-width': 2.2, 'stroke-linejoin': 'round' }, top.layer));
  G.arr = PC.map(c => el('line', { y1: T1, y2: B1, stroke: c, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }, top.layer));
  G.dt = el('path', { stroke: INK, 'stroke-width': 1.3, fill: 'none' }, top.layer);
  G.dtl = el('text', { 'font-size': 14, 'text-anchor': 'middle', fill: INK, stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, top.layer);
  G.ref = el('path', { fill: 'none', stroke: INK, 'stroke-width': 2 }, low.layer);
  G.ref.setAttribute('d', low.path(f => 300 / f, 30, 300));
  G.pts = el('g', {}, low.layer);
  G.cur = el('circle', { r: 6.5, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, low.layer);
  drawGraphs();
});

function drawGraphs() {
  if (!G) return;
  const { k, top, low } = G, x0 = Math.max(0, t - WIN);
  top.set(+x0.toFixed(6) === x0 ? x0 : x0, x0 + WIN, -1, 1);
  probes.forEach((p, i) => {
    G.tr[i].setAttribute('points', p.trace.filter(([u]) => u >= x0 - 1).map(([u, v]) => `${top.gx(u).toFixed(1)},${top.gy(v).toFixed(1)}`).join(' '));
    const on = p.tA !== null;
    G.arr[i].style.display = on ? '' : 'none';
    if (on) k.set(G.arr[i], { x1: top.gx(p.tA), x2: top.gx(p.tA) });
  });
  const [a, b] = probes, both = a.tA !== null && b.tA !== null;
  G.dt.style.display = G.dtl.style.display = both ? '' : 'none';
  if (both) {
    const xa = top.gx(a.tA), xb = top.gx(b.tA), y = top.T + 16;
    G.dt.setAttribute('d', `M${xa},${y}H${xb}M${xa},${y - 5}v10M${xb},${y - 5}v10`);
    k.set(G.dtl, { x: (xa + xb) / 2, y: y - 6 }); G.dtl.textContent = `${txt(b.tA - a.tA)} ns`;
  }
  // 식 λ = c/f 곡선은 체크를 켰을 때만(처음에는 끈다)
  const on = $('ref').checked;
  if (G.legOn !== on) {
    G.leg?.remove(); G.legOn = on;
    G.leg = legend(k, G.R, G.T2 - 22, [...(on ? [{ mark: 'line', color: INK, text: `식 ${it('λ')} = ${it('c')}/${it('f')}` }] : []), { mark: 'ring', color: '#D55E00', text: '지금' }, { mark: 'dot', color: INK, text: '기록' }]);
  }
  G.ref.style.display = on ? '' : 'none';
  G.pts.replaceChildren();
  for (const r of recs) dot(k, low, r.f, r.l, true, INK, G.pts);
  k.set(G.cur, { cx: low.gx(fMHz()), cy: low.gy(Math.abs(marks[1] - marks[0])) });
}

function draw() {
  if (!S) return;
  const { k, A, P3, X0, sx, q, AY, RY, RH } = S, showB = $('bf').checked;
  const ce = [], cbp = [];
  for (let j = 0; j <= 480; j++) {
    const x = XMAX * j / 480, s = E(x);
    ce.push(P3(x, A * s, 0).map(v => v.toFixed(1)).join(',')); cbp.push(P3(x, 0, A * s).map(v => v.toFixed(1)).join(','));
  }
  S.curveE.setAttribute('points', ce.join(' ')); S.curveB.setAttribute('points', cbp.join(' '));
  S.curveB.style.display = showB ? '' : 'none';
  let best = { s: 0, x: 0 };
  for (let j = 0; j < NS; j++) {
    const x = XMAX * (j + 0.5) / NS, s = E(x), o = P3(x, 0, 0);
    S.aE[j].set(...o, ...P3(x, A * s, 0));
    if (showB) S.aB[j].set(...o, ...P3(x, 0, A * s)); else S.aB[j].g.style.display = 'none';
    if (x > 1 && x < 9 && Math.abs(s) > Math.abs(best.s)) best = { s, x };
  }
  // 안테나 전하(장이 안테나에서 갖는 값과 같은 쪽으로 움직인다)
  const u = emitted(ant, t * 1e-9), by = AY - 0.82 * A * u;
  k.set(S.bead, { cx: X0, cy: by });
  S.beadPlus.setAttribute('d', `M${X0 - 4.5 * q},${by}h${9 * q}M${X0},${by - 4.5 * q}v${9 * q}`);
  // 이름 E, B는 가장 큰 화살표 옆(장이 아직 작으면 숨김)
  const big = Math.abs(best.s) > 0.5;
  S.nE.style.display = big ? '' : 'none'; S.nB.style.display = big && showB ? '' : 'none';
  if (big) {
    const e = P3(best.x, A * best.s, 0), b = P3(best.x, 0, A * best.s);
    k.set(S.nE, { x: e[0] + 16 * q, y: e[1] + (best.s > 0 ? 8 : 4) * q });
    k.set(S.nB, { x: b[0] - 16 * q, y: b[1] + (best.s > 0 ? 18 : -6) * q });
  }
  // 수신기
  probes.forEach((p, i) => {
    const X = X0 + p.x * sx; k.set(S.pr[i].g, { transform: `translate(${X.toFixed(1)},${AY.toFixed(1)})` });
    S.pr[i].a.set(X, AY, X, AY - A * E(p.x));
  });
  // 자 표시와 길이 ℓ
  const xm = marks.map(m => X0 + m * sx);
  S.mk.forEach((g, i) => k.set(g, { transform: `translate(${xm[i].toFixed(1)},${RY.toFixed(1)})` }));
  const ya = RY + RH + 10 * q, l = Math.abs(marks[1] - marks[0]);
  S.lbar.setAttribute('d', `M${xm[0]},${ya - 5 * q}v${10 * q}M${xm[0]},${ya}H${xm[1]}M${xm[1]},${ya - 5 * q}v${10 * q}`);
  const mid = (xm[0] + xm[1]) / 2, tw = 70 * q;
  k.set(S.ltxt, { x: Math.max(tw / 2 + 4, Math.min(S.w - tw / 2 - 4, mid)), y: ya + 20 * q });
  // 두 표시가 이웃한 마루 사이(파장)에 0.1 m(자 작은 눈금) 안으로 맞고 장이 먼 표시까지 와 있을 때만 맞춘 것으로 본다.
  // 맞추기 전에는 ℓ를 회색으로 두고 기록하지 않는다.
  const ok = fitted();
  S.ltxt.setAttribute('fill', ok ? '#840025' : '#8a8a8a');
  S.ltxt.innerHTML = `<tspan font-style="italic" font-family="${SERIF}">ℓ</tspan> = ${txt(l)} m${ok ? '' : ' 마루에 맞추기 전'}`;
  k.set(S.ltxt, { x: Math.max(S.ltxt.getBBox().width / 2 + 4, Math.min(S.w - S.ltxt.getBBox().width / 2 - 4, mid)) });
  readout();
  drawGraphs();
}

function fitted() {
  const l = Math.abs(marks[1] - marks[0]), far = Math.max(...marks);
  return Math.abs(l - C / (fMHz() * 1e6)) <= 0.1 + 1e-9 && t * 1e-9 >= far / C;
}

function readout() {
  const [a, b] = probes, dx = b.x - a.x, both = a.tA !== null && b.tA !== null;
  $('fval').innerHTML = tex(`${fMHz()}\\ \\mathrm{MHz}`);
  $('dxval').innerHTML = tex(`x_2 - x_1 = ${sig(dx)}\\ \\mathrm{m}`);
  $('dtval').innerHTML = both ? tex(`t_2 - t_1 = ${sig(b.tA - a.tA)}\\ \\mathrm{ns}`) : `${tex('t_2 - t_1')} 도착 기다림`;
  $('cval').innerHTML = both && Math.abs(b.tA - a.tA) > 1e-6 ? tex(`\\dfrac{x_2 - x_1}{t_2 - t_1} = ${sig(dx / ((b.tA - a.tA) * 1e-9))}\\ \\mathrm{m/s}`) : tex('\\dfrac{x_2 - x_1}{t_2 - t_1}\\ \\ ');
  if (!(both && Math.abs(b.tA - a.tA) > 1e-6)) $('cval').insertAdjacentHTML('beforeend', ' —');
}

const ck = clock({
  step(dt) {
    const t0 = t; t += dt * NSPEED;
    for (const p of probes) {
      const v = E(p.x), av = Math.abs(v);
      if (p.tA === null && !p.stale) { const c = crossing(t0, p.prev, t, av, THR); if (c !== null) p.tA = c; }
      p.prev = av; p.trace.push([t, v]);
      if (p.trace.length > 4000) p.trace.splice(0, p.trace.length - 4000);
    }
    draw(); return true;
  },
  reset() {
    $('f').value = START.f; $('speed').value = '1'; $('speed').dispatchEvent(new Event('change')); $('bf').checked = true; $('ref').checked = false; probes.forEach((p, i) => { p.x = START.probes[i]; }); marks = [...START.marks]; recs = [];
    newRun(); draw();
  },
});
$('f').addEventListener('input', () => { retune(ant, t * 1e-9, fMHz() * 1e6); draw(); });
$('bf').addEventListener('change', draw);
$('ref').addEventListener('change', drawGraphs);
// 기록을 켜 두면 0.4 s마다 (f, ℓ)를 찍는다. 직전 점과 f, ℓ가 같으면 건너뛰어 가만히 있으면 점이 쌓이지 않는다.
autoRecord({ clock: ck, every: 0.4, ready: () => (fitted() ? '' : '마루에 맞추기 전'), take() {
  const l = Math.abs(marks[1] - marks[0]), f = fMHz(), last = recs[recs.length - 1];
  if (last && last.f === f && last.l === l) return false;
  recs.push({ f, l });
  if (recs.length > MAXREC) recs.shift();
  drawGraphs(); return true;
} });
newRun();
draw();
