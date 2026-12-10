// 40장 "X선 스펙트럼" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "차단 파장은 관 전압만 정하고(λ_min = hc/eV, 40.6.1) 봉우리 자리는 표적만 정한다."
// 왼쪽 X선관에서 전압 V로 가속된 전자(운동 에너지 K_0 = eV)가 표적을 때린다. 전자 하나하나가 광자 하나를 낸다(atoms.js xPhoton).
// 제동 복사 광자의 에너지는 0부터 K_0 사이 어느 값이든 되고, K_0가 K 껍질 전자를 떼는 에너지 E_K보다 크면 가끔 K_α, K_β 광자가 나온다.
// X선은 슬릿을 지나 플루오린화 리튬(LiF) 결정에 각 θ로 들어가고 1차 브래그 반사 λ = 2d sin θ를 만족하는 광자만 2θ 방향으로 반사된다.
// 그 방향 팔 끝의 계수기가 θ ± 0.1° 안에 든 광자를 센다. "자동 훑기"를 켜고 재생하면 θ를 0.2°씩 올리며 0.3 s(화면 시간 × 배속)씩 세어
// 위 그래프에 (λ, 계수율) 점을 찍는다. 관 전압이나 표적을 바꾸면 지금 스펙트럼은 회색으로 남고(앞선 셋까지) 새로 센다.
// "기록"은 연속 기록이다. 켜 두고 주황 커서를 스펙트럼이 시작하는 자리로 끌면 0.4 s마다 아래 그래프에 (1/V, λ_min) 점을 찍는다
// (같은 V의 점은 새 값으로 바꾼다). "식 (40.6.1)"을 켜면
// 위 그래프에 hc/K_0 자리 선을, 아래 그래프에 기울기 hc/e = 1240 pm·kV 직선을 겹친다. 기록 점이 둘 이상이면 원점을 지나는 직선의 기울기를 적는다.
// 계수기 팔 끝을 끌어도 θ가 바뀐다. ↺는 관 전압, 표적, 커서, 체크를 처음 값으로 돌리고 스펙트럼과 기록을 지운다.
// 커서는 지금 스펙트럼이 차단 파장 너머까지 훑어졌고 커서가 차단 파장에서 2 pm 안에 있을 때만 이름을 주황으로 보이고 기록을 받는다.
// 그 밖에서는 이름을 회색 "맞추기 전"으로 두고 기록하지 않는다. 앞 스펙트럼은 40점 넘게 훑은 것만 회색으로 남긴다.
// 범례가 세로축 이름에 닿으면 그래프 칸 안 오른쪽 위에 줄을 바꿔 적는다.
import { lambdaMin, TARGETS, braggLambda, xPhoton, rng, H, C, EV } from './atoms.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { paints, dragger, setSlider, plotFrame, it, sb, halo, clamp, sig, wavePath } from './scenery.js';

const XMAX = 200, DW = 0.3, DTH = 0.1, PH = 60000, TH0 = 2, TH1 = 30;   // 파장 축 끝(pm), 한 각에서 세는 시간(s), 계수기 반폭(°), 1초에 나오는 광자 수
const HCE = H * C / EV * 1e9;   // hc/e (pm·kV)
const RED = COLOR.c, ORANGE = COLOR.b, BLUE = COLOR.a, INK = COLOR.ink;
const $ = id => document.getElementById(id);
const V = () => Number($('V').value), th = () => Number($('th').value), tg = () => TARGETS[$('target').value];
const lm = () => lambdaMin(V()) * 1e12;   // pm (K_0 = eV이므로 K_0를 keV로 쓰면 V를 kV로 쓴 값과 같다)
const drag = { scene: dragger($('scene')), graphs: dragger($('graphs')) };
const TOLC = 2;   // 커서 맞춤 허용 오차(pm)
// 커서가 차단 파장에 맞았는가. 아니면 그 까닭 글. 스펙트럼이 차단 파장 앞뒤를 모두 훑었고 그 너머에서 센 광자가 있어야 한다
function why() {
  const ps = [...data.values()], l = lambdaMin(V()) * 1e12;
  if (!ps.some(p => p.lam < l - 1) || !ps.some(p => p.lam > l + 3 && p.rate > 0)) return '차단 파장 너머까지 훑으면 기록';
  if (Math.abs(cursor - l) > TOLC) return '커서를 스펙트럼 시작에 맞추면 기록';
  return '';
}
let S = null, G = null, rand = rng(40), data = new Map(), old = [], rec = [], cnt = 0, tdw = 0, carry = 0, cursor = 60, els = [], xs = [], hits = [], eacc = 0, time = 0;

