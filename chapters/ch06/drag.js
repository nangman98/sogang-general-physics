// 6장 "항력과 종단 속력" 시뮬레이션(공용 틀 core/simshell.js). 정지 상태에서 놓은 공(질량 m, 단면적 A)이 공기 속으로 떨어진다.
// 공이 받는 힘은 아래 방향 중력 F_g = mg와 위 방향 항력 D = ½CρAv² (6.2.1)이다. D − F_g = ma (6.2.2)이므로 빨라질수록 D가 커져 가속도가 준다.
// D가 F_g와 같아지면 더 빨라지지 않고 종단 속력 v_t = √(2F_g/(CρA)) (6.2.3)로 떨어진다.
// C = 0.50 (교재가 주는 범위 0.4–1.0 안의 값), ρ = 1.20 kg/m³ (교재 6장 연습문제의 공기 밀도), g = 9.8 m/s²는 맨 위 식 옆에 적는다.
// 왼쪽 장면은 하늘을 떨어지는 공과 D, F_g(주황), 속도 v(파랑) 화살표다. 화면은 공을 따라가고 구름과 떨어진 거리 눈금자가 위로 지나간다.
// 오른쪽은 같은 시간축의 v-t, D-t 그래프이고 v_t, F_g 높이에 점선을 긋는다. 두 그래프가 점선에 다가가는 동안 D 화살표가 F_g 화살표 길이에 다가간다.
// 단면적 A는 slider나 공 가장자리의 손잡이로 바꾼다(공 반지름이 √A에 비례). 떨어지는 동안 바꿔도 이어진다.
// 종단 속력으로 떨어지다 A를 키우면 D > F_g가 되어 느려지고 더 작은 v_t에 다가간다(교재 6.2, 몸을 펴는 고양이와 스카이다이버). 질량을 바꾸면 처음으로 돌아간다.
// 힘 화살표는 가장 큰 F_g(2.5 kg)가 LG px인 한 배율로 그린다. D가 F_g의 1.5배를 넘으면 화살표 끝이 장면 위로 나갈 수 있다.
// A가 일정한 동안의 해 v = v_t tanh(gt/v_t + c) (v > v_t이면 coth)로 프레임마다 정확히 적분한다(forces.js fall).
import { G, drag, terminal, fall } from './forces.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, span, qty } from '../../core/simshell.js';
import { paints, sym, gsub, panel, guide } from './scenery.js';

const T_END = 20, C = 0.5, RHO = 1.2, M_MAX = 2.5, A_MAX = 0.04, RW = 250;   // RW는 읽기 칸(왼쪽 위)의 대략 폭(px)
const $ = id => document.getElementById(id);
const m = () => Number($('m').value), A = () => Number($('A').value);
const Fg = () => m() * G, vt = () => terminal(Fg(), C, RHO, A());
let t = 0, y = 0, v = 0, hist = [{ t: 0, v: 0, D: 0 }], grab = false;
const R = { v: [0, 50], D: [0, 20] };
let S = null, GR = null;   // 장면과 그래프. 화면 크기가 바뀌면 stage가 다시 만든다.

