// 24장 "등퍼텐셜면" 시뮬레이션. 전기력선(초록)과 그에 수직인 등퍼텐셜면의 단면(파란 점선)을 그린다.
// 균일한 전기장: 간격 20 cm인 두 판 사이 E(오른쪽). 오른쪽 판을 0 V로 잡아 V = E·(오른쪽 판까지 거리), 등퍼텐셜면은 2.5 cm마다.
// 점전하: 가운데 전하 q, V = (1/4πε0) q/r인 구면 등퍼텐셜면(1·2·5 꼴 값).
// 시험 전하 q0 = +1.00 nC를 끌어 옮기면 점 i에서 지금 자리 f까지 지나온 경로를 그리고, 그 경로를 따라 전기장이 한 일
// W = q0∫E·ds를 수치 적분(epot.js pathWork)해 보인다. 경로가 달라도 W = −q0(V_f − V_i)다 (24.2.4).
// 점 i(빈 고리)도 끌어 옮길 수 있고, 옮기면 경로가 새로 시작한다. ↺는 시험 전하를 i로 돌린다.
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { K as KC, pointV, pointE, pathWork } from './epot.js';
import { C, num, numSvg, paints, ball, sym, draggable, chevrons, poly } from './scene.js';

const $ = id => document.getElementById(id);
const Q0 = 1e-9, HALF = 10, RMIN = 1.2;   // C, cm
const mode = () => $('mode').value, Ef = () => Number($('E').value), q = () => Number($('q').value) * 1e-9;
const START = { uni: { i: [-6, -3], f: [4, 2] }, pt: { i: [3, 0], f: [-1, 5] } };
let S = null, I = [...START.uni.i], path = [[...START.uni.i], [...START.uni.f]];

// 퍼텐셜(V)과 전기장(V/m). 자리는 cm.
const V = (x, y) => (mode() === 'uni' ? Ef() * (HALF - x) / 100 : pointV([{ q: q(), x: 0, y: 0 }], x / 100, y / 100));
const Efield = (x, y) => (mode() === 'uni' ? [Ef(), 0] : pointE([{ q: q(), x: 0, y: 0 }], x, y));   // 여기 자리는 m

