// 7장 "보존력" 시뮬레이션(공용 틀 core/simshell.js). 마찰 없는 바닥 위 쇠 블록이 왼쪽 벽에 매인 용수철(상수 k) 끝에 붙어 있다.
// x축은 용수철을 따라 놓고 원점은 용수철이 이완된 상태의 블록 왼쪽 면(용수철 끝)이다(교재 그림 7.4.1). 용수철 힘은 F_x = −kx (7.4.2)다.
// 블록 오른쪽 손잡이 막대가 블록을 옮긴다. 재생하면 x_i → x_f → (바닥 끝) → x_f → x_i로 한 토막에 2 s씩 일정한 속력으로 옮긴다.
// 용수철 힘이 한 일 W_s는 지나온 경로를 조각조각 더한 값이다. 조각 x₁ → x₂의 일은 −k(x₁ + x₂)/2 × (x₂ − x₁)이고 힘이 x에 1차라 적분(7.4.4)과 같다.
// 경로가 달라도 x_f에 올 때마다 W_s = ½kx_i² − ½kx_f² (7.4.6)이고, x_i로 돌아오면(닫힌 경로) 0이다(8.1절 보존력).
// 왼쪽 장면은 벽·용수철·블록과 용수철 힘 F_x(주황), 바닥의 x축과 x_i, x_f 표시(끌어서 옮긴다)다.
// 오른쪽은 같은 시간축의 x-t 그래프(x_i, x_f 점선)와 W_s-t 그래프(x_f에서의 값 점선)다. x가 x_f 점선을 지날 때마다 W_s도 같은 점선을 지난다.
// 블록이나 손잡이를 직접 끌면 재생이 멈추고 끄는 경로의 일이 그대로 더해진다(끄는 동안 시간이 실제 빠르기로 흘러 그래프에 남는다).
// 8 s가 다 지난 뒤 블록을 잡으면 그 자리를 새 x_i로 다시 잰다. 끈 뒤에 재생을 누르면 처음부터 정해진 경로를 다시 간다.
// k, x_i, x_f를 바꾸면 처음으로 돌아간다. 힘 화살표는 가장 큰 힘 40 N(k = 100 N/m, |x| = 0.4 m)이 ARROW px이고 장면 높이에 맞춰 함께 키운다(배율 K).
import { springForce, springPiece, stops } from './energy.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, qty } from '../../core/simshell.js';
import { paints, sym, gsub, panel, guide } from './scenery.js';

const LEG = 2, T_END = 4 * LEG, X_LIM = 0.4, F_MAX = 40;
const $ = id => document.getElementById(id);
const k = () => Number($('k').value), xi = () => Number($('xi').value), xf = () => Number($('xf').value);
const path = () => [xi(), xf(), xf() >= 0 ? -X_LIM : X_LIM, xf(), xi()];   // 돌아가는 끝은 x_f에서 먼 쪽 바닥 끝
let t = 0, x = -0.2, W = 0, free = false, hist = [{ t: 0, x: -0.2, W: 0 }], held = null;
const R = { x: [-0.4, 0.4], W: [-5, 5] };
let S = null, GR = null;   // 장면과 그래프. 화면 크기가 바뀌면 stage가 다시 만든다.