stage($('scene'), k => {
  const { el, set, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240)), RB = Math.min(0.13 * h, 0.13 * w);   // RB는 A = 0.04 m²일 때 공 반지름(px)
  // 세로 배치. 위로 1.5 LG(항력), 아래로 LG(중력)와 이름이 들어가게 공 중심 높이와 LG를 정한다.
  const LG = (h - 2 * RB - 34 * K - 16) / 2.5, cy = h - LG - RB - 8 - 4 * K;
  // RUL은 눈금자 띠 폭(px). 네 자리 이름(예 1200 m, 폭은 글자 크기 12√K의 약 3.3배)과 큰 눈금(11 px) 사이에 3 px가 남게 한다. 20 s 동안 가장 멀리 떨어져도 1300 m 아래다.
  const RUL = Math.max(62, Math.ceil(20 + 40 * Math.sqrt(K)));
  const cx = Math.min(w - RUL - 18 - RB, Math.max(0.5 * w, RW + 30 + RB));   // 공은 읽기 칸 오른쪽, 눈금자 왼쪽
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#sky6)' });
  el('defs').innerHTML = `
    <radialGradient id="ball6" cx="0.35" cy="0.3" r="0.75"><stop offset="0" stop-color="#ffffff"/><stop offset="0.6" stop-color="#f1ead7"/><stop offset="1" stop-color="#c9bc98"/></radialGradient>
    <radialGradient id="cloud6" cx="0.5" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e8eef5"/></radialGradient>`;
  // 구름 한 벌(높이 TH)을 두 번 이어 붙여 위로 흘린다. 구름은 먼 배경이라 공의 절반 빠르기로 지나간다.
  const TH = 1.6 * h, clouds = el('g');
  const puffs = [[0.12, 0.1, 1], [0.78, 0.32, 0.8], [0.3, 0.55, 1.2], [0.86, 0.78, 0.9], [0.08, 0.9, 0.7]];
  for (const off of [0, TH]) for (const [px, py, s] of puffs) {
    const g = el('g', { transform: `translate(${(px * w).toFixed(1)},${(py * TH + off).toFixed(1)}) scale(${(s * K).toFixed(2)})`, opacity: 0.9 }, clouds);
    for (const [ex, ey, rx, ry] of [[0, 0, 34, 14], [-22, 4, 20, 11], [22, 5, 24, 11], [6, -9, 18, 12]]) el('ellipse', { cx: ex, cy: ey, rx, ry, fill: 'url(#cloud6)' }, g);
  }
  // 떨어진 거리 눈금자(오른쪽 끝). 놓은 자리가 0 m이고 공이 내려가는 만큼 위로 지나간다.
  el('rect', { x: w - RUL, y: 0, width: RUL, height: h, fill: '#ffffff', 'fill-opacity': 0.55 });
  el('line', { x1: w - RUL, y1: 0, x2: w - RUL, y2: h, stroke: '#9aa6b2', 'stroke-width': 1.2 });
  const ruler = el('g');
  const ball = el('g');
  S = { el, set, toSvg: k.toSvg, K, w, h, RUL, cx, cy, RB, LG, KF: LG / (M_MAX * G), PX: 3 * K, TH, clouds, ruler, ball,
    AR: { D: bigArrow(k, COLOR.b, { bw: 8 * K, hl: 18 * K, hw: 22 * K }), g: bigArrow(k, COLOR.b, { bw: 8 * K, hl: 18 * K, hw: 22 * K }),
      v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 15 * K, hw: 18 * K }) },
    LB: { D: sym(k, COLOR.b, 'D', '', 20 * K), g: sym(k, COLOR.b, 'F', 'g', 20 * K), v: sym(k, COLOR.vel, 'v', '', 20 * K) } };
  S.LB.D.setAttribute('text-anchor', 'start'); S.LB.g.setAttribute('text-anchor', 'start'); S.LB.v.setAttribute('text-anchor', 'end');
  // 공 가장자리(오른쪽 끝) 손잡이. 공 중심에서 손잡이까지 거리가 공 반지름이 되도록 A를 정한다.
  S.grip = el('circle', { r: 9 * K, fill: '#ffffff', 'fill-opacity': 0.35, stroke: COLOR.ink, 'stroke-width': 2.5, style: 'cursor: ew-resize' });
  S.grip.addEventListener('pointerdown', ev => { ev.preventDefault(); grab = true; $('scene').setPointerCapture(ev.pointerId); });
  draw();
});
// 끄는 동안 A는 (공 중심에서 포인터까지 거리/RB)² × 0.04 m²이다(0.001 m² 단위).
$('scene').addEventListener('pointermove', ev => {
  if (!grab || !S) return;
  const p = S.toSvg(ev), d = Math.hypot(p.x - S.cx, p.y - S.cy);
  const a = Math.max(0.01, Math.min(A_MAX, Math.round(A_MAX * (d / S.RB) ** 2 * 1000) / 1000));
  if (Math.abs(a - A()) > 1e-9) { $('A').value = a; $('A').dispatchEvent(new Event('input')); }
});
for (const e of ['pointerup', 'pointercancel']) $('scene').addEventListener(e, () => { grab = false; });

stage($('graphs'), k => {
  GR = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'v', name: qty('v', 'm/s'), color: COLOR.vel },
    { key: 'D', name: qty('D', 'N'), color: COLOR.b },
  ] });
  GR.k = k;
  GR.gv = guide(k, COLOR.c, gsub('v', 't'), panel({ w: k.w, h: k.h, n: 2, i: 0, tEnd: T_END }, 0, 1));
  GR.gg = guide(k, '#5d5d5d', gsub('F', 'g'), panel({ w: k.w, h: k.h, n: 2, i: 1, tEnd: T_END }, 0, 1));
  for (const key in R) GR.range(key, ...R[key]);
  draw();
});

// 공. 흰 가죽 공에 바느질 선 세 줄과 밝은 반사. 반지름은 √A에 비례한다.
function drawBall(r) {
  const { el, ball } = S;
  ball.replaceChildren();
  el('circle', { r, fill: 'url(#ball6)', stroke: '#8c7f5c', 'stroke-width': 1.5 }, ball);
  for (const th of [0, 120, 240]) el('path', { d: `M0,0 Q${(0.62 * r).toFixed(1)},${(-0.18 * r).toFixed(1)} ${(0.5 * r).toFixed(1)},${(-0.86 * r).toFixed(1)}`,
    fill: 'none', stroke: '#a3936a', 'stroke-width': Math.max(1.2, 0.05 * r), transform: `rotate(${th})` }, ball);
  el('ellipse', { cx: -0.35 * r, cy: -0.42 * r, rx: 0.22 * r, ry: 0.13 * r, fill: '#ffffff', opacity: 0.8, transform: `rotate(-35 ${(-0.35 * r).toFixed(1)} ${(-0.42 * r).toFixed(1)})` }, ball);
  S.set(ball, { transform: `translate(${S.cx.toFixed(1)},${S.cy.toFixed(1)})` });
  S.r = r;
}

