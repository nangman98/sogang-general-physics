// 10장 "각운동량 보존" 시뮬레이션(공용 틀 core/simshell.js, 장면 도우미 view3d.js). 교재 그림 11.8.1처럼 자유롭게 도는 회전의자에 앉은 학생이
// 두 손에 아령(질량 m씩)을 들고 수직축 둘레로 돈다. 비스듬히 내려다본 모습이고 +z 쪽(위)에서 볼 때 반시계 방향으로 돈다.
// 계(학생, 의자, 아령)의 회전 관성은 I = I0 + 2mr²다. I0 = 1.5 kg·m²는 학생과 의자의 몫이고 팔이 움직여도 바뀌지 않는다고 본다(교재에 없는 값이라 머리 줄에 적는다).
// 계에 알짜 외부 돌림힘이 없으므로 L = Iω (식 11.7.6)가 그대로다. 아령을 축 쪽으로 당겨 I가 줄면 ω = L/I가 커지고 펴면 작아진다(식 11.8.3).
// t = 0에는 지금의 r과 처음 각속력 ω_i로 L = I ω_i를 정한다. 재생한 뒤(t > 0)에는 r을 바꿔도 L은 그대로이고 ω만 바뀐다.
// 아령을 끌거나(축에서 수평 거리, 0.01 m 단위) slider로 r을 바꾼다. 재생 중에 바꿔도 멈추지 않는다. m, ω_i를 바꾸면 처음으로 돌아간다.
// ↺는 그 판을 시작한 r로 팔을 되돌린다. 20 s가 되면 멈춘다.
// 위를 향한 진한 빨강 화살표가 L이고 길이는 L에 비례한다(slider 끝값에서 가장 큰 L 13.2 kg·m²/s가 0.75 m). 의자 기둥 둘레의 파랑 굽은 화살표가 ω이고 감긴 각은 ω-t 그래프 세로축 끝값일 때 300°다.
// 오른쪽은 같은 시간축의 I-t, ω-t, L-t 그래프다. r을 바꾸는 순간 I와 ω는 함께 꺾이고 L은 평평하다.
// 팔은 위팔 0.30 m, 아래팔 0.32 m의 두 마디이고 r이 작아지면 손이 가슴 앞으로 오도록 팔꿈치를 굽힌다. 몸 각 부분은 깊이 순서대로 그린다.
// 한 프레임 안에서는 r이 일정해 ω도 일정하므로 θ += ω dt로 돌린다(오차 없음). 학생·글자·화살표는 장면 크기에 맞춰 함께 키운다(배율 K).
import { stoolInertia, angMom, omegaAfter } from './rotation.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, timeGraphs, span, qty } from '../../core/simshell.js';
import { scaleOf, camera, ellArc, ptsAttr, curvedArrow, cylinder, sym } from './view3d.js';

const I0 = 1.5, T_END = 20, R_MIN = 0.2, R_MAX = 0.8, L_MAX = stoolInertia(I0, 4, R_MAX) * 2, L_LEN = 0.75;
const PITCH = 16 * Math.PI / 180, ZH = 0.95, UPPER = 0.30, FORE = 0.32, SHOULDER = [0.19, 0, 0.98];
const $ = id => document.getElementById(id);
const m = () => Number($('m').value), wi = () => Number($('wi').value);
let t = 0, th = 0, r = Number($('r').value), r0 = r, L = 0, hist = [];
const R = { I: [0, 1], w: [0, 1], L: [0, 1] };
const Inow = () => stoolInertia(I0, m(), r), wNow = () => L / Inow();
let S = null, G = null;   // 장면과 그래프. 화면 크기가 바뀌면 stage가 다시 만든다.

