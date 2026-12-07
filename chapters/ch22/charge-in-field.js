// 22장 "전기장 속의 점전하" 시뮬레이션(계산 efield.js, 장면 도우미 view.js). 잉크젯 프린터의 휘게 하는 판 둘레를 옆에서 본다.
// 방울 발생기에서 나온 대전 방울(질량 m)이 속력 vx로 길이 L인 두 판 사이에 들어간다. 판 사이 전기장은 아래 방향 균일하고 크기 E다.
// 방울이 받는 힘은 (22.6.1) F = qE라서 F_y = −qE이고 a_y = F_y/m, 판 끝의 휨은 y = a_y (L/vx)²/2다. 판을 나온 뒤에는 곧게 가서 종이에 닿는다.
// 판 사이가 ±3 mm라 휨이 그보다 크면 방울은 판에 닿아 멈춘다. 가로세로 모두 같은 mm 축척으로 그린다.
// 재생하면 방울이 하나씩 날아간다(실제 1 ms를 화면 1 s로). 종이에는 최근 12개 방울이 닿은 자리가 남아 설정을 바꾸기 전과 비교된다.
import { inkjet, inkjetAt } from './efield.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { num, halo, sym, ballDefs, ball, placeLabels, readoutBox, scaleOf, EFLD, FORCE, BLUE, INK, SERIF } from './view.js';

const M = 1.3e-10, L = 0.016, GAP = 3, PAPER = 21, HEAD = -2, SLOW = 1000, PAUSE = 0.35, F_MAX = 6e-7;
const START = { q: -1.5, E: 1.4, v: 18 };
const $ = id => document.getElementById(id);
const val = id => Number($(id).value);
const now = () => inkjet(val('q') * 1e-13, val('E') * 1e6, M, L, val('v'));
let S = null, t = 0, marks = [];   // t: 지금 방울이 발생기를 떠난 뒤 실제 시간(s)

