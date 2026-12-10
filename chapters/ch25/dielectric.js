// 25장 "유전체가 있는 축전기" 시뮬레이션(공용 틀 core/simshell.js). 넓이 A = 100 cm²(한 변 10 cm), 간격 d = 5.00 mm인 평행판 축전기를
// 비스듬히 보고, 오른쪽에서 극판 사이로 유전체 판(교재 표 25.5.1의 고체)을 x(0–10 cm)만큼 밀어 넣는다. 판을 좌우로 끌거나 slider로 바꾼다.
// 왼쪽에는 전지(12.0 V)와 칼날 스위치, 늘 극판에 이어 둔 전위차계가 있다.
// 넣은 부분과 빈 부분은 같은 전위차를 받는 두 축전기의 병렬연결이라 C = κ C_air(x/10 cm) + C_air(1 − x/10 cm) (25.3.1, 25.5.2)이고 x = 10 cm이면 κ C_air다.
// 전지에 이어 있으면 V = 12.0 V, q = CV이고, 스위치를 열면 그때의 q가 그대로 남아 V = q/C가 된다(전위차계 바늘).
// 극판 사이 전기장은 어디서나 E = V/d라 전기력선 간격(초록)은 V에 반비례하고 두 영역에서 같다. 극판의 자유 전하 알갱이는
// 빈 곳에서 선마다 하나, 유전체 위에서는 κ배로 촘촘하다. 유전체 윗면과 아랫면의 유도 전하는 그 차이(κ − 1배)만큼 작은 알갱이로 그린다.
// 읽기 칸은 V(전위차계), q, C = q/V(빨간 식)다.
// 학생이 알아내는 것 하나(2026-12-09 기록 더함) "전지를 떼고 유전체를 끝까지 넣으면 V가 1/κ로 줄어 C가 κ배가 된다."
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (넣은 길이 x, 전위차계 V)를 그래프에 찍는다. 같은 무리, 같은 x의 점은 새 값으로 바꾼다. 같은 유전체, 같은 연결 상태(떼었으면 같은 q)의 점은 채워 그리고 나머지는 흐리게 둔다.
// 같은 묶음에 x = 0과 x = 10 cm 점이 있으면 두 V의 비를 그래프에 적는다. 식 (25.5.2) 기준선은 처음에 꺼 두고, 켜면 지금 q로 구한 V(x) = q/C(x)를 그린다.
// ↺는 설정을 처음 값(파이렉스, x = 0, 전지 연결)으로 돌리고 기록을 지운다.
import { partlyFilled, parallelPlate, SOLIDS, sig, sigText } from './capacitance.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { paints, valText, draggable, cell, knifeSwitch, chargeDot, headAt, EFLD, INK } from './scenery.js';
import { recPanel, legendRow, upTo, it, BLUE } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const AREA = 0.01, GAP = 0.005, V0 = 12, SIDE = 10;   // m², m, V, cm
const LOOK = { polystyrene: ['#fbfbf8', '#dcdcd4'], paper: ['#f7efd9', '#e1d2a8'], pyrex: ['#e3f1f4', '#b5d3da'], mica: ['#e9cfc4', '#b88d7e'], porcelain: ['#ffffff', '#d9dde3'] };
const $ = id => document.getElementById(id);
$('mat').innerHTML = SOLIDS.map(s => `<option value="${s.key}"${s.key === 'pyrex' ? ' selected' : ''}>${s.name}</option>`).join('');
const mat = () => SOLIDS.find(s => s.key === $('mat').value), f = () => Number($('x').value) / SIDE, on = () => $('on').checked;
let qHeld = 0, S = null, G = null, recs = [];
function state() {
  const C = partlyFilled(mat().kappa, f(), AREA, GAP), q = on() ? C * V0 : qHeld;
  return { C, q, V: q / C, Cair: parallelPlate(AREA, GAP) };
}

