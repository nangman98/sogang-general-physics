// 31장 "LC 진동" 시뮬레이션(공용 틀 core/simshell.js, 2026-12-08 고침). 학생이 알아내는 것 하나
//   "LC 회로의 진동 주기는 √(LC)에 비례한다(T = 2π√(LC), ω = 1/√(LC))."
// 전하 Q = 100 μC로 충전한 축전기를 t = 0에 인덕터에 이은 회로다(저항 0). 전하와 전류는 고리 규칙 L di/dt + q/C = 0을
// 주기의 1/400 간격으로 풀어서 생긴다(ac.js rlcRun). 식 31.1.12의 값을 그리지 않는다.
// 왼쪽 장면은 인덕터 L(속의 자기장 화살표와 둘레 자기장선), 평행판 축전기 C(판의 전하와 판 사이 전기장선),
// 위 도선 위의 전류 i 화살표, 오른쪽 끝의 전기 에너지 U_E와 자기 에너지 U_B 막대(점선은 처음 에너지 Q²/2C)다.
// 오른쪽 위는 q-t 그래프이고 창 폭(약 세 주기)을 다 쓰면 다음 창으로 넘긴다. 진동은 멈추지 않는다.
// 그래프 위 측정 커서 둘(아래 손잡이)을 끌어 놓으면 가까운 마루에 붙고 두 커서 사이 Δt를 읽는다.
// 두 커서가 이웃한 두 마루에 붙어 있을 때만 Δt와 2π/Δt를 진한 빨강으로 보인다. 그 전에는 값을 회색으로 둔다(2026-12-09).
// "기록"은 연속 기록이다. 켜 두면 두 커서가 이웃한 마루에 붙어 있는 동안 0.4 s마다 (√(LC), Δt)를 오른쪽 아래 그래프에 찍고
// 직전 점과 같으면 건너뛴다. 찍을 수 없는 이유는 기록이 켜져 있을 때 적는다. T = 2π√(LC) 직선은 체크로 켜며 처음에는 꺼 둔다. 감쇠를 보이던 R slider는 뺐다.
// ↺는 L, C를 처음 값으로 돌리고 기록도 지운다. L, C를 바꾸면 t = 0부터 다시 한다. 실제 주기가 수 ms라 배속은 1/10000×–1/300×이다.
import { rlcRun, peaks } from './ac.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, wire, inductor, capacitorPlates, sym, sub, halo, num, numText, scope, niceUp, clamp, EFLD, BFLD, CUR, it } from './scenery.js';
import { recPanel, legend } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const Q = 100e-6, RED = '#840025', INK = '#1a1a1a', ORANGE = '#D55E00';
const $ = id => document.getElementById(id);
const par = () => ({ L: +$('L').value * 1e-3, C: +$('C').value * 1e-6, R: 0 });
const START = { L: '10', C: '10' };
let t = 0, st = { q: Q, i: 0 }, hist = [{ t: 0, q: Q, i: 0 }], S = null, G = null, GK = null, recs = [], cur = [0, 0];

