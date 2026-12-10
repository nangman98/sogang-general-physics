// 23장 "가우스 법칙" 시뮬레이션. 가우스 면(구 또는 정육면체)을 가운데를 지나는 평면으로 자른 단면과 그 평면 위의 점전하 셋.
// 전하는 끌어 옮기고, 고른 전하의 크기와 부호(−5…5 nC)는 slider로 바꾼다. 전기력선은 세 전하의 전기장(3차원 쿨롱 장)을 단면 위에서 따라 그린다.
// 알짜 선속 Φ는 3차원 가우스 면 전체에서 ∮E·dA를 적분해 구한다(gausslaw.js). ε0Φ가 면 안 전하의 합 q_enc와 같다 (23.2.1).
// 점전하가 면 위에 놓이면 선속이 정해지지 않으므로 전하(공)는 면에 닿지 않게 둔다(닿으면 원래 있던 쪽으로 민다).
// 학생이 알아내는 것 하나(2026-12-09 측정과 기록을 더함)
//   "ε0Φ는 면 안 전하의 합 q_enc만 따른다. 면 밖 전하를 어디에 두든, 면 모양과 크기를 어떻게 바꾸든 같다."
// 읽기 칸은 면 적분으로 잰 Φ와 ε0Φ 둘이다. q_enc는 학생이 전하 이름표를 보고 센다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (가로축 값, ε0Φ)를 그래프에 찍고 같은 설정의 점은 다시 찍지 않는다. 가로축은 면 안 전하의 합 q_enc와 모든 전하의 합 가운데 고른다.
// q_enc를 고르면 점이 한 직선에 서고, 모든 전하의 합을 고르면 흩어진다. "식 (23.2.1)"을 켜면 ε0Φ = q_enc 직선을 겹친다(처음에는 꺼 둔다).
// ↺는 전하 자리와 크기, 면 모양과 크기를 처음으로 돌리고 기록을 지운다.
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { EPS0, netFlux, qEnclosed, inside } from './gausslaw.js';
import { C, num, paints, ball, sym, draggable, fieldLines, chevrons, poly } from './scene.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const GAP = 2.4;   // cm
const band = () => (S ? 15 * S.K / S.s + 0.1 : 0.6);   // 전하 공 반지름 + 0.1 cm
const START = [{ q: 3, x: -2.5, y: 1 }, { q: -2, x: 10, y: -2.5 }, { q: 1, x: -11, y: -3.5 }];   // nC, cm
const Q = START.map(c => ({ ...c })), QM = 15;   // 그래프 끝값(nC). 세 전하가 모두 ±5 nC일 때
const shape = () => $('shape').value, size = () => Number($('size').value), who = () => Number($('who').value);
let S = null, G = null, rec = [];

// 면에서 BAND 안에 든 전하를 원래 쪽으로 민다. wasIn은 민 뒤에 있을 쪽.
function fix(c, wasIn = inside(shape(), 0, 0, size(), c.x, c.y)) {
  const sz = size(), BAND = band();
  if (shape() === 'sphere') {
    const d = Math.hypot(c.x, c.y) || 1e-6;
    if (Math.abs(d - sz) < BAND) { const r = wasIn ? Math.max(0, sz - BAND) : sz + BAND; c.x *= r / d; c.y *= r / d; }
  } else {
    const hf = sz / 2;
    if (wasIn) { const m = Math.max(0, hf - BAND); c.x = Math.max(-m, Math.min(m, c.x)); c.y = Math.max(-m, Math.min(m, c.y)); }
    else if (Math.max(Math.abs(c.x), Math.abs(c.y)) < hf + BAND) {
      if (Math.abs(c.x) >= Math.abs(c.y)) c.x = Math.sign(c.x || 1) * (hf + BAND); else c.y = Math.sign(c.y || 1) * (hf + BAND);
    }
  }
}

function build(k) {
  const { el, w, h } = k;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grid23)', opacity: 0.7 });
  const narrow = w < 700;
  const s = narrow ? Math.min((w - 20) / 30, (h - 130) / 15) : Math.min((h - 24) / 15, w / 40);
  const ox = w / 2 + (narrow ? 0 : 40), oy = narrow ? 120 + (h - 120) / 2 : h / 2;
  S = { k, el, set: k.set, w, h, s, ox, oy, K: Math.max(1, Math.min(1.4, h / 420)),
    X: x => ox + s * x, Y: y => oy - s * y, wx: X => (X - ox) / s, wy: Y => (oy - Y) / s,
    surf: el('g'), lines: el('g'), balls: el('g'), lab: el('g') };
  // 축척 막대 2 cm
  const bx = w - 24 - 2 * s, by = h - 18;
  el('path', { d: `M${bx},${by - 5} L${bx},${by} L${bx + 2 * s},${by} L${bx + 2 * s},${by - 5}`, fill: 'none', stroke: '#000000', 'stroke-width': 1.5 });
  el('text', { x: bx + s, y: by - 8, 'text-anchor': 'middle', 'font-size': 13, fill: '#333333' }).textContent = '2 cm';
  S.lim = { x0: S.wx(18), x1: S.wx(w - 18), y0: S.wy(h - 36), y1: S.wy(18) };
  S.cg = Q.map((c, i) => { const g = el('g', {}, S.balls); draggable($('scene'), g, k.toSvg, { cursor: 'grab', start: () => select(i), move: p => moveCharge(i, p), end: () => draw() }); return g; });
  draw();
}