const key = () => th().toFixed(1);
function newScan() {   // 지금 스펙트럼을 회색으로 남기고 새로 센다
  if (data.size >= 40) { old.unshift({ name: `${data.V} kV ${data.sym}`, pts: [...data.values()].sort((a, b) => a.lam - b.lam) }); old = old.slice(0, 3); }
  data = new Map(); data.V = V(); data.sym = tg().sym; cnt = 0; tdw = 0;
  $('th').value = TH0; $('scan').checked = true;   // 처음 각부터 다시 훑는다
}
data.V = V(); data.sym = tg().sym;

// 읽기 칸을 가장 긴 글로 채운 뒤 장면을 짓는다.
$('kval').innerHTML = tex('K_0 = eV = 00.0\\ \\mathrm{keV}');
$('lval').innerHTML = `계수기 ${tex('\\lambda = 2d\\sin\\theta = 000\\ \\mathrm{pm}')}`;
$('cval').innerHTML = `계수율 ${tex('0000\\ \\mathrm{/s}')}`;
stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.8 * w) / 330, 0.85, 1.5), q = Math.sqrt(K), fs = 15 * q;
  paints(el, `<radialGradient id="tubeglass40" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="#ffffff" stop-opacity="0.85"/><stop offset="1" stop-color="#bcd3e0" stop-opacity="0.75"/></radialGradient>
    <linearGradient id="cu40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e7a47a"/><stop offset="1" stop-color="#9c5634"/></linearGradient>
    <linearGradient id="mo40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3c7cc"/><stop offset="1" stop-color="#6d737a"/></linearGradient>
    <linearGradient id="ag40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2f4f6"/><stop offset="1" stop-color="#a4abb2"/></linearGradient>
    <linearGradient id="lif40" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f8fb"/><stop offset="1" stop-color="#b9c9d6"/></linearGradient>
    <linearGradient id="gm40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9ced3"/><stop offset="0.5" stop-color="#f2f4f6"/><stop offset="1" stop-color="#8a949e"/></linearGradient>
    <linearGradient id="lcd40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg40)' });
  // 빔 높이 yb, 결정 중심 (xc, yb), 계수기 팔 길이 R
  const yb = 0.7 * h, xc = 0.44 * w, R = Math.min(w - xc - 46 * q, (yb - 34 * q) / Math.sin(Math.PI / 3));
  // X선관(왼쪽). 음극 cx0, 표적 면 cx1
  const th_ = 62 * q, tx0 = 30 * q, tx1 = xc - 120 * q, cx0 = tx0 + 34 * q, cx1 = tx1 - 40 * q;
  el('rect', { x: tx0, y: yb - th_ / 2, width: tx1 - tx0, height: th_, rx: th_ / 2, fill: 'url(#tubeglass40)', stroke: '#7d93a3', 'stroke-width': 2 });
  el('path', { d: `M${cx0 - 14 * q},${yb - 18 * q} H${cx0} V${yb - 6 * q} M${cx0 - 14 * q},${yb + 18 * q} H${cx0} V${yb + 6 * q}`, fill: 'none', stroke: '#4f5861', 'stroke-width': 3.5 * q });
  el('path', { d: `M${cx0 - 16 * q},${yb} ` + Array.from({ length: 5 }, (_, i) => `l${2 * q},${(i % 2 ? 7 : -7) * q}`).join(' '), fill: 'none', stroke: '#ff9a3c', 'stroke-width': 2.2 });
  el('circle', { cx: cx0 - 10 * q, cy: yb, r: 13 * q, fill: 'url(#glow40)', opacity: 0.6 });
  const anode = el('path', { d: `M${cx1},${yb - 16 * q} L${tx1 - 6 * q},${yb - 22 * q} L${tx1 - 6 * q},${yb + 22 * q} L${cx1 + 10 * q},${yb + 16 * q} Z`, stroke: '#3b2a1e', 'stroke-width': 1.4 });
  el('rect', { x: tx1 - 4 * q, y: yb - 8 * q, width: 6 * q, height: 16 * q, fill: '#d8ecf4', stroke: '#4f7f93' });   // 창
  const tlab = halo(el('text', { x: (cx0 + cx1) / 2, y: yb - th_ / 2 - 9 * q, 'text-anchor': 'middle', 'font-size': fs }));
  // 고전압 전원(관 아래)
  const py = Math.min(h - 26 * q, yb + th_ / 2 + 50 * q), pw = tx1 - tx0 - 8 * q, px = tx0 + 4 * q;
  el('path', { d: `M${tx0},${yb} H${tx0 - 12 * q} V${py} H${px}`, fill: 'none', stroke: INK, 'stroke-width': 2 });
  el('path', { d: `M${tx1 - 6 * q},${yb + 22 * q} V${py} H${px + pw}`, fill: 'none', stroke: INK, 'stroke-width': 2 });
  el('rect', { x: px, y: py - 20 * q, width: pw, height: 40 * q, rx: 6 * q, fill: 'url(#steelv40)', stroke: '#4f5861', 'stroke-width': 1.5 });
  const vlab = el('text', { x: px + pw / 2, y: py + 6 * q, 'text-anchor': 'middle', 'font-size': fs });
  // 슬릿 두 장(관과 결정 사이)
  for (const x of [tx1 + 26 * q, xc - 60 * q]) {
    el('rect', { x: x - 3 * q, y: yb - 30 * q, width: 6 * q, height: 26 * q, fill: '#5b636b' });
    el('rect', { x: x - 3 * q, y: yb + 4 * q, width: 6 * q, height: 26 * q, fill: '#5b636b' });
  }
  // 곧게 지나간 빔을 막는 납 블록(오른쪽 끝)
  el('rect', { x: w - 22 * q, y: yb - 16 * q, width: 14 * q, height: 32 * q, fill: '#6b7178', stroke: '#3b4047' });
  // 회전대와 결정
  el('circle', { cx: xc, cy: yb, r: 46 * q, fill: '#dfe4e9', stroke: '#8a949e', 'stroke-width': 1.5 });
  for (let a = 0; a < 360; a += 10) {
    const r1 = 46 * q, r0 = a % 30 ? 41 * q : 37 * q, c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    el('line', { x1: xc + r0 * c, y1: yb - r0 * s, x2: xc + r1 * c, y2: yb - r1 * s, stroke: '#6b7480', 'stroke-width': 1 });
  }
  const beamIn = el('line', { x1: tx1, y1: yb, x2: xc, y2: yb, stroke: ORANGE, 'stroke-width': 5 * q, 'stroke-opacity': 0.22 });
  el('line', { x1: xc, y1: yb, x2: w - 22 * q, y2: yb, stroke: ORANGE, 'stroke-width': 5 * q, 'stroke-opacity': 0.12 });
  const crystal = el('g');
  el('rect', { x: -32 * q, y: 0, width: 64 * q, height: 16 * q, fill: 'url(#lif40)', stroke: '#4f5f6d', 'stroke-width': 1.3 }, crystal);
  for (let i = 1; i < 4; i++) el('line', { x1: -32 * q, x2: 32 * q, y1: 4 * i * q, y2: 4 * i * q, stroke: '#9fb3c3', 'stroke-width': 0.8 }, crystal);
  el('text', { x: 0, y: 12 * q, 'text-anchor': 'middle', 'font-size': 10 * q, fill: '#2b3a46' }, crystal).textContent = 'LiF';
  // 계수기 팔(결정 중심에서 2θ 방향), 끝의 가이거 계수관, 그 앞 슬릿
  const arm = el('g');
  el('rect', { x: 0, y: -4 * q, width: R, height: 8 * q, fill: '#9aa3ab', stroke: '#5b636b', 'stroke-width': 1 }, arm);
  el('rect', { x: R - 70 * q, y: -11 * q, width: 70 * q, height: 22 * q, rx: 6 * q, fill: 'url(#gm40)', stroke: '#4f5861', 'stroke-width': 1.3 }, arm);
  el('rect', { x: R - 76 * q, y: -13 * q, width: 6 * q, height: 26 * q, fill: '#5b636b' }, arm);
  const grip = el('circle', { cx: R - 30 * q, cy: 0, r: 13 * q, fill: '#ffffff', 'fill-opacity': 0.25, stroke: ORANGE, 'stroke-width': 3, style: 'cursor: grab' }, arm);
  const beamOut = el('line', { x1: xc, y1: yb, stroke: ORANGE, 'stroke-width': 5 * q, 'stroke-opacity': 0.22 });
  const arcG = el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.2 });
  const thLab = halo(el('text', { 'font-size': 17 * q, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' }), 3);
  thLab.textContent = '2θ';
  drag.scene(grip, (X, Y) => setSlider($('th'), Math.atan2(yb - Y, X - xc) * 90 / Math.PI));
  // 계수기 화면(오른쪽 아래)
  const lw = 132 * q, lh = 46 * q, lx = w - lw - 14 * q, ly = h - lh - 12 * q;
  el('rect', { x: lx, y: ly, width: lw, height: lh, rx: 6 * q, fill: '#3b4248', stroke: '#22272c', 'stroke-width': 1.3 });
  el('rect', { x: lx + 7 * q, y: ly + 7 * q, width: lw - 14 * q, height: lh - 14 * q, rx: 3, fill: 'url(#lcd40)', stroke: '#22272c' });
  el('text', { x: lx + lw / 2, y: ly - 7 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#333333' }).textContent = '계수기';
  const lcd = el('text', { x: lx + lw - 14 * q, y: ly + lh / 2 + 6 * q, 'text-anchor': 'end', 'font-size': 16 * q, 'font-family': 'Menlo, Consolas, monospace', fill: '#1a1a1a' });
  const parts = el('g');
  S = { el, q, fs, w, h, yb, xc, R, cx0, cx1, tx1, anode, tlab, vlab, crystal, arm, beamOut, arcG, thLab, lcd, parts };
  build(); draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.3), h1 = Math.round(0.58 * h);
  G = { k, Kg, h1, w, h };
  G.root = el('g');
  buildGraph();
});

// 위 칸은 세로축 끝이 계수율에 따라 바뀌어 다시 짓는다.
function buildGraph() {
  if (!G) return;
  const { k, Kg, h1, w, h } = G, root = G.root;
  root.replaceChildren();
  const kk = { ...k, el: (n, a = {}, p = root) => k.el(n, a, p) }, el = kk.el;
  const all = [...data.values(), ...old.flatMap(o => o.pts)].map(p => p.rate);
  const st = [50, 100, 200, 500, 1000, 2000, 5000, 10000], ymax = st.find(v => v >= 1.1 * Math.max(0, ...all)) ?? 20000;
  const P = plotFrame(kk, { x: 0, y: 0, w, h: h1, xr: [0, XMAX], yr: [0, ymax], K: Kg, xticks: [0, 40, 80, 120, 160, 200],
    xname: `${it('λ')} (pm)`, yname: '계수율 (/s)' });
  const win = el('rect', { y: P.T, height: P.B - P.T, fill: '#F0E442', 'fill-opacity': 0.45, stroke: 'none' }, P.g);
  const oldG = el('g', {}, P.g), line = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 1.6 }, P.g), pts = el('g', {}, P.g);
  const ref = el('line', { y1: P.T, y2: P.B, stroke: RED, 'stroke-width': 2.2, 'stroke-dasharray': '6 4' }, P.g);
  const cur = el('line', { y1: P.T, y2: P.B, stroke: ORANGE, 'stroke-width': 2.5, style: 'cursor: ew-resize' }, P.g);
  P.frame();
  const cgrip = el('circle', { cy: P.B - 14 * Kg, r: 9 * Kg, fill: '#ffffff', stroke: ORANGE, 'stroke-width': 3, style: 'cursor: ew-resize' });
  const clab = halo(el('text', { y: P.T + 20 * Kg, 'font-size': 15 * Kg, fill: ORANGE }), 4);
  const set = X => { cursor = Math.round(clamp(P.vx(X), 1, XMAX) * 2) / 2; draw(); };
  drag.graphs(cgrip, set); drag.graphs(cur, set);
  const lg = el('g');
  G.ynameR = P.L + 6.2 * 16 * Kg;   // 세로축 이름 "계수율 (/s)"의 오른쪽 끝(대략)
  const Q = plotFrame(kk, { x: 0, y: h1 + 6, w, h: h - h1 - 6, xr: [0, 0.1], yr: [0, 140], K: Kg, xticks: [0, 0.02, 0.04, 0.06, 0.08, 0.1], yticks: [0, 40, 80, 120],
    xfmt: v => v === 0 ? '0' : v.toFixed(2), xname: `1/${it('V')} (kV<tspan baseline-shift="super" font-size="0.7em">−1</tspan>)`, yname: `${it('λ')}${sb('min')} (pm)` });
  const ref2 = el('line', { stroke: BLUE, 'stroke-width': 2.5 }, Q.g), pts2 = el('g', {}, Q.g);
  Q.frame();
  const slope = halo(el('text', { x: Q.R - 10, y: Q.B - 12, 'text-anchor': 'end', 'font-size': 14 * Kg, fill: INK }), 3);
  Object.assign(G, { P, Q, win, oldG, line, pts, ref, cur, cgrip, clab, lg, ref2, pts2, slope, ymax, el });
  draw();
}

const DASH = ['5 3', '2 3', '9 4'];
const k_set = (n, a) => { for (const [k, v] of Object.entries(a)) n.setAttribute(k, typeof v === 'number' ? v.toFixed(1) : v); };
function legend() {
  const { P, lg, el, Kg } = G, on = $('ref').checked, y = P.T - 0.65 * 16 * Kg - 5;
  lg.replaceChildren();
  const items = [['지금', (x, p) => el('circle', { cx: x, cy: y, r: 3.5, fill: INK }, p)],
    ...old.map((o, i) => [o.name, (x, p) => el('line', { x1: x - 11, x2: x + 11, y1: y, y2: y, stroke: '#8a8a8a', 'stroke-width': 2, 'stroke-dasharray': DASH[i] }, p)]),
    ...(on ? [['식 (40.6.1)', (x, p) => el('line', { x1: x, x2: x, y1: y - 7, y2: y + 7, stroke: RED, 'stroke-width': 2.2, 'stroke-dasharray': '4 3' }, p)]] : [])];
  let x = P.R;
  for (const [txt, mark] of [...items].reverse()) {
    const t = el('text', { x, y: y + 5, 'text-anchor': 'end', 'font-size': 13 * Kg, fill: INK }, lg); t.textContent = txt;
    x -= t.getBBox().width + 8; mark(x - 9, lg); x -= 28;
  }
  if (x + 10 < G.ynameR) {   // 세로축 이름에 닿는다. 칸 안 오른쪽 위에 한 줄에 하나씩
    lg.replaceChildren();
    const bg = el('rect', { fill: '#ffffff', 'fill-opacity': 0.85, stroke: '#cccccc' }, lg);
    let yy = P.T + 18 * Kg, wmax = 0;
    for (const [txt, mark] of items) {
      const t = el('text', { x: P.R - 8, y: yy, 'text-anchor': 'end', 'font-size': 13 * Kg, fill: INK }, lg); t.textContent = txt;
      const bw = t.getBBox().width; wmax = Math.max(wmax, bw);
      const g = el('g', { transform: `translate(0,${(yy - 5 - y).toFixed(1)})` }, lg); mark(P.R - 8 - bw - 17, g);
      yy += 18 * Kg;
    }
    k_set(bg, { x: P.R - wmax - 40, y: P.T + 4, width: wmax + 36, height: yy - P.T - 10 * Kg });
  }
}

function build() {
  if (S) {
    S.anode.setAttribute('fill', `url(#${$('target').value.toLowerCase()}40)`);
    S.tlab.textContent = `${tg().name} 표적`;
    S.vlab.innerHTML = `${it('V')} = ${V()} kV`;
  }
}