// 몸 좌표(옆 a, 앞 f, 높이 z)를 세계 좌표로. θ = 0이면 학생이 보는 사람 쪽(−y)을 본다.
const world = ([a, f, z]) => [a * Math.cos(th) + f * Math.sin(th), a * Math.sin(th) - f * Math.cos(th), z];
const add = (u, v) => u.map((x, i) => x + v[i]), scale = (u, k) => u.map(x => x * k), dot = (u, v) => u.reduce((S, x, i) => S + x * v[i], 0);
const norm = u => scale(u, 1 / Math.hypot(...u));
// 손 위치(몸 좌표). r이 작을수록 손이 옆에서 앞쪽으로 돈다(최대 70°). 축에서 수평 거리는 늘 r이다.
function handAt(side) {
  const b = 70 * Math.PI / 180 * Math.min(1, Math.max(0, (0.72 - r) / 0.52));
  return [side * r * Math.cos(b), r * Math.sin(b), ZH];
}
// 어깨 S, 손 H 사이 팔꿈치. 두 마디 길이가 닿지 않으면 곧게 편다. 굽을 때는 아래·바깥쪽으로 처지게 한다.
function elbowAt(Sh, H, side) {
  const d = add(H, scale(Sh, -1)), D = Math.hypot(...d), e = scale(d, 1 / D);
  if (D >= UPPER + FORE - 1e-6) return add(Sh, scale(e, UPPER * D / (UPPER + FORE)));
  const a = (UPPER * UPPER - FORE * FORE + D * D) / (2 * D), hh = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
  const pull = [side * 0.6, -0.25, -1], n = norm(add(pull, scale(e, -dot(pull, e))));
  return add(add(Sh, scale(e, a)), scale(n, hh));
}

const SKIN = '#f0c8a0', SKIN_D = '#b98a62', SHIRT = '#5b6b7f', SHIRT_D = '#3b4757', PANTS = '#2f3b4c', SHOE = '#3a2b22', HAIR = '#3a2a1e';

fillReadout();   // 장면을 그리기 전에 읽기 칸을 채워 좁은 화면에서 그 높이만큼 학생을 내린다.
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K), s = Math.sin(PITCH), c = Math.cos(PITCH);
  const top = w < 600 ? document.querySelector('.readout').offsetHeight + 12 : 0;
  // 위아래는 바닥 받침 앞쪽부터 L 화살표 끝 이름까지, 좌우는 펼친 아령이 들어가는 축척. 학생은 가운데보다 조금 오른쪽에 둔다.
  const zTop = 1.34 + L_LEN, X = w >= 600 ? w * 0.56 : w / 2;
  const U = Math.min((h - top - 30 * K - 14) / (zTop * c + 0.36 * s), (Math.min(X, w - X) - 10) / (R_MAX + 0.07));
  const CY = h - 14 - 0.36 * U * s;
  const cam = camera({ CX: X, CY, U, pitch: PITCH });
  el('defs').innerHTML = `
    <linearGradient id="wall10c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eef4"/><stop offset="1" stop-color="#f7f9fb"/></linearGradient>
    <linearGradient id="floor10c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9ccb6"/><stop offset="1" stop-color="#c4b190"/></linearGradient>
    <linearGradient id="iron10c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2e3237"/><stop offset="0.4" stop-color="#686f77"/><stop offset="1" stop-color="#25282c"/></linearGradient>
    <linearGradient id="steel10c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7b828a"/><stop offset="0.35" stop-color="#e3e6e9"/><stop offset="1" stop-color="#666d75"/></linearGradient>
    <linearGradient id="seat10c" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4b1c22"/><stop offset="0.4" stop-color="#8a3640"/><stop offset="1" stop-color="#3e161b"/></linearGradient>`;
  const Yf = cam.p([0, 1.4, 0])[1];
  el('rect', { x: 0, y: 0, width: w, height: Yf, fill: 'url(#wall10c)' });
  el('rect', { x: 0, y: Yf, width: w, height: h - Yf, fill: 'url(#floor10c)' });
  el('line', { x1: 0, y1: Yf, x2: w, y2: Yf, stroke: '#a8987a', 'stroke-width': 1.5 });
  S = { k, el, K, q, U, s, c, cam, X };
  // 받침(움직이지 않는다), 회전축(점선), 아령이 지나는 원의 뒤쪽 반, 몸, 앞쪽 반, 화살표, 끌기 손잡이 순서로 쌓는다.
  el('ellipse', { cx: X, cy: CY + 0.02 * U, rx: 0.34 * U, ry: 0.34 * U * s, fill: '#000000', 'fill-opacity': 0.13 });
  cylinder(k, undefined, { X, Y: cam.p([0, 0, 0.05])[1], rx: 0.3 * U, ry: 0.3 * U * s, hgt: 0.05 * U * c, side: 'url(#iron10c)', top: '#555b62' });
  const axis = { stroke: '#555555', 'stroke-width': 1.3, 'stroke-dasharray': '6 5' };
  S.axisLo = el('line', { x1: X, x2: X, y1: cam.p([0, 0, 0.05])[1], y2: cam.p([0, 0, 0.5])[1], ...axis });
  S.pathBack = el('polyline', { fill: 'none', stroke: '#6d7682', 'stroke-width': 1.4, 'stroke-dasharray': '6 5' });
  S.body = el('g');
  S.pathFront = el('polyline', { fill: 'none', stroke: '#6d7682', 'stroke-width': 1.4, 'stroke-dasharray': '6 5' });
  el('line', { x1: X, x2: X, y1: cam.p([0, 0, 1.28])[1], y2: cam.p([0, 0, zTop + 0.12])[1], ...axis });
  S.arcW = curvedArrow(k, COLOR.vel, { bw: 5 * q, hl: 13 * q, hw: 16 * q });
  S.lw = sym(k, COLOR.vel, 'ω', '', 20 * K);
  S.yw = cam.p([0, 0, 0.3])[1]; S.rw = 0.36 * U;
  S.set = k.set;
  S.Lv = curvedArrow(k, COLOR.c, { bw: 7 * K, hl: 17 * K, hw: 21 * K });
  S.lL = sym(k, COLOR.c, 'L', '', 22 * K);
  S.lr = sym(k, '#333333', 'r', '', 19 * K);
  S.hits = [1, -1].map(side => grabber(k, side));
  draw();
});

