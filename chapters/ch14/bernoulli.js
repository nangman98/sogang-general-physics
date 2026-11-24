// 14장 "베르누이 방정식" 시뮬레이션(공용 틀 core/simshell.js). 물(교재 표 14.1.1)이 왼쪽 아래 입구(넓이 A1 = 500 cm², 바닥에서 잰 중심 높이 y1 = 0.50 m,
// 속력 v1, 압력 p1 = 1.50 × 10⁵ Pa)에서 오른쪽 출구(넓이 A2, 높이 y2)로 정상 흐름을 이루는 관이다(교재 그림 14.7.1). 물은 이상 유체로 본다.
// 관은 길이 3 m이고 가운데 1 m에서 넓이와 높이가 코사인 꼴로 부드럽게 바뀐다(fluids.js pipeShape). 단면은 원이고 지름 2√(A/π)로 그린다.
// 관 속 추적 점은 그 자리의 속력 v = A1 v1/A (연속 방정식 14.6.2)로 흐른다. 보라 띠는 부피가 같은 유체 요소이고 좁은 곳에서 길고 가늘어진다.
// 입구와 출구 위 압력계 바늘은 그 단면의 압력(0–200 kPa)을 가리킨다. 출구 압력은 빨간 식 14.7.1로 계산한다.
// v1, v2 화살표(파랑)는 1 m/s가 관 길이 0.075 m에 해당하는 길이다(가장 빠른 12 m/s가 출구 구간에 들어간다). 장면 축척은 실제 m를 px로 옮긴 것이고
// y2를 바꿔도 축척은 그대로다.
// 오른쪽은 보라 유체 요소를 따라가며 잰 v-t, p-t 그래프와 p, ½ρv², ρgy를 쌓은 그래프다. 쌓은 높이(검은 선)는 요소가 어디에 있든 같다(14.7.2).
// p 칸과 쌓은 칸의 세로축은 0이 아니라 관 속 가장 낮은 압력 근처에서 시작해 바뀌는 부분을 크게 본다(눈금 숫자를 단다).
// v1, A2, y2는 slider로, 출구 끝 손잡이를 위아래로 끌어 y2(0.05 m 단위)를, 출구 윗벽 손잡이를 끌어 A2(25 cm² 단위)를 바꾼다. 바꾸면 처음으로 돌아간다.
// 읽기 칸은 출구 속력 v2와 출구 압력 p2(빨간 식)다.
import { LIQUIDS, G, pipeShape, flowSpeed, bernoulliP, travel } from './fluids.js';
import { COLOR, tex, fmt, svgKit } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, qty } from '../../core/simshell.js';
import { paints, sym, dial, draggable } from './scene.js';

const RHO = LIQUIDS.water.rho, P1 = 1.5e5, A1 = 0.05, Y1 = 0.5, LEN = 3, XA = 1, XB = 2, X0E = 0.12, SLAB = 0.12, P_DIAL = 2e5;
const $ = id => document.getElementById(id);
const v1 = () => Number($('v1').value), A2 = () => Number($('A2').value) * 1e-4, y2 = () => Number($('y2').value);
const dia = A => 2 * Math.sqrt(A / Math.PI);
// [lo, hi]를 5칸 이하로 담는 1·2·5·10·20·25·50 간격의 끝값.
function niceRange(lo, hi) {
  for (const st of [1, 2, 5, 10, 20, 25, 50]) { const a = Math.floor(lo / st + 1e-9) * st, b = Math.ceil(hi / st - 1e-9) * st; if ((b - a) / st <= 5) return [a, Math.max(b, a + st)]; }
  return [0, Math.ceil(hi / 100) * 100];
}
let shape = null, path = null, tEnd = 1, t = 0, S = null, G3 = null, GK = null;
const dots = [];

