// 21장 "알짜 정전기력" 시뮬레이션(계산 coulomblaw.js, 장면 도우미 view.js).
// 왼쪽은 1 cm 격자를 그린 절연판 위의 대전 입자 1–4. 넷 모두 끌어 옮길 수 있고(0.5 cm 단위, 서로 2 cm 안으로는 못 붙인다) q2, q3, q4는 slider로 바꾼다.
// q1 = +2.00 μC는 맨 위 식 옆에 적는다. 오른쪽은 입자 1의 자유물체도다. 다른 입자가 주는 힘 F12, F13, F14(주황)를 꼬리가 입자 1에 붙게 그리고
// 같은 힘을 꼬리에서 머리로 이어 붙인 옅은 화살표의 끝을 알짜힘 F1,net(진한 빨강, 식 21.1.7)이 가리킨다. 방향 각 θ는 +x축에서 반시계로 잰다.
// 입자 하나를 옮기면 그 입자가 주는 힘만 바뀐다. 전하가 0인 입자는 힘을 주지 않아 화살표가 없다.
// 화살표 길이는 힘에 비례하고 눈금 막대 단위는 1·2·5다(가장 긴 화살표가 칸을 넘거나 아주 짧아질 때만 바꾼다).
import { netForce } from './coulomblaw.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow, minus } from '../../core/simshell.js';
import { num, numShort, arrowScale, barValue, halo, sym, ballDefs, ball, grip, scaleBar, placeLabels, arrowBoxes, readoutBox, scaleOf, FORCE, CRIMSON, INK, SERIF } from './view.js';

const Q1 = 2, XR = 20, YR = 15, DMIN = 2;
const START = { q2: 3, q3: -4, q4: 2, pos: [[0, 0], [12, 0], [-6, 9], [-8, -8]] };
const $ = id => document.getElementById(id);
const qs = () => [Q1, ...['q2', 'q3', 'q4'].map(id => Number($(id).value))];
let pos = START.pos.map(p => [...p]), S = null, sc = 0;   // sc: 화살표 축척(px/N)

