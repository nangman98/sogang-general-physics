// 22장 "전기장 속의 점전하" 시뮬레이션(계산 efield.js, 장면 도우미 view.js, 2026-12-08 고침).
// 학생이 알아내는 것: 종이 위 휨은 전하와 질량의 비 q/m에 비례하고 q의 부호가 휘는 쪽을 정한다. q/m이 같으면 같은 자리에 닿는다.
// 장면: 잉크젯 프린터의 휘게 하는 판 둘레를 옆에서 본다. 방울 발생기에서 나온 대전 방울(질량 m)이 속력 vx로 길이 L인 두 판 사이에 들어간다.
// 판 사이 전기장은 아래 방향 균일하고 크기 E다. 방울의 길은 식 대신 F = qE (22.6.1)로 한 걸음씩 날려 얻는다(efield.js flyDrop).
// 판 사이가 ±3 mm라 그보다 크게 휘면 방울은 판에 닿아 멈춘다. 판 앞에서 D = 21 mm에 종이가 있고 종이 옆 자(mm)로 닿은 자리 y_P를 읽는다.
// 재생하면 방울이 하나씩 날아간다(실제 1 ms를 화면 1 s로). 종이에는 최근 12개 방울이 닿은 자리가 남는다.
// "기록"은 연속 기록이다. 켜 두면 재생하고, 지금 설정의 방울이 종이에 닿으면 그 자리를 (q/m, y_P) 점으로 찍는다(이미 찍은 설정은 건너뛴다). E와 vx가 지금과 같은 기록은 채운 점, 나머지는 속 빈 점이다.
// "계산값"을 켜면 F = qE와 등가속도 운동으로 얻은 직선 y_P = (−qE/m)(L/vx²)(D − L/2)를 겹친다. ↺는 기록과 종이를 지우고 처음 설정으로 돌린다.
import { flyDrop, paperY } from './efield.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { num, numShort, halo, sym, ballDefs, ball, placeLabels, readoutBox, scaleOf, EFLD, FORCE, BLUE, PINK, INK, SERIF } from './view.js';
import { italic } from './probe.js';

const L = 0.016, D = 0.021, GAP = 3, PAPER = 21, HEAD = -2, SLOW = 1000, PAUSE = 0.35, F_MAX = 6e-7, QM = 6, YP = 5;
const START = { q: -1.5, E: 1.4, v: 18, m: 1.3 }, MAXREC = 120;
const $ = id => document.getElementById(id);
const val = id => Number($(id).value);
const SI = () => ({ q: val('q') * 1e-13, E: val('E') * 1e6, v: val('v'), m: val('m') * 1e-10 });
const key = () => JSON.stringify(['q', 'E', 'v', 'm'].map(val));
let S = null, G = null, t = 0, fly = null, flyKey = '', marks = [], last = null, rec = [];
// last: 지금 설정으로 마지막에 날아간 방울의 끝 { key, end, y (mm) }

