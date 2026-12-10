// 22장 "전기장 속의 쌍극자" 시뮬레이션(계산 efield.js, 장면 도우미 view.js, 2026-12-08 고침).
// 학생이 알아내는 것: 쌍극자가 받는 토크는 p와 E 사이 각 θ의 sin θ를 따르고 θ = 0은 안정, θ = 180°는 불안정 평형이다.
// 장면: 오른쪽 방향 균일한 전기장 E 속에 가운데 축으로 끼운 강체 쌍극자. +q는 E 방향 힘 F, −q는 반대 방향 −F를 받아 알짜힘은 0이다.
// 멈춰 있을 때는 손이 쌍극자를 그 각에 붙잡고 있다. +q를 끌거나 slider로 각을 정하면 왼쪽 아래 토크계 바늘이 전기장이 주는 토크를 보인다.
// 토크계 값은 두 전하가 받는 힘 F = ±qE에 회전축에서 전하까지의 위치 벡터를 외적해 더한 것이다(efield.js dipoleTorque, 반시계 +).
// "기록"은 연속 기록이다. 켜 두면 0.25 s마다 (θ, |τ|)를 그래프에 찍는다(이미 찍은 θ, p, E는 건너뛰므로 흔들리는 동안 곡선이 채워진다). p와 E가 지금과 같은 기록만 채운 점이다. "식 (22.7.2)"을 켜면 τ = pE sin θ 곡선을,
// "U 곡선"을 켜면 U = −pE cos θ (22.7.7)를 같은 칸에 겹친다(N·m와 J는 같은 단위다).
// 재생하면 손을 놓는다. 쌍극자가 θ = 0 둘레에서 진자처럼 흔들린다(마찰 없음, 멈추지 않는다). 평형 자리(sin θ ≈ 0)에서 놓으면
// 0.3°만큼 살짝 건드려 놓아서 θ = 0이면 제자리 둘레로 아주 작게 떨고 θ = 180°이면 뒤집힌다.
// 회전 운동 I φ'' = τ의 관성 모멘트 I는 기본값(p = 6.2×10⁻³⁰ C·m, E = 1.5×10⁴ N/C)에서 작은 흔들림 한 번이 화면 2.5 s가 되게 잡았다.
import { dipoleTorque, energyU, swingStep } from './efield.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numShort, nice125, halo, sym, ballDefs, ball, grip, curvedArrow, placeLabels, readoutBox, scaleOf, EFLD, FORCE, BLUE, PINK, CRIMSON, INK, SERIF } from './view.js';
import { italic } from './probe.js';

