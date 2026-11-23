// 15장 "단순 조화 운동" 시뮬레이션(공용 틀 core/simshell.js). 마찰 없는 바닥 위에서 벽에 매인 코일 용수철 끝의 블록이 x = 0을 가운데로 진동한다(교재 그림 15.1.7).
// 왼쪽 장면은 벽, 용수철, 블록과 v(파랑)·a(분홍) 화살표, 오른쪽은 같은 시간축의 x-t, v-t, a-t 그래프다.
// 변위·속도·가속도는 x = x_m cos(ωt + φ), v = −ωx_m sin(ωt + φ), a = −ω²x (15.1.3, 15.1.6, 15.1.8)로 바로 계산한다(오차 없음).
// ω = √(k/m) (15.1.12), 주기 T = 2π√(m/k) (15.1.13). x-t 칸에 ±x_m 점선을, 세 칸 모두에 t = T 자리 세로 점선을 긋는다.
// 블록을 끌어 놓으면 그 자리가 처음 변위가 되고(x_m은 그 거리, φ는 0이나 π) 놓는 순간 재생한다. 장면에는 ±x_m 자리를 점선 블록으로 남긴다.
// 감쇠 상수 b(처음 0)를 키우면 블록에 막대로 달린 날개가 액체 통에 잠기고(교재 그림 15.5.1) 감쇠력 −bv (15.5.1)를 받는다.
// 이때 운동은 x = x_m e^(−bt/2m) cos(ω′t + φ), ω′ = √(k/m − b²/4m²) (15.5.4, 15.5.5)이고 x-t 칸의 점선은 ±x_m e^(−bt/2m)가 된다.
// 값을 바꾸면 t = 0부터 다시 한다(재생 중이면 이어서 재생). x 축은 ±0.2 m로 두고 v, a 축은 6 s 동안 지나는 값을 담는 1·2·5 끝값이다.
// v, a 화살표는 각 축 구간 끝값이 가장 긴 화살표 AV다. 블록 한 변은 질량의 세제곱근에 비례하고 장면 높이에 맞춰 배율 K로 함께 키운다.
import { spring, omegaOf } from './oscillation.js';
import { sym, panels, draggable } from './draw.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, stepOf, minus, qty } from '../../core/simshell.js';

const T_END = 6, X_MAX = 0.2, N_COIL = 12;
const PHI = ['-\\pi', '-\\tfrac{3}{4}\\pi', '-\\tfrac{1}{2}\\pi', '-\\tfrac{1}{4}\\pi', '0', '\\tfrac{1}{4}\\pi', '\\tfrac{1}{2}\\pi', '\\tfrac{3}{4}\\pi', '\\pi'];
const $ = id => document.getElementById(id);
const par = () => ({ xm: +$('xm').value, phi: +$('phi').value * Math.PI / 4, k: +$('k').value, m: +$('m').value, b: +$('b').value });
const at = (p, u) => spring(p.xm, p.k, p.m, p.phi, p.b, u);
const period = p => 2 * Math.PI / omegaOf(p.k, p.m, p.b);
let t = 0, S = null, G = null, GK = null;
const R = { x: [-X_MAX, X_MAX], v: [-1, 1], a: [-1, 1] };
const side = m => (34 + 12 * Math.cbrt(m)) * S.K;   // 블록 한 변(px). 배율 1에서 0.5 kg 43 px, 2 kg 49 px