// 아령 끌기 손잡이(투명 원). 몸은 프레임마다 다시 그리므로 손잡이는 따로 두어 pointer를 놓치지 않게 한다.
// 화면 점을 손 높이의 수평면으로 되돌려 축에서 수평 거리를 r로 삼는다. 잡은 점과 손 중심의 차이는 빼 둔다.
function grabber(k, side) {
  const g = k.el('circle', { r: Math.max(20, 0.11 * S.U), fill: 'transparent', tabindex: 0, role: 'slider', 'aria-label': side > 0 ? '왼손 아령, 축에서 거리' : '오른손 아령, 축에서 거리', style: 'cursor: grab; outline: none' });
  let id = null, off = 0;
  const dist = ev => { const p = k.toSvg(ev), [x, y] = S.cam.un(p.x, p.y, ZH); return Math.hypot(x, y); };
  g.addEventListener('pointerdown', ev => { ev.preventDefault(); id = ev.pointerId; g.setPointerCapture(id); off = dist(ev) - r; g.style.cursor = 'grabbing'; });
  g.addEventListener('pointermove', ev => { if (ev.pointerId === id) setR(dist(ev) - off); });
  for (const e of ['pointerup', 'pointercancel', 'lostpointercapture']) g.addEventListener(e, () => { id = null; g.style.cursor = 'grab'; });
  g.addEventListener('keydown', ev => {
    const d = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[ev.key];
    if (!d) return;
    ev.preventDefault(); setR(r + 0.05 * d);
  });
  return g;
}

stage($('graphs'), k => {
  G = timeGraphs(k, { x: 0, y: 0, w: k.w, h: k.h, tEnd: T_END, panels: [
    { key: 'I', name: qty('I', 'kg·m²'), color: COLOR.water },
    { key: 'w', name: qty('ω', 'rad/s'), color: COLOR.vel },
    { key: 'L', name: qty('L', 'kg·m²/s'), color: COLOR.c },
  ] });
  for (const key in R) G.range(key, ...R[key]);
  draw();
});

