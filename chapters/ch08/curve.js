// 8장 "퍼텐셜 에너지 곡선" 시뮬레이션(공용 틀 core/simshell.js). 질량 1.0 kg인 구슬이 x축 철사를 따라 마찰 없이 움직이고,
// 구슬에 작용하는 보존력의 퍼텐셜 에너지가 U(x)다(교재 8.3, 그림 8.3.1과 같은 꼴의 곡선, conserve.js CURVE).
// 위 그래프는 U(x)(진한 빨강)와 역학적 에너지 E_mec 수평선(점선)이다. U > E_mec인 구간은 회색으로 칠하고 E_mec 선과 곡선이 만나는 되돌이점에 점을 찍는다.
// 구슬 위치에서 곡선에 접선을 긋고, 접선부터 E_mec 선까지의 세로 길이로 K = E_mec − U(x) (8.3.4)를 파란 막대로 보인다.
// 가운데 그래프는 F(x) = −dU/dx (8.3.2, 주황)이고, 맨 아래는 철사 위 구슬과 힘 F(주황), 속도 v(파랑) 화살표다. 세 칸은 같은 x 눈금을 쓴다.
// 구슬은 처음 위치 x0에서 +x 쪽으로 K = E_mec − U(x0)를 갖고 출발한다. 오른쪽 끝(x = 10 m)에 닿으면 멈춘다.
// E_mec는 slider나 E_mec 선 오른쪽 끝 손잡이를 위아래로 끌어 바꾸고, x0는 slider나 구슬(또는 곡선 위 점)을 좌우로 끌어 바꾼다(0.1 단위).
// 갈 수 없는 곳에 x0를 두려 하면 가장 가까운 되돌이점에 둔다. 무엇을 바꾸든 처음으로 돌아간다.
// 적분은 4차 룽게–쿠타(1 ms 걸음, conserve.js curveStep)다. 글자·화살표는 장면 높이에 맞춰 함께 키운다(배율 K, 1.8배까지).
import { U, F, crossings, allowed, curveStep, X_MAX } from './conserve.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, minus } from '../../core/simshell.js';
import { halo, sub } from './scenery.js';

const MASS = 1, U_LO = -1.4, U_HI = 8, F_LIM = 6;
const $ = id => document.getElementById(id);
const E = () => Number($('E').value);
const IT = s => `<tspan font-style="italic" font-family="Times New Roman, serif">${s}</tspan>`;
let x0 = 2, t = 0, x = 2, v = 0, drag = null;
let S = null;   // 장면. 화면 크기가 바뀌면 stage가 다시 만든다.

// 되돌이점(곡선이 E_mec 선을 지나 넘어가는 점)만 고른다. 곡선이 아래에서 닿기만 하는 언덕 꼭대기는 빼고 우물 바닥은 넣는다.
const turns = e => crossings(e).filter(c => [c - 1e-4, c + 1e-4].some(u => u >= 0 && u <= X_MAX && U(u) > e + 1e-12));
// x에 가장 가까운 허용된 점. 갈 수 없는 곳이면 가장 가까운 되돌이점이다.
function nearestAllowed(u, e) {
  if (U(u) <= e + 1e-12) return u;
  return turns(e).reduce((b, c) => (Math.abs(c - u) < Math.abs(b - u) ? c : b), Infinity);
}

