// 20장 "카르노 기관" 시뮬레이션(공용 틀 core/simshell.js). 작업 물질은 단원자 이상 기체 n = 1.00 mol(C_V = 3R/2, γ = 5/3, 교재 표 19.8.1)이고
// 벽이 단열된 실린더에 들어 있다. 교재 20.2처럼 실린더를 고온 저장체(T_H), 단열판, 저온 저장체(T_L) 위에 차례로 옮겨 놓으며 순환 abcda를 돈다.
// ab는 고온 저장체 위 등온 팽창(V_a = 0.0100 m³ → V_b), bc는 단열판 위 단열 팽창, cd는 저온 저장체 위 등온 압축, da는 단열판 위 단열 압축이다.
// 열은 두 등온 과정에서만 오간다. ab에서 |Q_H| = nRT_H ln(V_b/V_a)가 들어오고 cd에서 |Q_L|이 나간다(교재 표 19.9.1, 주황 화살표).
// 한 순환의 일은 W = |Q_H| − |Q_L| (20.2.1)이고 p-V 도표에서 순환이 둘러싼 넓이다. 효율은 ε_C = 1 − T_L/T_H (20.2.6)이다.
// 단열 과정의 끝 부피는 TV^(γ−1) = 일정 (19.9.4)에서 V_c = V_b(T_H/T_L)^(3/2), V_d = V_a(T_H/T_L)^(3/2)이다. 실제 단원자 기체 값으로 그리므로
// 교재 그림 20.2.2처럼 단열선을 과장하지 않는다. 아래 T-S 도표의 엔트로피는 a에서 잰 S − S_a = nR ln(V/V_a) + nC_V ln(T/T_H) (20.1.4)다.
// 피스톤 위 납 알갱이 수는 압력에 비례하게 그린다. 실린더 속 분자 24개는 화면 속력이 √T에 비례하고, 기체 색은 온도(T_L 파랑, T_H 주황)다.
// p-V 도표의 점 a(위아래, T_H), b(등온선을 따라, V_b), c(T_L)를 끌거나 slider로 바꾼다. 순환은 한 바퀴에 1배속 12.4 s이고 되풀이한다.
// 실린더를 옮기는 동안(0.7 s)에는 상태가 그대로다. 물체·글자는 장면 크기에 맞춰 함께 키운다(배율 K).
import { carnot, cycleAt, R } from './thermo.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, dragger, setSlider, plotFrame, sub, halo, sym, clamp, tColor, it, SERIF } from './scenery.js';

const n = 1, Va = 0.01, SL = 0.7, LEG = 2.4, PER = 4 * (SL + LEG), ROW = 7, FULL = 3 * ROW;   // 옮기기·과정 시간(s), a에서 알갱이 21개
const NAMES = [['ab', '등온 팽창'], ['bc', '단열 팽창'], ['cd', '등온 압축'], ['da', '단열 압축']];
const BASE = [0, 1, 2, 1], PREV = [1, 0, 1, 2];   // 과정마다 실린더가 놓이는 받침(0 고온, 1 단열판, 2 저온)과 그 앞 받침
const $ = id => document.getElementById(id);
const C = () => carnot({ n, Va, Vb: Number($('Vb').value), TH: Number($('TH').value), TL: Number($('TL').value) });
let tau = 0, S = null, G = null;
const drag = { graphs: dragger($('graphs')) };
// 분자 24개의 처음 자리와 방향. 처음으로(↺)를 누르면 같은 값으로 되돌린다.
const seedMols = () => { let a = 7; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647); return Array.from({ length: 24 }, () => ({ x: r(), y: r(), a: 2 * Math.PI * r(), s: 0.6 + 0.8 * r() })); };
const mols = seedMols();

// x 이상인 가장 작은 1·1.2·1.5·2·2.5·3·4·5·6·8 × 10^k 값(축 끝)
function up(x) { const e = 10 ** Math.floor(Math.log10(x)); for (const d of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= x * (1 - 1e-9)) return +(d * e).toPrecision(6); }
// 지금 시각의 과정 번호, 옮기는 정도(0–1, 1이면 받침 위), 과정 진행(0–1)
function phase() {
  const u = tau % PER, i = Math.min(3, Math.floor(u / (SL + LEG))), r = u - i * (SL + LEG);
  return r < SL ? { leg: i, slide: r / SL, u: 0 } : { leg: i, slide: 1, u: (r - SL) / LEG };
}