const MAXREC = 120, START = { th: 60, E: 1.5, p: 6.2 }, W0 = 2 * Math.PI / 2.5, I = 6.2e-30 * 1.5e4 / (W0 * W0), DQ = 1e-10, KICK = 0.3 * Math.PI / 180;
const $ = id => document.getElementById(id);
const val = id => Number($(id).value);
const pE = () => val('p') * 1e-30 * val('E') * 1e4;
let phi = START.th * Math.PI / 180, om = 0, S = null, G = null, rec = [];   // phi: +x축(E 방향)에서 반시계로 잰 p의 각(rad), rec: 기록
// 토크계가 재는 토크 z 성분(N·m, 반시계 +). 두 전하의 힘에서 구한다(간격 DQ는 결과에 들어가지 않는다).
const clean = x => (Math.abs(x) < 1e-9 * pE() ? 0 : x);   // 0이어야 할 값에 남는 부동소수 찌꺼기를 지운다
const tauZ = () => clean(dipoleTorque(val('p') * 1e-30, val('E') * 1e4, phi, DQ));
const thetaOf = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));   // 0–π

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K);
  ballDefs($('scene'), 'c22');
  el('defs').innerHTML = `<linearGradient id="bg22t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f5"/><stop offset="1" stop-color="#f8fafb"/></linearGradient>
    <linearGradient id="rod22t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fafafa"/><stop offset="0.5" stop-color="#cfcfcf"/><stop offset="1" stop-color="#9c9c9c"/></linearGradient>
    <radialGradient id="pin22t" cx="0.35" cy="0.35" r="0.8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#6d747b"/></radialGradient>
    <linearGradient id="case22t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b636b"/><stop offset="1" stop-color="#2f343a"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg22t)' });
  const rb = readoutBox($('scene'));
  const C = [w / 2 + Math.min(40 * q, w * 0.05), (Math.max(rb.y + rb.height, 0) + h) / 2];
  const HL = Math.min(w * 0.24, (h - rb.height) * 0.36, 150 * q);   // 중심에서 전하까지
  S = { k, q, C, HL, R: 17 * q, Fmax: Math.min(w * 0.2, 120 * q) };
  // 전기력선(오른쪽 방향)
  S.lines = el('g');
  const gap = 46 * q;
  for (let y = gap / 2; y < h; y += gap) {
    el('line', { x1: 0, y1: y, x2: w, y2: y, stroke: EFLD, 'stroke-width': 1.5, 'stroke-opacity': 0.55 }, S.lines);
    for (let x = ((y / gap) % 2) * 60 * q + 50 * q; x < w; x += 120 * q) el('path', { d: `M${x + 6 * q},${y} L${x - 5 * q},${y - 5 * q} L${x - 5 * q},${y + 5 * q} Z`, fill: EFLD, 'fill-opacity': 0.7 }, S.lines);
  }
  S.nE = sym(k, EFLD, 'E', { size: 24 * q });
  // 기준선과 각
  S.ref = el('line', { x1: C[0], y1: C[1], x2: C[0] + HL * 1.25, y2: C[1], stroke: '#555555', 'stroke-width': 1.3, 'stroke-dasharray': '6 5' });
  S.arc = el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.4 });
  S.nth = halo(el('text', { 'font-size': 20 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); S.nth.textContent = 'θ';
  S.tau = curvedArrow(k, CRIMSON, { bw: 4 * q, hl: 14 * q, hw: 16 * q });
  S.ntau = sym(k, CRIMSON, 'τ', { size: 22 * q });
  S.body = el('g');
  S.rod = el('rect', { x: -HL, y: -4 * q, width: 2 * HL, height: 8 * q, rx: 4 * q, fill: 'url(#rod22t)', stroke: '#7a7a7a', 'stroke-width': 1 }, S.body);
  S.bm = el('g'); S.bp = el('g');   // 구슬은 돌리지 않고 옮기기만 해 +, − 표시가 늘 바로 선다
  ball(k, S.bm, -1, S.R, 'c22'); ball(k, S.bp, 1, S.R, 'c22');
  el('circle', { cx: C[0], cy: C[1], r: 6 * q, fill: 'url(#pin22t)', stroke: '#3e444a', 'stroke-width': 1.2 });
  S.p = bigArrow(k, BLUE, { bw: 6 * q, hl: 15 * q, hw: 18 * q });
  S.Fp = bigArrow(k, FORCE, { bw: 7 * q, hl: 16 * q, hw: 20 * q }); S.Fm = bigArrow(k, FORCE, { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  S.nFp = sym(k, FORCE, 'F', { size: 21 * q }); S.nFm = sym(k, FORCE, 'F', { size: 21 * q, pre: '−' });
  S.np = sym(k, BLUE, 'p', { size: 21 * q });
  const qn = s => { const t = halo(el('text', { 'font-size': 18 * q, 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); t.innerHTML = `${s}<tspan font-style="italic">q</tspan>`; return t; };
  S.nqp = qn('+'); S.nqm = qn('−');
  // 토크계(왼쪽 아래). 반원 눈금판, 0이 위, 반시계(+)가 오른쪽. 바늘은 ±눈금 끝에서 멈춘다.
  const gr = Math.min(58 * q, w * 0.11), gx0 = 18 * q + gr, gy0 = h - 30 * q;
  S.gauge = { x: gx0, y: gy0, r: gr };
  el('rect', { x: gx0 - gr - 10 * q, y: gy0 - gr - 12 * q, width: 2 * gr + 20 * q, height: gr + 36 * q, rx: 8 * q, fill: 'url(#case22t)', stroke: '#2b3036', 'stroke-width': 1.4 });
  el('path', { d: `M${gx0 - gr},${gy0} A${gr},${gr} 0 0 1 ${gx0 + gr},${gy0} Z`, fill: '#fbfbf6', stroke: '#2b3036', 'stroke-width': 1.2 });
  S.gTicks = el('g');
  S.needle = el('line', { x1: gx0, y1: gy0, x2: gx0, y2: gy0 - gr * 0.86, stroke: CRIMSON, 'stroke-width': 2.6, 'stroke-linecap': 'round' });
  el('circle', { cx: gx0, cy: gy0, r: 4.5 * q, fill: '#2b3036' });
  S.gName = el('text', { x: gx0, y: gy0 + 18 * q, 'text-anchor': 'middle', 'font-size': 12.5 * q, fill: '#f2f2f2' });
  S.gKey = '';
  // +q를 끌면 처음 각을 정한다(멈추고 1° 단위)
  S.grip = grip(k, INK, { name: '+q, 끌어서 각 θ를 정함', K: q, ring: false, body: S.bp,
    move: (X, Y) => setAngle(Math.round(Math.atan2(C[1] - Y, X - C[0]) * 180 / Math.PI)),
    key: (dx, dy) => setAngle(Math.round(phi * 180 / Math.PI) + (dx || dy)) });
  draw();
});

// 그래프. 가로축 θ (0–180°), 세로축 τ와 U (10⁻²⁵ N·m 또는 10⁻²⁵ J). 세로 끝은 지금 pE에 맞춘 1·2·5 값이고 ± 대칭이다.
stage($('graphs'), k => {
  const { el, w, h } = k, svg = $('graphs');
  const L = 64, R = w - 20, T = 78, B = h - 50;
  G = { k, L, R, T, B, gx: th => L + (R - L) * th / 180 };
  let cp = svg.querySelector('#clip22t');
  if (!cp) cp = el('clipPath', { id: 'clip22t' }, svg.querySelector('defs'));
  cp.innerHTML = `<rect x="${L}" y="${T}" width="${R - L}" height="${B - T}"/>`;
  el('rect', { x: L, y: T, width: R - L, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const small = { 'font-size': 13, fill: '#555555' };
  for (let a = 0; a <= 180; a += 30) {
    el('line', { x1: G.gx(a), y1: T, x2: G.gx(a), y2: B, stroke: '#efefef' });
    el('line', { x1: G.gx(a), y1: B, x2: G.gx(a), y2: B + 5, stroke: INK });
    el('text', { x: G.gx(a), y: B + 19, 'text-anchor': 'middle', ...small }).textContent = `${a}`;
  }
  el('text', { x: R, y: B + 38, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = `${italic('θ')} (°)`;
  G.yname = el('text', { x: L - 46, y: T - 14, 'font-size': 15 });
  G.ticks = el('g'); G.zero = el('line', { x1: L, x2: R, stroke: '#bdbdbd' });
  G.plot = el('g', { 'clip-path': 'url(#clip22t)' });
  G.U = el('polyline', { fill: 'none', stroke: PINK, 'stroke-width': 2.5 }, G.plot);
  G.ref = el('polyline', { fill: 'none', stroke: CRIMSON, 'stroke-width': 2.5 }, G.plot);
  G.dots = el('g', {}, G.plot);
  G.now = el('circle', { r: 7, fill: 'none', stroke: FORCE, 'stroke-width': 2.6 });
  G.nowU = el('circle', { r: 5, fill: PINK, stroke: '#ffffff', 'stroke-width': 1.5 });
  // 범례(위 두 줄)
  const lx = L + 40, y1 = T - 52, y2 = T - 30;
  el('circle', { cx: lx, cy: y1, r: 5, fill: INK });
  el('text', { x: lx + 12, y: y1 + 5, 'font-size': 14 }).textContent = '기록';
  el('circle', { cx: lx + 66, cy: y1, r: 6, fill: 'none', stroke: FORCE, 'stroke-width': 2.5 });
  el('text', { x: lx + 78, y: y1 + 5, 'font-size': 14 }).textContent = '지금 토크계';
  G.kRef = el('g'); G.kU = el('g');
  el('line', { x1: lx - 12, x2: lx + 14, y1: y2, y2, stroke: CRIMSON, 'stroke-width': 2.5 }, G.kRef);
  el('text', { x: lx + 20, y: y2 + 5, 'font-size': 14 }, G.kRef).textContent = '식 (22.7.2)';
  el('line', { x1: lx + 118, x2: lx + 144, y1: y2, y2, stroke: PINK, 'stroke-width': 2.5 }, G.kU);
  el('text', { x: lx + 150, y: y2 + 5, 'font-size': 14 }, G.kU).innerHTML = `${italic('U')} (10<tspan dy="-6" font-size="10">−25</tspan><tspan dy="6"> J)</tspan>, 식 (22.7.7)`;
  G.key = '';
  drawGraph();
});

function setAngle(deg) {
  ck.stop(); held = true;
  deg = Math.max(-180, Math.min(180, deg));
  phi = deg * Math.PI / 180; om = 0;
  $('th').value = Math.abs(deg);
  draw();
}

// 그래프와 토크계의 끝값(10⁻²⁵ 단위). 지금 pE 이상인 1·2·5 값
function topOf() { return pE() > 0 ? nice125(pE() * 1e25 * 1.0001) : 1; }

function drawGraph() {
  if (!G) return;
  const { k, L, R, T, B, gx } = G, a = pE() * 1e25, top = topOf(), refOn = $('ref').checked, uOn = $('ucurve').checked;
  const gy = u => B - (B - T) * (u + top * 1.08) / (2.16 * top);
  const kk = `${a}|${refOn}|${uOn}`;
  if (G.key !== kk) {
    G.key = kk;
    G.ticks.replaceChildren();
    const st = top / 2;
    for (let i = -2; i <= 2; i++) {
      const u = i * st;
      k.el('line', { x1: L - 5, y1: gy(u), x2: L, y2: gy(u), stroke: INK }, G.ticks);
      k.el('text', { x: L - 9, y: gy(u) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#555555' }, G.ticks).textContent = numShort(u);
    }
    G.yname.innerHTML = `${italic('τ')} (10<tspan dy="-6" font-size="10">−25</tspan><tspan dy="6"> N·m)</tspan>`;
    k.set(G.zero, { y1: gy(0), y2: gy(0) });
    const pr = [], pu = [];
    for (let i = 0; i <= 180; i++) { const r = i * Math.PI / 180; pr.push(`${gx(i).toFixed(1)},${gy(a * Math.sin(r)).toFixed(1)}`); pu.push(`${gx(i).toFixed(1)},${gy(-a * Math.cos(r)).toFixed(1)}`); }
    G.ref.setAttribute('points', pr.join(' ')); G.U.setAttribute('points', pu.join(' '));
  }
  G.ref.style.display = G.kRef.style.display = refOn ? '' : 'none';
  G.U.style.display = G.kU.style.display = G.nowU.style.display = uOn ? '' : 'none';
  G.dots.replaceChildren();
  for (const r of rec) {
    const m = r.p === val('p') && r.E === val('E');
    k.el('circle', { cx: gx(r.th), cy: gy(r.tau), r: 5, fill: m ? INK : '#ffffff', stroke: INK, 'stroke-width': 1.4, opacity: m ? 1 : 0.55 }, G.dots);
  }
  const th = thetaOf(phi) * 180 / Math.PI;
  k.set(G.now, { cx: gx(th), cy: gy(Math.abs(tauZ()) * 1e25) });
  k.set(G.nowU, { cx: gx(th), cy: gy(-a * Math.cos(thetaOf(phi))) });
}

function gauge() {
  const { k, q } = S, { x, y, r } = S.gauge, top = topOf(), key = `${top}`;
  if (S.gKey !== key) {
    S.gKey = key;
    S.gTicks.replaceChildren();
    for (let i = -10; i <= 10; i++) {
      const a = Math.PI / 2 - i / 10 * Math.PI / 2 * 0.92, c = Math.cos(a), s = Math.sin(a), big = i % 5 === 0;
      k.el('line', { x1: x + c * r * 0.92, y1: y - s * r * 0.92, x2: x + c * r * (big ? 0.74 : 0.82), y2: y - s * r * (big ? 0.74 : 0.82), stroke: '#2b3036', 'stroke-width': big ? 1.4 : 0.9 }, S.gTicks);
      if (big) k.el('text', { x: x + c * r * 0.56, y: y - s * r * 0.56 + 4 * q, 'text-anchor': 'middle', 'font-size': 10.5 * q, fill: '#2b3036' }, S.gTicks).textContent = numShort(i / 10 * top);
    }
    S.gName.innerHTML = `토크계 (10<tspan dy="-5" font-size="0.75em">−25</tspan><tspan dy="5"> N·m)</tspan>`;
  }
  const f = Math.max(-1.04, Math.min(1.04, tauZ() * 1e25 / top)), a = Math.PI / 2 - f * Math.PI / 2 * 0.92;
  k.set(S.needle, { x2: x + Math.cos(a) * r * 0.86, y2: y - Math.sin(a) * r * 0.86 });
}

function draw() {
  if (!S) return;
  const { k, q, C, HL, R, Fmax } = S, c = Math.cos(phi), s = Math.sin(phi), th = thetaOf(phi), Ev = val('E');
  k.set(S.body, { transform: `translate(${C[0].toFixed(1)},${C[1].toFixed(1)}) rotate(${(-phi * 180 / Math.PI).toFixed(2)})` });
  const Pp = [C[0] + HL * c, C[1] - HL * s], Pm = [C[0] - HL * c, C[1] + HL * s];
  S.grip.at(...Pp);
  k.set(S.bp, { transform: `translate(${Pp[0].toFixed(1)},${Pp[1].toFixed(1)})` }); k.set(S.bm, { transform: `translate(${Pm[0].toFixed(1)},${Pm[1].toFixed(1)})` });
  S.lines.style.display = Ev > 0 ? '' : 'none'; S.nE.style.display = Ev > 0 ? '' : 'none';
  // p는 중심에서 +q 쪽으로(막대 위에 겹쳐 그린다)
  const pl = HL * 0.62, pt = [C[0] + pl * c, C[1] - pl * s];
  S.p.set(C[0] + 9 * q * c, C[1] - 9 * q * s, ...pt);
  // 힘(E 방향과 반대)
  const Fl = Fmax * Ev / 3;
  S.Fp.set(Pp[0] + R + 2, Pp[1], Pp[0] + R + 2 + Fl, Pp[1]); S.Fm.set(Pm[0] - R - 2, Pm[1], Pm[0] - R - 2 - Fl, Pm[1]);
  const fOn = Fl > 4;
  if (!fOn) { S.Fp.g.style.display = 'none'; S.Fm.g.style.display = 'none'; }
  S.nFp.style.display = fOn ? '' : 'none'; S.nFm.style.display = fOn ? '' : 'none';
  // θ 호(+x에서 p까지)
  const ar = 44 * q, show = th > 8 * Math.PI / 180;   // 아주 작은 각은 호와 이름을 그리지 않는다
  if (show) {
    const e = [C[0] + ar * c, C[1] - ar * s];
    k.set(S.arc, { d: `M${C[0] + ar},${C[1]} A${ar},${ar} 0 0 ${s > 0 ? 0 : 1} ${e[0].toFixed(1)},${e[1].toFixed(1)}` });
  }
  S.arc.style.display = show ? '' : 'none'; S.nth.style.display = show ? '' : 'none';
  // τ 방향(굽은 화살표). φ > 0이면 시계 방향
  // 호는 막대에서 조금 떨어진 곳부터 돌리는 쪽으로 75°·|sinθ|만큼
  const tm = Math.abs(Math.sin(th)), ext = 75 * tm * Math.PI / 180, rr = HL * 0.74, dir = s > 0 ? -1 : 1, a0 = phi + dir * 0.14;
  const tauOn = Ev > 0 && tm > 0.05, at = a => [C[0] + rr * Math.cos(a), C[1] - rr * Math.sin(a)];
  S.tau.set(tauOn ? Array.from({ length: 31 }, (_, i) => at(a0 + dir * ext * i / 30)) : []);
  S.ntau.style.display = tauOn ? '' : 'none';
  // 이름
  const gb = S.gauge, obst = [readoutBox($('scene')), { x: gb.x - gb.r - 12 * q, y: gb.y - gb.r - 14 * q, width: 2 * gb.r + 24 * q, height: gb.r + 40 * q }, { x: C[0] - 8 * q, y: C[1] - 8 * q, width: 16 * q, height: 16 * q }];
  for (const P of [Pp, Pm]) obst.push({ x: P[0] - R, y: P[1] - R, width: 2 * R, height: 2 * R });
  for (let i = 1; i < 8; i++) { const f = i / 8 * 2 - 1; obst.push({ x: C[0] + f * HL * c - 6 * q, y: C[1] - f * HL * s - 6 * q, width: 12 * q, height: 12 * q }); }
  if (fOn) obst.push({ x: Pp[0] + R, y: Pp[1] - 10 * q, width: Fl + 4, height: 20 * q }, { x: Pm[0] - R - Fl - 4, y: Pm[1] - 10 * q, width: Fl + 4, height: 20 * q });
  const tauEnd = tauOn ? at(a0 + dir * ext) : C;
  const mid = phi / 2;
  placeLabels([
    { t: S.nE, at: [k.w - 30 * q, S.C[1] + (k.h - S.C[1]) * 0.6], dir: [0, -1], r: 2 },
    { t: S.nFp, at: [Pp[0] + R + Fl, Pp[1]], dir: [0.3, -1], r: 16 * q },
    { t: S.nFm, at: [Pm[0] - R - Fl, Pm[1]], dir: [-0.3, 1], r: 16 * q },
    { t: S.nqp, at: Pp, dir: [-s || 0.01, -c].map(v => v * (s >= 0 ? 1 : -1)), r: R + 14 * q },
    { t: S.nqm, at: Pm, dir: [s || 0.01, c].map(v => v * (s >= 0 ? 1 : -1)), r: R + 14 * q },
    { t: S.np, at: pt, dir: [-s, -c].map(v => v * (s >= 0 ? 1 : -1)), r: 16 * q },
    { t: S.nth, at: [C[0] + (ar + 14 * q) * Math.cos(mid), C[1] - (ar + 14 * q) * Math.sin(mid)], dir: [Math.cos(mid), -Math.sin(mid)], r: 8 * q },
    { t: S.ntau, at: tauEnd, dir: [tauEnd[0] - C[0], tauEnd[1] - C[1]], r: 16 * q },
  ], obst, { x: 4, y: 4, width: k.w - 8, height: k.h - 8 });
  gauge();
  drawGraph();
  texts();
}

function texts() {
  const th = thetaOf(phi), a = pE();
  $('thval').innerHTML = tex(`${num(val('th'))}^\\circ`);
  $('Eval').innerHTML = tex(`${num(val('E') * 1e4)}\\ \\mathrm{N/C}`);
  $('pval').innerHTML = tex(`${num(val('p') * 1e-30)}\\ \\mathrm{C\\cdot m}`);
  $('thread').innerHTML = tex(`\\theta = {${num(th * 180 / Math.PI)}}^\\circ`);
  $('tauread').innerHTML = tex(`\\textcolor{#840025}{\\tau = ${num(Math.abs(tauZ()))}\\ \\mathrm{N\\cdot m}}`) + ` ${Math.abs(tauZ()) < 1e-40 ? '' : tauZ() > 0 ? '반시계 방향' : '시계 방향'}`;
  $('Uread').innerHTML = tex(`U = -pE\\cos\\theta = ${num(clean(energyU(val('p') * 1e-30, val('E') * 1e4, th)))}\\ \\mathrm{J}`);
  $('Uread').style.display = $('ucurve').checked ? '' : 'none';
}

