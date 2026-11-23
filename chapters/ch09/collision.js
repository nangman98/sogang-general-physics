// 9장 "1차원 충돌" 시뮬레이션(공용 틀 core/simshell.js). 마찰 없는 공기 궤도(길이 2 m) 위에서 활차 1(질량 m1)이 처음 속도 v1i로
// 정지한 활차 2(질량 m2)에 부딪힌다(교재 9.6–9.7, 그림 9.6.2와 9.7.1). 두 활차가 맞닿는 순간 속도가 바뀐다고 본다.
// 탄성 충돌이면 마주 보는 끝에 용수철 범퍼를 달고 (9.7.6, 9.7.7)로, 완전 비탄성 충돌이면 찍찍이를 달고 두 활차가 붙어 V (9.6.4)로 간다.
// 맨 아래는 궤도와 두 활차, 속도 v1, v2 화살표(파랑)와 값이다. 위 첫 줄은 m1v1(파랑)에 m2v2(주황)를 머리–꼬리로 이은 화살표와
// 그 합 P(진한 빨강)이다. 두 화살표의 합은 충돌 전후 늘 같은 점(P의 머리)에 닿는다(9.6.2). 둘째 줄은 K1과 K2를 이어 쌓은 막대와 처음 합 점선이다.
// 활차 하나가 궤도 끝 멈춤쇠에 닿으면 끝난다. 멈춰 있을 때 활차 1 속도 화살표 끝 손잡이를 끌면 v1i가 바뀐다(0.05 m/s 단위).
// 운동량 줄과 에너지 줄의 눈금은 설정마다 이번 충돌 전후 값이 다 들어가도록 정한다. 움직임은 충돌 시각을 따로 풀어 정확히 계산한다.
// 질량, 처음 속도, 충돌 종류를 바꾸면 처음으로 돌아간다. 글자·화살표는 장면 높이에 맞춰 함께 키운다(배율 K, 1.8배까지).
import { elastic1D, inelastic1D, meetTime } from './momentum.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow, stepOf, minus, qty } from '../../core/simshell.js';

const TRACK = 2, LG = 0.16, X1 = 0.4, X2 = 1.15;   // m. 활차 길이 LG, 처음 중심 위치 X1, X2
const C1 = '#2f7fb8', C2 = '#d8901c';             // 활차 1, 2의 색. 운동량 화살표도 같은 색이다.
const $ = id => document.getElementById(id);
const m1 = () => Number($('m1').value), m2 = () => Number($('m2').value), v1i = () => Number($('v1').value);
const elastic = () => $('el').checked;
const IT = s => `<tspan font-style="italic" font-family="Times New Roman, serif">${s}</tspan>`;
const dec = v => Math.max(2, 2 - Math.floor(Math.log10(Math.abs(v) || 1)));   // 유효숫자 셋이 보이는 소수 자릿수
const SUB = (b, s) => `${IT(b)}<tspan baseline-shift="sub" font-size="0.68em">${s}</tspan>`;
let t = 0, x = [X1, X2], v = [0, 0], hit = false, drag = false;
let S = null, AX = null;   // 장면과 이번 설정의 눈금. 화면 크기가 바뀌면 stage가 다시 만든다.

