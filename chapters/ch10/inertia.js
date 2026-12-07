// 10장 "회전 관성" 시뮬레이션(공용 틀 core/simshell.js, 장면 도우미 view3d.js). 수직 축 위에 가벼운 막대를 얹은 같은 장치 A, B를 나란히 두고 비스듬히 내려다본다.
// 막대마다 질량 m = 1.0 kg인 쇠공 두 개를 축에서 같은 거리(A는 r_A, B는 r_B)에 끼운다. 막대·바퀴통·축의 회전 관성은 무시하므로 I = Σ m r² = 2mr²다(식 10.4.3).
// 두 장치에 같은 돌림힘 τ를 주면 정지에서 출발해 각가속도 α = τ/I (식 10.7.1)로 빨라진다. 공이 축에서 멀수록 I가 커서 같은 τ로도 α가 작다.
// 바퀴통 위 주황 굽은 화살표가 τ, 축에 감긴 분홍·파랑 굽은 화살표가 α와 ω다. +z 쪽(위)에서 볼 때 반시계 방향이 +다.
// 굽은 화살표가 감긴 각은 τ는 slider 끝값(0.10 N·m), α·ω는 오른쪽 그래프 세로축 끝값일 때 300°다. 그래서 A와 B의 화살표 길이를 바로 견줄 수 있다.
// 오른쪽은 같은 시간축의 ω-t, α-t 그래프다. A는 실선, B는 점선이고 ω-t의 기울기가 α다.
// 공을 막대를 따라 끌거나(방향키도 된다) slider로 r_A, r_B를 바꾼다(0.05 m 단위). τ나 r을 바꾸면 t = 0, ω = 0으로 돌아가고 막대 방향은 그대로 둔다.
// α가 일정하므로 θ = θ0 + αt²/2, ω = αt로 바로 계산한다(식 10.2.1, 10.2.2, 오차 없음). 5 s가 되면 멈춘다.
// 범위는 r 0.15–0.5 m, τ 0.02–0.10 N·m다. α가 가장 큰 경우(2.2 rad/s²)에도 5 s 뒤 ω가 11 rad/s여서 막대가 너무 빨리 돌지 않는다.
// 장치·글자·화살표는 장면 크기에 맞춰 함께 키운다(배율 K).
import { inertia, angAccel, spin } from './rotation.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, span, qty } from '../../core/simshell.js';
import { scaleOf, camera, ellArc, ptsAttr, curvedArrow, cylinder, ball, sym, halo, panelMap } from './view3d.js';

const M = 1.0, T_END = 5, TAU_MAX = 0.1, R_MIN = 0.15, R_MAX = 0.5;
const ROD = 0.56, BALL = 0.05, HUB = 0.04, AXLE = 0.62, PITCH = 40 * Math.PI / 180;   // 막대 반길이, 공·바퀴통 반지름, 축 길이(m), 내려다보는 각
const KEYS = ['A', 'B'];
const $ = id => document.getElementById(id);
const tau = () => Number($('tau').value);
const rOf = key => Number($(`r${key}`).value);
const Iof = key => inertia([[M, rOf(key)], [M, rOf(key)]]);
const alphaOf = key => angAccel(tau(), Iof(key));
let t = 0;
const th0 = { A: 0, B: 0 }, th = { A: 0, B: 0 };
const R = { w: [0, 1], a: [0, 1] };
let S = null, G = null;   // 장면과 그래프. 화면 크기가 바뀌면 stage가 다시 만든다.

