// 16장 "반사와 공명" 시뮬레이션(공용 틀 core/simshell.js). 길이 L = 1.2 m인 줄의 왼쪽 끝을 진동자가 잡고 오른쪽 끝은 벽에 묶었다(교재 그림 16.7.3a, 16.7.4).
// 파동 속력은 v = 3.0 m/s다. 진동자는 펄스를 한 번 보내거나(높이 10 cm, 0.1 s) 진폭 1 cm의 사인 진동을 계속한다.
// 줄의 변위는 진동자가 보낸 파동과 양 끝에서 차례로 뒤집혀 반사된 파동을 모두 더한 정확한 해다(waves.js stringY). 처음에 줄은 가만히 있다.
// 펄스는 벽에서 뒤집혀 돌아오고(고정단 반사) 벽에 묶인 끝은 늘 마디다. 펄스 위나 아래에 진행 방향 화살표 v를 단다.
// 사인 진동에서는 반사파들이 겹쳐 공명 진동수 f = nv/2L (16.7.9)일 때만 정상파가 자라고 다른 진동수에서는 작은 흔들림만 남는다.
// 공명 진동수(1.25 Hz의 정수배)에 맞추면 마디 자리 x = L − jλ/2에 작은 원을 찍는다. 읽기 칸은 λ = v/f(빨강)와 2L/λ다(정수 n이면 공명).
// 오른쪽은 진동자가 잡은 줄 끝(x = 0)과 빨간 줄 요소의 y-t 그래프다. 사인 진동은 8 s, ±20 cm, 펄스는 3 s, ±10 cm 축이다.
// 빨간 줄 요소는 끌어서 x를 바꾼다(0.01 m 단위). 진동수나 진동자를 바꾸면 t = 0, 줄이 가만히 있는 데서 다시 한다.
// 변위는 가로와 같은 축척으로 그린다. 장면 높이에 맞춰 배율 K로 글자·화살표를 키운다.
import { stringY, sineDrive, pulseDrive, pulseAt, resonant } from './waves.js';
import { draggable, curve, rope, oscillator, wall, paints, ruler } from './rope.js';
import { COLOR, tex, fmt, svgKit } from '../../core/simkit.js';
import { stage, clock, timeGraphs, bigArrow, qty } from '../../core/simshell.js';

const L = 1.2, V = 3.0, A_SINE = 0.01, A_PULSE = 0.1, TP = 0.1, Y_MAX = 0.21, INK = '#555555';
const $ = id => document.getElementById(id);
const sine = () => $('mode').value === 'sine', f = () => +$('f').value, tEnd = () => (sine() ? 8 : 3);   // 시간축 끝(s). 펄스는 짧아서 3 s만 본다
const f1 = resonant(1, V, L);
const harmonic = () => { const r = f() / f1; return Math.abs(r - Math.round(r)) < 1e-6 ? Math.round(r) : 0; };   // 공명이면 n, 아니면 0
let t = 0, xp = 0.3, S = null, G = null, GK = null, s = null;
const drive = () => (sine() ? sineDrive(A_SINE, f()) : pulseDrive(A_PULSE, TP));
const yAt = (x, u) => stringY(x, u, L, V, s);   // m
s = drive();

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.8, h / 240, w / 320)), x0 = 14 + 28 * K, xw = w - 24 * K, SC = (xw - x0) / L, X = x => x0 + SC * x;
  const bottom = h - 8, RY = bottom - 56 * K, Y0 = RY - Y_MAX * SC - 12 * K;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#rope-sky)' });
  el('line', { x1: X(0), y1: Y0, x2: X(L), y2: Y0, stroke: '#b9c3cc', 'stroke-width': 1.2, 'stroke-dasharray': '6 6' });
  // 눈금. 0은 진동자 막대 옆으로 비켜 쓰고 x (m)는 오른쪽 끝 아랫줄에 둔다.
  ruler(k, K, X, RY, 0, L, 0.2, { skip: u => u < 1e-9, label: false });
  el('text', { x: X(0) + 8 * K, y: RY + 20 * K, 'font-size': 13 * Math.sqrt(K), fill: '#4a3f30' }).textContent = '0';
  el('text', { x: X(L), y: RY + 40 * K, 'text-anchor': 'end', 'font-size': 15 * Math.sqrt(K) }).innerHTML = qty('x', 'm');
  wall(k, K, X(L), Y0, Y_MAX * SC + 6 * K, 1);
  S = { k, el, set: k.set, K, w, h, SC, X, Y0,
    drv: oscillator(k, K, X(0), bottom),
    str: rope(k, 'st-rope', K, { stops: [[X(0), 1], [X(L), 1]] }),
    nodes: el('g', { 'pointer-events': 'none' }),
    v: bigArrow(k, COLOR.vel, { bw: 6 * K, hl: 14 * K, hw: 17 * K }), lv: k.label('vel', 'v'),
    bead: el('g', { class: 'bead' }) };
  S.v.g.style.pointerEvents = 'none'; S.lv.setAttribute('font-size', 20 * K); S.lv.style.pointerEvents = 'none';
  const nl = el('text', { x: X(L) - 10 * K, y: Y0 - 12 * K, 'text-anchor': 'end', 'font-size': 15 * Math.sqrt(K), fill: COLOR.c, 'font-weight': 700,   // 벽 왼쪽, 묶인 끝 바로 위
    stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke', 'pointer-events': 'none' });
  nl.textContent = '마디';
  el('circle', { r: 15 * K, fill: '#ffffff', 'fill-opacity': 0 }, S.bead);
  el('circle', { r: 7 * K, fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 2 }, S.bead);
  draggable(k, S.bead, { cursor: 'ew-resize', move(q) {
    const x = Math.max(0.02, Math.min(L - 0.02, Math.round((q.x - S.X(0)) / S.SC * 100) / 100));
    if (x !== xp) { xp = x; buildGraphs(); draw(); }
  } });
  draw();
});
stage($('graphs'), k => { GK = { hold: k.el('g'), w: k.w, h: k.h }; buildGraphs(); draw(); });

