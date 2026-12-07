// 26장 "전류와 유동 속력" 시뮬레이션(공용 틀 core/simshell.js). 구리 도선 한 토막을 옆에서 보고(속이 보이게 비춘 원통), 그 속의 전하 운반자를 알갱이로 그린다.
// 알갱이는 일정한 빠르기로 곧게 가다가 평균 0.3 s마다 무작위 방향으로 꺾인다(무작위 운동). 전기장을 켜면 여기에 유동 속도가 더해져
// 양전하는 E 방향, 전자는 반대 방향으로 조금씩 떠밀린다. 그림의 빠르기는 실제 비율이 아니다(실제 무작위 속력은 유동 속력의 10¹⁰배 정도).
// 그림의 유동 빠르기는 v_d에 비례하고 v_d = 2.00×10⁻⁴ m/s에서 무작위 빠르기의 0.6배다.
// 가운데 단면(노란 채움)을 왼쪽에서 오른쪽으로 지난 알짜 전하를 e 단위로 센다. 전자가 왼쪽으로 지나는 것도 +e로 센다.
// 도선 굵기의 그림 길이는 √A에 비례하고 알갱이 수는 그림 넓이에 비례한다(같은 n).
// 읽기 칸은 J = (ne) v_d (26.2.4, 빨간 식), i = JA (26.2.2), v_d다. 전기장을 끄면 셋 다 0이다.
import { N_CU, currentDensity, current, sig } from './current.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, sym, chargeDot, EFLD, INK } from './scenery.js';

const U_TH = 90, TAU = 0.3, VD_MAX = 20;   // px/s, s, ×10⁻⁵ m/s
const $ = id => document.getElementById(id);
const vd = () => ($('field').checked ? Number($('vd').value) * 1e-5 : 0), A = () => Number($('A').value) * 1e-6, sgn = () => Number($('carrier').value);
let S = null, P = [], net = 0, rnd = mulberry(7);

// 같은 순서의 난수(처음으로 누르면 같은 장면).
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

stage($('scene'), k => {
  const { el, w, h } = k;
  paints(el);
  el('defs').insertAdjacentHTML('beforeend', `
    <linearGradient id="cu26" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6e0cc"/><stop offset="0.35" stop-color="#fbefe4"/><stop offset="1" stop-color="#e9c4a4"/></linearGradient>
    <linearGradient id="cuEnd26" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8733f"/><stop offset="1" stop-color="#e3a170"/></linearGradient>`);
  readout();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const narrow = w < 700, top = rb.bottom - box.top + 10;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room26)' });
  const Dmax = Math.max(60, Math.min(h - top - 150, 300)), yc = top + 80 + Dmax / 2;
  const xl = narrow ? 30 : 70, xr = w - (narrow ? 30 : 110), xc = (xl + xr) / 2;
  S = { k, el, w, h, narrow, Dmax, yc, xl, xr, xc, K: narrow ? 0.8 : 1 };
  // 도선 몸통과 단면, 알갱이, 화살표 층
  S.wire = el('g'); S.dots = el('g'); S.front = el('g');
  const K = S.K;
  S.AR = { E: bigArrow(k, EFLD, { bw: 7 * K, hl: 16 * K, hw: 20 * K }), v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 14 * K, hw: 18 * K }),
    J: bigArrow(k, COLOR.b, { bw: 7 * K, hl: 16 * K, hw: 20 * K }), i: bigArrow(k, COLOR.b, { bw: 7 * K, hl: 16 * K, hw: 20 * K }) };
  S.LB = { E: sym(el, EFLD, 'E', '', 22 * K), v: sym(el, COLOR.vel, 'v', 'd', 22 * K), J: sym(el, COLOR.b, 'J', '', 22 * K), i: sym(el, COLOR.b, 'i', '', 22 * K) };
  for (const key of ['E', 'v', 'J']) S.LB[key].setAttribute('font-weight', 700);
  S.count = el('text', { 'font-size': 15 * K, fill: INK, 'text-anchor': 'middle' });
  build(); seed(); draw();
});

// 도선 몸통. 굵기 D는 √A에 비례한다.
function build() {
  const { el, xl, xr, xc, yc } = S, g = S.wire, D = dia();
  g.replaceChildren(); S.front.replaceChildren();
  const rx = Math.max(4, 0.18 * D);
  el('rect', { x: xl - 40, y: yc - D / 2, width: 40, height: D, fill: 'url(#cuEnd26)' }, g);
  el('rect', { x: xr, y: yc - D / 2, width: 40, height: D, fill: 'url(#cuEnd26)' }, g);
  el('rect', { x: xl, y: yc - D / 2, width: xr - xl, height: D, fill: 'url(#cu26)', stroke: '#9a5a2c', 'stroke-width': 1.5 }, g);
  el('ellipse', { cx: xl, cy: yc, rx, ry: D / 2, fill: '#f3d6bd', stroke: '#9a5a2c', 'stroke-width': 1.5 }, g);
  el('ellipse', { cx: xc, cy: yc, rx, ry: D / 2, fill: '#F0E442', 'fill-opacity': 0.45, stroke: '#000000', 'stroke-width': 1.5 }, S.front);
  el('path', { d: `M${xr},${yc - D / 2} A${rx},${D / 2} 0 0 1 ${xr},${yc + D / 2}`, fill: 'none', stroke: '#9a5a2c', 'stroke-width': 1.5 }, S.front);
  // 단면 이름
  const t = sym(el, INK, 'A', '', 20 * S.K, S.front);
  S.k.set(t, { x: xc + rx + 14, y: yc - D / 2 - 8 });
}
function dia() { return S.Dmax * Math.sqrt(Number($('A').value) / 10); }

