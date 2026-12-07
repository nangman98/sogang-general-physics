// 11장 "토크" 시뮬레이션(장면 도우미 view.js, 계산 torquevec.js). 판 위에 박힌 볼트 머리(원점 O)에 렌치를 끼우고 xy 평면에 눕혀 둔다.
// 렌치 손잡이 위 점 A의 위치가 r(파랑, O에서 A까지)이고 A에 xy 평면의 힘 F(주황)가 작용한다. 토크 τ = r × F (식 11.4.1, 진한 빨강)는 z축 방향이다.
// 왼쪽은 비스듬히 본 판, 오른쪽은 +z 쪽(위)에서 본 같은 판이다. 위에서 본 그림에서 τ가 +z면 ⊙, −z면 ⊗로 그린다(교재 예제 11.4.1의 기호).
// ϕ는 r과 F의 꼬리를 맞댔을 때의 작은 각(0–180°)이다. A에서 r을 늘인 점선부터 F까지 r에서 F 쪽으로 감은 진한 빨강 호 화살표가 오른손 규칙의 손가락 방향이고
// 엄지 방향이 τ다. 호가 반시계(위에서 볼 때)면 τ는 +z, 시계면 −z다. 크기는 τ = rF sin ϕ = rF⊥ = r⊥F (식 11.4.2–11.4.4)다.
// F⊥ 성분을 켜면 A에서 F를 r에 수직인 성분 F⊥(진한 주황)와 r 방향 성분(옅은 주황)으로 나눠 그린다. 모멘트 팔을 켜면 F의 작용선(주황 점선)과 O에서 그 선에 내린 수선 r⊥를 그린다.
// A의 손잡이를 끌면 렌치가 돌고 r이 바뀐다(0.01 m, 1° 단위). F의 방향은 그대로 두므로 ϕ가 바뀐다. F 머리 손잡이를 끌면 F의 크기(1 N 단위)와 방향(1° 단위)이 바뀐다.
// 두 그림 어느 쪽에서 끌어도 된다. slider ϕ는 r은 두고 F를 지금 감긴 쪽으로 r에서 ϕ만큼 돌린다. 왼쪽 그림의 빈 곳을 끌면 시점이 돈다(기울기 20–50°).
// 화살표 길이는 F는 1 N에 0.006 m(50 N이 0.3 m), τ는 1 N·m에 0.03 m(20 N·m이 0.6 m)를 판 위 길이로 그린 것이다.
// r은 0.1–0.4 m로 둔다. r과 F가 가장 클 때도 F 머리가 O에서 0.7 m 안에 있어 두 그림 안에 들어간다.
// 글자·화살표·손잡이는 장면 크기에 맞춰 함께 키운다(배율 K의 제곱근 q).
import { polar, torqueZ, splitF, momentArm, signedTurn, rad, deg } from './torquevec.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, bigArrow, minus } from '../../core/simshell.js';
import { scaleOf, ptsAttr, halo, sym, curvedArrow, grip, hull, SERIF } from './view.js';

const R_MIN = 0.1, R_MAX = 0.4, F_MAX = 50, SF = 0.006, ST = 0.03, PLATE = 0.5, WRENCH = 0.46, VIEW = 0.72;
const START = { r: 0.3, ra: 75, F: 30, phi: 60, side: 1, yaw: 235, pitch: 30 };
let { r, ra, F, phi, side, yaw, pitch } = START;
const $ = id => document.getElementById(id);
const Fang = () => ra + side * phi;
const vR = () => polar(r, ra), vF = () => polar(F, Fang());
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
let P = null;   // 장면. 화면 크기가 바뀌면 stage가 다시 만든다.

// A를 옮긴다. F의 방향은 두고 ϕ와 감긴 쪽을 다시 구한다.
function setA(x, y) {
  const keep = Fang();
  r = clamp(Math.round(Math.hypot(x, y) * 100) / 100, R_MIN, R_MAX);
  ra = (Math.round(deg(Math.atan2(y, x))) + 360) % 360;
  turnTo(keep);
}
// F 머리를 옮긴다(판 위 점).
function setFtip(x, y) {
  const [ax, ay] = vR(), dx = x - ax, dy = y - ay;
  F = clamp(Math.round(Math.hypot(dx, dy) / SF), 0, F_MAX);
  if (F > 0) turnTo(Math.round(deg(Math.atan2(dy, dx)))); else sync();
}
// F의 방향각 fa에 맞춰 ϕ(작은 각)와 감긴 쪽(반시계 +1, 시계 −1)을 정한다. 0°, 180°에서는 감긴 쪽을 그대로 둔다.
function turnTo(fa) {
  const d = signedTurn(ra, fa);
  if (Math.abs(d) > 1e-9 && Math.abs(Math.abs(d) - 180) > 1e-9) side = Math.sign(d);
  phi = Math.round(Math.abs(d));
  sync();
}
function sync() { $('r').value = r; $('F').value = F; $('phi').value = phi; draw(); }

