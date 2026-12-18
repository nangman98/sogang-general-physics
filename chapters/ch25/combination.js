// 25장 "축전기의 병렬연결과 직렬연결" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "병렬연결에서는 모든 축전기의 V가 같고(C_eq = ΣC_j, 25.3.1), 직렬연결에서는 모든 축전기의 q가 같다(1/C_eq = Σ1/C_j, 25.3.2)."
// 장면: 원통형 전지(전위차 V)에 축전기 C_1, C_2, C_3을 병렬이나 직렬로 잇는다. 축전기마다 값 꼬리표는 없고 이름만 있다.
// 극판 사이 간격의 그림 길이는 1/C_j에 비례하고(같은 넓이의 평행판, 25.2.7), 극판마다 전하 알갱이 하나가 8 μC이다(반올림, 두 줄까지).
// 오른쪽의 전압계와 전하계는 집게를 끌어 축전기에 물리면 그 축전기의 V_j와 +극판 전하 q_j를 잰다(집게를 빈 곳에 놓으면 제자리로 간다).
// 전지 위 전선의 전하계는 전지가 내보낸 전하 q를 재고 읽기 칸은 q/V다. 축전기를 위아래로 끌거나 slider로 C_j를 0.5 μF 단위로 바꾼다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (C_1, C_2, C_3, 연결, q/V)를 그래프에 찍고 이미 찍은 설정은 다시 찍지 않는다. 가로축을 ΣC_j나 1/Σ(1/C_j)로 고르면 병렬 점과 직렬 점 가운데 한쪽만
// 기준선(가로축 값 = q/V, 체크로 켬, 처음에 꺼 둠) 위에 온다. ↺는 기록을 지우고 처음 값으로 돌린다.
import { network, sig, sigText, parallel, series } from './capacitance.js';
import { tex } from '../../core/simkit.js';
import { stage, condLine } from '../../core/simshell.js';
import { paints, sym, draggable, cell, chargeDot, digiMeter, texMu, INK } from './scenery.js';
import { recPanel, legendRow, upTo, it, subs, BLUE } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const START = { C1: 2, C2: 4, C3: 6, V: 12, mode: 'parallel' };
const Cs = () => ['C1', 'C2', 'C3'].map(id => Number($(id).value)), V = () => Number($('V').value), mode = () => $('mode').value;
const Q_DOT = 8;   // μC, 알갱이 하나
let S = null, G = null, recs = [];
const clips = { v: { at: null, drag: null }, q: { at: null, drag: null } };
const cond = condLine;   // 조건이 이론 쪽 빨간 식과 다를 때 읽기 칸에 그 조건의 식(core/simshell.js)
const state = () => network(Cs().map(c => c * 1e-6), V(), mode());
const qBat = () => { const st = state(); return mode() === 'parallel' ? st.q.reduce((a, b) => a + b, 0) : st.q[0]; };   // 전지가 내보낸 전하
const Ceq = () => (V() > 0 ? qBat() / V() : null);

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  texts();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 560, side = narrow ? 92 : 118;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room25)' });
  const yTop = rb.bottom - box.top + 34, yBot = h - 26;
  const xb = narrow ? 26 : 36, xR = w - side - 22;
  S = { k, el, w, h, narrow, yTop, yBot, xb, xR, side, fs: narrow ? 14 : 17, dyn: el('g'), hits: [], top: el('g') };
  // 오른쪽 계기 둘(전압계 위, 전하계 아래)
  const mw = side - 8, mh = 50, mx = w - side / 2 - 8;
  S.dock = { v: [mx, h * 0.36], q: [mx, h * 0.36 + mh + 64] };
  for (let j = 0; j < 3; j++) {
    const r = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01 });
    let y0 = 0, c0 = 0;
    draggable($('scene'), r, k.toSvg, { cursor: 'ns-resize', start: p => { y0 = p.y; c0 = Cs()[j]; }, move: p => {
      const v = Math.max(1, Math.min(10, Math.round((c0 + (y0 - p.y) / 18) * 2) / 2));
      if (v !== Cs()[j]) { $(`C${j + 1}`).value = v; draw(); }
    } });
    S.hits.push(r);
  }
  S.leads = el('g');
  S.meters = {};
  for (const key of ['v', 'q']) {
    const [cx, cy] = S.dock[key], g = el('g');
    S.meters[key] = { g, lcd: digiMeter(el, g, cx, cy - mh / 2 - 8, mw, mh, key === 'v' ? 'V' : 'C'), mw };
    const clip = el('g');
    el('rect', { x: -14, y: -9, width: 28, height: 18, rx: 5, fill: key === 'v' ? '#D55E00' : '#3b3f45', stroke: '#111', 'stroke-width': 1.2 }, clip);
    el('path', { d: 'M-8,-3 H8 M-8,3 H8', stroke: '#e8eaed', 'stroke-width': 1.4 }, clip);
    el('circle', { r: 16, fill: '#ffffff', 'fill-opacity': 0.01 }, clip);
    S.meters[key].clip = clip;
    draggable($('scene'), clip, k.toSvg, { cursor: 'grab', move: p => { clips[key].drag = [p.x, p.y]; clips[key].at = null; draw(); }, end: () => {} });
  }
  $('scene').addEventListener('pointerup', () => { for (const key of ['v', 'q']) if (clips[key].drag) drop(key); });
  draw();
}
// 집게를 놓은 자리에 축전기가 있으면 그 축전기에 물린다.
function drop(key) {
  const c = clips[key];
  if (!c.drag) return;
  const [x, y] = c.drag;
  c.at = null;
  S.boxes.forEach((b, j) => { if (x > b[0] - 22 && x < b[0] + b[2] + 22 && y > b[1] - 22 && y < b[1] + b[3] + 22) c.at = j; });
  c.drag = null;
  draw();
}

