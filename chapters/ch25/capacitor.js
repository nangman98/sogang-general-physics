// 25장 "전기용량" 시뮬레이션(공용 틀 core/simshell.js). 원통형 전지와 칼날 스위치에 이은 정사각형 평행판 축전기를 비스듬히 본다.
// 아래 극판은 책상에 고정하고 위 극판을 위아래로 끌면 간격 d(0.5–10 mm), 아래 극판 오른쪽 손잡이를 끌면 넓이 A(50–400 cm²)가 바뀐다.
// 극판 한 변의 그림 길이는 √A에, 간격의 그림 길이는 d에 비례한다(가로와 세로 축척은 다르다).
// 스위치가 닫혀 있으면 극판 전위차가 전지 전위차 V이고 q = CV (25.1.1)다. 스위치를 열면 그때의 q가 그대로 남고 V = q/C로 바뀐다.
// 극판 사이 전기장 E = q/(ε0 A) (25.2.5)는 앞면에 초록 전기력선으로 그린다. 선 간격은 E에 반비례하고(최소 11 px), 선마다 위 극판에 양전하,
// 아래 극판에 음전하 알갱이 하나를 둔다. 가장자리에서는 선이 바깥으로 휜다. 전기장이 차지하는 부피(극판 사이)는 노란 채움이고 에너지 U = q²/2C (25.4.1)가 그 안에 저장된다.
// 읽기 칸은 C(빨간 식), q, E, U다.
import { plates, sig } from './capacitance.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { paints, valText, draggable, cell, knifeSwitch, chargeDot, headAt, EFLD, INK } from './scenery.js';

const $ = id => document.getElementById(id);
const A = () => Number($('A').value) * 1e-4, d = () => Number($('d').value) * 1e-3, Vb = () => Number($('V').value), on = () => $('on').checked;
let qHeld = 0, S = null;
const state = () => plates({ A: A(), d: d(), Vb: Vb(), connected: on(), qHeld });

stage($('scene'), k => {
  const { el, w, h } = k;
  paints(el);
  readout();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700, top = narrow ? rb.bottom - box.top + 14 : 20;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room25)' });
  const H = h - top - 16;
  const xb = narrow ? 34 : Math.max(60, (rb.right - box.left) / 2);   // 전지 가로 위치(넓은 화면에서는 읽기 칸 아래)
  const x0 = xb + (narrow ? 62 : 170);                                    // 극판 왼쪽 끝
  const gapMax = 0.4 * H;
  const LpMax = Math.max(60, Math.min((w - x0 - (narrow ? 96 : 170)) / 1.32, (H - gapMax - 90) / 0.2));
  const yB = top + 34 + 0.2 * LpMax + 12 + gapMax;   // 아래 극판 윗면(앞 모서리)
  const deskY = Math.min(yB + 12 + 58, h - 8);
  el('rect', { x: 0, y: deskY, width: w, height: h, fill: 'url(#desk25)' });
  el('line', { x1: 0, y1: deskY, x2: w, y2: deskY, stroke: '#9c8a6c', 'stroke-width': 2 });
  const Yw = narrow ? top + 14 : rb.bottom - box.top + 48;
  S = { k, el, w, h, top, xb, x0, gapMax, LpMax, yB, deskY, Yw, narrow, T: 12, fs: narrow ? 13 : 15, dyn: el('g') };
  // 끌기 대상(다시 그릴 때 위치만 옮긴다)
  S.grabTop = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01 });
  S.grip = el('circle', { r: 9, fill: '#ffffff', stroke: INK, 'stroke-width': 2.5 });
  let y0 = 0, d0 = 0;
  draggable($('scene'), S.grabTop, k.toSvg, { cursor: 'ns-resize', start: p => { y0 = p.y; d0 = Number($('d').value); }, move: p => {
    const v = Math.max(0.5, Math.min(10, Math.round((d0 + (y0 - p.y) / S.gapMax * 10) * 2) / 2));
    if (v !== Number($('d').value)) { $('d').value = v; changed(); }
  } });
  draggable($('scene'), S.grip, k.toSvg, { cursor: 'ew-resize', move: p => {
    const side = (p.x - S.x0) / S.LpMax * 20;
    const v = Math.max(50, Math.min(400, Math.round(side * side / 10) * 10));
    if (v !== Number($('A').value)) { $('A').value = v; changed(); }
  } });
  draw();
});