// 관 모양과 유체 요소의 x(t)를 다시 정한다.
function plan() {
  shape = pipeShape({ len: LEN, xa: XA, xb: XB, A1, A2: A2(), y1: Y1, y2: y2() });
  path = travel(shape, v1(), X0E, 2e-3);
  tEnd = Math.max(1, Math.ceil(path.t.at(-1) - 1e-9));
}
const vAt = x => flowSpeed(A1, v1(), shape.A(x));
const pAt = x => bernoulliP(P1, RHO, v1(), Y1, vAt(x), shape.y(x));
// 유체 요소 가운데의 x. 관 끝을 지나면 관 끝에 둔다.
function xAt(tt) {
  const T = path.t, n = T.length - 1;
  if (tt >= T[n]) return path.x[n];
  const i = Math.min(n - 1, Math.floor(tt / (T[1] - T[0])));
  return path.x[i] + (path.x[i + 1] - path.x[i]) * (tt - T[i]) / (T[i + 1] - T[i]);
}

// 추적 점. 같은 부피에 같은 수가 들도록 넓이에 비례해 뽑는다(정상 흐름에서 흘러도 고르게 남는다).
function seed() {
  dots.length = 0;
  let r = 12345;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, Am = Math.max(A1, A2());
  while (dots.length < 150) { const x = rnd() * LEN; if (rnd() < shape.A(x) / Am) dots.push({ x, f: (rnd() - 0.5) * 0.84 }); }
}

plan(); seed();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.8, Math.min(h, 0.6 * w) / 240));
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room14)' });
  // 축척. 가로 −0.35…LEN + 0.6 m, 세로 0…(가장 높은 출구 1.75 m + 반지름 + 압력계) 2.45 m.
  const s = Math.min((w - 20) / (LEN + 0.95), (h - 24 * K - 16) / 2.45), floor = h - 22 * K, X0 = (w - (LEN + 0.95) * s) / 2 + 0.35 * s;
  el('rect', { x: 0, y: floor, width: w, height: h - floor, fill: 'url(#floor14)' });
  el('line', { x1: 0, y1: floor, x2: w, y2: floor, stroke: '#9c8a6c', 'stroke-width': 2 });
  S = { k, el, set: k.set, K, w, h, s, floor, X: x => X0 + x * s, Y: y => floor - y * s,
    pipe: el('g'), dotsG: el('g'), slab: el('path', { fill: '#9b6bc4', 'fill-opacity': 0.55, stroke: '#6d3f96', 'stroke-width': 1.5 }), front: el('g'), dims: el('g') };
  S.va = bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 14 * K, hw: 17 * K }); S.vb = bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 14 * K, hw: 17 * K });
  S.lva = sym(el, COLOR.vel, 'v', '1', 19 * K); S.lvb = sym(el, COLOR.vel, 'v', '2', 19 * K);
  // 손잡이. 출구 끝(높이), 출구 윗벽(넓이)
  S.gy = el('circle', { r: 9 * K, fill: '#ffffff', 'fill-opacity': 0.4, stroke: COLOR.c, 'stroke-width': 3 });
  S.ga = el('circle', { r: 8 * K, fill: '#ffffff', 'fill-opacity': 0.4, stroke: COLOR.c, 'stroke-width': 3 });
  draggable($('scene'), S.gy, k.toSvg, { cursor: 'ns-resize', move: p => {
    const v = Math.max(0.25, Math.min(1.75, Math.round((S.floor - p.y) / S.s / 0.05) * 0.05));
    if (Math.abs(v - y2()) > 1e-9) { $('y2').value = v.toFixed(2); changed(); }
  } });
  draggable($('scene'), S.ga, k.toSvg, { cursor: 'ns-resize', move: p => {
    const r = Math.max(0, (S.Y(y2()) - p.y) / S.s / 1.12), A = Math.max(125, Math.min(750, Math.round(Math.PI * r * r * 1e4 / 25) * 25));
    if (A !== Number($('A2').value)) { $('A2').value = A; changed(); }
  } });
  paint(); draw();
});
stage($('graphs'), k => { GK = { hold: k.el('g'), w: k.w, h: k.h }; buildGraphs(); draw(); });

// 관을 따라 x에서의 벽 두 점(화면). side = +1 윗벽, −1 아랫벽, f는 반지름에 대한 비.
function wall(x, f) {
  const sl = shape.slope(x), n = Math.hypot(sl, 1), r = dia(shape.A(x)) / 2 * f;
  return [S.X(x - sl / n * r), S.Y(shape.y(x) + r / n)];
}

