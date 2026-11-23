// 17장 "도플러 효과" 시뮬레이션(공용 틀 core/simshell.js). 위에서 본 곧은 길 위에 사이렌을 울리는 구급차(음원 S)와 자동차(검출기 D)가 있다.
// 둘은 한 직선(x축) 위에서 움직이고 S는 늘 D의 왼쪽에 있다. 속도는 오른쪽이 +이고 공기(땅)를 기준으로 잰다.
// 사이렌은 f = 100 Hz로 울리고 소리는 v = 343 m/s로 퍼진다. 장면은 한 주기마다 낸 파면을 그 순간 S가 있던 자리를 중심으로 하는 원으로 그린다.
// 그래서 원 사이 간격이 그쪽으로 가는 파의 파장이다. 차 길이, 파장, 이동 거리는 모두 같은 축척이다.
// D가 듣는 진동수는 (17.7.1) f′ = f(v ± v_D)/(v ± v_S)이고 상대 쪽으로 다가가면 진동수가 오르는 부호를 고른다. 읽기 카드의 식은 지금 고른 부호로 바뀐다.
// D 쪽으로 가는 파의 파장 λ′ = (v ∓ v_S)/f는 S의 운동으로만 바뀐다. 파면이 D를 지날 때마다 D 둘레가 빨갛게 깜박인다.
// 오른쪽은 같은 시간축(0–0.5 s)의 f′-t, λ′-t 그래프이고 f와 λ = v/f 높이에 점선을 긋는다.
// 처음 장면은 S가 지금 속도로 오래 달려 온 모습이다. 재생 중에 속도를 바꾸면 그 뒤에 내는 파면부터 달라진다.
// f′과 λ′은 지금 D에 닿는 파면을 S가 낸 시각을 찾아 그때의 S 속도와 지금의 D 속도로 계산한다(sound.js).
// 속도는 slider나 차 위 화살표 끝 손잡이를 끌어 1 m/s씩 바꾼다. 차를 끌면 처음 자리가 바뀌고 처음으로 돌아간다.
// 처음 자리는 차와 속도 화살표 끝 손잡이가 장면 안에 들게 맞춘다.
// 두 차 사이가 1 m가 되거나 차나 속도 화살표가 장면 끝에 닿으면 멈춘다. 배속 0.02×–0.2×로 느리게 보여 준다. 물체·글자는 장면 높이에 맞춰 함께 키운다(배율 K).
import { V_SOUND, detect } from './sound.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow } from '../../core/simshell.js';

const F = 100, V = V_SOUND, LAM = V / F, T_END = 0.5, TICK = 0.1, HALF = 24, U_MAX = 50, A_M = 6;   // 장면은 x = ±HALF(m), A_M은 50 m/s 화살표 길이(m)
const LS = 5.6, WS = 2.2, LD = 4.4, WD = 1.8, GAP = 1;   // 구급차와 자동차의 길이·폭(m), 멈추는 간격(m)
const R_RANGE = { fp: [50, 150], lam: [2.5, 4.5] };
const $ = id => document.getElementById(id);
const uOf = who => Number($(who === 'S' ? 'vS' : 'vD').value);
const start = { S: -11, D: 11 };
let t = 0, seg = { S: [], D: [] }, hist = [], stopped = false;
let S = null, G = null;