fillReadout();   // 장면을 그리기 전에 읽기 칸을 채워 그 높이만큼 장치를 내린다.
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K), s = Math.sin(PITCH), c = Math.cos(PITCH);
  const top = document.querySelector('.readout').offsetHeight + 14, lab = 26 * K;
  // 넓은 화면은 A, B를 나란히, 좁은 화면(폭 600 px 아래)은 위아래로 놓는다. 칸마다 가로는 막대가, 세로는 이름 칸 + 막대가 도는 타원 + 축 + 받침이 들어가는 축척이다.
  const wide = w >= 600, cw = wide ? w / 2 : w, ch = wide ? h - top : (h - top) / 2;
  const need = ROD * s + Math.max(ROD * s, (AXLE + 0.04) * c + 0.17 * s);   // 막대 면 위아래로 차지하는 높이(m)
  const U = Math.min((cw / 2 - 8) / (ROD + 0.03), (ch - lab - 10) / need);
  const cell = i => ({ X: wide ? cw * (i + 0.5) : w / 2, y0: wide ? top : top + i * ch });
  const cyOf = y0 => y0 + lab + U * ROD * s + Math.max(0, (ch - lab - 10 - U * need) / 2);   // 남는 높이는 위아래로 나눈다
  el('defs').innerHTML = `
    <linearGradient id="wall10i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8eef5"/><stop offset="1" stop-color="#f6f8fb"/></linearGradient>
    <linearGradient id="desk10i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3d2b5"/><stop offset="1" stop-color="#cdb48c"/></linearGradient>
    <linearGradient id="steel10i" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7d848c"/><stop offset="0.35" stop-color="#e6e9ec"/><stop offset="1" stop-color="#6c737b"/></linearGradient>
    <linearGradient id="iron10i" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a3f45"/><stop offset="0.4" stop-color="#6d747c"/><stop offset="1" stop-color="#2f3338"/></linearGradient>
    <radialGradient id="ball10i" cx="0.38" cy="0.34" r="0.75"><stop offset="0" stop-color="#f4f6f8"/><stop offset="0.45" stop-color="#9aa2ab"/><stop offset="1" stop-color="#4b5259"/></radialGradient>`;
  // 벽과 탁자. 좁은 화면에서는 줄마다 따로 그린다.
  for (let i = 0; i < (wide ? 1 : 2); i++) {
    const y0 = i ? cell(1).y0 : 0, y1 = wide || i ? h : cell(1).y0, Yd = cyOf(cell(i).y0) + U * ((AXLE + 0.04) * c - 0.22 * s);
    el('rect', { x: 0, y: y0, width: w, height: Yd - y0, fill: 'url(#wall10i)' });
    el('rect', { x: 0, y: Yd, width: w, height: y1 - Yd, fill: 'url(#desk10i)' });
    el('line', { x1: 0, y1: Yd, x2: w, y2: Yd, stroke: '#a88d63', 'stroke-width': 1.5 });
  }
  S = { k, K, q, U, s, c, dev: {} };
  const ra = 19 * K, ry = ra * s, V = { bw: 4.5 * q, hl: 11 * q, hw: 14 * q };
  for (const [i, key] of KEYS.entries()) {
    const { X, y0 } = cell(i), CY = cyOf(y0), cam = camera({ CX: X, CY, U, pitch: PITCH });
    const d = { X, CY, cam };
    // 받침과 축(움직이지 않는다)
    const [, Yb] = cam.p([0, 0, -AXLE]);
    el('ellipse', { cx: X, cy: Yb + 0.04 * U * c, rx: 0.17 * U, ry: 0.17 * U * s, fill: '#000000', 'fill-opacity': 0.12 });
    cylinder(k, undefined, { X, Y: Yb, rx: 0.15 * U, ry: 0.15 * U * s, hgt: 0.04 * U * c, side: 'url(#iron10i)', top: '#5d636a' });
    const [, Ya] = cam.p([0, 0, -HUB * 0.6]);
    cylinder(k, undefined, { X, Y: Ya, rx: 0.016 * U, ry: 0.016 * U * s, hgt: Yb - Ya, side: 'url(#steel10i)', top: '#c9ced4' });
    // 축의 α(위), ω(아래) 굽은 화살표와 이름
    d.ya = cam.p([0, 0, -0.19])[1]; d.yw = cam.p([0, 0, -0.43])[1];
    d.arcA = curvedArrow(k, COLOR.acc, V); d.arcW = curvedArrow(k, COLOR.vel, V);
    d.la = sym(k, COLOR.acc, 'α', '', 19 * K); d.lw = sym(k, COLOR.vel, 'ω', '', 19 * K);
    k.set(d.la, { x: X + ra + 13 * K, y: d.ya + 6 * K }); k.set(d.lw, { x: X + ra + 13 * K, y: d.yw + 6 * K });
    // 공이 지나는 원(점선)
    d.path = el('ellipse', { cx: X, cy: CY, fill: 'none', stroke: '#5b6470', 'stroke-width': 1.4, 'stroke-dasharray': '6 5' });
    // 먼 쪽 막대 바깥·안쪽 토막, 먼 공, 가까운 쪽 안쪽 토막, 바퀴통, 가까운 공, 가까운 쪽 바깥 토막 순서로 쌓는다.
    // 끄는 동안 pointer를 놓치지 않도록 요소를 옮기지 않고, draw가 먼 공·가까운 공 자리에 어느 쪽 공을 놓을지 정한다.
    const dyn = el('g'), [, Yh] = cam.p([0, 0, HUB * 0.6]);
    const slot = () => {
      const g = el('g', { tabindex: 0, role: 'slider', 'aria-label': `장치 ${key}의 공, 축에서 거리`, style: 'cursor: grab; outline: none' }, dyn);
      ball(k, g, { X: 0, Y: 0, R: BALL * U, fill: 'url(#ball10i)' });
      el('circle', { r: Math.max(BALL * U + 6, 20), fill: 'transparent' }, g);
      dragBall(k, g, key);
      return g;
    };
    d.seg = [el('g', {}, dyn), el('g', {}, dyn)];
    d.far = slot();
    d.seg.push(el('g', {}, dyn));
    cylinder(k, dyn, { X, Y: Yh, rx: HUB * U, ry: HUB * U * s, hgt: HUB * 1.2 * U * c, side: 'url(#steel10i)', top: '#d3d7dc' });
    d.near = slot();
    d.seg.push(el('g', {}, dyn));
    // 바퀴통 위 τ 굽은 화살표와 이름, 장치 이름
    d.yt = Yh - ry - 10 * q;
    d.arcT = curvedArrow(k, COLOR.b, V);
    d.lr = sym(k, '#333333', 'r', key, 17 * K);   // 점선 원의 반지름 이름. 공과 막대가 지나가도 보이게 그 위에 둔다.
    d.lr.setAttribute('text-anchor', 'end');
    d.lt = sym(k, COLOR.b, 'τ', '', 19 * K);
    k.set(d.lt, { x: X + ra + 13 * K, y: d.yt + 6 * K });
    const name = el('text', { x: X, y: CY - U * ROD * s - 10 * q, 'text-anchor': 'middle', 'font-size': 18 * q, 'font-weight': 700, fill: '#333333' });
    name.textContent = key;
    halo(name);
    d.ra = ra; d.ry = ry;
    S.dev[key] = d;
  }
  draw();
});

