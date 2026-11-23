// 18장 "열역학 제1법칙" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 18.5.1처럼 열 저장체 위의 단열 실린더에 기체가 들어 있고
// 피스톤 위 납 알갱이의 무게가 기체의 압력과 맞선다. 알갱이 수는 압력에 비례한다(10 kPa마다 하나).
// 기체는 처음 상태에서 경로를 따라 천천히 바뀐다. 기체가 하는 일 W = ∫p dV (18.5.2)는 p-V 도표의 경로 아래 넓이이고
// 팽창하면 양(빨간 넓이), 압축되면 음(파란 넓이)이다. 기체는 단원자 이상기체로 보고 E_int = (3/2)nRT = (3/2)pV (19.7.2, 19.2.1)로 내부 에너지를 구한다.
// 그래서 ΔE_int는 처음과 지금 상태만으로 정해지고 열은 제1법칙 (18.5.3)에서 Q = ΔE_int + W로 정해진다.
// 경로는 교재 그림 18.5.2를 따른다. 곡선 i → f(a), 등압 뒤 등적 i → a → f(b), 그 반대 순서 i → c → f(c), f에서 i로 압축(e), 시계 방향 순환(f).
// 직접 그리기에서는 p-V 도표의 점을 끌어 어떤 경로든 만들고, 장면의 피스톤을 위아래로 끌면 압력을 그대로 둔 채 부피만 바뀐다.
// 다른 경로를 보던 중에 점이나 피스톤을 끌면 그때까지 지나온 경로에 이어서 그린다. 점이 상태 i, a, f, c 가까이 오면 그 상태에 붙는다.
// 왼쪽 장면은 실린더, 피스톤, 알갱이, 열 저장체와 손잡이, 기체가 열을 받으면 위로(잃으면 아래로) 향하는 Q 화살표, 피스톤이 움직이는 쪽의 W 화살표다.
// 부피가 그대로인 구간에서는 교재처럼 피스톤을 쐐기로 고정한다. 열 저장체 손잡이는 기체 온도(pV에 비례)를 따라 돌고 기체 색은 온도가 높을수록 붉다.
// 물체·글자는 장면 높이에 맞춰 함께 키운다(배율 K). 값은 모두 닫힌 식으로 계산한다(thermo.js).
import { eint, segAt, ST, PATHS, along, polyWork, segLength } from './thermo.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, qty } from '../../core/simshell.js';

const V_MAX = 5, P_MAX = 400, V_MIN = 0.3, P_MIN = 20, RATE = 0.25, SHOT = 10, PER_ROW = 10;   // 도표 끝(L, kPa), 1×에서 도표 길이 1을 4 s에
const $ = id => document.getElementById(id);
const mode = () => $('path').value;
let s = 0, pts = [ST.i.slice()], moving = false, lastStep = [0, 0];   // s는 경로를 간 비율, pts는 직접 그린 경로 [V, p]
let S = null, D = null, ck = null;

// 지금 고른 경로를 0부터 s까지 지난 점들. 토막마다 따로 돌려준다(곡선은 잘게 나눈다).
function traced() {
  if (mode() === 'free') return [pts];
  const path = PATHS[mode()], L = path.map(segLength), total = L.reduce((a, b) => a + b, 0);
  let left = s * total;
  const out = [];
  for (let i = 0; i < path.length && left > 1e-12; i++) {
    const u = Math.min(1, left / L[i]), n = path[i].type === 'curve' ? 80 : 1, q = [];
    for (let j = 0; j <= n; j++) { const r = segAt(path[i], u * j / n); q.push([r.V, r.p]); }
    out.push(q); left -= L[i];
  }
  return out.length ? out : [[path[0].from]];
}
// 지금 상태와 W, Q, ΔE_int, 그리고 지금 움직이는 쪽(dV, dQ의 부호)
function state() {
  if (mode() === 'free') {
    const [V, p] = pts[pts.length - 1], [V0, p0] = pts[0], dE = eint(p, V) - eint(p0, V0), W = polyWork(pts);
    return { V, p, W, dE, Q: dE + W, dV: lastStep[0], dQ: lastStep[1], fixed: false };
  }
  const path = PATHS[mode()], r = along(path, s), e = 1e-4, a = along(path, Math.max(0, s - e)), b = along(path, Math.min(1, s + e));
  const seg = path[r.seg];
  return { ...r, dV: b.V - a.V, dQ: b.Q - a.Q, fixed: seg.from[0] === seg.to[0] };
}