function build(k) {
  const { el, w, h } = k;
  paints(el);
  el('defs', {}).innerHTML = `<linearGradient id="metal24" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8d969f"/><stop offset="0.45" stop-color="#e5e9ed"/><stop offset="1" stop-color="#7b848d"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grid24)', opacity: 0.7 });
  const narrow = w < 700, s = narrow ? (w - 30) / 22 : Math.min((w - 120) / 23, (h - 24) / 16);
  const ox = narrow ? w / 2 : w / 2 + 40, oy = narrow ? h - 8 * s - 10 : h / 2;
  S = { k, el, set: k.set, w, h, s, ox, oy, K: Math.max(1, Math.min(1.4, h / 420)), X: x => ox + s * x, Y: y => oy - s * y,
    wx: X => (X - ox) / s, wy: Y => (oy - Y) / s, base: el('g'), pathg: el('g'), top: el('g'), lab: el('g') };
  S.ring = el('circle', { r: 9 * S.K, fill: '#ffffff', 'fill-opacity': 0.6, stroke: '#000000', 'stroke-width': 2.5 }, S.top);
  S.ball = ball(el, S.top, 11 * S.K, 1);
  draggable($('scene'), S.ring, k.toSvg, { cursor: 'grab', move: p => { const c = clamp(S.wx(p.x), S.wy(p.y)); I = c; path = [[...c]]; draw(); } });
  draggable($('scene'), S.ball, k.toSvg, { cursor: 'grab', move: p => {
    const c = clamp(S.wx(p.x), S.wy(p.y)), last = path[path.length - 1];
    if (Math.hypot(c[0] - last[0], c[1] - last[1]) * S.s < 3) return;
    path.push(c); draw();
  } });
  draw();
}

// 장면 안, 판 사이(균일), 전하에서 RMIN 밖(점전하)
function clamp(x, y) {
  const L = { x0: S.wx(16), x1: S.wx(S.w - 16), y0: S.wy(S.h - 16), y1: S.wy(16) };
  if (mode() === 'uni') { L.x0 = Math.max(L.x0, -HALF + 0.6); L.x1 = Math.min(L.x1, HALF - 0.6); }
  x = Math.max(L.x0, Math.min(L.x1, x)); y = Math.max(L.y0, Math.min(L.y1, y));
  if (mode() === 'pt') { const r = Math.hypot(x, y); if (r < RMIN) { const u = r || 1e-6; x = x / u * RMIN; y = y / u * RMIN; if (!r) x = RMIN; } }
  return [x, y];
}

function levels() {
  // 점전하 등퍼텐셜면 값: 1·2·5 꼴 가운데 반지름이 RMIN…16 cm에 드는 것
  const out = [], kq = KC * Math.abs(q());
  if (!kq) return out;
  for (let e = -1; e <= 6; e++) for (const d of [1, 2, 5]) { const v = d * 10 ** e, r = kq / v * 100; if (r >= 1.6 && r <= 16) out.push({ v: Math.sign(q()) * v, r }); }
  return out;
}

function drawBase() {
  const { el, X, Y, s, K, w, h } = S, g = S.base, eqp = { fill: 'none', stroke: C.A, 'stroke-width': 2, 'stroke-dasharray': '8 6' };
  g.replaceChildren();
  const labels = [];
  if (mode() === 'uni') {
    const E = Ef();
    // 전기력선
    if (E > 0) for (let yy = -6; yy <= 6; yy += 2) {
      const pts = [[X(-HALF), Y(yy)], [X(HALF), Y(yy)]];
      el('line', { x1: pts[0][0], y1: pts[0][1], x2: pts[1][0], y2: pts[1][1], stroke: C.E, 'stroke-width': 2 }, g);
      el('path', { d: chevrons(pts, 5 * s, 8 * K), fill: C.E }, g);
    }
    // 등퍼텐셜면과 값
    for (let i = 1; i < 8; i++) {
      const x = -HALF + 2.5 * i;
      el('line', { x1: X(x), y1: 6, x2: X(x), y2: h - 6, ...eqp }, g);
      labels.push({ x: X(x), y: Y(7.1) + 5, v: E * (HALF - x) / 100, anchor: 'middle' });
    }
    // 판
    for (const [x, sg] of [[-HALF, 1], [HALF, -1]]) {
      el('rect', { x: X(x) - (sg > 0 ? 12 * K : 0), y: 4, width: 12 * K, height: h - 8, fill: 'url(#metal24)', stroke: '#000000', 'stroke-width': 1.5 }, g);
      if (E > 0) for (let i = 0; i < 9; i++) {
        const cx = X(x) + (sg > 0 ? -6 : 6) * K, cy = 30 + (h - 60) * i / 8, d = 4 * K;
        el('path', { d: `M${cx - d},${cy} L${cx + d},${cy}` + (sg > 0 ? ` M${cx},${cy - d} L${cx},${cy + d}` : ''), stroke: '#000000', 'stroke-width': 2 }, g);
      }
    }
    if (E > 0) { const le = sym(el, C.E, 'E', '', 24 * K, g, { vec: true }); S.set(le, { x: X(HALF - 1.25), y: Y(-6) + 28 * K }); }
  } else {
    const qq = q();
    for (const L of levels()) {
      el('circle', { cx: X(0), cy: Y(0), r: L.r * s, ...eqp }, g);
      const a = -Math.PI / 6;
      labels.push({ x: X(L.r * Math.cos(a)) + 4, y: Y(L.r * Math.sin(a)) + 16, v: L.v, anchor: 'start' });
    }
    if (qq !== 0) for (let i = 0; i < 12; i++) {
      const a = (i + 0.5) * Math.PI / 6, p0 = [X(0.9 * Math.cos(a)), Y(0.9 * Math.sin(a))], p1 = [X(20 * Math.cos(a)), Y(20 * Math.sin(a))];
      el('line', { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: C.E, 'stroke-width': 2 }, g);
      const P = r => [X(r * Math.cos(a)), Y(r * Math.sin(a))];
      el('path', { d: chevrons(qq > 0 ? [P(3), P(3.6)] : [P(3.6), P(3)], 1, 8 * K), fill: C.E }, g);
    }
    const b = ball(el, g, 16 * K, qq > 0 ? 1 : qq < 0 ? -1 : 0); S.set(b, { transform: `translate(${X(0)},${Y(0)})` });
  }
  return labels;
}

function draw() {
  if (!S) return;
  const { el, X, Y, K } = S;
  $('Elab').style.display = mode() === 'uni' ? '' : 'none';
  $('qlab').style.display = mode() === 'pt' ? '' : 'none';
  const vlabels = drawBase();
  // 경로
  S.pathg.replaceChildren();
  if (path.length > 1) el('path', { d: poly(path.map(([x, y]) => [X(x), Y(y)])), fill: 'none', stroke: '#000000', 'stroke-width': 2.2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, S.pathg);
  const f = path[path.length - 1];
  S.set(S.ring, { cx: X(I[0]), cy: Y(I[1]) });
  S.set(S.ball, { transform: `translate(${X(f[0]).toFixed(1)},${Y(f[1]).toFixed(1)})` });
  // 이름 i, f(q0). 서로, 읽기 칸과 겹치지 않는 자리
  S.lab.replaceChildren();
  const ro = box($('ro')), used = [ro];
  const put = (t, cx, cy, wdt, hgt) => {
    for (const [dx, dy] of [[0, -20], [0, 30], [26, 6], [-26, 6], [22, -16], [-22, -16]]) {
      const x = cx + dx * K, y = cy + dy * K, b = { x0: x - wdt / 2, x1: x + wdt / 2, y0: y - hgt, y1: y + 4 };
      if (b.x0 > 2 && b.x1 < S.w - 2 && b.y0 > 2 && b.y1 < S.h - 2 && used.every(o => b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1)) { S.set(t, { x, y }); used.push(b); return; }
    }
    S.set(t, { x: cx, y: cy - 20 * K });
  };
  // 공 자체도 비운다
  for (const [x, y] of [I, f]) used.push({ x0: X(x) - 12 * K, x1: X(x) + 12 * K, y0: Y(y) - 12 * K, y1: Y(y) + 12 * K });
  const li = sym(el, '#000000', 'i', '', 22 * K, S.lab); put(li, X(I[0]), Y(I[1]), 12 * K, 18 * K);
  const lf = sym(el, '#000000', 'f', '', 22 * K, S.lab); put(lf, X(f[0]), Y(f[1]), 12 * K, 18 * K);
  // 등퍼텐셜 값 이름. 다른 이름·읽기 칸과 겹치면 감춘다.
  for (const L of vlabels) {
    const t = el('text', { x: L.x, y: L.y, 'text-anchor': L.anchor, 'font-size': 14 * K, fill: C.A, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, S.lab);
    t.innerHTML = `${numSvg(L.v)} V`;
    const wd = (num(L.v).length * 7.5 + 22) * K, x0 = L.anchor === 'middle' ? L.x - wd / 2 : L.x, b = { x0, x1: x0 + wd, y0: L.y - 14 * K, y1: L.y + 4 };
    if (used.some(o => !(b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1)) || b.y0 < 0 || b.y1 > S.h || b.x1 > S.w) t.remove();
    else used.push(b);
  }
  // 읽기
  const Vi = V(...I), Vf = V(...f), W = pathWork(Q0, path.map(([x, y]) => [x / 100, y / 100]), Efield);
  $('ro').innerHTML = [`V_i = ${num(Vi)}\\ \\mathrm{V}`, `V_f = ${num(Vf)}\\ \\mathrm{V}`, `\\textcolor{#840025}{V_f - V_i = ${num(Vf - Vi)}\\ \\mathrm{V}}`,
    `W = q_0\\!\\int_i^f \\vec E\\cdot d\\vec s = ${num(W * 1e9)}\\ \\mathrm{nJ}`].map(s => `<div class="read">${tex(s)}</div>`).join('');
  $('Eval').innerHTML = tex(`${Ef()}\\ \\mathrm{V/m}`);
  $('qval').innerHTML = tex(`${q() > 0 ? '+' : ''}${String(Math.round(q() * 1e9)).replace('-', '−')}\\ \\mathrm{nC}`);
}
function box(e) { const r = e.getBoundingClientRect(), b = $('scene').getBoundingClientRect(); return { x0: r.left - b.left - 4, x1: r.right - b.left + 4, y0: r.top - b.top - 4, y1: r.bottom - b.top + 4 }; }

function restart() { const st = START[mode()]; I = [...st.i]; path = [[...st.i], [...st.f]]; draw(); }
$('mode').addEventListener('change', restart);
$('reset').addEventListener('click', () => { path = [[...I]]; draw(); });
for (const id of ['E', 'q']) $(id).addEventListener('input', draw);
stage($('scene'), build);