// r을 바꾼다. t = 0이면 처음 상태를 다시 정하고, 그 뒤에는 L을 두고 ω만 바꾼다(식 11.8.3).
function setR(v) {
  v = Math.min(R_MAX, Math.max(R_MIN, Math.round(v * 100) / 100));
  if (v === r) return;
  if (t === 0) { r = r0 = v; fresh(); return; }
  const Ii = Inow(), wOld = L / Ii;
  r = v; $('r').value = r;
  hist.push({ t, I: Inow(), w: omegaAfter(Ii, wOld, Inow()), L });
  draw();
}

// 몸을 다시 그린다. 부분마다 깊이 키(세계 y, 클수록 멀다)를 매겨 먼 것부터 그린다.
function drawBody() {
  const { k, U, s, c, cam } = S, g = S.body, P = b => cam.p(world(b)), depth = b => world(b)[1];
  g.replaceChildren();
  const parts = [];
  const limb = (p1, p2, wd, fill, line, key) => parts.push({ key: key ?? (depth(p1) + depth(p2)) / 2, draw() {
    const [x1, y1] = P(p1), [x2, y2] = P(p2);
    k.el('line', { x1, y1, x2, y2, stroke: line, 'stroke-width': wd * U + 2.5, 'stroke-linecap': 'round' }, g);
    k.el('line', { x1, y1, x2, y2, stroke: fill, 'stroke-width': wd * U, 'stroke-linecap': 'round' }, g);
  } });
  const fwd = depth([0, 1, 0]);   // 앞 방향의 깊이(음수면 보는 사람 쪽을 본다)
  // 의자 기둥과 앉는 판
  parts.push({ key: 0.003, draw() { cylinder(k, g, { X: S.X, Y: P([0, 0, 0.49])[1], rx: 0.03 * U, ry: 0.03 * U * s, hgt: 0.44 * U * c, side: 'url(#steel10c)', top: '#c9ced4' }); } });
  parts.push({ key: 0.002, draw() { cylinder(k, g, { X: S.X, Y: P([0, 0, 0.55])[1], rx: 0.21 * U, ry: 0.21 * U * s, hgt: 0.06 * U * c, side: 'url(#seat10c)', top: '#9c4049', stroke: '#2e1013' }); } });
  // 다리. 넓적다리는 앉는 판 위, 정강이는 판 앞에 늘어진다.
  for (const sd of [1, -1]) {
    const hip = [sd * 0.09, 0.0, 0.6], knee = [sd * 0.1, 0.42, 0.6], ankle = [sd * 0.11, 0.46, 0.2], toe = [sd * 0.11, 0.58, 0.16];
    limb(hip, knee, 0.14, PANTS, '#1c242f', fwd > 0 ? 0.001 : -0.2);
    limb(knee, ankle, 0.11, PANTS, '#1c242f', 0.42 * fwd);
    limb(ankle, toe, 0.08, SHOE, '#1e1611', 0.5 * fwd);
  }
  // 몸통(타원 기둥)과 목, 머리
  parts.push({ key: 0, draw() {
    const A = 0.18, F = 0.11, rx = U * Math.hypot(A * Math.cos(th), F * Math.sin(th)), ry = U * s * Math.hypot(A * Math.sin(th), F * Math.cos(th));
    const [, Yt] = P([0, 0, 1.0]), [, Yb] = P([0, 0, 0.58]), X = S.X;
    k.el('path', { d: `M${X - rx},${Yt} L${X - rx * 0.92},${Yb} A${rx * 0.92},${ry} 0 0 0 ${X + rx * 0.92},${Yb} L${X + rx},${Yt} Z`, fill: SHIRT, stroke: SHIRT_D, 'stroke-width': 1.2 }, g);
    k.el('ellipse', { cx: X, cy: Yt, rx, ry, fill: '#64768b', stroke: SHIRT_D, 'stroke-width': 1 }, g);
  } });
  parts.push({ key: -0.0005, draw() {
    const [nx1, ny1] = P([0, 0, 0.99]), [nx2, ny2] = P([0, 0, 1.08]);
    k.el('line', { x1: nx1, y1: ny1, x2: nx2, y2: ny2, stroke: SKIN, 'stroke-width': 0.08 * U, 'stroke-linecap': 'round' }, g);
    const C = [0, 0, 1.17], Rh = 0.1 * U, [hx, hy] = P(C);
    const face = () => {
      const [fx, fy] = P([0, 0.012, 1.165]);
      k.el('circle', { cx: fx, cy: fy, r: Rh * 0.95, fill: SKIN, stroke: SKIN_D, 'stroke-width': 1 }, g);
      for (const e of [-1, 1]) {   // 눈은 보는 사람 쪽에 있을 때만
        const pe = [e * 0.035, 0.088, 1.18];
        if (depth(pe) < -0.02) { const [ex, ey] = P(pe); k.el('circle', { cx: ex, cy: ey, r: Math.max(1.2, 0.011 * U), fill: '#2a1d14' }, g); }
      }
      if (depth([0, 0.1, 1.16]) < 0.03) { const [px, py] = P([0, 0.1, 1.155]); k.el('circle', { cx: px, cy: py, r: Math.max(1.5, 0.014 * U), fill: '#d9a47a' }, g); }
    };
    const hair = () => { const [qx, qy] = P([0, -0.03, 1.19]); k.el('circle', { cx: qx, cy: qy, r: Rh * 0.98, fill: HAIR }, g); };
    k.el('circle', { cx: hx, cy: hy, r: Rh, fill: SKIN, stroke: SKIN_D, 'stroke-width': 1 }, g);
    if (fwd < 0) { hair(); face(); } else { face(); hair(); }
  } });
  // 팔과 아령. 위팔은 소매, 아래팔과 손은 맨살, 아령은 손잡이 위아래에 원판 두 개다.
  for (const sd of [1, -1]) {
    const Sh = [sd * SHOULDER[0], SHOULDER[1], SHOULDER[2]], H = handAt(sd), E = elbowAt(Sh, H, sd);
    limb(Sh, E, 0.095, SHIRT, SHIRT_D);
    limb(E, H, 0.075, SKIN, SKIN_D);
    parts.push({ key: depth(H) - 0.001, draw() {
      const [x, y] = P(H), rd = 0.055 * U, ry = rd * s;
      k.el('line', { x1: x, y1: P([H[0], H[1], ZH - 0.1])[1], x2: x, y2: P([H[0], H[1], ZH + 0.1])[1], stroke: '#3b3f44', 'stroke-width': Math.max(3, 0.025 * U) }, g);
      cylinder(k, g, { X: x, Y: P([H[0], H[1], ZH - 0.06])[1], rx: rd, ry, hgt: 0.045 * U * c, side: 'url(#iron10c)', top: '#5f666e', stroke: '#1d2023' });
      cylinder(k, g, { X: x, Y: P([H[0], H[1], ZH + 0.105])[1], rx: rd, ry, hgt: 0.045 * U * c, side: 'url(#iron10c)', top: '#5f666e', stroke: '#1d2023' });
      k.el('circle', { cx: x, cy: y, r: 0.045 * U, fill: SKIN, stroke: SKIN_D, 'stroke-width': 1 }, g);
    } });
  }
  parts.sort((p1, p2) => p2.key - p1.key);
  for (const p of parts) p.draw();
}