// 지금 설정의 길(mm). 발생기 끝(x = HEAD)에서 판 앞(x = 0)까지는 곧게 t0 동안 간다.
function path() {
  if (flyKey !== key()) {
    const s = SI(), f = flyDrop(s.q, s.E, s.m, s.v, L, D, GAP / 1000);
    fly = { t0: -HEAD / 1000 / s.v, pts: f.pts.map(([tt, x, y]) => [tt, x * 1000, y * 1000]), end: f.end, T: f.t, x: f.x * 1000, y: f.y * 1000 };
    flyKey = key();
  }
  return fly;
}
// 실제 시간 tt의 방울 자리(mm)
function dropAt(tt) {
  const f = path(), v = val('v');
  if (tt <= f.t0) return { x: HEAD + v * tt * 1000, y: 0, inside: false };
  const u = Math.min(tt - f.t0, f.T), P = f.pts;
  let lo = 0, hi = P.length - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (P[mid][0] <= u) lo = mid; else hi = mid; }
  const a = P[lo], b = P[hi], s = b[0] > a[0] ? (u - a[0]) / (b[0] - a[0]) : 0;
  const x = a[1] + (b[1] - a[1]) * s, y = a[2] + (b[2] - a[2]) * s;
  return { x, y, inside: x >= 0 && x <= L * 1000, done: u >= f.T, hit: f.end === 'plate' && u >= f.T };
}

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = scaleOf(w, h), q = Math.sqrt(K);
  ballDefs($('scene'), 'c22');
  const rb = readoutBox($('scene'));
  const U = Math.min((w - 150 * q) / (PAPER - HEAD + 6), (h - 24 * q) / 12.5), X0 = w - 76 * q - PAPER * U;
  // 판 위 L 치수가 읽기 칸 밑으로, 아래 눈금이 장면 안에 오게
  const YC = Math.min(h - GAP * U - 64 * q, Math.max(rb.y + rb.height + GAP * U + 62 * q, h / 2));
  el('defs').innerHTML = `
    <linearGradient id="bg22i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef1f4"/><stop offset="1" stop-color="#f9fafb"/></linearGradient>
    <linearGradient id="plateT22" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9ecef"/><stop offset="0.6" stop-color="#b5bcc3"/><stop offset="1" stop-color="#8d959d"/></linearGradient>
    <linearGradient id="plateB22" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8d959d"/><stop offset="0.4" stop-color="#b5bcc3"/><stop offset="1" stop-color="#e9ecef"/></linearGradient>
    <linearGradient id="head22" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6169"/><stop offset="0.5" stop-color="#3a4046"/><stop offset="1" stop-color="#2a2e33"/></linearGradient>
    <linearGradient id="paper22" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6e6e0"/><stop offset="0.3" stop-color="#ffffff"/><stop offset="1" stop-color="#f3f3ee"/></linearGradient>
    <linearGradient id="ruler22" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f7ecc8"/><stop offset="1" stop-color="#e8d7a0"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg22i)' });
  const toP = ([x, y]) => [X0 + x * U, YC - y * U];
  S = { k, q, U, X0, YC, toP };
  const pt = 8 * q;   // 판 두께
  // 방울 발생기(왼쪽 몸통과 노즐)
  const hx = toP([HEAD, 0])[0], bw = Math.min(150 * q, hx - 6) - 22 * q;
  el('rect', { x: hx - 22 * q - bw, y: YC - 46 * q, width: bw, height: 92 * q, rx: 8 * q, fill: 'url(#head22)', stroke: '#1d2024', 'stroke-width': 1.5 });
  el('path', { d: `M${hx - 22 * q},${YC - 18 * q} L${hx},${YC - 5 * q} L${hx},${YC + 5 * q} L${hx - 22 * q},${YC + 18 * q} Z`, fill: '#4b5259', stroke: '#1d2024', 'stroke-width': 1.2 });
  S.headName = halo(el('text', { x: hx - 22 * q - bw / 2, y: YC + 64 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#333333' }), 3);
  S.headName.textContent = '방울 발생기';
  // 판(위 +, 아래 −)
  const [px0, py0] = toP([0, GAP]), px1 = toP([L * 1000, 0])[0], py1 = toP([0, -GAP])[1];
  el('rect', { x: px0, y: py0 - pt, width: px1 - px0, height: pt, rx: 2, fill: 'url(#plateT22)', stroke: '#5f666d', 'stroke-width': 1.2 });
  el('rect', { x: px0, y: py1, width: px1 - px0, height: pt, rx: 2, fill: 'url(#plateB22)', stroke: '#5f666d', 'stroke-width': 1.2 });
  for (let i = 0; i < 8; i++) {
    const x = px0 + (px1 - px0) * (i + 0.5) / 8, s = 4 * q;
    el('path', { d: `M${x - s},${py0 - pt - 7 * q} H${x + s} M${x},${py0 - pt - 7 * q - s} V${py0 - pt - 7 * q + s}`, stroke: INK, 'stroke-width': 1.6 });
    el('path', { d: `M${x - s},${py1 + pt + 7 * q} H${x + s}`, stroke: INK, 'stroke-width': 1.6 });
  }
  S.plateBoxes = [{ x: px0, y: py0 - pt - 13 * q, width: px1 - px0, height: pt + 13 * q }, { x: px0, y: py1, width: px1 - px0, height: pt + 13 * q }];
  S.field = el('g');
  S.fieldX = Array.from({ length: 5 }, (_, i) => px0 + (px1 - px0) * (i + 0.5) / 5);
  S.py = [py0, py1];
  // 가운데 x축(점선)
  el('line', { x1: hx, y1: YC, x2: toP([PAPER, 0])[0], y2: YC, stroke: '#9a9a9a', 'stroke-width': 1, 'stroke-dasharray': '5 5' });
  // 가로 눈금(mm). 판 앞이 0, 종이가 21
  const ry = py1 + pt + 24 * q, small = { 'font-size': 12 * q, fill: '#444444' }, ppx = toP([PAPER, 0])[0];
  el('line', { x1: px0, y1: ry, x2: ppx, y2: ry, stroke: '#444444' });
  for (let mm = 0; mm <= PAPER; mm++) {
    const X = toP([mm, 0])[0];
    el('line', { x1: X, y1: ry, x2: X, y2: ry - (mm % 4 && mm !== PAPER ? 4 : 8) * q, stroke: '#444444' });
    if ((mm % 4 === 0 && PAPER - mm > 2) || mm === PAPER) el('text', { x: mm === PAPER ? X - 3 * q : X, y: ry + 15 * q, 'text-anchor': mm === PAPER ? 'end' : 'middle', ...small }).textContent = mm;   // 21은 종이에 가리지 않게 왼쪽에
  }
  S.xname = halo(el('text', { x: px0 - 6 * q, y: ry + 15 * q, 'text-anchor': 'end', ...small }), 3); S.xname.innerHTML = `${italic('x')} (mm)`;
  // L 치수(판 위)
  const ly = py0 - pt - 26 * q;
  el('path', { d: `M${px0},${ly - 5 * q} V${ly + 5 * q} M${px1},${ly - 5 * q} V${ly + 5 * q} M${px0},${ly} H${px1}`, stroke: INK, 'stroke-width': 1.2, fill: 'none' });
  S.Lname = halo(el('text', { x: (px0 + px1) / 2, y: ly - 7 * q, 'text-anchor': 'middle', 'font-size': 19 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK }), 3); S.Lname.textContent = 'L';
  // 종이와 그 옆 자(1 mm 눈금, 0.5 mm 잔눈금)
  const pTop = YC - (YP + 0.6) * U, pBot = YC + (YP + 0.6) * U, pw = 12 * q;
  el('rect', { x: ppx + 3, y: pTop + 3, width: pw, height: pBot - pTop, fill: '#000000', 'fill-opacity': 0.08 });
  el('rect', { x: ppx, y: pTop, width: pw, height: pBot - pTop, fill: 'url(#paper22)', stroke: '#b8b8b0', 'stroke-width': 1 });
  S.paperName = halo(el('text', { x: ppx + pw / 2, y: Math.max(pBot + 18 * q, ry + 34 * q), 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#333333' }), 3); S.paperName.textContent = '종이';
  const rx = ppx + pw + 2, rw = 26 * q, rN = YP;
  el('rect', { x: rx, y: YC - (rN + 0.5) * U, width: rw, height: (2 * rN + 1) * U, rx: 2, fill: 'url(#ruler22)', stroke: '#8a7a4a', 'stroke-width': 1 });
  for (let hm = -2 * rN; hm <= 2 * rN; hm++) {
    const Y = YC - hm / 2 * U, major = hm % 2 === 0;
    el('line', { x1: rx, y1: Y, x2: rx + (major ? 9 : 5) * q, y2: Y, stroke: '#3a3320', 'stroke-width': major ? 1.2 : 0.8 });
    if (major && hm % 4 === 0) el('text', { x: rx + rw - 3 * q, y: Y + 4 * q, 'text-anchor': 'end', 'font-size': 10.5 * q, fill: '#3a3320' }).textContent = String(hm / 2).replace('-', '−');
  }
  S.yname = halo(el('text', { x: rx + rw / 2, y: YC - (rN + 0.5) * U - 8 * q, 'text-anchor': 'middle', ...small }), 3); S.yname.innerHTML = `${italic('y')} (mm)`;
  S.paper = [pTop, pBot]; S.ppx = ppx;
  S.marks = el('g');
  S.trail = el('polyline', { fill: 'none', stroke: '#555555', 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
  S.v = bigArrow(k, BLUE, { bw: 5 * q, hl: 13 * q, hw: 15 * q });
  S.drop = el('g');
  S.F = bigArrow(k, FORCE, { bw: 7 * q, hl: 16 * q, hw: 20 * q });
  S.nE = sym(k, EFLD, 'E', { size: 21 * q }); S.nF = sym(k, FORCE, 'F', { size: 21 * q });
  S.nv = sym(k, BLUE, 'v', { sub: 'x', size: 19 * q, vec: false });
  draw();
});

// 그래프. 가로축 q/m (10⁻³ C/kg), 세로축 종이 위 자리 y_P (mm)
stage($('graphs'), k => {
  const { el, w, h } = k, svg = $('graphs');
  const L0 = 60, R = w - 18, T = 70, B = h - 52;
  const gx = v => L0 + (R - L0) * (v + QM) / (2 * QM), gy = v => B - (B - T) * (v + YP) / (2 * YP);
  G = { k, gx, gy, L0, R, T, B };
  let cp = svg.querySelector('#clip22i');
  if (!cp) cp = el('clipPath', { id: 'clip22i' }, svg.querySelector('defs'));
  cp.innerHTML = `<rect x="${L0}" y="${T}" width="${R - L0}" height="${B - T}"/>`;
  el('rect', { x: L0, y: T, width: R - L0, height: B - T, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  const small = { 'font-size': 13, fill: '#555555' };
  for (let v = -QM; v <= QM; v += 2) {
    el('line', { x1: gx(v), y1: T, x2: gx(v), y2: B, stroke: v ? '#efefef' : '#cfcfcf' });
    el('line', { x1: gx(v), y1: B, x2: gx(v), y2: B + 5, stroke: INK });
    el('text', { x: gx(v), y: B + 19, 'text-anchor': 'middle', ...small }).textContent = String(v).replace('-', '−');
  }
  for (let v = -YP; v <= YP; v++) {
    el('line', { x1: L0, y1: gy(v), x2: R, y2: gy(v), stroke: v ? '#efefef' : '#cfcfcf' });
    el('line', { x1: L0 - 5, y1: gy(v), x2: L0, y2: gy(v), stroke: INK });
    el('text', { x: L0 - 8, y: gy(v) + 4, 'text-anchor': 'end', ...small }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: R, y: B + 40, 'text-anchor': 'end', 'font-size': 15, fill: INK }).innerHTML = `${italic('q')}/${italic('m')} (10<tspan dy="-6" font-size="10">−3</tspan><tspan dy="6"> C/kg)</tspan>`;
  el('text', { x: L0 - 40, y: T - 20, 'font-size': 15, fill: INK }).innerHTML = `${italic('y')}<tspan font-size="0.75em" dy="0.3em">P</tspan><tspan dy="-0.3em"> (mm)</tspan>`;
  G.ref = el('line', { stroke: PINK, 'stroke-width': 2.5, 'clip-path': 'url(#clip22i)' });
  G.dots = el('g', { 'clip-path': 'url(#clip22i)' });
  G.now = el('circle', { r: 7, fill: 'none', stroke: FORCE, 'stroke-width': 2.6 });
  // 범례(그래프 위)
  const ly = T - 44, lx = L0 + 30;
  el('circle', { cx: lx, cy: ly, r: 5, fill: INK });
  el('text', { x: lx + 12, y: ly + 5, 'font-size': 14, fill: INK }).textContent = '기록';
  el('circle', { cx: lx + 64, cy: ly, r: 6, fill: 'none', stroke: FORCE, 'stroke-width': 2.5 });
  el('text', { x: lx + 76, y: ly + 5, 'font-size': 14, fill: INK }).textContent = '지금 설정의 마지막 방울';
  G.key = el('g');
  el('line', { x1: lx - 10, x2: lx + 16, y1: ly + 24, y2: ly + 24, stroke: PINK, 'stroke-width': 2.5 }, G.key);
  el('text', { x: lx + 24, y: ly + 29, 'font-size': 14, fill: INK }, G.key).innerHTML = `계산값, 지금 ${italic('E')}와 ${italic('v')}<tspan font-size="0.75em" dy="0.3em">x</tspan>`;
  drawGraph();
});

function drawGraph() {
  if (!G) return;
  const { k, gx, gy } = G, E = val('E'), v = val('v'), on = $('ref').checked;
  G.ref.style.display = G.key.style.display = on ? '' : 'none';
  if (on) {
    const f = x => paperY(x * 1e-3, E * 1e6, L, D, v) * 1000;
    k.set(G.ref, { x1: gx(-QM), y1: gy(f(-QM)), x2: gx(QM), y2: gy(f(QM)) });
  }
  G.dots.replaceChildren();
  for (const r of rec) {
    const m = r.E === E && r.v === v;
    k.el('circle', { cx: gx(r.qm), cy: gy(r.y), r: 5, fill: m ? INK : '#ffffff', stroke: INK, 'stroke-width': 1.4, opacity: m ? 1 : 0.55 }, G.dots);
  }
  const ok = last && last.key === key() && last.end === 'paper';
  G.now.style.display = ok ? '' : 'none';
  if (ok) k.set(G.now, { cx: gx(val('q') / val('m')), cy: gy(last.y) });   // q/m = (q·10⁻¹³ C)/(m·10⁻¹⁰ kg), 10⁻³ C/kg 단위
}

function draw() {
  if (!S) return;
  const { k, q, U, toP } = S, s = SI(), Ev = val('E'), f = path(), Fy = -s.q * s.E;
  // 전기장 화살표(아래 방향, 길이는 E에 비례)
  S.field.replaceChildren();
  const fl = (S.py[1] - S.py[0]) * 0.8 * Ev / 2;
  if (Ev > 0) for (const x of S.fieldX) {
    const a = bigArrow(k, EFLD, { bw: 4 * q, hl: Math.min(13 * q, fl * 0.6), hw: 13 * q }); S.field.appendChild(a.g);
    const yc = (S.py[0] + S.py[1]) / 2;
    a.set(x, yc - fl / 2, x, yc + fl / 2); a.g.setAttribute('fill-opacity', 0.55);
  }
  // 종이에 닿은 자리(지금 설정의 자리는 진하게)
  S.marks.replaceChildren();
  const kk = key();
  marks.forEach((m, i) => {
    const Y = toP([0, m.y])[1];
    k.el('ellipse', { cx: S.ppx + 3 * q, cy: Y, rx: 2.5 * q, ry: 4 * q, fill: INK, 'fill-opacity': m.key === kk ? 0.9 : 0.12 + 0.3 * (i + 1) / marks.length }, S.marks);
  });
  // 방울과 지나온 길. 멈춰 있고 아직 날리지 않았으면 노즐 앞에 둔다.
  const p = dropAt(t), [dx, dy] = toP([p.x, p.y]);
  const trail = [];
  if (t > 0) {
    trail.push(toP([HEAD, 0]));
    for (const [tt, x, y] of f.pts) { if (tt > t - f.t0) break; if (x >= 0) trail.push(toP([x, y])); }
    trail.push([dx, dy]);
  }
  S.trail.setAttribute('points', trail.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
  ball(k, S.drop, Math.sign(val('q')), 8 * q * Math.cbrt(val('m') / START.m), 'c22');
  k.set(S.drop, { transform: `translate(${dx.toFixed(1)},${dy.toFixed(1)})` });
  const gone = p.done && !p.hit;
  S.drop.style.display = gone ? 'none' : '';
  const Fl = 80 * q * Math.abs(Fy) / F_MAX, on = p.inside && !p.hit && Fl > 2 && !gone;
  S.F.set(dx, dy - Math.sign(Fy) * 10 * q, dx, dy - Math.sign(Fy) * (10 * q + Fl));
  if (!on) S.F.g.style.display = 'none';
  S.nF.style.display = on ? '' : 'none';
  // v_x 화살표는 발생기 위(노즐에서 나가는 방향과 빠르기)
  const [hx] = toP([HEAD, 0]), vl = 3 * q * val('v'), vy0 = S.YC - 62 * q, vx0 = Math.max(8 * q, hx - 22 * q - vl);
  S.v.set(vx0, vy0, vx0 + vl, vy0);
  S.nE.style.display = Ev > 0 ? '' : 'none';
  const obst = [readoutBox($('scene')), S.Lname.getBBox(), S.xname.getBBox(), S.yname.getBBox(), S.headName.getBBox(), S.paperName.getBBox(), ...S.plateBoxes,
    { x: dx - 9 * q, y: dy - 9 * q, width: 18 * q, height: 18 * q }, { x: vx0, y: vy0 - 8 * q, width: vl + 16 * q, height: 16 * q }];
  if (on) obst.push({ x: dx - 10 * q, y: Math.min(dy, dy - Math.sign(Fy) * (10 * q + Fl)), width: 20 * q, height: 10 * q + Fl });
  for (const x of S.fieldX) obst.push({ x: x - 8 * q, y: (S.py[0] + S.py[1]) / 2 - fl / 2, width: 16 * q, height: fl });
  placeLabels([
    { t: S.nv, at: [vx0 + vl, vy0], dir: [0.4, -1], r: 16 * q },
    { t: S.nF, at: [dx, dy - Math.sign(Fy) * (10 * q + Fl)], dir: [1, -Math.sign(Fy) * 0.3], r: 16 * q },
    { t: S.nE, at: [S.fieldX[4], (S.py[0] + S.py[1]) / 2], dir: [1, 0], r: 22 * q },
  ], obst, { x: 4, y: 4, width: k.w - 8, height: k.h - 8 });
  texts();
  drawGraph();
}

function texts() {
  const s = SI(), kk = key();
  $('qval').innerHTML = tex(`${num(s.q, true)}\\ \\mathrm{C}`);
  $('Eval').innerHTML = tex(`${num(s.E)}\\ \\mathrm{N/C}`);
  $('vval').innerHTML = tex(`${num(s.v)}\\ \\mathrm{m/s}`);
  $('mval').innerHTML = tex(`${num(s.m)}\\ \\mathrm{kg}`);
  $('Fread').innerHTML = tex(`\\textcolor{#840025}{F_y = qE_y = ${num(-s.q * s.E)}\\ \\mathrm{N}}`);
  $('qmread').innerHTML = tex(`q/m = ${num(s.q / s.m)}\\ \\mathrm{C/kg}`);
  const mine = last && last.key === kk;
  $('yread').innerHTML = mine ? (last.end === 'paper' ? tex(`y_P = ${num(last.y)}\\ \\mathrm{mm}`) : `${tex('y_P')} 판에 닿음`) : `<span style="color:#777777">${tex('y_P = ?')}</span>`;
}