// 비스듬히 본 극판(앞면, 윗면, 오른쪽 옆면). (x, y)는 앞면 왼쪽 위, 길이 L, 두께 T.
function slab(g, x, y, L, T) {
  const { el } = S, dx = 0.32 * L, dy = -0.2 * L;
  el('path', { d: `M${x},${y} L${x + L},${y} L${x + L + dx},${y + dy} L${x + dx},${y + dy} Z`, fill: 'url(#metaltop25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('path', { d: `M${x + L},${y} L${x + L + dx},${y + dy} L${x + L + dx},${y + dy + T} L${x + L},${y + T} Z`, fill: '#8f99a3', stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('rect', { x, y, width: L, height: T, fill: 'url(#metal25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
}

function draw() {
  if (!S) return;
  const { el, x0, yB, T, fs } = S, st = state(), g = S.dyn;
  g.replaceChildren();
  const L = S.LpMax * Math.sqrt(A() / 0.04), gap = S.gapMax * d() / 0.01, yT = yB - gap;   // yT 위 극판 아랫면
  const dx = 0.32 * L, dy = -0.2 * L;
  // 전선. 위 전선은 장면 위쪽을 지나 위 극판 왼쪽 끝으로 내려오고, 아래 전선은 책상 쪽으로 돌아 아래 극판에 닿는다.
  const Yw = S.Yw, xL = x0 - 22, xL2 = x0 - 44, Y2 = yB + T + 34;
  const batH = Math.min(150, (Y2 - Yw) * 0.55), batTop = (Yw + Y2) / 2 - batH / 2, batBot = batTop + batH;
  const wire = { fill: 'none', stroke: '#000000', 'stroke-width': 2.6, 'stroke-linejoin': 'round' };
  const sx1 = S.xb + (xL - S.xb) * 0.3, sx2 = sx1 + Math.min(46, (xL - S.xb) * 0.4);
  el('path', { d: `M${S.xb},${batTop} V${Yw} H${sx1} M${sx2},${Yw} H${xL} V${yT - T / 2} H${x0}`, ...wire }, g);
  el('path', { d: `M${S.xb},${batBot} V${Y2} H${xL2} V${yB + T / 2} H${x0}`, ...wire }, g);
  const bat = cell(el, g, S.xb, batTop, S.narrow ? 36 : 48, batH);
  bat.label.textContent = `${sig(Vb())} V`;
  const sw = knifeSwitch(el, g, sx1, sx2, Yw, () => { $('on').checked = !on(); $('on').dispatchEvent(new Event('change')); });
  sw.set(on());
  // 아래 극판, 전기장이 차지하는 부피, 전기력선, 위 극판 순서로 그린다(뒤에서 앞으로).
  // 아래 극판을 받치는 절연 기둥 두 개
  for (const f of [0.12, 0.88]) el('rect', { x: x0 + L * f - 6 + dx * 0.4, y: yB + T + dy * 0.4, width: 12, height: S.deskY - yB - T - dy * 0.4, fill: '#3b3f45', stroke: '#111', 'stroke-width': 1 }, g);
  slab(g, x0, yB, L, T);
  if (Math.abs(st.q) > 0) {
    el('path', { d: `M${x0},${yT} L${x0 + L},${yT} L${x0 + L + dx},${yT + dy} L${x0 + L + dx},${yB + dy} L${x0 + L},${yB} L${x0},${yB} Z`,
      fill: '#F0E442', 'fill-opacity': 0.35, stroke: '#000000', 'stroke-width': 0.8, 'stroke-dasharray': '3 3' }, g);
    el('line', { x1: x0 + L, y1: yT, x2: x0 + L, y2: yB, stroke: '#000000', 'stroke-width': 0.8, 'stroke-dasharray': '3 3' }, g);
  }
  const E = st.E, sp = E > 0 ? Math.max(11, 1.2e5 / E) : Infinity, n = E > 0 ? Math.max(1, Math.floor(L / sp)) : 0;
  const xs = Array.from({ length: n }, (_, i) => x0 + L * (i + 0.5) / n);
  for (const x of xs) {
    el('line', { x1: x, y1: yT, x2: x, y2: yB, stroke: EFLD, 'stroke-width': 2 }, g);
    if (gap > 20) headAt(el, g, x, (yT + yB) / 2 + 4, 0, 1);
  }
  if (n >= 2 && gap > 24) for (const [xe, s] of [[x0, -1], [x0 + L, 1]]) {
    const mid = (yT + yB) / 2, bx = xe + s * (0.28 * gap - 1.5);
    el('path', { d: `M${xe - s * 3},${yT} Q${xe + s * 0.56 * gap},${mid} ${xe - s * 3},${yB}`, fill: 'none', stroke: EFLD, 'stroke-width': 2 }, g);
    headAt(el, g, bx, mid + 2, 0, 1);
  }
  for (const x of xs) chargeDot(el, g, x, yB + T / 2, -1, 4.3);
  slab(g, x0, yT - T, L, T);
  for (const x of xs) chargeDot(el, g, x, yT - T / 2, 1, 4.3);
  // 넓이, 간격, 전위차 글
  valText(el, x0 + L / 2 + dx / 2, yT - T + dy / 2 + 5, 'A', '', ` = ${Number($('A').value)} cm²`, fs + 2, g, 'middle');
  const xd = x0 + L + dx + 20;
  el('path', { d: `M${x0 + L + dx + 4},${yT + dy} H${xd + 6} M${x0 + L + dx + 4},${yB + dy} H${xd + 6}`, stroke: '#000000', 'stroke-opacity': 0.5, 'stroke-width': 1, 'stroke-dasharray': '3 3' }, g);
  if (gap > 8) {
    el('line', { x1: xd, y1: yT + dy + 1, x2: xd, y2: yB + dy - 1, stroke: INK, 'stroke-width': 1.4 }, g);
    headAt(el, g, xd, yT + dy + 5, 0, -1, INK, 5); headAt(el, g, xd, yB + dy - 5, 0, 1, INK, 5);
  }
  const ym = (yT + yB) / 2 + dy;
  valText(el, xd + 12, ym - 4, 'd', '', ` = ${sig(Number($('d').value))} mm`, fs + 2, g);
  valText(el, xd + 12, ym + fs + 10, 'V', '', ` = ${sig(st.V)} V`, fs + 2, g);
  // 끌기 대상 위치
  S.k.set(S.grabTop, { x: x0, y: yT - T + dy, width: L + dx, height: T - dy + 2 });
  S.k.set(S.grip, { cx: x0 + L, cy: yB + T / 2 });
  readout();
}

function readout() {
  const st = state();
  $('Cval').innerHTML = tex(`\\textcolor{#840025}{C = ${sig(st.C * 1e12)}\\ \\mathrm{pF}}`);
  $('qval').innerHTML = tex(`q = ${sig(st.q * 1e9)}\\ \\mathrm{nC}`);
  $('Eval').innerHTML = tex(`E = ${sig(st.E)}\\ \\mathrm{V/m}`);
  $('Uval').innerHTML = tex(`U = ${sig(st.U * 1e9)}\\ \\mathrm{nJ}`);
  $('Aval').innerHTML = tex(`${Number($('A').value)}\\ \\mathrm{cm^2}`);
  $('dval').innerHTML = tex(`${sig(Number($('d').value))}\\ \\mathrm{mm}`);
  $('Vval').innerHTML = tex(`${sig(Vb())}\\ \\mathrm{V}`);
}
function changed() { draw(); }
for (const id of ['A', 'd', 'V']) $(id).addEventListener('input', changed);
$('on').addEventListener('change', () => {
  if (!on()) qHeld = plates({ A: A(), d: d(), Vb: Vb(), connected: true }).q;   // 떼는 순간의 전하
  draw();
});
// 스위치를 열기 전 전하. 처음에는 이어 있으므로 쓰이지 않는다.
qHeld = plates({ A: A(), d: d(), Vb: Vb(), connected: true }).q;
readout();
