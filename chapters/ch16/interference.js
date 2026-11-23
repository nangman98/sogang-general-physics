// 16장 "파동의 간섭" 시뮬레이션(공용 틀 core/simshell.js). 진폭 y_m과 파장이 같은 두 사인파가 같은 줄에서 같은 방향(+x)으로 간다.
// 위 칸은 두 파동 y1 = y_m sin(kx − ωt)(파랑)와 y2 = y_m sin(kx − ωt + φ)(주황)를 따로 그린 것이고 아래 칸은 두 파동이 겹친 실제 줄 y′(빨강)다.
// 줄의 변위는 중첩 원리 y′ = y1 + y2 (16.5.1)로 더한다. 그 결과는 식 16.5.6과 같고(waves.test.js) 진폭은 |2y_m cos ½φ| (16.5.7)다.
// 세로 점선 자리에서 위 칸은 y1, y2 화살표를 따로, 아래 칸은 y1 화살표 끝에 y2 화살표를 이어 붙여 그 끝이 줄 위 점과 맞음을 보인다. 점선은 아래 손잡이로 끈다.
// 위상차 φ는 slider(π/12 단위)로 바꾸거나 위 칸을 좌우로 끌어 y2를 밀어 바꾼다. y2를 Δx만큼 오른쪽으로 밀면 φ가 kΔx만큼 줄고 한 파장 밀면 2π만큼 준다.
// 위 칸 오른쪽 위에 한 파장 λ 길이를 표시한다. 읽기 칸은 합성파 진폭(빨강), 위상차(rad와 파장 단위), 간섭의 이름이다.
// 줄은 넓은 화면에서 2 m 남짓, 좁은 화면에서 1 m 남짓을 보이고 양 끝을 흐리게 해 더 이어짐을 나타낸다. 변위는 가로와 같은 축척으로 그린다.
// 시간 그래프는 없고 장면이 한 열을 다 쓴다. 두 칸은 왼쪽 위 읽기 칸 아래에 놓는다. 배율 K로 글자·화살표를 키운다.
import { pair, resultantAmp, wavelength } from './waves.js';
import { sym, draggable, curve, rope, paints } from './rope.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';

const YM = 5, KW = 4 * Math.PI, W = Math.PI, STEP = Math.PI / 12, CARD_Y = 10 + 112;   // y_m (cm), k (rad/m), ω (rad/s), 읽기 칸 아래 끝(px)
const $ = id => document.getElementById(id);
const n = () => +$('phi').value, phi = () => n() * STEP;
let t = 0, xe = null, S = null;
const gcd = (a, b) => (b ? gcd(b, a % b) : a);
// π/12의 n배를 분수로. 0, π/12, π/6, …, 2π
function piText(m) {
  if (m === 0) return '0';
  const g = gcd(m, 12), a = m / g, b = 12 / g;
  return b === 1 ? `${a === 1 ? '' : a}\\pi` : `\\tfrac{${a}}{${b}}\\pi`;
}