function hold() { phi = val('th') * Math.PI / 180; om = 0; draw(); }
function reset() { for (const id in START) $(id).value = START[id]; $('ref').checked = false; $('ucurve').checked = false; rec = []; hold(); }
let held = true;   // 손으로 붙잡고 있나(재생 전)
const ck = clock({
  step(dt) {
    if (held) {   // 손을 놓는 순간. 평형 자리면 살짝 건드린다
      held = false;
      if (Math.abs(Math.sin(phi)) < 0.01) phi += KICK;
    }
    const w2 = pE() / I, n = Math.max(1, Math.ceil(dt / 0.004));
    for (let i = 0; i < n; i++) [phi, om] = swingStep([phi, om], w2, dt / n);
    draw();
    return true;
  },
  reset,
});
$('th').addEventListener('input', () => { ck.stop(); held = true; hold(); });
for (const id of ['E', 'p']) $(id).addEventListener('input', draw);
for (const id of ['ref', 'ucurve']) $(id).addEventListener('change', () => { drawGraph(); texts(); });
$('play').addEventListener('click', () => { if (!ck.running) held = true; });
// 연속 기록. 각을 끌거나 재생해 흔들리는 동안 점이 이어지고, 멈춰 있으면 같은 θ라 늘지 않는다.
autoRecord({ every: 0.25, take() {
  const r = { th: Math.round(thetaOf(phi) * 1800 / Math.PI) / 10, tau: Math.abs(tauZ()) * 1e25, p: val('p'), E: val('E') };
  if (rec.some(c => c.th === r.th && c.p === r.p && c.E === r.E)) return false;
  rec.push(r); if (rec.length > MAXREC) rec.shift();
  drawGraph(); return true;
} });