stage($('scene'), k => {
  const { el, w, h } = k;
  // 아래부터 액체 통 띠(TH), 눈금 띠(RB), 바닥(GY). 가장 큰 블록이 +0.2 m에 있어도 오른쪽이 남고
  // −0.2 m에 있을 때 용수철이 평형 길이의 0.45배까지 줄도록 평형 길이 Ln과 축척 SC(px/m)를 정한다.
  const K = Math.max(1, Math.min(1.8, h / 240, w / 320)), TH = 46 * K, RB = 42 * K, GY = h - 6 - TH - RB, WALL = 24 * K;
  const big = (34 + 12 * Math.cbrt(2)) * K, Ln = (w - 10 - WALL - big / 2 - 58 * K) / 1.55, SC = 0.55 * Ln / X_MAX, X0 = WALL + big / 2 + Ln;
  el('defs').innerHTML = `
    <linearGradient id="shm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eef9"/><stop offset="1" stop-color="#f7fafd"/></linearGradient>
    <linearGradient id="shm-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d3dae2"/><stop offset="0.45" stop-color="#a9b5c2"/><stop offset="1" stop-color="#7a8795"/></linearGradient>
    <linearGradient id="shm-liquid" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fcbe6" stop-opacity="0.85"/><stop offset="1" stop-color="#5b9bc7" stop-opacity="0.9"/></linearGradient>
    <pattern id="shm-hatch" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#d8cfbf"/><line x1="0" y1="0" x2="0" y2="9" stroke="#a39578" stroke-width="3"/></pattern>`;
  el('rect', { x: 0, y: 0, width: w, height: GY, fill: 'url(#shm-sky)' });
  el('rect', { x: 0, y: GY, width: w, height: h - GY, fill: '#ece4d6' });
  const wallTop = GY - 2.6 * big;
  el('rect', { x: 0, y: wallTop, width: WALL, height: h - wallTop, fill: 'url(#shm-hatch)' });
  el('line', { x1: WALL, y1: wallTop, x2: WALL, y2: h, stroke: '#7d6a4f', 'stroke-width': 2 });
  el('line', { x1: WALL, y1: GY, x2: w, y2: GY, stroke: '#7d6a4f', 'stroke-width': 2.5 });
  const fl = el('text', { x: WALL + 8, y: GY + 18 * K, 'font-size': 12 * Math.sqrt(K), fill: '#6b5d47' });   // 바닥 이름은 눈금 띠 왼쪽 끝에 두 줄로 쓴다
  fl.innerHTML = `<tspan x="${WALL + 8}">마찰 없는</tspan><tspan x="${WALL + 8}" dy="1.25em">바닥</tspan>`;
  // 눈금. 0.1 m 간격 숫자(좁으면 한 칸 걸러)와 오른쪽 끝의 x (m)
  const st = stepOf(-X_MAX, X_MAX), every = st * SC < 36 * Math.sqrt(K) ? 2 : 1;
  for (let i = 0, u = -X_MAX; u <= X_MAX + 1e-9; i++, u += st) {
    const X = X0 + SC * u;
    el('line', { x1: X, y1: GY, x2: X, y2: GY + 7 * K, stroke: '#7d6a4f', 'stroke-width': 1.5 });
    if (i % every === 0) el('text', { x: X, y: GY + 21 * K, 'text-anchor': 'middle', 'font-size': 13 * Math.sqrt(K), fill: Math.abs(u) < 1e-9 ? COLOR.ink : '#4a3f30', 'font-weight': Math.abs(u) < 1e-9 ? 700 : 400 }).textContent = minus(Math.round(u * 100) / 100);
  }
  el('text', { x: w - 10, y: GY + 21 * K, 'text-anchor': 'end', 'font-size': 15 * Math.sqrt(K) }).innerHTML = qty('x', 'm');
  S = { k, el, set: k.set, K, w, h, GY, TH, RB, WALL, SC, X0,
    ghosts: el('g'), marks: el('g'), trough: el('g'), rod: el('g'),
    back: el('path', { fill: 'none', stroke: '#9aa3ad', 'stroke-width': 1.4 + 0.7 * K, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    front: el('path', { fill: 'none', stroke: '#3c4550', 'stroke-width': 1.6 + 0.8 * K, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    block: el('g', { class: 'block' }),
    AR: { v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 15 * K, hw: 18 * K }), a: bigArrow(k, COLOR.acc, { bw: 6 * K, hl: 15 * K, hw: 18 * K }) },
    LB: { v: k.label('vel', 'v'), a: k.label('acc', 'a') } };
  for (const l of Object.values(S.LB)) l.setAttribute('font-size', 20 * K);
  S.kl = sym(k, '#3c4550', 'k', '', 18 * K);
  // 블록을 끌면 그 자리를 처음 변위로 삼는다(0.01 m 단위). 잡은 곳과 블록 가운데의 차이를 지켜 블록이 손끝으로 튀지 않게 한다.
  let off = 0;
  draggable(k, S.block, {
    down(p) { ck.stop(); t = 0; draw(); off = p.x - (S.X0 + S.SC * at(par(), 0).x); },
    move(p) {
      let x0 = Math.round((p.x - off - S.X0) / S.SC * 100) / 100;
      x0 = Math.max(-X_MAX, Math.min(X_MAX, x0));
      if (Math.abs(x0) < 0.02) x0 = x0 < 0 ? -0.02 : 0.02;
      const q = x0 < 0 ? 4 : 0;
      if (Math.abs(x0) !== +$('xm').value || q !== +$('phi').value) { $('xm').value = Math.abs(x0); $('phi').value = q; changed(); }
    },
    up() { ck.start(); },
  });
  drawStatic(); draw();
});
stage($('graphs'), k => {
  const over = k.el('g');
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'x', name: qty('x', 'm'), color: COLOR.c },
    { key: 'v', name: qty('v', 'm/s'), color: COLOR.vel },
    { key: 'a', name: qty('a', 'm/s²'), color: COLOR.acc },
  ] });
  GK = { el: k.el, w: k.w, h: k.h, over };
  for (const key in R) G.range(key, ...R[key]);
  overlay(); draw();
});