// 실제 시간 t의 방울 자리(mm). 발생기 끝(x = HEAD)에서 판 앞(x = 0)까지는 곧게, 판 사이는 포물선, 그 뒤는 곧게.
// 판에 닿으면 그 자리에 멈춘다. { x, y, inside, hit(판에 닿았나), done(종이나 판에 닿았나) }
function dropAt(tt) {
  const r = now(), v = val('v'), t0 = -HEAD / 1000 / v;
  if (tt <= t0) return { x: HEAD + v * tt * 1000, y: 0, inside: false };
  const u = tt - t0, hitT = r.ay ? Math.sqrt(2 * GAP / 1000 / Math.abs(r.ay)) : Infinity;
  if (hitT < L / v && u >= hitT) return { x: v * hitT * 1000, y: Math.sign(r.ay) * GAP, inside: true, hit: true, done: true };
  const [x, y] = inkjetAt(r.ay, L, v, u).map(s => s * 1000);
  if (x >= PAPER) { const uP = PAPER / 1000 / v, [, yP] = inkjetAt(r.ay, L, v, uP); return { x: PAPER, y: yP * 1000, done: true }; }
  return { x, y, inside: x <= L * 1000 };
}
// 방울 하나가 날아가는 시간(발생기에서 종이나 판까지)
function flight() {
  const r = now(), v = val('v'), t0 = -HEAD / 1000 / v, hitT = r.ay ? Math.sqrt(2 * GAP / 1000 / Math.abs(r.ay)) : Infinity;
  return t0 + (hitT < L / v ? hitT : PAPER / 1000 / v);
}

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K);
  ballDefs($('scene'), 'c22');
  const U = Math.min((w - 70 * q) / (PAPER - HEAD + 14), (h - 120 * q) / (2 * GAP + 4)), X0 = w - 30 * q - (PAPER + 3) * U, YC = h / 2 + 10 * q;
  el('defs').innerHTML = `
    <linearGradient id="bg22i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset="1" stop-color="#f9fafb"/></linearGradient>
    <linearGradient id="plateT22" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9ecef"/><stop offset="0.6" stop-color="#b5bcc3"/><stop offset="1" stop-color="#8d959d"/></linearGradient>
    <linearGradient id="plateB22" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d959d"/><stop offset="0.4" stop-color="#b5bcc3"/><stop offset="1" stop-color="#e9ecef"/></linearGradient>
    <linearGradient id="head22" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6169"/><stop offset="0.5" stop-color="#3a4046"/><stop offset="1" stop-color="#2a2e33"/></linearGradient>
    <linearGradient id="paper22" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6e6e0"/><stop offset="0.3" stop-color="#ffffff"/><stop offset="1" stop-color="#f3f3ee"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg22i)' });
  const toP = ([x, y]) => [X0 + x * U, YC - y * U];
  S = { k, q, U, X0, YC, toP };
  const pt = 8 * q;   // 판 두께
  // 방울 발생기(왼쪽 몸통과 노즐)
  const hx = toP([HEAD, 0])[0];
  el('rect', { x: hx - 150 * q, y: YC - 46 * q, width: 150 * q - 22 * q, height: 92 * q, rx: 8 * q, fill: 'url(#head22)', stroke: '#1d2024', 'stroke-width': 1.5 });
  el('path', { d: `M${hx - 22 * q},${YC - 18 * q} L${hx},${YC - 5 * q} L${hx},${YC + 5 * q} L${hx - 22 * q},${YC + 18 * q} Z`, fill: '#4b5259', stroke: '#1d2024', 'stroke-width': 1.2 });
  halo(el('text', { x: hx - 86 * q, y: YC + 64 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#333333' }), 3).textContent = '방울 발생기';
  // 판(위 +, 아래 −)
  const [px0, py0] = toP([0, GAP]), px1 = toP([L * 1000, 0])[0], py1 = toP([0, -GAP])[1];
  el('rect', { x: px0, y: py0 - pt, width: px1 - px0, height: pt, rx: 2, fill: 'url(#plateT22)', stroke: '#5f666d', 'stroke-width': 1.2 });
  el('rect', { x: px0, y: py1, width: px1 - px0, height: pt, rx: 2, fill: 'url(#plateB22)', stroke: '#5f666d', 'stroke-width': 1.2 });
  S.signs = el('g');
  for (let i = 0; i < 8; i++) {
    const x = px0 + (px1 - px0) * (i + 0.5) / 8, s = 4 * q;
    el('path', { d: `M${x - s},${py0 - pt - 7 * q} H${x + s} M${x},${py0 - pt - 7 * q - s} V${py0 - pt - 7 * q + s}`, stroke: INK, 'stroke-width': 1.6 }, S.signs);
    el('path', { d: `M${x - s},${py1 + pt + 7 * q} H${x + s}`, stroke: INK, 'stroke-width': 1.6 }, S.signs);
  }
  S.field = el('g');
  S.fieldX = Array.from({ length: 5 }, (_, i) => px0 + (px1 - px0) * (i + 0.5) / 5);
  S.py = [py0, py1];
  // 가운데 x축(점선)
  el('line', { x1: hx, y1: YC, x2: toP([PAPER, 0])[0], y2: YC, stroke: '#9a9a9a', 'stroke-width': 1, 'stroke-dasharray': '5 5' });
  // 눈금. 가로는 아래 판 밑, 세로는 판 끝
  const ry = py1 + pt + 26 * q, small = { 'font-size': 12 * q, fill: '#444444' };
  el('line', { x1: px0, y1: ry, x2: px1, y2: ry, stroke: '#444444' });
  for (let mm = 0; mm <= 16; mm++) {
    const X = toP([mm, 0])[0];
    el('line', { x1: X, y1: ry, x2: X, y2: ry - (mm % 4 ? 4 : 8) * q, stroke: '#444444' });
    if (mm % 4 === 0) el('text', { x: X, y: ry + 15 * q, 'text-anchor': 'middle', ...small }).textContent = mm;
  }
  S.xname = halo(el('text', { x: px1 + 12 * q, y: ry + 15 * q, ...small }), 3); S.xname.innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.2em">x</tspan> (mm)';
  const vx = px1 + 14 * q;
  el('line', { x1: vx, y1: py0, x2: vx, y2: py1, stroke: '#444444' });
  for (let mm = -GAP; mm <= GAP; mm++) {
    const Y = toP([0, mm])[1];
    el('line', { x1: vx, y1: Y, x2: vx + 7 * q, y2: Y, stroke: '#444444' });
    el('text', { x: vx + 10 * q, y: Y + 4 * q, ...small }).textContent = String(mm).replace('-', '−');
  }
  S.yname = halo(el('text', { x: vx - 2 * q, y: py0 - pt - 22 * q, ...small }), 3); S.yname.innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.2em">y</tspan> (mm)';
  // L 치수(판 위)
  const ly = py0 - pt - 26 * q;
  el('path', { d: `M${px0},${ly - 5 * q} V${ly + 5 * q} M${px1},${ly - 5 * q} V${ly + 5 * q} M${px0},${ly} H${px1}`, stroke: INK, 'stroke-width': 1.2, fill: 'none' });
  S.Lname = halo(el('text', { x: (px0 + px1) / 2, y: ly - 7 * q, 'text-anchor': 'middle', 'font-size': 19 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK }), 3); S.Lname.textContent = 'L';
  // 종이
  const [ppx] = toP([PAPER, 0]), pTop = Math.max(10 * q, YC - (GAP + 6) * U), pBot = Math.min(h - 30 * q, YC + (GAP + 6) * U);
  el('rect', { x: ppx + 3, y: pTop + 3, width: 12 * q, height: pBot - pTop, fill: '#000000', 'fill-opacity': 0.08 });
  el('rect', { x: ppx, y: pTop, width: 12 * q, height: pBot - pTop, fill: 'url(#paper22)', stroke: '#b8b8b0', 'stroke-width': 1 });
  halo(el('text', { x: ppx + 6 * q, y: pBot + 18 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#333333' }), 3).textContent = '종이';
  S.paper = [pTop, pBot]; S.ppx = ppx;
  S.marks = el('g');
  S.path = el('polyline', { fill: 'none', stroke: '#555555', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
  S.ymark = el('g');
  S.v = bigArrow(k, BLUE, { bw: 5 * q, hl: 13 * q, hw: 15 * q });
  S.drop = el('g');
  S.F = bigArrow(k, FORCE, { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  S.nE = sym(k, EFLD, 'E', { size: 21 * q }); S.nF = sym(k, FORCE, 'F', { size: 21 * q });
  S.nv = sym(k, BLUE, 'v', { sub: 'x', size: 19 * q, vec: false });
  S.ny = halo(el('text', { 'font-size': 18 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); S.ny.textContent = 'y';
  draw();
});

function draw() {
  if (!S) return;
  const { k, q, U, toP } = S, r = now(), Ev = val('E');
  // 전기장 화살표(아래 방향, 길이는 E에 비례)
  S.field.replaceChildren();
  const fl = (S.py[1] - S.py[0]) * 0.8 * Ev / 2;
  if (Ev > 0) for (const x of S.fieldX) {
    const a = bigArrow(k, EFLD, { bw: 4 * q, hl: Math.min(13 * q, fl * 0.6), hw: 13 * q }); S.field.appendChild(a.g);
    const yc = (S.py[0] + S.py[1]) / 2;
    a.set(x, yc - fl / 2, x, yc + fl / 2); a.g.setAttribute('fill-opacity', 0.55);
  }
  // 경로(점선) 전체
  const end = flight(), pts = [];
  for (let i = 0; i <= 120; i++) { const p = dropAt(end * i / 120); pts.push(toP([p.x, p.y])); }
  S.path.setAttribute('points', pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
  // 판 끝의 휨 y(판에 닿지 않을 때)
  S.ymark.replaceChildren();
  const hitPlate = Math.abs(r.y) * 1000 > GAP;
  if (!hitPlate && Math.abs(r.y) * 1000 * U > 3) {
    const [ex, ey] = toP([L * 1000, r.y * 1000]), x = ex - 8 * q;
    k.el('path', { d: `M${x},${S.YC} V${ey}`, stroke: INK, 'stroke-width': 1.3 }, S.ymark);
    k.el('circle', { cx: ex, cy: ey, r: 3.5 * q, fill: INK }, S.ymark);
  }
  S.ny.style.display = S.ymark.childNodes.length ? '' : 'none';
  // 종이에 닿은 자리
  S.marks.replaceChildren();
  marks.forEach((y, i) => {
    const Y = toP([0, y])[1];
    if (Y < S.paper[0] || Y > S.paper[1]) return;
    k.el('ellipse', { cx: S.ppx + 3 * q, cy: Y, rx: 2.5 * q, ry: 4 * q, fill: INK, 'fill-opacity': 0.25 + 0.75 * (i + 1) / marks.length }, S.marks);
  });
  // 방울과 힘. 멈춰 있을 때는 판 가운데쯤의 방울을 보인다.
  const p = t > 0 ? dropAt(Math.min(t, end)) : dropAt(Math.min(end, (-HEAD / 1000 + L / 2) / val('v')));
  const [dx, dy] = toP([p.x, p.y]);
  ball(k, S.drop, Math.sign(val('q')), 8 * q, 'c22');
  k.set(S.drop, { transform: `translate(${dx.toFixed(1)},${dy.toFixed(1)})` });
  S.drop.style.display = t > 0 && t > end + PAUSE * 0.8 / SLOW && !p.hit ? 'none' : '';
  const Fl = 80 * q * Math.abs(r.Fy) / F_MAX, on = p.inside && !p.hit && Fl > 2 && S.drop.style.display !== 'none';
  S.F.set(dx, dy - Math.sign(r.Fy) * 10 * q, dx, dy - Math.sign(r.Fy) * (10 * q + Fl));
  if (!on) S.F.g.style.display = 'none';
  S.nF.style.display = on ? '' : 'none';
  const [hx] = toP([HEAD, 0]), vl = 4 * q * val('v');
  S.v.set(hx + 6 * q, S.YC - 30 * q, hx + 6 * q + vl, S.YC - 30 * q);
  S.nE.style.display = Ev > 0 ? '' : 'none';
  const obst = [readoutBox($('scene')), S.Lname.getBBox(), S.xname.getBBox(), S.yname.getBBox(),
    { x: dx - 9 * q, y: dy - 9 * q, width: 18 * q, height: 18 * q }, { x: hx, y: S.YC - 38 * q, width: 6 * q + vl + 16 * q, height: 16 * q }];
  if (on) obst.push({ x: dx - 10 * q, y: Math.min(dy, dy - Math.sign(r.Fy) * (10 * q + Fl)), width: 20 * q, height: 10 * q + Fl });
  for (const x of S.fieldX) obst.push({ x: x - 8 * q, y: (S.py[0] + S.py[1]) / 2 - fl / 2, width: 16 * q, height: fl });
  const [ex, ey] = toP([L * 1000, r.y * 1000]);
  placeLabels([
    { t: S.nv, at: [hx + 6 * q + vl, S.YC - 30 * q], dir: [1, -0.4], r: 14 * q },
    { t: S.ny, at: [ex - 8 * q, (S.YC + ey) / 2], dir: [-1, 0], r: 12 * q },
    { t: S.nF, at: [dx, dy - Math.sign(r.Fy) * (10 * q + Fl)], dir: [1, -Math.sign(r.Fy) * 0.3], r: 16 * q },
    { t: S.nE, at: [S.fieldX[4], (S.py[0] + S.py[1]) / 2], dir: [1, 0], r: 22 * q },
  ], obst, { x: 4, y: 4, width: k.w - 8, height: k.h - 8 });
  texts();
}

function texts() {
  const r = now(), hit = Math.abs(r.y) * 1000 > GAP;
  $('qval').innerHTML = tex(`${num(val('q') * 1e-13, true)}\\ \\mathrm{C}`);
  $('Eval').innerHTML = tex(`${num(val('E') * 1e6)}\\ \\mathrm{N/C}`);
  $('vval').innerHTML = tex(`${num(val('v'))}\\ \\mathrm{m/s}`);
  $('Fread').innerHTML = tex(`\\textcolor{#840025}{F_y = qE_y = ${num(r.Fy)}\\ \\mathrm{N}}`);
  $('aread').innerHTML = tex(`a_y = ${num(r.ay)}\\ \\mathrm{m/s^2}`);
  $('yread').innerHTML = tex(hit ? `y\\ \\text{판에 닿음}` : `y = ${num(r.y * 1000)}\\ \\mathrm{mm}`);
}

function reset() { t = 0; marks = []; draw(); }
clock({
  step(dt) {
    t += dt / SLOW;
    const end = flight();
    if (t >= end && !(t - dt / SLOW >= end)) { const p = dropAt(end); if (!p.hit) { marks.push(p.y); if (marks.length > 12) marks.shift(); } }
    if (t > end + PAUSE / SLOW) t = 1e-9;   // 다음 방울
    draw();
    return true;
  },
  reset,
});
for (const id of ['q', 'E', 'v']) $(id).addEventListener('input', draw);
draw();