function reset() { t = 0; marks = []; last = null; rec = []; for (const id in START) $(id).value = START[id]; $('ref').checked = false; draw(); }
const ck = clock({
  step(dt) {
    const f = path(), end = f.t0 + f.T;
    const before = t;
    t += dt / SLOW;
    if (before < end && t >= end) {
      last = { key: key(), end: f.end, y: f.y };
      if (f.end === 'paper') { marks.push({ y: f.y, key: last.key }); if (marks.length > 12) marks.shift(); }
    }
    if (t > end + PAUSE / SLOW) t = 1e-9;   // 다음 방울
    draw();
    return true;
  },
  reset,
});
for (const id of ['q', 'E', 'v', 'm']) $(id).addEventListener('input', () => { t = 0; draw(); });
$('ref').addEventListener('change', drawGraph);
// 연속 기록. 설정을 바꾸고 새 방울이 종이에 닿으면 점이 하나 생긴다. 판에 닿은 방울은 찍지 않는다.
autoRecord({ clock: ck, every: 0.3,
  ready() {
    if (last && last.key === key()) return last.end === 'paper' ? '' : '방울이 판에 닿아 기록하지 않음';
    return '방울이 종이에 닿으면 기록';
  },
  take() {
    const r = { qm: val('q') / val('m'), y: last.y, E: val('E'), v: val('v'), key: last.key };
    if (rec.some(c => c.key === r.key)) return false;
    rec.push(r); if (rec.length > MAXREC) rec.shift();
    drawGraph(); return true;
  } });
draw();
