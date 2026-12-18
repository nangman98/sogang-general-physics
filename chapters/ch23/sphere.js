// 23장 "구 대칭" 시뮬레이션(2026-12-08 고침). 반지름 R인 구에 전하 q가 고르게 퍼져 있다(꽉 찬 구) 또는 얇은 구 껍질에만 있다.
// 학생이 알아내는 것: 꽉 찬 구 안에서는 E가 r에 비례하고 껍질 안에서는 0이며, 구 밖에서는 둘 다 점전하처럼 1/r²로 준다.
// 전하는 알갱이로 나눠 둔다(꽉 찬 구 1500개는 공 안에 부피가 고르게, 껍질 400개는 구면 위에 고르게, gausslaw.js grains). 알갱이 하나의 전하는 q/개수다.
// 장면은 앞에서 비춘 그림이라 알갱이마다 중심까지의 실제(3차원) 거리로 가우스 구 안인지 가린다. 안의 알갱이는 전하 색, 밖은 옅은 회색이다.
// 가우스 구(파란 점선) 테두리를 끌거나 slider로 r을 바꾼다. 읽기 칸은 안의 알갱이 수로 센 q_enc와 가우스 법칙 ε0E(4πr²) = q_enc로 얻은 E다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (r, E)를 그래프에 찍고 같은 설정의 점은 다시 찍지 않는다. q, R, 분포가 지금과 같은 기록만 채운 점이다. "식 (23.6.6)"을 켜면 교재 곡선을 겹친다
// (꽉 찬 구 안 (23.6.6), 껍질 안 0 (23.6.2), 밖 (23.6.1)). 가우스 구 위 여덟 곳의 화살표는 그 E다.
import { tex } from '../../core/simkit.js';
import { stage, nice, qty, stepOf, bigArrow } from '../../core/simshell.js';
import { sphereField, grains, countIn, gaussE } from './gausslaw.js';
import { C, num, paints, sym, draggable } from './scene.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const RMAX = 8;
const r = () => Number($('r').value), q = () => Number($('q').value), R = () => Number($('R').value), shell = () => $('kind').value === 'shell';
const BALL = grains(1500), SHELL = grains(400, true);
const pts = () => (shell() ? SHELL : BALL);
let S = null, G = null, rec = [], condShown = false;
// 지금 r이 빨간 식(꽉 찬 구 안, 23.6.6)과 다른 영역이면 그 영역의 식을 읽기 칸 맨 아래 회색 한 줄로 적는다(사용자 결정 2026-12-18). r = R은 적지 않는다.
const sphereCond = (rr, RR) => {
  const s = rr > RR + 1e-9 ? `구 밖 ${tex('E = \\frac{1}{4\\pi\\varepsilon_0}\\frac{q}{r^2}')} (23.6.1)` : shell() && rr < RR - 1e-9 ? `껍질 안 ${tex('E = 0')} (23.6.2)` : '';
  return s ? `<div class="read cond">${s}</div>` : '';
};

const Ef = (rr) => sphereField(q() * 1e-9, R() / 100, rr / 100, shell());   // 교재 식(기준선), N/C, rr in cm
// 알갱이로 센 값. n: 가우스 구 안 알갱이 수, enc: q_enc (C), E: 가우스 법칙으로 얻은 전기장 (N/C)
function meas(rr = r()) {
  const P = pts(), n = countIn(P, R(), rr), enc = q() * 1e-9 * n / P.length;
  return { n, N: P.length, enc, E: gaussE(enc, rr / 100) };
}
const setKey = () => `${q()}|${R()}|${shell()}`;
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
  G = { k, el, set: k.set, w, h, L: 70, Rt: w - 24, T: 60, B: h - 52, g: el('g') };
  draw();
}