stage($('scene'), k => {
  const { el, w, h } = k;
  paints(el);
  el('defs').insertAdjacentHTML('beforeend', `<pattern id="grain25" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0,8 L8,0" stroke="#000000" stroke-opacity="0.06" stroke-width="1"/></pattern>`);
  readout();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700, top = narrow ? rb.bottom - box.top + 14 : 20;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room25)' });
  const H = h - top - 16;
  const xb = narrow ? 30 : Math.max(60, (rb.right - box.left) / 2), xm = xb + (narrow ? 62 : 140), x0 = xm + (narrow ? 100 : 190);
  const L = Math.max(60, Math.min((w - x0 - 24) / 2.34, H * 1.2)), gap = Math.min(150, 0.32 * H);
  const yB = Math.min(h - 70, top + 0.5 * H + 0.1 * L + gap / 2);
  const deskY = Math.min(yB + 12 + 58, h - 8);
  el('rect', { x: 0, y: deskY, width: w, height: h, fill: 'url(#desk25)' });
  el('line', { x1: 0, y1: deskY, x2: w, y2: deskY, stroke: '#9c8a6c', 'stroke-width': 2 });
  const Yw = narrow ? top + 40 : Math.max(rb.bottom - box.top + 48, yB - gap - 12 - 30);
  S = { k, el, w, h, xb, xm, x0, L, gap, yB, yT: yB - gap, deskY, Yw, narrow, T: 12, fs: narrow ? 13 : 15, dyn: el('g') };
  S.grab = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01 });
  let p0 = 0, x00 = 0;
  draggable($('scene'), S.grab, k.toSvg, { cursor: 'ew-resize', start: p => { p0 = p.x; x00 = Number($('x').value); }, move: p => {
    const v = Math.max(0, Math.min(SIDE, Math.round((x00 - (p.x - p0) / S.L * SIDE) * 2) / 2));
    if (v !== Number($('x').value)) { $('x').value = v; draw(); }
  } });
  draw();
});

