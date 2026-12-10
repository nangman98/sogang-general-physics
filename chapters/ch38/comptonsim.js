// 38장 "콤프턴 산란" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "산란된 X선의 파장 변화 Δλ는 처음 파장과 상관없고 1 − cos ϕ에 비례하며 그 기울기가 h/mc다."
// 콤프턴의 실험처럼 X선관에서 나온 파장 λ의 X선이 흑연 표적에 닿는다. 표적 둘레를 도는 팔 끝의 결정 분광기가 각 ϕ로 산란된 광자의 파장을 재
// 오른쪽 위 스펙트럼의 칸에 하나씩 쌓는다. 광자 하나의 파장은 식 (38.3.5)가 아니라 에너지 보존 (38.3.2)과 운동량 보존 (38.3.3, 38.3.4)을
// 풀어 구한다(quantum.js graphitePhoton). 느슨한 전자와 부딪친 광자는 파장이 늘고, 원자에 묶인 전자와 부딪친 광자는 탄소 원자 전체가 튕겨
// 파장이 거의 그대로라 봉우리가 둘 생긴다. 학생은 두 표시선 λ, λ′을 끌어 두 봉우리에 맞추고 Δλ = λ′ − λ를 읽는다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (1 − cos ϕ, Δλ)를 아래 그래프에 찍고 h/mc = 2.43 pm 기울기 직선 (38.3.5)을 기준선으로 겹친다. 팔을 끌거나 slider로 ϕ를 바꾸면
// 스펙트럼을 새로 센다. 표시선이 두 봉우리에서 0.3 pm 안에 있고 광자를 150개 넘게 센 뒤에만 Δλ를 진한 빨강으로 보이고 점을 찍는다.
// 직선 체크는 처음에 꺼 둔다. ↺는 ϕ, X선, 표시선, 체크를 처음 값으로 돌리고 스펙트럼과 기록을 지운다.
import { graphitePhoton, comptonWavelength, scatterLambda, ME } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, nice } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { clamp, halo, it, text, dragger, setSlider, plotFrame, texNum, qname, cardBox } from './scenery.js';

const LIN = '#0072B2', LOUT = '#D55E00', REF = '#009E73', RATE = 260, BIN = 0.2, LO = -3, HI = 8;   // 초당 센 광자(1배속), 칸 폭, 스펙트럼 범위(λ에서 pm)
const NB = Math.round((HI - LO) / BIN);
const $ = id => document.getElementById(id);
const phiDeg = () => Number($('phi').value), phi = () => phiDeg() * Math.PI / 180, lam0 = () => Number($('line').value);   // pm
let seed = 7; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
let hist = new Array(NB).fill(0), count = 0, carry = 0, S = null, G = null, recs = [], fly = [];
const TOL = 0.3, NMIN = 150;   // 맞춤 허용 오차(pm), 맞춤 판정 전에 셀 광자 수
let cur = { a: lam0() - 2, b: lam0() + 6 };   // 두 표시선(pm)
// 두 표시선이 두 봉우리(처음 파장 λ, 보존 법칙으로 늘어난 파장)에 맞았는가. 봉우리 자리는 식 (38.3.5)가 아니라 같은 보존 법칙 풀이에서 가져온다
const peakB = () => scatterLambda(lam0() * 1e-12, phi(), ME) * 1e12;
const fitted = () => count >= NMIN && Math.abs(cur.a - lam0()) <= TOL && Math.abs(cur.b - peakB()) <= TOL;
const gdrag = dragger($('graphs')), sdrag = dragger($('scene'));

function reads() {
  $('phival').innerHTML = tex(`${phiDeg()}^\\circ`);
  $('phval2').innerHTML = tex(`\\phi = ${phiDeg()}^\\circ,\\ 1 - \\cos\\phi = ${texNum(1 - Math.cos(phi()) + 0)}`);
  const ok = fitted(), dl = `\\Delta\\lambda = \\lambda' - \\lambda = ${texNum(cur.b - cur.a)}\\ \\mathrm{pm}`;
  $('dlval').innerHTML = tex(`\\textcolor{${ok ? '#840025' : '#8a8a8a'}}{${dl}}`);
  $('nval').innerHTML = `센 광자 ${tex(String(count))}개`;
}
reads();