function draw() {
  if (!S) return;
  const { el, X, Y, s, K } = S, sh = shape(), sz = size();
  S.surf.replaceChildren(); S.lines.replaceChildren(); S.lab.replaceChildren();
  // 가우스 면 단면. 유리 같은 엷은 채움과 파란 점선 테두리.
  const surfAttrs = { fill: '#0072B2', 'fill-opacity': 0.07, stroke: C.gauss, 'stroke-width': 2.5, 'stroke-dasharray': '9 6' };
  if (sh === 'sphere') el('circle', { cx: X(0), cy: Y(0), r: sz * s, ...surfAttrs }, S.surf);
  else el('rect', { x: X(-sz / 2), y: Y(sz / 2), width: sz * s, height: sz * s, ...surfAttrs }, S.surf);
  // 전기력선
  const ch = Q.map(c => ({ q: c.q, X: X(c.x), Y: Y(c.y) }));
  const E = (px, py) => { let ex = 0, ey = 0; for (const c of ch) { const dx = px - c.X, dy = py - c.Y, r2 = dx * dx + dy * dy + 1e-6, f = c.q / (r2 * Math.sqrt(r2)); ex += f * dx; ey += f * dy; } return [ex, ey]; };
  const R0 = 15 * K;
  for (const pts of fieldLines(ch, E, [0, 0, S.w, S.h], { perUnit: 3, r0: R0, step: 4, maxN: 700, phase: 0.2 })) {
    el('path', { d: poly(pts), fill: 'none', stroke: C.E, 'stroke-width': 1.8, 'stroke-linejoin': 'round' }, S.lines);
    el('path', { d: chevrons(pts, 120, 7 * K), fill: C.E }, S.lines);
  }
  // 전하 공과 이름. 고른 전하는 점선 고리.
  const ro = readoutBox(), boxes = [ro];
  Q.forEach((c, i) => {
    const g = S.cg[i]; g.replaceChildren(); ball(el, g, R0, c.q);
    S.set(g, { transform: `translate(${X(c.x).toFixed(1)},${Y(c.y).toFixed(1)})` });
    if (i === who()) el('circle', { r: R0 + 6, fill: 'none', stroke: '#000000', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, g);
    boxes.push({ x0: X(c.x) - R0 - 4, x1: X(c.x) + R0 + 4, y0: Y(c.y) - R0 - 4, y1: Y(c.y) + R0 + 4 });
  });
  // 이름 자리: 위, 아래, 오른쪽, 왼쪽 가운데 읽기 칸·다른 공·다른 이름과 겹치지 않는 첫 자리
  Q.forEach((c, i) => {
    const t = el('text', { 'font-size': 16 * K, fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'text-anchor': 'middle' }, S.lab);
    t.innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">q</tspan><tspan font-size="0.75em" dy="4">${i + 1}</tspan><tspan dy="-4"> = ${c.q > 0 ? '+' : ''}${String(c.q).replace('-', '−')} nC</tspan>`;
    const tw = 88 * K, th = 20 * K, cx = X(c.x), cy = Y(c.y);
    const cand = [[cx, cy - R0 - 12 * K], [cx, cy + R0 + 24 * K], [cx + R0 + 10 + tw / 2, cy + 6 * K], [cx - R0 - 10 - tw / 2, cy + 6 * K]];
    let pick = cand[0];
    for (const [x, y] of cand) {
      const b = { x0: x - tw / 2, x1: x + tw / 2, y0: y - th + 2, y1: y + 4 };
      const free = b.x0 > 2 && b.x1 < S.w - 2 && b.y0 > 2 && b.y1 < S.h - 2 && boxes.every((o, j) => j === i + 1 || b.x1 < o.x0 || b.x0 > o.x1 || b.y1 < o.y0 || b.y0 > o.y1);
      if (free) { pick = [x, y]; boxes.push(b); break; }
    }
    S.set(t, { x: pick[0], y: pick[1] });
  });
  // 가우스 면 이름 S. 면 오른쪽 위 바깥.
  const lsx = sh === 'sphere' ? X(sz * 0.72) + 10 : X(sz / 2) + 12, lsy = sh === 'sphere' ? Y(sz * 0.72) - 6 : Y(sz / 2) - 6;
  const ls = sym(el, C.gauss, 'S', '', 22 * K, S.lab); S.set(ls, { x: lsx, y: lsy });
  // 읽기
  const m = measure();
  $('ro').innerHTML = [`\\Phi = ${num(m.phi)}\\ \\mathrm{N\\cdot m^2/C}`,
    `\\textcolor{#840025}{\\varepsilon_0\\Phi = ${num(m.e0phi)}\\ \\mathrm{nC}}`].map(t => `<div class="read">${tex(t)}</div>`).join('');
  $('sizename').textContent = sh === 'sphere' ? '반지름' : '한 변';
  $('sval').innerHTML = tex(`${sz}\\ \\mathrm{cm}`);
  $('q').value = Q[who()].q;
  $('qval').innerHTML = tex(`${Q[who()].q > 0 ? '+' : ''}${String(Q[who()].q).replace('-', '−')}\\ \\mathrm{nC}`);
  graph();
}

// 지금 배치에서 잰 값. Φ는 3차원 면 적분(gausslaw.js), q_enc와 전하 합은 nC
function measure() {
  const sh = shape(), sz = size(), qc = Q.map(c => ({ q: c.q * 1e-9, x: c.x / 100, y: c.y / 100 }));
  const raw = netFlux(qc, sh, 0, 0, sz / 100), phi = Math.abs(raw) < 1e-3 ? 0 : raw;   // 수치 적분 잔차(10⁻⁸ N·m²/C 아래)는 0으로
  return { phi, e0phi: EPS0 * phi * 1e9, enc: qEnclosed(qc, sh, 0, 0, sz / 100) * 1e9, tot: Q.reduce((a, c) => a + c.q, 0) };
}

// 기록 그래프. 가로축 q_enc 또는 모든 전하의 합(nC), 세로축 ε0Φ (nC), 둘 다 −15…15 nC
function buildGraph(k) {
  const { el, w, h } = k;
  G = { k, el, set: k.set, L: 70, R: w - 24, T: 64, B: h - 56, g: el('g') };
  draw();
}
function graph() {
  if (!G) return;
  const { el, L, R, T, B } = G, g = G.g, small = { 'font-size': 13, fill: '#555555' }, tot = $('axis').value === 'tot';
  g.replaceChildren();
  const gx = v => L + (R - L) * (v + QM) / (2 * QM), gy = v => B - (B - T) * (v + QM) / (2 * QM);
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: C.ink, 'stroke-width': 1.2 }, g);
  for (let v = -QM; v <= QM; v += 5) {
    el('line', { x1: gx(v), y1: T, x2: gx(v), y2: B, stroke: v ? '#ececec' : '#9a9a9a' }, g);
    el('line', { x1: L, y1: gy(v), x2: R, y2: gy(v), stroke: v ? '#ececec' : '#9a9a9a' }, g);
    el('line', { x1: gx(v), y1: B, x2: gx(v), y2: B + 5, stroke: C.ink }, g);
    el('text', { x: gx(v), y: B + 19, 'text-anchor': 'middle', ...small }, g).textContent = String(v).replace('-', '−');
    el('line', { x1: L - 5, y1: gy(v), x2: L, y2: gy(v), stroke: C.ink }, g);
    el('text', { x: L - 9, y: gy(v) + 4, 'text-anchor': 'end', ...small }, g).textContent = String(v).replace('-', '−');
  }
  const I = t => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">${t}</tspan>`;
  el('text', { x: R, y: B + 40, 'text-anchor': 'end', 'font-size': 15, fill: C.ink }, g).innerHTML = tot ? '모든 전하의 합 (nC)' : `면 안 전하 ${I('q')}<tspan font-size="0.75em" dy="4">enc</tspan><tspan dy="-4"> (nC)</tspan>`;
  el('text', { x: L - 4, y: T - 12, 'font-size': 15, fill: C.ink }, g).innerHTML = `${I('ε')}<tspan font-size="0.75em" dy="4">0</tspan><tspan dy="-4" font-family="Times New Roman, serif" font-size="1.15em">Φ</tspan><tspan> (nC)</tspan>`;
  if ($('ref').checked && !tot) el('line', { x1: gx(-QM), y1: gy(-QM), x2: gx(QM), y2: gy(QM), stroke: C.A, 'stroke-width': 2.5 }, g);
  for (const c of rec) {
    const X = gx(tot ? c.tot : c.enc), Y = gy(c.e0phi);
    if (c.sh === 'sphere') el('circle', { cx: X, cy: Y, r: 5, fill: C.ink, stroke: '#ffffff', 'stroke-width': 1.2 }, g);
    else el('rect', { x: X - 5, y: Y - 5, width: 10, height: 10, fill: C.ink, stroke: '#ffffff', 'stroke-width': 1.2 }, g);
  }
  const m = measure();
  el('circle', { cx: gx(tot ? m.tot : m.enc), cy: gy(m.e0phi), r: 7, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.6 }, g);
  // 범례(그래프 위 한 줄, 오른쪽 끝에서 왼쪽으로)
  const items = [['지금', (x, y) => el('circle', { cx: x, cy: y, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g)],
    ['기록(정육면체)', (x, y) => el('rect', { x: x - 5, y: y - 5, width: 10, height: 10, fill: C.ink }, g)],
    ['기록(구)', (x, y) => el('circle', { cx: x, cy: y, r: 5, fill: C.ink }, g)]];
  if ($('ref').checked && !tot) items.push(['식 (23.2.1)', (x, y) => el('line', { x1: x - 12, x2: x + 10, y1: y, y2: y, stroke: C.A, 'stroke-width': 2.5 }, g)]);
  let x = R;
  const y = T - 40;
  for (const [txt, mark] of items) {
    const t = el('text', { x, y: y + 5, 'text-anchor': 'end', 'font-size': 14, fill: C.ink }, g); t.textContent = txt;
    x -= t.getBBox().width + 8; mark(x - 9, y); x -= 30;
  }
}

