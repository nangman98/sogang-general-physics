// 18장 "열의 흡수" 시뮬레이션(공용 틀 core/simshell.js). 전기 가열판이 일정한 세기 P로 비커 속 얼음 m에 열을 준다.
// 가한 열은 Q = Pt이고 비커와 공기로 새는 열은 없다고 본다. 얼음은 처음 온도 T_i에서 0 °C까지 Q = c_ice m(T_f − T_i) (18.4.3)로 데워지고
// 0 °C에서 Q = L_F m (18.4.5)를 받는 동안 온도가 그대로인 채 녹는다. 다 녹은 뒤에는 물이 Q = c_water m(T_f − T_i)로 데워지고 100 °C에 닿으면 멈춘다.
// 왼쪽 장면은 가열판(세기 표시창과 손잡이), 그 위 비커 속 얼음 조각과 물, 받침대에 물린 온도계, 가열판에서 비커로 들어가는 열 Q 화살표다.
// 얼음 조각은 녹은 비율만큼 부피가 줄고(한 변은 세제곱근에 비례) 물 높이는 녹은 질량에 비례한다. 얼음 더미는 물에 뜰 만큼 물이 차면 떠오른다.
// 오른쪽은 가한 열 Q를 가로축으로 한 T-Q 그래프와 녹은 얼음 질량-Q 그래프다. 녹는 구간 아래에 그 너비 L_F m을 표시한다.
// 같은 m과 T_i이면 P를 바꿔도 그래프 모양은 같고 빠르기만 다르다.
// P는 slider나 가열판 손잡이를 위아래로 끌어 50 W씩 바꾼다. 재생 중에 바꿔도 멈추지 않는다. m이나 T_i를 바꾸면 처음으로 돌아간다.
// 물체·글자는 장면 높이에 맞춰 함께 키운다(배율 K). 값은 모두 닫힌 식으로 계산한다(thermo.js).
import { heatSteps, heatTotal, heatState, T_BOIL } from './thermo.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, nice, stepOf, minus, qty } from '../../core/simshell.js';

const P_MIN = 200, P_MAX = 1000, T_LO = -30, CAP = 0.55, CUBE = 0.025;   // 온도계 눈금 아래 끝(°C), 비커를 채우는 물(kg), 얼음 조각 하나(kg)
const R_T = [-50, 100], R_M = [0, 0.5];
const $ = id => document.getElementById(id);
const P = () => Number($('P').value), m = () => Number($('m').value), Ti = () => Number($('Ti').value);
let t = 0, Q = 0, S = null, G = null;
const done = () => Q >= heatTotal(m(), Ti()) - 1e-9;

stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240)), GY = h - 24 * K;
  el('defs').innerHTML = `
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eaf0f5"/><stop offset="1" stop-color="#f8fafb"/></linearGradient>
    <linearGradient id="bench" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9a77f"/><stop offset="1" stop-color="#a8855d"/></linearGradient>
    <linearGradient id="plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6067"/><stop offset="1" stop-color="#33373c"/></linearGradient>
    <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dbe9f2" stop-opacity="0.7"/><stop offset="0.15" stop-color="#ffffff" stop-opacity="0.25"/><stop offset="0.85" stop-color="#ffffff" stop-opacity="0.2"/><stop offset="1" stop-color="#cfe0eb" stop-opacity="0.7"/></linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8ec5ea" stop-opacity="0.75"/><stop offset="1" stop-color="#4f97cf" stop-opacity="0.8"/></linearGradient>
    <linearGradient id="ice" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#dff1fb"/><stop offset="1" stop-color="#b9def2"/></linearGradient>
    <linearGradient id="rod" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8e979f"/><stop offset="0.5" stop-color="#e3e7ea"/><stop offset="1" stop-color="#868f97"/></linearGradient>
    <radialGradient id="metal" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#f4f6f8"/><stop offset="1" stop-color="#8e979f"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: GY, fill: 'url(#wall)' });
  el('rect', { x: 0, y: GY, width: w, height: h - GY, fill: 'url(#bench)' });
  el('line', { x1: 0, y1: GY, x2: w, y2: GY, stroke: '#7d6a4f', 'stroke-width': 2 });

  // 비커와 가열판. 비커는 가열판 위에 놓인다.
  const bx = (w < 500 ? 0.5 : 0.41) * w, bw = Math.min(0.36 * w, 0.55 * h),   // 좁은 화면에서는 온도계가 읽기 카드에 가리지 않게 오른쪽으로
    ph = Math.max(34, 0.12 * h), pw = 1.35 * bw, pTop = GY - ph;
  const bh = Math.min(0.33 * h, 1.05 * bw), bBot = pTop - 2, bTop = bBot - bh, wall = 3;
  const inL = bx - bw / 2 + wall, inR = bx + bw / 2 - wall, inB = bBot - wall, inH = bh - 10;
  el('rect', { x: bx - pw / 2, y: pTop, width: pw, height: ph, rx: 6, fill: 'url(#plate)', stroke: '#24272b', 'stroke-width': 1.2 });
  const coil = el('rect', { x: bx - 0.55 * bw, y: pTop - 1, width: 1.1 * bw, height: 7 * K, rx: 3, fill: '#6b7178', stroke: '#2a2d31' });
  const ly = pTop + 0.32 * ph, lh = 0.42 * ph, lw = 0.42 * pw, lx = bx - pw / 2 + 0.08 * pw;
  el('rect', { x: lx, y: ly, width: lw, height: lh, rx: 3, fill: '#16261c', stroke: '#0b120d' });
  const lcd = el('text', { x: lx + lw / 2, y: ly + 0.74 * lh, 'text-anchor': 'middle', 'font-size': 0.62 * lh, 'font-weight': 600, fill: '#ffb38a' });
  const kx = bx + pw / 2 - 0.16 * pw, ky = ly + lh / 2, kr = 0.3 * ph;
  const knob = el('g', { style: 'cursor: ns-resize', 'data-knob': 'P' });
  el('circle', { cx: kx, cy: ky, r: kr * 1.5, fill: '#ffffff', 'fill-opacity': 0 }, knob);
  el('circle', { cx: kx, cy: ky, r: kr, fill: 'url(#metal)', stroke: COLOR.b, 'stroke-width': 2.5 }, knob);
  const mark = el('line', { x1: kx, y1: ky, x2: kx, y2: ky - 0.8 * kr, stroke: '#1a1a1a', 'stroke-width': 2.2, 'stroke-linecap': 'round' }, knob);
  knob.addEventListener('pointerdown', ev => { ev.preventDefault(); $('scene').setPointerCapture(ev.pointerId); drag = { y0: k.toSvg(ev).y, P0: P() }; });

  // 비커 속 물과 얼음(draw에서 다시 그린다), 비커 유리와 눈금
  const water = el('rect', { x: inL, width: inR - inL, fill: 'url(#water)' });
  const ice = el('g'), bubbles = el('g');
  el('path', { d: `M${bx - bw / 2 - 6},${bTop} q6,0 6,6 L${bx - bw / 2},${bBot - 6} q0,6 6,6 L${bx + bw / 2 - 6},${bBot} q6,0 6,-6 L${bx + bw / 2},${bTop}`,
    fill: 'url(#glass)', stroke: '#7f9aab', 'stroke-width': 2.2, 'stroke-linejoin': 'round' });
  for (let j = 1; j <= 4; j++) el('line', { x1: bx - bw / 2 + 4, x2: bx - bw / 2 + (j % 2 ? 12 : 18), y1: inB - j * inH / 5, y2: inB - j * inH / 5, stroke: '#7f9aab', 'stroke-width': 1.2 });

  // 받침대에 물린 온도계. 구부는 비커 바닥 가까이, 눈금은 비커 위에 있다.
  const xt = bx + 0.3 * bw, yTop = Math.max(12, 0.05 * h), g0 = bTop - 10, g1 = yTop + 22 * K, yT = T => g0 - (T - T_LO) / (T_BOIL - T_LO) * (g0 - g1);
  const xr = xt + 64 * K, tw = 9 * Math.sqrt(K), br = 7 * Math.sqrt(K), bulbY = inB - 0.12 * inH;
  el('rect', { x: xr - 0.18 * bw, y: GY - 7 * K, width: 0.36 * bw, height: 7 * K, rx: 2, fill: '#3d4148' });
  el('rect', { x: xr - 3 * K, y: yTop - 4, width: 6 * K, height: GY - yTop, fill: 'url(#rod)' });
  el('rect', { x: xt - 6, y: yTop + 4 * K, width: xr - xt + 6, height: 5 * K, rx: 2, fill: '#5d636b' });
  el('rect', { x: xt - tw / 2 - 3, y: yTop + 1 * K, width: tw + 6, height: 11 * K, rx: 3, fill: '#4b5058' });
  el('rect', { x: xt - tw / 2, y: yTop, width: tw, height: bulbY - yTop, rx: tw / 2, fill: '#f6fbff', stroke: '#8aa1b1', 'stroke-width': 1.2, 'fill-opacity': 0.92 });
  el('circle', { cx: xt, cy: bulbY, r: br, fill: '#d9342b', stroke: '#8aa1b1', 'stroke-width': 1.2 });
  const col = el('rect', { x: xt - tw * 0.18, width: tw * 0.36, fill: '#d9342b' });
  const fs = 13 * Math.sqrt(K);
  for (let T = T_LO; T <= T_BOIL; T += 10) {
    const y = yT(T), big = T % 20 === 0;
    el('line', { x1: xt + tw / 2, x2: xt + tw / 2 + (big ? 8 : 5) * K, y1: y, y2: y, stroke: '#1a1a1a', 'stroke-width': 1.1 });
    if (big) el('text', { x: xt + tw / 2 + 11 * K, y: y + 0.35 * fs, 'font-size': fs, fill: '#1a1a1a', stroke: '#f8fafb', 'stroke-width': 3, 'paint-order': 'stroke' }).textContent = T === T_BOIL ? `${T} °C` : minus(T);
  }

  // 열 Q 화살표 세 개(가열판 윗면에서 비커 안으로). 길이는 P에 비례한다.
  const arrows = [-0.3, -0.05, 0.2].map(f => ({ x: bx + f * bw, a: bigArrow(k, COLOR.b, { bw: 7 * K, hl: 14 * K, hw: 17 * K }) }));
  const qLab = k.label('b', 'Q'); qLab.setAttribute('font-size', 22 * K); qLab.setAttribute('text-anchor', 'end');
  set(qLab, { x: bx - bw / 2 - 12 * K, y: bBot - 0.08 * bh });
  S = { el, set, K, bx, bw, bh, bBot, bTop, inL, inR, inB, inH, water, ice, bubbles, coil, lcd, mark, kx, ky, col, yT, arrows, pTop, qLab };
  draw();
});

// 손잡이 끌기. 위로 6 px마다 50 W 오른다. 누르면 장면 svg가 포인터를 잡아, 다시 그려도 끌기가 이어진다.
let drag = null;
$('scene').addEventListener('pointermove', ev => {
  if (!drag || !S) return;
  const svg = $('scene'), p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY;
  const y = p.matrixTransform(svg.getScreenCTM().inverse()).y;
  const v = Math.max(P_MIN, Math.min(P_MAX, drag.P0 + 50 * Math.round((drag.y0 - y) / 6)));
  if (v !== P()) { $('P').value = v; $('P').dispatchEvent(new Event('input')); }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { drag = null; });

// 가로축이 Q(kJ)인 그래프 칸들. 모양은 공용 틀의 시간 그래프와 같다(4변 테두리, 바깥 눈금, 칸 위 왼쪽 이름).
function qGraphs(k, panels) {
  const { el, set, w, h } = k, gap = 30, L = 58, R = w - 24, top = 24, bottom = h - 40, n = panels.length, ph = (bottom - top - gap * (n - 1)) / n;
  const small = { 'font-size': 13, fill: '#555555' };
  let xEnd = 100;
  const gx = q => L + (R - L) * q / xEnd, xt = el('g');
  const P = panels.map((p, i) => {
    const T = top + i * (ph + gap), B = T + ph, q = { ...p, T, B, lo: -1, hi: 1, ticks: el('g') };
    q.gy = v => { const pad = 0.08 * (q.hi - q.lo); return B - (B - T) * (v - q.lo + pad) / (q.hi - q.lo + 2 * pad); };
    el('rect', { x: L, y: T, width: R - L, height: B - T, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.2 });
    el('text', { x: L, y: T - 8, 'font-size': 16, fill: p.color }).innerHTML = p.name;
    q.zero = el('line', { x1: L, x2: R, stroke: '#d0d0d0' });
    q.trail = el('polyline', { fill: 'none', stroke: p.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    q.dot = el('circle', { r: 4.5, fill: p.color });
    return q;
  });
  el('text', { x: R, y: bottom + 36, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = qty('Q', 'kJ');
  const cursor = el('line', { y1: top, y2: bottom, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' });
  const api = {
    P, gx,
    range(key, lo, hi) {
      const q = P.find(p => p.key === key); q.lo = lo; q.hi = hi; q.ticks.replaceChildren();
      const st = stepOf(lo, hi);
      for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) {
        const Y = q.gy(v);
        el('line', { x1: L - 5, y1: Y, x2: L, y2: Y, stroke: COLOR.ink }, q.ticks);
        el('text', { x: L - 9, y: Y + 4, 'text-anchor': 'end', ...small }, q.ticks).textContent = minus(+v.toFixed(6));
      }
      set(q.zero, { y1: q.gy(0), y2: q.gy(0) }); q.zero.style.display = lo < 0 && hi > 0 ? '' : 'none';
    },
    xRange(end) {
      xEnd = end; xt.replaceChildren();
      const st = stepOf(0, end);
      for (const q of P) for (let v = 0; v <= end + 1e-9; v += st) {
        el('line', { x1: gx(v), y1: q.B, x2: gx(v), y2: q.B + 5, stroke: COLOR.ink }, xt);
        if (q === P[n - 1]) el('text', { x: gx(v), y: q.B + 19, 'text-anchor': 'middle', ...small }, xt).textContent = String(+v.toFixed(6));
      }
    },
    draw(series, x) {
      for (const q of P) {
        const s = series[q.key];
        q.trail.setAttribute('points', s.map(([u, v]) => `${gx(u).toFixed(1)},${q.gy(v).toFixed(1)}`).join(' '));
        const [u, v] = s[s.length - 1];
        set(q.dot, { cx: gx(u), cy: q.gy(v) });
      }
      set(cursor, { x1: gx(x), x2: gx(x) });
    },
  };
  return api;
}

stage($('graphs'), k => {
  G = qGraphs(k, [
    { key: 'T', name: qty('T', '°C'), color: COLOR.b },
    { key: 'melt', name: `녹은 얼음의 질량 (kg)`, color: COLOR.a },
  ]);
  G.range('T', ...R_T); G.range('melt', ...R_M);
  // 녹는 구간 아래 괄호와 L_F m
  const q = G.P[0];
  G.brace = k.el('path', { fill: 'none', stroke: COLOR.c, 'stroke-width': 1.8 });
  G.braceLab = k.el('text', { 'text-anchor': 'middle', 'font-size': 17, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: COLOR.c });
  G.braceLab.innerHTML = 'L<tspan baseline-shift="sub" font-size="0.72em">F</tspan> m';
  G.braceY = q.gy(0) + 12;
  setX(); draw();
});
function setX() { G?.xRange(nice(heatTotal(m(), Ti()) / 1000, 10)); }

function draw() {
  if (!S || !G) return;
  const mm = m(), ti = Ti(), st = heatState(Q, mm, ti), [Q1, Q2] = heatSteps(mm, ti), K = S.K, { el, set } = S;
  // 가열판의 세기 표시창, 손잡이 각도(200 W에서 −135°, 1000 W에서 +135°), 윗면 색(세기에 비례해 붉게)
  const p = P(), r = (p - P_MIN) / (P_MAX - P_MIN);
  S.lcd.textContent = `${p} W`;
  S.mark.setAttribute('transform', `rotate(${(-135 + 270 * r).toFixed(1)} ${S.kx.toFixed(1)} ${S.ky.toFixed(1)})`);
  const mix = (a, b) => Math.round(a + (b - a) * (done() ? 0 : 0.35 + 0.65 * r));
  S.coil.setAttribute('fill', `rgb(${mix(107, 232)},${mix(113, 78)},${mix(120, 42)})`);
  // 물과 얼음. 얼음 조각은 한 줄에 5개, 아래에서부터 쌓는다. 한 줄 더미는 물이 그 높이의 0.9만큼 차면 뜬다.
  const wTop = S.inB - (st.melt / CAP) * S.inH;
  set(S.water, { y: wTop, height: S.inB - wTop });
  S.ice.replaceChildren();
  const N = Math.round(mm / CUBE), frac = (mm - st.melt) / mm, cols = 5, cw = (S.inR - S.inL) / cols, s = 0.86 * cw * Math.cbrt(frac);
  if (frac > 1e-6) for (let c = 0; c < cols; c++) {
    const n = Math.floor(N / cols) + (c < N % cols ? 1 : 0), Hc = n * s * 1.02, bottom = Math.min(S.inB, wTop + 0.9 * Hc);
    for (let j = 0; j < n; j++) {
      const cx = S.inL + (c + 0.5) * cw, cy = bottom - (j + 0.5) * s * 1.02, rot = ((c * 7 + j * 13) % 11 - 5) * 1.6;
      const g = el('g', { transform: `rotate(${rot} ${cx.toFixed(1)} ${cy.toFixed(1)})` }, S.ice);
      el('rect', { x: cx - s / 2, y: cy - s / 2, width: s, height: s, rx: 0.18 * s, fill: 'url(#ice)', stroke: '#8fc3df', 'stroke-width': 1.2, opacity: 0.95 }, g);
      el('path', { d: `M${cx - 0.3 * s},${cy - 0.22 * s} l${0.22 * s},${-0.08 * s}`, stroke: '#ffffff', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
    }
  }
  // 100 °C에 닿으면 바닥에서 기포가 올라온다
  S.bubbles.replaceChildren();
  if (done()) for (let j = 0; j < 9; j++) {
    const x = S.inL + (j + 0.5) * (S.inR - S.inL) / 9, y = S.inB - ((j * 37) % 70) / 100 * (S.inB - wTop) - 6;
    el('circle', { cx: x, cy: y, r: (2 + (j % 3)) * Math.sqrt(K), fill: '#ffffff', 'fill-opacity': 0.6, stroke: '#ffffff' }, S.bubbles);
  }
  // 온도계 기둥과 열 화살표
  const top = S.yT(st.T);
  set(S.col, { y: top, height: S.inB - 0.12 * S.inH - top });
  const len = (0.12 + 0.2 * r) * S.bh, y0 = S.pTop + 4;
  for (const a of S.arrows) { a.a.set(a.x, y0, a.x, done() ? y0 : y0 - len); }
  S.qLab.style.display = done() ? 'none' : '';
  // 그래프. 꺾이는 점(얼음이 0 °C에 닿을 때, 다 녹을 때)을 넣어 닫힌 식 그대로 긋는다.
  const xs = [0, Q1, Q1 + Q2].filter(x => x < Q).concat([Q]);
  G.draw({ T: xs.map(x => [x / 1000, heatState(x, mm, ti).T]), melt: xs.map(x => [x / 1000, heatState(x, mm, ti).melt]) }, Q / 1000);
  const on = Q >= Q1 + Q2, a = G.gx(Q1 / 1000), b = G.gx((Q1 + Q2) / 1000), y = G.braceY;
  G.brace.style.display = G.braceLab.style.display = on ? '' : 'none';
  if (on) { G.brace.setAttribute('d', `M${a},${y - 5} L${a},${y} L${b},${y} L${b},${y - 5}`); set(G.braceLab, { x: (a + b) / 2, y: y + 18 }); }
  $('tval').innerHTML = tex(`t = ${fmt(t, 0)}\\ \\mathrm{s}`);
  $('Pval').innerHTML = tex(`${p}\\ \\mathrm{W}`);
  $('mval').innerHTML = tex(`${fmt(mm, 2)}\\ \\mathrm{kg}`);
  $('Tival').innerHTML = tex(`${minus(ti)}\\ ^\\circ\\mathrm{C}`);
  $('Qval').innerHTML = tex(`\\textcolor{#840025}{Q = ${fmt(Q / 1000, 1)}\\ \\mathrm{kJ}}`);
  $('Tval').innerHTML = tex(`T = ${fmt(st.T, 1)}\\ ^\\circ\\mathrm{C}`);
}

function reset() { t = 0; Q = 0; setX(); draw(); }
const ck = clock({
  step(dt) {
    dt = Math.max(0, dt);
    const left = heatTotal(m(), Ti()) - Q, dq = Math.min(P() * dt, left);
    t += dq / P(); Q += dq;
    draw();
    return !done();
  },
  reset,
  ended: done,
});
$('P').addEventListener('input', draw);
for (const id of ['m', 'Ti']) $(id).addEventListener('input', () => { ck.stop(); reset(); });
reset();