// v축은 지금 v_t와 지나온 v를, D축은 F_g와 지나온 D를 0과 함께 담는 1·2·5 끝값으로 정한다. fresh가 아니면 좁히지 않는다.
function setRanges(fresh) {
  const want = { v: span(0, Math.max(vt(), ...hist.map(p => p.v))), D: span(0, Math.max(Fg(), ...hist.map(p => p.D))) };
  for (const key in R) {
    const r = fresh ? want[key] : [Math.min(R[key][0], want[key][0]), Math.max(R[key][1], want[key][1])];
    if (r[0] !== R[key][0] || r[1] !== R[key][1]) { R[key] = r; GR?.range(key, ...r); }
  }
}

function draw() {
  if (!S || !GR) return;
  const { K, cx, cy, RB, KF, PX, el, set, h, w } = S, r = RB * Math.sqrt(A() / A_MAX), D = drag(C, RHO, A(), v), show = (e, on) => { e.style.display = on ? '' : 'none'; };
  if (S.r !== r) drawBall(r);
  // 구름과 눈금자. 공이 y만큼 떨어지면 눈금자는 y·PX, 구름은 그 절반만큼 위로 지나간다.
  set(S.clouds, { transform: `translate(0,${(-((0.5 * y * PX) % S.TH)).toFixed(1)})` });
  S.ruler.replaceChildren();
  for (let n = Math.max(0, Math.ceil((y - cy / PX) / 5) * 5); n <= y + (h - cy) / PX; n += 5) {
    const Y = cy + (n - y) * PX, big = n % 20 === 0;
    el('line', { x1: w - S.RUL, y1: Y, x2: w - S.RUL + (big ? 11 : 6), y2: Y, stroke: '#5d6b78', 'stroke-width': big ? 2 : 1.2 }, S.ruler);
    if (big) el('text', { x: w - 5, y: Y + 5, 'text-anchor': 'end', 'font-size': 12 * Math.sqrt(K), fill: '#3d4954' }, S.ruler).textContent = `${n} m`;
  }
  // 항력 D(공 위에서 위로)와 중력 F_g(공 아래에서 아래로). 같은 배율 KF(px/N)이다.
  const top = cy - r - D * KF, bot = cy + r + Fg() * KF;
  S.AR.D.set(cx, cy - r, cx, top);
  set(S.LB.D, { x: cx + 14 * K, y: Math.max(top + 16 * K, 20 * K) }); show(S.LB.D, D * KF >= 1);
  S.AR.g.set(cx, cy + r, cx, bot);
  set(S.LB.g, { x: cx + 14 * K, y: bot - 4 * K });
  // 속도 v. 공 왼쪽에서 아래로, 축 구간 끝값이 공 중심부터 장면 아래 끝까지의 길이다.
  const xv = cx - RB - 30 * K, len = (h - cy - 10) * v / R.v[1];
  S.AR.v.set(xv, cy, xv, cy + len);
  set(S.LB.v, { x: xv - 10 * K, y: cy + Math.max(len / 2, 0) + 7 * K }); show(S.LB.v, len >= 1);
  set(S.grip, { cx: cx + r, cy });
  GR.draw({ v: hist.map(p => [p.t, p.v]), D: hist.map(p => [p.t, p.D]) }, t);
  GR.gv.set(panel({ w: GR.k.w, h: GR.k.h, n: 2, i: 0, tEnd: T_END }, ...R.v).gy(vt()));
  GR.gg.set(panel({ w: GR.k.w, h: GR.k.h, n: 2, i: 1, tEnd: T_END }, ...R.D).gy(Fg()));
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('mval').innerHTML = tex(`${fmt(m())}\\ \\mathrm{kg}`);
  $('Aval').innerHTML = tex(`${fmt(A(), 3)}\\ \\mathrm{m^2}`);
  $('vtval').innerHTML = tex(`\\textcolor{#840025}{v_t = ${fmt(vt(), 2)}\\ \\mathrm{m/s}}`);
  $('vval').innerHTML = tex(`v = ${fmt(v, 2)}\\ \\mathrm{m/s}`);
  $('Dval').innerHTML = tex(`D = ${fmt(D, 2)}\\ \\mathrm{N}`);
}

function reset() {
  t = 0; y = 0; v = 0; hist = [{ t: 0, v: 0, D: 0 }];
  setRanges(true); draw();
}
const ck = clock({
  step(dt) {
    dt = Math.min(dt, T_END - t);
    ({ y, v } = fall(y, v, vt(), dt)); t += dt;
    if (T_END - t < 1e-9) t = T_END;
    hist.push({ t, v, D: drag(C, RHO, A(), v) });
    draw();
    return t < T_END;
  },
  reset,
  ended: () => t >= T_END,
});
$('A').addEventListener('input', () => {
  if (t >= T_END) return reset();
  if (t > 0) hist.push({ t, v, D: drag(C, RHO, A(), v) });   // A를 바꾼 순간 D가 바로 바뀐다
  setRanges(t === 0 && !ck.running); draw();
});
$('m').addEventListener('input', () => { ck.stop(); reset(); });
reset();
