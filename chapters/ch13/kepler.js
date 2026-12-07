// 13장 "케플러 법칙" 시뮬레이션(공용 틀 core/simshell.js). 지구(교재 표 13.5.1의 M, R) 지표의 발사대에서 위성을 처음 속력 v0,
// 지평선 위 발사각 θ로 쏜다. 공기 저항과 지구 자전은 없고 위성은 지구 중심을 향하는 중력만 받는다. 지구는 움직이지 않는다(M ≫ m).
// 왼쪽 장면은 우주에서 본 지구와 위성이다. 발사대는 지구 오른쪽 끝에 있어 θ = 0이면 위로(지평선 방향), θ = 90°이면 오른쪽으로(곧장 위로) 쏜다.
// 점선은 지금 설정으로 미리 계산한 경로이고 위성이 지나간 부분은 실선으로 남는다.
// 지표에 다시 닿지 않는 닫힌 궤도이면 타원의 두 초점 F(지구 중심)와 F′, 긴반지름 a를 그리고, 같은 시간 Δt마다 위성과 지구 중심을 잇는 선 r이
// 쓸고 간 부채꼴을 번갈아 칠한다(넓이의 법칙, 교재 그림 13.6.3a). 닫힌 궤도에서는 Δt = T/12이고 가장 최근 한 바퀴만 칠한다.
// 발사대 둘레 빨간 점선 호는 탈출 속력 v = √(2GM/R) (13.5.8)의 화살표 길이다. v0 화살표 끝이 이 호에 닿으면 어느 방향이든 궤도가 열려 위성이 돌아오지 않는다.
// 오른쪽은 같은 시간축의 r-t, v-t, A-t 그래프다(A는 출발 뒤 r이 쓸고 간 넓이). 닫힌 궤도이면 t = T, 2T에 세로 점선을 긋는다.
// 읽기 칸은 a, T(빨간 식 13.6.5로 계산), T²/a³이다. 궤도가 열리거나 지표에 닿으면 비운다.
// v0, θ는 slider나 v0 화살표 끝 손잡이를 끌어 바꾼다(손잡이는 출발 전과 끝난 뒤에 보인다). 바꾸면 처음으로 돌아간다.
// 끄는 동안에는 장면 축척을 그대로 두고, 놓으면 경로(지구 중심에서 30R 안쪽)와 화살표가 읽기 칸을 피해 들어가게 축척 사다리에서 다시 고른다.
// 시간은 시(h)로 보이고 재생은 화면 1 s에 고른 시간만큼 간다. 계산은 gravity.js의 4차 symplectic 적분이다(dt = 2 s).
// 한 번 재생하는 길이는 닫힌 궤도이면 2T, 아니면 지표에 닿을 때까지이고, 어느 쪽이든 30R까지 멀어지면 멈추며 50 h를 넘지 않는다.
// 계산(gravity.js)은 발사대를 (0, R)에 두고, 장면은 x와 y를 맞바꿔 발사대를 오른쪽에 그린다(거울상이라 도는 방향만 바뀐다).
import { GM, R_EARTH as R, escapeSpeed, period, elements, launch, at } from './gravity.js';
import { COLOR, tex, fmt, svgKit } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, qty } from '../../core/simshell.js';

const V_MAX = 13, VE = escapeSpeed(GM, R) / 1e3, RVIEW = 30, T_CAP = 50, H = 3600;
const $ = id => document.getElementById(id);
const v0 = () => Number($('v0').value), th0 = () => Number($('th').value);
const WEDGE = ['#F0E442', '#E69F00'], RC = COLOR.c, AC = '#C98A00', NAVY = '#0a1024';
const ital = s => `<tspan font-style="italic" font-family="Times New Roman, serif">${s}</tspan>`;

// 축척 사다리(px/R). 설정을 조금 바꿀 때마다 장면이 커졌다 작아지지 않도록 1·1.2·1.5·2·2.5·3·4·5·6·8 × 10^k만 쓴다.
const STEPS = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8];
const snapDown = s => { const e = 10 ** Math.floor(Math.log10(s) + 1e-9); return STEPS.filter(d => d * e <= s * (1 + 1e-9)).pop() * e; };
// 재생 길이(h). 10 h까지는 1 h, 20 h까지는 2 h, 그 위는 5 h 단위로 올린다(그래프 눈금과 맞춘다).
const roundUpH = h => Math.min(T_CAP, Math.max(1, h <= 10 ? Math.ceil(h - 1e-9) : h <= 20 ? 2 * Math.ceil(h / 2 - 1e-9) : 5 * Math.ceil(h / 5 - 1e-9)));