// 관, 받침, 압력계, 치수처럼 설정이 바뀔 때만 다시 그리는 것.
function paint() {
  if (!S) return;
  const { el, set, K, s, X, Y } = S;
  S.pipe.replaceChildren(); S.dims.replaceChildren();
  const N = 120, top = [], bot = [];
  for (let i = 0; i <= N; i++) { const x = LEN * i / N; top.push(wall(x, 1.12)); bot.push(wall(x, -1.12)); }
  // 받침 기둥 두 개
  for (const x of [0.8, 2.5]) el('rect', { x: X(x) - 5 * K, y: wall(x, -1.12)[1], width: 10 * K, height: S.floor - wall(x, -1.12)[1], fill: 'url(#steel14)', stroke: '#5c6570', 'stroke-width': 1 }, S.pipe);
  const outline = pts => pts.map(p => p.map(c => c.toFixed(1)).join(',')).join(' ');
  el('polygon', { points: outline([...top, ...bot.reverse()]), fill: '#8d97a1' }, S.pipe);
  const ti = [], bi = [];
  for (let i = 0; i <= N; i++) { const x = LEN * i / N; ti.push(wall(x, 1)); bi.push(wall(x, -1)); }
  el('polygon', { points: outline([...ti, ...bi.reverse()]), fill: 'url(#water14)' }, S.pipe);
  // 입구와 출구 끝 테
  for (const x of [0, LEN]) { const a = wall(x, 1.16), b = wall(x, -1.16); el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#5c6570', 'stroke-width': 4 }, S.pipe); }
  // 압력계 (입구 x = 0.5 m, 출구 x = 2.5 m)
  const r = 15 * K;
  S.dials = [0.5, 2.5].map((x, i) => {
    const [ax, ay] = wall(x, 1.12), cy = ay - 18 * K - r;
    el('line', { x1: ax, y1: ay, x2: ax, y2: cy + r, stroke: '#5c6570', 'stroke-width': 4 }, S.pipe);
    const d = dial(el, S.pipe, ax, cy, r);
    const l = sym(el, '#333333', 'p', String(i + 1), 18 * K, S.pipe); set(l, { x: ax + r + 16 * K, y: cy + 7 * K });
    return d;
  });
  // 높이 치수 y1(입구 왼쪽), y2(출구 오른쪽)
  const dim = (x, yy, sub) => {
    const c = { stroke: '#333333', 'stroke-width': 1.3 };
    el('line', { x1: X(x), y1: S.floor, x2: X(x), y2: Y(yy), ...c, 'stroke-dasharray': '4 3' }, S.dims);
    el('line', { x1: X(x) - 5, y1: Y(yy), x2: X(x) + 5, y2: Y(yy), ...c }, S.dims);
    const l = sym(el, '#333333', 'y', sub, 17 * K, S.dims); set(l, { x: X(x) + (sub === '1' ? -14 : 14) * K, y: (S.floor + Y(yy)) / 2 + 6 * K });
    return l;
  };
  // y1 값은 입구 아래 A1 옆에 쓴다(y2 값은 slider에 보인다).
  dim(-0.15, Y1, '1'); dim(LEN + 0.32, y2(), '2');
  const la = el('text', { x: X(0.04), y: wall(0.04, -1.12)[1] + 18 * K, 'font-size': 13 * Math.sqrt(K), fill: '#333333' }, S.dims);
  const it = (c, sub) => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">${c}</tspan><tspan font-size="0.8em" dy="3">${sub}</tspan>`;
  la.innerHTML = `${it('A', '1')}<tspan dy="-3"> = ${Math.round(A1 * 1e4)} cm²</tspan>`;
  const ly = la.cloneNode(); ly.setAttribute('y', +la.getAttribute('y') + 20 * K); S.dims.appendChild(ly);
  ly.innerHTML = `${it('y', '1')}<tspan dy="-3"> = ${fmt(Y1, 2)} m</tspan>`;
  set(S.gy, { cx: X(LEN) + 14 * K, cy: Y(y2()) });
  const [ux, uy] = wall(2.8, 1.12);
  set(S.ga, { cx: ux, cy: uy });
}

// 오른쪽 그래프. 시간축은 요소가 관을 다 지나는 시각을 올림한 초까지다.
function buildGraphs() {
  if (!GK) return;
  GK.hold.replaceChildren();
  const kit = svgKit($('graphs'), GK.hold), E = P1 + 0.5 * RHO * v1() ** 2 + RHO * G * Y1;
  G3 = timeGraphs(kit, { x: 0, y: 0, w: GK.w, h: GK.h, tEnd, panels: [
    { key: 'v', name: qty('v', 'm/s'), color: COLOR.vel },
    { key: 'p', name: qty('p', 'kPa'), color: COLOR.c },
    { key: 'E', name: `${qty('p')} + ½${qty('ρv')}² + ${qty('ρgy')} (kPa)`, color: COLOR.ink },
  ] });
  let vm = 0, pm = Infinity, pM = 0;
  for (let i = 0; i <= 60; i++) { const x = LEN * i / 60; vm = Math.max(vm, vAt(x)); pm = Math.min(pm, pAt(x)); pM = Math.max(pM, pAt(x)); }
  const rE = niceRange(pm / 1e3, E / 1e3);
  G3.range('v', ...span(0, vm, 5)); G3.range('p', ...niceRange(pm / 1e3, pM / 1e3)); G3.range('E', ...rE);
  // 쌓은 띠는 timeGraphs와 같은 칸 배치로 따로 그린다(왼쪽 58, 오른쪽 24, 위 24, 아래 40, 칸 사이 30).
  const L = 58, R = GK.w - 24, top = 24, bottom = GK.h - 40, ph = (bottom - top - 60) / 3, T = top + 2 * (ph + 30), B = T + ph, [lo, hi] = rE;
  G3.geo = { gx: u => L + (R - L) * u / tEnd, gy: v => { const pad = 0.08 * (hi - lo); return B - (B - T) * (v - lo + pad) / (hi - lo + 2 * pad); }, R, lo };
  G3.bands = kit.el('g');
  GK.hold.insertBefore(G3.bands, GK.hold.firstChild.nextSibling);
}

function draw() {
  if (!S || !G3) return;
  const { el, set, K, s, X, Y } = S;
  // 추적 점
  S.dotsG.replaceChildren();
  for (const d of dots) { const [px, py] = wall(d.x, d.f); el('circle', { cx: px, cy: py, r: 2.4 * Math.sqrt(K), fill: '#ffffff', 'fill-opacity': 0.9, stroke: '#3d6f9a', 'stroke-width': 0.8 }, S.dotsG); }
  // 유체 요소. 가운데 xe, 부피 A1 × SLAB인 띠
  const xe = xAt(t), inside = xe < LEN - 1e-6;
  const half = SLAB * A1 / shape.A(xe) / 2, a = Math.max(0, xe - half), b = Math.min(LEN, xe + half), P = [], Q = [];
  for (let i = 0; i <= 12; i++) { const x = a + (b - a) * i / 12; P.push(wall(x, 1)); Q.push(wall(x, -1)); }
  S.slab.setAttribute('d', inside ? 'M' + [...P, ...Q.reverse()].map(p => p.map(c => c.toFixed(1)).join(',')).join(' L') + ' Z' : '');
  S.front.appendChild(S.slab);
  // 속도 화살표(입구 x = 0.1 m, 출구 x = 2.05 m에서 오른쪽으로). 이름은 화살표 꼬리 위에 단다.
  const KV = 0.075 * s, va = vAt(0.1), vb = vAt(2.05);
  S.va.set(X(0.1), Y(Y1), X(0.1) + KV * va, Y(Y1)); S.vb.set(X(2.05), Y(y2()), X(2.05) + KV * vb, Y(y2()));
  set(S.lva, { x: X(0.1) + 10 * K, y: wall(0.1, 1)[1] - 8 * K }); set(S.lvb, { x: X(2.05) + 10 * K, y: wall(2.05, 1)[1] - 8 * K });
  for (const g of [S.va.g, S.vb.g, S.lva, S.lvb, S.gy, S.ga]) S.front.appendChild(g);
  S.dials[0].set(pAt(0.5) / P_DIAL); S.dials[1].set(pAt(2.5) / P_DIAL);
  // 그래프. 요소를 따라 잰 v, p와 쌓은 띠
  const n = Math.max(2, Math.ceil(Math.min(t, path.t.at(-1)) * 60)), V = [], Pp = [], Ee = [], tt = Math.min(t, path.t.at(-1));
  const kin = x => 0.5 * RHO * vAt(x) ** 2 / 1e3, pot = x => RHO * G * shape.y(x) / 1e3;
  for (let i = 0; i <= n; i++) { const u = tt * i / n, x = xAt(u); V.push([u, vAt(x)]); Pp.push([u, pAt(x) / 1e3]); Ee.push([u, pAt(x) / 1e3 + kin(x) + pot(x)]); }
  if (t > tt) { V.push([t, V.at(-1)[1]]); Pp.push([t, Pp.at(-1)[1]]); Ee.push([t, Ee.at(-1)[1]]); }
  G3.draw({ v: V, p: Pp, E: Ee }, t);
  G3.bands.replaceChildren();
  const { gx, gy } = G3.geo, layer = (f0, f1, fill) => {
    const up = [], dn = [];
    for (let i = 0; i <= n; i++) { const u = tt * i / n, x = xAt(u); up.push(`${gx(u).toFixed(1)},${gy(f1(x)).toFixed(1)}`); dn.push(`${gx(u).toFixed(1)},${gy(f0(x)).toFixed(1)}`); }
    el('polygon', { points: [...up, ...dn.reverse()].join(' '), fill, 'fill-opacity': 0.55 }, G3.bands);
  };
  if (tt > 0) {
    const p = x => pAt(x) / 1e3;
    layer(() => G3.geo.lo, p, '#c98a9a'); layer(p, x => p(x) + kin(x), '#7fb3d9'); layer(x => p(x) + kin(x), x => p(x) + kin(x) + pot(x), '#7cc596');
    // 띠 이름(오른쪽 끝, 띠가 충분히 두꺼울 때)
    const xe2 = xAt(tt), ux = gx(tt) - 6, put = (y0, y1, base) => {
      if (Math.abs(gy(y0) - gy(y1)) < 15) return;
      const lb = el('text', { x: ux, y: (gy(y0) + gy(y1)) / 2 + 5, 'text-anchor': 'end', 'font-size': 14, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#222222' }, G3.bands);
      lb.textContent = base;
    };
    if (gx(tt) > 120) { put(G3.geo.lo, p(xe2), 'p'); put(p(xe2), p(xe2) + kin(xe2), '½ρv²'); put(p(xe2) + kin(xe2), p(xe2) + kin(xe2) + pot(xe2), 'ρgy'); }
  }
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('v1val').innerHTML = tex(`${fmt(v1(), 1)}\\ \\mathrm{m/s}`);
  $('A2val').innerHTML = tex(`${Math.round(A2() * 1e4)}\\ \\mathrm{cm^2}`);
  $('y2val').innerHTML = tex(`${fmt(y2(), 2)}\\ \\mathrm{m}`);
  $('v2val').innerHTML = tex(`v_2 = ${fmt(vAt(LEN), 2)}\\ \\mathrm{m/s}`);
  $('p2val').innerHTML = tex(`\\textcolor{#840025}{p_2 = ${fmt(pAt(LEN) / 1e3, 1)}\\ \\mathrm{kPa}}`);
}

// 설정이 바뀌면 처음으로. 추적 점은 새 관 모양에 맞춰 다시 뿌린다.
function changed() { ck.stop(); t = 0; plan(); seed(); paint(); buildGraphs(); draw(); }
const ck = clock({
  step(dt) {
    dt = Math.min(dt, tEnd - t);
    // 추적 점. 한 프레임을 작은 걸음으로 나눠 그 자리의 빠르기로 옮긴다. 관 끝을 지나면 입구로 돌아온다.
    const m = Math.max(1, Math.ceil(dt / 0.004)), h = dt / m;
    for (const d of dots) for (let i = 0; i < m; i++) { d.x += xRate(d.x) * h; if (d.x >= LEN) d.x -= LEN; }
    t += dt; if (tEnd - t < 1e-9) t = tEnd;
    draw();
    return t < tEnd;
  },
  reset() { t = 0; seed(); draw(); },   // 추적 점도 처음 자리로
  ended: () => t >= tEnd - 1e-9,
});
const xRate = x => vAt(x) / Math.sqrt(1 + shape.slope(x) ** 2);
for (const id of ['v1', 'A2', 'y2']) $(id).addEventListener('input', changed);