const period = p => 2 * Math.PI * Math.sqrt(p.L * p.C);
const winOf = p => niceUp(3 * period(p) * 1e3) / 1e3;
const sqLC = () => Math.sqrt(par().L * par().C);
// 기록에서 시각 u의 값(선형 보간)
function at(u, key) {
  let lo = 0, hi = hist.length - 1;
  if (u <= hist[0].t) return hist[0][key];
  if (u >= hist[hi].t) return hist[hi][key];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (hist[m].t <= u) lo = m; else hi = m; }
  const a = hist[lo], b = hist[hi]; return a[key] + (b[key] - a[key]) * (u - a.t) / (b.t - a.t);
}

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 560), 0.85, 1.6), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  // 회로판은 읽기 카드(왼쪽 위) 아래에서 시작하고 오른쪽 끝에 에너지 막대 둘과 그 값을 둔다.
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;
  const BX = w - 140 * K, X1 = 0.05 * w + 110 * K, X2 = BX - 110 * K, YT = cardB + 56 * K, YB = h - 50 * K, YM = (YT + YB) / 2;
  el('rect', { x: X1 - 60 * K, y: YT - 44 * K, width: X2 - X1 + 120 * K, height: YB - YT + 80 * K, rx: 12, fill: 'url(#board)', stroke: '#c9bba0' });
  const lenL = Math.min(0.5 * (YB - YT), 150 * K), rL = 17 * K, cw = 74 * K, gap = Math.min(54 * K, 0.3 * (YB - YT));
  const cap = { y1: YM - gap / 2 - 6 * K, y2: YM + gap / 2 + 6 * K };
  wire(el, [[X1, YM - lenL / 2], [X1, YT], [X2, YT], [X2, cap.y1]], K);
  wire(el, [[X2, cap.y2], [X2, YB], [X1, YB], [X1, YM + lenL / 2]], K);
  S = { el, set: k.set, K, q, w, h, X1, X2, YT, YB, YM, lenL, rL, cw, gap, BX };
  // 인덕터와 자기장(선 셋, 속 화살표)
  S.bl = el('g');
  for (let j = 0; j < 3; j++) el('ellipse', { cx: X1, cy: YM, rx: rL + (14 + 16 * j) * K, ry: lenL / 2 + (12 + 12 * j) * K, fill: 'none', stroke: BFLD, 'stroke-width': 2.2, 'stroke-dasharray': j ? '7 5' : '' }, S.bl);
  inductor(el, X1, YM, lenL, rL, 11, K, true);
  S.Barrow = bigArrow(k, BFLD, { bw: 7 * K, hl: 14 * K, hw: 18 * K });
  S.Bl = halo(sym(el, 'B', { 'font-size': 19 * q, fill: BFLD, 'text-anchor': 'middle' }));
  sym(el, 'L', { x: X1 - rL - 62 * K, y: YM + 7, 'font-size': 21 * q, fill: '#1a1a1a', 'text-anchor': 'middle' });
  // 축전기와 전기장선, 판의 전하
  S.ef = el('g');
  capacitorPlates(el, X2, YM, cw, gap, K);
  S.qs = el('g');
  sym(el, 'C', { x: X2 + cw / 2 + 18 * K, y: YM + 7, 'font-size': 21 * q, fill: '#1a1a1a' });
  // 전류 화살표(위 도선 위)
  S.Iarrow = bigArrow(k, CUR, { bw: 7 * K, hl: 15 * K, hw: 19 * K });
  S.Il = halo(sym(el, 'i', { 'font-size': 21 * q, fill: CUR, 'text-anchor': 'middle' }));
  // 에너지 막대
  // 막대 아래에 이름, 그 아래에 값(mJ). 막대 사이 간격은 값 글자 폭에 맞춘다.
  const bw = 30 * K, pitch = 74 * K, bTop = 26 * K, bBot = h - 66 * q;
  el('text', { x: BX + pitch / 2 + bw / 2, y: bTop - 9 * K, 'text-anchor': 'middle', 'font-size': 15 * q, fill: '#1a1a1a' }).innerHTML = `${it('U')} (mJ)`;
  el('line', { x1: BX - 10 * K, y1: bBot, x2: BX + pitch + bw + 10 * K, y2: bBot, stroke: '#1a1a1a', 'stroke-width': 1.5 });
  S.bars = {}; S.bval = {};
  [['UE', EFLD, 'E'], ['UB', BFLD, 'B']].forEach(([key, c, s], i) => {
    const x = BX + i * pitch;
    el('rect', { x, y: bTop, width: bw, height: bBot - bTop, fill: '#ffffff', stroke: '#c8c8c8' });
    S.bars[key] = el('rect', { x, width: bw, fill: c, stroke: '#1a1a1a', 'stroke-width': 1.2 });
    sym(el, sub('U', s), { x: x + bw / 2, y: bBot + 21 * q, 'font-size': 18 * q, fill: '#1a1a1a', 'text-anchor': 'middle' });
    S.bval[key] = el('text', { x: x + bw / 2, y: bBot + 50 * q, 'font-size': 14 * q, fill: '#1a1a1a', 'text-anchor': 'middle', 'font-variant-numeric': 'tabular-nums' });
  });
  S.bTop = bTop; S.bBot = bBot; S.bw = bw;
  S.tot = el('line', { x1: BX - 8 * K, x2: BX + pitch + bw + 8 * K, stroke: '#1a1a1a', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
  draw();
});
stage($('graphs'), k => {
  const h1 = Math.round(0.5 * k.h);
  G = scope(k, { x: 0, y: 0, w: k.w, h: h1, panels: [{ key: 'q', series: [{ key: 'q', color: EFLD, name: `${it('q')} (μC)` }] }] });
  const q = G.P[0], svg = $('graphs');
  GK = { k, T: q.T, B: q.B };
  GK.lines = [0, 1].map(() => k.el('line', { y1: q.T, y2: q.B, stroke: ORANGE, 'stroke-width': 1.8 }));
  GK.span = k.el('path', { fill: 'none', stroke: ORANGE, 'stroke-width': 1.4 });
  GK.dt = halo(k.el('text', { 'font-size': 14, fill: INK, 'text-anchor': 'middle' }), 3);
  GK.grips = [0, 1].map(j => k.el('circle', { cy: q.B, r: 8, fill: '#ffffff', stroke: ORANGE, 'stroke-width': 3, style: 'cursor: ew-resize', tabindex: 0, role: 'slider', 'aria-label': `측정 커서 ${j + 1}, 끌어서 옮김` }));
  const toX = ev => { const m = svg.getScreenCTM().inverse(), p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(m).x; };
  let drag = -1;
  GK.grips.forEach((g, j) => {
    g.addEventListener('pointerdown', e => { e.preventDefault(); drag = j; svg.setPointerCapture(e.pointerId); });
    g.addEventListener('keydown', e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (d) { e.preventDefault(); moveCursor(j, cur[j] + d * G.win / 200, false); } });
  });
  svg.addEventListener('pointermove', e => { if (drag >= 0) moveCursor(drag, G.t0 + (toX(e) - G.L) / (G.R - G.L) * G.win, false); });
  for (const n of ['pointerup', 'pointercancel']) svg.addEventListener(n, () => { if (drag >= 0) moveCursor(drag, cur[drag], true); drag = -1; });
  // 기록 그래프
  const T2 = h1 + 34, B2 = k.h - 44;
  GK.P = recPanel(k, { L: G.L, T: T2, R: G.R, B: B2, xname: `√(${it('LC')}) (ms)`, yname: `잰 Δ${it('t')} (ms)` });
  GK.line = k.el('polyline', { fill: 'none', stroke: RED, 'stroke-width': 2.2, 'stroke-dasharray': '7 5' }, GK.P.g);
  GK.now = k.el('circle', { r: 7, fill: 'none', stroke: ORANGE, 'stroke-width': 2.6 });
  legend(k, G.L + 10, T2 + 8, [{ dot: true, color: INK, text: '기록' }, { dot: true, hollow: true, color: ORANGE, text: '지금 커서' }]);
  GK.lg = legend(k, G.L + 10, T2 + 60, [{ color: RED, dash: '7 5', text: `${it('T')} = 2π√(${it('LC')}) (31.1.4)` }]);
  ranges(); draw();
});