function draw() {
  if (!S || !G || !hist.length) return;
  const { k, U, s, cam, X, K } = S, I = Inow(), w = L / I;
  // 아령이 지나는 원(손 높이). 뒤쪽 반은 몸 뒤, 앞쪽 반은 몸 앞에 그린다.
  const [, Yh] = cam.p([0, 0, ZH]);
  S.pathBack.setAttribute('points', ptsAttr(ellArc(X, Yh, U * r, U * r * s, 0, Math.PI, 40)));
  S.pathFront.setAttribute('points', ptsAttr(ellArc(X, Yh, U * r, U * r * s, Math.PI, 2 * Math.PI, 40)));
  S.set(S.lr, { x: X + U * r + 16 * K, y: Yh + 6 * K });
  drawBody();
  // L 화살표(위), ω 굽은 화살표(의자 기둥 둘레, 끝은 앞쪽 오른쪽)
  const [, y0] = cam.p([0, 0, 1.34]), [, y1] = cam.p([0, 0, 1.34 + L_LEN * L / L_MAX]);
  S.Lv.set([[X, y0], [X, y1]]);
  S.set(S.lL, { x: X + 22 * K, y: y1 + 14 * K });
  const frac = w / R.w[1], end = -Math.PI / 3;
  S.arcW.set(ellArc(X, S.yw, S.rw, S.rw * s, end - frac * 5 * Math.PI / 3, end, 60));
  S.set(S.lw, { x: X + S.rw * Math.cos(end) + 18 * K, y: S.yw - S.rw * s * Math.sin(end) + 16 * K });   // 화살촉 오른쪽 아래
  // 화살표가 너무 짧아 숨으면 이름도 함께 숨긴다(이름만 남지 않게).
  S.lw.style.display = S.arcW.g.style.display; S.lL.style.display = S.Lv.g.style.display;
  // 손잡이를 손 자리에
  for (const [i, sd] of [1, -1].entries()) { const [x, y] = cam.p(world(handAt(sd))); S.hits[i].setAttribute('cx', x.toFixed(1)); S.hits[i].setAttribute('cy', y.toFixed(1)); }
  // 그래프. 기록한 점을 계단으로 잇는다(r은 사건 사이에 일정하다).
  const step = key => hist.flatMap((p, i) => i ? [[p.t, hist[i - 1][key]], [p.t, p[key]]] : [[p.t, p[key]]]).concat([[t, hist[hist.length - 1][key]]]);
  G.draw({ I: step('I'), w: step('w'), L: step('L') }, t);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  fillReadout();
}