// 구간마다 속도가 일정한 운동. seg = [{ t0, x0, u }]이고 첫 구간은 과거로도 이어진다.
const segAt = (who, tt) => { let s = seg[who][0]; for (const q of seg[who]) if (q.t0 <= tt) s = q; return s; };
const pos = (who, tt) => { const s = segAt(who, tt); return s.x0 + s.u * (tt - s.t0); };
const body = who => ({ x: tt => pos(who, tt), u: tt => segAt(who, tt).u });
const gap = tt => pos('D', tt) - pos('S', tt) - (LS + LD) / 2;
// 속도 화살표 끝 손잡이의 반지름(m). 장면을 그린 뒤에는 그린 크기(9K px와 테두리)를 쓴다.
const gripM = () => (S ? (9 * S.K + 1.5) / S.PX : 0.8);
// 두 차가 GAP보다 가깝지 않고 차와 속도 화살표 끝 손잡이가 장면 안에 있는가
const inside = (who, tt) => {
  const x = pos(who, tt), u = segAt(who, tt).u, tip = x + A_M * u / U_MAX;
  return Math.abs(x) + (who === 'S' ? LS : LD) / 2 <= HALF + 1e-9 && Math.abs(tip) + gripM() <= HALF + 1e-9;
};
// 처음 자리를 차와 속도 화살표 끝 손잡이가 장면 안에 들고 두 차 사이가 끌 때와 같은 간격 이상이 되게 맞춘다.
function fit() {
  const room = (LS + LD) / 2 + GAP + 2, lim = {};
  for (const who of ['S', 'D']) {
    const a = A_M * uOf(who) / U_MAX, half = (who === 'S' ? LS : LD) / 2, g = gripM();
    lim[who] = [-HALF + Math.max(half, g - a), HALF - Math.max(half, g + a)];
    start[who] = Math.max(lim[who][0], Math.min(lim[who][1], start[who]));
  }
  if (start.D - start.S < room) { start.D = Math.min(lim.D[1], start.S + room); start.S = start.D - room; }
}
const ok = tt => gap(tt) >= GAP && inside('S', tt) && inside('D', tt);
const sample = tt => ({ t: tt, ...detect(tt, body('S'), body('D'), F, V) });
const sub = (q, s) => `${q}<tspan dy="0.3em" font-size="0.7em">${s}</tspan>`;
const gsub = (q, s) => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">${q}</tspan>${s}`;

stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240)), PX = w / (2 * HALF), RW = 4.4 * PX, RY = Math.max(0.6 * h, 150 + RW / 2 + 40 * K);
  el('defs').innerHTML = `
    <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe3bf"/><stop offset="1" stop-color="#b9d6a3"/></linearGradient>
    <linearGradient id="asph" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5d6268"/><stop offset="0.5" stop-color="#6b7076"/><stop offset="1" stop-color="#5a5f65"/></linearGradient>
    <linearGradient id="carblue" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3f86c6"/><stop offset="0.5" stop-color="#2f6fae"/><stop offset="1" stop-color="#245a8f"/></linearGradient>
    <linearGradient id="white" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.5" stop-color="#f3f5f7"/><stop offset="1" stop-color="#dfe3e7"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#grass)' });
  // 풀밭의 작은 풀 포기(고정 무늬)
  for (let i = 0; i < 46; i++) {
    const gx = ((i * 0.6180339) % 1) * w, gy = ((i * 0.4142136 + 0.13) % 1) * h;
    if (Math.abs(gy - RY) < RW / 2 + 10) continue;
    el('path', { d: `M${gx - 4},${gy} q4,-9 4,0 q2,-8 5,-1`, fill: 'none', stroke: '#93b97a', 'stroke-width': 1.4 });
  }
  el('rect', { x: 0, y: RY - RW / 2 - 3, width: w, height: RW + 6, fill: '#c9c4b8' });
  el('rect', { x: 0, y: RY - RW / 2, width: w, height: RW, fill: 'url(#asph)' });
  for (const s of [-1, 1]) el('line', { x1: 0, y1: RY + s * (RW / 2 - 4), x2: w, y2: RY + s * (RW / 2 - 4), stroke: '#f2f2f2', 'stroke-width': 2 });
  const rings = el('g'), lamG = el('g');
  const pulse = el('circle', { r: (LD / 2 + 1.2) * PX, fill: 'none', stroke: COLOR.c, 'stroke-width': 3.5 });
  const cars = { S: el('g', { style: 'cursor: grab' }), D: el('g', { style: 'cursor: grab' }) };
  drawAmbulance(el, cars.S, LS * PX, WS * PX);
  drawCar(el, cars.D, LD * PX, WD * PX);
  // λ′ 표시(D 바로 앞 두 파면 사이). 길 위쪽 가장자리 바로 위에 둔다.
  const lamY = RY - RW / 2 - 12 * K, lamLine = el('line', { y1: lamY, y2: lamY, stroke: COLOR.water, 'stroke-width': 2.5 }, lamG);
  const lamEnds = [0, 1].map(() => el('line', { y1: lamY - 7 * K, y2: lamY + 7 * K, stroke: COLOR.water, 'stroke-width': 2.5 }, lamG));
  const lamLab = el('text', { y: lamY - 10 * K, 'text-anchor': 'middle', 'font-size': 20 * K, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'font-weight': 700, fill: COLOR.water, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, lamG);
  lamLab.textContent = 'λ′';
  // 차 이름(길 아래)과 속도 화살표(길 위)
  const names = {}, AR = {}, LB = {}, grips = {};
  const arY = lamY - 44 * K;
  for (const who of ['S', 'D']) {
    names[who] = el('text', { y: RY + RW / 2 + 30 * K, 'text-anchor': 'middle', 'font-size': 22 * K, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'font-weight': 700, fill: COLOR.ink });
    names[who].textContent = who;
    AR[who] = bigArrow(k, COLOR.vel, { bw: 7 * K, hl: 15 * K, hw: 18 * K });
    LB[who] = k.label('vel', ''); LB[who].innerHTML = sub('v', who); LB[who].setAttribute('font-size', 20 * K);
    LB[who].setAttribute('stroke', '#ffffff'); LB[who].setAttribute('stroke-width', 4); LB[who].setAttribute('paint-order', 'stroke');
    grips[who] = el('circle', { r: 9 * K, fill: '#ffffff', 'fill-opacity': 0.4, stroke: COLOR.vel, 'stroke-width': 3, style: 'cursor: ew-resize' });
    grips[who].addEventListener('pointerdown', ev => { ev.preventDefault(); $('scene').setPointerCapture(ev.pointerId); drag = { who, kind: 'u' }; });
    cars[who].addEventListener('pointerdown', ev => {
      ev.preventDefault(); $('scene').setPointerCapture(ev.pointerId);
      ck.stop(); drag = { who, kind: 'x', dx: (k.toSvg(ev).x - S.gx(pos(who, t))) / PX };
    });
  }
  S = { el, set, toSvg: k.toSvg, K, PX, RY, RW, w, h, gx: x => w / 2 + x * PX, rings, pulse, cars, lamLine, lamEnds, lamLab, lamY, names, AR, LB, grips, arY, A: A_M * PX };
  draw();
});

// 구급차(위에서 본 모습). (0, 0)이 차 가운데이고 앞이 +x다. 지붕 가운데 경광등이 사이렌(음원 S)의 자리다.
function drawAmbulance(el, g, L, W) {
  el('rect', { x: -L / 2 + 2, y: -W / 2 + 3, width: L, height: W, rx: 0.14 * W, fill: '#00000026' }, g);
  el('rect', { x: -L / 2, y: -W / 2, width: L, height: W, rx: 0.14 * W, fill: 'url(#white)', stroke: '#8f989f', 'stroke-width': 1.2 }, g);
  el('path', { d: `M${0.3 * L},${-0.42 * W} L${0.4 * L},${-0.36 * W} L${0.4 * L},${0.36 * W} L${0.3 * L},${0.42 * W} Z`, fill: '#2f3e4c' }, g);
  for (const s of [-1, 1]) {
    el('rect', { x: -0.48 * L, y: s * 0.44 * W - 0.06 * W, width: 0.74 * L, height: 0.12 * W, fill: '#d62828' }, g);
    el('rect', { x: 0.28 * L, y: s * 0.5 * W - (s < 0 ? 0.12 * W : 0), width: 0.06 * L, height: 0.12 * W, rx: 1, fill: '#4a535b' }, g);
  }
  el('rect', { x: -0.36 * L, y: -0.07 * W, width: 0.24 * L, height: 0.14 * W, fill: '#d62828' }, g);
  el('rect', { x: -0.31 * L, y: -0.24 * W, width: 0.14 * L, height: 0.48 * W, fill: '#d62828' }, g);
  g.lights = [-1, 1].map(s => el('rect', { x: -0.05 * L, y: s < 0 ? -0.36 * W : 0, width: 0.1 * L, height: 0.36 * W, rx: 2, fill: s < 0 ? '#e63946' : '#3a7bd5' }, g));
}
// 자동차(위에서 본 모습). (0, 0)이 차 가운데이고 앞이 +x다.
function drawCar(el, g, L, W) {
  el('rect', { x: -L / 2 + 2, y: -W / 2 + 3, width: L, height: W, rx: 0.3 * W, fill: '#00000026' }, g);
  el('rect', { x: -L / 2, y: -W / 2, width: L, height: W, rx: 0.3 * W, fill: 'url(#carblue)', stroke: '#1d4a75', 'stroke-width': 1.2 }, g);
  el('path', { d: `M${0.08 * L},${-0.4 * W} L${0.22 * L},${-0.34 * W} L${0.22 * L},${0.34 * W} L${0.08 * L},${0.4 * W} Z`, fill: '#22313f' }, g);
  el('path', { d: `M${-0.3 * L},${-0.36 * W} L${-0.22 * L},${-0.4 * W} L${-0.22 * L},${0.4 * W} L${-0.3 * L},${0.36 * W} Z`, fill: '#22313f' }, g);
  el('rect', { x: -0.22 * L, y: -0.4 * W, width: 0.3 * L, height: 0.8 * W, rx: 0.1 * W, fill: '#3a7fc0' }, g);
  for (const s of [-1, 1]) el('rect', { x: 0.06 * L, y: s * 0.5 * W - (s < 0 ? 0.12 * W : 0), width: 0.06 * L, height: 0.12 * W, rx: 1, fill: '#1d4a75' }, g);
}

// 끌기. 손잡이는 속도(1 m/s 단위), 차는 처음 자리를 바꾼다.
let drag = null;
$('scene').addEventListener('pointermove', ev => {
  if (!drag || !S) return;
  const X = S.toSvg(ev).x, who = drag.who;
  if (drag.kind === 'u') {
    const u = Math.max(-U_MAX, Math.min(U_MAX, Math.round((X - S.gx(pos(who, t))) / S.A * U_MAX))), id = who === 'S' ? 'vS' : 'vD';
    if (u !== uOf(who)) { $(id).value = u; $(id).dispatchEvent(new Event('input')); }
  } else {
    const x = (X - S.w / 2) / S.PX - drag.dx, room = (LS + LD) / 2 + GAP + 2;
    start[who] = who === 'S' ? Math.max(-HALF + LS / 2, Math.min(start.D - room, x)) : Math.min(HALF - LD / 2, Math.max(start.S + room, x));
    reset();
  }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { drag = null; });

stage($('graphs'), k => {
  const panels = [
    { key: 'fp', name: `${gsub('f', '′')} (Hz)`, color: COLOR.c },
    { key: 'lam', name: `${gsub('λ', '′')} (m)`, color: COLOR.water },
  ];
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels });
  for (const p of panels) G.range(p.key, ...R_RANGE[p.key]);
  // 시간축 눈금(0.1 s마다)과 f, λ 높이의 점선. 공용 틀과 같은 자리 계산이다.
  const L = 58, Rr = k.w - 24, top = 24, bottom = k.h - 40, ph = (bottom - top - 30) / 2, gx = u => L + (Rr - L) * u / T_END;
  panels.forEach((p, i) => {
    const T = top + i * (ph + 30), B = T + ph, [lo, hi] = R_RANGE[p.key], pad = 0.08 * (hi - lo);
    for (let u = TICK; u <= T_END + 1e-9; u += TICK) {
      k.el('line', { x1: gx(u), y1: B, x2: gx(u), y2: B + 5, stroke: COLOR.ink });
      if (i === 1) k.el('text', { x: gx(u), y: B + 19, 'text-anchor': 'middle', 'font-size': 13, fill: '#555555' }).textContent = String(+u.toFixed(1));
    }
    const ref = p.key === 'fp' ? F : LAM, Y = B - (B - T) * (ref - lo + pad) / (hi - lo + 2 * pad);
    k.el('line', { x1: L, x2: Rr, y1: Y, y2: Y, stroke: '#8a8a8a', 'stroke-width': 1.5, 'stroke-dasharray': '6 5' });
    k.el('text', { x: Rr - 6, y: Y - 6, 'text-anchor': 'end', 'font-size': 17, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#6b6b6b' }).textContent = p.key === 'fp' ? 'f' : 'λ';
  });
  draw();
});

// 식의 부호. 다가가면 진동수가 오르는 쪽을 고르고 정지한 쪽은 속력 0이라 v만 남긴다.
const num = vD => (vD > 0 ? 'v + v_D' : vD < 0 ? 'v - v_D' : 'v');
const den = vS => (vS > 0 ? 'v - v_S' : vS < 0 ? 'v + v_S' : 'v');
const word = (who, u) => { const to = who === 'S' ? u > 0 : u < 0; return u === 0 ? '정지' : to ? '다가감' : '멀어짐'; };

function draw() {
  if (!S || !G || !hist.length) return;
  const { el, set, K, PX, RY, gx } = S, xs = pos('S', t), xd = pos('D', t), now = hist[hist.length - 1];
  // 파면. 한 주기(1/f)마다 낸 원을 반지름이 장면 대각선을 넘지 않는 것까지 그린다.
  const rMax = Math.hypot(S.w, S.h) / PX + 2 * HALF, kNow = Math.floor(t * F + 1e-9), circles = [];
  for (let j = kNow; ; j--) {
    const te = j / F, r = V * (t - te);
    if (r > rMax) break;
    circles.push({ x: pos('S', te), r });
  }
  const pool = S.rings.children;
  while (pool.length < circles.length) el('circle', { fill: 'none', stroke: '#4d5b66', 'stroke-width': 1.6 }, S.rings);
  for (let i = 0; i < pool.length; i++) {
    const c = circles[i], e = pool[i];
    e.style.display = c ? '' : 'none';
    if (c) set(e, { cx: gx(c.x), cy: RY, r: Math.max(0.1, c.r * PX), 'stroke-opacity': Math.max(0.18, 0.85 - 0.016 * c.r) });
  }
  // λ′ 표시. D에 아직 닿지 않은 파면 가운데 D에 가장 가까운 두 개가 표시선 높이에서 지나는 자리.
  const dy = (RY - S.lamY) / PX, hits = circles.filter(c => c.r > dy).map(c => c.x + Math.sqrt(c.r * c.r - dy * dy)).filter(x => x < xd - LD / 2).sort((a, b) => b - a);
  const showLam = hits.length >= 2 && hits[1] > xs;
  S.lamLine.parentNode.style.display = showLam ? '' : 'none';
  if (showLam) {
    const [a, b] = [gx(hits[1]), gx(hits[0])];
    set(S.lamLine, { x1: a, x2: b }); set(S.lamEnds[0], { x1: a, x2: a }); set(S.lamEnds[1], { x1: b, x2: b }); set(S.lamLab, { x: (a + b) / 2 });
  }
  // 차, 경광등, 깜박임. 차는 움직이는 쪽(정지하면 상대 쪽)을 본다.
  const face = { S: uOf('S') < 0 ? -1 : 1, D: uOf('D') > 0 ? 1 : -1 };
  for (const [who, x] of [['S', xs], ['D', xd]]) {
    S.cars[who].setAttribute('transform', `translate(${gx(x).toFixed(1)},${RY.toFixed(1)}) scale(${face[who]},1)`);
    set(S.names[who], { x: gx(x) });
  }
  const blink = Math.floor(t * 8) % 2;
  S.cars.S.lights.forEach((e, i) => { e.style.opacity = (i === blink) ? 1 : 0.35; });
  const ph = now.te * F - Math.floor(now.te * F + 1e-9);
  set(S.pulse, { cx: gx(xd), cy: RY, 'stroke-opacity': Math.max(0, 1 - ph / 0.35) });
  // 속도 화살표(50 m/s가 A px)와 손잡이. 두 화살표가 겹치면 D의 것을 길 아래 이름 줄 밑으로 옮긴다.
  const span = (x, u) => { const X = gx(x), e = X + S.A * u / U_MAX; return u > 0 ? [X - 10 * K, e + 44 * K] : u < 0 ? [e - 44 * K, X + 10 * K] : [X - 10 * K, X + 10 * K]; };
  const [a0, a1] = span(xs, uOf('S')), [b0, b1] = span(xd, uOf('D')), low = a1 > b0 && b1 > a0;
  const row = { S: S.arY, D: low ? S.RY + S.RW / 2 + 60 * K : S.arY };
  for (const [who, x] of [['S', xs], ['D', xd]]) {
    const u = uOf(who), X = gx(x), len = S.A * u / U_MAX, y = row[who];
    S.AR[who].set(X, y, X + len, y);
    S.LB[who].style.display = Math.abs(len) < 1 ? 'none' : '';
    const out = X + len + (len >= 0 ? 44 : -44) * K, flip = out < 0 || out > S.w;   // 이름이 장면 밖으로 나가면 화살표 뒤쪽에 단다
    set(S.LB[who], { x: flip ? X - (len >= 0 ? 24 : -24) * K : X + len + (len >= 0 ? 24 : -24) * K, y: y + 7 * K });
    set(S.grips[who], { cx: X + len, cy: y });
  }
  G.draw({ fp: hist.map(p => [p.t, p.fp]), lam: hist.map(p => [p.t, p.lam]) }, t);
  const vD = -uOf('D');
  $('tval').innerHTML = tex(`t = ${fmt(t, 3)}\\ \\mathrm{s}`);
  for (const who of ['S', 'D']) { const u = uOf(who); $(`v${who}val`).innerHTML = `${tex(`${Math.abs(u)}\\ \\mathrm{m/s}`)}<small>${word(who, u)}</small>`; }
  $('fpval').innerHTML = tex(`\\textcolor{#840025}{f' = f\\,\\dfrac{${num(vD)}}{${den(segAt('S', now.te).u)}} = ${fmt(now.fp, 1)}\\ \\mathrm{Hz}}`);
  $('lamval').innerHTML = tex(`\\lambda' = ${fmt(now.lam, 2)}\\ \\mathrm{m}`);
}

