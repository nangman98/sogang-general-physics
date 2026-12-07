// 14장 "파스칼 원리" 시뮬레이션(공용 틀 core/simshell.js). 기름이 든 유압 지레(교재 그림 14.4.2). 왼쪽 입력 피스톤(넓이 A_i)을 힘 F_i로 누르고,
// 오른쪽 출력 피스톤(넓이 A_o) 위에는 F_o와 같은 무게의 짐(나무 상자, 질량 F_o/g)이 관 안에 놓여 평형을 이룬다. 피스톤의 질량과 마찰은 무시한다.
// 상자 한 변은 질량의 세제곱근에 비례하고(같은 재질이면 부피가 질량에 비례) 출력 관 지름의 0.85배, 18 cm를 넘지 않는다.
// 재생하면 입력 피스톤이 3 cm/s로 15 cm까지 내려가고 출력 피스톤은 d_o = d_i A_i/A_o (14.4.4)만큼 오른다. 입력 손잡이를 위아래로 끌어도 된다.
// 입력 쪽에서 빠진 기름(보라 점선)과 출력 쪽에 늘어난 기름(초록)은 부피가 같다(V = A_i d_i = A_o d_o).
// 세 압력계(입력 관 벽, 아래 관, 출력 관 벽)의 바늘은 F_i가 만든 압력 변화 Δp = F_i/A_i (14.4.2)를 가리키고 늘 같은 자리를 가리킨다.
// F_i 화살표(손잡이를 누르는 힘)는 200 N에서 70K px이고, F_o 화살표(액체가 출력 피스톤을 미는 힘)는 같은 축척이다.
// F_o 화살표가 출력 관 안에 들어가지 않을 만큼 길면 관 안 길이로 줄이고 가운데에 끊음 표시를 한다.
// F_i는 slider나 화살표 꼬리의 손잡이를 끌어 바꾼다(5 N 단위). 넓이는 slider로 바꾸고, 원통 굵기는 넓이에 맞는 지름(2√(A/π))으로 그린다.
// 장면 축척은 실제 크기의 cm를 px로 옮긴 것이고 가로세로가 같다. 읽기 칸은 F_o(빨간 식), Δp, 일 W = F_i d_i = F_o d_o (14.4.5)다.
import { hydraulic, G } from './fluids.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, minus } from '../../core/simshell.js';
import { paints, sym, dial, draggable } from './scene.js';

const LEVEL = 30, TOP = 50, PIPE = [3, 9], XO = 50, DMAX = 15, RATE = 3, PIST = 3, ROD = 16, WALL = 1.2, F_MAX = 200;   // cm, cm/s, N
const $ = id => document.getElementById(id);
const Fi = () => Number($('Fi').value), Ai = () => Number($('Ai').value), Ao = () => Number($('Ao').value);
const dia = A => 2 * Math.sqrt(A / Math.PI);   // cm² → 지름 cm
let di = 0, S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.8, Math.min(h, 0.6 * w) / 240));
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room14)' });
  readout();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const cr = rb.right - box.left, narrow = w < 700;
  // 축척. 세로는 바닥부터 짐 꼭대기(넓이가 같을 때 최대 66 cm)와 손잡이 위 F_i 화살표, 가로는 입력 관 왼쪽 치수(−22 cm)부터 출력 쪽 치수(XO + 34 cm)까지.
  // 좁은 화면은 양옆 치수 글자 자리(70 px)를 더 둔다.
  const FL = 70 * K, side = narrow ? 44 : 0, floor = h - 26 * K;
  const s = Math.min((floor - 24) / 66, (floor - 24 - FL) / (LEVEL + PIST + ROD + 3), (narrow ? w - 30 - 2 * side : w - cr - 50) / (XO + 56));
  const X0 = narrow ? (w - (XO + 56) * s) / 2 + 22 * s : cr + 30 + 22 * s + Math.max(0, (w - cr - 50 - (XO + 56) * s) / 2);
  el('rect', { x: 0, y: floor, width: w, height: h - floor, fill: 'url(#floor14)' });
  el('line', { x1: 0, y1: floor, x2: w, y2: floor, stroke: '#9c8a6c', 'stroke-width': 2 });
  S = { k, el, set: k.set, K, w, h, s, floor, X0, FL, X: x => X0 + x * s, Y: y => floor - y * s,
    body: el('g'), oil: el('g'), vol: el('g'), parts: el('g'), dims: el('g'), arrows: el('g') };
  S.Fi = bigArrow(k, COLOR.b, { bw: 8 * K, hl: 18 * K, hw: 22 * K }); S.arrows.appendChild(S.Fi.g);
  S.Fo = bigArrow(k, COLOR.b, { bw: 8 * K, hl: 18 * K, hw: 22 * K }); S.arrows.appendChild(S.Fo.g);
  S.brk = el('path', { fill: 'none', stroke: '#ffffff', 'stroke-width': 3 }, S.arrows);
  S.lFi = sym(el, COLOR.b, 'F', 'i', 21 * K, S.arrows); S.lFo = sym(el, COLOR.b, 'F', 'o', 21 * K, S.arrows);
  S.grip = el('circle', { r: 9 * K, fill: '#ffffff', 'fill-opacity': 0.35, stroke: COLOR.b, 'stroke-width': 3 }, S.arrows);
  draggable($('scene'), S.grip, k.toSvg, { cursor: 'ns-resize', move: p => {
    const f = Math.max(0, Math.min(F_MAX, Math.round((S.handleY - p.y) / S.FL * F_MAX / 5) * 5));
    if (f !== Fi()) { $('Fi').value = f; draw(); }
  } });
  S.handle = el('rect', { fill: '#ffffff', 'fill-opacity': 0.01 }, S.parts);
  draggable($('scene'), S.handle, k.toSvg, { cursor: 'ns-resize', move: p => {
    ck.stop();
    di = Math.max(0, Math.min(DMAX, Math.round((p.y - S.handle0) / S.s * 10) / 10));
    draw();
  } });
  draw();
});