// 공 끌기. 화면 점을 막대 면(z = 0)으로 되돌려 막대 방향 성분을 r로 삼는다. 잡은 점과 공 중심의 차이는 빼 둔다.
function dragBall(k, g, key) {
  let id = null, off = 0;
  const look = () => { g.style.cursor = id !== null ? 'grabbing' : 'grab'; };
  const along = ev => { const p = k.toSvg(ev), [x, y] = S.dev[key].cam.un(p.x, p.y, 0), a = th[key]; return Math.abs(x * Math.cos(a) + y * Math.sin(a)); };
  g.addEventListener('pointerdown', ev => { ev.preventDefault(); id = ev.pointerId; g.setPointerCapture(id); off = along(ev) - rOf(key); look(); });
  g.addEventListener('pointermove', ev => {
    if (ev.pointerId !== id || !S) return;
    setR(key, along(ev) - off);
  });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) g.addEventListener(e, () => { id = null; look(); });
  g.addEventListener('keydown', ev => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
    if (!d) return;
    ev.preventDefault(); setR(key, rOf(key) + 0.05 * d);
  });
}
function setR(key, r) {
  const v = Math.min(R_MAX, Math.max(R_MIN, +(Math.round(r / 0.05) * 0.05).toFixed(2)));
  if (v === rOf(key)) return;
  $(`r${key}`).value = v;
  ck.stop(); reset(false);
}