function result() {
  const q = qs();
  return netForce(pos[0].map(v => v / 100), q[0] * 1e-6, [1, 2, 3].map(i => ({ p: pos[i].map(v => v / 100), q: q[i] * 1e-6 })));
}

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const stacked = w < 700, K = scaleOf(stacked ? w : w / 2, stacked ? h / 2 : h), q = Math.sqrt(K);
  ballDefs($('scene'), 'c21');
  el('defs').innerHTML = `
    <linearGradient id="board21" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fbfaf4"/><stop offset="1" stop-color="#efece0"/></linearGradient>
    <linearGradient id="bg21s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9eef4"/><stop offset="1" stop-color="#f7f9fb"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg21s)' });
  // 판 자리(왼쪽 또는 위)와 자유물체도 자리(오른쪽 또는 아래)
  const A = stacked ? { x: 0, y: 0, w, h: h * 0.5 } : { x: 0, y: 0, w: w * 0.56, h };
  const B = stacked ? { x: 0, y: A.h, w, h: h - A.h } : { x: A.w, y: 0, w: w - A.w, h };
  const pad = 30 * q, U = Math.min((A.w - 2 * pad) / (2 * XR), (A.h - 2 * pad) / (2 * YR));
  const CX = A.x + A.w / 2, CY = A.y + A.h / 2;
  S = { k, q, A, B, U, CX, CY, R: Math.min(13 * q, 0.6 * U * DMIN / 1.2) };
  const toP = ([x, y]) => [CX + x * U, CY - y * U];
  S.toP = toP;
  // 절연판과 격자(1 cm, 5 cm마다 진하게), x·y축과 눈금 숫자
  el('rect', { x: CX - XR * U - 8, y: CY - YR * U - 8, width: 2 * XR * U + 16, height: 2 * YR * U + 16, rx: 6, fill: 'url(#board21)', stroke: '#9b927a', 'stroke-width': 1.5 });
  for (let i = -XR; i <= XR; i++) el('line', { x1: CX + i * U, y1: CY - YR * U, x2: CX + i * U, y2: CY + YR * U, stroke: i % 5 ? '#e5e1d2' : '#cfc8b2', 'stroke-width': i % 5 ? 0.8 : 1.1 });
  for (let j = -YR; j <= YR; j++) el('line', { x1: CX - XR * U, y1: CY - j * U, x2: CX + XR * U, y2: CY - j * U, stroke: j % 5 ? '#e5e1d2' : '#cfc8b2', 'stroke-width': j % 5 ? 0.8 : 1.1 });
  el('line', { x1: CX - XR * U, y1: CY, x2: CX + XR * U, y2: CY, stroke: '#6f6a5a', 'stroke-width': 1.4 });
  el('line', { x1: CX, y1: CY - YR * U, x2: CX, y2: CY + YR * U, stroke: '#6f6a5a', 'stroke-width': 1.4 });
  const small = { 'font-size': 11 * q, fill: '#5d584a' };
  for (const v of [-10, 10]) halo(el('text', { x: CX + v * U, y: CY + 14 * q, 'text-anchor': 'middle', ...small }), 3).textContent = minus(v);
  for (const v of [-10, 10]) halo(el('text', { x: CX - 5 * q, y: CY - v * U + 4 * q, 'text-anchor': 'end', ...small }), 3).textContent = minus(v);
  const ax = { 'font-size': 15 * q, fill: '#3b372e' };
  halo(el('text', { x: CX + XR * U - 2, y: CY - 7 * q, 'text-anchor': 'end', ...ax }), 3).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">x</tspan> (cm)';
  halo(el('text', { x: CX + 7 * q, y: CY - YR * U + 14 * q, ...ax }), 3).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">y</tspan> (cm)';
  S.lines = el('g');
  S.balls = [0, 1, 2, 3].map(() => el('g'));
  S.names = [1, 2, 3, 4].map(i => { const t = halo(el('text', { 'font-size': 18 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3); t.innerHTML = `q<tspan font-size="0.7em" dy="0.3em">${i}</tspan>`; return t; });
  S.grips = S.balls.map((b, i) => grip(k, INK, { name: `입자 ${i + 1}, 끌어서 옮김`, K: q, ring: false, body: b,
    move: (X, Y) => moveTo(i, [(X - CX) / U, (CY - Y) / U]), key: (dx, dy) => moveTo(i, [pos[i][0] + 0.5 * dx, pos[i][1] + 0.5 * dy]) }));
  // 자유물체도. 가운데에 입자 1, 옅은 x·y축
  el('line', stacked ? { x1: 0, y1: B.y, x2: w, y2: B.y, stroke: '#c9d1da' } : { x1: B.x, y1: 0, x2: B.x, y2: h, stroke: '#c9d1da' });
  const rb = readoutBox($('scene'));
  const top = stacked ? B.y : Math.max(B.y, rb.y + rb.height);   // 넓은 화면에서는 읽기 칸 아래 칸만 쓴다
  S.O = [B.x + B.w / 2, (top + B.y + B.h) / 2];
  S.Lmax = Math.min(B.w / 2, (B.y + B.h - top) / 2) - 22 * q;
  el('line', { x1: B.x + 14, y1: S.O[1], x2: B.x + B.w - 14, y2: S.O[1], stroke: '#9aa3ad', 'stroke-width': 1.2, 'stroke-dasharray': '6 5' });
  el('line', { x1: S.O[0], y1: B.y + 14, x2: S.O[0], y2: B.y + B.h - 14, stroke: '#9aa3ad', 'stroke-width': 1.2, 'stroke-dasharray': '6 5' });
  halo(el('text', { x: B.x + B.w - 16, y: S.O[1] - 8 * q, 'text-anchor': 'end', ...ax, 'font-style': 'italic', 'font-family': SERIF }), 3).textContent = 'x';
  S.arc = el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.4 });
  S.thName = halo(el('text', { 'font-size': 18 * q, 'font-style': 'italic', 'font-family': SERIF, fill: INK, 'text-anchor': 'middle' }), 3);
  S.thName.textContent = 'θ';
  const V = { bw: 6 * q, hl: 16 * q, hw: 19 * q };
  S.net = bigArrow(k, CRIMSON, { bw: 12 * q, hl: 22 * q, hw: 28 * q });   // 알짜힘을 먼저(아래에) 그려 같은 쪽 힘이 위에 보이게 한다
  S.chain = [0, 1, 2].map(() => { const a = bigArrow(k, FORCE, V); a.g.setAttribute('fill-opacity', 0.32); return a; });
  S.parts = [0, 1, 2].map(() => bigArrow(k, FORCE, V));
  S.fb = el('g'); S.fbBall = el('g');
  S.pn = [2, 3, 4].map(i => sym(k, FORCE, 'F', { sub: `1${i}`, size: 20 * q }));
  S.nn = sym(k, CRIMSON, 'F', { sub: '1,net', size: 20 * q });
  S.bar = scaleBar(k, { x: B.x + B.w - 18 * q, y: B.y + B.h - 18 * q, size: 13 * q });
  draw();
});

function moveTo(i, [x, y]) {
  x = Math.min(XR, Math.max(-XR, Math.round(x * 2) / 2)); y = Math.min(YR, Math.max(-YR, Math.round(y * 2) / 2));
  if (pos.some((p, j) => j !== i && Math.hypot(p[0] - x, p[1] - y) < DMIN)) return;
  if (x === pos[i][0] && y === pos[i][1]) return;
  pos[i] = [x, y]; draw();
}

function draw() {
  if (!S) return;
  const { k, q, R, toP, O, Lmax } = S, Q = qs(), res = result();
  // 판 위 입자와 입자 1에서 다른 입자로 가는 옅은 선
  S.lines.replaceChildren();
  const p1 = toP(pos[0]);
  for (let i = 1; i < 4; i++) if (Q[i]) { const p = toP(pos[i]); k.el('line', { x1: p1[0], y1: p1[1], x2: p[0], y2: p[1], stroke: '#8a8a8a', 'stroke-width': 1.2, 'stroke-dasharray': '4 5' }, S.lines); }
  S.balls.forEach((g, i) => { ball(k, g, Math.sign(Q[i]), R, 'c21'); const p = toP(pos[i]); k.set(g, { transform: `translate(${p[0].toFixed(1)},${p[1].toFixed(1)})` }); S.grips[i].at(...p); });
  const boxes = pos.map(p => { const [x, y] = toP(p); return { x: x - R, y: y - R, width: 2 * R, height: 2 * R }; });
  const A = S.A;
  placeLabels(pos.map((p, i) => {
    const c = p[0] >= 0 ? 1 : -1;
    return { t: S.names[i], at: toP(p), dir: [0.7 * c, -1], r: R + 12 * q };
  }), boxes, { x: A.x + 4, y: A.y + 4, width: A.w - 8, height: A.h - 8 });
  // 자유물체도
  const parts = res.parts, sums = [];
  let acc = [0, 0];
  for (const f of parts) { acc = [acc[0] + f[0], acc[1] + f[1]]; sums.push(Math.hypot(...acc)); }
  const vmax = Math.max(...parts.map(f => Math.hypot(...f)), ...sums);
  sc = arrowScale(sc, vmax, Lmax);
  const L = v => v * sc, tipOf = v => [O[0] + L(v[0]), O[1] - L(v[1])];
  let c = [0, 0];
  const obst = [readoutBox($('scene'))];
  parts.forEach((f, i) => {
    const on = Math.hypot(...f) > 0, t = tipOf(f);
    S.parts[i].set(O[0], O[1], ...(on ? t : O));
    const c0 = tipOf(c); c = [c[0] + f[0], c[1] + f[1]];
    const c1 = tipOf(c);
    S.chain[i].set(...c0, ...(on && i > 0 ? c1 : c0));   // 첫 힘은 꼬리가 입자 1이라 이어 붙인 화살표가 겹친다
    if (on && i > 0) obst.push(...arrowBoxes(...c0, ...c1, 10 * q));
    S.pn[i].style.display = on && Math.hypot(t[0] - O[0], t[1] - O[1]) > 2 ? '' : 'none';
    if (on) obst.push(...arrowBoxes(O[0], O[1], ...t, 12 * q));
  });
  const nt = tipOf(res.net), netOn = Math.hypot(nt[0] - O[0], nt[1] - O[1]) > 2;
  S.net.set(O[0], O[1], ...(netOn ? nt : O));
  S.nn.style.display = netOn ? '' : 'none';
  if (netOn) obst.push(...arrowBoxes(O[0], O[1], ...nt, 12 * q));
  ball(k, S.fbBall, 1, 9 * q, 'c21'); k.set(S.fbBall, { transform: `translate(${O[0].toFixed(1)},${O[1].toFixed(1)})` });
  obst.push({ x: O[0] - 10 * q, y: O[1] - 10 * q, width: 20 * q, height: 20 * q });
  // θ 호(+x축에서 F1,net까지)
  const ar = Math.min(34 * q, 0.45 * Math.hypot(nt[0] - O[0], nt[1] - O[1])), th = res.angle * Math.PI / 180;
  if (netOn && ar > 10 && Math.abs(res.angle) > 2) {
    const e = [O[0] + ar * Math.cos(th), O[1] - ar * Math.sin(th)];
    k.set(S.arc, { d: `M${O[0] + ar},${O[1]} A${ar},${ar} 0 0 ${th > 0 ? 0 : 1} ${e[0].toFixed(1)},${e[1].toFixed(1)}` });
    S.arc.style.display = ''; S.thName.style.display = '';
  } else { S.arc.style.display = 'none'; S.thName.style.display = 'none'; }
  const B = S.B, box = { x: B.x + 4, y: B.y + 4, width: B.w - 8, height: B.h - 8 };
  const dirOf = (t, side) => { const dx = t[0] - O[0], dy = t[1] - O[1], n = Math.hypot(dx, dy) || 1; return [dx / n, dy / n]; };
  obst.push(S.bar.g.getBBox());
  placeLabels([
    { t: S.nn, at: nt, dir: dirOf(nt), r: 26 * q },
    ...parts.map((f, i) => ({ t: S.pn[i], at: tipOf(f), dir: dirOf(tipOf(f)), r: 22 * q })),
    { t: S.thName, at: [O[0] + (ar + 12 * q) * Math.cos(th / 2), O[1] - (ar + 12 * q) * Math.sin(th / 2)], dir: [Math.cos(th / 2), -Math.sin(th / 2)], r: 9 * q },
  ], obst, box);
  const bv = barValue(sc, Lmax);
  S.bar.set(bv * sc, sc ? `${numShort(bv)} N` : '');
  texts(res);
}

function texts(res = result()) {
  const m = res.parts.map(f => Math.hypot(...f));
  $('parts').innerHTML = tex(`F_{12} = ${num(m[0])},\\ F_{13} = ${num(m[1])},\\ F_{14} = ${num(m[2])}\\ \\mathrm{N}`);
  $('netval').innerHTML = tex(`\\textcolor{#840025}{F_{1,\\mathrm{net}} = ${num(res.mag)}\\ \\mathrm{N}}`);
  $('angval').innerHTML = tex(res.mag ? `\\theta = ${num(res.angle)}^\\circ` : '\\theta\\ \\text{없음}');
  for (const id of ['q2', 'q3', 'q4']) $(`${id}val`).innerHTML = tex(`${num(Number($(id).value), true)}\\ \\text{μC}`);
}

for (const id of ['q2', 'q3', 'q4']) $(id).addEventListener('input', draw);
$('reset').addEventListener('click', () => {
  for (const id of ['q2', 'q3', 'q4']) $(id).value = START[id];
  pos = START.pos.map(p => [...p]); sc = 0; draw();
});
