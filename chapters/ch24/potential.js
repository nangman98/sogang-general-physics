// 24장 "전기 퍼텐셜" 시뮬레이션(2026-12-08 고침). 학생이 알아내는 것 하나
//   "입자가 얻는 운동 에너지는 거쳐 간 퍼텐셜 차와 전하로만 정해진다(ΔK = −qΔV, 24.1.9). 판 간격이나 입자 질량과는 상관없다."
// 장면: 간격 d인 평행한 두 금속판에 ΔV를 건다(왼쪽 판 ΔV, 오른쪽 판 0 V, 판 사이 E = ΔV/d). 판 가운데에 구멍이 있다.
// 판 사이 아무 자리에 양성자나 전자를 놓고(끌어서 출발 자리를 정함) ▶를 누르면 힘 qE로 가속되어 구멍을 지나 판 밖 광문을 지난다.
// 광문은 입자의 속력 v를 재고 읽기 칸은 K = ½mv²를 보인다. 끌 수 있는 전압계 탐침(검은 선은 0 V 판에 물림)은 탐침 자리의 V를 잰다.
// "기록"은 연속 기록이다. 켜 두면 입자가 광문을 지날 때마다 (|q||ΔV|, K)를 그래프에 찍는다(같은 설정의 점은 한 번). ΔV는 출발 자리와 닿은 판 사이의 퍼텐셜 차다. 양성자와 전자, 판 간격이 달라도
// 모든 점이 기준선 K = |qΔV| (24.1.9) 위에 온다(기준선은 처음에 꺼 둔다). 화면 시간 2 s(1×)에 판 사이 전체를 지나는 빠르기로 늦춰 보인다.
// ↺는 입자, ΔV, d를 처음 값으로 돌리고 기록을 지운다.
import { tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { E_CH, EV, MP, ME, plateV, crossing } from './epot.js';
import { C, num, numSvg, paints, ball, sym, draggable } from './scene.js';
import { recPanel, legendRow, it, subs, INK, BLUE } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const START = { dV: 500, d: 5, kind: 'p' };
const dV = () => Number($('dV').value), dM = () => Number($('d').value) / 100, kind = () => $('kind').value;
const part = () => (kind() === 'p' ? { q: E_CH, m: MP } : { q: -E_CH, m: ME });
const FILL = { p: '#E69F00', e: '#56B4E9' };
let S = null, G = null, xf = 0, t = 0, cr = null, meas = null, recs = [], probe = { x: 0.25, y: 0.25 };   // probe: 판 사이 비율 좌표(가로 x/d, 세로 0–1)

function setup() {
  const p = part();
  cr = crossing(p.q, p.m, dV(), dM(), xf * dM());
  t = 0; meas = null;
}
function homeStart() { xf = kind() === 'p' ? 0 : 1; }
const scaleT = () => { const p = part(), a = Math.abs(p.q * dV() / dM() / p.m); return a > 0 ? Math.sqrt(2 * dM() / a) / 2 : 1; };   // 실제 시간/화면 시간
const Vprobe = () => { const x = probe.x * dM(); return x <= 0 ? dV() : x >= dM() ? 0 : plateV(dV(), dM(), x); };

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  el('defs', {}).innerHTML = `<linearGradient id="metal24p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d969f"/><stop offset="0.45" stop-color="#e5e9ed"/><stop offset="1" stop-color="#7b848d"/></linearGradient>
    <linearGradient id="dmm24" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c24f"/><stop offset="1" stop-color="#c8951c"/></linearGradient>
    <linearGradient id="lcd24" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>
    <linearGradient id="gate24" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2f343a"/><stop offset="0.5" stop-color="#5b636b"/><stop offset="1" stop-color="#2f343a"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  texts();
  const ro = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const K = Math.max(1, Math.min(1.35, h / 420)), narrow = w < 700;
  const top = ro.bottom - box.top + 26 * K, bot = h - 22 * K, M = Math.max(narrow ? 70 : 150 * K, 0.15 * w);
  S = { k, el, w, h, K, narrow, top, bot, M, mid: (top + bot) / 2 + 0.12 * (bot - top), Wg: w - 2 * M, stat: el('g'), lead: el('g'), dyn: el('g'), top2: el('g') };
  S.GAP = Math.min(narrow ? 40 : 80 * K, M - 30 * K);   // 판에서 광문까지
  // 전압계(오른쪽 위)
  const mw = (narrow ? 96 : 128) * K, mh = 62 * K, mx = w - mw - 10, my = 10;
  S.meter = { x: mx, y: my, w: mw, h: mh };
  el('rect', { x: mx, y: my, width: mw, height: mh, rx: 8 * K, fill: 'url(#dmm24)', stroke: '#5c4510', 'stroke-width': 1.2 }, S.top2);
  el('rect', { x: mx + 8 * K, y: my + 8 * K, width: mw - 16 * K, height: 28 * K, rx: 3, fill: 'url(#lcd24)', stroke: '#1f2327' }, S.top2);
  S.lcd = el('text', { x: mx + mw - 14 * K, y: my + 28 * K, 'text-anchor': 'end', 'font-size': 15 * K, 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK }, S.top2);
  for (const [f, c] of [[0.3, '#1f1f1f'], [0.7, '#D55E00']]) el('circle', { cx: mx + mw * f, cy: my + mh - 12 * K, r: 5 * K, fill: c, stroke: '#111' }, S.top2);
  el('text', { x: mx + mw / 2, y: my + mh - 7 * K, 'text-anchor': 'middle', 'font-size': 12 * K, 'font-weight': 700, fill: '#3a2a05' }, S.top2).textContent = 'V';
  // 탐침(끌기)
  S.probe = el('g', {}, S.top2);
  el('rect', { x: -3 * K, y: -44 * K, width: 6 * K, height: 30 * K, rx: 3, fill: '#D55E00', stroke: '#5a1a12' }, S.probe);
  el('path', { d: `M${-2 * K},${-14 * K} L0,0 L${2 * K},${-14 * K} Z`, fill: '#9aa2aa', stroke: '#333', 'stroke-width': 0.8 }, S.probe);
  el('circle', { r: 11 * K, fill: '#ffffff', 'fill-opacity': 0.01 }, S.probe);
  draggable($('scene'), S.probe, k.toSvg, { cursor: 'move', move: p => moveProbe(p) });
  // 입자(끌기로 출발 자리)
  S.ball = el('g', {}, S.dyn);
  draggable($('scene'), S.ball, k.toSvg, { cursor: 'ew-resize', move: p => {
    if (ck.running) return;
    done = false;
    const X = Math.max(S.PL, Math.min(S.PR, p.x));
    xf = Math.round((X - S.PL) / Math.max(1, S.PR - S.PL) * 100) / 100;
    setup(); draw();
  } });
  layout(); draw();
}

function moveProbe(p) {
  const { PL, PR, top, bot } = S, x = Math.max(PL - 50 * S.K, Math.min(PR + 50 * S.K, p.x)), y = Math.max(top, Math.min(bot, p.y));
  probe = { x: (x - PL) / Math.max(1, PR - PL), y: (y - top) / (bot - top) };
  draw();
}

// 판 자리. 간격은 d에 비례(10 cm에 Wg).
function layout() {
  const { w, Wg } = S, g = Wg * dM() / 0.1;
  S.PL = w / 2 - g / 2; S.PR = w / 2 + g / 2;
  drawStatic();
}
function drawStatic() {
  const { el, K, top, bot, PL, PR, mid } = S, g = S.stat, v0 = dV(), T = 12 * K, hole = 9 * K;
  g.replaceChildren();
  // 등퍼텐셜면(점선, 4등분)과 전기력선
  for (let i = 1; i < 4; i++) { const X = PL + (PR - PL) * i / 4; el('line', { x1: X, y1: top, x2: X, y2: bot, stroke: '#000000', 'stroke-opacity': 0.35, 'stroke-width': 1.1, 'stroke-dasharray': '6 5' }, g); }
  if (v0 > 0 && PR - PL > 30) for (let i = 0; i < 6; i++) {
    const Y = top + (bot - top) * (i + 0.5) / 6;
    if (Math.abs(Y - mid) < 14 * K) continue;
    el('line', { x1: PL + 2, y1: Y, x2: PR - 2, y2: Y, stroke: C.E, 'stroke-width': 1.8 }, g);
    const Xa = (PL + PR) / 2 + 6 * K, s = 7 * K;
    el('path', { d: `M${Xa - s},${Y - s * 0.6} L${Xa},${Y} L${Xa - s},${Y + s * 0.6} Z`, fill: C.E }, g);
  }
  if (v0 > 0 && PR - PL > 30) { const le = sym(el, C.E, 'E', '', 21 * K, g, { vec: true }); S.k.set(le, { x: (PL + PR) / 2 + 22 * K, y: top + (bot - top) / 12 + 7 * K }); }
  // 금속판(가운데 구멍)과 표면 전하
  for (const [X, sg] of [[PL, 1], [PR, -1]]) {
    const x = X - (sg > 0 ? T : 0);
    for (const [y0, y1] of [[top - 10 * K, mid - hole], [mid + hole, bot + 10 * K]]) el('rect', { x, y: y0, width: T, height: y1 - y0, rx: 2, fill: 'url(#metal24p)', stroke: '#000000', 'stroke-width': 1.4 }, g);
    if (v0 > 0) for (let i = 0; i < 6; i++) {
      const Y = top + (bot - top) * (i + 0.5) / 6;
      if (Math.abs(Y - mid) < hole + 6 * K) continue;
      const cx = X + (sg > 0 ? -T / 2 : T / 2), s = 3.5 * K;
      el('path', { d: `M${cx - s},${Y} L${cx + s},${Y}` + (sg > 0 ? ` M${cx},${Y - s} L${cx},${Y + s}` : ''), stroke: '#000000', 'stroke-width': 1.8 }, g);
    }
  }
  // 광문 둘(판 바깥, 입자가 지나는 줄에 걸친 ㄷ자 틀과 빛)
  for (const X of [PL - T - S.GAP, PR + T + S.GAP]) {
    const a = 26 * K, b = 8 * K;
    el('path', { d: `M${X - b},${mid - a} H${X + b} V${mid - a - 10 * K} H${X - b} Z M${X - b},${mid + a} H${X + b} V${mid + a + 34 * K} H${X - b} Z`, fill: 'url(#gate24)', stroke: '#111', 'stroke-width': 1 }, g);
    el('line', { x1: X, y1: mid - a, x2: X, y2: mid + a, stroke: '#D55E00', 'stroke-width': 1.2, 'stroke-dasharray': '2 3' }, g);
    el('circle', { cx: X, cy: mid + a + 22 * K, r: 3.5 * K, fill: '#D55E00', stroke: '#000000' }, g);
  }
  // 판 간격 d 치수와 판 퍼텐셜 이름
  const yd = top - 18 * K;
  if (PR - PL > 24) el('path', { d: `M${PL},${yd - 5 * K} V${yd + 5 * K} M${PR},${yd - 5 * K} V${yd + 5 * K} M${PL},${yd} H${PR}`, stroke: INK, 'stroke-width': 1.2, fill: 'none' }, g);
  const dl = el('text', { x: (PL + PR) / 2, y: yd - 6 * K, 'text-anchor': 'middle', 'font-size': 18 * K, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: INK, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, g);
  dl.textContent = 'd';
}

function draw() {
  if (!S) return;
  const { el, K, PL, PR, mid, top, bot } = S, p = part(), pxm = (PR - PL) / dM();
  const st = cr.at(t), X = PL + st.x * pxm;
  S.ball.replaceChildren();
  const b = ball(el, S.ball, 11 * K, p.q);
  S.k.set(b, { transform: `translate(${X.toFixed(1)},${mid.toFixed(1)})` });
  S.ball.style.cursor = ck.running ? 'default' : 'ew-resize';
  // 탐침과 선
  const Xp = PL + probe.x * (PR - PL), Yp = top + probe.y * (bot - top), m = S.meter;
  S.k.set(S.probe, { transform: `translate(${Xp.toFixed(1)},${Yp.toFixed(1)})` });
  S.lead.replaceChildren();
  const r0 = [m.x + m.w * 0.7, m.y + m.h - 12 * K], b0 = [m.x + m.w * 0.3, m.y + m.h - 12 * K];
  el('path', { d: `M${r0[0]},${r0[1]} C${r0[0]},${r0[1] + 80 * K} ${Xp},${Yp - 120 * K} ${Xp},${Yp - 44 * K}`, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.2 }, S.lead);
  el('path', { d: `M${b0[0]},${b0[1]} C${b0[0]},${b0[1] + 50 * K} ${PR + 30 * K},${top - 60 * K} ${PR - 6 * K},${top - 10 * K}`, fill: 'none', stroke: '#1f1f1f', 'stroke-width': 2.2 }, S.lead);
  el('rect', { x: PR - 10 * K, y: top - 16 * K, width: 12 * K, height: 9 * K, rx: 2, fill: '#1f1f1f' }, S.lead);
  S.lcd.innerHTML = numSvg(Vprobe()) + ' V';
  texts();
  drawGraph();
}

function texts() {
  $('Vread').innerHTML = tex(`\\textcolor{#840025}{V = ${num(Vprobe())}\\ \\mathrm{V}}`);
  $('vread').innerHTML = tex(meas ? `v = ${num(meas.v)}\\ \\mathrm{m/s}` : 'v = \\text{—}');
  $('Kread').innerHTML = tex(meas ? `K = \\tfrac12 mv^2 = ${num(meas.K / EV)}\\ \\mathrm{eV}` : 'K = \\tfrac12 mv^2 = \\text{—}');
  $('dVval').innerHTML = tex(`${dV()}\\ \\mathrm{V}`);
  $('dval').innerHTML = tex(`${num(Number($('d').value))}\\ \\mathrm{cm}`);
  $('mval').innerHTML = tex(`m = ${kind() === 'p' ? '1.67\\times10^{-27}' : '9.11\\times10^{-31}'}\\ \\mathrm{kg}`);
}

// 기록 그래프
function buildGraph(k) {
  const { el, w, h } = k;
  G = recPanel(k, { L: 66, T: 52, R: w - 22, B: h - 56, id: 'clip24p' });
  G.k = k;
  G.xname.innerHTML = `|${it('q')}Δ${it('V')}| (eV)`;
  G.yname.innerHTML = `${it('K')} (eV)`;
  G.set(0, 1000, 0, 1000);
  const lg = el('g');
  G.refKey = el('g', {}, lg);
  legendRow(k, [
    ['지금', (cx, cy, g) => el('circle', { cx, cy, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['전자', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: FILL.e, stroke: INK, 'stroke-width': 1.4 }, g)],
    ['양성자', (cx, cy, g) => el('circle', { cx, cy, r: 5, fill: FILL.p, stroke: INK, 'stroke-width': 1.4 }, g)],
  ], { x: w - 22, y: 52 - 22, g: lg });
  legendRow(k, [['식 (24.1.9)', (cx, cy, g) => el('line', { x1: cx - 12, x2: cx + 10, y1: cy, y2: cy, stroke: BLUE, 'stroke-width': 2.5 }, g)]], { x: w - 32, y: h - 80, g: G.refKey });
  drawGraph();
}

function drawGraph() {
  if (!G) return;
  const on = $('ref').checked;
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) G.curve(G.ref, x => x, 0, 1000, 2);
  G.pts.replaceChildren();
  for (const r of recs) G.dot(r.x, r.K, { fill: FILL[r.kind] });
  G.cur.style.display = meas ? '' : 'none';
  if (meas) G.k.set(G.cur, { cx: G.gx(meas.x), cy: G.gy(meas.K / EV) });
}

let done = false;
const ck = clock({
  step(dt) {
    if (done) { t = 0; meas = null; done = false; setup(); }
    if (!(cr.v > 0)) { draw(); return false; }
    t += dt * scaleT();
    const pxm = (S.PR - S.PL) / dM(), X = S.PL + cr.at(t).x * pxm, T = 12 * S.K;
    const gate = cr.a > 0 ? S.PR + T + S.GAP : S.PL - T - S.GAP;
    if (!meas && (cr.a > 0 ? X >= gate : X <= gate)) meas = { v: cr.v, K: cr.K, x: Math.abs(part().q * cr.dVc) / EV };
    done = cr.a > 0 ? X >= gate + 36 * S.K : X <= gate - 36 * S.K;
    draw();
    return !done;
  },
  reset() { $('kind').value = 'p'; $('dV').value = 500; $('d').value = 5; $('ref').checked = false; recs = []; done = false; if (S) layout(); homeStart(); setup(); draw(); },
});
const changed = () => { ck.stop(); done = false; if (S) layout(); setup(); draw(); };
$('dV').addEventListener('input', changed);
$('d').addEventListener('input', changed);
$('kind').addEventListener('change', () => { homeStart(); changed(); });
$('ref').addEventListener('change', drawGraph);
// 기록을 켜면 재생도 시작한다. 입자가 광문을 지나 잰 값이 생기면 점을 찍는다. 같은 설정의 점은 한 번만 찍는다.
autoRecord({ clock: ck, every: 0.2, ready: () => (meas ? '' : '▶로 입자가 광문을 지나면 기록'), take() {
  const r = { kind: kind(), x: meas.x, K: meas.K / EV, d: dM() };
  if (recs.some(o => o.kind === r.kind && Math.abs(o.x - r.x) < 1e-9 && o.d === r.d)) return false;
  recs.push(r); if (recs.length > 120) recs.shift();
  drawGraph(); return true;
} });
homeStart(); setup(); texts();
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
