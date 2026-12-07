// 16장 "진행하는 횡파" 시뮬레이션(공용 틀 core/simshell.js). 팽팽한 긴 줄의 한 끝을 진동자가 단순 조화 운동으로 흔들어 사인 모양 파동이 줄을 따라 간다.
// 왼쪽 장면은 진동자, 줄(x = 0부터 1 m까지 눈금, 그 너머는 흐리게 이어짐), 빨간 줄 요소와 그 요소가 오르내리는 세로 점선,
// 봉우리 하나를 따라가는 진행 방향 화살표 v(파랑)와 그 봉우리 뒤 한 파장 λ 표시다. 오른쪽은 진동자가 잡은 줄 끝과 빨간 줄 요소의 y-t 그래프다.
// 줄의 모양은 y = y_m sin(kx − ωt) (16.1.2)이고 −x 쪽을 고르면 y = y_m sin(kx + ωt) (16.1.15)이며 진동자는 x = 1 m 끝으로 옮긴다.
// 줄이 아주 길어 먼 끝에서 되돌아오는 파동은 없다고 본다(교재 16.1). 그래서 t = 0에도 줄 전체가 이미 사인 모양이다.
// λ = 2π/k (16.1.5), T = 2π/ω (16.1.8), v = ω/k (16.1.13). 화살표가 따라가는 봉우리가 범위 끝에 닿으면 한 파장의 정수배만큼 뒤의 봉우리로 옮겨 탄다.
// 빨간 줄 요소는 끌어서 x를 바꾼다(0.01 m 단위). 그래프는 정확한 식으로 t = 0부터 다시 그린다. 값을 바꾸면 t = 0으로 돌아간다(재생은 이어진다).
// 변위는 가로와 같은 축척으로 그린다. y는 cm, x는 m다. 장면 높이에 맞춰 배율 K로 글자·화살표를 키운다.
import { travel, wavelength, periodOf, speed } from './waves.js';
import { sym, panels, draggable, curve, rope, oscillator, paints, ruler } from './rope.js';
import { COLOR, tex, fmt, svgKit } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, qty } from '../../core/simshell.js';

const T_END = 5, X_LEN = 1, Y_MAX = 8, INK = '#555555';
const $ = id => document.getElementById(id);
const par = () => ({ ym: +$('ym').value, k: +$('k').value, w: +$('w').value, dir: +$('dir').value });
const yAt = (p, x, u) => travel(p.ym, p.k, p.w, p.dir, x, u);   // cm
const drvX = p => (p.dir > 0 ? 0 : X_LEN);
let t = 0, xe = 0.5, S = null, G = null, GK = null;

stage($('scene'), k => { build(k, k.el('g').parentNode); draw(); });
stage($('graphs'), k => { GK = { hold: k.el('g'), w: k.w, h: k.h }; buildGraphs(); draw(); });

