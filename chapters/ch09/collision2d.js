// 9장 "2차원 충돌" 시뮬레이션(공용 틀 core/simshell.js). 위에서 본 공기 탁자에서 원판 1(질량 m1)이 x축을 따라 v1i로 와서
// 정지한 원판 2(질량 m2)에 비스듬히 부딪힌다(교재 9.8, 그림 9.8.1). 두 원판은 반지름 8 cm로 같고 충돌은 탄성이다.
// 맞닿은 두 원판은 중심을 잇는 선을 따라 힘을 주고받으므로 원판 2는 그 선 방향, 곧 x축과 각 θ2로 간다. 그래서 θ2를 정하면 조준(원판 1이 지나는 선의 높이)이 정해진다.
// 나중 속도는 운동량 두 성분(9.8.3, 9.8.4)과 운동에너지(9.8.5)를 함께 푼 값이다(momentum.js glancing).
// 장면 왼쪽은 탁자와 두 원판, 속도 화살표(파랑), 지나간 길(점선), 충돌 순간 두 원판 자리와 중심을 잇는 선, 충돌 뒤 θ1, θ2 호다.
// 오른쪽 위는 충돌 전 P1i(파랑)와 그 합 P(진한 빨강), 아래는 충돌 뒤 P1f(파랑)에 P2f(주황)를 머리–꼬리로 이은 화살표와 합 P다.
// 두 그림은 같은 배율이고 원점이 위아래로 맞아서, 충돌 전후의 P가 같은 화살표임을 세로 점선으로 이어 보인다(9.8.1). 충돌 뒤 그림은 충돌 순간에 나타난다.
// 멈춰 있을 때 원판 1을 위아래로 끌면 θ2가, 원판 1 속도 화살표 끝 손잡이를 끌면 v1i가 바뀐다. 원판 하나가 탁자 테두리에 닿으면 끝난다.
// 움직임은 충돌 시각과 테두리에 닿는 시각을 따로 풀어 정확히 계산한다. 무엇을 바꾸든 처음으로 돌아간다. 글자·화살표는 장면 높이에 맞춰 키운다(배율 K, 1.8배까지).
import { glancing } from './momentum.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, nice, minus } from '../../core/simshell.js';

const R = 0.08, TW = 2, X2 = 0.95, XS = 0.2, TH_MAX = 75;   // m, 원판 반지름 R, 탁자 가로 TW, 원판 2 자리 X2, 원판 1 출발 x XS
const C1 = '#2f7fb8', C2 = '#d8901c';
const $ = id => document.getElementById(id);
const m1 = () => Number($('m1').value), m2 = () => Number($('m2').value), v1i = () => Number($('v1').value), th2 = () => Number($('th2').value) * Math.PI / 180;
const IT = s => `<tspan font-style="italic" font-family="Times New Roman, serif">${s}</tspan>`;
const dec = v => Math.max(2, 2 - Math.floor(Math.log10(Math.abs(v) || 1)));   // 유효숫자 셋이 보이는 소수 자릿수
const SUB = (b, s) => `${IT(b)}<tspan baseline-shift="sub" font-size="0.68em">${s}</tspan>`;
let t = 0, drag = null;
let S = null, D = null;   // 장면과 이번 설정의 운동량 그림 배치. 화면 크기가 바뀌면 stage가 다시 만든다.

// 이번 설정의 운동. 출발 자리, 충돌 시각 tc와 그때의 자리, 나중 속도.
function plan() {
  const a = th2(), y1 = -2 * R * Math.sin(a), xc = X2 - 2 * R * Math.cos(a), tc = (xc - XS) / v1i(), g = glancing(m1(), m2(), v1i(), a);
  return { a, y1, xc, tc, g };
}
// 시각 u의 두 원판 중심(m)과 속도(m/s).
function at(u, P = plan()) {
  if (u <= P.tc) return { p: [[XS + v1i() * u, P.y1], [X2, 0]], v: [[v1i(), 0], [0, 0]] };
  const d = u - P.tc;
  return { p: [[P.xc + P.g.v1[0] * d, P.y1 + P.g.v1[1] * d], [X2 + P.g.v2[0] * d, P.g.v2[1] * d]], v: [P.g.v1, P.g.v2] };
}
// 원판 하나가 탁자 테두리에 닿는 시각.
function tEnd(P = plan()) {
  const hit = (x, y, vx, vy) => Math.min(
    vx > 1e-12 ? (TW - R - x) / vx : vx < -1e-12 ? (R - x) / vx : Infinity,
    vy > 1e-12 ? (S.HT / 2 - R - y) / vy : vy < -1e-12 ? (-S.HT / 2 + R - y) / vy : Infinity);
  const c = at(P.tc, P).p;
  return P.tc + Math.min(hit(...c[0], ...P.g.v1), hit(...c[1], ...P.g.v2));
}