function fillReadout() {
  const I = Inow();
  $('wival').innerHTML = tex(`${fmt(wi(), 1)}\\ \\mathrm{rad/s}`);
  $('mval').innerHTML = tex(`${fmt(m(), 1)}\\ \\mathrm{kg}`);
  $('rval').innerHTML = tex(`${fmt(r, 2)}\\ \\mathrm{m}`);
  $('Ival').innerHTML = tex(`I = I_0 + 2mr^2 = ${fmt(I, 2)}\\ \\mathrm{kg\\cdot m^2}`);
  $('wval').innerHTML = tex(`\\omega = ${fmt(L / I, 2)}\\ \\mathrm{rad/s}`);
  $('Lval').innerHTML = tex(`\\textcolor{#840025}{L = I\\omega = ${fmt(angMom(I, L / I), 2)}\\ \\mathrm{kg\\cdot m^2/s}}`);
}

// 처음 상태. 지금의 r과 ω_i로 L을 정하고 축 구간을 고른다(I는 r = 0.8 m까지, ω는 r = 0.2 m일 때까지 담는다).
function fresh() {
  t = 0; $('r').value = r;
  L = angMom(Inow(), wi());
  hist = [{ t: 0, I: Inow(), w: wi(), L }];
  R.I = span(0, stoolInertia(I0, m(), R_MAX), 1); R.w = span(0, L / stoolInertia(I0, m(), R_MIN), 1); R.L = span(0, L, 1);
  if (G) for (const key in R) G.range(key, ...R[key]);
  draw();
}
const ck = clock({
  step(dt) {
    dt = Math.min(dt, T_END - t);
    th += wNow() * dt; t += dt;
    if (T_END - t < 1e-9) t = T_END;
    hist.push({ t, I: Inow(), w: wNow(), L });
    draw();
    return t < T_END;
  },
  reset() { th = 0; r = r0; fresh(); },
  ended: () => t >= T_END,
});
$('r').addEventListener('input', () => setR(Number($('r').value)));
for (const id of ['m', 'wi']) $(id).addEventListener('input', () => { ck.stop(); th = 0; r0 = r; fresh(); });
fresh();