// 장면. 진행 방향에 따라 진동자 자리가 바뀌므로 방향을 바꿀 때도 다시 그린다.
function build(k, layer) {
  layer.replaceChildren();
  const { el, w, h } = k, p = par();
  const K = Math.max(1, Math.min(1.8, h / 240, w / 320)), rod = 14 + 28 * K, SC = (w - rod - 50 * K) / X_LEN;
  const X0 = p.dir > 0 ? rod : w - rod - SC * X_LEN, X = x => X0 + SC * x;
  const bottom = h - 8, RY = bottom - 30 * K - 26 * K, Y0 = RY - Y_MAX / 100 * SC - 14 * K;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#rope-sky)' });
  el('line', { x1: 0, y1: Y0, x2: w, y2: Y0, stroke: '#b9c3cc', 'stroke-width': 1.2, 'stroke-dasharray': '6 6' });
  // 눈금. 진동자 막대에 가리는 끝 숫자는 막대 옆으로 비켜 쓴다.
  const end = drvX(p);
  ruler(k, K, X, RY, 0, X_LEN, 0.2, { skip: u => Math.abs(u - end) < 1e-9, label: false });
  el('text', { x: X(end) + p.dir * 8 * K, y: RY + 20 * K, 'text-anchor': p.dir > 0 ? 'start' : 'end', 'font-size': 13 * Math.sqrt(K), fill: '#4a3f30' }).textContent = String(end);
  el('text', { x: p.dir > 0 ? X(X_LEN) + 12 * K : X(0) - 12 * K, y: RY + 20 * K, 'text-anchor': p.dir > 0 ? 'start' : 'end', 'font-size': 15 * Math.sqrt(K) }).innerHTML = qty('x', 'm');
  S = { k, layer, el, set: k.set, K, w, h, SC, X0, X, Y0,
    drv: oscillator(k, K, X(end), bottom),
    str: rope(k, 'tw-rope', K, { stops: p.dir > 0 ? [[X(0), 1], [X(X_LEN), 1], [w, 0]] : [[0, 0], [X(0), 1], [X(X_LEN), 1]] }),
    guide: el('line', { stroke: COLOR.c, 'stroke-opacity': 0.6, 'stroke-width': 1.5, 'stroke-dasharray': '4 4', 'pointer-events': 'none' }),
    ticks: el('path', { stroke: COLOR.c, 'stroke-opacity': 0.6, 'stroke-width': 1.5, fill: 'none', 'pointer-events': 'none' }),
    brk: el('path', { stroke: COLOR.ink, 'stroke-width': 1.5, fill: 'none', 'pointer-events': 'none' }),
    drop: el('path', { stroke: '#8a8a8a', 'stroke-width': 1.2, 'stroke-dasharray': '2 4', fill: 'none', 'pointer-events': 'none' }),
    lam: el('text', { 'text-anchor': 'middle', 'font-size': 18 * K, 'font-family': 'Times New Roman, serif', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'pointer-events': 'none' }),
    v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 14 * K, hw: 17 * K }), lv: k.label('vel', 'v'),
    bead: el('g', { class: 'bead' }) };
  S.v.g.style.pointerEvents = 'none'; S.lv.setAttribute('font-size', 20 * K);
  el('circle', { r: 15 * K, fill: '#ffffff', 'fill-opacity': 0 }, S.bead);
  el('circle', { r: 7 * K, fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 2 }, S.bead);
  // 빨간 줄 요소를 끌어 어느 x의 요소를 볼지 고른다.
  draggable(k, S.bead, { cursor: 'ew-resize', move(q) {
    const x = Math.max(0.02, Math.min(X_LEN - 0.02, Math.round((q.x - S.X0) / S.SC * 100) / 100));
    if (x !== xe) { xe = x; buildGraphs(); draw(); }
  } });
}

// 오른쪽 그래프. 칸 이름에 그 줄 요소의 x를 쓰므로 x가 바뀌면 다시 만든다. t = T 자리에 세로 점선을 긋고 시간축 아래에 T 값을 단다.
function buildGraphs() {
  if (!GK) return;
  GK.hold.replaceChildren();
  const p = par(), kit = svgKit($('graphs'), GK.hold), at = x => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.1em">x</tspan> = ${x} m`;
  G = timeGraphs(kit, { x: 0, y: 0, w: GK.w, h: GK.h, tEnd: T_END, panels: [
    { key: 'd', name: `${qty('y', 'cm')}<tspan dx="12">${at(drvX(p))}</tspan>`, color: INK },
    { key: 'e', name: `${qty('y', 'cm')}<tspan dx="12">${at(fmt(xe, 2))}</tspan>`, color: COLOR.c },
  ] });
  for (const key of ['d', 'e']) G.range(key, -Y_MAX, Y_MAX);
  const P = panels({ w: GK.w, h: GK.h, n: 2, tEnd: T_END }), T = periodOf(p.w), X = P.gx(T);
  kit.el('line', { x1: X, y1: P.top, x2: X, y2: P.bottom, stroke: '#9a9a9a', 'stroke-dasharray': '2 5', 'stroke-width': 1.5 });
  const lt = kit.el('text', { x: X, y: P.bottom + 36, 'text-anchor': 'middle', 'font-size': 16 });
  lt.innerHTML = `${qty('T')} = ${fmt(T, 2)} s`;   // 칸 이름과 겹치지 않게 시간축 아래에 단다
  // 바로 위 시간축 눈금 숫자와 겹치면 그 숫자만 뺀다(눈금선은 남는다). T 값이 그 자리를 대신 읽힌다.
  const b = lt.getBBox();
  if (b.width) for (const e of $('graphs').querySelectorAll('text')) {
    if (e === lt || e.closest('text') !== e || !/^\s*[-−]?\d+(\.\d+)?\s*$/.test(e.textContent)) continue;
    const c = e.getBBox();
    if (c.y > P.bottom && c.x < b.x + b.width + 2 && c.x + c.width > b.x - 2 && c.y < b.y + b.height && c.y + c.height > b.y) e.style.display = 'none';
  }
}