function slab(g, x, y, L, T, top, side, front) {
  const { el } = S, dx = 0.32 * L, dy = -0.2 * L;
  el('path', { d: `M${x},${y} L${x + L},${y} L${x + L + dx},${y + dy} L${x + dx},${y + dy} Z`, fill: top, stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('path', { d: `M${x + L},${y} L${x + L + dx},${y + dy} L${x + L + dx},${y + dy + T} L${x + L},${y + T} Z`, fill: side, stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('rect', { x, y, width: L, height: T, fill: front, stroke: '#4a5058', 'stroke-width': 1 }, g);
}
// [a, b] 구간에 간격 sp로 고르게 놓은 점들의 x
function spread(a, b, sp) { const n = b - a > 1 && Number.isFinite(sp) ? Math.max(1, Math.round((b - a) / sp)) : 0; return Array.from({ length: n }, (_, i) => a + (b - a) * (i + 0.5) / n); }

// 전위차계(바늘 계기). 가운데 아래 (cx, cy), 반지름 r. 눈금 끝값은 V가 들어가는 15, 30, 60, 100 V 가운데 가장 작은 것.
function meter(g, cx, cy, r, V) {
  const { el } = S, full = [15, 30, 60, 100].find(m => V <= m + 1e-9) ?? 100;
  el('rect', { x: cx - r - 12, y: cy - r - 12, width: 2 * r + 24, height: r + 34, rx: 8, fill: '#2f343a', stroke: '#111', 'stroke-width': 1 }, g);
  el('path', { d: `M${cx - r},${cy} A${r},${r} 0 0 1 ${cx + r},${cy} Z`, fill: '#fbf8ef', stroke: '#8b8f94', 'stroke-width': 1 }, g);
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * (1 - i / 10), r0 = i % 5 ? 0.82 * r : 0.72 * r;
    el('line', { x1: cx + r0 * Math.cos(a), y1: cy - r0 * Math.sin(a), x2: cx + 0.94 * r * Math.cos(a), y2: cy - 0.94 * r * Math.sin(a), stroke: '#333', 'stroke-width': i % 5 ? 0.8 : 1.4 }, g);
  }
  const a = Math.PI * (1 - Math.min(1, V / full));
  el('line', { x1: cx, y1: cy, x2: cx + 0.9 * r * Math.cos(a), y2: cy - 0.9 * r * Math.sin(a), stroke: '#000000', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
  // 눈금 숫자는 바늘 위에 흰 테두리로 그려 바늘이 지나가도 읽힌다.
  for (const i of [0, 5, 10]) {
    const b = Math.PI * (1 - i / 10) + (i === 0 ? -0.35 : i === 10 ? 0.35 : 0);
    el('text', { x: cx + 0.52 * r * Math.cos(b), y: cy - 0.52 * r * Math.sin(b) + 4, 'text-anchor': 'middle', 'font-size': r < 30 ? 9 : 11, fill: '#333', stroke: '#fbf8ef', 'stroke-width': 3, 'paint-order': 'stroke' }, g).textContent = String(full * i / 10);
  }
  el('circle', { cx, cy, r: 4, fill: '#111' }, g);
  el('text', { x: cx, y: cy + 17, 'text-anchor': 'middle', 'font-size': 12, 'font-weight': 700, fill: '#e8eaed' }, g).textContent = 'V';
  el('circle', { cx: cx - r + 2, cy: cy - r - 12, r: 4.5, fill: '#D55E00', stroke: '#111' }, g);
  el('circle', { cx: cx + r - 2, cy: cy - r - 12, r: 4.5, fill: '#222', stroke: '#111' }, g);
  return { top: cy - r - 12, bottom: cy + 22 };
}

function draw() {
  if (!S) return;
  const { el, x0, L, gap, yB, yT, T, fs, Yw } = S, st = state(), g = S.dyn, m = mat(), kap = m.kappa, fr = f();
  g.replaceChildren();
  const dx = 0.32 * L, dy = -0.2 * L;
  // 전선, 전지, 스위치, 전위차계
  const xL = x0 - 22, xL2 = x0 - 44, Y2 = yB + T + 34;
  const batH = Math.min(140, (Y2 - Yw) * 0.55), batTop = (Yw + Y2) / 2 - batH / 2, batBot = batTop + batH;
  const wire = { fill: 'none', stroke: '#000000', 'stroke-width': 2.6, 'stroke-linejoin': 'round' };
  const sx1 = S.xb + (S.xm - S.xb) * 0.25, sx2 = sx1 + Math.min(44, (S.xm - S.xb) * 0.45);
  const mr = S.w < 560 ? 24 : S.narrow ? 32 : 40, mcy = (Yw + Y2) / 2 + mr / 2;
  el('path', { d: `M${S.xb},${batTop} V${Yw} H${sx1} M${sx2},${Yw} H${xL} V${yT - T / 2} H${x0}`, ...wire }, g);
  el('path', { d: `M${S.xb},${batBot} V${Y2} H${xL2} V${yB + T / 2} H${x0}`, ...wire }, g);
  el('path', { d: `M${S.xm - mr + 2},${Yw} V${mcy - mr - 12} M${S.xm + mr - 2},${Y2} V${mcy + 22}`, ...wire }, g);
  el('circle', { cx: S.xm - mr + 2, cy: Yw, r: 4, fill: '#000000' }, g); el('circle', { cx: S.xm + mr - 2, cy: Y2, r: 4, fill: '#000000' }, g);
  meter(g, S.xm, mcy, mr, st.V);
  const bat = cell(el, g, S.xb, batTop, S.narrow ? 34 : 46, batH);
  bat.label.textContent = `${sig(V0)} V`;
  knifeSwitch(el, g, sx1, sx2, Yw, () => { $('on').checked = !on(); $('on').dispatchEvent(new Event('change')); }).set(on());
  // 아래 극판과 받침 기둥
  for (const q of [0.12, 0.88]) el('rect', { x: x0 + L * q - 6 + dx * 0.4, y: yB + T + dy * 0.4, width: 12, height: S.deskY - yB - T - dy * 0.4, fill: '#3b3f45', stroke: '#111', 'stroke-width': 1 }, g);
  slab(g, x0, yB, L, T, 'url(#metaltop25)', '#8f99a3', 'url(#metal25)');
  // 전기장(E = V/d)과 전하 알갱이 간격. 빈 곳은 선마다 자유 전하 하나.
  const E = st.V / GAP, sp = E > 0 ? Math.max(14, 48 * 2400 / E) : Infinity;
  const xs = x0 + L * (1 - fr);              // 유전체가 시작하는 x
  const lines = [...spread(x0, xs, sp), ...spread(xs, x0 + L, sp)];
  const freeAir = spread(x0, xs, sp), freeDiel = spread(xs, x0 + L, sp / kap), induced = spread(xs, x0 + L, sp / (kap - 1));
  for (const x of lines.filter(x => x < xs)) { el('line', { x1: x, y1: yT, x2: x, y2: yB, stroke: EFLD, 'stroke-width': 2 }, g); headAt(el, g, x, (yT + yB) / 2 + 4, 0, 1); }
  // 유전체 판(넣은 부분은 위 극판에 가려진다)
  const [c1, c2] = LOOK[m.key], sx = xs;
  slab(g, sx, yT + 1, L, gap - 2, c1, c2, c1);
  el('rect', { x: sx, y: yT + 1, width: L, height: gap - 2, fill: 'url(#grain25)' }, g);
  for (const x of induced) { chargeDot(el, g, x, yT + 8, -1, 3.2); chargeDot(el, g, x, yB - 8, 1, 3.2); }
  for (const x of lines.filter(x => x >= xs)) { el('line', { x1: x, y1: yT + 14, x2: x, y2: yB - 14, stroke: EFLD, 'stroke-width': 2 }, g); headAt(el, g, x, (yT + yB) / 2 + 4, 0, 1); }
  for (const x of [...freeAir, ...freeDiel]) chargeDot(el, g, x, yB + T / 2, -1, 4);
  slab(g, x0, yT - T, L, T, 'url(#metaltop25)', '#8f99a3', 'url(#metal25)');
  for (const x of [...freeAir, ...freeDiel]) chargeDot(el, g, x, yT - T / 2, 1, 4);
  // 판 손잡이(앞면 오른쪽 끝)와 끌기 대상
  el('rect', { x: sx + L - 2, y: yT + gap / 2 - 14, width: 14, height: 28, rx: 4, fill: '#ffffff', stroke: INK, 'stroke-width': 2 }, g);
  S.k.set(S.grab, { x: sx + L * 0.5, y: yT + dy, width: L * 0.5 + dx + 14, height: gap - dy });
  // 넓이, 간격 글
  valText(el, x0 + L / 2 + dx, yT - T + dy - 8, 'A', '', '', fs + 4, g, 'middle');
  const xd = x0 - 12;
  el('line', { x1: xd, y1: yT + 1, x2: xd, y2: yB - 1, stroke: INK, 'stroke-width': 1.4 }, g);
  headAt(el, g, xd, yT + 5, 0, -1, INK, 5); headAt(el, g, xd, yB - 5, 0, 1, INK, 5);
  valText(el, xd - 8, (yT + yB) / 2 + 6, 'd', '', '', fs + 4, g, 'end');
  readout();
  drawGraph();
}

function readout() {
  const st = state();
  $('Cval').innerHTML = tex(`\\textcolor{#840025}{C = q/V = ${sig(st.C * 1e12)}\\ \\mathrm{pF}}`);
  $('qval').innerHTML = tex(`q = ${sig(st.q * 1e9)}\\ \\mathrm{nC}`);
  $('Vval').innerHTML = tex(`V = ${sig(st.V)}\\ \\mathrm{V}`);
  $('xval').innerHTML = tex(`${sig(Number($('x').value))}\\ \\mathrm{cm}`);
  $('kconst').innerHTML = tex(`A = ${sig(AREA * 1e4)}\\ \\mathrm{cm^2},\\ d = ${sig(GAP * 1e3)}\\ \\mathrm{mm},\\ \\kappa = ${sig(mat().kappa, 2)}`);
}
// 기록 그래프. 가로 x (cm), 세로 전위차계 V (V).
const group = () => `${$('mat').value}|${on() ? 'on' : sig(qHeld * 1e9)}`;
const Vof = (x, q, on_) => (on_ ? V0 : q / partlyFilled(mat().kappa, x / SIDE, AREA, GAP));
stage($('graphs'), k => {
  const { el, w, h } = k;
  G = recPanel(k, { L: 62, T: 52, R: w - 22, B: h - 56, id: 'clip25e' });
  G.k = k;
  G.yname.innerHTML = `전위차계 ${it('V')} (V)`;
  G.xname.innerHTML = `넣은 길이 ${it('x')} (cm)`;
  G.refKey = el('g');
  legendRow(k, [
    ['지금', (cx, cy, g) => el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['기록', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: INK }, g)],
  ], { x: w - 22, y: 30, g: el('g') });
  legendRow(k, [['식 (25.5.2)', (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)]], { x: w - 170, y: 30, g: G.refKey });
  drawGraph();
});
function drawGraph() {
  if (!G) return;
  const st = state(), x = Number($('x').value), grp = group(), on_ = on();
  G.set(0, SIDE, 0, upTo(1.1 * Math.max(V0, st.V, ...recs.map(r => r.V))));
  const ref = $('ref').checked;
  G.ref.style.display = G.refKey.style.display = ref ? '' : 'none';
  if (ref) G.curve(G.ref, u => Vof(u, st.q, on_), 0, SIDE, 100);
  G.pts.replaceChildren();
  for (const r of recs) { const m = r.grp === grp; G.dot(r.x, r.V, { fill: m ? INK : null, op: m ? 1 : 0.55 }); }
  G.k.set(G.cur, { cx: G.gx(x), cy: G.gy(st.V) });
  const same = recs.filter(r => r.grp === grp), a = same.find(r => r.x === 0), b = same.find(r => r.x === SIDE);
  G.slope.style.display = a && b ? '' : 'none';
  if (a && b) G.slope.innerHTML = `기록 점 ${it('V')}(0)/${it('V')}(10 cm) = ${sigText(a.V / b.V)}`;
}

$('x').addEventListener('input', draw);
$('mat').addEventListener('change', draw);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 설정의 점을 찍는다. 같은 무리, 같은 x의 점이 같은 값으로 있으면 건너뛰고 값이 다르면 바꾼다.
autoRecord({ every: 0.4, take() {
  const r = { x: Number($('x').value), V: state().V, grp: group() };
  if (recs.some(o => o.grp === r.grp && o.x === r.x && Math.abs(o.V - r.V) < 1e-12)) return false;
  recs = recs.filter(o => !(o.grp === r.grp && o.x === r.x));
  recs.push(r); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  $('mat').value = 'pyrex'; $('x').value = 0; $('on').checked = true; $('ref').checked = false; qHeld = 0; recs = []; draw();
});
$('on').addEventListener('change', () => {
  if (!on()) qHeld = partlyFilled(mat().kappa, f(), AREA, GAP) * V0;   // 떼는 순간의 전하
  draw();
});
readout();