stage($('scene'), k => {
  const { el, w, h } = k, q = clamp(Math.min(w / 620, h / 460), 0.8, 1.35), card = cardBox($('scene'));
  el('defs').innerHTML = `
    <linearGradient id="bg38c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="tube38" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9dee3"/><stop offset="0.5" stop-color="#9aa3ac"/><stop offset="1" stop-color="#5d666f"/></linearGradient>
    <linearGradient id="graph38" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a5f64"/><stop offset="1" stop-color="#25282b"/></linearGradient>
    <linearGradient id="brass38" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8d9a8"/><stop offset="1" stop-color="#a88f4f"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg38c)' });
  const cy = Math.round(card.b + 40 * q), cx = Math.round(0.5 * w), R = Math.min(w / 2 - 20 * q, h - cy - 20 * q);
  // 각도 눈금판(아래 반원, ϕ는 곧게 가는 방향에서 시계 방향으로)
  el('path', { d: `M${cx + R},${cy} A${R},${R} 0 0 1 ${cx - R},${cy}`, fill: 'none', stroke: 'url(#brass38)', 'stroke-width': 9 * q });
  for (let v = 0; v <= 180; v += 5) {
    const c = Math.cos(v * Math.PI / 180), s = Math.sin(v * Math.PI / 180), L = v % 30 ? 4 : 9;
    el('line', { x1: cx + (R - 4 * q) * c, y1: cy + (R - 4 * q) * s, x2: cx + (R - 4 * q - L * q) * c, y2: cy + (R - 4 * q - L * q) * s, stroke: '#333', 'stroke-width': 1 });
    if (v % 30 === 0) el('text', { x: cx + (R - 24 * q) * c, y: cy + (R - 24 * q) * s + 4 * q, 'text-anchor': 'middle', 'font-size': 12 * q, fill: '#444' }).textContent = `${v}°`;
  }
  // X선관과 들어오는 빔
  el('rect', { x: 8 * q, y: cy - 20 * q, width: 70 * q, height: 40 * q, rx: 8 * q, fill: 'url(#tube38)', stroke: '#333' });
  el('rect', { x: 78 * q, y: cy - 6 * q, width: 10 * q, height: 12 * q, fill: '#555', stroke: '#222' });
  halo(text(el, 'X선관', { x: 43 * q, y: cy + 36 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#333' }));
  const lamLab = halo(text(el, '', { x: (88 * q + cx) / 2, y: cy - 10 * q, 'text-anchor': 'middle', 'font-size': 15 * q, fill: LIN }));
  el('line', { x1: 88 * q, y1: cy, x2: cx, y2: cy, stroke: LIN, 'stroke-width': 4 * q, 'stroke-opacity': 0.5 });
  el('line', { x1: cx, y1: cy, x2: cx + R - 14 * q, y2: cy, stroke: LIN, 'stroke-width': 1.2, 'stroke-dasharray': '5 5', 'stroke-opacity': 0.6 });
  // 표적
  el('rect', { x: cx - 9 * q, y: cy - 16 * q, width: 18 * q, height: 32 * q, rx: 2, fill: 'url(#graph38)', stroke: '#111' });
  halo(text(el, '흑연', { x: cx, y: cy - 22 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#333' }));
  // 팔과 분광기
  const arm = el('g', { style: 'cursor: grab' });
  const r1 = 0.3 * R, r2 = 0.86 * R;
  el('rect', { x: r1, y: -4 * q, width: r2 - r1, height: 8 * q, rx: 3, fill: '#8a939c', stroke: '#333' }, arm);
  el('rect', { x: r2 - 8 * q, y: -16 * q, width: 40 * q, height: 32 * q, rx: 4, fill: 'url(#tube38)', stroke: '#222' }, arm);
  el('rect', { x: r2 - 2 * q, y: -11 * q, width: 6 * q, height: 22 * q, fill: '#cfe6f2', stroke: '#2a4652' }, arm);
  const armLine = el('line', { stroke: LOUT, 'stroke-width': 1.3, 'stroke-dasharray': '5 4', 'stroke-opacity': 0.8 });
  const arc = el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.3 });
  const plab = halo(text(el, it('ϕ'), { 'font-size': 19 * q, 'text-anchor': 'middle', fill: COLOR.ink }));
  const dots = el('g');
  sdrag(arm, (X, Y) => { const a = Math.atan2(Y - cy, X - cx) * 180 / Math.PI; setSlider($('phi'), a < -90 ? 180 : clamp(a, 0, 180)); });
  S = { k, el, w, h, q, cx, cy, R, r2, arm, armLine, arc, plab, dots, lamLab };
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, h1 = Math.round(0.52 * h);
  const P = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [0, 1], yr: [0, 1], xticks: [], yticks: [] });
  const Q = plotFrame(k, { x: 0, y: h1 + 6, w, h: h - h1 - 6, xr: [0, 2], yr: [0, 5.5], xticks: [0, 0.5, 1, 1.5, 2], yticks: [0, 1, 2, 3, 4, 5],
    xname: `1 − cos ${qname('ϕ')}`, yname: `Δ${qname('λ', 'pm')}` });
  const hc = comptonWavelength(ME) * 1e12;
  const refG = el('g', {}, Q.g);
  el('line', { x1: Q.gx(0), y1: Q.gy(0), x2: Q.gx(2), y2: Q.gy(2 * hc), stroke: REF, 'stroke-width': 2.5 }, refG);
  const dots = el('g', {}, Q.g), now = el('circle', { r: 7, fill: 'none', stroke: LOUT, 'stroke-width': 2.5 }, Q.g);
  Q.frame();
  const refL = el('g');
  const lg = (y, mk, txt, p) => { const g = el('g', {}, p); mk(Q.L + 22, y, g); text(el, txt, { x: Q.L + 40, y: y + 5, 'font-size': 14, fill: COLOR.ink }, g); return g; };
  lg(Q.T + 16, (x, y, g) => el('circle', { cx: x, cy: y, r: 5, fill: COLOR.ink }, g), '기록');
  lg(Q.T + 38, (x, y, g) => el('circle', { cx: x, cy: y, r: 7, fill: 'none', stroke: LOUT, 'stroke-width': 2.5 }, g), '지금 표시선 값');
  lg(Q.T + 60, (x, y, g) => el('line', { x1: x - 11, x2: x + 11, y1: y, y2: y, stroke: REF, 'stroke-width': 2.5 }, g), `기울기 ${it('h')}/${it('mc')} = 2.43 pm (38.3.5)`, refL);
  G = { k, h1, P, Q, dots, now, spec: el('g'), refG, refL };
  drawGraphs();
});

// 스펙트럼 칸(축은 칸 수에 맞춰 바뀌므로 매번 다시 그린다)
function drawGraphs() {
  if (!G) return;
  const { k, P, Q } = G, el = (n, a, p = G.spec) => k.el(n, a, p), l0 = lam0();
  G.spec.replaceChildren();
  const ymax = nice(Math.max(10, ...hist) * 1.15, 10), gx = v => P.L + (P.R - P.L) * (v - l0 - LO) / (HI - LO), gy = c => P.B - (P.B - P.T) * c / ymax;
  for (let i = 0; i < NB; i++) if (hist[i]) el('rect', { x: gx(l0 + LO + i * BIN), y: gy(hist[i]), width: gx(l0 + LO + BIN) - gx(l0 + LO), height: P.B - gy(hist[i]), fill: '#56B4E9', stroke: COLOR.ink, 'stroke-width': 0.6 });
  const small = { 'font-size': 13, fill: '#555555' };
  for (let v = Math.ceil(l0 + LO); v <= l0 + HI + 1e-9; v += 1) {
    const X = gx(v), big = Math.round(v) % 2 === 0;
    el('line', { x1: X, y1: P.B, x2: X, y2: P.B + (big ? 5 : 3), stroke: COLOR.ink });
    if (big) el('text', { x: X, y: P.B + 19, 'text-anchor': 'middle', ...small }).textContent = String(Math.round(v));
  }
  for (const c of [0, ymax / 2, ymax]) { el('line', { x1: P.L - 5, x2: P.L, y1: gy(c), y2: gy(c), stroke: COLOR.ink }); el('text', { x: P.L - 9, y: gy(c) + 4, 'text-anchor': 'end', ...small }).textContent = String(c); }
  el('text', { x: P.R, y: P.B + 40, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = qname('λ', 'pm');
  el('text', { x: P.L, y: P.T - 10, 'font-size': 16 }).textContent = '칸마다 센 광자 수';
  el('rect', { x: P.L, y: P.T, width: P.R - P.L, height: P.B - P.T, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.2 });
  // 두 표시선과 손잡이
  for (const [key, col, name] of [['a', LIN, 'λ'], ['b', LOUT, 'λ′']]) {
    const X = gx(cur[key]);
    el('line', { x1: X, x2: X, y1: P.T, y2: P.B, stroke: col, 'stroke-width': 2.2 });
    halo(text(k.el, it(name), { x: X + (key === 'a' ? -6 : 6), y: P.T + 20, 'text-anchor': key === 'a' ? 'end' : 'start', 'font-size': 17, fill: col }, G.spec));
    const g = el('circle', { cx: X, cy: P.B - 14, r: 9, fill: '#ffffff', stroke: col, 'stroke-width': 3, style: 'cursor: ew-resize' });
    gdrag(g, X2 => { cur[key] = clamp(Math.round((l0 + LO + (X2 - P.L) / (P.R - P.L) * (HI - LO)) * 20) / 20, l0 + LO, l0 + HI); reads(); drawGraphs(); });
  }
  for (const g of [G.refG, G.refL]) g.style.display = $('ref').checked ? '' : 'none';
  G.dots.replaceChildren();
  for (const r of recs) k.el('circle', { cx: Q.gx(r.x), cy: Q.gy(r.y), r: 5, fill: COLOR.ink, stroke: '#ffffff', 'stroke-width': 1 }, G.dots);
  k.set(G.now, { cx: Q.gx(1 - Math.cos(phi())), cy: Q.gy(clamp(cur.b - cur.a, -0.5, 5.5)) });
}

function draw() {
  if (!S) return;
  const { k, cx, cy, R, r2, q } = S, a = phi();
  S.lamLab.innerHTML = `${it('λ')} = ${lam0()} pm`;
  k.set(S.arm, { transform: `translate(${cx},${cy}) rotate(${phiDeg()})` });
  k.set(S.armLine, { x1: cx, y1: cy, x2: cx + r2 * Math.cos(a), y2: cy + r2 * Math.sin(a) });
  const ar = 0.2 * R;
  S.arc.setAttribute('d', phiDeg() > 2 ? `M${cx + ar},${cy} A${ar},${ar} 0 0 1 ${cx + ar * Math.cos(a)},${cy + ar * Math.sin(a)}` : '');
  const m = a / 2 + (phiDeg() < 20 ? 0.25 : 0);
  k.set(S.plab, { x: cx + (ar + 14 * q) * Math.cos(m), y: cy + (ar + 14 * q) * Math.sin(m) + 6 * q });
  // 날아가는 광자 점(들어오는 것은 파랑, 나가는 것은 주황)
  S.dots.replaceChildren();
  for (const f of fly) {
    const x0 = 88 * q, P = f.u < 0.5 ? [x0 + (cx - x0) * f.u * 2, cy] : [cx + (f.u - 0.5) * 2 * r2 * Math.cos(a), cy + (f.u - 0.5) * 2 * r2 * Math.sin(a)];
    k.el('circle', { cx: P[0], cy: P[1], r: 4 * q, fill: f.u < 0.5 ? LIN : LOUT, stroke: '#ffffff', 'stroke-width': 1 }, S.dots);
  }
}

function clear() { hist = new Array(NB).fill(0); count = 0; carry = 0; fly = []; }
function reset() { clear(); reads(); draw(); drawGraphs(); }
const ck = clock({
  step(dt) {
    carry += RATE * dt;
    const l0 = lam0() * 1e-12;
    while (carry >= 1) {
      carry -= 1;
      const v = (graphitePhoton(l0, phi(), rand) * 1e12 - lam0() - LO) / BIN;
      if (v >= 0 && v < NB) hist[Math.floor(v)]++;
      count++;
      if (rand() < 0.05) fly.push({ u: 0 });
    }
    for (const f of fly) f.u += dt * 1.2;
    fly = fly.filter(f => f.u < 1);
    reads(); draw(); drawGraphs();
  },
  reset() {
    recs = []; $('phi').value = 90; $('line').value = '71.1'; $('ref').checked = false;
    cur = { a: lam0() - 2, b: lam0() + 6, l0: lam0() }; reset();
  },
});
$('phi').addEventListener('input', reset);
$('line').addEventListener('change', () => { const d = lam0() - cur.l0; cur.a += d; cur.b += d; cur.l0 = lam0(); reset(); });
cur.l0 = lam0();
$('ref').addEventListener('change', drawGraphs);
// 기록을 켜 두면 0.4 s마다 맞춘 표시선으로 읽은 점을 찍는다. 이미 찍은 (1 − cos ϕ, Δλ)는 건너뛴다.
autoRecord({ clock: ck, every: 0.4,
  ready: () => (fitted() ? '' : count < NMIN ? '스펙트럼을 더 센 뒤 기록' : '두 표시선을 봉우리에 맞추면 기록'),
  take() {
    const x = 1 - Math.cos(phi()), y = cur.b - cur.a;
    if (recs.some(r => Math.abs(r.x - x) < 1e-9 && Math.abs(r.y - y) < 1e-9)) return false;
    recs.push({ x, y }); if (recs.length > 40) recs.shift();
    drawGraphs(); return true;
  } });
reset();