readouts(C());
stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.75 * w) / 240, 1, 1.8), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  // 읽기 카드의 실제 크기. 카드 오른쪽에 과정 이름과 작업 물질 글(폭 약 200 px)이 들어가지 않으면 카드 아래에 쌓는다.
  const card = document.querySelector('.readout'), CARD = card.offsetTop + card.offsetHeight, below = w - (card.offsetLeft + card.offsetWidth) < 220 * q;
  const ty = below ? CARD + 26 * q : 28 * q;   // 과정 이름 글 높이
  const hb = clamp(0.15 * h, 40, 78), bw = Math.min(0.28 * w, 230), top = h - 10 - hb, xs = [0.18, 0.5, 0.82].map(f => f * w);
  // 받침 셋. 고온 저장체, 단열판, 저온 저장체.
  el('rect', { x: 0, y: h - 10, width: w, height: 10, fill: '#d5dade' });
  const base = (x, fill, html, color) => {
    el('rect', { x: x - bw / 2, y: top, width: bw, height: hb, rx: 5, fill, stroke: '#4c565f', 'stroke-width': 1.5 });
    const t = el('text', { x, y: top + hb / 2 + 8 * q, 'text-anchor': 'middle', 'font-size': 22 * q, 'font-weight': 700, fill: color });
    t.innerHTML = html;
    return t;
  };
  base(xs[0], 'url(#hot)', sub(`<tspan font-style="italic" font-family="${SERIF}">T</tspan>`, 'H'), '#ffffff');
  halo(base(xs[1], 'url(#hatch)', '단열', '#4a4033'), 5).setAttribute('font-size', 17 * q);
  base(xs[2], 'url(#cold)', sub(`<tspan font-style="italic" font-family="${SERIF}">T</tspan>`, 'L'), '#ffffff');
  // 실린더(단열 벽, 열이 통하는 금속 바닥), 피스톤, 알갱이, 분자. 받침 사이를 옮겨 다니므로 한 묶음(g)으로 그린다.
  const Wc = clamp(0.19 * w, 64, 170), tw = 11 * q, tbp = 9 * q, tp = 13 * q, rs = Wc / (2 * ROW);
  const floorY = top - tbp, wallTop = (below ? ty + 3 * 21 * q : CARD) + 14, Hmax = floorY - wallTop - tp - 2 * 1.75 * rs - 4;
  const cyl = el('g');
  const e = (nm, a) => el(nm, a, cyl);
  const gas = e('rect', { x: -Wc / 2, width: Wc, fill: '#e3edf7' });
  const molLayer = e('g');
  const dots = mols.map(() => el('circle', { r: 3.8 * q, fill: 'url(#mol)' }, molLayer));
  for (const s of [-1, 1]) e('rect', { x: s < 0 ? -Wc / 2 - tw : Wc / 2, y: wallTop, width: tw, height: top - wallTop, fill: 'url(#hatch)', stroke: '#6f6655', 'stroke-width': 1.3 });
  e('rect', { x: -Wc / 2 - tw, y: floorY, width: Wc + 2 * tw, height: tbp, fill: '#5b6670', stroke: '#2f363d', 'stroke-width': 1.2 });
  const piston = e('g');
  el('rect', { x: -Wc / 2, y: 0, width: Wc, height: tp, fill: 'url(#steel)', stroke: '#59636c', 'stroke-width': 1.4 }, piston);
  const pile = el('g', {}, piston);
  // 열 화살표와 과정 이름
  const qArr = bigArrow(k, COLOR.b, { bw: 9 * K, hl: 18 * K, hw: 23 * K });
  const qLab = halo(el('text', { 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.b, 'font-family': SERIF }));
  const stageLab = halo(el('text', { x: w - 14, y: ty, 'text-anchor': 'end', 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.ink }));
  // 작업 물질과 처음 부피
  const info = ['단원자 이상 기체', `${it('n')} = 1.00 mol`, `${sub(it('V'), 'a')} = 0.0100 m³`];
  info.forEach((t, i) => { halo(el('text', { x: w - 14, y: ty + (26 + 21 * i) * q, 'text-anchor': 'end', 'font-size': 15 * q, fill: '#3a4148' })).innerHTML = t; });
  S = { el, K, q, w, xs, top, hb, Wc, floorY, Hmax, tp, rs, cyl, gas, dots, piston, pile, qArr, qLab, stageLab };
  draw();
});