$('xval').innerHTML = tex('x = 00.00\\ \\mathrm{m}'); $('Kval').innerHTML = tex('K = 00.00\\ \\mathrm{J}');
$('Fval').innerHTML = tex('F = -0.00\\ \\mathrm{N}');
stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240, w / 330)), q = Math.sqrt(K);
  const ro = document.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect();
  const RX = ro.right - sv.left, RB = ro.bottom - sv.top;
  const wide = w > 700, PL = wide ? Math.max(RX + 52 * q, 70 * q) : 50 * q, PR = w - 78 * q;
  const UT = wide ? 26 * q : RB + 30 * q, avail = h - 8 - UT - 128 * q;   // 128q = F 칸 위 틈 32q + F 칸 아래 눈금과 철사 96q
  const UB = UT + 0.66 * avail, FT = UB + 32 * q, FB = FT + 0.34 * avail, TY = FB + 58 * q;
  const gx = u => PL + (PR - PL) * u / X_MAX, ux = X => (X - PL) * X_MAX / (PR - PL);
  const gu = e => UB - (UB - UT) * (e - U_LO) / (U_HI - U_LO), eu = Y => U_LO + (UB - Y) * (U_HI - U_LO) / (UB - UT);
  const gf = f => (FT + FB) / 2 - (FB - FT) / 2 * f / F_LIM;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: '#fbfcfe' });
  const small = { 'font-size': 13 * q, fill: '#555555' }, ink = { stroke: COLOR.ink, 'stroke-width': 1.2 };
  const shade = el('g');
  // U 그래프 칸. 4변 테두리, 0 선, 바깥 눈금.
  el('rect', { x: PL, y: UT, width: PR - PL, height: UB - UT, fill: 'none', ...ink });
  el('line', { x1: PL, x2: PR, y1: gu(0), y2: gu(0), stroke: '#d0d0d0' });
  for (let e = 0; e <= U_HI; e += 2) {
    el('line', { x1: PL - 5, x2: PL, y1: gu(e), y2: gu(e), ...ink });
    el('text', { x: PL - 9, y: gu(e) + 4, 'text-anchor': 'end', ...small }).textContent = String(e);
  }
  el('text', { x: PL, y: UT - 8 * q, 'font-size': 16 * q, fill: COLOR.c }).innerHTML = `${IT('U')} (J)`;
  // F 그래프 칸.
  el('rect', { x: PL, y: FT, width: PR - PL, height: FB - FT, fill: 'none', ...ink });
  el('line', { x1: PL, x2: PR, y1: gf(0), y2: gf(0), stroke: '#d0d0d0' });
  for (const f of [-5, 0, 5]) {
    el('line', { x1: PL - 5, x2: PL, y1: gf(f), y2: gf(f), ...ink });
    el('text', { x: PL - 9, y: gf(f) + 4, 'text-anchor': 'end', ...small }).textContent = minus(f);
  }
  el('text', { x: PL, y: FT - 8 * q, 'font-size': 16 * q, fill: COLOR.b }).innerHTML = `${IT('F')} (N)`;
  for (let u = 0; u <= X_MAX; u += 1) for (const B of [UB, FB]) el('line', { x1: gx(u), x2: gx(u), y1: B, y2: B + 5, ...ink });
  for (let u = 0; u <= X_MAX; u += 1) el('text', { x: gx(u), y: FB + 19 * q, 'text-anchor': 'middle', ...small }).textContent = String(u);
  el('text', { x: PR + 10 * q, y: FB + 19 * q, 'font-size': 15 * q }).innerHTML = `${IT('x')} (m)`;
  // 곡선 두 개. 0.02 m마다 점을 찍어 잇는다.
  const pts = f => Array.from({ length: 501 }, (_, i) => { const u = i * X_MAX / 500; return `${gx(u).toFixed(1)},${f(u).toFixed(1)}`; }).join(' ');
  el('polyline', { points: pts(u => gu(U(u))), fill: 'none', stroke: COLOR.c, 'stroke-width': 3, 'stroke-linejoin': 'round' });
  el('polyline', { points: pts(u => gf(F(u))), fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
  // 철사(x축)와 양 끝 멈춤쇠. 갈 수 없는 구간은 철사 위에도 칠한다.
  el('line', { x1: gx(0) - 10 * q, x2: gx(X_MAX) + 10 * q, y1: TY, y2: TY, stroke: '#7b8691', 'stroke-width': 4 * q, 'stroke-linecap': 'round' });
  for (const u of [0, X_MAX]) el('rect', { x: gx(u) + (u ? 0 : -8 * q), y: TY - 12 * q, width: 8 * q, height: 24 * q, rx: 2, fill: '#9aa4ae', stroke: '#4c565f' });
  const drops = el('g');
  const tline = el('line', { stroke: COLOR.ink, 'stroke-width': 1.6, 'stroke-dasharray': '7 4' }), tlab = halo(el('text', { 'font-size': 16 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' }));
  tlab.textContent = 'dU/dx';
  const Kbar = el('rect', { width: 10 * q, fill: COLOR.vel, 'fill-opacity': 0.85 }), Klab = halo(k.label('vel', 'K'));
  Klab.setAttribute('font-size', 20 * q); Klab.setAttribute('text-anchor', 'start');
  const eLine = el('line', { x1: PL, x2: PR, stroke: COLOR.ink, 'stroke-width': 2, 'stroke-dasharray': '8 5' });
  const eLab = el('text', { x: PR + 8 * q, 'font-size': 18 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' });
  eLab.innerHTML = sub('E', 'mec');
  // 평형점. 기울기가 0인 곡선의 바닥과 꼭대기. E_mec 선과 K 막대보다 위에 그려 흰 테두리가 선을 가린다.
  // 우물 아래 글자(side 1)는 E_mec 선이 글자를 지나면 선 아래로, 언덕 위 글자(side −1)는 선 위로 비킨다(draw).
  const tag = (u, e, s, side) => { const t = halo(el('text', { x: gx(u), y: gu(e), 'text-anchor': 'middle', ...small })); t.textContent = s; return { t, X: gx(u), Y: gu(e), side }; };
  const tags = [tag(2, -0.95, '안정 평형', 1), tag(6, 0.15, '안정 평형', 1), tag(4, 3.45, '불안정 평형', -1)];
  const dots = el('g');
  const mark = el('circle', { r: 7 * q, fill: '#ffffff', stroke: COLOR.c, 'stroke-width': 3, style: 'cursor: ew-resize' });
  const fdot = el('circle', { r: 5 * q, fill: COLOR.b });
  const grip = el('circle', { cx: PR, r: 9 * q, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5, style: 'cursor: ns-resize' });
  const KA = Math.min(K, 1.4);
  const FA = bigArrow(k, COLOR.b, { bw: 7 * KA, hl: 15 * KA, hw: 18 * KA }), VA = bigArrow(k, COLOR.vel, { bw: 6 * KA, hl: 14 * KA, hw: 16 * KA });
  const FL = halo(k.label('b', 'F')), VL = halo(k.label('vel', 'v'));
  FL.setAttribute('font-size', 20 * q); VL.setAttribute('font-size', 20 * q);
  const bead = el('g', { style: 'cursor: ew-resize' });
  el('ellipse', { rx: 13 * q, ry: 11 * q, fill: '#d9484a', stroke: '#7a1c1d', 'stroke-width': 1.5 }, bead);
  el('ellipse', { cx: -4 * q, cy: -4 * q, rx: 4 * q, ry: 3 * q, fill: '#ffffff', 'fill-opacity': 0.7 }, bead);
  S = { el, set, toSvg: k.toSvg, K, q, gx, ux, gu, eu, gf, PL, PR, UT, UB, FT, FB, TY, tags, shade, drops, tline, tlab, Kbar, Klab, eLine, eLab, dots, mark, fdot, grip, FA, VA, FL, VL, bead,
    FK: 90 * q / F_LIM, VK: 70 * q / Math.sqrt(2 * 6 / MASS) };   // 6 N, 가장 빠를 수 있는 속력이 화살표 90q, 70q px
  // 끌기. 장면 svg가 포인터를 잡아, 끄는 동안 장면을 다시 그려도 끌기가 이어진다.
  for (const [g, kind] of [[grip, 'E'], [mark, 'x'], [bead, 'x']]) g.addEventListener('pointerdown', ev => {
    ev.preventDefault(); ck.stop(); drag = kind; $('scene').setPointerCapture(ev.pointerId); move(ev);
  });
  draw();
});
function move(ev) {
  const p = S.toSvg(ev);
  if (drag === 'E') {
    const e = Math.max(0.5, Math.min(6, Math.round(S.eu(p.y) * 10) / 10));
    if (e !== E()) { $('E').value = e; changed(); }
  } else {
    const u = Math.max(0, Math.min(X_MAX, Math.round(S.ux(p.x) * 10) / 10));
    $('x0').value = u; x0 = nearestAllowed(u, E()); restart();
  }
}
$('scene').addEventListener('pointermove', ev => { if (drag && S) move(ev); });
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { drag = null; });

// E_mec가 바뀌면 갈 수 없는 곳에 놓인 x0를 가장 가까운 되돌이점으로 옮긴다.
function changed() { x0 = nearestAllowed(Number($('x0').value), E()); restart(); }

function draw() {
  if (!S) return;
  const e = E(), { K, q, gx, gu, gf, PL, PR, UT, UB, FB, TY } = S;
  // 갈 수 없는 구간(U > E_mec)을 U 그래프와 철사 위에 칠한다.
  S.shade.replaceChildren();
  const cuts = [0, ...crossings(e), X_MAX];
  for (let i = 0; i < cuts.length - 1; i++) {
    const a = cuts[i], b = cuts[i + 1];
    if (b - a < 1e-9 || U((a + b) / 2) <= e) continue;
    S.el('rect', { x: gx(a), y: UT, width: gx(b) - gx(a), height: UB - UT, fill: '#8a8a8a', 'fill-opacity': 0.16 }, S.shade);
    S.el('rect', { x: gx(a), y: TY - 16 * q, width: gx(b) - gx(a), height: 32 * q, fill: '#8a8a8a', 'fill-opacity': 0.16 }, S.shade);
  }
  S.set(S.eLine, { y1: gu(e), y2: gu(e) }); S.set(S.eLab, { y: gu(e) - 12 * q }); S.set(S.grip, { cy: gu(e) });
  // 글자 줄(기준선 위 11q부터 아래 3q)에 E_mec 선이 들어오면 글자를 선 반대쪽으로 옮긴다.
  const YE = gu(e);
  for (const g of S.tags) {
    const hit = YE > g.Y - 15 * q && YE < g.Y + 7 * q;
    g.y = !hit ? g.Y : g.side > 0 ? YE + 17 * q : YE - 7 * q;
    S.set(g.t, { y: g.y });
  }
  // 되돌이점. 구슬이 오가는 구간의 두 끝에서는 철사까지 점선을 내린다.
  S.dots.replaceChildren(); S.drops.replaceChildren();
  const span = allowed(e, x) ?? [x, x];
  for (const c of turns(e)) {
    S.el('circle', { cx: gx(c), cy: gu(e), r: 5.5 * q, fill: COLOR.ink }, S.dots);
    if (Math.abs(c - span[0]) < 1e-9 || Math.abs(c - span[1]) < 1e-9) S.el('line', { x1: gx(c), x2: gx(c), y1: gu(e), y2: TY, stroke: '#8a8a8a', 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }, S.drops);
  }
  const X = gx(x), u = U(x), f = F(x), kin = Math.max(0, e - u);
  S.el('line', { x1: X, x2: X, y1: gu(u), y2: TY, stroke: '#b0b0b0', 'stroke-width': 1 }, S.drops);
  // 접선. 기울기 dU/dx를 화면 좌표로 바꿔 구슬 위치 양쪽으로 같은 길이만큼 긋는다.
  // 그래프 칸을 벗어나지 않게 양쪽 길이를 줄인다.
  const sx = (PR - PL) / X_MAX, sy = (UB - UT) / (U_HI - U_LO), n = Math.hypot(1, f * sy / sx), ex = 1 / n, ey = -f * sy / sx / n, Y0 = gu(u);
  const reach = sgn => Math.min(70 * q, ...[[ex, PL, PR, X], [ey, UT, UB, Y0]].map(([d, lo, hi, p]) => (Math.abs(d) < 1e-9 ? Infinity : (sgn * d > 0 ? hi - p : p - lo) / Math.abs(d))));
  const a = reach(-1), b = reach(1);
  S.set(S.tline, { x1: X - a * ex, y1: Y0 - a * ey, x2: X + b * ex, y2: Y0 + b * ey });
  const lx = X + b * ex, right = lx + 52 * q < PR;
  S.tlab.setAttribute('text-anchor', right ? 'start' : 'end');
  S.set(S.tlab, { x: lx + (right ? 6 : -6) * q, y: Math.max(UT + 16 * q, Math.min(UB - 6 * q, Y0 + b * ey + (ey > 0 ? 16 : -4) * q)) });
  S.set(S.Kbar, { x: X - 5 * q, y: gu(e), height: gu(u) - gu(e) }); S.Kbar.style.display = kin > 1e-6 ? '' : 'none';
  // K 막대가 평형점 글자를 지나면 글자를 막대 왼쪽으로 비킨다(K 이름은 막대 오른쪽). K 이름이 글자에 닿으면 글자 위나 아래로 비킨다.
  for (const g of S.tags) {
    const half = g.t.getBBox().width / 2 + 4 * q, cross = kin > 1e-6 && Math.abs(X - g.X) < half + 5 * q && g.y - 11 * q < gu(u) && g.y + 3 * q > gu(e);
    S.set(g.t, { x: cross ? X - 9 * q : g.X, 'text-anchor': cross ? 'end' : 'middle' });
  }
  let yK = (gu(e) + gu(u)) / 2 + 7 * q;
  for (const g of S.tags) if (Math.abs(X - g.X) < 50 * q && Math.abs(yK - g.y) < 20 * q) yK = g.y - 20 * q > gu(e) + 14 * q ? g.y - 20 * q : g.y + 22 * q;
  S.set(S.Klab, { x: X + 9 * q, y: yK }); S.Klab.style.display = gu(u) - gu(e) > 18 * q ? '' : 'none';
  S.set(S.mark, { cx: X, cy: gu(u) }); S.set(S.fdot, { cx: X, cy: gf(f) });
  // 철사 위 구슬과 힘·속도 화살표. 힘은 구슬 위, 속도는 구슬 아래에 그린다.
  S.set(S.bead, { transform: `translate(${X.toFixed(1)},${TY.toFixed(1)})` });
  const lf = f * S.FK, lv = v * S.VK, yF = TY - 26 * q, yV = TY + 26 * q;
  S.FA.set(X, yF, X + lf, yF); S.set(S.FL, { x: X + lf + Math.sign(lf || 1) * 16 * q, y: yF + 7 * q }); S.FL.style.display = Math.abs(lf) > 2 ? '' : 'none';
  S.VA.set(X, yV, X + lv, yV); S.set(S.VL, { x: X + lv + Math.sign(lv || 1) * 14 * q, y: yV + 7 * q }); S.VL.style.display = Math.abs(lv) > 2 ? '' : 'none';
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('Eval').innerHTML = tex(`${fmt(e)}\\ \\mathrm{J}`);
  $('x0val').innerHTML = tex(`${fmt(x0)}\\ \\mathrm{m}`);
  $('xval').innerHTML = tex(`x = ${fmt(x, 2)}\\ \\mathrm{m}`);
  $('Kval').innerHTML = tex(`K = ${fmt(kin, 2)}\\ \\mathrm{J}`);
  $('Fval').innerHTML = tex(`\\textcolor{#840025}{F = ${fmt(f, 2)}\\ \\mathrm{N}}`);
}

function restart() {
  t = 0; x = x0; v = Math.sqrt(2 * Math.max(0, E() - U(x0)) / MASS);
  draw();
}
const ck = clock({
  step(dt) {
    [x, v] = curveStep(x, v, dt, MASS); t += dt;
    if (x >= X_MAX) { x = X_MAX; draw(); return false; }
    draw();
    return true;
  },
  reset: restart,
  ended: () => x >= X_MAX,
});
$('E').addEventListener('input', () => { ck.stop(); changed(); });
$('x0').addEventListener('input', () => { ck.stop(); changed(); });
restart();
