// 27장 "저항의 병렬연결과 직렬연결" 시뮬레이션(장면 그림 scenery.js, 계산 circuit.js).
// 기전력 ℰ인 이상적인 전지에 저항 n개(1–3)를 병렬(교재 그림 27.2.2a)이나 직렬(교재 그림 27.1.5a)로 잇는다.
// 병렬이면 저항마다 세로 가지를 두고 위아래 도선이 접합점에서 갈라지고 합쳐진다. 가지마다 V_j = ℰ, i_j = ℰ/R_j이고 전체 전류는 그 합이다(27.2.7).
// 직렬이면 저항을 위 도선에 차례로 놓고 모두 같은 전류 i = ℰ/R_eq가 흐르며 V_j = iR_j의 합이 ℰ다(27.1.7).
// 전류 화살표(파랑)는 전체 전류 i를 70 px(배율 K)로 하고 가지 전류는 그 비율로 그려 접합점에서 길이의 합이 같게 보인다.
// 재생하면 전류 방향으로 움직이는 전하 운반자(노란 점)의 속력이 그 도선의 전류에 비례한다(1 A에 초당 60 px, 초당 360 px에서 멈춘다).
// 저항 몸통을 위아래로 끌면 그 저항 값이 바뀐다(위로 끌면 커진다, 1 Ω 단위). 읽기 칸은 R_eq(빨간 식)와 전체 전류 i다. 저항 옆에 R_j, i_j, V_j를 적는다.
import { network, sigTxt, sigTex } from './circuit.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, scaleOf, sym, halo, wire, joint, battery, resistor, carriers, INK } from './scenery.js';

const CUR = COLOR.vel, IDS = ['R1', 'R2', 'R3'];
const $ = id => document.getElementById(id);
const E = () => Number($('E').value), n = () => Number($('n').value), mode = () => $('mode').value;
const Rs = () => IDS.slice(0, n()).map(id => Number($(id).value));
let S = null, ph = [];

fill();
stage($('scene'), k => { S = { k, w: k.w, h: k.h }; build(); });

