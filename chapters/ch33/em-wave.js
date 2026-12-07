// 33장 "전자기파" 시뮬레이션(공용 틀 core/simshell.js). 양의 x 방향으로 가는 전자기파를 비스듬히 본 x, y, z 축 위에 그린다(교재 그림 33.1.5).
// x축 위 점마다 y 방향 전기장 E(초록)와 z 방향 자기장 B(보라) 화살표를 붙이고 두 화살표 끝을 이은 곡선을 그린다.
// 전기장은 E = E_m sin(kx − ωt) (33.1.1), 자기장은 B = B_m sin(kx − ωt) (33.1.2)이고 B_m = E_m/c (33.1.5)다. E_m = 300 V/m, c = 3.0 × 10⁸ m/s.
// 파장 λ는 가시광선 400–700 nm이고 진동수는 f = c/λ다. 장면의 x축은 0–2000 nm다. 시간은 1× 배속에서 화면 1 s가 1 fs다.
// 점 P(x축 위, 끌어서 옮김)의 두 화살표는 굵게 그리고 오른쪽 위 작은 창에 P를 +x 쪽에서 본 모습을 그린다(교재 그림 33.1.4).
// 그 창에서 x축은 화면 밖을 향하고(⊙) y는 위, z는 왼쪽이다. E × B는 늘 ⊙(+x)다.
// 오른쪽 그래프는 같은 시간축의 P의 E-t, B-t다. 최근 6 fs를 보이고 재생하면 멈추지 않고 이어 간다. 값은 식으로 바로 계산한다.
import { C, frequency, fields, sig } from './em.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, qty, minus } from '../../core/simshell.js';
import { place, cardBox } from './draw33.js';

