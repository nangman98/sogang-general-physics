// 23장 "구 대칭" 시뮬레이션. 반지름 R인 구에 전하 q가 고르게 퍼져 있다(꽉 찬 구) 또는 얇은 구 껍질에만 있다.
// 중심이 같은 반지름 r인 가우스 구(파란 점선)의 테두리를 끌거나 slider로 r을 바꾼다. 가우스 구 위 여덟 곳에 지름 방향 전기장 화살표.
// 꽉 찬 구: r ≤ R이면 q_enc = q r³/R³ (23.6.5), E = (q/4πε0R³) r (23.6.6). r ≥ R이면 E = (1/4πε0) q/r² (23.6.1).
// 얇은 껍질: r < R이면 q_enc = 0, E = 0 (23.6.2).
// 화살표 길이는 r = max(R, 2.5 cm)인 곳의 |E|가 60 px이고 110 px에서 자른다. 오른쪽 그래프는 r = 0…8 cm의 E–r 곡선과 지금 r의 점이다.
import { tex } from '../../core/simkit.js';
import { stage, nice, qty, stepOf, bigArrow } from '../../core/simshell.js';
import { sphereEnc, sphereField } from './gausslaw.js';
import { C, num, paints, sym, draggable } from './scene.js';

const $ = id => document.getElementById(id);
const RMAX = 8;
const r = () => Number($('r').value), q = () => Number($('q').value), R = () => Number($('R').value), shell = () => $('kind').value === 'shell';
// 단위 원판 안 고른 점들(고정 씨앗)
const DOTS = (() => { let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; const out = []; while (out.length < 160) { const x = 2 * rnd() - 1, y = 2 * rnd() - 1; if (x * x + y * y < 0.9) out.push([x, y]); } return out; })();
let S = null, G = null;

const Ef = (rr) => sphereField(q() * 1e-9, R() / 100, rr / 100, shell());   // N/C, rr in cm
// 그래프 세로축: 지수 p를 골라 E/10^p의 끝값이 1…1000 사이
function yScale() {
  const top = Math.abs(Ef(R())) || 1, p = Math.max(0, 3 * Math.floor(Math.log10(top) / 3 - 1e-9)) , m = nice(top / 10 ** p, 1);
  return { p, m };
}

