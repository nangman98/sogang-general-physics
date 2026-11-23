// 9장 "충격량" 시뮬레이션(공용 틀 core/simshell.js). 반지름 11 cm인 고무공(질량 m)이 처음 속도 v_i(< 0)로 왼쪽 벽을 향해 날아와
// t = 20 ms에 벽에 닿고, 충돌 시간 Δt 동안 벽에서 힘 F(t)를 받아 나중 속도 v_f로 되나온다(교재 9.4, 그림 9.4.2–9.4.3). +x는 오른쪽이다.
// 힘은 넓이가 J = m(v_f − v_i)인 반 사인 꼴이다(momentum.js ball). 위치·속도·힘은 모두 정확한 식으로 계산한다.
// 왼쪽 장면은 벽과 공, 속도 v(파랑), 벽이 공에 주는 힘 F(주황) 화살표다. 공은 중심이 벽에서 반지름보다 가까워지면 부피를 지키며 납작해진다.
// 오른쪽은 같은 시간축(ms)의 F-t, p-t 그래프다. F-t 그래프는 지금까지의 넓이(= J, 9.4.3)를 칠하고, 넓이가 같은 높이 F_avg, 너비 Δt인
// 직사각형(9.4.8)을 점선으로 그린다. p-t 그래프에는 충돌 뒤 처음과 나중 운동량의 차 Δp를 진한 빨강 화살표로 단다.
// 힘 화살표 배율은 충돌 시간이 가장 짧을 때(2 ms)의 최대 힘이 장면 폭의 40%가 되도록 정한다. 그래서 Δt를 늘리면 화살표가 짧아진다.
// Δt는 slider나 F-t 그래프의 F_avg 직사각형 오른쪽 위 손잡이를 좌우로 끌어 바꾼다(1 ms 단위).
// m, v_i, v_f를 그대로 두고 Δt만 바꾸면 바로 앞 Δt의 F(t) 곡선을 회색 점선으로 남겨 넓이를 견주게 한다.
// v_f는 v_i의 크기를 넘지 못한다(되튈 때 빨라지지 않는다). 공·화살표·글자는 장면 높이에 맞춰 함께 키운다(배율 K, 1.8배까지).
import { ball, peakForce, avgForce } from './momentum.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, span, stepOf, minus, qty } from '../../core/simshell.js';

const R = 0.11, TC = 0.02, T_END = 0.05, DT_MIN = 0.002, X_VIEW = 0.46;   // m, s
const $ = id => document.getElementById(id);
const par = () => ({ m: Number($('m').value), vi: Number($('vi').value), vf: Number($('vf').value), dt: Number($('dt').value) / 1000, tc: TC, R });
const J = p => p.m * (p.vf - p.vi);
const IT = s => `<tspan font-style="italic" font-family="Times New Roman, serif">${s}</tspan>`;
const SUB = (b, s) => `${b}<tspan baseline-shift="sub" font-size="0.72em">${s}</tspan>`;
let t = 0, ghost = null, last = null;   // ghost는 견줄 앞 Δt(s), last는 지난번 설정
let S = null, G = null;   // 장면과 그래프. 화면 크기가 바뀌면 stage가 다시 만든다.