// 화살표가 따라가는 봉우리의 x. 봉우리는 kx ∓ ωt = π/2 + 2πj인 곳이다. 뒤로 한 파장(λ 표시)과 앞으로 화살표가 들어갈 범위 안에서 고른다.
function crest(p, u) {
  const lam = wavelength(p.k), arrow = 34 * S.K / S.SC, base = (Math.PI / 2 + p.dir * p.w * u) / p.k;
  const xa = p.dir > 0 ? lam + 0.02 : arrow + 0.01, xb = p.dir > 0 ? X_LEN - arrow - 0.01 : X_LEN - lam - 0.02;
  const span = Math.max(1, Math.floor((xb - xa) / lam + 1e-9)) * lam, mod = a => ((a % span) + span) % span;
  return p.dir > 0 ? xa + mod(base - xa) : xb - mod(xb - base);
}

function draw() {
  if (!S || !G) return;
  const p = par(), { X, Y0, SC, K, set } = S, Y = y => Y0 - y / 100 * SC;
  S.str.set(curve(p.dir > 0 ? X(0) : 0, p.dir > 0 ? S.w : X(X_LEN), Xs => Y(yAt(p, (Xs - S.X0) / SC, t)), 320));
  S.drv.set(Y(yAt(p, drvX(p), t)));
  const Xe = X(xe), A = p.ym / 100 * SC;
  set(S.bead, { transform: `translate(${Xe.toFixed(1)},${Y(yAt(p, xe, t)).toFixed(1)})` });
  set(S.guide, { x1: Xe, y1: Y0 - A - 9 * K, x2: Xe, y2: Y0 + A + 9 * K });
  S.ticks.setAttribute('d', `M${(Xe - 6 * K).toFixed(1)},${(Y0 - A).toFixed(1)}h${(12 * K).toFixed(1)}M${(Xe - 6 * K).toFixed(1)},${(Y0 + A).toFixed(1)}h${(12 * K).toFixed(1)}`);
  // 봉우리 화살표와 그 뒤 한 파장
  const lam = wavelength(p.k), xc = crest(p, t), xr = xc - p.dir * lam, ya = Y0 - A - 16 * K, yb = Y0 - A - 40 * K;
  S.v.set(X(xc), ya, X(xc) + p.dir * 34 * K, ya);
  set(S.lv, { x: X(xc) + p.dir * 48 * K, y: ya + 7 * K });
  const a = Math.min(X(xc), X(xr)), b = Math.max(X(xc), X(xr));
  S.brk.setAttribute('d', `M${a.toFixed(1)},${(yb - 6 * K).toFixed(1)}v${(12 * K).toFixed(1)}M${a.toFixed(1)},${yb.toFixed(1)}H${b.toFixed(1)}M${b.toFixed(1)},${(yb - 6 * K).toFixed(1)}v${(12 * K).toFixed(1)}`);
  const down = Z => `M${Z.toFixed(1)},${(yb + 6 * K).toFixed(1)}V${(Math.abs(Z - X(xc)) < 1 ? ya - 10 * K : Y0 - A).toFixed(1)}`;   // 화살표가 있는 봉우리 쪽은 화살표 위에서 멈춘다
  S.drop.setAttribute('d', down(a) + down(b));
  set(S.lam, { x: (a + b) / 2, y: yb - 9 * K });
  S.lam.innerHTML = `<tspan font-style="italic">λ</tspan> = ${fmt(lam, 2)} m`;
  const n = Math.max(1, Math.ceil(t * 80)), d = [], e = [];
  for (let i = 0; i <= n; i++) { const u = t * i / n; d.push([u, yAt(p, drvX(p), u)]); e.push([u, yAt(p, xe, u)]); }
  G.draw({ d, e }, t);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('ymval').innerHTML = tex(`${fmt(p.ym)}\\ \\mathrm{cm}`);
  $('kval').innerHTML = tex(`${p.k}\\ \\mathrm{rad/m}`);
  $('wval').innerHTML = tex(`${p.w}\\ \\mathrm{rad/s}`);
  $('yval').innerHTML = tex(`\\textcolor{#840025}{y(${fmt(xe, 2)}\\ \\mathrm{m},\\, t) = ${fmt(yAt(p, xe, t), 2)}\\ \\mathrm{cm}}`);
  $('vval').innerHTML = tex(`v = \\omega/k = ${fmt(speed(p.k, p.w), 2)}\\ \\mathrm{m/s}`);
}

clock({
  step(dt) {
    t = Math.min(T_END, t + dt);
    if (T_END - t < 1e-9) t = T_END;
    draw();
    return t < T_END;
  },
  reset() { t = 0; draw(); },
  ended: () => t >= T_END,
});
for (const id of ['ym', 'k', 'w']) $(id).addEventListener('input', () => { t = 0; buildGraphs(); draw(); });
$('dir').addEventListener('change', () => { t = 0; if (S) build(S.k, S.layer); buildGraphs(); draw(); });