function buildScene(k) {
  const { el, w, h } = k;
  paints(el);
  el('defs', {}).innerHTML = `<radialGradient id="glass" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.7" stop-color="#e9edf2"/><stop offset="1" stop-color="#c7ced8"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#paper)' });
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grid23)', opacity: 0.7 });
  const ro = $('ro').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 560, top = narrow ? ro.bottom - box.top + 10 : 10;
  const s = Math.min((h - top - 20) / (2 * RMAX + 1), (w - 20) / (2 * RMAX + 1));
  const ox = narrow ? w / 2 : Math.max(w / 2, w - 14 - (RMAX + 0.5) * s), oy = top + (h - top) / 2;
  S = { k, el, set: k.set, w, h, s, ox, oy, K: Math.max(1, Math.min(1.4, h / 420)), body: el('g'), gs: el('g'), arrows: el('g'), lab: el('g') };
  S.AR = Array.from({ length: 8 }, () => { const a = bigArrow(k, C.E, { bw: 5 * S.K, hl: 13 * S.K, hw: 15 * S.K }); S.arrows.appendChild(a.g); return a; });
  S.ring = el('circle', { fill: 'none', stroke: C.gauss, 'stroke-width': 2.5, 'stroke-dasharray': '9 6' }, S.gs);
  S.grip = el('circle', { r: 9 * S.K, fill: '#ffffff', stroke: C.gauss, 'stroke-width': 3 }, S.gs);
  draggable($('scene'), S.grip, k.toSvg, { cursor: 'ew-resize', move: p => {
    const v = Math.max(0, Math.min(RMAX, Math.round(Math.hypot(p.x - S.ox, p.y - S.oy) / S.s * 10) / 10));
    if (v !== r()) { $('r').value = v; draw(); }
  } });
  draw();
}

function buildGraph(k) {
  const { el, w, h } = k;
  G = { k, el, set: k.set, w, h, L: 70, Rt: w - 24, T: 34, B: h - 52, g: el('g') };
  draw();
}

function draw() {
  if (!S || !G) return;
  const { el, s, ox, oy, K } = S, RR = R(), rr = r(), qq = q();
  // 대전된 구 단면. 유리 공 위에 전하 점.
  S.body.replaceChildren();
  el('circle', { cx: ox, cy: oy, r: RR * s, fill: shell() ? '#ffffff' : 'url(#glass)', 'fill-opacity': shell() ? 0.3 : 1, stroke: '#000000', 'stroke-width': shell() ? 3 : 1.5 }, S.body);
  const fill = qq > 0 ? C.pos : C.neg, n = Math.round(Math.abs(qq) * (shell() ? 5 : 10) * Math.min(1, RR / 3 + 0.4));
  const pts = shell() ? Array.from({ length: n }, (_, i) => [Math.cos(2 * Math.PI * i / n), Math.sin(2 * Math.PI * i / n)]) : DOTS.slice(0, n);
  for (const [x, y] of pts) {
    const X = ox + x * RR * s, Y = oy - y * RR * s, d = 3.2;
    el('circle', { cx: X, cy: Y, r: 3.6, fill, stroke: '#000000', 'stroke-width': 0.8 }, S.body);
    el('path', { d: `M${X - d * 0.6},${Y} L${X + d * 0.6},${Y}` + (qq > 0 ? ` M${X},${Y - d * 0.6} L${X},${Y + d * 0.6}` : ''), stroke: '#000000', 'stroke-width': 0.9 }, S.body);
  }
  el('circle', { cx: ox, cy: oy, r: 2.5, fill: '#000000' }, S.body);
  // 가우스 구와 손잡이(오른쪽 위 45°)
  S.set(S.ring, { cx: ox, cy: oy, r: Math.max(0.5, rr * s) }); S.ring.style.display = rr > 0 ? '' : 'none';
  const ga = -Math.PI / 4;
  S.set(S.grip, { cx: ox + rr * s * Math.cos(ga), cy: oy + rr * s * Math.sin(ga) });
  // 전기장 화살표
  const ref = Math.abs(Ef(Math.max(RR, 2.5))) || 1, E = Ef(rr), len = Math.sign(E) * Math.min(110 * K, 60 * K * Math.abs(E) / ref);
  S.AR.forEach((a, i) => {
    const t = (i + 0.5) * Math.PI / 4, c = Math.cos(t), sn = Math.sin(t), x0 = ox + rr * s * c, y0 = oy - rr * s * sn;
    if (rr <= 0 || Math.abs(len) < 2) a.set(0, 0, 0, 0);
    else if (len > 0) a.set(x0, y0, x0 + len * c, y0 - len * sn);
    else a.set(x0 - len * c, y0 + len * sn, x0, y0);
  });
  // 이름. R은 왼쪽 아래 반지름 선 옆, r은 오른쪽 위 손잡이 쪽 반지름 선 옆, E는 왼쪽 위 화살표 끝 옆.
  S.lab.replaceChildren();
  const lR = sym(el, '#000000', 'R', '', 20 * K, S.lab), aR = 3 * Math.PI / 4;
  el('line', { x1: ox, y1: oy, x2: ox + RR * s * Math.cos(aR), y2: oy + RR * s * Math.sin(aR), stroke: '#000000', 'stroke-width': 1.3 }, S.lab);
  S.set(lR, { x: ox + RR * s * Math.cos(aR) / 2 + 12 * K, y: oy + RR * s * Math.sin(aR) / 2 + 20 * K });
  if (rr > 0.3) {
    el('line', { x1: ox, y1: oy, x2: ox + rr * s * Math.cos(ga), y2: oy + rr * s * Math.sin(ga), stroke: C.gauss, 'stroke-width': 1.3 }, S.lab);
    const lr = sym(el, C.gauss, 'r', '', 20 * K, S.lab);
    S.set(lr, { x: ox + rr * s * Math.cos(ga) / 2 - 12 * K, y: oy + rr * s * Math.sin(ga) / 2 - 8 * K });
  }
  if (rr > 0 && Math.abs(len) >= 2) {
    const t = 3.5 * Math.PI / 4, c = Math.cos(t), sn = Math.sin(t), far = Math.max(rr * s + Math.max(0, len), 40 * K) + 16 * K;
    const le = sym(el, C.E, 'E', '', 22 * K, S.lab, { vec: true });
    S.set(le, { x: ox + far * c - 10 * K, y: oy - far * sn + 18 * K });
  }
  graph();
  const enc = sphereEnc(qq * 1e-9, RR / 100, rr / 100, shell());
  $('ro').innerHTML = `<div class="read">${tex(`q_{\\mathrm{enc}} = ${num(enc * 1e9)}\\ \\mathrm{nC}`)}</div><div class="read">${tex(`\\textcolor{#840025}{E = ${num(E)}\\ \\mathrm{N/C}}`)}</div>`;
  $('rval').innerHTML = tex(`${rr.toFixed(1)}\\ \\mathrm{cm}`);
  $('Rval').innerHTML = tex(`${RR.toFixed(1)}\\ \\mathrm{cm}`);
  $('qval').innerHTML = tex(`${qq > 0 ? '+' : ''}${String(qq).replace('-', '−')}\\ \\mathrm{nC}`);
}

// E–r 그래프
function graph() {
  const { el, L, Rt, T, B } = G, g = G.g, small = { 'font-size': 13, fill: '#555555' };
  g.replaceChildren();
  const { p, m } = yScale(), sg = q() < 0 ? -1 : 1, lo = sg < 0 ? -m : 0, hi = sg < 0 ? 0 : m;
  const gx = x => L + (Rt - L) * x / RMAX, gy = v => { const pad = 0.06 * (hi - lo); return B - (B - T) * (v - lo + pad) / (hi - lo + 2 * pad); };
  el('rect', { x: L, y: T, width: Rt - L, height: B - T, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 1.2 }, g);
  for (let x = 0; x <= RMAX; x += 2) {
    el('line', { x1: gx(x), y1: B, x2: gx(x), y2: B + 5, stroke: '#1a1a1a' }, g);
    el('text', { x: gx(x), y: B + 19, 'text-anchor': 'middle', ...small }, g).textContent = String(x);
  }
  el('text', { x: Rt, y: B + 38, 'text-anchor': 'end', 'font-size': 16 }, g).innerHTML = qty('r', 'cm');
  const st = stepOf(lo, hi);
  for (let i = 0; i <= Math.round(m / st); i++) {
    const v = lo + i * st, Y = gy(v);
    el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: '#1a1a1a' }, g);
    el('text', { x: L - 9, y: Y + 4, 'text-anchor': 'end', ...small }, g).textContent = String(+v.toPrecision(4)).replace('-', '−');
  }
  const unit = p ? `10<tspan dy="-6" font-size="0.75em">${p}</tspan><tspan dy="6"> N/C</tspan>` : 'N/C';
  el('text', { x: L, y: T - 12, 'font-size': 16, fill: C.E }, g).innerHTML = qty('E', unit);
  // 구 표면 r = R 점선
  el('line', { x1: gx(R()), y1: T, x2: gx(R()), y2: B, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' }, g);
  const lr = sym(el, '#000000', 'R', '', 17, g); G.set(lr, { x: gx(R()) + 12, y: sg < 0 ? T + 20 : B - 8 });
  // 곡선. 껍질이면 r = R에서 끊어 오른다.
  const pts = [], sc = 10 ** p;
  for (let i = 0; i <= 400; i++) { const x = RMAX * i / 400; pts.push([x, Ef(x) / sc]); }
  let d = '';
  pts.forEach(([x, v], i) => { const jump = i > 0 && pts[i - 1][0] < R() && x >= R() && shell(); d += `${i === 0 || jump ? 'M' : 'L'}${gx(x).toFixed(1)},${gy(Math.max(lo - 0.05 * m, Math.min(hi + 0.05 * m, v))).toFixed(1)} `; });
  el('path', { d, fill: 'none', stroke: C.E, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, g);
  el('circle', { cx: gx(r()), cy: gy(Ef(r()) / sc), r: 6, fill: C.red, stroke: '#ffffff', 'stroke-width': 1.5 }, g);
}

for (const id of ['r', 'q', 'R']) $(id).addEventListener('input', draw);
$('kind').addEventListener('change', draw);
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