// 고정된 그릇 모양과 움직이는 피스톤, 기름, 짐, 치수, 화살표를 다시 그린다.
function draw() {
  if (!S) return;
  const { el, set, K, s, X, Y } = S, Dii = dia(Ai()), Doo = dia(Ao()), hy = hydraulic(Fi(), Ai() * 1e-4, Ao() * 1e-4, di / 100), dout = hy.dout * 100;
  const xi = 0, ri = Dii / 2, ro = Doo / 2;
  // 그릇. 쇠 몸통(바깥) 위에 안쪽 빈 곳을 그린다.
  S.body.replaceChildren();
  const rect = (x0, y0, x1, y1, a, g = S.body) => el('rect', { x: X(x0), y: Y(y1), width: (x1 - x0) * s, height: (y1 - y0) * s, ...a }, g);
  const steel = { fill: 'url(#steelv14)', stroke: '#5c6570', 'stroke-width': 1 };
  rect(xi - ri - WALL, 0, xi + ri + WALL, TOP, steel); rect(XO - ro - WALL, 0, XO + ro + WALL, TOP, steel);
  rect(xi, PIPE[0] - WALL, XO, PIPE[1] + WALL, steel);
  rect(xi - ri - WALL - 4, 0, XO + ro + WALL + 4, 1.4, { fill: '#6b737b' });
  const air = { fill: '#f4f7fa' };
  rect(xi - ri, PIPE[0], xi + ri, TOP + 0.01, air); rect(XO - ro, PIPE[0], XO + ro, TOP + 0.01, air); rect(xi, PIPE[0], XO, PIPE[1], air);
  // 기름. 아래 관, 입력 관(피스톤 아래까지), 출력 관(피스톤 아래까지)
  S.oil.replaceChildren();
  const oil = { fill: 'url(#oil14)' };
  rect(xi - ri, PIPE[0], XO + ro, PIPE[1], oil, S.oil);
  rect(xi - ri, PIPE[0], xi + ri, LEVEL - di, oil, S.oil);
  rect(XO - ro, PIPE[0], XO + ro, LEVEL + dout, oil, S.oil);
  // 같은 부피. 입력 쪽에서 빠진 기름(보라 점선), 출력 쪽에 늘어난 기름(초록)
  S.vol.replaceChildren();
  if (di > 0.05) {
    rect(xi - ri, LEVEL - di, xi + ri, LEVEL, { fill: '#9b6bc4', 'fill-opacity': 0.35, stroke: '#7b4fa8', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, S.vol);
    rect(XO - ro, LEVEL, XO + ro, LEVEL + dout, { fill: '#2fa36b', 'fill-opacity': 0.55, stroke: '#1f7a4f', 'stroke-width': 1.2 }, S.vol);
  }
  // 피스톤, 막대, 손잡이, 출력 판, 짐
  S.parts.replaceChildren();
  const yi = LEVEL - di, yo = LEVEL + dout, pist = { fill: 'url(#steel14)', stroke: '#4c565f', 'stroke-width': 1.2 };
  rect(xi - ri, yi, xi + ri, yi + PIST, pist, S.parts);
  rect(xi - 0.6, yi + PIST, xi + 0.6, yi + PIST + ROD, pist, S.parts);
  rect(xi - 6, yi + PIST + ROD, xi + 6, yi + PIST + ROD + 2, { fill: '#3b4248', stroke: '#22272b', 'stroke-width': 1 }, S.parts);
  rect(XO - ro, yo, XO + ro, yo + PIST, pist, S.parts);
  // 짐. 무게가 F_o인 나무 상자. 출력 피스톤 위 관 안에 놓는다.
  const m = hy.Fo / G, side = Math.min(0.85 * Doo, 18) * Math.max(0.5, Math.cbrt(m / 2500)), cx = X(XO), top = Y(yo + PIST);
  if (m > 0.05) {
    const sz = side * s, g = el('g', { transform: `translate(${(cx - sz / 2).toFixed(1)},${(top - sz).toFixed(1)})` }, S.parts), b = Math.max(3, sz * 0.09);
    el('rect', { width: sz, height: sz, rx: 2, fill: 'url(#wood14)', stroke: '#6e4520', 'stroke-width': 2 }, g);
    el('rect', { x: b, y: b, width: sz - 2 * b, height: sz - 2 * b, fill: 'none', stroke: '#8a5a2b', 'stroke-width': 1.5 }, g);
    el('path', { d: `M${b},${b} L${sz - b},${sz - b} M${sz - b},${b} L${b},${sz - b}`, stroke: '#8a5a2b', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
    // 상자가 작아 글자가 11 px보다 작아지면 글자를 상자 바로 위에 단다.
    const fz = Math.min(14 * Math.sqrt(K), sz / 3.6), out = fz < 11;
    const t = el('text', { x: sz / 2, y: out ? -6 : sz / 2 + 5 * Math.sqrt(K), 'text-anchor': 'middle', 'font-size': out ? 12 * Math.sqrt(K) : fz, 'font-weight': 700, fill: '#3b2410',
      stroke: out ? '#ffffff' : '#f3dfc2', 'stroke-width': 4, 'paint-order': 'stroke' }, g);
    t.textContent = `${fmt(m, m < 100 ? 1 : 0)} kg`;
  }
  // 압력계 셋. 바늘은 Δp를 가리킨다(Δp가 가장 클 때, 200 N을 5 cm²에 줄 때 끝까지).
  const r = Math.max(9, 2.6 * s), dpMax = F_MAX / 5e-4;
  for (const [gx, gy, sx, sy] of [[xi - ri - WALL, 16, -1, 0], [(xi + XO) / 2, PIPE[1] + WALL, 0, 1], [XO + ro + WALL, 16, 1, 0]]) {
    const cx2 = X(gx) + sx * (r + 6), cy2 = Y(gy) - sy * (r + 6);
    el('line', { x1: X(gx), y1: Y(gy), x2: cx2, y2: cy2, stroke: '#5c6570', 'stroke-width': 4 }, S.parts);
    dial(el, S.parts, cx2, cy2, r).set(hy.dp / dpMax);
  }
  const lp = sym(el, '#4a525a', 'Δp', '', 15 * Math.sqrt(K), S.parts); set(lp, { x: X((xi + XO) / 2), y: Y(PIPE[1] + WALL) - 2 * r - 14 });
  // 넓이 이름(좁은 화면에서는 압력계 이름과 겹쳐 뺀다)
  const la = sym(el, '#4a525a', 'A', 'i', 17 * K, S.parts); set(la, { x: X(xi + ri + WALL) + 16 * K, y: Y(yi + PIST / 2) + 6 * K });
  const lo = sym(el, '#4a525a', 'A', 'o', 17 * K, S.parts); set(lo, { x: X(XO - ro - WALL) - 18 * K, y: Y(yo + PIST / 2) + 6 * K });
  if (S.w < 700) { la.style.display = 'none'; lo.style.display = 'none'; }
  // 손잡이 끌기 자리(투명)
  S.handle0 = Y(LEVEL + PIST + ROD + 2); S.handleY = Y(yi + PIST + ROD + 2);
  set(S.handle, { x: X(xi - 7), y: S.handleY - 4, width: 14 * s, height: (2 + 1) * s + 8 });
  S.parts.appendChild(S.handle);
  // 치수. d_i(입력 관 왼쪽), d_o(출력 관 오른쪽)
  S.dims.replaceChildren();
  const dim = (x, y0, y1, side, base, sub, val) => {
    const c = { stroke: '#333333', 'stroke-width': 1.3 }, X1 = X(x);
    for (const yy of [y0, y1]) el('line', { x1: X1 - 5, y1: Y(yy), x2: X1 + 5, y2: Y(yy), ...c }, S.dims);
    el('line', { x1: X1, y1: Y(y0), x2: X1, y2: Y(y1), ...c }, S.dims);
    const t = sym(el, '#333333', base, sub, 17 * K, S.dims);
    set(t, { x: X1 + side * 10, y: (Y(y0) + Y(y1)) / 2 + 6 * K });
    t.setAttribute('text-anchor', side < 0 ? 'end' : 'start');
    if (S.w >= 700) t.innerHTML += `<tspan dy="${-Math.round(17 * K * 0.28)}" font-style="normal" font-weight="400" font-family="Pretendard, sans-serif" font-size="${Math.round(14 * Math.sqrt(K))}"> = ${fmt(val, val < 1 ? 2 : 1)} cm</tspan>`;
  };
  dim(xi - ri - WALL - 2 * r / s - 9, LEVEL, LEVEL - di, -1, 'd', 'i', di);
  dim(XO + ro + WALL + 2 * r / s + 9, LEVEL, LEVEL + dout, 1, 'd', 'o', dout);
  // 힘 화살표. F_i는 손잡이 위에서 아래로, F_o는 출력 피스톤 아래 기름 속에서 위로(같은 축척).
  const kF = S.FL / F_MAX, LFi = kF * Fi(), hTop = S.handleY;
  S.Fi.set(X(xi), hTop - LFi, X(xi), hTop);
  set(S.lFi, { x: X(xi) + 22 * K, y: hTop - LFi / 2 + 6 * K }); S.lFi.style.display = LFi > 4 ? '' : 'none';
  set(S.grip, { cx: X(xi), cy: hTop - LFi });
  const room = (yo - PIPE[1] - 1.5) * s, LFo = kF * hy.Fo, cut = LFo > room, Lo = Math.min(LFo, room), yb = Y(yo);
  S.Fo.set(X(XO), yb + Lo, X(XO), yb);
  // 관이 좁으면 이름을 관 밖에 둔다. 오른쪽 벽 밖에는 압력계가 있으므로 왼쪽 벽 밖에 둔다.
  set(S.lFo, { x: ro * s > 30 ? X(XO) - 28 * K : X(XO - ro - WALL) - 16 * K, y: yb + Lo * 0.55 + 6 * K }); S.lFo.style.display = Lo > 4 ? '' : 'none';
  const mid = yb + Lo * 0.55, bw = 14 * K;
  S.brk.setAttribute('d', cut ? `M${X(XO) - bw},${mid + 4} L${X(XO) + bw},${mid - 4} M${X(XO) - bw},${mid + 10} L${X(XO) + bw},${mid + 2}` : '');
  $('tval').innerHTML = tex(`t = ${fmt(di / RATE, 2)}\\ \\mathrm{s}`);
  $('Fival').innerHTML = tex(`${Fi()}\\ \\mathrm{N}`);
  $('Aival').innerHTML = tex(`${Ai()}\\ \\mathrm{cm^2}`);
  $('Aoval').innerHTML = tex(`${Ao()}\\ \\mathrm{cm^2}`);
  readout();
}

// 읽기 칸. F_o(빨간 식), Δp = F_i/A_i, W = F_i d_i = F_o d_o.
function readout() {
  const hy = hydraulic(Fi(), Ai() * 1e-4, Ao() * 1e-4, di / 100);
  $('Foval').innerHTML = tex(`\\textcolor{#840025}{F_o = ${fmt(hy.Fo, 0)}\\ \\mathrm{N}}`);
  $('dpval').innerHTML = tex(`\\Delta p = F_i/A_i = ${fmt(hy.dp / 1e3, 1)}\\ \\mathrm{kPa}`);
  $('Wval').innerHTML = tex(`W = F_i d_i = F_o d_o = ${fmt(hy.Wi, 2)}\\ \\mathrm{J}`);
}

const ck = clock({
  step(dt) {
    di = Math.min(DMAX, di + RATE * dt);
    draw();
    return di < DMAX;
  },
  reset() { di = 0; draw(); },
  ended: () => di >= DMAX - 1e-9,
});
for (const id of ['Fi', 'Ai', 'Ao']) $(id).addEventListener('input', draw);