stage($('scene'), k => {
  const { el, w, h } = k;
  // 축척 SC는 줄 2 m(좁으면 1 m)가 화면 폭에 들도록 하되, 칸 이름 아래로 가장 큰 변위 2y_m이 들어가지 않으면 더 줄인다. 그때는 줄이 더 길게 보인다.
  const K = Math.max(1, Math.min(1.8, h / 240, w / 320)), top = CARD_Y + 12, RH = (h - top - 8) / 2, Y1 = top + RH / 2, Y2 = top + 1.5 * RH;
  const SC = Math.min((w - 24) / (w < 700 ? 1 : 2), (RH / 2 - 6 - 19 * K - 6) / (2 * YM / 100)), XL = (w - 24) / SC, X0 = 12, X = x => X0 + SC * x;
  if (xe === null || xe > 0.9 * XL) xe = Math.round(XL * 50) / 100;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#rope-sky)' });
  el('rect', { x: 0, y: top + RH, width: w, height: h - top - RH, fill: '#ffffff', 'fill-opacity': 0.55 });
  el('line', { x1: 0, y1: top + RH, x2: w, y2: top + RH, stroke: '#c8d2db', 'stroke-width': 1.5 });
  for (const Y of [Y1, Y2]) el('line', { x1: 0, y1: Y, x2: w, y2: Y, stroke: '#b9c3cc', 'stroke-width': 1.2, 'stroke-dasharray': '6 6' });
  // 칸 이름. 위 칸은 두 파동의 색 견본, 아래 칸은 합.
  const lab = (x, y, color, html) => { const e = el('text', { x, y, 'font-size': 19 * K, 'font-family': 'Times New Roman, serif', fill: color, stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'pointer-events': 'none' }); e.innerHTML = html; return e; };
  const sub = (b, s) => `<tspan font-style="italic">${b}</tspan><tspan font-size="0.7em" dy="${4 * K}">${s}</tspan><tspan dy="${-4 * K}"> </tspan>`;
  const ly = top + 6 + 15 * K;   // 칸 이름 글자 아래 끝. 가장 큰 변위(2y_m)보다 위에 온다
  el('line', { x1: 14, y1: ly - 6 * K, x2: 14 + 26 * K, y2: ly - 6 * K, stroke: COLOR.a, 'stroke-width': 3 });
  lab(20 + 26 * K, ly, COLOR.a, sub('y', '1'));
  el('line', { x1: 50 + 46 * K, y1: ly - 6 * K, x2: 50 + 72 * K, y2: ly - 6 * K, stroke: COLOR.b, 'stroke-width': 3 });
  lab(56 + 72 * K, ly, COLOR.b, sub('y', '2'));
  lab(14, top + RH + 6 + 15 * K, COLOR.c, `<tspan font-style="italic">y</tspan>′ = ${sub('y', '1')}+ ${sub('y', '2')}`);
  // 한 파장 λ. 위 칸 오른쪽 위에 고정해 두고 파동이 그 밑을 지나간다.
  const lam = wavelength(KW), bx2 = X(XL) - 30 * K, bx1 = bx2 - lam * SC, by = Y1 - 2 * YM / 100 * SC - 6 * K;
  el('path', { d: `M${bx1},${by - 6 * K}v${12 * K}M${bx1},${by}H${bx2}M${bx2},${by - 6 * K}v${12 * K}`, stroke: COLOR.ink, 'stroke-width': 1.5, fill: 'none' });
  const tl = el('text', { x: (bx1 + bx2) / 2, y: by - 9 * K, 'text-anchor': 'middle', 'font-size': 18 * K, 'font-family': 'Times New Roman, serif', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' });
  tl.innerHTML = `<tspan font-style="italic">λ</tspan> = ${fmt(lam, 2)} m`;
  S = { k, el, set: k.set, K, w, h, SC, X0, X, XL, top, RH, Y1, Y2,
    drag: el('rect', { x: 0, y: top, width: w, height: RH, fill: '#ffffff', 'fill-opacity': 0, class: 'row1' }),
    w1: rope(k, 'if-y1', K, { stops: [[0, 0], [X(0.1 * XL), 1], [X(0.9 * XL), 1], [w, 0]], color: COLOR.a, width: 2.2 }),
    w2: rope(k, 'if-y2', K, { stops: [[0, 0], [X(0.1 * XL), 1], [X(0.9 * XL), 1], [w, 0]], color: COLOR.b, width: 2.2 }),
    str: rope(k, 'if-str', K, { stops: [[0, 0], [X(0.1 * XL), 1], [X(0.9 * XL), 1], [w, 0]], color: COLOR.c, width: 3.6 }),
    mark: el('line', { stroke: COLOR.ink, 'stroke-opacity': 0.55, 'stroke-width': 1.3, 'stroke-dasharray': '4 4', 'pointer-events': 'none' }),
    link: el('line', { stroke: '#7a7a7a', 'stroke-width': 1.2, 'stroke-dasharray': '2 3', 'pointer-events': 'none' }) };
  const size = { bw: 5 * K, hl: 11 * K, hw: 13 * K };
  S.A = { a1: bigArrow(k, COLOR.a, size), a2: bigArrow(k, COLOR.b, size), b1: bigArrow(k, COLOR.a, size), b2: bigArrow(k, COLOR.b, size) };
  for (const a of Object.values(S.A)) a.g.style.pointerEvents = 'none';
  S.dot = el('circle', { r: 5.5 * K, fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 2, 'pointer-events': 'none' });
  // y2의 봉우리 하나에 단 손잡이. 위 칸 어디를 끌어도 y2가 밀린다.
  S.hand = el('circle', { r: 8 * K, fill: '#ffffff', 'fill-opacity': 0.6, stroke: COLOR.b, 'stroke-width': 3, class: 'hand' });
  let x0 = 0, n0 = 0;
  const slide = { cursor: 'ew-resize', down(p) { x0 = p.x; n0 = n(); },
    move(p) { const m = (((Math.round(n0 - KW * (p.x - x0) / S.SC / STEP)) % 24) + 24) % 24; if (m !== n()) { $('phi').value = m; draw(); } } };
  draggable(k, S.drag, slide); draggable(k, S.hand, slide);
  // 세로 점선 아래 손잡이. 끌면 점선 자리 x가 바뀐다(0.01 m 단위).
  S.grip = el('circle', { r: 8 * K, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5, class: 'grip' });
  draggable(k, S.grip, { cursor: 'ew-resize', move(p) {
    const x = Math.max(0.1 * S.XL, Math.min(0.9 * S.XL, Math.round((p.x - S.X0) / S.SC * 100) / 100));
    if (x !== xe) { xe = x; draw(); }
  } });
  draw();
});

function draw() {
  if (!S) return;
  const { X, SC, K, Y1, Y2, set } = S, f = phi(), Y = (y0, y) => y0 - y / 100 * SC, at = x => pair(YM, KW, W, f, x, t);
  const xOf = Z => (Z - S.X0) / SC;
  S.w1.set(curve(0, S.w, Z => Y(Y1, at(xOf(Z)).y1), 400));
  S.w2.set(curve(0, S.w, Z => Y(Y1, at(xOf(Z)).y2), 400));
  S.str.set(curve(0, S.w, Z => { const q = at(xOf(Z)); return Y(Y2, q.y1 + q.y2); }, 400));
  // y2 손잡이. kx − ωt + φ = π/2 + 2πj인 봉우리 가운데 화면 가운데에 가장 가까운 것
  const lam = wavelength(KW), c0 = (Math.PI / 2 + W * t - f) / KW, mid = S.XL / 2, xc = c0 + Math.round((mid - c0) / lam) * lam;
  set(S.hand, { cx: X(xc), cy: Y(Y1, YM) });
  const q = at(xe), Xe = X(xe);
  set(S.mark, { x1: Xe, y1: S.top + 4, x2: Xe, y2: S.h - 6 });
  set(S.grip, { cx: Xe, cy: S.h - 6 - 10 * K });
  const d = 6 * K;
  S.A.a1.set(Xe - d, Y1, Xe - d, Y(Y1, q.y1));
  S.A.a2.set(Xe + d, Y1, Xe + d, Y(Y1, q.y2));
  S.A.b1.set(Xe - d, Y2, Xe - d, Y(Y2, q.y1));
  S.A.b2.set(Xe + d, Y(Y2, q.y1), Xe + d, Y(Y2, q.y1 + q.y2));
  set(S.link, { x1: Xe - d, y1: Y(Y2, q.y1), x2: Xe + d, y2: Y(Y2, q.y1) });
  set(S.dot, { cx: Xe, cy: Y(Y2, q.y1 + q.y2) });
  const m = n() % 24, amp = resultantAmp(YM, f);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('phival').innerHTML = tex(`${piText(n())}${n() ? '\\ \\mathrm{rad}' : ''}`);
  $('amp').innerHTML = tex(`\\textcolor{#840025}{y'_m = |2y_m\\cos\\tfrac12\\phi| = ${fmt(amp, 2)}\\ \\mathrm{cm}}`);
  $('phinow').innerHTML = `${tex(`\\phi = ${fmt(f, 2)}\\ \\mathrm{rad}`)} = ${fmt(n() / 24, 2)} 파장`;
  $('kind').textContent = m === 0 ? '완전 보강 간섭' : m === 12 ? '완전 상쇄 간섭' : '중간 간섭';
}

clock({ step(dt) { t += dt; draw(); return true; }, reset() { t = 0; draw(); } });
$('phi').addEventListener('input', draw);
