// 7장 "일과 운동에너지" 시뮬레이션(공용 틀 core/simshell.js). 마찰 없는 수평 철사(+x 쪽)를 따라 처음 속력 v_0으로 미끄러지는 구슬(질량 m = 1.0 kg)에
// 철사와 각 φ를 이루는 일정한 힘 F가 작용한다(교재 그림 7.2.1의 배치). 철사 방향 성분 F_x = F cos φ만 일을 하고 철사에 수직인 성분은 일을 하지 않는다.
// 변위 d 동안 힘이 한 일은 W = Fd cos φ (7.2.5)이고 운동에너지 변화와 같다. ΔK = K_f − K_i = W (7.2.8).
// 왼쪽 장면은 철사와 구슬, F(주황)와 그 성분 F_x(주황 점선), 각 φ, 구슬의 속도 v(파랑), 출발점에서 잰 변위 d(검정, 길이를 m로 적는다)다.
// 위쪽 막대는 교재 그림의 운동에너지 눈금이다(넓은 화면은 읽기 칸 오른쪽, 좁은 화면은 읽기 칸 아래). 채운 길이가 지금 K이고, 점선이 K_i, 그 위 화살표가 K_i에서 K_f까지 바뀐 양 W다.
// 오른쪽은 같은 시간축의 K-t 그래프(K_i 점선)와 ΔK, W를 겹쳐 그린 그래프다. 두 선은 늘 포개진다.
// F와 φ는 slider나 F 화살표 끝 손잡이로 바꾼다(0.1 N, 5° 단위). 재생 중에 바꿔도 이어지며 그때부터의 일이 더해진다. v_0을 바꾸면 처음으로 돌아간다.
// 구슬이 철사 끝(출발점에서 4 m)에 닿거나, φ > 90°라 느려지다 멈추거나, 6 s가 지나면 멈춘다. 멈춘 뒤에 φ를 그대로 두면 d의 방향이 바뀌므로 거기서 끝낸다.
// 힘 화살표는 2 N이 ARROW px이고 구슬·화살표·글자는 장면 높이에 맞춰 함께 키운다(배율 K).
// 한 프레임 안에서 힘이 일정하므로 x += v dt + a dt²/2, v += a dt로 정확히 적분하고 멈춤·끝 시각은 따로 풀어 그 자리에서 끊는다(energy.js bead).
import { kinetic, bead } from './energy.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, stepOf, minus, qty } from '../../core/simshell.js';
import { paints, sym, gsub, panel, guide } from './scenery.js';

const T_END = 6, M = 1, L = 4, F_MAX = 2, RW = 270;   // L은 철사 길이(m), RW는 읽기 칸(왼쪽 위)의 대략 폭(px)
const $ = id => document.getElementById(id);
const F = () => Number($('F').value), phi = () => Number($('phi').value) * Math.PI / 180, v0 = () => Number($('v0').value);
const Fx = () => F() * Math.cos(phi());
let t = 0, x = 0, v = 1, W = 0, done = false, hist = [{ t: 0, K: 0.5, W: 0 }], grab = false;
const R = { K: [0, 5], dK: [0, 5], gauge: 5 };
let S = null, GR = null;   // 장면과 그래프. 화면 크기가 바뀌면 stage가 다시 만든다.

stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240)), FY = h - 14 * K, WY = h - 106 * K;
  // 운동에너지 눈금 막대 자리. 읽기 칸 오른쪽에 들어가면 그 옆에, 아니면(좁은 화면) 읽기 칸 아래에 둔다.
  const side = w - 26 - (RW + 46 * K) >= 180, GX0 = side ? Math.max(RW + 46 * K, 0.4 * w) : 34 * K, GX1 = w - 30, GY = side ? 34 + 20 * K : 136 + 44 * Math.sqrt(K), GH = 16 * K;
  // F 화살표(2 N이 ARROW px)는 철사 양 끝에서 0°나 180°로 그려도 장면 안에 머문다.
  const ARROW = Math.max(50, Math.min(0.2 * w, 120 * K, WY - Math.max(140, GY + GH + 22 * Math.sqrt(K) + 30 * K))), XS = 14 + 22 * K + ARROW, XE = w - XS;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: FY, fill: 'url(#wall7)' });
  el('rect', { x: 0, y: FY, width: w, height: h - FY, fill: 'url(#floor7)' });
  el('line', { x1: 0, y1: FY, x2: w, y2: FY, stroke: '#8a7d66', 'stroke-width': 2 });
  // 기둥 둘과 철사. 기둥은 바닥판에 서 있고 철사는 기둥 위 고리에 매여 있다.
  for (const px of [14 + 5 * K, w - 14 - 5 * K]) {
    el('rect', { x: px - 4 * K, y: WY - 14 * K, width: 8 * K, height: FY - WY + 14 * K, rx: 2, fill: 'url(#steel7)', stroke: '#5f6973', 'stroke-width': 1 });
    el('rect', { x: px - 11 * K, y: FY - 5 * K, width: 22 * K, height: 5 * K, rx: 1.5, fill: 'url(#steelv7)', stroke: '#5f6973', 'stroke-width': 1 });
    el('circle', { cx: px, cy: WY, r: 4 * K, fill: 'none', stroke: '#5f6973', 'stroke-width': 1.6 * K });
  }
  el('line', { x1: 14 + 5 * K, y1: WY, x2: w - 14 - 5 * K, y2: WY, stroke: '#6b7580', 'stroke-width': 2 * K });
  // 출발점 표시(철사 위 눈금)와 처음 구슬 자리(점선 원).
  const r = 12 * K;
  el('line', { x1: XS, y1: WY - 18 * K, x2: XS, y2: WY + 18 * K, stroke: '#8a8a8a', 'stroke-width': 1.5, 'stroke-dasharray': '3 3' });
  el('circle', { cx: XS, cy: WY, r, fill: 'none', stroke: '#9a8a70', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' });
  // 운동에너지 눈금 막대(오른쪽 위).
  el('rect', { x: GX0, y: GY, width: GX1 - GX0, height: GH, rx: 3, fill: '#ffffff', stroke: '#9a9a9a', 'stroke-width': 1.2 });
  const gfill = el('rect', { x: GX0, y: GY, height: GH, rx: 3, fill: COLOR.c, opacity: 0.85 });
  const gticks = el('g');
  const gKi = el('line', { y1: GY - 6, y2: GY + GH + 6, stroke: COLOR.ink, 'stroke-width': 1.8, 'stroke-dasharray': '4 3' });
  const gW = bigArrow(k, COLOR.b, { bw: 4 * K, hl: 10 * K, hw: 12 * K });
  const lab = sym(k, COLOR.c, 'K', '', 22 * K); set(lab, { x: GX0 - 10 * K, y: GY + GH / 2 + 8 * K }); lab.setAttribute('text-anchor', 'end');
  S = { el, set, toSvg: k.toSvg, K, w, h, WY, XS, P: (XE - XS) / L, KF: ARROW / F_MAX, r, GX0, GX1, GY, GH, gfill, gticks, gKi, gW,
    gKiLab: sym(k, COLOR.ink, 'K', 'i', 15 * Math.sqrt(K)), gWLab: sym(k, COLOR.b, 'W', '', 17 * Math.sqrt(K)),
    arc: el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.5 }), phiLab: sym(k, COLOR.ink, 'φ', '', 16 * K),
    drop: el('line', { stroke: '#8a8a8a', 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }), Fx: k.arrow('b', 2.6, '7 5'),
    d: k.arrow('ink', 2), dLab: sym(k, COLOR.ink, 'd', '', 18 * K),
    bead: el('g'),
    AR: { F: bigArrow(k, COLOR.b, { bw: 8 * K, hl: 18 * K, hw: 22 * K }), v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 15 * K, hw: 18 * K }) },
    LB: { F: sym(k, COLOR.b, 'F', '', 20 * K), Fx: sym(k, COLOR.b, 'F', 'x', 18 * K), v: sym(k, COLOR.vel, 'v', '', 20 * K) } };
  S.LB.v.setAttribute('text-anchor', 'end');
  // 구슬. 가운데 구멍으로 철사가 지나간다.
  el('circle', { r, fill: 'url(#bead7)', stroke: '#6e420f', 'stroke-width': 1.2 }, S.bead);
  el('ellipse', { cx: 0, cy: 0, rx: 0.3 * r, ry: 0.22 * r, fill: '#5a3a12' }, S.bead);
  el('line', { x1: -0.3 * r, y1: 0, x2: 0.3 * r, y2: 0, stroke: '#6b7580', 'stroke-width': 2 * K }, S.bead);
  el('ellipse', { cx: -0.38 * r, cy: -0.45 * r, rx: 0.25 * r, ry: 0.14 * r, fill: '#ffffff', opacity: 0.75 }, S.bead);
  S.bead.parentNode.insertBefore(S.bead, S.AR.F.g);
  // F 화살표 끝 손잡이. 누르면 장면 svg가 포인터를 잡아, 끄는 동안 장면을 다시 그려도 끌기가 이어진다.
  S.grip = el('circle', { r: 9 * K, fill: '#ffffff', 'fill-opacity': 0.35, stroke: COLOR.b, 'stroke-width': 3, style: 'cursor: grab' });
  S.grip.addEventListener('pointerdown', ev => { ev.preventDefault(); grab = true; S.grip.style.cursor = 'grabbing'; $('scene').setPointerCapture(ev.pointerId); });
  drawGauge(); draw();
});
// 끄는 동안 F는 구슬에서 손잡이까지 거리, φ는 +x 쪽과 이루는 각(0–180°)이다. 철사 아래로 끌면 철사 위 0° 또는 180°에 붙는다.
$('scene').addEventListener('pointermove', ev => {
  if (!grab || !S) return;
  const p = S.toSvg(ev), dx = p.x - (S.XS + x * S.P), dy = Math.max(0, S.WY - p.y);
  const f = Math.min(F_MAX, Math.round(Math.hypot(dx, dy) / S.KF * 10) / 10), a = Math.round(Math.atan2(dy, dx) * 180 / Math.PI / 5) * 5;
  let changed = false;
  if (f !== F()) { $('F').value = f; changed = true; }
  if (f > 0 && a !== Number($('phi').value)) { $('phi').value = a; changed = true; }
  if (changed) $('F').dispatchEvent(new Event('input'));
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { grab = false; if (S) S.grip.style.cursor = 'grab'; });

stage($('graphs'), k => {
  const it = (c, s) => `<tspan fill="${c}" font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">${s}</tspan>`;
  GR = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'K', name: qty('K', 'J'), color: COLOR.c },
    { key: 'dK', name: `${it(COLOR.c, 'ΔK')}<tspan fill="${COLOR.ink}">, </tspan>${it(COLOR.b, 'W')} <tspan fill="${COLOR.ink}">(J)</tspan>`, color: COLOR.c },
  ] });
  GR.k = k;
  GR.Ki = guide(k, COLOR.ink, gsub('K', 'i'), panel({ w: k.w, h: k.h, n: 2, i: 0, tEnd: T_END }, 0, 1), true);
  GR.Wline = k.el('polyline', { fill: 'none', stroke: COLOR.b, 'stroke-width': 3, 'stroke-dasharray': '9 7', 'stroke-linejoin': 'round' });
  for (const key of ['K', 'dK']) GR.range(key, ...R[key]);
  draw();
});