let run = null, t = 0, S = null, G = null, GK = null, drag = false;
// 화면 좌표. 계산 좌표 (x, y)(m)의 y를 오른쪽, x를 위로 그린다.
const px = (x, y) => S.view.cx + S.view.s * y / R, py = (x, y) => S.view.cy - S.view.s * x / R;
const pt = (x, y) => `${px(x, y).toFixed(1)},${py(x, y).toFixed(1)}`;

// 지금 설정의 궤적과 재생 길이, 부채꼴 간격을 정한다.
function plan() {
  const V = v0() * 1e3, a = th0() * Math.PI / 180, el = elements(GM, 0, R, V * Math.cos(a), V * Math.sin(a));
  const closed = V > 0 && el.bound && el.rp >= R * (1 - 1e-9);
  let path, tEnd, T = null, dt;
  if (closed) {
    T = period(GM, el.a);
    tEnd = roundUpH(2 * T / H);
    path = launch(GM, R, V, th0(), { tMax: tEnd * H, dt: 2, rStop: RVIEW * R });
    if (path.end === 'far') tEnd = roundUpH(path.t.at(-1) / H);   // 원점이 30R 밖인 궤도(v0 = 11.1 km/s)는 장면 밖으로 나가기 전에 멈춘다
    dt = T / 12;
  } else {
    path = launch(GM, R, V, th0(), { tMax: T_CAP * H, dt: 2, rStop: RVIEW * R });
    tEnd = roundUpH(path.t.at(-1) / H);
    dt = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5].find(d => d >= tEnd / 12 - 1e-9) * H;
  }
  run = { path, el, closed, T, tEnd, dt };
}