// p-V 도표(위)와 T-S 도표(아래). 축이 매개변수에 따라 달라서 slider를 바꾸면 다시 짓는다.
stage($('graphs'), k => { G = { k }; buildGraph(); });
function buildGraph() {
  if (!G) return;
  const Gk = G.k;
  G.root?.remove();
  const root = Gk.el('g'), k = { ...Gk, el: (nm, a = {}, p = root) => Gk.el(nm, a, p) }, { el, w, h } = k;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.35), qg = Math.sqrt(Kg), c = C(), gap = 22 * Kg, h1 = (h - gap) * 0.58;
  const pa = n * R * c.TH / Va / 1000;
  const ax = G.fix ?? { pv: [up(1.05 * c.Vc), up(1.1 * pa)], ts: [up(1.3 * c.QH / c.TH), up(1.12 * c.TH)] };   // 끄는 동안에는 축을 그대로 둔다
  const PV = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [0, ax.pv[0]], yr: [0, ax.pv[1]], K: Kg,
    xname: `${it('V')} (m³)`, yname: `${it('p')} (kPa)` });
  const TS = plotFrame(k, { x: 0, y: h1 + gap, w, h: h - h1 - gap, xr: [0, ax.ts[0]], yr: [0, ax.ts[1]], K: Kg,
    xname: `${it('S')} − ${sub(it('S'), 'a')} (J/K)`, yname: `${it('T')} (K)` });
  const leg = (P, i, m = 80) => Array.from({ length: m + 1 }, (_, j) => { const s = cycleAt(c, i, j / m); return [P.gx(P === PV ? s.V : s.S), P.gy(P === PV ? s.p / 1000 : s.T)]; });
  const str = a => a.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const LC = [COLOR.b, COLOR.ink, COLOR.a, COLOR.ink];   // ab 열 들어옴(주황), cd 열 나감(파랑), 단열(검정)
  // p-V. 둘러싼 넓이 W, 등온선 연장(점선), 네 과정, 방향 표시
  const loop = [0, 1, 2, 3].flatMap(i => leg(PV, i));
  el('polygon', { points: str(loop), fill: COLOR.b, 'fill-opacity': 0.16 }, PV.g);
  for (const [T, V0] of [[c.TH, c.Vb], [c.TL, c.Vc]]) {
    const V1 = ax.pv[0], pts = Array.from({ length: 41 }, (_, j) => { const V = V0 + (V1 - V0) * j / 40; return [PV.gx(V), PV.gy(n * R * T / V / 1000)]; });
    el('polyline', { points: str(pts), fill: 'none', stroke: '#9a9a9a', 'stroke-width': 1.3, 'stroke-dasharray': '5 4' }, PV.g);
  }
  for (let i = 0; i < 4; i++) {
    const p = leg(PV, i);
    el('polyline', { points: str(p), fill: 'none', stroke: LC[i], 'stroke-width': 3 * qg, 'stroke-linejoin': 'round' }, PV.g);
    arrowHead(el, PV.g, p, LC[i], 10 * qg);
  }
  // W 글자는 V_b와 V_d의 가운데 부피(두 꼭짓점의 화살촉 사이)에서 위아래 경계의 가운데에 둔다. 거기가 20 px보다 얇으면 가장 두꺼운 곳에 둔다.
  const top = V => PV.gy(V <= c.Vb ? n * R * c.TH / V / 1000 : cycleAt(c, 1, (V - c.Vb) / (c.Vc - c.Vb)).p / 1000);
  const bot = V => PV.gy(V <= c.Vd ? cycleAt(c, 3, (c.Vd - V) / (c.Vd - c.Va)).p / 1000 : n * R * c.TL / V / 1000);
  let mid = [0, 0], thick = -1;
  const Vw = (c.Vb + c.Vd) / 2;
  if (bot(Vw) - top(Vw) >= 20) mid = [PV.gx(Vw), (top(Vw) + bot(Vw)) / 2];
  else for (let j = 1; j < 60; j++) { const V = c.Va + (c.Vc - c.Va) * j / 60, d = bot(V) - top(V); if (d > thick) { thick = d; mid = [PV.gx(V), (top(V) + bot(V)) / 2]; } }
  // 순환이 너무 얇아 W가 안에 들지 않으면(가장 두꺼운 곳도 16 px 아래) 아래 경계 밑이나 위 경계 위에 단다.
  const Wt = halo(sym(el, 'W', { 'font-size': 22 * Kg, 'font-weight': 700, fill: COLOR.b }));
  // 글자가 다른 글자와 겹치면 차례로 다른 자리를 써 본다(맨 아래 place). 자리는 [x, y, text-anchor]이다.
  const Wout = [[PV.gx(Vw), bot(Vw) + 24 * Kg, 'middle'], [PV.gx(Vw) + 14 * Kg, top(Vw) - 10 * Kg, 'start']];
  // 안쪽 후보는 정한 자리 다음에 두께 24 px 넘는 곳을 정한 자리에서 가까운 차례로 둔다.
  const inner = Array.from({ length: 59 }, (_, j) => { const V = c.Va + (c.Vc - c.Va) * (j + 1) / 60; return [bot(V) - top(V), PV.gx(V), (top(V) + bot(V)) / 2 + 7 * Kg]; })
    .filter(([d]) => d >= 24 * Kg).sort((A, B) => Math.abs(A[1] - mid[0]) - Math.abs(B[1] - mid[0])).map(([, x, y]) => [x, y, 'middle']);
  const movable = [{ t: Wt, alts: thick >= 0 && thick < 16 ? Wout : [[mid[0], mid[1] + 7 * Kg, 'middle'], ...inner, ...Wout] }];
  // 등온선 이름. T_H는 ab 가운데 오른쪽 위, T_L은 cd 가운데 아래에 단다.
  const VH = (c.Va + c.Vb) / 2, VL = (c.Vc + c.Vd) / 2;
  // 겹치면 T_H는 선 아래 왼쪽이나 b 바깥 오른쪽으로, T_L은 선 밑 다른 자리, 선 위, d 바깥 왼쪽 차례로 옮긴다.
  const iso = (T, V, col, txt, alts) => { const t = halo(el('text', { 'font-size': 17 * Kg, fill: col })); t.innerHTML = sub(it('T'), txt); movable.push({ t, alts }); };
  const xH = PV.gx(VH), yH = PV.gy(n * R * c.TH / VH / 1000), xL = PV.gx(VL), yL = PV.gy(n * R * c.TL / VL / 1000);
  iso(c.TH, VH, COLOR.b, 'H', [[xH + 12 * Kg, yH - 6 * Kg, 'start'], [xH - 8 * Kg, yH + 22 * Kg, 'end'], [PV.gx(c.Vb) + 22 * Kg, PV.gy(n * R * c.TH / c.Vb / 1000) + 18 * Kg, 'start']]);
  const belowL = [0.5, 0.35, 0.65, 0.2, 0.8].map(f => { const V = c.Vd + (c.Vc - c.Vd) * f; return [PV.gx(V), PV.gy(n * R * c.TL / V / 1000) + 22 * Kg, 'middle']; });   // 눈금 숫자를 피해 선 밑을 따라 옮겨 본다
  iso(c.TL, VL, COLOR.a, 'L', [...belowL, [xL + 6 * Kg, yL - 10 * Kg, 'start'], [PV.gx(c.Vd) - 14 * Kg, PV.gy(n * R * c.TL / c.Vd / 1000) + 20 * Kg, 'end']]);
  PV.frame();
  // T-S. 직사각형 abcd
  for (let i = 0; i < 4; i++) {
    const p = leg(TS, i, 20);
    el('polyline', { points: str(p), fill: 'none', stroke: LC[i], 'stroke-width': 3 * qg }, TS.g);
    arrowHead(el, TS.g, p, LC[i], 10 * qg);
  }
  for (const [T, txt, col, dy] of [[c.TH, 'H', COLOR.b, -3], [c.TL, 'L', COLOR.a, 17]]) halo(el('text', { x: TS.gx(c.QH / c.TH) + 12 * qg, y: TS.gy(T) + dy * Kg, 'font-size': 17 * Kg, fill: col })).innerHTML = sub(it('T'), txt);
  TS.frame();
  // 꼭짓점 이름과 끄는 손잡이(a, b, c)
  const corner = (P, i) => leg(P, i, 1)[0];
  const off = { a: [-14, -8], b: [10, -10], c: [6, -12], d: [-14, 18] };
  ['a', 'b', 'c', 'd'].forEach((nm, i) => {
    for (const P of [PV, TS]) {
      const [x, y] = corner(P, i), o = P === TS ? { a: [10, -9], b: [-10, -9], c: [-10, 21], d: [10, 21] }[nm] : off[nm];
      const t = halo(sym(el, nm, { x: x + o[0] * qg, y: y + o[1] * qg, 'font-size': 19 * Kg, fill: COLOR.ink, 'text-anchor': 'middle' }));
      // T-S 도표의 a는 세로축 이름 T (K) 바로 밑에 올 수 있어 겹치면 선 아래(직사각형 안)로 내리고, 직사각형이 낮아 d와 닿으면 꼭짓점 왼쪽 위(세로축 숫자 사이)나 선 위 오른쪽으로 민다.
      if (P === TS && nm === 'a') movable.push({ t, alts: [[x + o[0] * qg, y + o[1] * qg, 'middle'], [x + 10 * qg, y + 21 * qg, 'middle'], [x - 14 * qg, y - 7 * qg, 'end'], [x + 62 * qg, y - 9 * qg, 'start']] });
    }
  });
  place(root, movable, ['a', 'b', 'c'].map((nm, i) => { const [x, y] = corner(PV, i); return { x: x - 9 * qg, y: y - 9 * qg, width: 18 * qg, height: 18 * qg }; }));   // 꼭짓점 손잡이도 피한다
  const grips = { a: ['TH', 0], b: ['Vb', 1], c: ['TL', 2] };
  for (const [nm, [id, i]] of Object.entries(grips)) {
    const [x, y] = corner(PV, i);
    const g = el('circle', { cx: x, cy: y, r: 7 * qg, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5, style: 'cursor: move' });
    // 끄는 손에 가장 가까운 꼭짓점이 되는 slider 값을 고른다(축은 끄는 동안 그대로).
    drag.graphs(g, (X, Y) => {
      const s = $(id), lo = Number(s.min), hi = Number(s.max), st = Number(s.step), base = { n, Va, Vb: Number($('Vb').value), TH: Number($('TH').value), TL: Number($('TL').value) };
      let best = Number(s.value), bd = Infinity;
      for (let v = lo; v <= hi + 1e-9; v += st) {
        const cc = carnot({ ...base, [id]: v }), s2 = cycleAt(cc, i, 0), d = Math.hypot(PV.gx(s2.V) - X, PV.gy(s2.p / 1000) - Y);
        if (d < bd) { bd = d; best = v; }
      }
      if (!G.fix) G.fix = ax;
      setSlider(s, best);
    });
  }
  // 상태 점은 끌지 않으므로 포인터를 받지 않는다(τ = 0에서 점 a의 손잡이를 덮지 않게).
  const dots = [PV, TS].map(() => el('circle', { r: 7.5 * qg, fill: COLOR.c, stroke: '#ffffff', 'stroke-width': 2.5, 'pointer-events': 'none' }));
  Object.assign(G, { root, PV, TS, dots, c });
  draw();
}
// 옮길 수 있는 글자마다 자리 후보를 차례로 놓아 보아 다른 글자(눈금 숫자, 축 이름, 꼭짓점 이름)와 겹치지 않는 첫 자리에 둔다.
// 모두 겹치면 겹친 넓이가 가장 작은 자리에 둔다.
function place(root, movable, extra = []) {
  const texts = [...root.querySelectorAll('text')];
  // 두 글자 상자가 작은 쪽 넓이의 12% 넘게 겹치면 겹친 것으로 본다(손잡이 같은 다른 상자는 조금만 닿아도).
  const hit = t => { const a = t.getBBox(); let s = 0; for (const o of [...texts, ...extra]) { if (o === t) continue; const b = o.getBBox?.() ?? o, w = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x), h = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y); if (w > 2 && h > 2 && (w * h > 0.12 * Math.min(a.width * a.height, b.width * b.height) || !o.getBBox)) s += w * h; } return s; };
  for (const { t, alts } of movable) {
    let best = null, bs = Infinity;
    for (const [x, y, anchor] of alts) {
      t.setAttribute('x', x); t.setAttribute('y', y); t.setAttribute('text-anchor', anchor);
      const s = hit(t);
      if (s < bs) { bs = s; best = [x, y, anchor]; }
      if (s === 0) break;
    }
    t.setAttribute('x', best[0]); t.setAttribute('y', best[1]); t.setAttribute('text-anchor', best[2]);
  }
}
// 꺾은선 p의 가운데에 진행 방향 화살촉을 단다.
function arrowHead(el, g, p, color, s) {
  const m = Math.floor(p.length / 2), [x1, y1] = p[m - 1], [x2, y2] = p[m + 1], L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
  const [x, y] = p[m];
  el('polygon', { points: `${x + ux * s},${y + uy * s} ${x - ux * s * 0.6 - uy * s * 0.7},${y - uy * s * 0.6 + ux * s * 0.7} ${x - ux * s * 0.6 + uy * s * 0.7},${y - uy * s * 0.6 - ux * s * 0.7}`, fill: color }, g);
}