$('Pxval').innerHTML = tex('\\textcolor{#840025}{P_x = 0.000\\ \\mathrm{kg\\cdot m/s}}'); $('Pyval').innerHTML = tex('\\textcolor{#840025}{P_y = -0.000\\ \\mathrm{kg\\cdot m/s}}');
$('Kval').innerHTML = tex('K_1 + K_2 = 0.000\\ \\mathrm{J}');
stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240, w / 330)), q = Math.sqrt(K);
  const ro = document.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect(), RB = ro.bottom - sv.top;
  const wide = w > 700, FR = 12 * q;   // 테두리 두께
  const tb = wide ? { x: 6, y: 6, w: 0.6 * w, h: h - 12 } : { x: 6, y: RB + 6, w: w - 12, h: 0.48 * (h - RB) };
  const PX = (tb.w - 2 * FR) / TW, HT = (tb.h - 2 * FR) / PX, ox = tb.x + FR, oy = tb.y + tb.h / 2;
  const gx = u => ox + u * PX, gy = u => oy - u * PX;
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f5f8"/><stop offset="1" stop-color="#fbfcfd"/></linearGradient>
    <radialGradient id="pk1" cx="0.38" cy="0.35" r="0.75"><stop offset="0" stop-color="#9cc8ea"/><stop offset="1" stop-color="${C1}"/></radialGradient>
    <radialGradient id="pk2" cx="0.38" cy="0.35" r="0.75"><stop offset="0" stop-color="#f6d48a"/><stop offset="1" stop-color="${C2}"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  // 탁자. 테두리, 바닥면, 10 cm마다 공기 구멍, x축 점선.
  el('rect', { x: tb.x, y: tb.y, width: tb.w, height: tb.h, rx: 8 * q, fill: '#3d5a73' });
  el('rect', { x: ox, y: tb.y + FR, width: TW * PX, height: HT * PX, fill: '#e6f0f7' });
  const holes = [];
  for (let u = 0.1; u < TW - 0.05; u += 0.1) for (let v = Math.ceil((-HT / 2 + 0.05) / 0.1) * 0.1; v < HT / 2 - 0.05; v += 0.1) holes.push(`M${gx(u).toFixed(1)},${gy(v).toFixed(1)}h0.01`);
  el('path', { d: holes.join(''), stroke: '#a9bccb', 'stroke-width': 2.6 * q, 'stroke-linecap': 'round' });
  el('line', { x1: ox, x2: ox + TW * PX, y1: oy, y2: oy, stroke: '#7d8c99', 'stroke-width': 1.2, 'stroke-dasharray': '7 5' });
  el('text', { x: ox + TW * PX - 8 * q, y: oy - 8 * q, 'text-anchor': 'end', 'font-size': 18 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif', fill: '#4c5a66' }).textContent = 'x';
  const trail = [el('polyline', { fill: 'none', stroke: C1, 'stroke-width': 2, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' }), el('polyline', { fill: 'none', stroke: C2, 'stroke-width': 2, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round' })];
  // 충돌 순간의 두 원판 자리(흐린 원)와 중심을 잇는 선, 충돌 뒤 각의 기준선과 호.
  const contact = el('g');
  const ghosts = [0, 1].map(() => el('circle', { r: R * PX, fill: 'none', stroke: '#8a8a8a', 'stroke-width': 1.3, 'stroke-dasharray': '4 4' }, contact));
  const centers = el('line', { stroke: '#6a6a6a', 'stroke-width': 1.3, 'stroke-dasharray': '6 4' }, contact);
  const angles = el('g');
  const puck = (fill, n) => {
    const g = el('g', { style: n === '1' ? 'cursor: ns-resize' : '' });
    el('circle', { r: R * PX, fill, stroke: '#2b2b2b', 'stroke-width': 1.5 }, g);
    el('circle', { r: 0.62 * R * PX, fill: 'none', stroke: '#ffffff', 'stroke-opacity': 0.55, 'stroke-width': 2 * q }, g);
    el('text', { y: 7 * q, 'text-anchor': 'middle', 'font-size': 20 * q, 'font-weight': 700, fill: '#ffffff', stroke: '#00000044', 'stroke-width': 3, 'paint-order': 'stroke' }, g).textContent = n;
    return g;
  };
  const pk = [puck('url(#pk1)', '1'), puck('url(#pk2)', '2')];
  const anames = el('g');   // 각 이름은 원판 위에 둔다
  // 속도 화살표와 이름은 탁자 안에서만 보인다(원판이 테두리에 닿을 때 화살표가 장면 밖으로 나가지 않게).
  el('rect', { x: tb.x, y: tb.y, width: tb.w, height: tb.h }, el('clipPath', { id: 'tbl' }));
  const vg = el('g', { 'clip-path': 'url(#tbl)' });
  const VA = [0, 1].map(() => { const a = bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 14 * K, hw: 17 * K }); vg.appendChild(a.g); return a; });
  const VL = [0, 1].map(() => el('text', { 'font-size': 20 * q, fill: COLOR.vel, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'font-weight': 700 }, vg));
  const grip = el('circle', { r: 9 * q, fill: '#ffffff', stroke: COLOR.vel, 'stroke-width': 3, style: 'cursor: ew-resize' });
  for (const [g, kind] of [[pk[0], 'aim'], [grip, 'v']]) g.addEventListener('pointerdown', ev => {
    if (kind === 'aim' && t > 0) return;
    ev.preventDefault(); ck.stop(); t = 0; drag = kind; $('scene').setPointerCapture(ev.pointerId); draw();
  });
  // 운동량 그림 두 칸. 넓으면 탁자 오른쪽에 위아래로, 좁으면 탁자 아래에 위아래로.
  const dx = wide ? tb.x + tb.w + 26 * q : 10, dw = wide ? w - dx - 12 : w - 20, dy = wide ? 8 : tb.y + tb.h + 10, dh = h - dy - 8;
  const boxB = { x: dx, y: dy, w: dw, h: 0.3 * dh }, boxA = { x: dx, y: dy + 0.3 * dh, w: dw, h: 0.7 * dh };
  for (const [b, s] of [[boxB, '충돌 전'], [boxA, '충돌 뒤']]) {
    el('rect', { x: b.x, y: b.y + 4, width: b.w, height: b.h - 8, rx: 8, fill: '#ffffff', stroke: '#d9d9d9' });
    el('text', { x: b.x + 12, y: b.y + 26 * q, 'font-size': 15 * q, 'font-weight': 700, fill: '#555555' }).textContent = s;
  }
  const guides = [0, 1].map(i => el('line', { stroke: i ? COLOR.c : '#8a8a8a', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }));
  const parr = c => bigArrow(k, c, { bw: 8 * q, hl: 17 * q, hw: 21 * q });
  const PA = { b1: parr(C1), bP: parr(COLOR.c), a1: parr(C1), a2: parr(C2), aP: parr(COLOR.c) };
  const plab = (c, html) => { const t = el('text', { 'font-size': 21 * q, fill: c, 'font-weight': 700, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'text-anchor': 'middle' }); t.innerHTML = html; return t; };
  const PL = { b1: plab(C1, SUB('P', '1<tspan font-style="italic">i</tspan>')), bP: plab(COLOR.c, IT('P')), b2: plab(C2, `${SUB('P', '2<tspan font-style="italic">i</tspan>')} = 0`),
    a1: plab(C1, SUB('P', '1<tspan font-style="italic">f</tspan>')), a2: plab(C2, SUB('P', '2<tspan font-style="italic">f</tspan>')), aP: plab(COLOR.c, IT('P')) };
  PL.b2.setAttribute('font-size', 16 * q); PL.b2.setAttribute('text-anchor', 'start');
  const link = el('line', { stroke: '#8a8a8a', 'stroke-width': 1.4, 'stroke-dasharray': '3 3' });   // 한 줄 아래로 내린 P2f 꼬리와 P1f 머리를 잇는 점선
  const ruler = el('g');
  S = { el, set, toSvg: k.toSvg, K, q, PX, HT, gx, gy, trail, contact, ghosts, centers, angles, anames, pk, VA, VL, grip, boxB, boxA, guides, PA, PL, link, ruler, VK: 110 * q };   // 1 m/s의 속도 화살표가 110q px
  layout(); draw();
});
// 끌기. 원판 1을 위아래로 끌면 조준 높이 y1 = −2R sin θ2에서 θ2를, 손잡이를 좌우로 끌면 v1i를 정한다.
$('scene').addEventListener('pointermove', ev => {
  if (!drag || !S) return;
  const p = S.toSvg(ev);
  if (drag === 'aim') {
    const y = (S.gy(0) - p.y) / S.PX, a = Math.round(Math.asin(Math.max(0, Math.min(1, -y / (2 * R)))) * 180 / Math.PI);
    const d = Math.min(TH_MAX, a);
    if (d !== Number($('th2').value)) { $('th2').value = d; changed(); }
  } else {
    const u = (p.x - S.gx(XS) - R * S.PX) / S.VK, val = Math.max(0.2, Math.min(1, Math.round(u * 20) / 20));
    if (val !== v1i()) { $('v1').value = val; changed(); }
  }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { drag = null; });

// 운동량 그림의 배율과 원점. 충돌 뒤 세 화살표의 끝점이 다 들어가는 배율을 두 칸에 같이 쓴다.
function layout() {
  if (!S) return;
  const P = m1() * v1i(), { g } = plan(), p1 = [m1() * g.v1[0], m1() * g.v1[1]], { q, boxB, boxA } = S;
  // 왼쪽 여백 ml에는 칸 이름(충돌 전, 충돌 뒤)을 둔다.
  const xlo = Math.min(0, p1[0]), xhi = P, ylo = Math.min(p1[1], -0.12 * P), ml = 96 * q, mr = 44 * q;
  const DS = Math.min((boxA.w - ml - mr) / (xhi - xlo), (boxA.h - 44 * q - 40 * q) / -ylo);
  const Ox = boxA.x + ml + (-xlo) * DS + ((boxA.w - ml - mr) - (xhi - xlo) * DS) / 2;
  D = { P, DS, Ox, yB: boxB.y + boxB.h / 2 + 8 * q, yA: boxA.y + 44 * q + 6 * q };
  // 크기 눈금. 충돌 뒤 칸 오른쪽 아래에 1·2·5 길이 하나.
  const L = nice(P / 3, 0.01), x1 = boxA.x + boxA.w - 16 * q - L * DS, y = boxA.y + boxA.h - 18 * q;
  S.ruler.replaceChildren();
  S.el('line', { x1, x2: x1 + L * DS, y1: y, y2: y, stroke: COLOR.ink, 'stroke-width': 2 }, S.ruler);
  for (const X of [x1, x1 + L * DS]) S.el('line', { x1: X, x2: X, y1: y - 5, y2: y + 5, stroke: COLOR.ink, 'stroke-width': 2 }, S.ruler);
  S.el('text', { x: x1 + L * DS / 2, y: y - 9, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#555555' }, S.ruler).textContent = `${minus(L)} kg·m/s`;
}

function draw() {
  if (!S || !D) return;
  const P = plan(), now = at(t, P), { K, q, gx, gy, PX } = S, after = t > P.tc + 1e-12;
  now.p.forEach(([x, y], i) => S.set(S.pk[i], { transform: `translate(${gx(x).toFixed(1)},${gy(y).toFixed(1)})` }));
  // 지나간 길.
  const c = at(P.tc, P).p;
  S.set(S.trail[0], { points: (after ? [[XS, P.y1], c[0], now.p[0]] : [[XS, P.y1], now.p[0]]).map(([x, y]) => `${gx(x).toFixed(1)},${gy(y).toFixed(1)}`).join(' ') });
  S.set(S.trail[1], { points: [[X2, 0], now.p[1]].map(([x, y]) => `${gx(x).toFixed(1)},${gy(y).toFixed(1)}`).join(' ') });
  // 충돌 순간의 자리와 중심을 잇는 선, 각 호. 충돌 뒤에만 그린다.
  S.contact.style.display = after ? '' : 'none';
  c.forEach(([x, y], i) => S.set(S.ghosts[i], { cx: gx(x), cy: gy(y) }));
  S.set(S.centers, { x1: gx(c[0][0]) - Math.cos(P.a) * 0.6 * R * PX, y1: gy(c[0][1]) + Math.sin(P.a) * 0.6 * R * PX, x2: gx(c[1][0]) + Math.cos(P.a) * 2.4 * R * PX, y2: gy(c[1][1]) - Math.sin(P.a) * 2.4 * R * PX });
  S.angles.replaceChildren(); S.anames.replaceChildren();
  if (after) {
    const arc = (cx, cy, from, to, r, lab, side) => {
      const s = to >= from ? 0 : 1, big = Math.abs(to - from) > Math.PI ? 1 : 0;
      S.el('line', { x1: cx, y1: cy, x2: cx + r * 1.6, y2: cy, stroke: '#6a6a6a', 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }, S.angles);
      if (Math.abs(to - from) > 0.01) S.el('path', { d: `M${cx + r},${cy} A${r},${r} 0 ${big} ${s ? 1 : 0} ${(cx + r * Math.cos(to)).toFixed(1)},${(cy - r * Math.sin(to)).toFixed(1)}`, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.5 }, S.angles);
      // 이름은 호의 가운데 방향에 단다. 각이 작으면 x축 점선에서 떼어 놓는다.
      const mid = (from + to) / 2, m = side * Math.max(Math.abs(mid), 0.4);
      const t2 = S.el('text', { x: cx + (r + 16 * q) * Math.cos(m), y: cy - (r + 16 * q) * Math.sin(m) + 6 * q, 'font-size': 18 * q, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }, S.anames);
      t2.innerHTML = lab;
    };
    const r = 2.0 * R * PX;
    arc(gx(c[1][0]), gy(c[1][1]), 0, P.a, r, `${SUB('θ', '2')} = ${fmt(P.a * 180 / Math.PI, 0)}°`, 1);
    // 원판 1이 멈추면(정면 충돌, 같은 질량) 방향이 없으므로 θ1을 그리지 않는다.
    if (P.g.v1f > 1e-9) arc(gx(c[0][0]), gy(c[0][1]), 0, -P.g.th1, r * 0.8, `${SUB('θ', '1')} = ${fmt(P.g.th1 * 180 / Math.PI, 0)}°`, -1);
  }
  // 속도 화살표. 원판 가장자리에서 움직이는 쪽으로 뻗는다.
  now.v.forEach(([vx, vy], i) => {
    const [x, y] = now.p[i], L = Math.hypot(vx, vy) * S.VK, ux = L ? vx / Math.hypot(vx, vy) : 1, uy = L ? vy / Math.hypot(vx, vy) : 0;
    const X = gx(x) + ux * R * PX, Y = gy(y) - uy * R * PX;
    S.VA[i].set(X, Y, X + vx * S.VK, Y - vy * S.VK);
    const nm = after ? SUB('v', `${i + 1}<tspan font-style="italic">f</tspan>`) : SUB('v', `${i + 1}<tspan font-style="italic">i</tspan>`);
    S.VL[i].innerHTML = nm;
    // 이름이 다른 원판에 걸리면 화살표 가운데 위로 올린다.
    const lx = X + ux * (L + 14 * q) - 8 * q, ly = Y - uy * (L + 14 * q) + 7 * q, [ox, oy] = now.p[1 - i];
    const onDisc = Math.hypot(lx + 8 * q - gx(ox), ly - 7 * q - gy(oy)) < R * PX + 16 * q;
    S.set(S.VL[i], onDisc ? { x: X + ux * L / 2 - 8 * q, y: Y - uy * L / 2 - 14 * q } : { x: lx, y: ly });
    S.VL[i].style.display = L > 4 ? '' : 'none';
  });
  const start = t === 0;
  S.set(S.grip, { cx: gx(XS) + R * PX + v1i() * S.VK, cy: gy(P.y1) }); S.grip.style.display = start ? '' : 'none';
  // 운동량 그림. 충돌 전 칸은 늘, 충돌 뒤 칸은 충돌 뒤에만 그린다.
  const { DS, Ox, yB, yA } = D, Pv = D.P, p1 = [m1() * P.g.v1[0], m1() * P.g.v1[1]], tipB = Ox + Pv * DS;
  S.PA.b1.set(Ox, yB - 12 * q, tipB, yB - 12 * q); S.PA.bP.set(Ox, yB + 14 * q, tipB, yB + 14 * q);
  S.set(S.PL.b1, { x: (Ox + tipB) / 2, y: yB - 24 * q }); S.set(S.PL.bP, { x: tipB + 18 * q, y: yB + 21 * q });
  S.set(S.PL.b2, { x: S.boxB.x + 12, y: S.boxB.y + S.boxB.h - 14 * q });
  const H1 = [Ox + p1[0] * DS, yA - p1[1] * DS];
  // 거의 정면 충돌이라 세 화살표가 한 줄에 겹치면 P를 위로 조금 띄워 나란히 그린다.
  // P1f가 왼쪽(뒤)으로 튀면 P2f가 P1f 몸통을 덮으므로 1차원 충돌 그림처럼 P2f를 한 줄 아래에 그리고 점선으로 잇는다.
  const flat = Math.abs(H1[1] - yA) < 18 * q, yP = flat ? yA - 28 * q : yA, back = flat && H1[0] < Ox - 2, y2 = back ? yA + 30 * q : H1[1];
  S.PA.a1.set(Ox, yA, H1[0], H1[1]); S.PA.a2.set(H1[0], y2, tipB, back ? y2 : yA); S.PA.aP.set(Ox, yP, tipB, yP);
  S.set(S.link, { x1: H1[0], x2: H1[0], y1: H1[1], y2 }); S.link.style.display = after && back ? '' : 'none';
  const mid = (a, b, off) => { const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { x: mx + (b[1] - a[1]) / L * off, y: my - (b[0] - a[0]) / L * off + 7 * q }; };
  S.set(S.PL.a1, back ? { x: (Ox + H1[0]) / 2, y: yA - 12 * q } : mid([Ox, yA], H1, -20 * q));
  S.set(S.PL.a2, back ? { x: tipB + 26 * q, y: y2 + 7 * q } : mid(H1, [tipB, yA], -20 * q));
  S.set(S.PL.aP, yP === yA ? { x: (Ox + tipB) / 2, y: yA - 12 * q } : { x: tipB + 18 * q, y: yP + 7 * q });
  for (const key of ['a1', 'a2', 'aP']) { S.PA[key].g.style.display = after ? '' : 'none'; S.PL[key].style.display = after ? '' : 'none'; }
  if (after && Math.hypot(p1[0], p1[1]) * DS < 2) { S.PA.a1.g.style.display = 'none'; S.PL.a1.style.display = 'none'; }
  S.set(S.guides[0], { x1: Ox, x2: Ox, y1: yB - 30 * q, y2: after ? yA + 14 * q : yB + 24 * q });
  S.set(S.guides[1], { x1: tipB, x2: tipB, y1: yB - 30 * q, y2: after ? yA + 14 * q : yB + 24 * q });
  // 수치. 지금 두 원판의 운동량 합과 운동에너지 합.
  const px = m1() * now.v[0][0] + m2() * now.v[1][0], py = m1() * now.v[0][1] + m2() * now.v[1][1];
  const Kt = m1() * (now.v[0][0] ** 2 + now.v[0][1] ** 2) / 2 + m2() * (now.v[1][0] ** 2 + now.v[1][1] ** 2) / 2;
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('m1val').innerHTML = tex(`${fmt(m1(), 2)}\\ \\mathrm{kg}`);
  $('m2val').innerHTML = tex(`${fmt(m2(), 2)}\\ \\mathrm{kg}`);
  $('v1val').innerHTML = tex(`${fmt(v1i(), 2)}\\ \\mathrm{m/s}`);
  $('th2val').innerHTML = tex(`${fmt(Number($('th2').value), 0)}^\\circ`);
  // 소수 자릿수는 처음 값의 크기로 정한다(유효숫자 셋). 재생하는 동안에는 바뀌지 않는다.
  const dP = dec(Pv), dK = dec(m1() * v1i() ** 2 / 2);
  $('Pxval').innerHTML = tex(`\\textcolor{#840025}{P_x = ${fmt(px, dP)}\\ \\mathrm{kg\\cdot m/s}}`);
  $('Pyval').innerHTML = tex(`\\textcolor{#840025}{P_y = ${fmt(py, dP)}\\ \\mathrm{kg\\cdot m/s}}`);
  $('Kval').innerHTML = tex(`K_1 + K_2 = ${fmt(Kt, dK)}\\ \\mathrm{J}`);
}

function reset() { t = 0; draw(); }
function changed() { ck.stop(); t = 0; layout(); draw(); }
const ck = clock({
  step(dt) {
    if (!S) return false;
    const T = tEnd();
    t = Math.min(T, t + dt);
    draw();
    return t < T;
  },
  reset,
  ended: () => !S || t >= tEnd() - 1e-12,
});
for (const id of ['m1', 'm2', 'v1', 'th2']) $(id).addEventListener('input', changed);
reset();