$('Pval').innerHTML = tex('\\textcolor{#840025}{m_1v_1 + m_2v_2 = 0.000\\ \\mathrm{kg\\cdot m/s}}'); $('Kval').innerHTML = tex('K_1 + K_2 = 0.000\\ \\mathrm{J}');
stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240, w / 330)), q = Math.sqrt(K);
  const ro = document.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect();
  const RX = ro.right - sv.left, RB = ro.bottom - sv.top, wide = w - RX > 480;
  el('defs').innerHTML = `
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f9"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="alu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset="0.5" stop-color="#c3cad1"/><stop offset="1" stop-color="#8f99a3"/></linearGradient>
    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7fb6dd"/><stop offset="1" stop-color="${C1}"/></linearGradient>
    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3c76e"/><stop offset="1" stop-color="${C2}"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#sky)' });
  // 위 두 줄(운동량, 운동에너지)의 자리. 넓으면 수치 칸 오른쪽, 좁으면 수치 칸 아래.
  const RL = wide ? RX + 70 * q : 100 * q, RR = w - 70 * q, R0 = wide ? 30 * q : RB + 30 * q;
  const rowP = { A: R0, B: R0 + 26 * q, C: R0 + 56 * q, axis: R0 + 76 * q }, rowK = { y: R0 + 128 * q, hgt: 24 * q, axis: R0 + 156 * q };
  const nameAt = (y, html) => { el('text', { x: RL - 14 * q, y, 'text-anchor': 'end', 'font-size': 15 * q, fill: '#555555' }).innerHTML = html; };
  nameAt(rowP.C + 6 * q, `${IT('p')} (kg·m/s)`); nameAt(rowK.y + rowK.hgt / 2 + 6 * q, `${IT('K')} (J)`);
  const axP = el('g'), axK = el('g');
  // 궤도. 바닥 받침 위 알루미늄 보, 공기 구멍, 양 끝 멈춤쇠. 1 m의 길이(px)는 궤도가 장면 폭에 들어가게 정한다.
  const TL = 30 * q, PX = (w - TL - 80 * q) / TRACK, TY = h - 46 * q, GH = 34 * q, gx = u => TL + u * PX;
  el('rect', { x: TL - 10 * q, y: TY, width: TRACK * PX + 20 * q, height: 16 * q, rx: 3, fill: 'url(#alu)', stroke: '#6b747d', 'stroke-width': 1.2 });
  for (let u = 0.05; u < TRACK; u += 0.05) el('circle', { cx: gx(u), cy: TY + 5 * q, r: 1.6 * q, fill: '#5d666f' });
  for (const u of [0, TRACK]) el('rect', { x: gx(u) + (u ? 0 : -9 * q), y: TY - 20 * q, width: 9 * q, height: 22 * q, rx: 2, fill: '#59626b' });
  for (let u = 0; u <= TRACK + 1e-9; u += 0.5) {
    el('line', { x1: gx(u), x2: gx(u), y1: TY + 16 * q, y2: TY + 22 * q, stroke: '#4c565f', 'stroke-width': 1.3 });
    el('text', { x: gx(u), y: TY + 36 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#4c565f' }).textContent = String(u);
  }
  el('text', { x: gx(TRACK) + 6 * q, y: TY + 36 * q, 'font-size': 14 * q }).innerHTML = `${IT('x')} (m)`;
  // 활차. 궤도를 감싸는 ㅅ자 몸통과 위 질량 표시. 마주 보는 끝에 범퍼(용수철 또는 찍찍이).
  const glider = (fill, name) => {
    const g = el('g'), L = LG * PX, ins = Math.min(8 * q, 0.15 * L);
    el('path', { d: `M${-L / 2},${GH * 0.25} L${-L / 2 + ins},${-GH * 0.75} H${L / 2 - ins} L${L / 2},${GH * 0.25} Z`, fill, stroke: '#3c4650', 'stroke-width': 1.5 }, g);
    el('text', { y: -GH * 0.12, 'text-anchor': 'middle', 'font-size': Math.min(17 * q, 0.5 * L), 'font-weight': 700, fill: '#ffffff', stroke: '#00000055', 'stroke-width': 3, 'paint-order': 'stroke' }, g).innerHTML = SUB('m', name);
    return g;
  };
  const G1 = glider('url(#g1)', '1'), G2 = glider('url(#g2)', '2');
  const bump1 = el('path', { fill: 'none', stroke: '#2b2b2b', 'stroke-width': 2.2 * q }), pads = [0, 1].map(() => el('rect', { width: 4 * q, height: GH * 0.5, fill: '#3b3b3b', stroke: '#777777', 'stroke-dasharray': '1 2' }));
  const varr = c => bigArrow(k, c, { bw: 6 * K, hl: 14 * K, hw: 17 * K });
  const VA = [varr(COLOR.vel), varr(COLOR.vel)], VL = [0, 1].map(() => el('text', { 'font-size': 17 * q, fill: COLOR.vel, 'text-anchor': 'middle', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }));
  const grip = el('circle', { r: 9 * q, fill: '#ffffff', stroke: COLOR.vel, 'stroke-width': 3, style: 'cursor: ew-resize' });
  grip.addEventListener('pointerdown', ev => { ev.preventDefault(); ck.stop(); reset(); drag = true; $('scene').setPointerCapture(ev.pointerId); });
  // 운동량 줄. 기준점 O와 P 머리의 세로 점선, m1v1, m2v2, P 화살표.
  const guides = [el('line', { stroke: '#8a8a8a', 'stroke-width': 1.2, 'stroke-dasharray': '4 4' }), el('line', { stroke: COLOR.c, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' })];
  const link = el('line', { stroke: '#8a8a8a', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' });
  const parr = c => bigArrow(k, c, { bw: 8 * q, hl: 16 * q, hw: 20 * q });
  const PA = { p1: parr(C1), p2: parr(C2), P: parr(COLOR.c) };
  const plab = (c, html) => { const t = el('text', { 'font-size': 18 * q, fill: c, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' }); t.innerHTML = html; return t; };
  const PL = { p1: plab(C1, `${SUB('m', '1')}${SUB('v', '1')}`), p2: plab(C2, `${SUB('m', '2')}${SUB('v', '2')}`), P: plab(COLOR.c, IT('P')) };
  PL.P.setAttribute('font-weight', 700);
  // 운동에너지 줄. K1, K2 막대와 처음 합 점선.
  const KB = [el('rect', { height: rowK.hgt, fill: C1 }), el('rect', { height: rowK.hgt, fill: C2 })];
  const KN = [el('text', {}), el('text', {})];
  KN.forEach((t, i) => { for (const [a, b] of Object.entries({ 'font-size': 17 * q, fill: '#ffffff', 'text-anchor': 'middle', 'font-weight': 700 })) t.setAttribute(a, b); t.innerHTML = SUB('K', String(i + 1)); });
  const K0 = el('line', { stroke: COLOR.ink, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' }), K0L = el('text', { 'font-size': 13 * q, fill: '#555555', 'text-anchor': 'middle' });
  K0L.textContent = '처음 합';
  S = { el, set, toSvg: k.toSvg, K, q, w, RL, RR, rowP, rowK, axP, axK, PX, gx, TY, GH, G1, G2, bump1, pads, VA, VL, grip, guides, link, PA, PL, KB, KN, K0, K0L, VK: 70 * K };   // 1 m/s의 속도 화살표가 70K px
  scales(); draw();
});
// 끄는 동안 손잡이 위치로 v1i를 정한다(0.1–1 m/s).
$('scene').addEventListener('pointermove', ev => {
  if (!drag || !S) return;
  const u = 2 * (S.toSvg(ev).x - S.gx(x[0])) / S.VK, val = Math.max(0.1, Math.min(1, Math.round(u * 20) / 20));
  if (val !== v1i()) { $('v1').value = val; changed(); }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { drag = false; });

// 충돌 뒤 속도. 탄성이면 (9.7.6, 9.7.7), 완전 비탄성이면 (9.6.4).
function after() { return (elastic() ? elastic1D : inelastic1D)(m1(), m2(), v1i(), 0); }
// 이번 설정에서 운동량 줄과 에너지 줄이 지나는 구간. 운동량은 [min(0, p1f), max(P, p2f)], 에너지는 [0, 처음 K].
function scales() {
  if (!S) return;
  const P = m1() * v1i(), [a, b] = after(), lo = Math.min(0, m1() * a), hi = Math.max(P, m2() * b + Math.max(0, m1() * a));
  const K1 = m1() * v1i() ** 2 / 2;
  AX = { lo, hi, K: K1 };
  const { RL, RR, q } = S;
  S.px = u => RL + 10 * q + (RR - RL - 20 * q) * (u - lo) / (hi - lo);
  S.kx = u => RL + 10 * q + (RR - RL - 20 * q) * 0.85 * u / K1;   // 처음 K가 줄 길이의 85%
  axis(S.axP, S.rowP.axis, lo, hi, u => S.px(u));
  axis(S.axK, S.rowK.axis, 0, K1, u => S.kx(u));
}
// 줄 아래 눈금. 값 → 화면 x는 f.
function axis(g, y, lo, hi, f) {
  g.replaceChildren();
  const { el, q, RL, RR } = S, st = stepOf(0, Math.max(Math.abs(lo), hi));
  el('line', { x1: RL, x2: RR, y1: y, y2: y, stroke: COLOR.ink, 'stroke-width': 1.2 }, g);
  for (let u = Math.ceil(lo / st - 1e-9) * st; u <= hi + 1e-9; u += st) {
    el('line', { x1: f(u), x2: f(u), y1: y, y2: y + 5, stroke: COLOR.ink }, g);
    el('text', { x: f(u), y: y + 18 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#555555' }, g).textContent = minus(+u.toPrecision(6));
  }
}

function draw() {
  if (!S || !AX) return;
  const { K, q, gx, TY, GH, rowP, rowK } = S, L = LG * S.PX;
  S.set(S.G1, { transform: `translate(${gx(x[0]).toFixed(1)},${(TY - GH * 0.25).toFixed(1)})` });
  S.set(S.G2, { transform: `translate(${gx(x[1]).toFixed(1)},${(TY - GH * 0.25).toFixed(1)})` });
  // 범퍼. 탄성 충돌이면 활차 1 앞 끝에 고무줄 고리(맞닿으면 눌린다), 완전 비탄성 충돌이면 마주 보는 두 끝에 찍찍이.
  const f1 = gx(x[0]) + L / 2, b2 = gx(x[1]) - L / 2, by = TY - GH * 0.4, ring = Math.max(1, Math.min(10 * q, b2 - f1));
  S.set(S.bump1, { d: `M${f1.toFixed(1)},${(by - 8 * q).toFixed(1)} A${ring.toFixed(1)},${(8 * q).toFixed(1)} 0 0 1 ${f1.toFixed(1)},${(by + 8 * q).toFixed(1)}` });
  S.set(S.pads[0], { x: f1, y: by - GH * 0.25 }); S.set(S.pads[1], { x: b2 - 4 * q, y: by - GH * 0.25 });
  S.bump1.style.display = elastic() ? '' : 'none';
  for (const pd of S.pads) pd.style.display = elastic() ? 'none' : '';
  // 속도 화살표와 값. 활차 위에 가운데를 맞춰 그린다(궤도 끝에서도 장면을 벗어나지 않는다).
  const vy = TY - GH - 30 * q;
  v.forEach((u, i) => {
    const X = gx(x[i]), l = u * S.VK;
    S.VA[i].set(X - l / 2, vy, X + l / 2, vy);
    S.VL[i].innerHTML = `${SUB('v', String(i + 1))} = ${minus(+u.toFixed(2))} m/s`;
    S.set(S.VL[i], { x: X, y: vy - 16 * q });
  });
  // 완전 비탄성 충돌 뒤에는 붙은 두 활차의 속도 V 하나만 쓴다.
  const stuck = hit && !elastic();
  S.VL[1].style.display = stuck ? 'none' : '';
  S.VA[1].g.style.visibility = stuck ? 'hidden' : '';
  if (stuck) {
    const X = (gx(x[0]) + gx(x[1])) / 2, l = v[0] * S.VK;
    S.VA[0].set(X - l / 2, vy, X + l / 2, vy);
    S.VL[0].innerHTML = `${IT('V')} = ${minus(+v[0].toFixed(2))} m/s`; S.set(S.VL[0], { x: X });
  }
  const atStart = t === 0 && !hit;
  S.set(S.grip, { cx: gx(x[0]) + v[0] * S.VK / 2, cy: vy }); S.grip.style.display = atStart ? '' : 'none';
  // 운동량 줄. m1v1은 O에서, m2v2는 m1v1의 머리 아래에서 시작한다. P는 O에서.
  const p1 = m1() * v[0], p2 = m2() * v[1], P = m1() * v1i(), O = S.px(0), H1 = S.px(p1), H2 = S.px(p1 + p2), HP = S.px(P);
  S.PA.p1.set(O, rowP.A, H1, rowP.A); S.PA.p2.set(H1, rowP.B, H2, rowP.B); S.PA.P.set(O, rowP.C, HP, rowP.C);
  S.set(S.link, { x1: H1, x2: H1, y1: rowP.A, y2: rowP.B }); S.link.style.display = Math.abs(p2) > 1e-9 ? '' : 'none';
  S.set(S.guides[0], { x1: O, x2: O, y1: rowP.A - 14 * q, y2: rowP.axis });
  S.set(S.guides[1], { x1: HP, x2: HP, y1: rowP.A - 14 * q, y2: rowP.axis });
  const lab = (t, X, Y, show) => { S.set(t, { x: X, y: Y }); t.style.display = show ? '' : 'none'; };
  lab(S.PL.p1, Math.max(O, H1) + 8 * q, rowP.A + 6 * q, Math.abs(p1) > 1e-9);
  S.PL.p1.setAttribute('text-anchor', 'start');
  if (p1 < 0) { S.PL.p1.setAttribute('text-anchor', 'end'); S.set(S.PL.p1, { x: H1 - 8 * q }); }
  lab(S.PL.p2, Math.max(H1, H2) + 8 * q, rowP.B + 6 * q, Math.abs(p2) > 1e-9);
  lab(S.PL.P, HP + 8 * q, rowP.C + 7 * q, true);
  // 운동에너지 줄.
  const K1 = m1() * v[0] ** 2 / 2, K2 = m2() * v[1] ** 2 / 2, k0 = S.kx(0), k1 = S.kx(K1), k2 = S.kx(K1 + K2);
  S.set(S.KB[0], { x: k0, y: rowK.y, width: k1 - k0 }); S.set(S.KB[1], { x: k1, y: rowK.y, width: k2 - k1 });
  [[k0, k1], [k1, k2]].forEach(([a, b], i) => { S.set(S.KN[i], { x: (a + b) / 2, y: rowK.y + rowK.hgt / 2 + 6 * q }); S.KN[i].style.display = b - a > 34 * q ? '' : 'none'; });
  const kk = S.kx(AX.K);
  S.set(S.K0, { x1: kk, x2: kk, y1: rowK.y - 8 * q, y2: rowK.axis }); S.set(S.K0L, { x: kk, y: rowK.y - 12 * q });
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('m1val').innerHTML = tex(`${fmt(m1(), 2)}\\ \\mathrm{kg}`);
  $('m2val').innerHTML = tex(`${fmt(m2(), 2)}\\ \\mathrm{kg}`);
  $('v1val').innerHTML = tex(`${fmt(v1i(), 2)}\\ \\mathrm{m/s}`);
  // 소수 자릿수는 처음 값의 크기로 정한다(유효숫자 셋). 재생하는 동안에는 바뀌지 않는다.
  const dP = dec(P), dK = dec(AX.K);
  $('Pval').innerHTML = tex(`\\textcolor{#840025}{m_1v_1 + m_2v_2 = ${fmt(p1 + p2, dP)}\\ \\mathrm{kg\\cdot m/s}}`);
  $('Kval').innerHTML = tex(`K_1 + K_2 = ${fmt(K1 + K2, dK)}\\ \\mathrm{J}`);
}