plan();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240));
  el('defs').innerHTML = `
    <radialGradient id="space13" cx="0.5" cy="0.45" r="0.8"><stop offset="0" stop-color="#1d2b4f"/><stop offset="1" stop-color="${NAVY}"/></radialGradient>
    <radialGradient id="ocean13" cx="0.62" cy="0.32" r="0.8"><stop offset="0" stop-color="#5aa5e6"/><stop offset="0.65" stop-color="#2066b0"/><stop offset="1" stop-color="#123f78"/></radialGradient>
    <radialGradient id="night13" cx="0.68" cy="0.28" r="0.95"><stop offset="0.55" stop-color="#000000" stop-opacity="0"/><stop offset="1" stop-color="#000814" stop-opacity="0.55"/></radialGradient>
    <radialGradient id="glow13" cx="0.5" cy="0.5" r="0.5"><stop offset="0.86" stop-color="#7cc4ff" stop-opacity="0.45"/><stop offset="1" stop-color="#7cc4ff" stop-opacity="0"/></radialGradient>
    <clipPath id="earthclip13"><circle r="1"/></clipPath>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#space13)' });
  // 별. 같은 크기의 장면에서는 늘 같은 자리에 찍는다.
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = el('g');
  for (let i = 0, n = Math.round(w * h / 2600); i < n; i++) el('circle', { cx: rnd() * w, cy: rnd() * h, r: 0.5 + rnd() * 1.1, fill: '#ffffff', opacity: 0.25 + rnd() * 0.6 }, stars);
  const arrowSize = { bw: 6 * K, hl: 15 * K, hw: 18 * K };
  const label = (fill, txt, size = 19 * K) => {
    const e = el('text', { fill, 'font-size': size, 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'text-anchor': 'middle',
      stroke: NAVY, 'stroke-width': 4, 'paint-order': 'stroke' });
    e.innerHTML = txt;
    return e;
  };
  S = { k, el, set: k.set, K, w, h, KV: Math.min(w, h) * 0.24 / V_MAX, label,
    preview: el('path', { fill: 'none', stroke: '#b9c6de', 'stroke-width': 2, 'stroke-dasharray': '7 6', opacity: 0.9 }),
    wedges: el('g'), guide: el('g'),
    trail: el('polyline', { fill: 'none', stroke: '#ffffff', 'stroke-width': 2.6, 'stroke-linejoin': 'round' }),
    rline: el('line', { stroke: '#ffffff', 'stroke-width': 1.6, opacity: 0.9 }),
    earth: el('g'), mark: el('g'), sat: el('g'), ring: el('g') };
  S.lr = label('#ffffff', 'r', 18 * K);
  S.v = bigArrow(k, COLOR.vel, arrowSize); S.lv = label('#8fd0ff', 'v');
  S.launch = bigArrow(k, COLOR.vel, arrowSize); S.lv0 = label('#8fd0ff', `v<tspan font-size="${Math.round(13 * K)}" dy="${Math.round(5 * K)}">0</tspan>`);
  S.arc = el('path', { fill: 'none', stroke: '#d8dde8', 'stroke-width': 1.5 }); S.lth = label('#d8dde8', 'θ', 16 * K);
  // 위성. 금빛 몸체와 위아래 태양 전지판. (0, 0)이 위성 중심이다.
  const u = 4.5 * K;
  for (const s of [-1, 1]) {
    el('line', { x1: 0, y1: 0, x2: 0, y2: s * 3.2 * u, stroke: '#c9ced6', 'stroke-width': 1.2 }, S.sat);
    el('rect', { y: s > 0 ? 1.4 * u : -3.6 * u, x: -0.75 * u, height: 2.2 * u, width: 1.5 * u, fill: '#2f5fa8', stroke: '#c9d8f0', 'stroke-width': 0.8 }, S.sat);
    el('line', { y1: s * 2.5 * u, x1: -0.75 * u, y2: s * 2.5 * u, x2: 0.75 * u, stroke: '#c9d8f0', 'stroke-width': 0.6 }, S.sat);
  }
  el('rect', { x: -u, y: -u, width: 2 * u, height: 2 * u, rx: 1.5, fill: '#e3b341', stroke: '#8a6a1c', 'stroke-width': 1 }, S.sat);
  el('line', { x1: -u * 0.2, y1: -u * 0.6, x2: -u * 0.2, y2: u * 0.6, stroke: '#9c7a22', 'stroke-width': 0.8 }, S.sat);
  // v0 화살표 끝 손잡이. 끌면 길이로 v0(0.1 km/s 단위), 방향으로 θ(1° 단위)를 정한다. 오른쪽 성분이 곧장 위, 위쪽 성분이 지평선 방향이다.
  S.grip = el('circle', { r: 10 * K, fill: '#ffffff', 'fill-opacity': 0.3, stroke: '#8fd0ff', 'stroke-width': 3, style: 'cursor: grab' });
  S.grip.addEventListener('pointerdown', ev => { ev.preventDefault(); drag = true; S.grip.setPointerCapture(ev.pointerId); S.grip.style.cursor = 'grabbing'; });
  S.grip.addEventListener('pointermove', ev => {
    if (!drag || !S.view) return;
    const p = S.k.toSvg(ev), dx = p.x - (S.view.cx + S.view.s), dy = S.view.cy - p.y;
    const v = Math.min(V_MAX, Math.round(Math.hypot(dx, dy) / S.KV * 10) / 10);
    const a = Math.max(0, Math.min(90, Math.round(Math.atan2(Math.max(dx, 0), dy) * 180 / Math.PI)));
    if (v !== v0() || a !== th0()) { $('v0').value = v; $('th').value = a; changed(true); }
  });
  for (const e of ['pointerup', 'pointercancel']) S.grip.addEventListener(e, () => { if (!drag) return; drag = false; S.grip.style.cursor = 'grab'; refit(); });
  refit();
});
stage($('graphs'), k => { GK = { hold: k.el('g'), w: k.w, h: k.h }; buildGraphs(); draw(); });

// 오른쪽 그래프. 세로축은 0과 재생 동안의 가장 큰 값을 담는 1·2·5 끝값이다. 시간 단위를 h로 고쳐 단다.
function buildGraphs() {
  if (!GK || !run) return;
  GK.hold.replaceChildren();
  const kit = svgKit($('graphs'), GK.hold), { path } = run, n = path.t.length;
  G = timeGraphs(kit, { x: 0, y: 0, w: GK.w, h: GK.h, tEnd: run.tEnd, panels: [
    { key: 'r', name: qty('r', ital('R')), color: RC },
    { key: 'v', name: qty('v', 'km/s'), color: COLOR.vel },
    { key: 'A', name: qty('A', `${ital('R')}²`), color: AC },
  ] });
  for (const e of GK.hold.querySelectorAll('text')) if (e.textContent === 't (s)') e.innerHTML = qty('t', 'h');
  let rm = 0, vm = 0;
  for (let i = 0; i < n; i++) { rm = Math.max(rm, Math.hypot(path.x[i], path.y[i]) / R); vm = Math.max(vm, Math.hypot(path.vx[i], path.vy[i]) / 1e3); }
  G.range('r', ...span(0, rm, 2)); G.range('v', ...span(0, vm, 5)); G.range('A', ...(path.A[n - 1] > 1e-6 * R * R ? span(0, path.A[n - 1] / R ** 2, 1) : [0, 1]));
  // t = T, 2T 세로 점선. 칸 배치는 timeGraphs와 같다(왼쪽 58, 오른쪽 24, 위 24, 아래 40).
  if (run.closed) {
    const L = 58, Rt = GK.w - 24, top = 24, bottom = GK.h - 40;
    for (const m of [1, 2]) {
      const tm = m * run.T / H;
      if (tm > run.tEnd + 1e-9) continue;
      const X = L + (Rt - L) * tm / run.tEnd;
      kit.el('line', { x1: X, y1: top, x2: X, y2: bottom, stroke: RC, 'stroke-width': 1.3, 'stroke-dasharray': '3 4', opacity: 0.7 });
      kit.el('text', { x: X + 4, y: top + 18, 'font-size': 17, fill: RC }).innerHTML = ital(m === 1 ? 'T' : '2T');
    }
  }
}

// 장면 축척과 지구 위치를 고른다. 경로(30R 안쪽), 지구, 발사 화살표와 탈출 속력 호가 들어가고 읽기 칸을 덮지 않는 가장 큰 사다리 값이다.
function refit() {
  if (!S) return;
  readout();
  const { w, h, K, KV } = S, m = 8 + 4 * K, pad = 16 * K, rr = KV * VE;
  const box = $('scene').getBoundingClientRect(), rb = document.querySelector('.readout').getBoundingClientRect();
  const card = { x0: rb.left - box.left - 6, x1: rb.right - box.left + 6, y0: rb.top - box.top - 6, y1: rb.bottom - box.top + 6 };
  const { path } = run, P0 = [];
  for (let i = 0; i < 24; i++) P0.push([Math.cos(i * Math.PI / 12) * 1.08, Math.sin(i * Math.PI / 12) * 1.08]);   // 화면 축 기준 R 단위
  const every = Math.max(1, Math.floor(path.t.length / 500));
  for (let i = 0; i < path.t.length; i += every) { const X = path.y[i] / R, Y = path.x[i] / R; if (Math.hypot(X, Y) <= RVIEW) P0.push([X, Y]); }
  // 발사대 기준 화면 px. 탈출 속력 호와 이름(두 줄), 지금의 v0 화살표.
  const L0 = KV * v0(), A = th0() * Math.PI / 180, fs = 13 * Math.sqrt(K) + 2;
  const extra = [[-pad, pad], [rr + pad, pad], [-pad, -rr - pad], [0.55 * rr + 5.4 * fs, 2.8 * fs], [(L0 + 36 * K) * Math.sin(A) + pad, -(L0 + 36 * K) * Math.cos(A) - pad]];
  const W = w - 2 * m, Hh = h - 2 * m, spots = [[0.5, 0.5], [0.75, 0.5], [0.5, 0.75], [0.75, 0.75], [1, 0.5], [0.5, 1], [1, 1], [1, 0.75], [0.75, 1]];
  let pick = null;
  for (let s = snapDown(Math.min(W, Hh) / 3); s > 0.5 && !pick; s = snapDown(s * 0.999)) {
    const P = P0.map(([x, y]) => [s * x, -s * y]).concat(extra.map(([x, y]) => [x + s, y]));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 - x0 > W || y1 - y0 > Hh) continue;
    // 남는 칸 안에서 가운데부터 오른쪽·아래로 옮겨 보며 읽기 칸과 겹치지 않는 자리를 쓴다.
    const sx = W - (x1 - x0), sy = Hh - (y1 - y0);
    for (const [fx, fy] of spots) {
      const cx = m + fx * sx - x0, cy = m + fy * sy - y0;
      if (!P.some(([x, y]) => x + cx > card.x0 && x + cx < card.x1 && y + cy > card.y0 && y + cy < card.y1)) { pick = { s, cx, cy }; break; }
    }
    if (!pick && s < 3) pick = { s, cx: m + sx / 2 - x0, cy: m + sy / 2 - y0 };
  }
  S.view = pick ?? { s: 2, cx: w / 2, cy: h / 2 };
  paint();
}

// 축척이나 설정이 바뀔 때 다시 그리는 것. 지구, 미리 그린 경로, 초점과 긴반지름, 탈출 속력 호.
function paint() {
  const { el, K, KV } = S, { s, cx, cy } = S.view, { path, el: orb, closed } = run;
  const txt = (parent, x, y, s2, fill, size, extra = {}) => {
    const e = el('text', { x, y, fill, 'font-size': size, stroke: NAVY, 'stroke-width': 3, 'paint-order': 'stroke', ...extra }, parent);
    e.textContent = s2;
    return e;
  };
  const italic = { 'font-style': 'italic', 'font-family': 'Times New Roman, serif' };
  // 지구. 바다, 대륙(직접 그린 모양), 밤쪽 그늘, 대기의 빛, 발사대, 중심 F.
  S.earth.replaceChildren();
  el('circle', { cx, cy, r: s * 1.13, fill: 'url(#glow13)' }, S.earth);
  const globe = el('g', { transform: `translate(${cx.toFixed(1)},${cy.toFixed(1)}) scale(${s.toFixed(3)})` }, S.earth);
  el('circle', { r: 1, fill: 'url(#ocean13)' }, globe);
  const land = el('g', { 'clip-path': 'url(#earthclip13)', fill: '#4f9a52', stroke: '#3c7d40', 'stroke-width': 0.012 }, globe);
  for (const d of ['M-0.62,-0.55 C-0.4,-0.78 -0.05,-0.7 0.05,-0.52 C0.12,-0.36 -0.08,-0.3 -0.12,-0.12 C-0.16,0.06 -0.36,0.12 -0.44,-0.04 C-0.52,-0.2 -0.78,-0.28 -0.62,-0.55Z',
    'M0.18,-0.18 C0.36,-0.26 0.62,-0.14 0.66,0.08 C0.7,0.3 0.5,0.32 0.42,0.52 C0.34,0.7 0.16,0.62 0.18,0.4 C0.2,0.2 0.04,0.06 0.18,-0.18Z',
    'M-0.5,0.38 C-0.36,0.3 -0.2,0.42 -0.24,0.58 C-0.28,0.72 -0.46,0.74 -0.54,0.62 C-0.6,0.52 -0.58,0.44 -0.5,0.38Z',
    'M-0.3,-0.98 C-0.1,-0.92 0.2,-0.94 0.38,-0.9 L0.4,-1.1 L-0.32,-1.1Z']) el('path', { d }, land);
  el('circle', { r: 1, fill: 'url(#night13)' }, globe);
  el('circle', { r: 1, fill: 'none', stroke: '#9fd0ff', 'stroke-width': 1.2 / s, opacity: 0.7 }, globe);
  // 발사대. 지구 오른쪽 끝의 작은 탑. 지구가 작게 그려지면 함께 줄인다.
  const tw = Math.min(5 * K, 0.18 * s), th = Math.min(13 * K, 0.45 * s), X0 = cx + s, Y0 = cy;
  el('path', { d: `M${X0},${Y0 - tw} L${X0 + th},${Y0 - tw * 0.35} L${X0 + th},${Y0 + tw * 0.35} L${X0},${Y0 + tw} Z`, fill: '#b8bfc9', stroke: '#5c6570', 'stroke-width': 1 }, S.earth);
  el('circle', { cx, cy, r: 3.5 * Math.sqrt(K), fill: '#ffffff', stroke: NAVY, 'stroke-width': 1 }, S.earth);
  txt(S.earth, cx - 6 * K, cy + 18 * K, 'F', '#ffffff', 18 * K, { ...italic, 'text-anchor': 'end' });
  // 미리 그린 경로. 닫힌 궤도는 한 바퀴, 나머지는 끝까지.
  // 재생 길이(50 h 상한) 안에 한 바퀴를 다 돌지 못하는 닫힌 궤도(T > 50 h)는 계산한 점이 모자라므로 궤도 요소(중심, a, b, 긴지름 방향)로 타원을 그린다.
  const n = path.t.length, last = closed ? path.t.findIndex(u => u >= run.T) : n - 1;
  let d = '';
  if (closed && last < 0) {
    for (let i = 0; i <= 360; i++) {
      const c = Math.cos(i * Math.PI / 180) * orb.a, sn = Math.sin(i * Math.PI / 180) * orb.b;
      d += `${i ? 'L' : 'M'}${pt(orb.cx + c * orb.ux - sn * orb.uy, orb.cy + c * orb.uy + sn * orb.ux)}`;
    }
  } else for (let i = 0; i <= last; i++) d +=`${i ? 'L' : 'M'}${pt(path.x[i], path.y[i])}`;
  S.preview.setAttribute('d', closed ? d + 'Z' : d);
  // 닫힌 궤도의 긴지름(근점–원점), 빈 초점 F′, 타원 중심에서 원점까지의 긴반지름 a. 장면은 30R 안쪽만 담으므로 원점이 그 밖이면 긋지 않는다.
  S.guide.replaceChildren();
  if (closed && orb.ra > 1.6 * R && orb.ra <= RVIEW * R) {
    const P = [px(orb.ux * orb.rp, orb.uy * orb.rp), py(orb.ux * orb.rp, orb.uy * orb.rp)], Q = [px(-orb.ux * orb.ra, -orb.uy * orb.ra), py(-orb.ux * orb.ra, -orb.uy * orb.ra)];
    el('line', { x1: P[0], y1: P[1], x2: Q[0], y2: Q[1], stroke: '#c7cfdd', 'stroke-width': 1.2, 'stroke-dasharray': '3 5', opacity: 0.8 }, S.guide);
    const fx = px(orb.fx, orb.fy), fy = py(orb.fx, orb.fy);
    el('circle', { cx: fx, cy: fy, r: 3.5 * Math.sqrt(K), fill: NAVY, stroke: '#ffffff', 'stroke-width': 1.5 }, S.guide);
    txt(S.guide, fx, fy + 22 * K, 'F′', '#ffffff', 18 * K, { ...italic, 'text-anchor': 'middle' });
    // a 치수선. 타원 중심에서 원점까지, 긴지름과 나란히 비켜 긋는다.
    const C = [px(orb.cx, orb.cy), py(orb.cx, orb.cy)], L = Math.hypot(Q[0] - C[0], Q[1] - C[1]);
    if (L > 40 * K) {
      const ux = (Q[0] - C[0]) / L, uy = (Q[1] - C[1]) / L, off = 30 * K, nx = uy * off, ny = -ux * off, c = { stroke: '#e8ecf3', 'stroke-width': 1.4 };
      el('line', { x1: C[0] + nx, y1: C[1] + ny, x2: Q[0] + nx, y2: Q[1] + ny, ...c }, S.guide);
      for (const [X, Y] of [C, Q]) el('line', { x1: X + nx * 0.7, y1: Y + ny * 0.7, x2: X + nx * 1.3, y2: Y + ny * 1.3, ...c }, S.guide);
      txt(S.guide, (C[0] + Q[0]) / 2 + nx * 1.45, (C[1] + Q[1]) / 2 + ny * 1.45 + 6 * K, 'a', '#ffffff', 19 * K, { ...italic, 'font-weight': 700, 'text-anchor': 'middle' });
    }
  }
  // 탈출 속력 호. 발사대에서 지평선 방향(위)부터 곧장 위(오른쪽)까지.
  S.ring.replaceChildren();
  const rr = KV * VE, fs = 13 * Math.sqrt(K) + 2;
  el('path', { d: `M${X0},${Y0 - rr} A${rr},${rr} 0 0 1 ${X0 + rr},${Y0}`, fill: 'none', stroke: '#ff6f8e', 'stroke-width': 2.2, 'stroke-dasharray': '6 5' }, S.ring);
  S.ringT = [txt(S.ring, X0 + 0.55 * rr, Y0 + 1.3 * fs, '탈출 속력', '#ffb3c3', fs),
    txt(S.ring, X0 + 0.55 * rr, Y0 + 2.45 * fs, `${fmt(VE, 1)} km/s`, '#ffb3c3', fs)];
  draw();
}

// 읽기 칸. 지표에 닿지 않는 닫힌 궤도에서만 쓴다.
function readout() {
  const dash = '\\text{—}';
  if (run.closed) {
    const a = run.el.a, T = run.T, q = T * T / a ** 3, ex = Math.floor(Math.log10(q));
    $('aval').innerHTML = tex(`a = ${fmt(a / R, 2)}\\,R`);
    $('Tval').innerHTML = tex(`\\textcolor{#840025}{T = ${fmt(T / H, 2)}\\ \\mathrm{h}}`);
    $('kval').innerHTML = tex(`T^2/a^3 = ${(q / 10 ** ex).toFixed(2)}\\times10^{${ex}}\\ \\mathrm{s^2/m^3}`);
  } else {
    $('aval').innerHTML = tex(`a = ${dash}`);
    $('Tval').innerHTML = tex(`\\textcolor{#840025}{T = ${dash}}`);
    $('kval').innerHTML = tex(`T^2/a^3 = ${dash}`);
  }
}