stage($('graphs'), k => {
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'w', name: qty('ω', 'rad/s'), color: COLOR.vel },
    { key: 'a', name: qty('α', 'rad/s²'), color: COLOR.acc },
  ] });
  // B는 같은 칸에 점선으로 덧그린다. 지금 점 옆에 A, B 이름을 단다.
  const dash = { fill: 'none', 'stroke-width': 2.5, 'stroke-dasharray': '8 6' };
  G.B = { w: k.el('polyline', { ...dash, stroke: COLOR.vel }), a: k.el('polyline', { ...dash, stroke: COLOR.acc }),
    dw: k.el('circle', { r: 4.5, fill: '#ffffff', stroke: COLOR.vel, 'stroke-width': 2.5 }), da: k.el('circle', { r: 4.5, fill: '#ffffff', stroke: COLOR.acc, 'stroke-width': 2.5 }) };
  G.names = ['wA', 'wB', 'aA', 'aB'].map(n => { const e = k.el('text', { 'font-size': 15, 'font-weight': 700, fill: n[0] === 'w' ? COLOR.vel : COLOR.acc }); e.textContent = n[1]; return halo(e, 3); });
  G.size = { w: k.w, h: k.h };
  G.set = k.set;
  for (const key in R) G.range(key, ...R[key]);
  draw();
});

// 축 구간. 두 장치 가운데 큰 α와 5 s 뒤의 ω를 담는 1·2·5 끝값이다.
function setRanges() {
  const a = Math.max(alphaOf('A'), alphaOf('B'));
  R.a = span(0, a, 0.5); R.w = span(0, a * T_END, 1);
  if (G) for (const key in R) G.range(key, ...R[key]);
}

// 막대 한 토막(축에서 a부터 b까지, 방향 u)과 0.1 m 눈금
function rodPiece(g, d, u, a, b) {
  const { k, U, q } = S, { cam } = d;
  g.replaceChildren();
  if (b - a < 1e-6) return;
  const P = r => cam.p([r * u[0], r * u[1], 0]);
  const [x1, y1] = P(a), [x2, y2] = P(b);
  k.el('line', { x1, y1, x2, y2, stroke: '#6f767e', 'stroke-width': Math.max(5, 0.018 * U), 'stroke-linecap': b >= ROD - 1e-6 ? 'round' : 'butt' }, g);
  k.el('line', { x1, y1: y1 - 1.2, x2, y2: y2 - 1.2, stroke: '#dfe3e7', 'stroke-width': 1.5 * q }, g);
  for (let r = 0.1; r <= Math.min(b, 0.5) + 1e-9; r += 0.1) {
    if (r < a - 1e-9) continue;
    const n = [-u[1] * 0.02, u[0] * 0.02], [X1, Y1] = cam.p([r * u[0] + n[0], r * u[1] + n[1], 0]), [X2, Y2] = cam.p([r * u[0] - n[0], r * u[1] - n[1], 0]);
    k.el('line', { x1: X1, y1: Y1, x2: X2, y2: Y2, stroke: '#2b2f34', 'stroke-width': 1.6 }, g);
  }
}

// 감긴 각 frac × 300°의 굽은 화살표. 끝은 앞쪽 오른쪽(−60°)에 둔다.
function arc(arw, d, Y, frac) {
  const end = -Math.PI / 3, a0 = end - frac * 5 * Math.PI / 3;
  arw.set(ellArc(d.X, Y, d.ra, d.ry, a0, end, 60));
}