$('pval').innerHTML = tex('\\Delta p = 0.00\\ \\mathrm{kg\\cdot m/s}'); $('Jval').innerHTML = tex('J = 0.00\\ \\mathrm{N\\cdot s}');
$('Aval').innerHTML = tex('F_{avg} = 0000\\ \\mathrm{N}');
stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240, w / 330)), q = Math.sqrt(K);
  const ro = document.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect(), RB = ro.bottom - sv.top;
  const WW = 46 * q, GY = h - 16 * q;
  // 1 m의 길이(px). 벽 앞 0.46 m가 장면 폭에 들어가고, 가장 납작할 때(세로 반지름 1.35R)의 공과 위 속도 화살표가 수치 칸 아래에 들어가게 한다.
  const PX = Math.min((w - WW - 16) / X_VIEW, (GY - RB - 52 * q) / (2.7 * R)), CY = GY - 6 - 1.35 * R * PX;
  el('defs').innerHTML = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eef9"/><stop offset="1" stop-color="#f7fafd"/></linearGradient>
    <radialGradient id="rubber" cx="0.35" cy="0.3" r="0.8"><stop offset="0" stop-color="#ff9a8a"/><stop offset="0.45" stop-color="#e0473a"/><stop offset="1" stop-color="#8f1e16"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#sky)' });
  el('rect', { x: 0, y: GY, width: w, height: h - GY, fill: '#ece4d6' });
  el('line', { x1: 0, y1: GY, x2: w, y2: GY, stroke: '#7d6a4f', 'stroke-width': 2.5 });
  // 벽. 벽돌을 엇갈려 쌓는다.
  el('rect', { x: 0, y: 0, width: WW, height: GY, fill: '#c9a48a' });
  const bh = 18 * q;
  for (let r = 0, y = 0; y < GY; r++, y += bh) for (let x = r % 2 ? -WW / 2 : 0; x < WW; x += WW / 1.6)
    el('rect', { x: Math.max(0, x), y, width: Math.min(WW / 1.6, WW - Math.max(0, x)) - 2, height: bh - 2, fill: r % 3 ? '#b5785a' : '#a96a4e', rx: 1 });
  el('line', { x1: WW, y1: 0, x2: WW, y2: GY, stroke: '#5b3a28', 'stroke-width': 2 });
  const g = el('g');
  const body = el('ellipse', { fill: 'url(#rubber)', stroke: '#6e1a12', 'stroke-width': 1.5 }, g);
  const seam = el('path', { fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.75, 'stroke-width': 3 * q }, g);
  const FA = bigArrow(k, COLOR.b, { bw: 9 * K, hl: 18 * K, hw: 24 * K }), VA = bigArrow(k, COLOR.vel, { bw: 7 * K, hl: 16 * K, hw: 19 * K });
  const FL = k.label('b', 'F'), VL = k.label('vel', 'v');
  for (const l of [FL, VL]) { l.setAttribute('font-size', 22 * q); l.setAttribute('stroke', '#ffffff'); l.setAttribute('stroke-width', 4); l.setAttribute('paint-order', 'stroke'); }
  S = { el, set, K, q, w, WW, PX, CY, GY, body, seam, FA, VA, FL, VL, VK: Math.min(10 * K, 0.9 * R * PX / 4) };   // 속도 화살표 1 m/s당 10K px(8 m/s가 공 지름의 90%를 넘지 않게)
  draw();
});