// 한 활차라도 궤도 끝 멈춤쇠에 닿았는가.
function out() { return x[0] - LG / 2 <= 1e-9 || x[1] + LG / 2 >= TRACK - 1e-9; }
// 끝 멈춤쇠에 닿기까지 남은 시간.
function toEnd() { return Math.min(...[[x[0], v[0], -1], [x[1], v[1], 1]].map(([p, u, d]) => (u * d > 1e-12 ? ((d > 0 ? TRACK - LG / 2 : LG / 2) - p) / u : Infinity))); }
function reset() { t = 0; x = [X1, X2]; v = [v1i(), 0]; hit = false; draw(); }
function changed() { ck.stop(); reset(); scales(); draw(); }
const ck = clock({
  step(dt) {
    let left = dt;
    // 충돌 전이면 맞닿는 시각까지 먼저 간다.
    if (!hit) {
      const tc = meetTime(x[1] - x[0] - LG, v[0], v[1]);
      if (tc <= left) { x = x.map((p, i) => p + v[i] * tc); t += tc; left -= tc; v = after(); hit = true; }
    }
    const te = toEnd(), u = Math.min(left, te);
    x = x.map((p, i) => p + v[i] * u); t += u;
    draw();
    return te > left;
  },
  reset,
  ended: () => out(),
});
for (const id of ['m1', 'm2', 'v1', 'el', 'in']) $(id).addEventListener(id === 'el' || id === 'in' ? 'change' : 'input', changed);
reset(); scales(); draw();