stage($('scene'), kit => {
  const { el, set, w, h } = kit;
  // 가로 크기는 좁은 화면에서 Kx로 줄여 x축이 너무 짧아지지 않게 한다.
  const K = Math.max(1, Math.min(1.8, h / 240)), Kx = Math.min(K, w / 330), FY = h - 62 * K, B = 58 * Kx, ROD = 40 * Kx, WX = 26 * Kx, SP = 46 * Kx;
  const P = (w - 10 - WX - 8 * Kx - SP - B - ROD - 12 * Kx) / (2 * X_LIM), X0 = WX + 8 * Kx + SP + X_LIM * P;
  const ARROW = Math.min(0.38 * w, 140 * K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: FY, fill: 'url(#wall7)' });
  el('rect', { x: 0, y: FY, width: w, height: h - FY, fill: 'url(#floor7)' });
  el('line', { x1: 0, y1: FY, x2: w, y2: FY, stroke: '#8a7d66', 'stroke-width': 2 });
  // 벽(빗금 친 콘크리트)과 용수철을 매는 쇠판.
  el('rect', { x: 0, y: 0, width: WX, height: FY, fill: '#c9c3b8' });
  for (let y = -WX; y < FY; y += 14) el('line', { x1: 0, y1: y + WX, x2: WX, y2: y, stroke: '#a49c8f', 'stroke-width': 1.5 });
  el('line', { x1: WX, y1: 0, x2: WX, y2: FY, stroke: '#7d7466', 'stroke-width': 2 });
  const ySp = FY - B / 2;
  el('rect', { x: WX, y: ySp - 16 * Kx, width: 7 * Kx, height: 32 * Kx, rx: 2, fill: 'url(#steelv7)', stroke: '#5f6973', 'stroke-width': 1 });
  // x축 눈금(0.1 m마다)과 숫자(간격이 좁으면 0.2 m마다), 이름. 바닥 오른쪽 아래에 "마찰 없는 바닥".
  const every = 0.1 * P >= 34 * Math.sqrt(K) ? 1 : 2;
  for (let i = -4; i <= 4; i++) {
    const X = X0 + i * 0.1 * P;
    el('line', { x1: X, y1: FY, x2: X, y2: FY + (i === 0 ? 11 : 7) * K, stroke: '#6b5d47', 'stroke-width': i === 0 ? 2.2 : 1.4 });
    if (i % every === 0) el('text', { x: X, y: FY + 21 * K, 'text-anchor': 'middle', 'font-size': 12 * Math.sqrt(K), fill: '#4a3f30' }).textContent = String(+(i / 10).toFixed(1)).replace('-', '−');
  }
  el('text', { x: w - 10, y: h - 8, 'text-anchor': 'end', 'font-size': 12 * Math.sqrt(K), fill: '#6b5d47' }).textContent = '마찰 없는 바닥';
  el('text', { x: w - 8, y: FY + 21 * K, 'text-anchor': 'end', 'font-size': 15 * Math.sqrt(K) }).innerHTML = qty('x', 'm');
  // x_i, x_f 표시. 바닥 위 점선(블록 왼쪽 면이 올 자리)과 바닥 속 핀, 핀 아래 이름. 핀을 끌어 옮긴다.
  const pin = (name, c) => {
    const g = el('g', { style: 'cursor: ew-resize' });
    el('line', { x1: 0, y1: -B - 8 * K, x2: 0, y2: 0, stroke: c, 'stroke-width': 1.6, 'stroke-dasharray': '5 4' }, g);
    el('path', { d: `M0,${26 * K} l${-8 * K},${13 * K} h${16 * K} Z`, fill: c, stroke: '#ffffff', 'stroke-width': 1.2 }, g);
    const lab = el('text', { y: 56 * K, 'text-anchor': 'middle', 'font-size': 17 * Math.sqrt(K), 'font-style': 'italic', 'font-weight': 700, 'font-family': 'Times New Roman, serif', fill: c }, g);
    lab.innerHTML = `x<tspan font-size="0.7em" dy="4">${name}</tspan>`;
    el('rect', { x: -14 * K, y: 20 * K, width: 28 * K, height: 42 * K, fill: 'transparent' }, g);
    return g;
  };
  const pins = { xi: pin('i', '#3d3d3d'), xf: pin('f', '#3d3d3d') };
  const coil = el('path', { fill: 'none', stroke: '#5a6470', 'stroke-width': 2.6 * Kx, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  const coilHi = el('path', { fill: 'none', stroke: '#c9d1d9', 'stroke-width': 0.9 * Kx, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' });
  // 쇠 블록과 손잡이 막대. 블록·막대·손잡이 어디를 잡아도 끌린다.
  const block = el('g', { style: 'cursor: grab' });
  el('rect', { x: B, y: B / 2 - 3 * K, width: ROD, height: 6 * K, rx: 3 * K, fill: 'url(#steelv7)', stroke: '#5f6973', 'stroke-width': 1 }, block);
  el('circle', { cx: B + ROD, cy: B / 2, r: 9 * K, fill: '#3b4652', stroke: '#1f272f', 'stroke-width': 1.2 }, block);
  el('rect', { x: 0, y: 0, width: B, height: B, rx: 3, fill: 'url(#steel7)', stroke: '#4c565f', 'stroke-width': 1.5 }, block);
  el('rect', { x: 0, y: 0, width: B, height: 6 * K, rx: 3, fill: '#ffffff', opacity: 0.35 }, block);
  for (const [a, b] of [[0.18, 0.2], [0.82, 0.2], [0.18, 0.82], [0.82, 0.82]]) el('circle', { cx: a * B, cy: b * B, r: 2.4 * K, fill: '#6f7a85' }, block);
  S = { el, set, toSvg: kit.toSvg, K, Kx, w, h, FY, B, P, X0, WX, ySp, KF: ARROW / F_MAX, coil, coilHi, block, pins,
    AR: { F: bigArrow(kit, COLOR.b, { bw: 8 * K, hl: 18 * K, hw: 22 * K }) }, LB: { F: sym(kit, COLOR.b, 'F', 'x', 20 * K) } };
  // 누르면 장면 svg가 포인터를 잡는다. 끄는 동안 장면을 다시 그려도 끌기가 이어진다.
  block.addEventListener('pointerdown', ev => {
    ev.preventDefault(); ck.stop();
    if (t >= T_END) { x = Math.round(x * 100) / 100; $('xi').value = x; t = 0; W = 0; hist = [{ t: 0, x, W: 0 }]; setRanges(true); }
    free = true; held = { what: 'block', dx: S.toSvg(ev).x - (S.X0 + x * S.P) };
    $('scene').setPointerCapture(ev.pointerId); block.style.cursor = 'grabbing';
    last = performance.now(); requestAnimationFrame(tick);
  });
  for (const id of ['xi', 'xf']) pins[id].addEventListener('pointerdown', ev => { ev.preventDefault(); held = { what: id }; $('scene').setPointerCapture(ev.pointerId); });
  draw();
});
// 블록을 끄는 동안 시간은 실제 빠르기로 흐르고 8 s까지 그래프에 남는다.
let last = 0;
function tick(now) {
  if (held?.what !== 'block') return;
  const dt = Math.max(0, Math.min(0.1, (now - last) / 1000)); last = Math.max(last, now);
  if (t < T_END) { t = Math.min(T_END, t + dt); hist.push({ t, x, W }); }
  draw();
  requestAnimationFrame(tick);
}
$('scene').addEventListener('pointermove', ev => {
  if (!held || !S) return;
  const p = S.toSvg(ev);
  if (held.what === 'block') {
    const nx = Math.max(-X_LIM, Math.min(X_LIM, (p.x - held.dx - S.X0) / S.P));
    W += springPiece(k(), x, nx); x = nx;
    draw();
  } else {
    const v = Math.max(-X_LIM, Math.min(X_LIM, Math.round((p.x - S.X0) / S.P * 100) / 100));
    if (Math.abs(v - Number($(held.what).value)) > 1e-9) { $(held.what).value = v; $(held.what).dispatchEvent(new Event('input')); }
  }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { held = null; if (S) S.block.style.cursor = 'grab'; });

stage($('graphs'), kit => {
  GR = timeGraphs(kit, { x: 0, y: 0, w: kit.w, h: kit.h, tEnd: T_END, panels: [
    { key: 'x', name: qty('x', 'm'), color: COLOR.ink },
    { key: 'W', name: qty(gsub('W', 's'), 'J'), color: COLOR.c },
  ] });
  GR.k = kit;
  const g0 = panel({ w: kit.w, h: kit.h, n: 2, i: 0, tEnd: T_END }, 0, 1), g1 = panel({ w: kit.w, h: kit.h, n: 2, i: 1, tEnd: T_END }, 0, 1);
  GR.gi = guide(kit, '#6b6b6b', gsub('x', 'i'), g0, true);
  GR.gf = guide(kit, '#6b6b6b', gsub('x', 'f'), g0);
  const sq = s => `x<tspan baseline-shift="sub" font-size="0.7em">${s}</tspan><tspan baseline-shift="super" font-size="0.7em">2</tspan>`;
  GR.gW = guide(kit, COLOR.c, `½k${sq('i')} − ½k${sq('f')}`, g1, true);
  for (const key in R) GR.range(key, ...R[key]);
  draw();
});

// x축은 바닥 끝까지, W_s축은 블록이 갈 수 있는 모든 자리에서의 ½kx_i² − ½kx²를 0과 함께 담는다.
function setRanges(fresh) {
  const top = k() * xi() ** 2 / 2, want = { x: [-X_LIM, X_LIM], W: span(top - k() * X_LIM ** 2 / 2, top) };
  for (const key in R) {
    const r = fresh ? want[key] : [Math.min(R[key][0], want[key][0]), Math.max(R[key][1], want[key][1])];
    if (r[0] !== R[key][0] || r[1] !== R[key][1]) { R[key] = r; GR?.range(key, ...r); }
  }
}

// 용수철. 벽 쇠판에서 블록 왼쪽 면까지 감은 수 14의 지그재그와 그 위 밝은 선.
function drawSpring(X) {
  const { Kx, WX, ySp } = S, x0 = WX + 7 * Kx, end = 6 * Kx, n = 14, amp = 13 * Kx, len = X - x0 - 2 * end;
  let d = `M${x0.toFixed(1)},${ySp} h${end.toFixed(1)}`;
  for (let i = 0; i < n; i++) d += ` l${(len / n / 2).toFixed(2)},${(i % 2 ? amp : -amp).toFixed(1)} l${(len / n / 2).toFixed(2)},${(i % 2 ? -amp : amp).toFixed(1)}`;
  d += ` h${end.toFixed(1)}`;
  S.coil.setAttribute('d', d); S.coilHi.setAttribute('d', d);
  S.coilHi.setAttribute('transform', `translate(0,${(-0.8 * Kx).toFixed(1)})`);
}

function draw() {
  if (!S || !GR) return;
  const { K, P, X0, FY, B, KF, set } = S, Xb = X0 + x * P, F = springForce(k(), x), show = (e, on) => { e.style.display = on ? '' : 'none'; };
  drawSpring(Xb);
  set(S.block, { transform: `translate(${Xb.toFixed(1)},${(FY - B).toFixed(1)})` });
  for (const id of ['xi', 'xf']) set(S.pins[id], { transform: `translate(${(X0 + Number($(id).value) * P).toFixed(1)},${FY.toFixed(1)})` });
  // 용수철 힘 F_x. 블록 위에서 이완 위치 쪽으로.
  const yF = FY - B - 22 * K, XC = Xb + B / 2, len = F * KF;
  S.AR.F.set(XC, yF, XC + len, yF);
  set(S.LB.F, { x: XC + len + (len >= 0 ? 22 : -22) * K, y: yF + 7 * K }); show(S.LB.F, Math.abs(len) >= 1);
  GR.draw({ x: hist.map(p => [p.t, p.x]), W: hist.map(p => [p.t, p.W]) }, t);
  const g0 = panel({ w: GR.k.w, h: GR.k.h, n: 2, i: 0, tEnd: T_END }, ...R.x), g1 = panel({ w: GR.k.w, h: GR.k.h, n: 2, i: 1, tEnd: T_END }, ...R.W);
  // x_i 이름은 선 아래, x_f 이름은 선 위가 기본이다. x_i > x_f이면 두 이름이 두 선 사이로 몰리므로 x_f 이름을 선 아래로 내린다.
  // 두 선이 가까워(24 px 아래) 그래도 닿으면 x_i 이름을 선 위로 올린다.
  const flip = xi() > xf(), tight = g0.gy(xf()) - g0.gy(xi()) < 24;
  // 칸 바닥 가까이(구간 아래 끝)에서는 이름을 선 아래로 내리지 않는다.
  const roomF = g0.gy(R.x[0]) - g0.gy(xf()) > 12;
  GR.gi.set(g0.gy(xi()), !(flip && tight)); GR.gf.set(g0.gy(xf()), flip && roomF);
  // W 기준선 이름은 선 아래가 기본이다. 선이 칸 바닥 가까이(구간 아래 끝)면 t 눈금 숫자에 닿으므로 선 위에 단다.
  const Wq = k() * xi() ** 2 / 2 - k() * xf() ** 2 / 2;
  GR.gW.set(g1.gy(Wq), g1.gy(R.W[0]) - g1.gy(Wq) > 12);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('kval').innerHTML = tex(`${fmt(k(), 0)}\\ \\mathrm{N/m}`);
  $('xival').innerHTML = tex(`${fmt(xi(), 2)}\\ \\mathrm{m}`);
  $('xfval').innerHTML = tex(`${fmt(xf(), 2)}\\ \\mathrm{m}`);
  $('xval').innerHTML = tex(`x = ${fmt(x, 2)}\\ \\mathrm{m}`);
  $('Fval').innerHTML = tex(`F_x = -kx = ${fmt(F, 1)}\\ \\mathrm{N}`);
  $('Wval').innerHTML = tex(`\\textcolor{#840025}{W_s = ${fmt(W, 2)}\\ \\mathrm{J}}`);
}

function reset() {
  t = 0; x = xi(); W = 0; free = false; hist = [{ t: 0, x, W: 0 }];
  setRanges(true); draw();
}
const ck = clock({
  step(dt) {
    const t1 = Math.min(T_END, t + dt);
    for (const y of stops(path(), LEG, t, t1)) { W += springPiece(k(), x, y); x = y; }   // 꺾이는 점마다 나눠 더한다
    t = T_END - t1 < 1e-9 ? T_END : t1;
    hist.push({ t, x, W });
    draw();
    return t < T_END;
  },
  reset,
  ended: () => free || t >= T_END,
});
for (const id of ['k', 'xi', 'xf']) $(id).addEventListener('input', () => { ck.stop(); reset(); });
reset();