fillReadout();   // 장면을 그리기 전에 읽기 칸을 채워 좁은 화면에서 그 높이만큼 그림을 내린다.
stage($('scene'), k => {
  const { el, w, h } = k;
  const stacked = w < 700, rh = document.querySelector('.readout').offsetHeight;
  // 넓은 화면은 왼쪽에 비스듬히 본 판, 오른쪽에 위에서 본 판. 좁은 화면은 위아래로 놓고 읽기 칸 아래부터 그린다.
  const L = stacked ? { x: 0, y: rh + 14, w, h: (h - rh - 14) * 0.42 } : { x: 0, y: 0, w: w * 0.57, h };
  const T = stacked ? { x: 0, y: L.y + L.h, w, h: h - L.y - L.h } : { x: L.w, y: 0, w: w - L.w, h };
  const K = scaleOf(stacked ? w : w * 0.5, stacked ? T.h : h), q = Math.sqrt(K);
  el('defs').innerHTML = `
    <linearGradient id="bg11t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eef4"/><stop offset="1" stop-color="#f7f9fb"/></linearGradient>
    <linearGradient id="steel11t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e4e8ec"/><stop offset="0.5" stop-color="#aeb6be"/><stop offset="1" stop-color="#d5dade"/></linearGradient>`;
  P = { k, K, q, L, T, stacked, fs: 17 * q };
  const V = { bw: 5 * q, hl: 13 * q, hw: 16 * q }, Vs = { bw: 3.5 * q, hl: 10 * q, hw: 12 * q };
  const arrows = parent => {
    const a = { Fa: bigArrow(k, COLOR.b, Vs), Fp: bigArrow(k, COLOR.b, Vs), r: bigArrow(k, COLOR.a, V), F: bigArrow(k, COLOR.b, V) };
    for (const key of ['Fa', 'Fp', 'r', 'F']) parent.appendChild(a[key].g);
    a.Fp.g.setAttribute('fill-opacity', 0.6); a.Fa.g.setAttribute('fill-opacity', 0.3);
    return a;
  };
  // 왼쪽 그림. 원점은 읽기 칸을 비키도록 가운데보다 오른쪽 아래에 둔다. 축척은 기울기 50°까지 판과 τ가 들어가게 정한다.
  const pv = el('g');
  el('rect', { x: L.x, y: L.y, width: L.w, height: L.h, fill: 'url(#bg11t)' }, pv);
  const reach = PLATE * Math.SQRT2 + 0.05;
  P.U = Math.min((L.w / 2 - 14) / reach, (L.h - 70 * q) / (2 * Math.max(ST * 20 * Math.cos(rad(20)), reach * Math.sin(rad(50)))));
  P.CX = L.x + L.w * (stacked ? 0.5 : 0.56); P.CY = L.y + L.h / 2 + (stacked ? 0 : 6 * q);
  P.pv = { g: pv, under: el('g', {}, pv), plate: el('g', {}, pv), floor: el('g', {}, pv), bolt: el('g', {}, pv), over: el('g', {}, pv) };
  P.pv.zlo = el('line', { stroke: '#6f6f6f', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, P.pv.under);
  P.pv.tauDn = bigArrow(k, COLOR.c, V); P.pv.under.appendChild(P.pv.tauDn.g);
  P.pv.underNames = el('g', {}, P.pv.under);
  P.pv.lines = el('g', {}, P.pv.floor);
  P.pv.ar = arrows(P.pv.floor);
  P.pv.sweep = curvedArrow(k, COLOR.c, { bw: 3 * q, hl: 11 * q, hw: 12 * q }, P.pv.floor);
  P.pv.zhi = el('line', { stroke: '#6f6f6f', 'stroke-width': 1.5 }, P.pv.over);
  P.pv.tauUp = bigArrow(k, COLOR.c, V); P.pv.over.appendChild(P.pv.tauUp.g);
  P.pv.names = el('g', {}, P.pv.over);
  // 오른쪽 그림. 0.1 m 격자와 O를 지나는 x, y축. 0.2 m마다 눈금 숫자를 아래 가장자리(x)와 왼쪽 가장자리(y)에 단다.
  P.TU = (Math.min(T.w, T.h) / 2 - 12) / VIEW; P.TX = T.x + T.w / 2; P.TY = T.y + T.h / 2;
  const tv = el('g');
  el('rect', { x: T.x, y: T.y, width: T.w, height: T.h, fill: '#f6f8fa' }, tv);
  el('line', stacked ? { x1: 0, y1: T.y, x2: w, y2: T.y } : { x1: T.x, y1: 0, x2: T.x, y2: h }, tv).setAttribute('stroke', '#c9d1da');
  const nx = Math.floor(T.w / 2 / (0.1 * P.TU)), ny = Math.floor(T.h / 2 / (0.1 * P.TU));
  for (let i = -nx; i <= nx; i++) el('line', { x1: P.TX + i * 0.1 * P.TU, y1: T.y, x2: P.TX + i * 0.1 * P.TU, y2: T.y + T.h, stroke: '#e1e6eb' }, tv);
  for (let j = -ny; j <= ny; j++) el('line', { x1: T.x, y1: P.TY - j * 0.1 * P.TU, x2: T.x + T.w, y2: P.TY - j * 0.1 * P.TU, stroke: '#e1e6eb' }, tv);
  el('line', { x1: T.x, y1: P.TY, x2: T.x + T.w, y2: P.TY, stroke: '#6f6f6f', 'stroke-width': 1.5 }, tv);
  el('line', { x1: P.TX, y1: T.y, x2: P.TX, y2: T.y + T.h, stroke: '#6f6f6f', 'stroke-width': 1.5 }, tv);
  const tfs = 12 * q, small = { 'font-size': tfs, fill: '#555555' };
  for (const v of [-0.6, -0.4, -0.2, 0.2, 0.4, 0.6]) {
    const X = P.TX + v * P.TU, Y = P.TY - v * P.TU;
    if (Math.abs(v * P.TU) < T.w / 2 - 24) halo(el('text', { x: X, y: T.y + T.h - 8, 'text-anchor': 'middle', ...small }, tv), 3).textContent = minus(v);
    if (Math.abs(v * P.TU) < T.h / 2 - 24) halo(el('text', { x: T.x + 8, y: Y + tfs * 0.35, ...small }, tv), 3).textContent = minus(v);
  }
  const axName = { 'font-size': 19 * q, 'font-style': 'italic', 'font-family': SERIF, fill: '#333333' };
  halo(el('text', { x: T.x + T.w - 10, y: P.TY - 8, 'text-anchor': 'end', ...axName }, tv)).textContent = 'x';
  halo(el('text', { x: P.TX + 9, y: T.y + 22 * q, ...axName }, tv)).textContent = 'y';
  halo(el('text', { x: T.x + T.w - 10, y: T.y + 8 + tfs, 'text-anchor': 'end', ...small }, tv)).textContent = '격자 0.1 m';
  P.tv = { g: tv, floor: el('g', {}, tv) };
  P.tv.lines = el('g', {}, P.tv.floor);
  P.tv.ar = arrows(P.tv.floor);
  P.tv.sweep = curvedArrow(k, COLOR.c, { bw: 3 * q, hl: 11 * q, hw: 12 * q }, P.tv.floor);
  P.tv.names = el('g', {}, tv);
  // 손잡이 층은 두 그림 맨 위에 한 번만 만든다. 끄는 동안 요소를 옮기면 pointer를 놓치므로 draw는 자리만 바꾼다.
  P.pv.grips = el('g', {}, pv); P.tv.grips = el('g', {}, tv);
  // 손잡이. A(파랑)와 F 머리(주황)를 두 그림에 하나씩 둔다. 방향키 ←·→는 1°씩 돌리고 ↑·↓는 크기를 바꾼다.
  const key = (dx, dy, which) => {
    if (which === 'A') { const keep = Fang(); r = clamp(+(r + 0.01 * dy).toFixed(2), R_MIN, R_MAX); ra = (ra - dx + 360) % 360; turnTo(keep); }
    else { F = clamp(F + dy, 0, F_MAX); if (dx) turnTo(Fang() - dx); else sync(); }
  };
  const toTop = (X, Y) => [(X - P.TX) / P.TU, (P.TY - Y) / P.TU];
  for (const [view, toFloor] of [['pv', unproject], ['tv', toTop]]) {
    P[view].gA = grip(k, COLOR.a, { name: '점 A, 위치 r의 머리', K: q, move: (X, Y) => setA(...toFloor(X, Y)), key: (dx, dy) => key(dx, dy, 'A') }, P[view].grips);
    P[view].gF = grip(k, COLOR.b, { name: '힘 F의 머리', K: q, move: (X, Y) => setFtip(...toFloor(X, Y)), key: (dx, dy) => key(dx, dy, 'F') }, P[view].grips);
  }
  // 왼쪽 그림의 빈 곳을 끌면 시점이 돈다.
  let turn = null;
  pv.style.cursor = 'move';
  pv.addEventListener('pointerdown', ev => { ev.preventDefault(); turn = [ev.clientX, ev.clientY, ev.pointerId]; pv.setPointerCapture(ev.pointerId); });
  pv.addEventListener('pointermove', ev => {
    if (!turn || ev.pointerId !== turn[2]) return;
    yaw = (yaw - (ev.clientX - turn[0]) * 0.4 + 360) % 360;
    pitch = clamp(pitch + (ev.clientY - turn[1]) * 0.3, 20, 50);
    turn = [ev.clientX, ev.clientY, turn[2]];
    draw();
  });
  for (const e of ['pointerup', 'pointercancel']) pv.addEventListener(e, () => { turn = null; });
  draw();
});

// 3D 점 → 왼쪽 그림. z축이 위, 시점은 z축 둘레 yaw와 판 기울기 pitch(평행 투영).
function project([x, y, z]) {
  const w = rad(yaw), p = rad(pitch), x1 = x * Math.cos(w) - y * Math.sin(w), y1 = x * Math.sin(w) + y * Math.cos(w);
  return [P.CX + P.U * x1, P.CY - P.U * (z * Math.cos(p) + y1 * Math.sin(p))];
}
// 왼쪽 그림의 점 → 판(z = 0) 위의 점
function unproject(X, Y) {
  const w = rad(yaw), p = rad(pitch), x1 = (X - P.CX) / P.U, y1 = -(Y - P.CY) / (P.U * Math.sin(p));
  return [x1 * Math.cos(w) + y1 * Math.sin(w), -x1 * Math.sin(w) + y1 * Math.cos(w)];
}
// 판 위 점 → 한 그림의 화면 점, 그 그림의 1 m당 px
function viewOf(name) { return name === 'pv' ? ([x, y]) => project([x, y, 0]) : ([x, y]) => [P.TX + P.TU * x, P.TY - P.TU * y]; }
function unitOf(name) { return name === 'pv' ? P.U : P.TU; }

// 렌치(판 좌표). 볼트를 감싸는 고리와 손잡이. 바깥 선을 먼저 굵게 긋고 그 위를 칠해 두 도형을 한 덩이로 보이게 한다.
function drawWrench(k, g, map) {
  const u = [Math.cos(rad(ra)), Math.sin(rad(ra))], v = [-u[1], u[0]], at = (s, t) => [s * u[0] + t * v[0], s * u[1] + t * v[1]];
  const ring = Array.from({ length: 40 }, (_, i) => at(0.062 * Math.cos(i * Math.PI / 20), 0.062 * Math.sin(i * Math.PI / 20)));
  const hw = s => 0.024 - 0.007 * (s - 0.05) / (WRENCH - 0.05);
  const handle = [at(0.05, -hw(0.05)), at(WRENCH, -hw(WRENCH))];
  for (let i = 1; i < 12; i++) { const a = -Math.PI / 2 + i * Math.PI / 12; handle.push(at(WRENCH + hw(WRENCH) * Math.cos(a), hw(WRENCH) * Math.sin(a))); }
  handle.push(at(WRENCH, hw(WRENCH)), at(0.05, hw(0.05)));
  for (const s of [ring, handle]) k.el('polygon', { points: ptsAttr(s.map(map)), fill: 'none', stroke: '#4a5058', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
  for (const s of [ring, handle]) k.el('polygon', { points: ptsAttr(s.map(map)), fill: 'url(#steel11t)' }, g);
  const [a, b] = [at(0.09, 0), at(WRENCH - 0.03, 0)].map(map);
  k.el('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: '#8d959d', 'stroke-width': 1.5, 'stroke-linecap': 'round' }, g);
}

// 판 위 선과 표식(렌치, r 연장선, 작용선, r⊥와 직각 표시, ϕ 호)
function drawLines(name) {
  const { k, q } = P, V = P[name], g = V.lines, map = viewOf(name);
  g.replaceChildren();
  const R = vR(), Fv = vF(), u = [Math.cos(rad(ra)), Math.sin(rad(ra))];
  drawWrench(k, g, map);
  const line = (a, b, attrs) => { const [x1, y1] = map(a), [x2, y2] = map(b); k.el('line', { x1, y1, x2, y2, ...attrs }, g); };
  const dash = { stroke: '#555555', 'stroke-width': 1.5, 'stroke-dasharray': '6 5' };
  line(R, [R[0] + 0.16 * u[0], R[1] + 0.16 * u[1]], dash);   // r을 A 너머로 늘인 선(ϕ를 재는 기준)
  if ($('rp').checked && F > 0) {
    const { foot, arm } = momentArm(R, Fv), d = [Fv[0] / F, Fv[1] / F], tf = (foot[0] - R[0]) * d[0] + (foot[1] - R[1]) * d[1];
    const t0 = Math.min(0, tf) - 0.1, t1 = Math.max(0, tf, SF * F) + 0.1;
    line([R[0] + t0 * d[0], R[1] + t0 * d[1]], [R[0] + t1 * d[0], R[1] + t1 * d[1]], { ...dash, stroke: COLOR.b });   // F의 작용선
    line([0, 0], foot, { stroke: '#222222', 'stroke-width': 2.5 * q });
    if (arm > 0.02 && Math.abs(tf) > 0.02) {   // 직각 표시. 수선의 발에서 O 쪽과 A 쪽으로 한 변씩
      const s = 0.025, e = [-foot[0] / arm * s, -foot[1] / arm * s], a2 = [d[0] * s * Math.sign(-tf), d[1] * s * Math.sign(-tf)];
      k.el('polyline', { points: ptsAttr([[foot[0] + e[0], foot[1] + e[1]], [foot[0] + e[0] + a2[0], foot[1] + e[1] + a2[1]], [foot[0] + a2[0], foot[1] + a2[1]]].map(map)), fill: 'none', stroke: '#222222', 'stroke-width': 1.3 }, g);
    }
  }
  // ϕ 호. A에서 r 연장선 방향부터 F 방향까지 r에서 F 쪽으로 감는다(작은 각).
  const ar = 32 * q / unitOf(name), pts = [];
  for (let i = 0; i <= 30; i++) { const a = rad(ra + side * phi * i / 30); pts.push(map([R[0] + ar * Math.cos(a), R[1] + ar * Math.sin(a)])); }
  V.sweep.set(phi >= 1 && F > 0 ? pts : []);
}

function draw() {
  if (!P) return;
  const { k, q } = P, R = vR(), Fv = vF(), tz = torqueZ(R, Fv), sp = splitF(R, Fv);
  const tip = [R[0] + SF * Fv[0], R[1] + SF * Fv[1]], pv = P.pv;
  // 왼쪽 판(반투명)과 격자, z축
  pv.plate.replaceChildren();
  const Pm = PLATE, corners = [[-Pm, -Pm], [Pm, -Pm], [Pm, Pm], [-Pm, Pm]].map(([x, y]) => project([x, y, 0]));
  k.el('polygon', { points: ptsAttr(corners), fill: '#e3e8ed', 'fill-opacity': 0.86, stroke: '#8f9aa6', 'stroke-width': 1.2 }, pv.plate);
  for (let i = -4; i <= 4; i++) {
    const a = i / 10;
    for (const [p1, p2] of [[[a, -Pm], [a, Pm]], [[-Pm, a], [Pm, a]]]) { const [x1, y1] = project([...p1, 0]), [x2, y2] = project([...p2, 0]); k.el('line', { x1, y1, x2, y2, stroke: i ? '#cfd6dd' : '#6f6f6f', 'stroke-width': i ? 1 : 1.5 }, pv.plate); }
  }
  const zTop = ST * 21, z0 = project([0, 0, 0]), zl = project([0, 0, -zTop]), zh = project([0, 0, zTop]);
  k.set(pv.zlo, { x1: z0[0], y1: z0[1], x2: zl[0], y2: zl[1] });
  k.set(pv.zhi, { x1: z0[0], y1: z0[1] - 0.035 * P.U * Math.cos(rad(pitch)), x2: zh[0], y2: zh[1] });
  drawLines('pv');
  // 볼트 머리(육각 기둥)
  pv.bolt.replaceChildren();
  const hex = z => Array.from({ length: 6 }, (_, i) => project([0.04 * Math.cos(rad(ra + 30 + 60 * i)), 0.04 * Math.sin(rad(ra + 30 + 60 * i)), z]));
  k.el('polygon', { points: ptsAttr(hull([...hex(0), ...hex(0.035)])), fill: '#7d858d', stroke: '#3e444a', 'stroke-width': 1.2 }, pv.bolt);
  k.el('polygon', { points: ptsAttr(hex(0.035)), fill: '#c3c9cf', stroke: '#3e444a', 'stroke-width': 1.2 }, pv.bolt);
  // 화살표(F⊥ 성분은 켰을 때만)
  const arrowsOn = (V, map) => {
    V.ar.r.set(...map([0, 0]), ...map(R));
    V.ar.F.set(...map(R), ...map(tip));
    V.ar.Fp.set(...map(R), ...map([R[0] + SF * sp.perp[0], R[1] + SF * sp.perp[1]]));
    V.ar.Fa.set(...map(R), ...map([R[0] + SF * sp.along[0], R[1] + SF * sp.along[1]]));
    if (!$('fp').checked || F === 0) { V.ar.Fp.g.style.display = 'none'; V.ar.Fa.g.style.display = 'none'; }
  };
  arrowsOn(pv, viewOf('pv'));
  // τ(z축 방향). 음수면 판 아래로 내려가 반투명한 판이 가린다.
  const tTop = project([0, 0, ST * tz]);
  pv.tauUp.set(...z0, ...(tz > 0 ? tTop : z0));
  pv.tauDn.set(...z0, ...(tz < 0 ? tTop : z0));
  pv.names.replaceChildren(); pv.underNames.replaceChildren();
  const axName = { 'font-size': 19 * q, 'font-style': 'italic', 'font-family': SERIF, fill: '#333333', 'text-anchor': 'middle' };
  const nm = (txt, [x, y]) => { halo(k.el('text', { x, y, ...axName }, pv.names)).textContent = txt; };
  const ex = project([Pm + 0.1, 0, 0]), ey = project([0, Pm + 0.1, 0]);
  nm('x', [ex[0], ex[1] + 7 * q]); nm('y', [ey[0], ey[1] + 7 * q]); nm('z', [zh[0] + 13 * q, zh[1] + 8 * q]);
  labels('pv', tz, tTop);
  // 오른쪽 그림
  drawLines('tv');
  arrowsOn(P.tv, viewOf('tv'));
  P.tv.names.replaceChildren();
  const mt = viewOf('tv');
  const hexT = Array.from({ length: 6 }, (_, i) => mt([0.04 * Math.cos(rad(ra + 30 + 60 * i)), 0.04 * Math.sin(rad(ra + 30 + 60 * i))]));
  k.el('polygon', { points: ptsAttr(hexT), fill: '#c3c9cf', stroke: '#3e444a', 'stroke-width': 1.2 }, P.tv.names);
  // τ 기호. ⊙는 +z(보는 사람 쪽), ⊗는 −z
  const [ox, oy] = mt([0, 0]), cr = 10 * q;
  if (Math.abs(tz) > 0.05) {
    k.el('circle', { cx: ox, cy: oy, r: cr, fill: '#ffffff', stroke: COLOR.c, 'stroke-width': 2.5 }, P.tv.names);
    if (tz > 0) k.el('circle', { cx: ox, cy: oy, r: 3 * q, fill: COLOR.c }, P.tv.names);
    else k.el('path', { d: `M${ox - cr * 0.6},${oy - cr * 0.6} L${ox + cr * 0.6},${oy + cr * 0.6} M${ox + cr * 0.6},${oy - cr * 0.6} L${ox - cr * 0.6},${oy + cr * 0.6}`, stroke: COLOR.c, 'stroke-width': 2.5 }, P.tv.names);
  }
  labels('tv', tz);
  for (const view of ['pv', 'tv']) { const map = viewOf(view); P[view].gA.at(...map(R)); P[view].gF.at(...map(tip)); }
  fillReadout();
}

// 이름(O, A, r, F, ϕ, τ, F⊥, r⊥). 화살표 옆, 다른 화살표의 반대쪽에 둔다.
function labels(name, tz, tTop) {
  const { k, q, fs } = P, g = P[name].names, map = viewOf(name), unit = unitOf(name);
  const R = vR(), Fv = vF(), u = [Math.cos(rad(ra)), Math.sin(rad(ra))], n = [-u[1], u[0]], tip = [R[0] + SF * Fv[0], R[1] + SF * Fv[1]];
  const off = d => d / unit;   // 화면 px → 판 길이
  // 이미 단 이름의 화면 자리. 자리 후보가 여럿인 이름은 앞 후보부터 보아 이미 단 이름과 NEAR px 넘게 떨어진 첫 후보에 단다(없으면 가장 먼 후보).
  const placed = [...P[name].g.querySelectorAll('text')].filter(t => /^[xyz]$/.test(t.textContent)).map(t => { const b = t.getBBox(); return [b.x + b.width / 2, b.y + b.height / 2]; }), NEAR = 26 * q;   // 축 이름(x, y, z)부터
  const far = pt => Math.min(Infinity, ...placed.map(([a, b]) => Math.hypot(pt[0] - a, pt[1] - b)));
  const pick = cands => { const sc = cands.map(c => map(c)); const i = sc.findIndex(c => far(c) > NEAR); return cands[i >= 0 ? i : sc.reduce((b, c, j) => (far(c) > far(sc[b]) ? j : b), 0)]; };
  const at = (txt, pt, color, sub = '') => { const [x, y] = map(pt); const t = sym(k, color, txt, sub, fs, g); k.set(t, { x, y: y + fs * 0.33 }); placed.push([x, y]); return t; };
  const fside = Math.sign(n[0] * Fv[0] + n[1] * Fv[1]) || side;   // F가 r의 어느 쪽으로 기울었나
  at('r', [R[0] * 0.5 - fside * n[0] * off(18 * q), R[1] * 0.5 - fside * n[1] * off(18 * q)], COLOR.a);
  const plain = (txt, pt) => { const [x, y] = map(pt); halo(k.el('text', { x, y: y + 6 * q, 'font-size': 15 * q, 'font-weight': 600, fill: '#222222', 'text-anchor': 'middle' }, g)).textContent = txt; placed.push([x, y]); };
  plain('O', [-u[0] * off(24 * q) - fside * n[0] * off(12 * q), -u[1] * off(24 * q) - fside * n[1] * off(12 * q)]);
  plain('A', pick([[R[0] - fside * n[0] * off(22 * q), R[1] - fside * n[1] * off(22 * q)], [R[0] + u[0] * off(24 * q) - fside * n[0] * off(12 * q), R[1] + u[1] * off(24 * q) - fside * n[1] * off(12 * q)]]));
  if (phi >= 8 && F > 0) {   // ϕ는 호 바깥, 두 방향의 가운데
    const a = rad(ra + side * phi / 2), ar = off(52 * q);
    at('ϕ', [R[0] + ar * Math.cos(a), R[1] + ar * Math.sin(a)], COLOR.c);
  }
  if (F > 0) {   // F는 화살촉 너머. F가 짧아 ϕ에 닿으면 화살촉 옆(ϕ 반대쪽)으로 비킨다
    const d = [Fv[0] / F, Fv[1] / F], e = [-d[1] * side, d[0] * side];
    at('F', pick([[tip[0] + d[0] * off(24 * q), tip[1] + d[1] * off(24 * q)], [tip[0] - e[0] * off(20 * q), tip[1] - e[1] * off(20 * q)],
      [tip[0] + d[0] * off(44 * q), tip[1] + d[1] * off(44 * q)], ...[45, -45, 90, -90, 135, -135].map(a => { const c = Math.cos(rad(a)), sn = Math.sin(rad(a)); return [tip[0] + (d[0] * c - d[1] * sn) * off(28 * q), tip[1] + (d[1] * c + d[0] * sn) * off(28 * q)]; })]), COLOR.b);
  }
  const sp = splitF(R, Fv);
  if ($('fp').checked && F > 0 && sp.perpMag * SF * unit > 24 * q) {   // F⊥는 화살표 가운데, F 반대쪽. ϕ나 F에 닿으면 다른 쪽이나 화살촉 너머로 비킨다
    const mid = [R[0] + SF * sp.perp[0] / 2, R[1] + SF * sp.perp[1] / 2], s = -Math.sign(Fv[0] * u[0] + Fv[1] * u[1]) || 1;
    const end = [R[0] + SF * sp.perp[0], R[1] + SF * sp.perp[1]], pd = [sp.perp[0] / sp.perpMag, sp.perp[1] / sp.perpMag];
    at('F', pick([[mid[0] + s * u[0] * off(22 * q), mid[1] + s * u[1] * off(22 * q)], [mid[0] - s * u[0] * off(22 * q), mid[1] - s * u[1] * off(22 * q)],
      [end[0] + pd[0] * off(22 * q), end[1] + pd[1] * off(22 * q)]]), COLOR.b, '⊥');
  }
  if ($('rp').checked && F > 0) {   // r⊥는 수선 가운데, A 반대쪽. r 이름에 닿으면 수선 반대쪽으로 비킨다
    const { foot, arm } = momentArm(R, Fv);
    if (arm * unit > 26 * q) {
      const e = [-foot[1] / arm, foot[0] / arm], s = -Math.sign(R[0] * e[0] + R[1] * e[1]) || 1;
      at('r', pick([1, -1, 2, -2].map(m => [foot[0] / 2 + m * s * e[0] * off(18 * q), foot[1] / 2 + m * s * e[1] * off(18 * q)])), '#222222', '⊥');
    }
  }
  if (Math.abs(tz) > 0.05) {   // τ. 왼쪽 그림은 화살표 끝 오른쪽, 오른쪽 그림은 기호 둘레에서 O, r, F 이름과 r 화살표를 비킨 자리
    const t = sym(k, COLOR.c, 'τ', '', fs, g);
    if (name === 'pv') {
      const dy = (tz > 0 ? 14 : 4) * q - fs * 0.33, cands = [[tTop[0] + 18 * q, tTop[1] + dy], [tTop[0] - 18 * q, tTop[1] + dy], [tTop[0], tTop[1] + (tz > 0 ? -16 : 22) * q]];
      // 읽기 칸 밑에 들어가는 후보는 뺀다(장면 svg 좌표는 화면 px와 같다).
      const ro = document.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect();
      const free = ([x, y]) => (x < ro.right - sv.left + 12 && y < ro.bottom - sv.top + 12 && x > ro.left - sv.left - 12 && y > ro.top - sv.top - 12 ? 0 : far([x, y]));
      const i = cands.findIndex(c => free(c) > 18 * q), [cx, cy] = cands[i >= 0 ? i : cands.reduce((b, c, j) => (free(c) > free(cands[b]) ? j : b), 0)];
      k.set(t, { x: cx, y: cy + fs * 0.33 }); if (tz < 0) P.pv.underNames.appendChild(t);
    }
    else {
      const [x, y] = map([0, 0]), [ax, ay] = map(R);
      for (const f of [0.25, 0.4, 0.55]) placed.push([x + (ax - x) * f, y + (ay - y) * f]);
      const cands = [135, 45, 225, 315, 90, 270, 180, 0].map(a => [x + 24 * q * Math.cos(rad(a)), y - 24 * q * Math.sin(rad(a))]);
      const i = cands.findIndex(c => far(c) > NEAR), [cx, cy] = cands[i >= 0 ? i : cands.reduce((b, c, j) => (far(c) > far(cands[b]) ? j : b), 0)];
      k.set(t, { x: cx, y: cy + fs * 0.33 });
    }
  }
}

function fillReadout() {
  const tz = torqueZ(vR(), vF()), s = Math.sin(rad(phi));
  $('rval').innerHTML = tex(`${fmt(r, 2)}\\ \\mathrm{m}`);
  $('Fval').innerHTML = tex(`${fmt(F, 0)}\\ \\mathrm{N}`);
  $('phival').innerHTML = tex(`${fmt(phi, 0)}^\\circ`);
  $('Fpval').innerHTML = tex(`F_\\perp = F\\sin\\phi = ${fmt(F * s, 1)}\\ \\mathrm{N}`);
  $('rpval').innerHTML = tex(`r_\\perp = r\\sin\\phi = ${fmt(r * s, 2)}\\ \\mathrm{m}`);
  const dir = Math.abs(tz) < 0.005 ? '' : tz > 0 ? '\\ \\ (+z)' : '\\ \\ (-z)';
  $('tauval').innerHTML = tex(`\\textcolor{#840025}{\\tau = rF\\sin\\phi = ${fmt(Math.abs(tz), 2)}\\ \\mathrm{N\\cdot m}${dir}}`);
}

$('r').addEventListener('input', () => { r = Number($('r').value); draw(); });
$('F').addEventListener('input', () => { F = Number($('F').value); draw(); });
$('phi').addEventListener('input', () => { phi = Number($('phi').value); draw(); });
for (const id of ['fp', 'rp']) $(id).addEventListener('change', draw);
$('reset').addEventListener('click', () => { ({ r, ra, F, phi, side, yaw, pitch } = START); $('fp').checked = false; $('rp').checked = false; sync(); });
sync();