// 커서 j를 시각 u로. 놓을 때(snap) 창 폭의 4 % 안에 마루가 있으면 그 마루에 붙인다.
function moveCursor(j, u, snap) {
  u = clamp(u, G.t0, G.t0 + G.win);
  if (snap) {
    const pk = peaks(hist.filter(h => h.t >= G.t0 - 1e-12));
    let best = null;
    for (const p of pk) if (Math.abs(p - u) < 0.04 * G.win && (best === null || Math.abs(p - u) < Math.abs(best - u))) best = p;
    if (best !== null) u = best;
  }
  cur[j] = u; drawCursors(); texts();
}
function drawCursors() {
  if (!GK) return;
  const X = u => G.L + (G.R - G.L) * (u - G.t0) / G.win, y = GK.T + 24;
  cur.forEach((u, j) => { const x = X(u); GK.k.set(GK.lines[j], { x1: x, x2: x }); GK.k.set(GK.grips[j], { cx: x }); });
  const a = X(Math.min(...cur)), b = X(Math.max(...cur)), dt = Math.abs(cur[1] - cur[0]);
  GK.span.setAttribute('d', dt > 0 ? `M${a},${y} H${b} M${a},${y - 5} V${y + 5} M${b},${y - 5} V${y + 5}` : '');
  GK.dt.style.display = b - a > 110 ? '' : 'none';
  GK.dt.innerHTML = `Δ${it('t')} = ${numText(dt * 1e3)} ms`;
  GK.k.set(GK.dt, { x: (a + b) / 2, y: y - 6 });
  drawRec();
}
// 커서 j가 이미 지나온 마루(t = 0의 처음 마루 포함)에 붙어 있는지
function peakList() { if (!G) return []; const pk = peaks(hist.filter(h => h.t >= G.t0 - 1e-12)); if (hist[0].t === 0 && G.t0 === 0) pk.unshift(0); return pk; }
// 맞춤 상태. 두 커서가 마루에 붙고 그 사이에 다른 마루가 없으면 ''. 아니면 이유
function fit() {
  const pk = peakList(), tol = 1e-3 * (G?.win ?? 1), on = u => pk.some(p => Math.abs(p - u) < tol);
  if (!on(cur[0]) || !on(cur[1]) || Math.abs(cur[1] - cur[0]) < tol) return '커서를 마루에 맞추기 전';
  const a = Math.min(...cur), b = Math.max(...cur);
  return pk.some(p => p > a + tol && p < b - tol) ? '이웃한 두 마루에 놓기' : '';
}
function drawRec() {
  if (!GK?.P) return;
  const P = GK.P, p = par(), same = r => r.L === p.L && r.C === p.C && r.R === p.R;
  P.set(1.5, 10);
  P.curve(GK.line, x => 2 * Math.PI * x, 2);
  for (const e of [GK.line, GK.lg]) e.style.display = $('ref').checked ? '' : 'none';
  P.dots(recs.map(r => ({ x: r.x, y: r.y, fill: same(r) ? INK : '#ffffff', stroke: INK })));
  const dt = Math.abs(cur[1] - cur[0]) * 1e3;
  GK.now.style.display = dt > 0 && !fit() ? '' : 'none';
  GK.k.set(GK.now, { cx: P.gx(sqLC() * 1e3), cy: Math.max(P.T, P.gy(dt)) });
}