// 6 s 동안 v, a가 지나는 값으로 축을 정한다.
function setRanges() {
  const p = par();
  let vm = 0, am = 0;
  for (let i = 0; i <= 600; i++) { const q = at(p, T_END * i / 600); vm = Math.max(vm, Math.abs(q.v)); am = Math.max(am, Math.abs(q.a)); }
  R.v = span(-vm, vm, 0.01); R.a = span(-am, am, 0.01);
  if (G) { G.range('v', ...R.v); G.range('a', ...R.a); }
}

// 그래프 위 점선. x-t 칸의 ±x_m e^(−bt/2m)(b = 0이면 ±x_m)와 t = T 세로선.
function overlay() {
  if (!GK) return;
  const p = par(), P = panels({ w: GK.w, h: GK.h, n: 3, tEnd: T_END }), e = GK.el, o = GK.over;
  o.replaceChildren();
  for (const sg of [1, -1]) {
    const pts = [];
    for (let i = 0; i <= 120; i++) { const u = T_END * i / 120; pts.push(`${P.gx(u).toFixed(1)},${P.gy(0, ...R.x, sg * at(p, u).env).toFixed(1)}`); }
    e('polyline', { points: pts.join(' '), fill: 'none', stroke: COLOR.c, 'stroke-opacity': 0.55, 'stroke-width': 1.5, 'stroke-dasharray': '6 5' }, o);
  }
  const T = period(p);
  if (T <= T_END) {
    const X = P.gx(T);
    e('line', { x1: X, y1: P.top, x2: X, y2: P.bottom, stroke: '#9a9a9a', 'stroke-dasharray': '2 5', 'stroke-width': 1.5 }, o);
    e('text', { x: X + 5, y: 16, 'font-size': 16 }, o).innerHTML = qty('T');
  }
}