// timeGraphs(core/simshell.js)와 같은 모양의 그래프 칸. 시간축이 ms이고 10 ms마다 눈금을 단다. 칸마다 칠하기 층(under)을 둔다.
function panels(k, { w, h, list, gap = 30 }) {
  const { el, set } = k;
  const L = 64, Rt = w - 24, top = 24, bottom = h - 40, ph = (bottom - top - gap * (list.length - 1)) / list.length;
  const gx = u => L + (Rt - L) * u / T_END;
  const small = { 'font-size': 13, fill: '#555555' };
  const P = list.map((p, i) => {
    const T = top + i * (ph + gap), B = T + ph, q = { ...p, T, B, lo: -1, hi: 1, ticks: el('g'), under: el('g') };
    q.gy = v => { const pad = 0.08 * (q.hi - q.lo); return B - (B - T) * (v - q.lo + pad) / (q.hi - q.lo + 2 * pad); };
    el('rect', { x: L, y: T, width: Rt - L, height: B - T, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.2 });
    for (let ms = 0; ms <= T_END * 1000 + 1e-9; ms += 10) {
      el('line', { x1: gx(ms / 1000), y1: B, x2: gx(ms / 1000), y2: B + 5, stroke: COLOR.ink });
      if (i === list.length - 1) el('text', { x: gx(ms / 1000), y: B + 19, 'text-anchor': 'middle', ...small }).textContent = String(ms);
    }
    if (i === list.length - 1) el('text', { x: Rt, y: B + 36, 'text-anchor': 'end', 'font-size': 16 }).innerHTML = qty('t', 'ms');
    el('text', { x: L, y: T - 8, 'font-size': 16, fill: p.color }).innerHTML = p.name;
    q.zero = el('line', { x1: L, x2: Rt, stroke: '#d0d0d0' });
    q.trail = el('polyline', { fill: 'none', stroke: p.color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
    q.dot = el('circle', { r: 4.5, fill: p.color });
    return q;
  });
  const cursor = el('line', { y1: top, y2: bottom, stroke: '#8a8a8a', 'stroke-dasharray': '4 4' });
  return {
    P, gx, L, Rt,
    range(key, lo, hi) {
      const q = P.find(p => p.key === key); q.lo = lo; q.hi = hi; q.ticks.replaceChildren();
      const st = stepOf(lo, hi);
      for (let v = Math.ceil(lo / st - 1e-9) * st; v <= hi + 1e-9; v += st) {
        el('line', { x1: L - 5, y1: q.gy(v), x2: L, y2: q.gy(v), stroke: COLOR.ink }, q.ticks);
        el('text', { x: L - 9, y: q.gy(v) + 4, 'text-anchor': 'end', ...small }, q.ticks).textContent = minus(+v.toPrecision(6));
      }
      set(q.zero, { y1: q.gy(0), y2: q.gy(0) }); q.zero.style.display = lo < 0 && hi > 0 ? '' : 'none';
    },
    draw(series, now) {
      for (const q of P) {
        const s = series[q.key];
        q.trail.setAttribute('points', s.map(([u, v]) => `${gx(u).toFixed(1)},${q.gy(v).toFixed(1)}`).join(' '));
        const [u, v] = s[s.length - 1];
        set(q.dot, { cx: gx(u), cy: q.gy(v) });
      }
      set(cursor, { x1: gx(now), x2: gx(now) });
    },
  };
}
stage($('graphs'), k => {
  G = panels(k, { w: k.w, h: k.h, list: [
    { key: 'F', name: qty('F', 'N'), color: COLOR.b },
    { key: 'p', name: qty('p', 'kg·m/s'), color: COLOR.vel },
  ] });
  const [PF, Pp] = G.P;
  G.area = k.el('polygon', { fill: COLOR.b, 'fill-opacity': 0.22 }, PF.under);
  G.ghost = k.el('polyline', { fill: 'none', stroke: '#9a9a9a', 'stroke-width': 1.8, 'stroke-dasharray': '5 4' }, PF.under);
  G.ghostL = k.el('text', { 'font-size': 13, fill: '#7a7a7a', 'text-anchor': 'middle' }, PF.under);
  G.avg = k.el('polyline', { fill: 'none', stroke: '#6a6a6a', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }, PF.under);
  G.avgL = k.el('text', { 'font-size': 16, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#4a4a4a' }, PF.under);
  G.avgL.innerHTML = SUB('F', 'avg');
  G.JL = k.el('text', { 'font-size': 20, 'font-style': 'italic', 'font-weight': 700, 'font-family': 'Times New Roman, serif', fill: '#9a3f00', 'text-anchor': 'middle' }, PF.under);
  G.JL.textContent = 'J';
  G.pi = k.el('line', { stroke: COLOR.vel, 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }, Pp.under);
  G.dp = bigArrow(k, COLOR.c, { bw: 5, hl: 12, hw: 14 });
  G.dpL = k.label('c', ''); G.dpL.innerHTML = 'Δ<tspan font-style="italic">p</tspan>'; G.dpL.setAttribute('text-anchor', 'start'); G.dpL.setAttribute('font-size', 19);
  // F_avg 직사각형 오른쪽 위 모서리 손잡이. 좌우로 끌면 충돌 시간 Δt가 바뀐다(1 ms 단위).
  G.grip = k.el('circle', { r: 8, fill: '#ffffff', stroke: COLOR.b, 'stroke-width': 3, style: 'cursor: ew-resize' });
  G.grip.addEventListener('pointerdown', ev => { ev.preventDefault(); ck.stop(); gdrag = true; dragFrom = par().dt; $('graphs').setPointerCapture(ev.pointerId); });
  ranges(); draw();
});
// F 세로축은 지금 곡선과 회색 곡선의 최대 힘을 담는 끝값, p 세로축은 처음과 나중 운동량을 담는 1·2·5 끝값이다.
function ranges() {
  if (!G) return;
  const p = par();
  G.range('F', 0, niceUp(peakForce(J(p), Math.min(p.dt, ghost ?? p.dt))));
  G.range('p', ...span(p.m * p.vi, p.m * p.vf, 0.5));
}
// 1·2·2.5·5 × 10^k 가운데 v 이상인 가장 작은 값. 힘 축이 너무 비지 않게 2.5도 쓴다.
function niceUp(v) {
  const e = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 2.5, 5, 10].map(d => d * e).find(c => c >= v - 1e-9);
}

function draw() {
  if (!S || !G) return;
  const p = par(), b = ball(p, t), j = J(p), { K, q, WW, PX, CY } = S;
  // 공. 중심이 벽에서 R보다 가까우면 가로 반지름을 그 거리로 줄이고, 부피를 지키도록 세로 반지름을 늘린다(rx·ry² = R³).
  const Rp = R * PX, X = WW + b.x * PX, rx = Math.min(Rp, b.x * PX), ry = Rp * Math.sqrt(Rp / rx);
  S.set(S.body, { cx: X, cy: CY, rx, ry });
  S.set(S.seam, { d: `M${(X - rx * 0.55).toFixed(1)},${(CY - ry * 0.83).toFixed(1)} Q${(X + rx * 0.35).toFixed(1)},${CY.toFixed(1)} ${(X - rx * 0.55).toFixed(1)},${(CY + ry * 0.83).toFixed(1)}` });
  // 벽이 공에 주는 힘. 벽 면에서 공 쪽(+x)으로. 길이는 Δt = 2 ms일 때의 최대 힘이 장면 폭의 40%다.
  const FK = 0.4 * (S.w - WW) / peakForce(j, DT_MIN), fl = b.F * FK;
  S.FA.set(WW, CY, WW + fl, CY); S.set(S.FL, { x: WW + fl + 18 * q, y: CY - 14 * q }); S.FL.style.display = fl > 4 ? '' : 'none';
  // 속도 화살표는 공 위에 가운데를 맞춰 그린다(벽 쪽으로 뻗어도 벽을 넘지 않는다). 이름은 화살표 위에 단다.
  const vy = CY - ry - 22 * q, vl = b.v * S.VK;
  S.VA.set(X - vl / 2, vy, X + vl / 2, vy); S.set(S.VL, { x: X, y: vy - 14 * q }); S.VL.style.display = Math.abs(vl) > 3 ? '' : 'none';
  // 그래프. F와 p는 정확한 식이라 0.2 ms마다 다시 찍는다.
  const n = Math.max(1, Math.ceil(t / 0.0002)), us = Array.from({ length: n + 1 }, (_, i) => t * i / n);
  const Fs = us.map(u => [u, ball(p, u).F]), ps = us.map(u => [u, p.m * ball(p, u).v]);
  G.draw({ F: Fs, p: ps }, t);
  const [PF, Pp] = G.P, gx = G.gx;
  const fill = us.filter(u => u >= p.tc).map(u => `${gx(u).toFixed(1)},${PF.gy(ball(p, u).F).toFixed(1)}`);
  G.area.setAttribute('points', t > p.tc ? [`${gx(p.tc).toFixed(1)},${PF.gy(0).toFixed(1)}`, ...fill, `${gx(t).toFixed(1)},${PF.gy(0).toFixed(1)}`].join(' ') : '');
  const curve = d => Array.from({ length: 121 }, (_, i) => { const u = p.tc + d * i / 120; return `${gx(u).toFixed(1)},${PF.gy(ball({ ...p, dt: d }, u).F).toFixed(1)}`; }).join(' ');
  G.ghost.setAttribute('points', ghost ? curve(ghost) : '');
  S.set(G.ghostL, { x: gx(p.tc + (ghost ?? 0) / 2), y: PF.gy(peakForce(j, ghost ?? 1)) - 6 }); G.ghostL.textContent = ghost ? `${fmt(ghost * 1000, 0)} ms` : '';
  const Fa = avgForce(j, p.dt), y0 = PF.gy(0), ya = PF.gy(Fa);
  G.avg.setAttribute('points', `${gx(p.tc)},${y0} ${gx(p.tc)},${ya} ${gx(p.tc + p.dt)},${ya} ${gx(p.tc + p.dt)},${y0}`);
  S.set(G.avgL, { x: gx(p.tc + p.dt) + 12, y: ya + 5 }); S.set(G.grip, { cx: gx(p.tc + p.dt), cy: ya });
  const done = b.J / (j || 1);
  S.set(G.JL, { x: gx(p.tc + p.dt / 2), y: (y0 + ya) / 2 + 12 }); G.JL.style.display = done > 0.6 && y0 - ya > 22 ? '' : 'none';
  S.set(G.pi, { x1: G.L, x2: G.Rt, y1: Pp.gy(p.m * p.vi), y2: Pp.gy(p.m * p.vi) });
  const after = t >= p.tc + p.dt - 1e-12, xa = gx(Math.min(T_END, p.tc + p.dt) + 0.004);
  G.dp.set(xa, Pp.gy(p.m * p.vi), xa, Pp.gy(p.m * p.vf)); G.dp.g.style.display = after && j > 0 ? '' : 'none';
  S.set(G.dpL, { x: xa + 8, y: (Pp.gy(p.m * p.vi) + Pp.gy(p.m * p.vf)) / 2 + 6 }); G.dpL.style.display = after && j > 0 ? '' : 'none';
  $('tval').innerHTML = tex(`t = ${fmt(t * 1000, 1)}\\ \\mathrm{ms}`);
  $('mval').innerHTML = tex(`${fmt(p.m, 2)}\\ \\mathrm{kg}`);
  $('vival').innerHTML = tex(`${fmt(p.vi)}\\ \\mathrm{m/s}`);
  $('vfval').innerHTML = tex(`${fmt(p.vf)}\\ \\mathrm{m/s}`);
  $('dtval').innerHTML = tex(`${fmt(p.dt * 1000, 0)}\\ \\mathrm{ms}`);
  $('pval').innerHTML = tex(`\\textcolor{#840025}{\\Delta p = ${fmt(p.m * b.v - p.m * p.vi, 2)}\\ \\mathrm{kg\\cdot m/s}}`);
  $('Jval').innerHTML = tex(`J = ${fmt(b.J, 2)}\\ \\mathrm{N\\cdot s}`);
  $('Aval').innerHTML = tex(`F_{avg} = ${fmt(Fa, 0)}\\ \\mathrm{N}`);
}

// 끄는 동안 손잡이의 시각에서 충돌 시작 시각을 뺀 값이 Δt다.
let gdrag = false, dragFrom = null;   // 끌기를 시작할 때의 Δt(s). 끄는 동안 회색 곡선으로 남긴다.
$('graphs').addEventListener('pointermove', ev => {
  if (!gdrag || !G) return;
  const sv = $('graphs'), pt = sv.createSVGPoint(); pt.x = ev.clientX; pt.y = ev.clientY;
  const X = pt.matrixTransform(sv.getScreenCTM().inverse()).x, u = (X - G.L) / (G.Rt - G.L) * T_END;
  const ms = Math.max(2, Math.min(12, Math.round((u - TC) * 1000)));
  if (ms !== Number($('dt').value)) { $('dt').value = ms; changed(); }
});
for (const e of ['pointerup', 'pointercancel']) $('graphs').addEventListener(e, () => { gdrag = false; });

function reset() { t = 0; draw(); }
// 설정이 바뀌면 처음으로. m, v_i, v_f가 그대로이고 Δt만 바뀌었으면 앞 Δt를 회색 곡선으로 남긴다.
function changed() {
  ck.stop();
  if (Math.abs(Number($('vf').value)) > Math.abs(Number($('vi').value))) $('vf').value = -Number($('vi').value);
  const p = par(), same = last && last.m === p.m && last.vi === p.vi && last.vf === p.vf;
  ghost = same && last.dt !== p.dt ? (gdrag && dragFrom !== p.dt ? dragFrom : last.dt) : same ? ghost : null;
  last = p; ranges(); reset();
}
const ck = clock({
  step(dt) {
    t = Math.min(T_END, t + dt);
    draw();
    return t < T_END;
  },
  reset,
  ended: () => t >= T_END,
});
for (const id of ['m', 'vi', 'vf', 'dt']) $(id).addEventListener('input', changed);
last = par(); ranges(); reset();