// 오른쪽 그래프. 칸 이름에 줄 요소의 x를 쓰므로 x가 바뀌면 다시 만든다.
function buildGraphs() {
  if (!GK) return;
  GK.hold.replaceChildren();
  const kit = svgKit($('graphs'), GK.hold), at = x => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.1em">x</tspan> = ${x} m`, r = sine() ? 20 : 10;
  G = timeGraphs(kit, { x: 0, y: 0, w: GK.w, h: GK.h, tEnd: tEnd(), panels: [
    { key: 'd', name: `${qty('y', 'cm')}<tspan dx="12">${at(0)}</tspan>`, color: INK },
    { key: 'e', name: `${qty('y', 'cm')}<tspan dx="12">${at(fmt(xp, 2))}</tspan>`, color: COLOR.c },
  ] });
  for (const key of ['d', 'e']) G.range(key, -r, r);
}

function draw() {
  if (!S || !G) return;
  const { X, Y0, SC, K, set } = S, Y = y => Y0 - y * SC;
  S.str.set(curve(X(0), X(L), Z => Y(yAt((Z - X(0)) / SC, t)), 300));
  S.drv.set(Y(s(t)));
  set(S.bead, { transform: `translate(${X(xp).toFixed(1)},${Y(yAt(xp, t)).toFixed(1)})` });
  // 공명 진동수이면 마디 자리 x = L − jλ/2 (λ = 2L/n)에 작은 원
  S.nodes.replaceChildren();
  const n = sine() ? harmonic() : 0;
  for (let j = 0; j <= n && n; j++) S.el('circle', { cx: X(L - j * L / n), cy: Y0, r: 4.5 * K, fill: '#ffffff', stroke: COLOR.c, 'stroke-width': 2 }, S.nodes);
  // 펄스 진행 방향. 처음 쪽이면 줄 위, 뒤집혔으면 줄 아래
  const p = sine() ? null : pulseAt(t, L, V, TP);
  if (p) {
    const ya = Y0 - p.sign * (A_PULSE * SC + 20 * K), xc = X(p.x);
    S.v.set(xc - p.dir * 20 * K, ya, xc + p.dir * 20 * K, ya);
    set(S.lv, { x: xc + p.dir * 34 * K, y: ya + 7 * K });
  }
  S.v.g.style.display = S.lv.style.display = p ? '' : 'none';
  const m = Math.max(1, Math.ceil(t * 80)), d = [], e = [];
  for (let i = 0; i <= m; i++) { const u = t * i / m; d.push([u, 100 * s(u)]); e.push([u, 100 * yAt(xp, u)]); }
  G.draw({ d, e }, t);
  $('tval').innerHTML = tex(`t = ${fmt(t, 2)}\\ \\mathrm{s}`);
  $('fval').innerHTML = tex(`${fmt(f(), 2)}\\ \\mathrm{Hz}`);
  $('card').style.display = sine() ? '' : 'none';
  $('lval').innerHTML = tex(`\\textcolor{#840025}{\\lambda = v/f = ${fmt(V / f(), 2)}\\ \\mathrm{m}}`);
  $('nval').innerHTML = tex(`2L/\\lambda = ${fmt(2 * L * f() / V, 2)}`);
}

function restart() { t = 0; s = drive(); draw(); }
clock({
  step(dt) {
    t = Math.min(tEnd(), t + dt);
    if (tEnd() - t < 1e-9) t = tEnd();
    draw();
    return t < tEnd();
  },
  reset() { t = 0; draw(); },
  ended: () => t >= tEnd(),
});
$('f').addEventListener('input', restart);
// 식 옆 상수 셋째 줄. 펄스면 펄스 높이와 지속 시간, 사인 진동이면 진동자 진폭을 보인다. 칸 폭이 바뀌므로 식 크기를 다시 맞춘다.
function constants() {
  $('cpulse').style.display = sine() ? 'none' : '';
  $('csine').style.display = sine() ? '' : 'none';
  dispatchEvent(new Event('resize'));
}
$('mode').addEventListener('change', () => {
  constants();
  $('f').disabled = !sine();
  $('speed').value = sine() ? '1' : '0.25';   // 펄스는 느리게 보고 사인 진동은 제 속도로 본다
  buildGraphs(); restart();
});
$('f').disabled = !sine();
constants();