function ranges() {
  if (!G) return;
  const p = par();
  G.range('q', -100, 100);
  G.window(winOf(p), 0);
  cur = [0.15 * G.win, 0.5 * G.win];
  drawCursors();
}

function draw() {
  if (!S || !G) return;
  const p = par(), s = { ...st, UE: st.q * st.q / (2 * p.C), UB: p.L * st.i * st.i / 2 }, { el, set, K, q, X1, X2, YT, YM, lenL, cw, gap } = S;
  const im = Q / Math.sqrt(p.L * p.C), fi = s.i / im, fq = s.q / Q;
  // 인덕터 자기장. 세기는 |i|에 비례(선의 진하기와 속 화살표 길이)
  S.bl.setAttribute('opacity', (0.12 + 0.88 * Math.abs(fi)).toFixed(2));
  const aL = 0.85 * lenL * fi;
  S.Barrow.set(X1, YM + aL / 2, X1, YM - aL / 2);
  set(S.Bl, { x: X1 + S.rL + 14 * K, y: YM - Math.sign(fi || 1) * lenL * 0.3 + 7 });
  S.Bl.style.display = Math.abs(fi) < 0.05 ? 'none' : '';
  // 판의 전하(판마다 최대 7개)와 전기장선(최대 6개). 위 판이 q
  S.qs.replaceChildren(); S.ef.replaceChildren();
  const n = Math.round(7 * Math.abs(fq)), m = Math.round(6 * Math.abs(fq)), rq = 5.5 * q;
  for (const [yy, sg] of [[YM - gap / 2 - 6 * K - rq - 2, Math.sign(fq)], [YM + gap / 2 + 6 * K + rq + 2, -Math.sign(fq)]]) {
    for (let j = 0; j < n; j++) {
      const xx = X2 - cw / 2 + cw * (j + 0.5) / 7 + (7 - n) * cw / 14;
      el('circle', { cx: xx, cy: yy, r: rq, fill: sg > 0 ? 'url(#qpos)' : 'url(#qneg)', stroke: '#1a1a1a', 'stroke-width': 0.9 }, S.qs);
      el('path', { d: sg > 0 ? `M${xx - 3 * q},${yy} h${6 * q} M${xx},${yy - 3 * q} v${6 * q}` : `M${xx - 3 * q},${yy} h${6 * q}`, stroke: '#1a1a1a', 'stroke-width': 1.3 }, S.qs);
    }
  }
  for (let j = 0; j < m; j++) {
    const xx = X2 - cw / 2 + cw * (j + 0.5) / m, down = fq > 0, y1 = YM - gap / 2 + 2, y2 = YM + gap / 2 - 2 , dir = down ? 1 : -1;
    el('line', { x1: xx, y1, x2: xx, y2, stroke: EFLD, 'stroke-width': 2 }, S.ef);
    el('path', { d: `M${xx},${YM + dir * 7 * K} l${-4 * K},${-dir * 8 * K} h${8 * K} z`, fill: EFLD }, S.ef);
  }
  // 전류 화살표. 위 도선 위쪽에 가운데를 두고 길이는 |i|/ωQ에 비례
  const xm = (X1 + X2) / 2, ay = YT - 22 * K, al = 0.42 * (X2 - X1) * fi;
  S.Iarrow.set(xm - al / 2, ay, xm + al / 2, ay);
  set(S.Il, { x: xm + al / 2 + Math.sign(al || 1) * 18 * K, y: ay + 7 });
  S.Il.style.display = Math.abs(al) < 6 ? 'none' : '';
  // 에너지 막대. 처음 에너지 U = Q²/2C가 막대 높이의 90 %
  const U0 = Q * Q / (2 * p.C), Hb = 0.9 * (S.bBot - S.bTop);
  for (const key of ['UE', 'UB']) { const hh = Hb * s[key] / U0; set(S.bars[key], { y: S.bBot - hh, height: Math.max(0, hh) }); S.bval[key].textContent = numText(s[key] < 1e-9 * U0 ? 0 : s[key] * 1e3); }
  set(S.tot, { y1: S.bBot - Hb, y2: S.bBot - Hb });
  const t0 = G.t0;
  G.draw((key, u) => at(u, 'q') * 1e6, t);
  if (G.t0 !== t0) { cur = cur.map(u => u + G.t0 - t0); drawCursors(); }
  texts();
}
function texts() {
  const dt = Math.abs(cur[1] - cur[0]), why = G ? fit() : '...', col = why ? '#8a8a8a' : RED;
  $('sqval').innerHTML = tex(`\\sqrt{LC} = ${num(sqLC() * 1e3)}\\ \\mathrm{ms}`);
  $('Tval').innerHTML = tex(`\\textcolor{${col}}{\\Delta t = ${dt > 0 ? num(dt * 1e3) : '0'}\\ \\mathrm{ms}}`);
  $('wval').innerHTML = tex(`\\textcolor{${col}}{2\\pi/\\Delta t = ${dt > 0 ? num(2 * Math.PI / dt) : '\\text{—}'}\\ \\mathrm{rad/s}}`);
  $('tval').innerHTML = tex(`t = ${num(t * 1e3)}\\ \\mathrm{ms}`);
  $('Lval').innerHTML = tex(`${+$('L').value}\\ \\mathrm{mH}`);
  $('Cval').innerHTML = tex(`${(+$('C').value).toFixed(1)}\\ \\mu\\mathrm{F}`);
}