// 한 걸음(곧은 선)의 열. ΔE_int + W
const stepHeat = ([V0, p0], [V1, p1]) => eint(p1, V1) - eint(p0, V0) + (p0 + p1) / 2 * (V1 - V0);

stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240)), GY = h - 18 * K;
  el('defs').innerHTML = `
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf0f5"/><stop offset="1" stop-color="#f8fafb"/></linearGradient>
    <linearGradient id="bench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a77f"/><stop offset="1" stop-color="#a8855d"/></linearGradient>
    <linearGradient id="res" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6067"/><stop offset="1" stop-color="#33373c"/></linearGradient>
    <linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dee3"/><stop offset="0.5" stop-color="#aab3bb"/><stop offset="1" stop-color="#7f8a94"/></linearGradient>
    <pattern id="insul" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="8" fill="#e9dcc2"/><line x1="0" y1="0" x2="0" y2="8" stroke="#c9b48f" stroke-width="2.5"/></pattern>
    <radialGradient id="shot" cx="0.35" cy="0.3" r="0.7"><stop offset="0" stop-color="#9aa1a8"/><stop offset="1" stop-color="#3e444a"/></radialGradient>
    <radialGradient id="metal" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#f4f6f8"/><stop offset="1" stop-color="#8e979f"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: GY, fill: 'url(#wall)' });
  el('rect', { x: 0, y: GY, width: w, height: h - GY, fill: 'url(#bench)' });
  el('line', { x1: 0, y1: GY, x2: w, y2: GY, stroke: '#7d6a4f', 'stroke-width': 2 });

  // 열 저장체(가열판)와 손잡이
  const cx = (w < 500 ? 0.5 : 0.64) * w, cwo = Math.min(0.3 * w, 0.48 * h),   // 실린더는 읽기 카드 오른쪽(좁은 화면에서는 아래)에
    rw = 1.45 * cwo, rh = Math.max(34, 0.12 * h), rTop = GY - rh;
  el('rect', { x: cx - rw / 2, y: rTop, width: rw, height: rh, rx: 6, fill: 'url(#res)', stroke: '#24272b', 'stroke-width': 1.2 });
  const plate = el('rect', { x: cx - cwo / 2 - 4, y: rTop - 1, width: cwo + 8, height: 7 * K, rx: 3, fill: '#6b7178', stroke: '#2a2d31' });
  const kx = cx + rw / 2 - 0.12 * rw, ky = rTop + rh / 2, kr = 0.3 * rh;
  el('circle', { cx: kx, cy: ky, r: kr, fill: 'url(#metal)', stroke: '#24272b', 'stroke-width': 1.5 });
  const mark = el('line', { x1: kx, y1: ky, x2: kx, y2: ky - 0.8 * kr, stroke: '#1a1a1a', 'stroke-width': 2.2, 'stroke-linecap': 'round' });
  for (let j = 0; j <= 6; j++) {
    const a = (-135 + 45 * j) * Math.PI / 180;
    el('line', { x1: kx + 1.2 * kr * Math.sin(a), y1: ky - 1.2 * kr * Math.cos(a), x2: kx + 1.45 * kr * Math.sin(a), y2: ky - 1.45 * kr * Math.cos(a), stroke: '#c9ced3', 'stroke-width': 1.2 });
  }
  // 단열 실린더(벽은 빗금), 바닥은 열이 지나는 얇은 판
  const wt = 9 * K, cwi = cwo - 2 * wt, inL = cx - cwi / 2, inB = rTop - 5, cTop = w < 500 ? 128 : Math.max(14, 0.05 * h);
  const dShot = cwi / (PER_ROW + 1), pH = 12 * K, pile = Math.ceil(P_MAX / SHOT / PER_ROW) * dShot * 0.88;
  const PXL = (inB - cTop - pH - pile - 6) / V_MAX, yP = V => inB - V * PXL;
  el('rect', { x: cx - cwo / 2, y: cTop, width: wt, height: inB - cTop + 5, fill: 'url(#insul)', stroke: '#8a7a5a', 'stroke-width': 1.2 });
  el('rect', { x: cx + cwo / 2 - wt, y: cTop, width: wt, height: inB - cTop + 5, fill: 'url(#insul)', stroke: '#8a7a5a', 'stroke-width': 1.2 });
  el('rect', { x: cx - cwo / 2, y: inB, width: cwo, height: 5, fill: '#7f8a94' });
  const gas = el('rect', { x: inL, width: cwi });
  const dots = el('g');
  const rnd = j => { const x = Math.sin(j * 12.9898) * 43758.5453; return x - Math.floor(x); };   // 고정된 흩뿌림
  const DOTS = Array.from({ length: 34 }, (_, j) => [0.04 + 0.92 * rnd(j + 1), 0.05 + 0.9 * rnd(j + 101)]);
  const piston = el('g', { 'data-piston': 1 }), shots = el('g'), wedges = el('g');
  for (const sgn of [1, -1]) el('path', { d: `M0,${-6 * K} l${sgn * 13 * K},${6 * K} l${-sgn * 13 * K},${6 * K} z`, fill: '#3b3f45', stroke: '#1f2226' }, wedges);   // 벽에서 안쪽으로 박는 쐐기
  // 화살표
  const arQ = bigArrow(k, COLOR.b, { bw: 8 * K, hl: 16 * K, hw: 20 * K }), arW = bigArrow(k, COLOR.a, { bw: 8 * K, hl: 16 * K, hw: 20 * K });
  const lbQ = k.label('b', 'Q'), lbW = k.label('a', 'W');
  for (const l of [lbQ, lbW]) { l.setAttribute('font-size', 22 * K); l.setAttribute('stroke', '#ffffff'); l.setAttribute('stroke-width', 4); l.setAttribute('paint-order', 'stroke'); }
  piston.style.cursor = 'ns-resize';
  piston.addEventListener('pointerdown', ev => { ev.preventDefault(); $('scene').setPointerCapture(ev.pointerId); takeOver(); drag = 'piston'; moving = true; });
  S = { el, set, K, w, h, cx, cwo, cwi, inL, inB, PXL, yP, dShot, pH, gas, dots, DOTS, piston, shots, wedges, plate, mark, kx, ky, arQ, arW, lbQ, lbW, rTop, toSvg: k.toSvg };
  draw();
});

// p-V 도표. 경로 아래 넓이(팽창은 빨강, 압축은 파랑), 지나온 경로(굵은 빨간 선), 고른 경로 전체(회색 점선), 상태 점과 이름.
stage($('graphs'), k => {
  const { el, w, h } = k, L = 70, R = w - 30, T = 40, B = h - 56;
  const X = V => L + (R - L) * V / V_MAX, Y = p => B - (B - T) * p / P_MAX;
  const fromX = x => (x - L) / (R - L) * V_MAX, fromY = y => (B - y) / (B - T) * P_MAX;
  const small = { 'font-size': 14, fill: '#555555' };
  const areas = el('g');
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.2 });
  for (let V = 0; V <= V_MAX; V++) {
    el('line', { x1: X(V), y1: B, x2: X(V), y2: B + 6, stroke: COLOR.ink });
    el('text', { x: X(V), y: B + 22, 'text-anchor': 'middle', ...small }).textContent = String(V);
  }
  for (let p = 0; p <= P_MAX; p += 100) {
    el('line', { x1: L - 6, y1: Y(p), x2: L, y2: Y(p), stroke: COLOR.ink });
    el('text', { x: L - 10, y: Y(p) + 5, 'text-anchor': 'end', ...small }).textContent = String(p);
  }
  el('text', { x: R, y: B + 44, 'text-anchor': 'end', 'font-size': 17 }).innerHTML = qty('V', 'L');
  el('text', { x: L, y: T - 12, 'font-size': 17 }).innerHTML = qty('p', 'kPa');
  const path = el('polyline', { fill: 'none', stroke: '#9a9a9a', 'stroke-width': 2, 'stroke-dasharray': '7 6' });
  const trace = el('g'), heads = el('g'), marks = el('g');
  const dot = el('circle', { r: 8, fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 2.5, style: 'cursor: grab' });
  dot.addEventListener('pointerdown', ev => { ev.preventDefault(); $('graphs').setPointerCapture(ev.pointerId); takeOver(); drag = 'dot'; moving = true; });
  D = { el, X, Y, fromX, fromY, areas, path, trace, heads, marks, dot, toSvg: k.toSvg, L, R, T, B };
  guide(); draw();
});

// 다른 경로를 보던 중에 끌기 시작하면 지나온 경로를 이어받아 직접 그리기로 바꾼다.
function takeOver() {
  if (mode() === 'free') return;
  ck.stop();
  const seen = traced().flat();
  pts = seen.filter((q, j) => j === 0 || q[0] !== seen[j - 1][0] || q[1] !== seen[j - 1][1]);
  $('path').value = 'free'; guide();
}
let drag = null;
// 새 점을 경로에 더한다. 상태 i, a, f, c 가까이(도표에서 12 px)면 그 상태에 붙인다.
function moveTo(V, p) {
  V = Math.max(V_MIN, Math.min(V_MAX, V)); p = Math.max(P_MIN, Math.min(P_MAX, p));
  if (D) for (const q of Object.values(ST)) if (Math.hypot(D.X(q[0]) - D.X(V), D.Y(q[1]) - D.Y(p)) < 12) { [V, p] = q; }
  const last = pts[pts.length - 1];
  if (Math.abs(V - last[0]) < 1e-9 && Math.abs(p - last[1]) < 1e-9) return;
  lastStep = [V - last[0], stepHeat(last, [V, p])];
  pts.push([V, p]); draw();
}
$('graphs').addEventListener('pointermove', ev => { if (drag !== 'dot' || !D) return; const q = D.toSvg(ev); moveTo(D.fromX(q.x), D.fromY(q.y)); });
$('scene').addEventListener('pointermove', ev => { if (drag !== 'piston' || !S) return; moveTo((S.inB - S.toSvg(ev).y) / S.PXL, pts[pts.length - 1][1]); });
for (const id of ['graphs', 'scene']) for (const e of ['pointerup', 'pointercancel']) $(id).addEventListener(e, () => { drag = null; moving = false; draw(); });

// 고른 경로 전체(회색 점선)와 상태 이름
function guide() {
  if (!D) return;
  const { el, X, Y } = D, m = mode();
  $('play').disabled = m === 'free';   // 직접 그리기에서는 재생할 경로가 없다
  if (m === 'free') D.path.setAttribute('points', '');
  else D.path.setAttribute('points', PATHS[m].flatMap(seg => { const n = seg.type === 'curve' ? 80 : 1; return Array.from({ length: n + 1 }, (_, j) => segAt(seg, j / n)); })
    .map(r => `${X(r.V).toFixed(1)},${Y(r.p).toFixed(1)}`).join(' '));
  D.marks.replaceChildren();
  const show = { curve: 'if', iaf: 'iaf', icf: 'icf', back: 'if', cycle: 'iafc', free: 'iafc' }[m];
  const off = { i: [-14, -12], a: [14, -12], f: [14, 20], c: [-14, 22] };
  for (const key of show) {
    const [V, p] = ST[key];
    el('circle', { cx: X(V), cy: Y(p), r: 5.5, fill: COLOR.ink }, D.marks);
    el('text', { x: X(V) + off[key][0], y: Y(p) + off[key][1], 'text-anchor': 'middle', 'font-size': 24, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: COLOR.ink, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, D.marks).textContent = key;
  }
}

function draw() {
  if (!S || !D) return;
  const st = state(), { el, set, K } = S;
  // 도표. 토막(직접 그리기는 같은 쪽으로 움직인 걸음들)마다 경로 아래 넓이를 칠한다.
  const { X, Y } = D, segs = traced();
  D.areas.replaceChildren(); D.trace.replaceChildren(); D.heads.replaceChildren();
  const runs = [];
  for (const q of segs) for (let j = 1; j < q.length; j++) {
    const sg = Math.sign(q[j][0] - q[j - 1][0]), cur = runs[runs.length - 1];
    if (cur && cur.sg === sg) cur.q.push(q[j]); else runs.push({ sg, q: [q[j - 1], q[j]] });
  }
  for (const r of runs) {
    if (!r.sg) continue;
    const poly = r.q.map(([V, p]) => `${X(V).toFixed(1)},${Y(p).toFixed(1)}`).concat([`${X(r.q[r.q.length - 1][0]).toFixed(1)},${Y(0)}`, `${X(r.q[0][0]).toFixed(1)},${Y(0)}`]);
    el('polygon', { points: poly.join(' '), fill: r.sg > 0 ? COLOR.c : COLOR.a, 'fill-opacity': r.sg > 0 ? 0.16 : 0.2, stroke: 'none' }, D.areas);
  }
  const all = segs.flat();
  el('polyline', { points: all.map(([V, p]) => `${X(V).toFixed(1)},${Y(p).toFixed(1)}`).join(' '), fill: 'none', stroke: COLOR.c, 'stroke-width': 3.5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, D.trace);
  // 다 지난 토막 가운데에 방향 화살촉
  if (mode() !== 'free') for (const q of segs) {
    const m = q[Math.floor((q.length - 1) / 2)], n = q[Math.min(q.length - 1, Math.floor((q.length - 1) / 2) + 1)];
    const [x0, y0, x1, y1] = [X(m[0]), Y(m[1]), X(n[0]), Y(n[1])], len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 1e-6 || Math.hypot(X(q[q.length - 1][0]) - X(q[0][0]), Y(q[q.length - 1][1]) - Y(q[0][1])) < 40) continue;   // 짧은 토막에는 달지 않는다
    const ux = (x1 - x0) / len, uy = (y1 - y0) / len, cxh = (x0 + x1) / 2, cyh = (y0 + y1) / 2;
    el('path', { d: `M${cxh + 9 * ux},${cyh + 9 * uy} L${cxh - 7 * ux + 7 * uy},${cyh - 7 * uy - 7 * ux} L${cxh - 7 * ux - 7 * uy},${cyh - 7 * uy + 7 * ux} Z`, fill: COLOR.c }, D.heads);
  }
  set(D.dot, { cx: X(st.V), cy: Y(st.p) });
  D.dot.style.cursor = 'grab';
  // 장면. 기체 높이는 V에 비례하고 알갱이 수는 p에 비례한다.
  const y = S.yP(st.V), heat = Math.min(1, st.p * st.V / 1200);
  set(S.gas, { y, height: S.inB - y, fill: `rgb(${Math.round(196 + 50 * heat)},${Math.round(222 - 30 * heat)},${Math.round(242 - 80 * heat)})` });
  S.dots.replaceChildren();
  for (const [fx, fy] of S.DOTS) el('circle', { cx: S.inL + fx * S.cwi, cy: S.inB - fy * (S.inB - y), r: 2.4 * Math.sqrt(K), fill: '#4a5866', 'fill-opacity': 0.55 }, S.dots);
  S.piston.replaceChildren();
  el('rect', { x: S.inL, y: y - S.pH, width: S.cwi, height: S.pH, rx: 2, fill: 'url(#steel)', stroke: '#5b646c', 'stroke-width': 1.2 }, S.piston);
  S.shots.replaceChildren();
  const n = Math.round(st.p / SHOT), d = S.dShot;
  for (let j = 0; j < n; j++) {
    const row = Math.floor(j / PER_ROW), col = j % PER_ROW, x = S.inL + d * (col + 1);
    el('circle', { cx: x, cy: y - S.pH - d * 0.46 - row * d * 0.88, r: d * 0.46, fill: 'url(#shot)' }, S.shots);
  }
  // 쐐기(부피가 그대로인 구간)
  S.wedges.style.display = st.fixed && mode() !== 'free' && s > 0 && s < 1 ? '' : 'none';
  [...S.wedges.children].forEach((e, j) => e.setAttribute('transform', `translate(${(j ? S.inL + S.cwi : S.inL).toFixed(1)},${(y - S.pH / 2).toFixed(1)})`));
  // 열 저장체 윗면 색(열이 기체로 가면 붉게, 기체에서 오면 파랗게)과 손잡이(기체 온도를 따라)
  const live = moving || (s > 0 && s < 1 && mode() !== 'free'), dir = live ? Math.sign(st.dQ) : 0;   // 경로 끝에 닿으면 화살표를 거둔다
  S.plate.setAttribute('fill', dir > 0 ? '#e0582f' : dir < 0 ? '#4f8fc9' : '#6b7178');
  S.mark.setAttribute('transform', `rotate(${(-135 + 270 * heat).toFixed(1)} ${S.kx.toFixed(1)} ${S.ky.toFixed(1)})`);
  // Q 화살표(실린더 바닥 가운데), W 화살표(실린더 오른쪽, 피스톤 높이)
  const qa = Math.max(24 * K, Math.min(0.13 * S.h, 0.8 * (S.inB - y))), qx = S.cx - 0.22 * S.cwi;   // 기체가 얇으면 짧게
  if (dir > 0) S.arQ.set(qx, S.inB + 10, qx, S.inB + 10 - qa); else if (dir < 0) S.arQ.set(qx, S.inB - qa + 10, qx, S.inB + 10); else S.arQ.set(0, 0, 0, 0);
  S.lbQ.style.display = dir ? '' : 'none';
  set(S.lbQ, { x: qx - 24 * K, y: S.inB - 0.35 * qa });
  const wd = live ? Math.sign(st.dV) : 0, wx = S.cx + S.cwo / 2 + 24 * K, wy = y - S.pH / 2, wa = 0.14 * S.h;
  if (wd) S.arW.set(wx, wy + (wd > 0 ? wa / 2 : -wa / 2), wx, wy - (wd > 0 ? wa / 2 : -wa / 2)); else S.arW.set(0, 0, 0, 0);
  S.lbW.style.display = wd ? '' : 'none';
  set(S.lbW, { x: wx + 24 * K, y: wy + 8 * K });
  $('Wval').innerHTML = tex(`W = ${fmt(st.W, 0)}\\ \\mathrm{J}`);
  $('Qval').innerHTML = tex(`Q = ${fmt(st.Q, 0)}\\ \\mathrm{J}`);
  $('Eval').innerHTML = tex(`\\textcolor{#840025}{\\Delta E_{int} = Q - W = ${fmt(st.dE, 0)}\\ \\mathrm{J}}`);
}

function reset() { s = 0; pts = [ST.i.slice()]; lastStep = [0, 0]; draw(); }
ck = clock({
  step(dt) {
    if (mode() === 'free') return false;
    const total = PATHS[mode()].map(segLength).reduce((a, b) => a + b, 0);
    s = Math.min(1, s + RATE * Math.max(0, dt) / total); draw();
    return s < 1;
  },
  reset,
  ended: () => mode() !== 'free' && s >= 1,
});
$('path').addEventListener('change', () => { ck.stop(); reset(); guide(); draw(); });
guide(); reset();