function draw() {
  if (!S || !G) return;
  const { k, U, s } = S;
  const top = { w: R.w[1], a: R.a[1] };
  for (const key of KEYS) {
    const d = S.dev[key], r = rOf(key), al = alphaOf(key), w = al * t, a = th[key], u = [Math.cos(a), Math.sin(a)];
    k.set(d.path, { rx: U * r, ry: U * r * s });
    k.set(d.lr, { x: d.X - U * r * Math.cos(0.45) - 6 * S.q, y: d.CY - U * r * s * Math.sin(0.45) - 4 * S.q });   // 점선 원의 뒤쪽 왼쪽 바깥
    // 공 위치와 깊이. 먼 쪽(y가 큰 쪽)을 먼저 그린다.
    const side = [1, -1].map(sg => ({ sg, y: sg * r * u[1] }));
    const [far, nearS] = side[0].y >= side[1].y ? side : [side[1], side[0]];
    const piece = (i, sg, a1, b1) => rodPiece(d.seg[i], d, [sg * u[0], sg * u[1]], a1, b1);
    const put = (g, sg) => { const [X, Y] = d.cam.p([sg * r * u[0], sg * r * u[1], 0]); g.setAttribute('transform', `translate(${X.toFixed(1)},${Y.toFixed(1)})`); };
    piece(0, far.sg, r, ROD); piece(1, far.sg, 0, r); piece(2, nearS.sg, 0, r); piece(3, nearS.sg, r, ROD);
    put(d.far, far.sg); put(d.near, nearS.sg);
    arc(d.arcT, d, d.yt, tau() / TAU_MAX);
    arc(d.arcA, d, d.ya, al / top.a);
    arc(d.arcW, d, d.yw, w / top.w);
    // 화살표가 너무 짧아 숨으면 이름도 함께 숨긴다(이름만 남지 않게).
    for (const [arw, lab] of [[d.arcT, d.lt], [d.arcA, d.la], [d.arcW, d.lw]]) lab.style.display = arw.g.style.display;
  }
  // 그래프. A는 timeGraphs의 실선, B는 덧그린 점선이다.
  const aA = alphaOf('A'), aB = alphaOf('B');
  G.draw({ w: [[0, 0], [t, aA * t]], a: [[0, aA], [t, aA]] }, t);
  const mw = panelMap({ ...G.size, n: 2, i: 0, tEnd: T_END, lo: R.w[0], hi: R.w[1] }), ma = panelMap({ ...G.size, n: 2, i: 1, tEnd: T_END, lo: R.a[0], hi: R.a[1] });
  const line = (m, pts) => ptsAttr(pts.map(([x, y]) => [m.gx(x), m.gy(y)]));
  G.B.w.setAttribute('points', line(mw, [[0, 0], [t, aB * t]]));
  G.B.a.setAttribute('points', line(ma, [[0, aB], [t, aB]]));
  G.set(G.B.dw, { cx: mw.gx(t), cy: mw.gy(aB * t) }); G.set(G.B.da, { cx: ma.gx(t), cy: ma.gy(aB) });
  // 이름은 점 오른쪽, 두 점이 가까우면 위아래로 벌린다.
  const tag = (e, m, v, other, up) => {
    let y = m.gy(v) + 5;
    if (Math.abs(m.gy(v) - m.gy(other)) < 16) y += up ? -9 : 9;
    G.set(e, { x: m.gx(t) + 9, y });
  };
  tag(G.names[0], mw, aA * t, aB * t, aA >= aB); tag(G.names[1], mw, aB * t, aA * t, aB > aA);
  tag(G.names[2], ma, aA, aB, aA >= aB); tag(G.names[3], ma, aB, aA, aB > aA);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  fillReadout();
}

function fillReadout() {
  $('tauval').innerHTML = tex(`${fmt(tau(), 2)}\\ \\mathrm{N\\cdot m}`);
  $('rAval').innerHTML = tex(`${fmt(rOf('A'), 2)}\\ \\mathrm{m}`);
  $('rBval').innerHTML = tex(`${fmt(rOf('B'), 2)}\\ \\mathrm{m}`);
  $('Ival').innerHTML = tex(`I_A = ${fmt(Iof('A'), 3)},\\ \\ I_B = ${fmt(Iof('B'), 3)}\\ \\mathrm{kg\\cdot m^2}`);
  $('aval').innerHTML = tex(`\\textcolor{#840025}{\\alpha_A = ${fmt(alphaOf('A'), 2)},\\ \\ \\alpha_B = ${fmt(alphaOf('B'), 2)}\\ \\mathrm{rad/s^2}}`);
}

// full이면 막대 방향도 처음(θ = 0)으로 돌린다.
function reset(full) {
  t = 0;
  for (const key of KEYS) { if (full) th[key] = 0; th0[key] = th[key]; }
  setRanges(); draw();
}
const ck = clock({
  step(dt) {
    t = Math.min(T_END, t + dt);
    for (const key of KEYS) th[key] = th0[key] + spin(alphaOf(key), t).th;
    draw();
    return t < T_END;
  },
  reset: () => reset(true),
  ended: () => t >= T_END,
});
for (const id of ['tau', 'rA', 'rB']) $(id).addEventListener('input', () => { ck.stop(); reset(false); });
reset(true);