function reset() {
  fit();
  t = 0; stopped = false;
  seg = { S: [{ t0: 0, x0: start.S, u: uOf('S') }], D: [{ t0: 0, x0: start.D, u: uOf('D') }] };
  hist = [sample(0)];
  draw();
}
const ck = clock({
  step(dt) {
    let t1 = Math.min(T_END, t + Math.max(0, dt));
    if (!ok(t1)) {   // 두 차 사이가 GAP이 되거나 한 차가 장면 끝에 닿는 시각까지만 간다
      let lo = t, hi = t1;
      for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
      t1 = lo; stopped = true;
    }
    t = t1; hist.push(sample(t)); draw();
    return t < T_END && !stopped;
  },
  reset,
  ended: () => t >= T_END || stopped,
});
// 속도를 바꾸면 처음(t = 0)이면 그 속도로 오래 달려 온 장면으로 다시 시작하고, 그 뒤면 지금부터 새 속도로 간다.
for (const who of ['S', 'D']) $(who === 'S' ? 'vS' : 'vD').addEventListener('input', () => {
  if (t === 0) return reset();
  const s = seg[who], last = s[s.length - 1], x = pos(who, t);
  if (last.t0 === t) last.u = uOf(who); else s.push({ t0: t, x0: x, u: uOf(who) });
  hist.push(sample(t)); draw();
});
reset();