function readoutBox() {
  const r = $('ro').getBoundingClientRect(), b = $('scene').getBoundingClientRect();
  return { x0: r.left - b.left - 4, x1: r.right - b.left + 4, y0: r.top - b.top - 4, y1: r.bottom - b.top + 4 };
}
function select(i) { if (who() !== i) { $('who').value = i; } }
// 끌기. 장면 안, 다른 전하와 GAP cm 넘게, 공이 면에 닿지 않게.
function moveCharge(i, p) {
  const c = Q[i], L = S.lim, ro = readoutBox();
  let x = Math.max(L.x0, Math.min(L.x1, S.wx(p.x))), y = Math.max(L.y0, Math.min(L.y1, S.wy(p.y)));
  if (S.X(x) < ro.x1 + 16 && S.Y(y) < ro.y1 + 16) { if (ro.x1 - S.X(x) < ro.y1 - S.Y(y)) x = S.wx(ro.x1 + 16); else y = S.wy(ro.y1 + 16); }
  for (const o of Q) if (o !== c) { const d = Math.hypot(x - o.x, y - o.y); if (d < GAP) { const u = d || 1e-6; x = o.x + (x - o.x) / u * GAP; y = o.y + (y - o.y) / u * GAP; } }
  const n = { x, y }; fix(n); c.x = n.x; c.y = n.y;
  draw();
}