function draw() {
  const t = th(), lam = braggLambda(t), rate = tdw > 0.05 ? cnt / tdw : (data.get(key())?.rate ?? 0);
  if (S) {
    const { q, xc, yb, R } = S, a2 = 2 * t * Math.PI / 180;
    S.crystal.setAttribute('transform', `translate(${xc},${yb}) rotate(${(-t).toFixed(2)})`);
    S.arm.setAttribute('transform', `translate(${xc},${yb}) rotate(${(-2 * t).toFixed(2)})`);
    S.beamOut.setAttribute('x2', (xc + (R - 76 * q) * Math.cos(a2)).toFixed(1)); S.beamOut.setAttribute('y2', (yb - (R - 76 * q) * Math.sin(a2)).toFixed(1));
    S.beamOut.setAttribute('stroke-opacity', Math.min(0.5, 0.1 + rate / 2000).toFixed(2));
    const ra = 70 * q;
    S.arcG.setAttribute('d', `M${xc + ra},${yb} A${ra},${ra} 0 0 0 ${(xc + ra * Math.cos(a2)).toFixed(1)},${(yb - ra * Math.sin(a2)).toFixed(1)}`);
    const am = a2 < 0.4 ? a2 + 0.14 : a2 / 2, tr = ra + 14 * q;
    S.thLab.setAttribute('x', (xc + tr * Math.cos(am)).toFixed(1)); S.thLab.setAttribute('y', (yb - tr * Math.sin(am) + 5 * q).toFixed(1));
    S.lcd.textContent = `${Math.round(cnt)}`.padStart(5, ' ');
    // 전자와 X선, 계수기에 든 광자
    S.parts.replaceChildren();
    for (const e of els) S.el('circle', { cx: (S.cx0 + (S.cx1 - S.cx0) * e.s).toFixed(1), cy: (yb + e.dy * (1 - e.s)).toFixed(1), r: 3.8 * q, fill: '#56B4E9', stroke: INK, 'stroke-width': 1 }, S.parts);
    for (const p of xs) {
      const x = S.tx1 + (xc - S.tx1) * p.s;
      S.el('path', { d: wavePath(26 * q, 8 * q, 4 * q, -p.s * 20), transform: `translate(${x.toFixed(1)},${yb})`, fill: 'none', stroke: ORANGE, 'stroke-width': 2 * q, 'stroke-linecap': 'round' }, S.parts);
    }
    for (const p of hits) {
      const d = 40 * q + (R - 120 * q) * p.s;
      S.el('path', { d: wavePath(26 * q, 8 * q, 4 * q, -p.s * 20), transform: `translate(${(xc + d * Math.cos(a2)).toFixed(1)},${(yb - d * Math.sin(a2)).toFixed(1)}) rotate(${(-2 * t).toFixed(2)})`, fill: 'none', stroke: ORANGE, 'stroke-width': 2 * q, 'stroke-linecap': 'round' }, S.parts);
    }
  }
  if (G && G.P) {
    const { P, Q, el } = G, on = $('ref').checked;
    const x1 = P.gx(braggLambda(t - DTH)), x2 = P.gx(braggLambda(t + DTH));
    G.win.setAttribute('x', x1.toFixed(1)); G.win.setAttribute('width', Math.max(2, x2 - x1).toFixed(1));
    G.oldG.replaceChildren();
    old.forEach((o, i) => el('polyline', { points: o.pts.map(p => `${P.gx(p.lam).toFixed(1)},${P.gy(Math.min(p.rate, G.ymax)).toFixed(1)}`).join(' '), fill: 'none', stroke: '#8a8a8a', 'stroke-width': 1.8, 'stroke-dasharray': DASH[i] }, G.oldG));
    const cp = [...data.values()].sort((a, b) => a.lam - b.lam);
    G.line.setAttribute('points', cp.map(p => `${P.gx(p.lam).toFixed(1)},${P.gy(Math.min(p.rate, G.ymax)).toFixed(1)}`).join(' '));
    G.pts.replaceChildren();
    for (const p of cp) el('circle', { cx: P.gx(p.lam).toFixed(1), cy: P.gy(Math.min(p.rate, G.ymax)).toFixed(1), r: 2.6, fill: INK }, G.pts);
    G.ref.style.display = on ? '' : 'none';
    G.ref.setAttribute('x1', P.gx(lm()).toFixed(1)); G.ref.setAttribute('x2', P.gx(lm()).toFixed(1));
    const X = P.gx(cursor);
    for (const a of ['x1', 'x2']) G.cur.setAttribute(a, X.toFixed(1));
    G.cgrip.setAttribute('cx', X.toFixed(1));
    const right = X < P.L + 0.6 * (P.R - P.L);
    G.clab.setAttribute('x', (X + (right ? 8 : -8)).toFixed(1)); G.clab.setAttribute('text-anchor', right ? 'start' : 'end');
    const ok = !why();
    G.clab.setAttribute('fill', ok ? ORANGE : '#8a8a8a');
    G.clab.innerHTML = ok ? `${it('λ')}${sb('min')} = ${sig(cursor, false)} pm` : `${it('λ')} = ${sig(cursor, false)} pm 맞추기 전`;
    legend();
    G.ref2.style.display = on ? '' : 'none';
    G.ref2.setAttribute('x1', Q.gx(0)); G.ref2.setAttribute('y1', Q.gy(0)); G.ref2.setAttribute('x2', Q.gx(0.1)); G.ref2.setAttribute('y2', Q.gy(0.1 * HCE));
    G.pts2.replaceChildren();
    for (const p of rec) el('circle', { cx: Q.gx(1 / p.V).toFixed(1), cy: Q.gy(p.l).toFixed(1), r: 5, fill: INK }, G.pts2);
    const sl = rec.length >= 2 ? rec.reduce((s, p) => s + p.l / p.V, 0) / rec.reduce((s, p) => s + 1 / p.V ** 2, 0) : null;
    G.slope.style.display = sl === null ? 'none' : '';
    if (sl !== null) G.slope.textContent = `기록 점 기울기 ${sig(sl, false)} pm·kV`;
  }
  $('kval').innerHTML = tex(`K_0 = eV = ${sig(V())}\\ \\mathrm{keV}`);
  $('lval').innerHTML = `계수기 ${tex(`\\lambda = 2d\\sin\\theta = ${sig(lam)}\\ \\mathrm{pm}`)}`;
  $('cval').innerHTML = `계수율 ${tex(`${Math.round(rate)}\\ \\mathrm{/s}`)}`;
  $('Vval').innerHTML = tex(`${V()}\\ \\mathrm{kV}`);
  $('thval').innerHTML = tex(`${t.toFixed(1)}^\\circ`);
}