const EM = 300, XMAX = 2000, NS = 40, WIN = 6, EC = '#009E73', BC = '#CC79A7';   // V/m, nm, 화살표 개수, 그래프 창(fs)
const $ = id => document.getElementById(id);
const lam = () => +$('lam').value, xp = () => +$('xp').value;
const at = (x, t) => fields(EM, lam() * 1e-9, x * 1e-9, t * 1e-15);   // x nm, t fs
let t = 0, S = null, G = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380)), fs = 14 * Math.sqrt(K);
  el('defs').innerHTML = `<linearGradient id="sky33" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f7"/><stop offset="1" stop-color="#fafbfd"/></linearGradient>
    <radialGradient id="bead33" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8d959d"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#sky33)' });
  // 작은 창(오른쪽 위)과 3차원 축. 진폭 A(px)는 y 방향이고 z 방향 투영은 (−0.6, 0.46)배다.
  const win = Math.min(0.3 * h, 0.32 * w, 190), wx = w - win - 12, wy = 12;
  readout(at(xp(), t));
  const rb = document.querySelector('.readout').getBoundingClientRect(), cardB = rb.height ? rb.bottom - $('scene').getBoundingClientRect().top : 120;
  const A = Math.min(0.24 * h, 0.2 * w), X0 = 20 + 0.6 * A + 12;
  const top = Math.max(cardB, wy + win - 0.4 * A) + 34 * K + A, low = h - 0.46 * A - 34 * K, AY = top <= low ? (top + low) / 2 : top;
  const X1 = w - 40, sx = (X1 - X0) / XMAX;
  const P3 = (x, y, z) => [X0 + x * sx - 0.6 * z, AY - y + 0.46 * z];
  S = { k, el, w, h, K, fs, A, X0, AY, sx, P3, win, wx, wy };
  const ax = (a, b, lab, dx, dy) => {
    el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#1a1a1a', 'stroke-width': 1.4, 'marker-end': 'url(#h-ink)' });
    const tt = el('text', { x: b[0] + dx, y: b[1] + dy, 'font-size': 18 * Math.sqrt(K), 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#1a1a1a', 'text-anchor': 'middle' });
    tt.textContent = lab;
  };
  // 눈금(200 nm마다)
  const tk = el('g');
  for (let x = 0; x <= XMAX; x += 200) {
    const [a, b] = P3(x, 0, 0);
    el('line', { x1: a, y1: b - 4, x2: a, y2: b + 4, stroke: '#1a1a1a', 'stroke-width': 1 }, tk);
  }
  ax(P3(-12, 0, 0), P3(XMAX + 30, 0, 0), 'x', 6, 20);
  ax(P3(0, -A - 6, 0), P3(0, A + 26, 0), 'y', -10, 4);
  ax(P3(0, 0, -A * 0.6), P3(0, 0, A + 26), 'z', -6, 14);
  // 곡선과 화살표
  S.curveB = el('polyline', { fill: 'none', stroke: BC, 'stroke-width': 1.6 });
  S.curveE = el('polyline', { fill: 'none', stroke: EC, 'stroke-width': 1.6 });
  S.aB = Array.from({ length: NS + 1 }, () => bigArrow(k, BC, { bw: 2.6, hl: 8, hw: 9 }));
  S.aE = Array.from({ length: NS + 1 }, () => bigArrow(k, EC, { bw: 2.6, hl: 8, hw: 9 }));
  S.lam = el('g');
  // 진행 방향 c
  const cA = bigArrow(k, '#1a1a1a', { bw: 5, hl: 13, hw: 15 }), cy = AY - A - 30 * K, cmin = wy + win + 40 * K;
  cA.set(X1 - 70 * K, Math.max(cmin, cy), X1, Math.max(cmin, cy));
  const cl = el('text', { x: X1 - 35 * K, y: Math.max(cmin, cy) - 12, 'font-size': 20 * Math.sqrt(K), 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'text-anchor': 'middle' });
  cl.textContent = 'c';
  // 점 P
  S.pE = bigArrow(k, EC, { bw: 6 * K, hl: 15 * K, hw: 17 * K }); S.pB = bigArrow(k, BC, { bw: 6 * K, hl: 15 * K, hw: 17 * K });
  S.bead = el('circle', { r: 7 * K, fill: 'url(#bead33)', stroke: '#1a1a1a', 'stroke-width': 1.4, style: 'cursor: ew-resize', 'data-drag': 'p' });
  S.pl = el('text', { 'font-size': 19 * Math.sqrt(K), 'font-weight': 700, 'text-anchor': 'middle', fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' });
  S.pl.textContent = 'P';
  S.lE = vec('E', EC); S.lB = vec('B', BC);
  // 작은 창. P를 +x 쪽에서 본 모습. y 위, z 왼쪽, x는 화면 밖(⊙).
  el('rect', { x: wx, y: wy, width: win, height: win, rx: 8, fill: '#ffffff', stroke: '#b8bec5', 'stroke-width': 1.2 });
  const cx = wx + win / 2, cy2 = wy + win / 2 + 6, R = win * 0.34;
  S.win = { cx, cy: cy2, R };
  el('text', { x: wx + 10, y: wy + 20, 'font-size': fs * 0.95, fill: '#1a1a1a' }).textContent = '점 P';
  el('line', { x1: cx, y1: cy2 + R + 4, x2: cx, y2: cy2 - R - 8, stroke: '#8a8a8a', 'stroke-width': 1, 'marker-end': 'url(#h-gray)' });
  el('line', { x1: cx + R + 4, y1: cy2, x2: cx - R - 8, y2: cy2, stroke: '#8a8a8a', 'stroke-width': 1, 'marker-end': 'url(#h-gray)' });
  const yl = el('text', { x: cx + 9, y: cy2 - R - 2, 'font-size': fs, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#555555' }); yl.textContent = 'y';
  const zl = el('text', { x: cx - R - 6, y: cy2 + 16, 'font-size': fs, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#555555' }); zl.textContent = 'z';
  S.wE = bigArrow(k, EC, { bw: 5, hl: 12, hw: 14 }); S.wB = bigArrow(k, BC, { bw: 5, hl: 12, hw: 14 });
  el('circle', { cx, cy: cy2, r: 7, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 1.4 });
  el('circle', { cx, cy: cy2, r: 2.2, fill: '#1a1a1a' });
  const xw = el('text', { x: cx - 16, y: cy2 + 20, 'font-size': fs, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#1a1a1a' }); xw.textContent = 'x';
  S.wlE = vec('E', EC, 16); S.wlB = vec('B', BC, 16);
  draw();
});

// 굵은 이탤릭 벡터 기호
function vec(name, color, size = 20) {
  const t = S.el('text', { fill: color, 'font-size': size * Math.sqrt(S.K), 'font-weight': 700, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' });
  t.textContent = name;
  return t;
}

// 오른쪽 그래프. 같은 시간축의 E-t와 B-t 두 칸. 시간축은 최근 WIN fs(처음에는 0–WIN).
stage($('graphs'), k => {
  const { el, w, h } = k, L = 64, R = w - 20, top = 26, bottom = h - 44, gap = 40, ph = (bottom - top - gap) / 2;
  const P = [{ key: 'E', name: qty('E', 'V/m'), color: EC, lo: -300, hi: 300, ticks: [-300, -150, 0, 150, 300] },
    { key: 'B', name: `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">B</tspan> (10<tspan dy="-6" font-size="0.75em">−6</tspan><tspan dy="6"> T)</tspan>`, color: BC, lo: -1, hi: 1, ticks: [-1, -0.5, 0, 0.5, 1] }];
  P.forEach((q, i) => {
    q.T = top + i * (ph + gap); q.B = q.T + ph;
    q.gy = v => { const pad = 0.08 * (q.hi - q.lo); return q.B - (q.B - q.T) * (v - q.lo + pad) / (q.hi - q.lo + 2 * pad); };
    el('rect', { x: L, y: q.T, width: R - L, height: ph, fill: 'none', stroke: '#1a1a1a', 'stroke-width': 1.2 });
    el('line', { x1: L, x2: R, y1: q.gy(0), y2: q.gy(0), stroke: '#d0d0d0' });
    for (const v of q.ticks) {
      el('line', { x1: L - 5, x2: L, y1: q.gy(v), y2: q.gy(v), stroke: '#1a1a1a' });
      el('text', { x: L - 9, y: q.gy(v) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#555555' }).textContent = minus(v);
    }
    el('text', { x: L, y: q.T - 8, 'font-size': 16, fill: q.color }).innerHTML = q.name;
    q.tk = el('g'); q.line = el('polyline', { fill: 'none', stroke: q.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    q.cur = el('line', { y1: q.T, y2: q.B, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' }); q.dot = el('circle', { r: 4.5, fill: q.color });
  });
  el('text', { x: R, y: bottom + 38, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = qty('t', 'fs');
  G = { k, P, L, R, bottom };
  draw();
});

function drawGraphs() {
  if (!G) return;
  const { k, P, L, R } = G, t0 = Math.max(0, t - WIN), gx = u => L + (R - L) * (u - t0) / WIN;
  P.forEach((q, i) => {
    q.tk.replaceChildren();
    for (let u = Math.ceil(t0 - 1e-9); u <= t0 + WIN + 1e-9; u++) {
      k.el('line', { x1: gx(u), x2: gx(u), y1: q.B, y2: q.B + 5, stroke: '#1a1a1a' }, q.tk);
      if (i === P.length - 1) k.el('text', { x: gx(u), y: q.B + 19, 'text-anchor': 'middle', 'font-size': 13, fill: '#555555' }, q.tk).textContent = String(u);
    }
    const pts = [];
    for (let j = 0; j <= 240; j++) {
      const u = t0 + Math.min(t - t0, WIN) * j / 240, f = at(xp(), u);
      pts.push(`${gx(u).toFixed(1)},${q.gy(q.key === 'E' ? f.E : f.B * 1e6).toFixed(1)}`);
    }
    q.line.setAttribute('points', t > 0 ? pts.join(' ') : '');
    const f = at(xp(), t), v = q.key === 'E' ? f.E : f.B * 1e6;
    k.set(q.dot, { cx: gx(t), cy: q.gy(v) }); k.set(q.cur, { x1: gx(t), x2: gx(t) });
  });
}

function draw() {
  if (!S) return;
  const { A, P3, K, el } = S;
  // 곡선과 화살표
  const ce = [], cb = [];
  for (let j = 0; j <= 200; j++) {
    const x = XMAX * j / 200, f = at(x, t), s = f.E / EM;
    ce.push(P3(x, A * s, 0).map(v => v.toFixed(1)).join(',')); cb.push(P3(x, 0, A * s).map(v => v.toFixed(1)).join(','));
  }
  S.curveE.setAttribute('points', ce.join(' ')); S.curveB.setAttribute('points', cb.join(' '));
  for (let j = 0; j <= NS; j++) {
    const x = XMAX * j / NS, s = at(x, t).E / EM, o = P3(x, 0, 0);
    S.aE[j].set(...o, ...P3(x, A * s, 0)); S.aB[j].set(...o, ...P3(x, 0, A * s));
  }
  // 파장 표시. x축 위 봉우리 두 개 사이(가운데 쪽 첫 봉우리부터)
  S.lam.replaceChildren();
  const L = lam(), shift = (C * t * 1e-15) * 1e9;   // 지금까지 나아간 거리(nm)
  let xc = L / 4 + shift; xc -= Math.floor((xc - 0.18 * XMAX) / L) * L;
  if (xc + L <= XMAX) {
    const yb = A + 16 * K, a = P3(xc, yb, 0), b = P3(xc + L, yb, 0);
    for (const q of [xc, xc + L]) { const u = P3(q, A + 4, 0), v = P3(q, yb + 6, 0); el('line', { x1: u[0], y1: u[1], x2: v[0], y2: v[1], stroke: '#8a8a8a', 'stroke-width': 1 }, S.lam); }
    el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#1a1a1a', 'stroke-width': 1.2, 'marker-end': 'url(#h-ink)', 'marker-start': 'url(#h-ink)' }, S.lam);
    const tl = el('text', { x: (a[0] + b[0]) / 2, y: a[1] - 7, 'font-size': 19 * Math.sqrt(K), 'font-style': 'italic', 'font-family': 'Times New Roman, serif', 'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', fill: '#1a1a1a' }, S.lam);
    tl.textContent = 'λ';
  }
  // 점 P
  const x = xp(), f = at(x, t), s = f.E / EM, o = P3(x, 0, 0), e = P3(x, A * s, 0), bb = P3(x, 0, A * s);
  S.pB.set(...o, ...bb); S.pE.set(...o, ...e);
  S.k.set(S.bead, { cx: o[0], cy: o[1] });
  const big = Math.abs(s) > 0.12, taken = cardBox($('scene')), k2 = 14 * K;
  S.lE.style.display = S.lB.style.display = big ? '' : 'none';
  if (big) {
    place(S.lE, [[e[0] - k2, e[1] + (s > 0 ? 4 : 14) * K], [e[0] + k2, e[1] + (s > 0 ? 4 : 14) * K], [e[0] - k2 - 10, e[1] + (s > 0 ? 18 : 0) * K]], taken);
    place(S.lB, [[bb[0] - k2, bb[1] + (s > 0 ? 18 : -8) * K], [bb[0] + k2, bb[1] + (s > 0 ? 18 : -8) * K], [bb[0] - k2 - 10, bb[1] + (s > 0 ? 30 : -18) * K]], taken);
  }
  place(S.pl, [[o[0] + k2, o[1] - 10 * K], [o[0] - k2, o[1] - 10 * K], [o[0] + k2, o[1] + 24 * K], [o[0] - k2, o[1] + 24 * K], [o[0] + 2 * k2, o[1] + 6 * K], [o[0] - 2 * k2, o[1] + 6 * K]], taken);
  // 작은 창
  const { cx, cy, R } = S.win;
  S.wE.set(cx, cy, cx, cy - R * s); S.wB.set(cx, cy, cx - R * s, cy);
  S.wlE.style.display = S.wlB.style.display = big ? '' : 'none';
  S.k.set(S.wlE, { x: cx + 16, y: cy - R * s * 0.75 + 6 }); S.k.set(S.wlB, { x: cx - R * s * 0.75, y: cy - 10 });
  readout(f);
  drawGraphs();
}

function readout(f) {
  $('tval').innerHTML = tex(`t = ${t === 0 ? '0' : sig(t)}\\ \\mathrm{fs}`);
  $('lval').innerHTML = tex(`${lam()}\\ \\mathrm{nm}`);
  $('fval').innerHTML = tex(`f = ${sig(frequency(lam() * 1e-9))}\\ \\mathrm{Hz}`);
  $('xval').innerHTML = tex(`${xp()}\\ \\mathrm{nm}`);
  $('Eval').innerHTML = tex(`\\textcolor{#840025}{E = ${sig(f.E)}\\ \\mathrm{V/m}}`);
  $('Bval').innerHTML = tex(`B = ${sig(f.B)}\\ \\mathrm{T}`);
  const r = Math.abs(f.B) > 1e-15 ? f.E / f.B : C;   // 두 장이 0인 순간도 E_m/B_m = c
  $('EBval').innerHTML = tex(`E/B = ${sig(r)}\\ \\mathrm{m/s}`);
}

// P 끌기. 구슬을 누르면 svg가 포인터를 붙잡는다.
{
  const svg = $('scene');
  let on = false;
  svg.addEventListener('pointerdown', ev => { if (!ev.target.closest?.('[data-drag]')) return; ev.preventDefault(); on = true; svg.setPointerCapture(ev.pointerId); });
  svg.addEventListener('pointermove', ev => {
    if (!on || !S) return;
    const q = S.k.toSvg(ev), v = Math.max(0, Math.min(XMAX, Math.round((q.x - S.X0) / S.sx / 10) * 10));
    if (v !== xp()) { $('xp').value = v; draw(); }
  });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { on = false; });
}

clock({
  step(dt) { t += dt; draw(); return true; },
  reset() { t = 0; draw(); },
});
for (const id of ['lam', 'xp']) $(id).addEventListener('input', draw);
draw();