// 지금 F, φ가 끝까지 유지될 때 남은 운동에서 K와 W가 지나는 구간으로 그래프 축과 눈금 막대 끝값을 정한다. fresh가 아니면 좁히지 않는다.
// F_x ≥ 0이면 철사 끝까지 일이 더해지고, F_x < 0이면 구슬이 멈출 때까지 지금 K가 모두 빠져나간다.
function setRanges(fresh) {
  const Ki = kinetic(M, v0()), K = kinetic(M, v), Wend = Fx() >= 0 ? W + Fx() * (L - x) : W - K;
  const Ks = [Ki, K, Ki + Wend, ...hist.map(p => p.K)], Ws = [0, W, Wend, ...hist.map(p => p.W)];
  const want = { K: span(0, Math.max(...Ks), 1), dK: span(Math.min(...Ws), Math.max(...Ws), 1) };
  for (const key of ['K', 'dK']) {
    const r = fresh ? want[key] : [Math.min(R[key][0], want[key][0]), Math.max(R[key][1], want[key][1])];
    if (r[0] !== R[key][0] || r[1] !== R[key][1]) { R[key] = r; GR?.range(key, ...r); }
  }
  R.gauge = R.K[1];
  drawGauge();
}
function drawGauge() {
  if (!S) return;
  const { el, GX0, GX1, GY, GH, gticks, K } = S, top = R.gauge, st = stepOf(0, top);
  gticks.replaceChildren();
  for (let u = 0; u <= top + 1e-9; u += st) {
    const X = GX0 + (GX1 - GX0) * u / top;
    el('line', { x1: X, y1: GY + GH, x2: X, y2: GY + GH + 5, stroke: '#6b6b6b', 'stroke-width': 1.2 }, gticks);
    el('text', { x: X, y: GY + GH + 19 * Math.sqrt(K), 'text-anchor': 'middle', 'font-size': 12 * Math.sqrt(K), fill: '#4a4a4a' }, gticks).textContent = minus(u);
  }
  el('text', { x: GX1 + 6, y: GY + GH / 2 + 5, 'font-size': 13 * Math.sqrt(K), fill: '#4a4a4a' }, gticks).textContent = 'J';
}