function restart() { t = 0; st = { q: Q, i: 0 }; hist = [{ t: 0, q: Q, i: 0 }]; ranges(); draw(); }
const ck = clock({
  step(dt) {
    const p = par();
    st = rlcRun(st, p, t, dt, period(p) / 400, (u, s) => hist.push({ t: u, q: s.q, i: s.i }));
    t += dt;
    // 지난 창의 기록은 버린다(지금 창과 그 바로 앞 조금만 둔다)
    if (G && hist.length > 4000) { const keep = Math.floor(t / G.win + 1e-9) * G.win - G.win / 20; hist = hist.filter(h => h.t >= keep); }
    draw(); return true;
  },
  reset() { for (const id in START) $(id).value = START[id]; $('ref').checked = false; recs = []; restart(); },
});
$('ref').addEventListener('change', drawRec);
// 기록을 켜 두면 0.4 s마다 두 커서 사이 Δt를 찍는다. 커서가 이웃한 두 마루에 붙어 있지 않으면 기다리고 직전 점과 같으면 건너뛴다.
autoRecord({ every: 0.4, clock: ck, ready: () => (!G ? '...' : fit() || (Math.abs(cur[1] - cur[0]) > 0 ? '' : '두 커서를 이웃한 두 마루에 놓기')), take() {
  const dt = Math.abs(cur[1] - cur[0]) * 1e3, r = { x: sqLC() * 1e3, y: dt, ...par() }, last = recs[recs.length - 1];
  if (last && last.x === r.x && last.y === r.y) return false;
  recs.push(r); if (recs.length > 60) recs.shift(); drawRec(); return true;
} });
for (const id of ['L', 'C']) $(id).addEventListener('input', restart);
restart();