// 축전기 하나. 가운데 (cx, cy), 극판 길이 P, 간격 gap. vertical이면 극판이 세로(직렬, 왼쪽 +), 아니면 가로(병렬, 위 +).
// n은 극판마다 알갱이 수. 돌려주는 값은 두 극판 바깥쪽 끝점(전선 잇는 곳), 두 극판 가운데(집게 잇는 곳), 둘레 상자.
function capacitor(g, cx, cy, P, gap, n, vertical) {
  const { el } = S, T = 18;
  const per = Math.max(1, Math.floor(P / 11.5)), rows = n > per ? 2 : 1;
  const dots = (x0, y0, sign, inward) => {
    for (let i = 0; i < n; i++) {
      const r = i < per ? 0 : 1, m = r === 0 ? Math.min(n, per) : n - per, f = ((r === 0 ? i : i - per) + 0.5) / m;
      const off = rows === 1 ? 0 : (r === 0 ? 1 : -1) * inward * 4.6;
      const x = vertical ? x0 + off : cx - P / 2 + P * f, y = vertical ? cy - P / 2 + P * f : y0 + off;
      chargeDot(el, g, x, y, sign, 4);
    }
  };
  if (!vertical) {
    const yA = cy - gap / 2 - T, yB = cy + gap / 2;
    el('rect', { x: cx - P / 2, y: yA, width: P, height: T, rx: 2, fill: 'url(#metal25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
    el('rect', { x: cx - P / 2, y: yB, width: P, height: T, rx: 2, fill: 'url(#metal25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
    dots(0, yA + T / 2, 1, 1); dots(0, yB + T / 2, -1, -1);
    return { a: [cx, yA], b: [cx, yB + T], pp: [cx + P / 2, yA + T / 2], pm: [cx + P / 2, yB + T / 2], box: [cx - P / 2, yA, P, gap + 2 * T] };
  }
  const xA = cx - gap / 2 - T, xB = cx + gap / 2;
  el('rect', { x: xA, y: cy - P / 2, width: T, height: P, rx: 2, fill: 'url(#cap25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
  el('rect', { x: xB, y: cy - P / 2, width: T, height: P, rx: 2, fill: 'url(#cap25)', stroke: '#4a5058', 'stroke-width': 1 }, g);
  dots(xA + T / 2, 0, 1, 1); dots(xB + T / 2, 0, -1, -1);
  return { a: [xA, cy], b: [xB + T, cy], pp: [xA + T / 2, cy + P / 2], pm: [xB + T / 2, cy + P / 2], box: [xA, cy - P / 2, gap + 2 * T, P] };
}

function draw() {
  if (!S) return;
  const { el, yTop, yBot, xb, xR, narrow } = S, g = S.dyn, st = state(), C = Cs(), par = mode() === 'parallel';
  g.replaceChildren();
  const wire = { fill: 'none', stroke: '#000000', 'stroke-width': 2.6, 'stroke-linejoin': 'round' };
  const x1 = xb + (narrow ? 96 : 120), span = xR - x1;
  const xs = [0, 1, 2].map(j => x1 + span * (par ? (j + 0.3) / 3 : (j + 0.5) / 3));
  const batH = Math.min(130, (yBot - yTop) * 0.45), batTop = (yTop + yBot) / 2 - batH / 2 + 14;
  const cyS = Math.max(yTop + 10, batTop - 46), Yq = par ? yTop : cyS;   // 전지 전하계가 걸린 전선 높이
  el('path', { d: `M${xb},${batTop} V${Yq} M${xb},${batTop + batH} V${yBot}`, ...wire }, g);
  const bat = cell(el, g, xb, batTop, narrow ? 32 : 42, batH);
  bat.label.textContent = `${sig(V())} V`;
  const P = Math.min(narrow ? 66 : 120, span / 3 * 0.62), gapOf = c => Math.max(7, Math.min(56, 56 / c));
  const n = q => Math.min(2 * Math.max(1, Math.floor(P / 11.5)), Math.round(q * 1e6 / Q_DOT));
  S.boxes = []; S.caps = [];
  const names = [];
  if (par) {
    const cy = (yTop + yBot) / 2 + 10;
    el('path', { d: `M${xb},${yTop} H${xs[2]} M${xb},${yBot} H${xs[2]}`, ...wire }, g);
    for (let j = 0; j < 3; j++) {
      const cap = capacitor(g, xs[j], cy, P, gapOf(C[j]), n(st.q[j]), false);
      el('path', { d: `M${xs[j]},${yTop} V${cap.a[1]} M${xs[j]},${cap.b[1]} V${yBot}`, ...wire }, g);
      el('circle', { cx: xs[j], cy: yTop, r: 4, fill: '#000000' }, g); el('circle', { cx: xs[j], cy: yBot, r: 4, fill: '#000000' }, g);
      names.push([xs[j] - P / 2 + 10, cap.box[1] - 8]);
      S.k.set(S.hits[j], { x: cap.box[0], y: cap.box[1] - 6, width: cap.box[2], height: cap.box[3] + 12 });
      S.boxes.push(cap.box); S.caps.push(cap);
    }
  } else {
    let x = xb;
    for (let j = 0; j < 3; j++) {
      const cap = capacitor(g, xs[j], cyS, P, gapOf(C[j]), n(st.q[j]), true);
      el('path', { d: `M${x},${cyS} H${cap.a[0]}`, ...wire }, g);
      x = cap.b[0];
      names.push([xs[j], cyS - P / 2 - 10]);
      S.k.set(S.hits[j], { x: cap.box[0] - 6, y: cap.box[1], width: cap.box[2] + 12, height: cap.box[3] });
      S.boxes.push(cap.box); S.caps.push(cap);
    }
    el('path', { d: `M${x},${cyS} H${xR} V${yBot} H${xb}`, ...wire }, g);
  }
  names.forEach(([x, y], j) => { const t = sym(el, INK, 'C', String(j + 1), S.fs + 3, g); S.k.set(t, { x, y }); });
  // 전지 위 전선의 전하계
  const qm = digiMeter(el, g, (xb + x1) / 2 + (par ? 0 : -4), Yq, Math.min(96, x1 - xb - 18), 42, 'C');
  qm.textContent = `${sigText(qBat() * 1e6)} μC`; fit(qm, Math.min(96, x1 - xb - 18) - 16);
  // 옮기는 계기의 집게와 선
  S.leads.replaceChildren();
  const val = { v: j => st.V[j], q: j => st.q[j] * 1e6 };
  for (const key of ['v', 'q']) {
    const m = S.meters[key], c = clips[key], [dx, dy] = S.dock[key];
    let at = c.drag ?? [dx, dy + 8];
    if (c.at !== null && !c.drag) {
      const cap = S.caps[c.at];
      at = par ? [cap.pp[0] + 24, (cap.pp[1] + cap.pm[1]) / 2] : [(cap.pp[0] + cap.pm[0]) / 2, cap.pp[1] + 26];
      el('path', { d: `M${at[0]},${at[1]} L${cap.pp[0]},${cap.pp[1]}`, stroke: '#D55E00', 'stroke-width': 2, fill: 'none' }, S.leads);
      if (key === 'v') el('path', { d: `M${at[0]},${at[1]} L${cap.pm[0]},${cap.pm[1]}`, stroke: '#1f1f1f', 'stroke-width': 2, fill: 'none' }, S.leads);
    }
    const docked = c.at === null && !c.drag;
    el('path', { d: docked ? `M${dx},${dy - 8} L${at[0]},${at[1]}` : `M${dx},${dy - 8} C${dx},${dy + 60} ${at[0] + 40},${at[1] + 60} ${at[0]},${at[1]}`, stroke: key === 'v' ? '#D55E00' : '#3b3f45', 'stroke-width': 2, fill: 'none', 'stroke-opacity': 0.8 }, S.leads);
    S.k.set(m.clip, { transform: `translate(${at[0].toFixed(1)},${at[1].toFixed(1)})` });
    m.lcd.textContent = c.at === null || c.drag ? '—' : key === 'v' ? `${sigText(val.v(c.at))} V` : `${sigText(val.q(c.at))} μC`;
    m.lcd.setAttribute('font-size', 14); fit(m.lcd, m.mw - 18);
  }
  texts();
  drawGraph();
}
function fit(t, room) { const w = t.getBBox().width; if (w > room) t.setAttribute('font-size', (Number(t.getAttribute('font-size')) * room / w).toFixed(1)); }

function texts() {
  const c = Ceq();
  $('Cval').innerHTML = c === null ? tex('C_\\text{eq} = q/V = \\text{—}') : texMu(`\\textcolor{#840025}{C_\\text{eq} = q/V = ${sig(c * 1e6)}\\ \\mathrm{ZZMU F}}`);
  cond(mode() === 'series' ? `직렬 ${tex('\\dfrac{1}{C_\\text{eq}} = \\sum_{j=1}^{n}\\dfrac{1}{C_j}')} (25.3.2)` : '');
  for (const j of [1, 2, 3]) $(`C${j}val`).innerHTML = texMu(`${sig(Cs()[j - 1])}\\ \\mathrm{ZZMU F}`);
  $('Vval').innerHTML = tex(`${sig(V())}\\ \\mathrm{V}`);
}

// 기록 그래프. 세로 q/V (μF), 가로 ΣC_j 또는 1/Σ(1/C_j) (μF)
const AX = { sum: { f: c => parallel(c), name: `Σ${it('C')}${subs('j')} (μF)` }, inv: { f: c => series(c), name: `1/Σ(1/${it('C')}${subs('j')}) (μF)` } };
function buildGraph(k) {
  const { el, w, h } = k;
  G = recPanel(k, { L: 66, T: 52, R: w - 22, B: h - 56, id: 'clip25s' });
  G.k = k;
  G.yname.innerHTML = `${it('C')}${subs('eq')} = ${it('q')}/${it('V')} (μF)`;
  legendRow(k, [
    ['지금', (cx, cy, g) => el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['직렬', (cx, cy, g) => el('rect', { x: cx - 5, y: cy - 5, width: 10, height: 10, fill: '#ffffff', stroke: INK, 'stroke-width': 1.6 }, g)],
    ['병렬', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: INK }, g)],
  ], { x: w - 22, y: 30, g: el('g') });
  G.refKey = el('g');
  legendRow(k, [['가로축 값 = q/V', (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)]], { x: w - 230, y: 30, g: G.refKey });
  drawGraph();
}
function drawGraph() {
  if (!G) return;
  const X = AX[$('axis').value], c = Ceq(), C = Cs();
  const xs = [...recs.map(r => X.f(r.C)), X.f(C)], ys = [...recs.map(r => r.y), c === null ? 0 : c * 1e6];
  const m = upTo(1.1 * Math.max(1, ...xs, ...ys));
  G.set(0, m, 0, m);
  G.xname.innerHTML = X.name;
  const on = $('ref').checked;
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) G.curve(G.ref, x => x, 0, m, 2);
  G.pts.replaceChildren();
  for (const r of recs) {
    const x = G.gx(X.f(r.C)), y = G.gy(r.y);
    if (r.mode === 'parallel') G.k.el('circle', { cx: x, cy: y, r: 5, fill: INK }, G.pts);
    else G.k.el('rect', { x: x - 5, y: y - 5, width: 10, height: 10, fill: '#ffffff', stroke: INK, 'stroke-width': 1.6 }, G.pts);
  }
  G.cur.style.display = c === null ? 'none' : '';
  if (c !== null) G.k.set(G.cur, { cx: G.gx(X.f(C)), cy: G.gy(c * 1e6) });
}

for (const id of ['C1', 'C2', 'C3', 'V']) $(id).addEventListener('input', draw);
$('mode').addEventListener('change', draw);
$('axis').addEventListener('change', drawGraph);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 지금 설정의 점을 찍는다. 이미 찍은 설정이면 건너뛴다.
autoRecord({ every: 0.4, ready: () => (Ceq() === null ? 'V > 0이면 기록' : ''), take() {
  const r = { C: Cs(), mode: mode(), y: Ceq() * 1e6 };
  if (recs.some(o => o.mode === r.mode && o.C.join() === r.C.join())) return false;
  recs.push(r); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  for (const key of ['C1', 'C2', 'C3', 'V']) $(key).value = START[key];
  $('mode').value = START.mode; $('axis').value = 'sum'; $('ref').checked = false; recs = []; clips.v.at = clips.q.at = null; draw();
});
texts();
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