function draw() {
  if (!S || !G) return;
  const { el, s, ox, oy, K } = S, RR = R(), rr = r(), qq = q();
  // 대전된 구 단면. 유리 공 위에 전하 점.
  S.body.replaceChildren();
  el('circle', { cx: ox, cy: oy, r: RR * s, fill: shell() ? '#ffffff' : 'url(#glass)', 'fill-opacity': shell() ? 0.3 : 1, stroke: '#000000', 'stroke-width': shell() ? 3 : 1.5 }, S.body);
  // 알갱이. 뒤쪽(z < 0)부터 그린다. 가우스 구 안이면 전하 색, 밖이면 옅은 회색
  const fill = qq > 0 ? C.pos : qq < 0 ? C.neg : '#d6d6d6', gr = Math.max(1.3, Math.min(2.4, RR * s / 44));
  const order = pts().map((p, i) => i).sort((a, b) => pts()[a][2] - pts()[b][2]);
  for (const i of order) {
    const [x, y, z] = pts()[i], X = ox + x * RR * s, Y = oy - y * RR * s, inn = Math.hypot(x, y, z) * RR < rr + 1e-9 * RR;
    el('circle', { cx: X, cy: Y, r: gr, fill: inn ? fill : '#c4c9cf', 'fill-opacity': inn ? 1 : 0.55, stroke: inn ? '#000000' : 'none', 'stroke-width': 0.5 }, S.body);
  }
  el('circle', { cx: ox, cy: oy, r: 2.5, fill: '#000000' }, S.body);
  // 가우스 구와 손잡이(오른쪽 위 45°)
  S.set(S.ring, { cx: ox, cy: oy, r: Math.max(0.5, rr * s) }); S.ring.style.display = rr > 0 ? '' : 'none';
  const ga = -Math.PI / 4;
  S.set(S.grip, { cx: ox + rr * s * Math.cos(ga), cy: oy + rr * s * Math.sin(ga) });
  // 전기장 화살표
  const ref = Math.abs(Ef(Math.max(RR, 2.5))) || 1, m = meas(), E = m.E, len = Math.sign(E) * Math.min(110 * K, 60 * K * Math.abs(E) / ref);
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
  $('ro').innerHTML = `<div class="read">안의 알갱이 ${m.n}/${m.N}개</div><div class="read">${tex(`q_{\\mathrm{enc}} = ${num(m.enc * 1e9)}\\ \\mathrm{nC}`)}</div><div class="read">${tex(`\\textcolor{#840025}{E = ${num(E)}\\ \\mathrm{N/C}}`)}</div>${sphereCond(rr, RR)}`;
  const hasCond = !!$('ro').querySelector('.cond');
  if (hasCond !== condShown) { condShown = hasCond; requestAnimationFrame(() => $('scene').restage?.()); }   // 읽기 칸 높이가 바뀌면 장면을 다시 놓는다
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
  // 교재 곡선(켤 때만). 껍질이면 r = R에서 끊어 오른다.
  const sc = 10 ** p, clampV = v => gy(Math.max(lo - 0.05 * m, Math.min(hi + 0.05 * m, v)));
  if ($('ref').checked) {
    const cv = [];
    for (let i = 0; i <= 400; i++) { const x = RMAX * i / 400; cv.push([x, Ef(x) / sc]); }
    let d = '';
    cv.forEach(([x, v], i) => { const jump = i > 0 && cv[i - 1][0] < R() && x >= R() && shell(); d += `${i === 0 || jump ? 'M' : 'L'}${gx(x).toFixed(1)},${clampV(v).toFixed(1)} `; });
    el('path', { d, fill: 'none', stroke: C.E, 'stroke-width': 2.6, 'stroke-linejoin': 'round' }, g);
  }
  // 기록 점(같은 q, R, 분포만 채움)과 지금 값
  const kk = setKey();
  for (const c of rec) el('circle', { cx: gx(c.r), cy: clampV(c.E / sc), r: 5, fill: c.key === kk ? '#1a1a1a' : '#ffffff', stroke: '#1a1a1a', 'stroke-width': 1.4, opacity: c.key === kk ? 1 : 0.55 }, g);
  el('circle', { cx: gx(r()), cy: clampV(meas().E / sc), r: 7, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.6 }, g);
  // 범례(그래프 위)
  const lx = L + 150, ly = T - 30;
  el('circle', { cx: lx, cy: ly, r: 5, fill: '#1a1a1a' }, g);
  el('text', { x: lx + 12, y: ly + 5, 'font-size': 14 }, g).textContent = '기록';
  el('circle', { cx: lx + 66, cy: ly, r: 6, fill: 'none', stroke: '#D55E00', 'stroke-width': 2.5 }, g);
  el('text', { x: lx + 78, y: ly + 5, 'font-size': 14 }, g).textContent = '지금';
  if ($('ref').checked) {
    el('line', { x1: lx + 128, x2: lx + 154, y1: ly, y2: ly, stroke: C.E, 'stroke-width': 2.5 }, g);
    el('text', { x: lx + 160, y: ly + 5, 'font-size': 14 }, g).textContent = '교재 식';
  }
}

for (const id of ['r', 'q', 'R']) $(id).addEventListener('input', draw);
$('kind').addEventListener('change', draw);
$('ref').addEventListener('change', draw);
// 기록을 켜 두면 0.4 s마다 지금 설정의 점을 찍는다. 이미 찍은 설정이면 건너뛴다.
autoRecord({ every: 0.4, take() {
  const c = { r: r(), E: meas().E, key: setKey() };
  if (rec.some(x => x.r === c.r && x.key === c.key)) return false;
  rec.push(c); if (rec.length > 120) rec.shift();
  draw(); return true;
} });
$('reset').addEventListener('click', () => {
  $('kind').value = 'solid'; $('r').value = 2; $('q').value = 5; $('R').value = 4; $('ref').checked = false; rec = []; draw();
});
stage($('scene'), buildScene);
stage($('graphs'), buildGraph);
