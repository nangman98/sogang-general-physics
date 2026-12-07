// 25장 "축전기의 병렬연결과 직렬연결" 시뮬레이션(공용 틀 core/simshell.js). 원통형 전지(전위차 V)에 축전기 C_1, C_2, C_3을 병렬이나 직렬로 잇는다.
// 병렬이면 세 축전기가 V를 함께 받고 q_j = C_j V, C_eq = ΣC_j (25.3.1)다. 직렬이면 모두 같은 전하 q = C_eq V를 갖고 V_j = q/C_j,
// 1/C_eq = Σ1/C_j (25.3.2)다. 극판 사이 간격의 그림 길이는 1/C_j에 비례한다(같은 넓이의 평행판, 25.2.7).
// 극판마다 전하 알갱이 하나가 8 μC이다(반올림, 두 줄까지). 축전기를 위아래로 끌면 C_j가 0.5 μF 단위로 바뀐다(위로 끌면 커진다).
// 축전기마다 옆(병렬)이나 아래(직렬)에 C_j, q_j, V_j를 쓴다. 읽기 칸은 C_eq(빨간 식)다.
import { network, sig } from './capacitance.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { paints, valText, draggable, cell, chargeDot, INK } from './scenery.js';

const $ = id => document.getElementById(id);
const Cs = () => ['C1', 'C2', 'C3'].map(id => Number($(id).value)), V = () => Number($('V').value), mode = () => $('mode').value;
const Q_DOT = 8;   // μC, 알갱이 하나
let S = null;
const state = () => network(Cs().map(c => c * 1e-6), V(), mode());

stage($('scene'), k => {
  const { el, w, h } = k;
  paints(el);
  readout();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room25)' });
  const yTop = rb.bottom - box.top + (narrow ? 30 : 40), yBot = h - (narrow ? 26 : 36);
  const xb = narrow ? 32 : Math.max(60, (rb.right - box.left) / 2), xR = w - (narrow ? 16 : 50);
  S = { k, el, w, h, narrow, yTop, yBot, xb, xR, fs: narrow ? 12 : 15, dyn: el('g'), hits: [] };
  // 축전기 끌기 대상 셋. 위치는 그릴 때 옮긴다.
  for (let j = 0; j < 3; j++) {
    const r = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01 });
    let y0 = 0, c0 = 0;
    draggable($('scene'), r, k.toSvg, { cursor: 'ns-resize', start: p => { y0 = p.y; c0 = Cs()[j]; }, move: p => {
      const v = Math.max(1, Math.min(10, Math.round((c0 + (y0 - p.y) / 18) * 2) / 2));
      if (v !== Cs()[j]) { $(`C${j + 1}`).value = v; draw(); }
    } });
    S.hits.push(r);
  }
  draw();
});