function draw() {
  if (!S || !G?.PV) return;
  const c = C(), ph = phase(), st = cycleAt(c, ph.leg, ph.u), K = S.K, q = S.q;
  // 실린더 위치(받침 사이를 옮기는 동안은 부드럽게), 피스톤 높이는 부피에 비례(V_c가 Hmax)
  const sm = ph.slide * ph.slide * (3 - 2 * ph.slide), x = S.xs[PREV[ph.leg]] + (S.xs[BASE[ph.leg]] - S.xs[PREV[ph.leg]]) * sm;
  S.cyl.setAttribute('transform', `translate(${x.toFixed(1)},0)`);
  const yb = S.floorY - S.Hmax * st.V / c.Vc;
  S.gas.setAttribute('y', yb.toFixed(1)); S.gas.setAttribute('height', (S.floorY - yb).toFixed(1));
  S.gas.setAttribute('fill', tColor(st.T, c.TL, c.TH)); S.gas.setAttribute('fill-opacity', 0.35);
  S.piston.setAttribute('transform', `translate(0,${(yb - S.tp).toFixed(1)})`);
  S.pile.replaceChildren();
  const N = Math.round(FULL * st.p / (n * R * c.TH / Va)), rs = S.rs;
  for (let i = 0, cnt = 0; cnt < N; i++) {   // 홀수 줄은 하나 적게 엇갈려 쌓는다
    const row = Math.floor(i / ROW), col = i % ROW, odd = row % 2;
    if (odd && col === ROW - 1) continue;
    S.el('circle', { cx: -S.Wc / 2 + rs + 2 * rs * col + odd * rs, cy: -rs - row * 1.75 * rs, r: rs * 0.92, fill: 'url(#lead)', stroke: '#3e444a', 'stroke-width': 0.6 }, S.pile);
    cnt++;
  }
  const H = S.floorY - yb, r = 3.8 * q;
  mols.forEach((m, i) => { S.dots[i].setAttribute('cx', (-S.Wc / 2 + r + m.x * (S.Wc - 2 * r)).toFixed(1)); S.dots[i].setAttribute('cy', (S.floorY - r - m.y * Math.max(0, H - 2 * r)).toFixed(1)); });
  // 열 화살표. ab에서 고온 저장체 → 기체, cd에서 기체 → 저온 저장체.
  const heat = ph.slide >= 1 && (ph.leg === 0 || ph.leg === 2);
  S.qArr.g.style.display = S.qLab.style.display = heat ? '' : 'none';
  if (heat) {
    const y1 = S.top + 0.22 * S.hb, y2 = S.floorY - Math.min(46 * q, 0.6 * H), right = x < S.w / 2;
    if (ph.leg === 0) S.qArr.set(x, y1, x, y2); else S.qArr.set(x, y2, x, y1);
    S.qLab.setAttribute('x', (x + (right ? 1 : -1) * (S.Wc / 2 + 18 * q)).toFixed(1)); S.qLab.setAttribute('y', (S.top - 8 * q).toFixed(1));
    S.qLab.setAttribute('text-anchor', right ? 'start' : 'end');
    S.qLab.innerHTML = `|${sub('<tspan font-style="italic">Q</tspan>', ph.leg === 0 ? 'H' : 'L')}|`;
  }
  S.stageLab.innerHTML = `${it(NAMES[ph.leg][0])} ${NAMES[ph.leg][1]}`;
  // 도표 위 상태 점
  G.dots[0].setAttribute('cx', G.PV.gx(st.V).toFixed(1)); G.dots[0].setAttribute('cy', G.PV.gy(st.p / 1000).toFixed(1));
  G.dots[1].setAttribute('cx', G.TS.gx(st.S).toFixed(1)); G.dots[1].setAttribute('cy', G.TS.gy(st.T).toFixed(1));
  readouts(c);
}
// 읽기 카드와 slider 값
function readouts(c) {
  $('eval').innerHTML = tex(`\\textcolor{#840025}{\\varepsilon_C = ${fmt(c.eps, 3)}}`);
  $('qval').innerHTML = tex(`|Q_H| = ${fmt(c.QH, 0)}\\ \\mathrm{J}`);
  $('wval').innerHTML = tex(`W = |Q_H| - |Q_L| = ${fmt(c.W, 0)}\\ \\mathrm{J}`);
  $('THval').innerHTML = tex(`${$('TH').value}\\ \\mathrm{K}`);
  $('TLval').innerHTML = tex(`${$('TL').value}\\ \\mathrm{K}`);
  $('Vbval').innerHTML = tex(`${Number($('Vb').value).toFixed(3)}\\ \\mathrm{m^3}`);
}