function draw() {
  if (!S || !GR) return;
  const { K, WY, XS, P, KF, set } = S, show = (e, on) => { e.style.display = on ? '' : 'none'; };
  const X = XS + x * P, a = phi(), Fl = F() * KF, tx = X + Fl * Math.cos(a), ty = WY - Fl * Math.sin(a), Ki = kinetic(M, v0()), Kf = kinetic(M, v);
  set(S.bead, { transform: `translate(${X.toFixed(1)},${WY.toFixed(1)})` });
  // 힘 F와 그 성분. F_x는 철사를 따라, 끝에서 F 끝까지 점선을 내린다.
  S.AR.F.set(X, WY, tx, ty);
  set(S.grip, { cx: tx, cy: ty });
  // F가 짧으면 이름이 구슬과 손잡이에 얹히므로 손잡이 바깥(구슬 중심에서 r + 30K 이상)으로 민다.
  const LF = Math.max(Fl + 18 * K, S.r + 30 * K);
  set(S.LB.F, { x: X + Math.cos(a) * LF, y: WY - Math.sin(a) * LF + 7 * K }); show(S.LB.F, Fl >= 1);
  const comp = Math.abs(tx - X) > 6 * K && Math.sin(a) > 0.05;   // 0°, 180°이면 F_x가 F 자체라 따로 그리지 않는다
  set(S.Fx, { x1: X, y1: WY, x2: tx, y2: WY }); show(S.Fx, comp);
  set(S.LB.Fx, { x: tx, y: WY + 27 * K }); show(S.LB.Fx, comp);
  set(S.drop, { x1: tx, y1: ty, x2: tx, y2: WY }); show(S.drop, Fl >= 1 && Math.sin(a) > 0.05 && Math.abs(Math.cos(a)) > 0.05);
  // 각 φ. +x 쪽에서 F까지 반시계로 잰다.
  const ra = Math.min(30 * K, 0.7 * Fl);
  S.arc.setAttribute('d', `M${(X + ra).toFixed(1)},${WY} A${ra},${ra} 0 0 0 ${(X + ra * Math.cos(a)).toFixed(1)},${(WY - ra * Math.sin(a)).toFixed(1)}`);
  show(S.arc, Fl >= 1 && a > 0.01); show(S.phiLab, Fl >= 1 && a > 0.01);
  const Lp = Math.max(ra + 12 * K, S.r + 10 * K);   // 호가 구슬 안에 들 만큼 작아도 이름은 구슬 바깥
  set(S.phiLab, { x: X + Lp * Math.cos(a / 2), y: WY - Lp * Math.sin(a / 2) + 6 * K });
  // 속도 v(철사 아래)와 변위 d(그 아래).
  const yv = WY + 46 * K, vl = 16 * K * v;
  S.AR.v.set(X, yv, X + vl, yv);
  set(S.LB.v, { x: X - 10 * K, y: yv + 7 * K }); show(S.LB.v, vl >= 1);
  const yd = WY + 78 * K;
  set(S.d, { x1: XS, y1: yd, x2: X, y2: yd }); show(S.d, X - XS > 8 * K);
  S.dLab.innerHTML = `d<tspan font-style="normal" font-weight="400"> = ${fmt(x, 2)} m</tspan>`;
  // d 이름은 보통 화살표 가운데 위. 구슬이 출발점 가까이 있어 위쪽 v 이름과 닿으면 화살표 끝 오른쪽 같은 줄로 옮긴다.
  const dx = Math.max(XS + 50 * K, (XS + X) / 2), dw = S.dLab.getBBox().width, nearV = vl >= 1 && dx + dw / 2 > X - 10 * K - 16 * K;
  S.dLab.setAttribute('text-anchor', nearV ? 'start' : 'middle');
  set(S.dLab, nearV ? { x: X + 10 * K, y: yd + 6 * K } : { x: dx, y: yd - 8 * K }); show(S.dLab, x > 0);
  // 운동에너지 눈금 막대. 채운 길이가 K_f, 점선이 K_i, 위 화살표가 W.
  const gx = u => S.GX0 + (S.GX1 - S.GX0) * Math.min(1, u / R.gauge), XKi = gx(Ki), XKf = gx(Kf);
  set(S.gfill, { width: Math.max(0, XKf - S.GX0) });
  set(S.gKi, { x1: XKi, x2: XKi }); set(S.gKiLab, { x: XKi, y: S.GY - 12 });
  const yW = S.GY - 26 * Math.sqrt(K);
  S.gW.set(XKi, yW, XKf, yW); set(S.gWLab, { x: (XKi + XKf) / 2, y: yW - 9 }); show(S.gWLab, Math.abs(XKf - XKi) >= 2);
  // 그래프. ΔK = K − K_i는 칸 1의 실선, W는 그 위의 주황 점선이다.
  GR.draw({ K: hist.map(p => [p.t, p.K]), dK: hist.map(p => [p.t, p.K - Ki]) }, t);
  const g0 = panel({ w: GR.k.w, h: GR.k.h, n: 2, i: 0, tEnd: T_END }, ...R.K), g1 = panel({ w: GR.k.w, h: GR.k.h, n: 2, i: 1, tEnd: T_END }, ...R.dK);
  GR.Ki.set(g0.gy(Ki));
  GR.Wline.setAttribute('points', hist.map(p => `${g1.gx(p.t).toFixed(1)},${g1.gy(p.W).toFixed(1)}`).join(' '));
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('Fval').innerHTML = tex(`${fmt(F())}\\ \\mathrm{N}`);
  $('phival').innerHTML = tex(`${fmt(Number($('phi').value), 0)}^\\circ`);
  $('v0val').innerHTML = tex(`${fmt(v0())}\\ \\mathrm{m/s}`);
  $('Kival').innerHTML = tex(`K_i = ${fmt(Ki, 2)}\\ \\mathrm{J}`);
  $('Kfval').innerHTML = tex(`K_f = ${fmt(Kf, 2)}\\ \\mathrm{J}`);
  $('Wval').innerHTML = tex(`\\textcolor{#840025}{W = ${fmt(W, 2)}\\ \\mathrm{J}}`);
}

function reset() {
  t = 0; x = 0; v = v0(); W = 0; done = false; hist = [{ t: 0, K: kinetic(M, v), W: 0 }];
  setRanges(true); draw();
}
const ck = clock({
  step(dt) {
    dt = Math.min(dt, T_END - t);
    const r = bead(x, v, Fx() / M, dt, L);
    W += Fx() * (r.x - x); x = r.x; v = r.v; t += r.h; done = r.end;
    if (T_END - t < 1e-9) t = T_END;
    hist.push({ t, K: kinetic(M, v), W });
    draw();
    return !done && t < T_END;
  },
  reset,
  ended: () => done || t >= T_END,
});
for (const id of ['F', 'phi']) $(id).addEventListener('input', () => {
  if (done || t >= T_END) return reset();
  setRanges(t === 0 && !ck.running); draw();
});
$('v0').addEventListener('input', () => { ck.stop(); reset(); });
reset();