// 바뀔 때만 다시 그리는 것들. 블록, ±x_m 점선 블록과 이름, 액체 통.
function drawStatic() {
  if (!S) return;
  const p = par(), s = side(p.m), { el, K, GY, RB, TH, SC, X0 } = S;
  const b = S.block;
  b.replaceChildren();
  el('rect', { x: 0, y: 0, width: s, height: s, rx: 3 * K, fill: 'url(#shm-steel)', stroke: '#4d5864', 'stroke-width': 2 }, b);
  el('rect', { x: 4 * K, y: 4 * K, width: s - 8 * K, height: s * 0.18, rx: 2 * K, fill: '#ffffff', opacity: 0.35 }, b);
  el('rect', { x: -4 * K, y: s / 2 - 7 * K, width: 5 * K, height: 14 * K, rx: 1.5 * K, fill: '#5b6672' }, b);   // 용수철을 거는 판
  el('text', { x: s / 2, y: s * 0.62, 'text-anchor': 'middle', 'font-size': 14 * K, 'font-weight': 700, fill: '#1f2a36',
    stroke: '#e3e8ee', 'stroke-width': 3, 'paint-order': 'stroke' }, b).textContent = `${fmt(p.m)} kg`;
  S.ghosts.replaceChildren(); S.marks.replaceChildren();
  for (const sg of [-1, 1]) {
    const X = X0 + sg * SC * p.xm;
    el('rect', { x: X - s / 2, y: GY - s, width: s, height: s, rx: 3 * K, fill: 'none', stroke: COLOR.c, 'stroke-opacity': 0.55, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, S.ghosts);
    el('path', { d: `M${X},${GY + 1} l${-5 * K},${9 * K} h${10 * K} z`, fill: COLOR.c }, S.marks);
    const lab = sym(S.k, COLOR.c, sg < 0 ? '−x' : '+x', 'm', 16 * Math.sqrt(K));
    S.set(lab, { x: X + sg * 4 * K, y: GY + 37 * K });
    lab.setAttribute('text-anchor', sg < 0 ? 'end' : 'start');
    S.marks.appendChild(lab);
  }
  S.trough.replaceChildren();
  if (p.b > 0) {
    const x1 = X0 - SC * X_MAX - 34 * K, x2 = X0 + SC * X_MAX + 34 * K, y1 = GY + RB + 2, y2 = S.h - 6;
    el('rect', { x: x1, y: y1 + 7 * K, width: x2 - x1, height: y2 - y1 - 7 * K, fill: 'url(#shm-liquid)' }, S.trough);
    el('path', { d: `M${x1},${y1} V${y2} H${x2} V${y1}`, fill: 'none', stroke: '#5f7383', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, S.trough);
    el('text', { x: x2 + 8 * K, y: y2 - 8, 'font-size': 12 * Math.sqrt(K), fill: '#3f5a6e' }, S.trough).textContent = '액체';
  }
}

// 코일 용수철. 축이 x 방향인 나선을 조금 비스듬히 본 모습이다. 앞쪽 반 바퀴는 진하게, 뒤쪽 반 바퀴는 연하게 그린다.
function coil(x1, x2, yc, r) {
  const K = S.K, lead = 7 * K, a = x1 + lead, e = x2 - lead, tilt = r * 0.42, p = (e - a) / (2 * Math.PI * N_COIL);
  const pt = th => `${(a + p * th + tilt * Math.sin(th)).toFixed(1)},${(yc - r * Math.cos(th)).toFixed(1)}`;
  let front = `M${x1.toFixed(1)},${yc.toFixed(1)} L${pt(0)}`, back = '';
  for (let j = 0; j < N_COIL; j++) {
    const half = (from, to) => { let d = `M${pt(from)}`; for (let i = 1; i <= 10; i++) d += ` L${pt(from + (to - from) * i / 10)}`; return d; };
    front += ' ' + half(2 * Math.PI * j, 2 * Math.PI * j + Math.PI);
    back += ' ' + half(2 * Math.PI * j + Math.PI, 2 * Math.PI * (j + 1));
  }
  front += ` M${pt(2 * Math.PI * N_COIL)} L${x2.toFixed(1)},${yc.toFixed(1)}`;
  S.front.setAttribute('d', front); S.back.setAttribute('d', back);
}

function draw() {
  if (!S || !G) return;
  const p = par(), q = at(p, t), { set, K, GY, RB, TH } = S, s = side(p.m), X = S.X0 + S.SC * q.x, top = GY - s;
  set(S.block, { transform: `translate(${(X - s / 2).toFixed(1)},${top.toFixed(1)})` });
  coil(S.WALL, X - s / 2 - 4 * K, GY - s / 2, 0.27 * s);
  set(S.kl, { x: S.WALL + 22 * K, y: GY - s / 2 - 0.27 * s - 10 * K });
  // 날개와 막대(감쇠 상수가 0보다 클 때만)
  S.rod.replaceChildren();
  if (p.b > 0) {
    const y1 = GY + RB + 2 + 7 * K;
    S.el('line', { x1: X, y1: GY - s * 0.25, x2: X, y2: y1 + 0.2 * TH, stroke: '#4a525b', 'stroke-width': 2.5 }, S.rod);
    S.el('rect', { x: X - 3 * K, y: y1 + 0.2 * TH, width: 6 * K, height: 0.5 * TH, rx: 1.5, fill: '#56606b', stroke: '#2f363d' }, S.rod);
  }
  const AV = 90 * K, big = r => Math.max(-r[0], r[1]), len = { v: AV * q.v / big(R.v), a: AV * q.a / big(R.a) };
  const row = { v: top - 18 * K, a: top - 42 * K };
  for (const key of ['v', 'a']) {
    S.AR[key].set(X, row[key], X + len[key], row[key]);
    set(S.LB[key], { x: X + len[key] + (len[key] >= 0 ? 20 : -20) * K, y: row[key] + 7 * K });
    S.LB[key].style.display = Math.abs(len[key]) < 1 ? 'none' : '';
  }
  const n = Math.max(1, Math.ceil(t * 100)), xs = [], vs = [], as = [];
  for (let i = 0; i <= n; i++) { const u = t * i / n, r = at(p, u); xs.push([u, r.x]); vs.push([u, r.v]); as.push([u, r.a]); }
  G.draw({ x: xs, v: vs, a: as }, t);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('xmval').innerHTML = tex(`${fmt(p.xm, 2)}\\ \\mathrm{m}`);
  $('phival').innerHTML = tex(`${PHI[+$('phi').value + 4]}${+$('phi').value ? '\\ \\mathrm{rad}' : ''}`);
  $('kval').innerHTML = tex(`${fmt(p.k, 0)}\\ \\mathrm{N/m}`);
  $('mval').innerHTML = tex(`${fmt(p.m)}\\ \\mathrm{kg}`);
  $('bval').innerHTML = tex(`${fmt(p.b, 2)}\\ \\mathrm{kg/s}`);
  $('xval').innerHTML = tex(`\\textcolor{#840025}{x = ${fmt(q.x, 3)}\\ \\mathrm{m}}`);
  $('Tval').innerHTML = tex(`T = ${p.b > 0 ? "2\\pi/\\omega'" : '2\\pi\\sqrt{m/k}'} = ${fmt(period(p), 2)}\\ \\mathrm{s}`);
}

function changed() { t = 0; setRanges(); overlay(); drawStatic(); draw(); }
const ck = clock({
  step(dt) {
    t = Math.min(T_END, t + dt);
    if (T_END - t < 1e-9) t = T_END;
    draw();
    return t < T_END;
  },
  reset() { t = 0; draw(); },
  ended: () => t >= T_END,
});
for (const id of ['xm', 'phi', 'k', 'm', 'b']) $(id).addEventListener('input', changed);
setRanges(); overlay(); drawStatic(); draw();