// 분자. 화면 속력은 실린더 높이 비례 기준의 √(T/T_H)배.
function moveMols(dt) {
  const c = C(), st = cycleAt(c, phase().leg, phase().u), H = Math.max(10, S.Hmax * st.V / c.Vc), v = 0.9 * S.Hmax * Math.sqrt(st.T / c.TH);
  for (const m of mols) {
    m.x += Math.cos(m.a) * m.s * v * dt / S.Wc; m.y += Math.sin(m.a) * m.s * v * dt / H;
    if (m.x < 0 || m.x > 1) { m.x = clamp(m.x < 0 ? -m.x : 2 - m.x, 0, 1); m.a = Math.PI - m.a; }
    if (m.y < 0 || m.y > 1) { m.y = clamp(m.y < 0 ? -m.y : 2 - m.y, 0, 1); m.a = -m.a; }
  }
}
// slider를 바꾸면 도표를 다시 짓는다. 꼭짓점을 끄는 동안에는 축을 그대로 두고, 놓으면 새 값에 맞는 축으로 다시 짓는다.
$('graphs').addEventListener('pointerup', () => { if (G?.fix) { G.fix = null; buildGraph(); } });
clock({
  step(dt) { dt = Math.max(0, dt); tau += dt; if (S) moveMols(dt); draw(); return true; },   // 첫 프레임의 dt가 조금 음수일 수 있다
  reset() { tau = 0; mols.splice(0, mols.length, ...seedMols()); draw(); },
});
for (const id of ['TH', 'TL', 'Vb']) $(id).addEventListener('input', buildGraph);
draw();