// 알갱이를 새로 뿌린다. 수는 그림 넓이에 비례한다.
function seed() {
  const D = dia(), n = Math.max(6, Math.round((S.xr - S.xl) * D / 700));
  rnd = mulberry(7); net = 0; P = [];
  for (let i = 0; i < n; i++) {
    const a = rnd() * 2 * Math.PI;
    P.push({ x: S.xl + rnd() * (S.xr - S.xl), y: S.yc + (rnd() - 0.5) * (D - 12), vx: U_TH * Math.cos(a), vy: U_TH * Math.sin(a), t: -Math.log(1 - rnd()) * TAU });
  }
}

function step(dt) {
  if (!S) return;
  const D = dia(), r = 5, lo = S.yc - D / 2 + r, hi = S.yc + D / 2 - r, W = S.xr - S.xl;
  const drift = sgn() * 0.6 * U_TH * vd() / (VD_MAX * 1e-5);
  for (const p of P) {
    p.t -= dt;
    if (p.t <= 0) { const a = rnd() * 2 * Math.PI; p.vx = U_TH * Math.cos(a); p.vy = U_TH * Math.sin(a); p.t = -Math.log(1 - rnd()) * TAU; }
    const x0 = p.x;
    p.x += (p.vx + drift) * dt; p.y += p.vy * dt;
    if (p.y < lo) { p.y = 2 * lo - p.y; p.vy = -p.vy; } else if (p.y > hi) { p.y = 2 * hi - p.y; p.vy = -p.vy; }
    if (x0 < S.xc && p.x >= S.xc) net += sgn(); else if (x0 >= S.xc && p.x < S.xc) net -= sgn();
    if (p.x > S.xr) p.x -= W; else if (p.x < S.xl) p.x += W;
  }
}

function draw() {
  if (!S) return;
  const { el, xl, xr, xc, yc, K } = S, D = dia(), on = $('field').checked, s = sgn();
  S.dots.replaceChildren();
  for (const p of P) chargeDot(el, S.dots, p.x, p.y, s, 5);
  // 화살표. E는 위 왼쪽, v_d는 아래 왼쪽, J는 아래 단면, i는 오른쪽 끝 도선 위.
  const ya = yc - D / 2 - 30 * K, yb = yc + D / 2 + 30 * K, xa = xl + (xc - xl) * 0.35, len = 200 * K * Number($('vd').value) / VD_MAX;
  S.AR.E.set(xa - 60 * K, ya, xa + 60 * K, ya);
  S.AR.v.set(xa, yb, xa + s * len, yb);
  S.AR.J.set(xc - len / 2, yb, xc + len / 2, yb);
  S.AR.i.set(xr - 10 * K, ya, xr + 60 * K, ya);   // 전류 화살표는 운반자 부호와 상관없이 E 방향
  for (const k of ['E', 'v', 'J', 'i']) { S.AR[k].g.style.display = on && (k === 'E' || len >= 1) ? '' : 'none'; }
  const showE = on, showV = on && len >= 1;
  S.LB.E.style.display = showE ? '' : 'none';
  for (const k of ['v', 'J', 'i']) S.LB[k].style.display = showV ? '' : 'none';
  S.k.set(S.LB.E, { x: xa + 60 * K + 18 * K, y: ya + 7 * K });
  // v_d 이름은 화살표 머리 바깥, J 이름은 화살표 오른쪽 끝 바깥
  S.k.set(S.LB.v, { x: xa + s * (len + 20 * K), y: yb + 7 * K });
  S.k.set(S.LB.J, { x: xc + len / 2 + 16 * K, y: yb + 7 * K });
  S.k.set(S.LB.i, { x: xr + 25 * K, y: ya - 16 * K });
  // 단면을 지난 알짜 전하
  S.k.set(S.count, { x: xc, y: yc - D / 2 - 40 * K });
  S.count.innerHTML = `단면을 지난 알짜 전하 ${net > 0 ? '+' : net < 0 ? '−' : ''}${Math.abs(net)}<tspan font-style="italic" font-family="Times New Roman, serif">e</tspan>`;
  readout();
}

function readout() {
  const J = currentDensity(N_CU, vd()), i = current(J, A());
  $('Jval').innerHTML = tex(`\\textcolor{#840025}{J = ${sig(J)}\\ \\mathrm{A/m^2}}`);
  $('ival').innerHTML = tex(`i = ${sig(i)}\\ \\mathrm{A}`);
  $('vval').innerHTML = tex(`v_d = ${sig(vd())}\\ \\mathrm{m/s}`);
  $('vdval').innerHTML = tex(`${sig(Number($('vd').value) * 1e-5)}\\ \\mathrm{m/s}`);
  $('Aval').innerHTML = tex(`${sig(Number($('A').value))}\\ \\mathrm{mm^2}`);
}

clock({ step(dt) { step(dt); draw(); return true; }, reset() { seed(); draw(); } });
$('A').addEventListener('input', () => { if (S) { build(); seed(); draw(); } });
$('carrier').addEventListener('change', () => { net = 0; draw(); });
$('field').addEventListener('change', () => { net = 0; draw(); });
$('vd').addEventListener('input', () => { net = 0; draw(); });
readout();