$('shape').addEventListener('change', () => {
  const sp = shape() === 'sphere', v = size();
  Object.assign($('size'), sp ? { min: 1, max: 7, step: 0.5 } : { min: 2, max: 14, step: 1 });
  $('size').value = sp ? Math.max(1, Math.min(7, Math.round(v) / 2)) : Math.max(2, Math.min(14, Math.round(2 * v)));   // 반지름 ↔ 한 변(지름과 같게)
  for (const c of Q) fix(c);
  draw();
});
$('size').addEventListener('input', () => { for (const c of Q) fix(c); draw(); });
$('who').addEventListener('change', draw);
$('q').addEventListener('input', () => { Q[who()].q = Number($('q').value); draw(); });
$('axis').addEventListener('change', graph);
$('ref').addEventListener('change', graph);
// 기록을 켜 두면 0.4 s마다 지금 설정의 점을 찍는다. 이미 찍은 점이면 건너뛴다.
autoRecord({ every: 0.4, take() {
  const m = measure(), c = { enc: m.enc, tot: m.tot, e0phi: m.e0phi, sh: shape() };
  if (rec.some(o => o.enc === c.enc && o.tot === c.tot && Math.abs(o.e0phi - c.e0phi) < 1e-6 && o.sh === c.sh)) return false;
  rec.push(c); if (rec.length > 120) rec.shift();
  graph(); return true;
} });
$('reset').addEventListener('click', () => {
  START.forEach((c, i) => Object.assign(Q[i], c));
  $('shape').value = 'sphere'; Object.assign($('size'), { min: 1, max: 7, step: 0.5 }); $('size').value = 5;
  $('who').value = 0; $('axis').value = 'enc'; $('ref').checked = false; rec = [];
  draw();
});
stage($('scene'), build);
stage($('graphs'), buildGraph);