// 장면을 다시 짓는다(크기, 연결, 개수가 바뀔 때).
function build() {
  if (!S) return;
  const { k } = S, { w, h } = S;
  const layer = S.layer ?? (S.layer = k.el('g'));
  layer.replaceChildren();
  const el = (name, attrs = {}, parent = layer) => k.el(name, attrs, parent);
  const K = scaleOf(w * 0.6, h), q = Math.sqrt(K), fs = 15 * q;
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg27)' });
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const cr = rb.right - box.left, cb = rb.bottom - box.top, narrow = w < 700;
  const X0 = narrow ? 50 * K : Math.max(cr + 70 * K, 0.22 * w), X1 = w - (narrow ? 110 : 190) * K;
  const Y0 = narrow ? cb + 50 * K : Math.max(46 * K, Math.min(cb + 20, 0.18 * h)), Y1 = h - 34 * K, H = Y1 - Y0, N = n(), par = mode() === 'parallel';
  el('rect', { x: X0 - 50 * K, y: Y0 - 28 * K, width: X1 - X0 + (par ? 175 : 80) * K, height: H + 56 * K, rx: 10, fill: 'url(#board27)', stroke: '#cdbb98', 'stroke-width': 1 });
  const g = el('g'), bat = [Y0 + 0.62 * H, Y0 + 0.38 * H];
  battery(el, g, X0, bat[1], bat[0], K);
  sym(el, INK, 'ℰ', '', 22 * q, g, { x: X0 - 32 * K, y: (bat[0] + bat[1]) / 2 + 8 * K, 'font-family': 'Cambria Math, STIX Two Math, serif' });
  // 저항 위치와 전하 운반자 구간. cur는 그 구간의 전류(A)를 돌려준다.
  const xs = Array.from({ length: N }, (_, j) => X0 + (X1 - X0) * (j + 1) / N), pieces = [], spots = [];
  const net = () => network(E(), Rs(), mode());
  wire(el, g, [[X0, bat[1]], [X0, Y0]], K);
  if (par) {
    wire(el, g, [[X0, bat[0]], [X0, Y1], [xs[N - 1], Y1]], K);
    wire(el, g, [[X0, Y0], [xs[N - 1], Y0]], K);
    const rl = Math.min(0.5 * H, 150 * K);
    xs.forEach((x, j) => {
      const a = (Y0 + Y1) / 2 - rl / 2, b = (Y0 + Y1) / 2 + rl / 2;
      wire(el, g, [[x, Y0], [x, a]], K); wire(el, g, [[x, b], [x, Y1]], K);
      resistor(el, g, x, a, x, b, K, 0.8);
      if (j < N - 1) { joint(el, g, x, Y0, K); joint(el, g, x, Y1, K); }
      spots.push({ x, y0: a, y1: b, vertical: true, lx: x + 26 * K, ly: (a + b) / 2 - 1.3 * fs });
      pieces.push({ pts: [[x, Y0], [x, a]], cur: () => net().parts[j].i }, { pts: [[x, b], [x, Y1]], cur: () => net().parts[j].i });
      const left = j === 0 ? X0 : xs[j - 1];
      pieces.push({ pts: [[left, Y0], [x, Y0]], cur: () => net().parts.slice(j).reduce((s, p) => s + p.i, 0) });
      pieces.push({ pts: [[x, Y1], [left, Y1]], cur: () => net().parts.slice(j).reduce((s, p) => s + p.i, 0) });
    });
  } else {
    // 직렬: 위 도선에 저항을 차례로 놓는다. 가장 오른쪽에서 내려와 아래 도선으로 전지에 돌아온다.
    const d = (X1 - X0) / N, rl = Math.min(0.62 * d, 170 * K);
    let last = X0;
    xs.forEach((x, j) => {
      const c = x - d / 2, a = c - rl / 2, b = c + rl / 2;
      wire(el, g, [[last, Y0], [a, Y0]], K);
      resistor(el, g, a, Y0, b, Y0, K, 0.8);
      pieces.push({ pts: [[last, Y0], [a, Y0]], cur: () => net().i });
      spots.push({ x: c, y0: Y0, x0: a, x1: b, vertical: false, lx: c, ly: Y0 + 34 * K });
      last = b;
    });
    wire(el, g, [[last, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, bat[0]]], K);
    pieces.push({ pts: [[last, Y0], [X1, Y0], [X1, Y1], [X0, Y1], [X0, bat[0]]], cur: () => net().i });
  }
  pieces.push({ pts: [[X0, bat[1]], [X0, Y0]], cur: () => net().i });
  if (par) pieces.push({ pts: [[X0, Y1], [X0, bat[0]]], cur: () => net().i });
  ph = pieces.map(() => 0);
  // 전류 화살표와 이름
  const A = { bw: 5 * K, hl: 13 * K, hw: 16 * K }, flow = carriers(el, g, K);
  const main = { ar: bigArrow({ el }, CUR, A), lb: sym(el, CUR, 'i', '', 20 * q) };
  const br = spots.map((_, j) => ({ ar: bigArrow({ el }, CUR, A), lb: sym(el, CUR, 'i', String(j + 1), 20 * q) }));
  // 저항 이름과 값(세 줄). 저항 몸통은 끌기 손잡이를 겸한다.
  const labels = spots.map((p, j) => {
    const t = el('text', { x: p.lx, y: p.ly, 'font-size': fs, fill: INK, 'text-anchor': p.vertical ? 'start' : 'middle' });
    halo(t, 3.5);
    const grab = p.vertical ? el('rect', { x: p.x - 16 * K, y: p.y0, width: 32 * K, height: p.y1 - p.y0, fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: ns-resize' })
      : el('rect', { x: p.x0, y: p.y0 - 16 * K, width: p.x1 - p.x0, height: 32 * K, fill: '#ffffff', 'fill-opacity': 0.01, style: 'cursor: ns-resize' });
    let y0 = null, v0 = 0;
    grab.addEventListener('pointerdown', ev => { ev.preventDefault(); y0 = k.toSvg(ev).y; v0 = Number($(IDS[j]).value); grab.setPointerCapture(ev.pointerId); });
    grab.addEventListener('pointermove', ev => {
      if (y0 === null) return;
      const v = Math.max(1, Math.min(100, Math.round(v0 + (y0 - k.toSvg(ev).y) / 2)));
      if (v !== Number($(IDS[j]).value)) { $(IDS[j]).value = v; draw(); }
    });
    for (const e of ['pointerup', 'pointercancel']) grab.addEventListener(e, () => { y0 = null; });
    return t;
  });
  Object.assign(S, { K, q, fs, X0, X1, Y0, Y1, xs, spots, pieces, flow, main, br, labels, par });
  draw();
}

function fill() {
  const nt = network(E(), Rs(), mode());
  const req = `R_\\text{eq} = ${sigTex(nt.Req)}\\ \\Omega`;   // 병렬이면 빨간 식(27.2.7)의 값, 직렬이면 27.1.7의 값
  $('Reqval').innerHTML = `등가 저항 ${tex(mode() === 'parallel' ? `\\textcolor{#840025}{${req}}` : req)}`;
  $('ival').innerHTML = `전체 전류 ${tex(`i = ${sigTex(nt.i)}\\ \\mathrm{A}`)}`;
  $('Eval').innerHTML = tex(`${sigTex(E())}\\ \\mathrm{V}`);
  for (const id of IDS) $(id + 'val').innerHTML = tex(`${sigTex(Number($(id).value))}\\ \\Omega`);
}

function draw() {
  fill();
  if (!S?.pieces) return;
  const nt = network(E(), Rs(), mode()), { K, X0, Y0, Y1, xs, spots, par } = S, AL = 70 * K;
  const len = c => (nt.i > 1e-12 ? AL * c / nt.i : 0);
  // 전체 전류: 전지에서 위 도선으로 나가는 곳(병렬은 첫 접합점 앞, 직렬은 오른쪽 세로 도선)
  const L0 = len(nt.i);
  if (par) { const mx = (X0 + xs[0]) / 2; S.main.ar.set(mx - L0 / 2, Y0 - 16 * K, mx + L0 / 2, Y0 - 16 * K); S.main.lb.setAttribute('x', mx); S.main.lb.setAttribute('y', Y0 - 28 * K); }
  else { const my = (Y0 + Y1) / 2, x = S.X1 + 18 * K; S.main.ar.set(x, my - L0 / 2, x, my + L0 / 2); S.main.lb.setAttribute('x', x + 18 * K); S.main.lb.setAttribute('y', my + 7 * K); }
  S.main.lb.style.display = L0 > 1 ? '' : 'none';
  spots.forEach((p, j) => {
    const part = nt.parts[j], b = S.br[j];
    if (par) {
      const l = len(part.i), x = p.x - 18 * K, y = (Y0 + p.y0) / 2;
      b.ar.set(x, y - l / 2, x, y + l / 2);
      b.lb.setAttribute('x', x - 16 * K); b.lb.setAttribute('y', y + 7 * K); b.lb.style.display = l > 1 ? '' : 'none';
    } else { b.ar.set(0, 0, 0, 0); b.lb.style.display = 'none'; }
    const t = S.labels[j], x = t.getAttribute('x');
    const line = (s, dy) => `<tspan x="${x}" dy="${dy}">${s}</tspan>`;
    const it = (a, sub) => `<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">${a}</tspan><tspan font-size="0.8em" dy="3">${sub}</tspan><tspan dy="-3"> = `;
    t.innerHTML = line(`${it('R', j + 1)}${sigTxt(Rs()[j])} Ω</tspan>`, 0) + line(`${it('i', j + 1)}${sigTxt(part.i)} A</tspan>`, '1.3em') + line(`${it('V', j + 1)}${sigTxt(part.V)} V</tspan>`, '1.3em');
  });
  S.flow.set(S.pieces.map((p, k) => ({ pts: p.pts, off: ph[k] })), 0, 30 * K);
}

clock({
  step(dt) {
    if (!S?.pieces) return true;
    S.pieces.forEach((p, k) => { ph[k] += Math.min(360, 60 * p.cur()) * S.K * dt; });
    draw();
    return true;
  },
  reset() { ph = ph.map(() => 0); draw(); },
});
for (const id of ['E', ...IDS]) $(id).addEventListener('input', draw);
for (const id of ['mode', 'n']) $(id).addEventListener('change', build);