// 축전기 하나. 가운데 (cx, cy), 극판 길이 P, 간격 gap. vertical이면 극판이 세로(직렬, 왼쪽 +), 아니면 가로(병렬, 위 +).
// n은 극판마다 알갱이 수. 돌려주는 값은 두 극판 바깥쪽 끝점(전선 잇는 곳).
function capacitor(g, cx, cy, P, gap, n, vertical) {
  const { el } = S, T = 22;
  // 알갱이는 극판 안쪽 면에 가까운 줄부터 채운다. 한 줄에 per개.
  const per = Math.floor(P / 11.5), rows = n > per ? 2 : 1;
  const dots = (x0, y0, sign, inward) => {
    for (let i = 0; i < n; i++) {
      const r = i < per ? 0 : 1, m = r === 0 ? Math.min(n, per) : n - per, f = ((r === 0 ? i : i - per) + 0.5) / m;
      const off = rows === 1 ? 0 : (r === 0 ? 1 : -1) * inward * 5.2;
      const x = vertical ? x0 + off : cx - P / 2 + P * f, y = vertical ? cy - P / 2 + P * f : y0 + off;
      chargeDot(el, g, x, y, sign, 4.5);
    }
  };
  if (!vertical) {
    const yA = cy - gap / 2 - T, yB = cy + gap / 2;
    el('rect', { x: cx - P / 2, y: yA, width: P, height: T, rx: 2, fill: 'url(#metal25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
    el('rect', { x: cx - P / 2, y: yB, width: P, height: T, rx: 2, fill: 'url(#metal25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
    dots(0, yA + T / 2, 1, 1); dots(0, yB + T / 2, -1, -1);
    return { a: [cx, yA], b: [cx, yB + T], box: [cx - P / 2, yA, P, gap + 2 * T] };
  }
  const xA = cx - gap / 2 - T, xB = cx + gap / 2;
  el('rect', { x: xA, y: cy - P / 2, width: T, height: P, rx: 2, fill: 'url(#cap25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('rect', { x: xB, y: cy - P / 2, width: T, height: P, rx: 2, fill: 'url(#cap25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
  dots(xA + T / 2, 0, 1, 1); dots(xB + T / 2, 0, -1, -1);
  return { a: [xA, cy], b: [xB + T, cy], box: [xA, cy - P / 2, gap + 2 * T, P] };
}

// C_j, q_j, V_j 세 줄. (x, y)는 첫 줄 기준점.
function block(g, x, y, j, C, q, Vj, anchor) {
  const { el, fs } = S, lh = fs + 8;
  valText(el, x, y, 'C', String(j + 1), ` = ${sig(C)} μF`, fs + 2, g, anchor);
  valText(el, x, y + lh, 'q', String(j + 1), ` = ${sig(q)} μC`, fs + 2, g, anchor);
  valText(el, x, y + 2 * lh, 'V', String(j + 1), ` = ${sig(Vj)} V`, fs + 2, g, anchor);
}

function draw() {
  if (!S) return;
  const { el, yTop, yBot, xb, xR, narrow } = S, g = S.dyn, st = state(), C = Cs(), par = mode() === 'parallel';
  g.replaceChildren();
  const wire = { fill: 'none', stroke: '#000000', 'stroke-width': 2.6, 'stroke-linejoin': 'round' };
  const x1 = xb + (narrow ? 50 : 110), span = xR - x1;
  const xs = [0, 1, 2].map(j => x1 + span * (par ? (j + 0.25) / 3 : (j + 0.4) / 3.2));
  const batH = Math.min(150, (yBot - yTop) * 0.5), batTop = (yTop + yBot) / 2 - batH / 2;
  el('path', { d: `M${xb},${batTop} V${par ? yTop : batTop} M${xb},${batTop + batH} V${yBot}`, ...wire }, g);
  const bat = cell(el, g, xb, batTop, narrow ? 34 : 46, batH);
  bat.label.textContent = `${sig(V())} V`;
  const n = q => Math.min(2 * Math.floor(P / 11.5), Math.round(q * 1e6 / Q_DOT));
  const P = Math.min(narrow ? 70 : 180, span / 3 * 0.56), gapOf = c => Math.max(7, Math.min(64, 64 / c));
  if (par) {
    const cy = (yTop + yBot) / 2;
    el('path', { d: `M${xb},${yTop} H${xs[2]} M${xb},${yBot} H${xs[2]}`, ...wire }, g);
    for (let j = 0; j < 3; j++) {
      const cap = capacitor(g, xs[j], cy, P, gapOf(C[j]), n(st.q[j]), false);
      el('path', { d: `M${xs[j]},${yTop} V${cap.a[1]} M${xs[j]},${cap.b[1]} V${yBot}`, ...wire }, g);
      el('circle', { cx: xs[j], cy: yTop, r: 4, fill: '#000000' }, g); el('circle', { cx: xs[j], cy: yBot, r: 4, fill: '#000000' }, g);
      block(g, xs[j] + P / 2 + (narrow ? 6 : 16), cy - (S.fs + 8) + 5, j, C[j], st.q[j] * 1e6, st.V[j], 'start');
      S.k.set(S.hits[j], { x: cap.box[0], y: cap.box[1] - 6, width: cap.box[2], height: cap.box[3] + 12 });
    }
  } else {
    const cy = batTop - 30;
    el('path', { d: `M${xb},${batTop} V${cy}`, ...wire }, g);
    let x = xb;
    for (let j = 0; j < 3; j++) {
      const cap = capacitor(g, xs[j], cy, P, gapOf(C[j]), n(st.q[j]), true);
      el('path', { d: `M${x},${cy} H${cap.a[0]}`, ...wire }, g);
      x = cap.b[0];
      block(g, xs[j], cy + P / 2 + S.fs + 22, j, C[j], st.q[j] * 1e6, st.V[j], 'middle');
      S.k.set(S.hits[j], { x: cap.box[0] - 6, y: cap.box[1], width: cap.box[2] + 12, height: cap.box[3] });
    }
    el('path', { d: `M${x},${cy} H${xR} V${yBot} H${xb}`, ...wire }, g);
  }
  readout();
}

function readout() {
  const st = state();
  $('Cval').innerHTML = tex(`\\textcolor{#840025}{C_\\text{eq} = ${sig(st.Ceq * 1e6)}\\ \\mu\\mathrm{F}}`);
  for (const j of [1, 2, 3]) $(`C${j}val`).innerHTML = tex(`${sig(Cs()[j - 1])}\\ \\mu\\mathrm{F}`);
  $('Vval').innerHTML = tex(`${sig(V())}\\ \\mathrm{V}`);
}
for (const id of ['C1', 'C2', 'C3', 'V']) $(id).addEventListener('input', draw);
$('mode').addEventListener('change', draw);
readout();