function step(dt) {
  time += dt;
  // 광자를 하나하나 뽑아 계수기 창 [2d sin(θ − 0.1°), 2d sin(θ + 0.1°)]에 든 것만 센다.
  const lo = braggLambda(th() - DTH), hi = braggLambda(th() + DTH);
  carry += PH * dt;
  const n = Math.floor(carry); carry -= n;
  let got = 0;
  for (let i = 0; i < n; i++) { const l = xPhoton(V(), tg(), rand); if (l >= lo && l < hi) got++; }
  cnt += got; tdw += dt;
  if (got) hits.push({ s: 0 });
  if (tdw >= DW) {
    const p = { lam: braggLambda(th()), rate: cnt / tdw };
    data.set(key(), p);
    if (p.rate > 0.92 * G?.ymax) buildGraph();
    cnt = 0; tdw = 0;
    if ($('scan').checked) {
      if (th() + 0.2 > TH1 + 1e-9) $('scan').checked = false;
      else $('th').value = (th() + 0.2).toFixed(1);
    }
  }
  // 그림. 전자는 관을 건너고 X선은 결정으로 간다.
  eacc += 12 * dt;
  while (eacc >= 1) { els.push({ s: 0, dy: (Math.random() - 0.5) * 14 * (S?.q ?? 1) }); eacc -= 1; }
  for (const e of els) { e.s += 1.6 * Math.sqrt(V() / 35) * dt; if (e.s >= 1) { e.gone = true; xs.push({ s: 0 }); } }
  els = els.filter(e => !e.gone);
  for (const p of xs) p.s += 2.2 * dt;
  xs = xs.filter(p => p.s < 1);
  for (const p of hits) p.s += 2.5 * dt;
  hits = hits.filter(p => p.s < 1).slice(-8);
  draw();
  return true;
}

const ck = clock({ step, reset() { $('V').value = 35; $('target').value = 'Mo'; $('ref').checked = false; cursor = 60; build(); data = new Map(); data.V = V(); data.sym = tg().sym; old = []; rec = []; cnt = 0; tdw = 0; els = []; xs = []; hits = []; $('th').value = TH0; $('scan').checked = true; buildGraph(); } });
$('V').addEventListener('input', () => { newScan(); build(); buildGraph(); });
$('target').addEventListener('change', () => { newScan(); build(); buildGraph(); });
$('th').addEventListener('input', () => { cnt = 0; tdw = 0; draw(); });
$('ref').addEventListener('change', draw);
// 기록을 켜 두면 0.4 s마다 (V, 커서 λ_min)를 찍는다. 같은 V, 같은 커서면 건너뛰고 같은 V의 다른 값은 바꾼다.
autoRecord({ clock: ck, every: 0.4, ready: why, take() {
  if (rec.some(p => p.V === V() && p.l === cursor)) return false;
  rec = rec.filter(p => p.V !== V()); rec.push({ V: V(), l: cursor });
  draw(); return true;
} });
build(); draw();