function draw() {
  if (!S || !S.view || !run) return;
  const { el, set, K, KV } = S, { path } = run, { s, cx, cy } = S.view, tt = Math.min(t, path.t.at(-1));
  const q = at(path, tt), X = px(q.x, q.y), Y = py(q.x, q.y), moving = t > 0 && t < run.tEnd * H, hit = path.end === 'crash' && t > 0 && t >= path.tHit;
  // 지나간 경로
  const pts = [];
  for (let i = 0; i <= q.i; i++) pts.push(pt(path.x[i], path.y[i]));
  pts.push(`${X.toFixed(1)},${Y.toFixed(1)}`);
  S.trail.setAttribute('points', t > 0 ? pts.join(' ') : '');
  // 같은 시간 Δt마다 쓸고 간 부채꼴. 닫힌 궤도는 가장 최근 12개(한 바퀴)만.
  S.wedges.replaceChildren();
  if ($('sweep').checked && t > 0) {
    const dt = run.dt, kNow = Math.floor(tt / dt - 1e-9), k0 = run.closed ? Math.max(0, kNow - 11) : 0;
    for (let k = k0; k <= kNow; k++) {
      const ta = k * dt, tb = Math.min(tt, (k + 1) * dt);
      if (tb <= ta) continue;
      const qa = at(path, ta), qb = at(path, tb), P = [`${cx.toFixed(1)},${cy.toFixed(1)}`, pt(qa.x, qa.y)];
      for (let i = qa.i + 1; i <= qb.i; i++) P.push(pt(path.x[i], path.y[i]));
      P.push(pt(qb.x, qb.y));
      el('polygon', { points: P.join(' '), fill: WEDGE[k % 2], 'fill-opacity': 0.42, stroke: WEDGE[k % 2], 'stroke-width': 1, 'stroke-opacity': 0.8 }, S.wedges);
    }
  }
  // r 선과 이름, 위성, 속도 화살표
  set(S.rline, { x1: cx, y1: cy, x2: X, y2: Y }); S.rline.style.display = t > 0 ? '' : 'none';
  const Lr = Math.hypot(X - cx, Y - cy);
  set(S.lr, { x: (cx + X) / 2 - (Y - cy) / (Lr || 1) * 14 * K, y: (cy + Y) / 2 + (X - cx) / (Lr || 1) * 14 * K + 6 * K });
  S.lr.style.display = t > 0 && Lr > s + 40 * K ? '' : 'none';
  set(S.sat, { transform: `translate(${X.toFixed(1)},${Y.toFixed(1)})` });
  S.mark.replaceChildren();
  if (hit) {   // 지표에 닿은 곳
    let d = '';
    for (let i = 0; i < 16; i++) { const r = (i % 2 ? 5 : 12) * K, a = i * Math.PI / 8; d += `${i ? 'L' : 'M'}${(X + r * Math.cos(a)).toFixed(1)},${(Y + r * Math.sin(a)).toFixed(1)}`; }
    el('path', { d: d + 'Z', fill: '#ffb000', stroke: '#ffffff', 'stroke-width': 1 }, S.mark);
  }
  // 화면 속도 성분. 오른쪽은 계산 y 성분, 위쪽은 계산 x 성분.
  const ux = KV * q.vy / 1e3, uy = KV * q.vx / 1e3, Lv = Math.hypot(ux, uy), showV = t > 0 && !hit;
  S.v.set(X, Y, X + ux, Y - uy); if (!showV) S.v.g.style.display = 'none';
  set(S.lv, { x: X + ux + 16 * K * ux / (Lv || 1), y: Y - uy - 16 * K * uy / (Lv || 1) + 6 * K });
  S.lv.style.display = showV && Lv > 16 * K ? '' : 'none';
  // 끝 너머 자리가 읽기 칸에 걸리면 화살표 가운데의 옆(읽기 칸에서 먼 쪽)으로 옮긴다.
  if (S.lv.style.display === '') {
    const ro = document.querySelector('.readout')?.getBoundingClientRect(), sv = S.lv.ownerSVGElement.getBoundingClientRect();
    const hitR = () => { const b = S.lv.getBBox(); return ro && b.x < ro.right - sv.left + 2 && b.x + b.width > ro.left - sv.left - 2 && b.y < ro.bottom - sv.top + 2 && b.y + b.height > ro.top - sv.top - 2; };
    if (hitR()) {
      const nx = -uy / (Lv || 1), ny = -ux / (Lv || 1);   // 화면에서 화살표에 수직인 단위 벡터
      for (const sg of ny > 0 ? [1, -1] : [-1, 1]) {
        set(S.lv, { x: X + ux / 2 + sg * nx * 18 * K, y: Y - uy / 2 + sg * ny * 18 * K + 6 * K });
        if (!hitR()) break;
      }
    }
  }
  // 발사대의 v0 화살표, θ, 손잡이. 나는 동안에는 숨긴다.
  const V = v0(), A = th0() * Math.PI / 180, X0 = cx + s, Y0 = cy, L0 = KV * V, c = Math.cos(A), sn = Math.sin(A), ra = Math.min(30 * K, 0.4 * L0);
  S.launch.set(X0, Y0, X0 + L0 * sn, Y0 - L0 * c);
  set(S.lv0, { x: X0 + (L0 + 24 * K) * sn - 6 * K * c, y: Y0 - (L0 + 24 * K) * c + 7 * K - 4 * K * sn });
  S.arc.setAttribute('d', A > 0 ? `M${X0},${Y0 - ra} A${ra},${ra} 0 0 1 ${(X0 + ra * sn).toFixed(1)},${(Y0 - ra * c).toFixed(1)}` : '');
  set(S.lth, { x: X0 + (ra + 10 * K) * Math.sin(A / 2), y: Y0 - (ra + 10 * K) * Math.cos(A / 2) + 5 * K });
  set(S.grip, { cx: X0 + L0 * sn, cy: Y0 - L0 * c });
  // 발사각이 지평선에 가까우면 v0 화살표가 '탈출 속력' 이름 위를 지난다. 이름 두 줄을 화살표 아래로 내린다.
  if (S.ringT) {
    for (const e of S.ringT) e.removeAttribute('transform');
    const b0 = S.ringT[0].getBBox(), xa = Math.max(b0.x, X0), tipX = X0 + L0 * sn;
    let dy = 0;
    if (!moving && sn > 0.2 && xa < tipX + 18 * K) dy = Math.max(0, Y0 - (xa - X0) * c / sn + 9 * K / sn + 3 * K - b0.y);
    if (dy) for (const e of S.ringT) e.setAttribute('transform', `translate(0,${dy.toFixed(1)})`);
  }
  for (const e of [S.launch.g, S.lv0, S.arc, S.lth, S.grip]) if (moving) e.style.display = 'none'; else if (e !== S.launch.g) e.style.display = '';
  if (!moving) { S.lv0.style.display = L0 < 20 * K ? 'none' : ''; S.lth.style.display = th0() >= 14 && ra > 12 * K ? '' : 'none'; }
  S.sat.style.display = t > 0 || L0 < 1 ? '' : 'none';
  if (G) {
    const r = [], v = [], Ar = [], step = Math.max(1, Math.ceil((q.i + 1) / 600));
    const push = (u, x, y, vx, vy, a) => { r.push([u / H, Math.hypot(x, y) / R]); v.push([u / H, Math.hypot(vx, vy) / 1e3]); Ar.push([u / H, a / R ** 2]); };
    for (let i = 0; i <= q.i; i += step) push(path.t[i], path.x[i], path.y[i], path.vx[i], path.vy[i], path.A[i]);
    if (hit) { const e = path.t.length - 1; v.push([path.tHit / H, 0]); r.push([path.tHit / H, Math.hypot(path.x[e], path.y[e]) / R]); Ar.push([path.tHit / H, path.A[e] / R ** 2]); }
    push(t, q.x, q.y, hit ? 0 : q.vx, hit ? 0 : q.vy, q.A);
    G.draw({ r, v, A: Ar }, t / H);
  }
  $('tval').innerHTML = tex(`t = ${fmt(t / H, 2)}\\ \\mathrm{h}`);
  $('v0val').innerHTML = tex(`${fmt(V, 1)}\\ \\mathrm{km/s}`);
  $('thval').innerHTML = tex(`${th0()}^\\circ`);
  $('dtval').innerHTML = tex(`${fmt(run.dt / H, 2)}\\ \\mathrm{h}`);
}

// 설정이 바뀌면 처음으로. 끄는 중(keep)이면 축척을 그대로 둔다.
function changed(keep = false) {
  ck.stop(); t = 0; plan(); buildGraphs();
  if (keep && S?.view) { readout(); paint(); } else refit();
}
const ck = clock({
  step(dt) {
    t = Math.min(run.tEnd * H, t + dt);
    draw();
    return t < run.tEnd * H;
  },
  reset() { t = 0; draw(); },
  ended: () => t >= run.tEnd * H - 1e-6,
});
for (const id of ['v0', 'th']) $(id).addEventListener('input', () => changed());
$('sweep').addEventListener('change', draw);
