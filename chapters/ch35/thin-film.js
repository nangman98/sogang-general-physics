// 35장 "얇은 막의 간섭" 시뮬레이션(2026-12-08 고침, 계산 light.js, 기록 그래프 recplot.js).
// 학생이 알아내는 것 하나: 쐐기 막의 이웃한 어두운 줄은 두께가 λ/2n2만큼 다르고 가장 얇은 곳(두께 0)은 늘 어둡다.
// 공기(n1 = n3 = 1.00) 속 두께 L, 굴절률 n2인 막에 빛이 거의 수직으로 들어온다.
// 왼쪽 옆모습은 광선을 비스듬히 벌려 그렸지만 위상은 수직 입사로 센다. 막 속 길(a → b → c)은 경로차 2L로 세고 파장은 λ/n2 (35.4.5)다.
// r1은 앞면 a에서 굴절률이 더 큰 막에 반사되어 위상이 반 파장 바뀌고(마루가 골로), r2는 뒷면 b에서 공기에 반사되어 바뀌지 않는다.
// 두 반사광은 같은 높이에서 같은 거리를 왔으므로 그 높이의 변위 화살표 두 개를 견주면 위상차를 본다(같은 쪽이면 보강, 반대쪽이면 상쇄).
// 오른쪽 정면 모습은 두 반사광을 더한 세기 cos²(π·2L/λ_n2 + π/2) (위상차 2π·2L/λ_n2 + π)를 빛의 색으로 칠한다. 흰빛은 380–780 nm를 이 세기로 걸러 더한 색이다.
// 쐐기 모양이면 정면 모습이 위 0 nm부터 아래 1000 nm까지 두께가 늘고 탐침(흰 점선과 손잡이)을 끌어 옆모습의 두께 L을 고른다.
// 측정: "기록"을 켜 두고 탐침을 어두운 줄에 맞추면 그 두께가 오른쪽 그래프에 찍힌다(연속 기록, 0.4 s마다, 한 줄에 점 하나). 같은 n2, λ의 기록을 얇은 것부터 세어 줄 번호 m = 0, 1, 2, …를 붙이고
// 어두운 두께 2L = mλ/n2 (35.4.7)의 직선 L = mλ/2n2를 겹친다(체크, 처음에는 끔). 탐침이 어두운 줄에서 10 nm 넘게 벗어나 있거나
// 평평한 막이거나 흰빛이면 찍지 않는다. ↺는 시간과 설정을 처음으로 돌리고 기록을 지운다.
import { mediumWavelength, filmRatio, filmReflect, brightWavelengths, darkThickness, meetBrightness } from './light.js';
import { spectral, rgb255, whiteThrough, raster, sym, draggable, sig } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { panel, legend, dot, it, sb, INK } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const L = () => +$('L').value, n2 = () => +$('n2').value, lamN = () => +$('lam').value, white = () => $('light').value === 'white', wedge = () => $('shape').value === 'wedge';
const L_MAX = 1000, TH = 28 * Math.PI / 180, CNM = 300;   // 두께 최대 (nm), 그림의 입사각, 빛의 속력 (nm/fs)
let t = 0, S = null, G = null, recs = [];

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380)), nar = w < 700;
  readout();
  const card = $('scene').parentNode.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect();
  const xw = Math.round((nar ? 0.6 : 0.66) * w), top = (card.height ? card.bottom - sv.top : 100) + 14 * K, yT = Math.round(top + (h - top) * 0.52), sc = Math.min(0.16, (h - yT - 46 * K) / L_MAX);   // px/nm
  const fx0 = xw + (nar ? 16 : 40) * K, fx1 = w - (nar ? 46 : 70) * K, fy0 = 34 * K, fy1 = h - 30 * K;
  el('defs').innerHTML = `
    <linearGradient id="f35-air" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eef9"/><stop offset="1" stop-color="#f7fafd"/></linearGradient>
    <linearGradient id="f35-film" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe3ee"/><stop offset="1" stop-color="#8cc4d8"/></linearGradient>
    <linearGradient id="f35-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6670"/><stop offset="0.5" stop-color="#b4bcc4"/><stop offset="1" stop-color="#4c545d"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: xw, height: h, fill: 'url(#f35-air)' });
  const g = { film: el('g'), beams: el('g'), waves: el('g'), labels: el('g') };
  const wv = { i: el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 2.2 * K }), f: el('path', { fill: 'none', stroke: COLOR.b, 'stroke-width': 2.2 * K }),
    r1: el('path', { fill: 'none', stroke: COLOR.a, 'stroke-width': 2.2 * K }), r2: el('path', { fill: 'none', stroke: COLOR.b, 'stroke-width': 2.2 * K }) };
  const cmp = el('line', { x1: 0, x2: xw, stroke: '#7a7a7a', 'stroke-width': 1.2, 'stroke-dasharray': '6 5' });
  const size = { bw: 5 * K, hl: 11 * K, hw: 13 * K };
  const ar = { r1: bigArrow(k, COLOR.a, size), r2: bigArrow(k, COLOR.b, size) };
  // 정면 모습. 어두운 배경 앞 쇠틀 안의 막
  el('rect', { x: xw, y: 0, width: w - xw, height: h, fill: '#23272c' });
  el('rect', { x: fx0 - 7, y: fy0 - 7, width: fx1 - fx0 + 14, height: fy1 - fy0 + 14, rx: 6, fill: 'url(#f35-steel)', stroke: '#111' });
  const face = raster(k, fx0, fy0, fx1 - fx0, fy1 - fy0, 2);
  const axis = el('g'), mark = el('line', { x1: fx0 - 7, x2: fx1 + 7, stroke: '#ffffff', 'stroke-width': 2, 'stroke-dasharray': '6 4' });
  const grip = el('circle', { cx: fx1 + 7, r: 8 * K, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5 });
  const Yf = v => fy0 + (fy1 - fy0) * v / L_MAX;
  for (let v = 0; v <= L_MAX; v += 250) {
    el('line', { x1: fx1 + 7, y1: Yf(v), x2: fx1 + 14 * K, y2: Yf(v), stroke: '#dfe3e7' }, axis);
    el('text', { x: fx1 + 17 * K, y: Yf(v) + 4.5 * K, 'font-size': 13 * K, fill: '#dfe3e7' }, axis).textContent = String(v);
  }
  el('text', { x: w - 6, y: fy0 - 14 * K, 'text-anchor': 'end', 'font-size': 14 * K, fill: '#dfe3e7' }, axis).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">L</tspan> (nm)';
  draggable($('scene'), grip, k.toSvg, { cursor: 'ns-resize', move(p) {
    if (!wedge()) return;
    const v = Math.max(0, Math.min(L_MAX, Math.round((p.y - fy0) / (fy1 - fy0) * L_MAX / 5) * 5));
    if (v !== L()) { $('L').value = v; update(); }
  } });
  const lab = { n1: sym(el, COLOR.ink, 'n', '1', 18 * K, ' = 1.00'), n2: sym(el, COLOR.ink, 'n', '2', 18 * K, ' = 1.33'), n3: sym(el, COLOR.ink, 'n', '3', 18 * K, ' = 1.00'),
    i: sym(el, COLOR.ink, 'i', '', 19 * K), r1: sym(el, COLOR.a, 'r', '1', 19 * K), r2: sym(el, COLOR.b, 'r', '2', 19 * K),
    a: sym(el, COLOR.ink, 'a', '', 17 * K), b: sym(el, COLOR.ink, 'b', '', 17 * K), c: sym(el, COLOR.ink, 'c', '', 17 * K), L: sym(el, COLOR.ink, 'L', '', 18 * K) };
  for (const key of ['n1', 'n2', 'n3']) lab[key].setAttribute('text-anchor', 'start');
  lab.r1.setAttribute('text-anchor', 'end'); lab.i.setAttribute('text-anchor', 'end'); lab.a.setAttribute('text-anchor', 'end'); lab.r2.setAttribute('text-anchor', 'start'); lab.L.setAttribute('text-anchor', 'end');
  const brk = el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.4 });
  S = { k, el, K, w, h, xw, top, yT, sc, fx0, fx1, fy0, fy1, Yf, g, wv, cmp, ar, face, axis, mark, grip, lab, brk, A: 13 * K };
  update();
});

// 광선 길. a는 앞면 입사점, b는 뒷면 반사점, c는 앞면 출구. 막 속 굴절각은 그림의 입사각과 n2로 정한다.
function geo() {
  const { xw, top, yT, sc } = S, Lp = Math.max(1, L() * sc), tr = Math.asin(Math.sin(TH) / n2());
  const xa = xw * (S.w < 700 ? 0.36 : 0.5), xb = xa + Lp * Math.tan(tr), xc = xa + 2 * Lp * Math.tan(tr), up = yT - top;
  return { Lp, xa, xb, xc, yB: yT + Lp, x0: xa - up * Math.tan(TH), up, len: up / Math.cos(TH) };
}

// 광선 위 사인 곡선. (x1, y1)에서 (x2, y2)까지, 위상 phase(s)는 시작점에서 잰 거리 s(px)의 함수
function waveOn(x1, y1, x2, y2, phase, A = S.A) {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  let d = '';
  for (let s = 0; s <= len + 0.01; s += 1.5) { const e = A * Math.sin(phase(s)); d += `${d ? 'L' : 'M'}${(x1 + ux * s - uy * e).toFixed(1)},${(y1 + uy * s + ux * e).toFixed(1)}`; }
  return d;
}

function sideStatic() {
  const { el, K, xw, h, yT, g, lab, brk } = S, G = geo();
  g.film.replaceChildren(); g.beams.replaceChildren();
  el('rect', { x: 0, y: yT, width: xw, height: G.Lp, fill: 'url(#f35-film)', 'fill-opacity': 0.45 + 0.4 * (n2() - 1) / 1.42 }, g.film);
  el('line', { x1: 0, y1: yT, x2: xw, y2: yT, stroke: '#4f6470', 'stroke-width': 1.5 }, g.film);
  el('line', { x1: 0, y1: G.yB, x2: xw, y2: G.yB, stroke: '#4f6470', 'stroke-width': 1.5 }, g.film);
  // 빛줄기(흰빛이면 파동 없이 이것만)
  const beam = (pts, w) => el('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: white() ? '#ffffff' : '#c9d3dc', 'stroke-opacity': white() ? 0.95 : 0.6, 'stroke-width': w, 'stroke-linejoin': 'round' }, g.beams);
  const tip = [G.xa + G.up * Math.tan(TH), S.top], tip2 = [G.xc + G.up * Math.tan(TH), S.top];
  if (white()) for (const [pts, c] of [[[[G.x0, S.top], [G.xa, yT]], COLOR.ink], [[[G.xa, yT], tip], COLOR.a], [[[G.xa, yT], [G.xb, G.yB], [G.xc, yT], tip2], COLOR.b]]) {
    el('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: c, 'stroke-width': 7 * K, 'stroke-opacity': 0.25, 'stroke-linejoin': 'round' }, g.beams);
    el('polyline', { points: pts.map(p => p.join(',')).join(' '), fill: 'none', stroke: c, 'stroke-width': 2 * K, 'stroke-linejoin': 'round' }, g.beams);
  } else { beam([[G.x0, S.top], [G.xa, yT]], 2 * S.A); beam([[G.xa, yT], tip], 2 * S.A); beam([[G.xa, yT], [G.xb, G.yB], [G.xc, yT], tip2], 2 * S.A); }
  for (const e of Object.values(S.wv)) e.style.display = white() ? 'none' : '';
  for (const e of [S.cmp, S.ar.r1.g, S.ar.r2.g]) e.style.display = white() ? 'none' : '';
  // 이름. 막이 얇으면 n2를 n1 옆으로, a와 c가 붙으면 b, c를 숨긴다
  const set = (e, x, y) => S.k.set(e, { x, y });
  // 좁은 화면(2026-12-18)은 이름이 a 표시, L 표시와 겹치지 않게 값을 빼고 기호만 둔다(n2 값은 slider 옆, 공기 n은 머리 식 옆에 있다).
  const nar = S.w < 700;
  lab.n2.lastChild.textContent = nar ? '' : ` = ${n2().toFixed(2)}`;
  lab.n1.lastChild.textContent = lab.n3.lastChild.textContent = nar ? '' : ' = 1.00';
  set(lab.n1, 12, yT - 10 * K); set(lab.n3, 12, G.yB + 24 * K);
  if (G.Lp >= 26 * K) set(lab.n2, 12, yT + G.Lp / 2 + 6 * K); else set(lab.n2, 12 + (nar ? 30 : 92) * K, yT - 10 * K);
  set(lab.i, G.x0 - 20 * K, S.top + 6 * K);
  set(lab.r1, tip[0] - 22 * K, S.top + 6 * K); set(lab.r2, Math.min(tip2[0] + 22 * K, xw - 22 * K), S.top + 6 * K);
  // 좁으면 a 이름은 n 이름과 겹치지 않게 면 아래 왼쪽에 둔다
  if (nar) set(lab.a, G.xa - 8 * K, yT + 18 * K); else set(lab.a, G.xa - 16 * K, yT - 8 * K);
  set(lab.c, G.xc + 4 * K, yT - 12 * K); set(lab.b, G.xb, G.yB + 20 * K);
  lab.c.style.display = lab.b.style.display = G.xc - G.xa > 22 * K ? '' : 'none';
  const xL = xw - 26 * K;
  brk.setAttribute('d', `M${xL - 5},${yT}h10M${xL},${yT}V${G.yB}M${xL - 5},${G.yB}h10`);
  set(lab.L, xL - 10 * K, Math.max(yT + G.Lp / 2 + 6 * K, yT + 6 * K));
  lab.L.innerHTML = nar ? 'L' : `L<tspan font-style="normal"> = ${sig(L())} nm</tspan>`;
  if (G.Lp < 26 * K) S.k.set(lab.L, { y: G.yB + 24 * K });
}

// 정면 모습. 평평하면 한 색, 쐐기면 행마다 그 두께의 색
function face() {
  const { face: f, Yf, fy0, fy1 } = S, col = spectral(lamN()), H = fy1 - fy0, cache = new Map();
  const color = Lnm => {
    const key = Math.round(Lnm); if (cache.has(key)) return cache.get(key);
    const c = white() ? whiteThrough(l => filmReflect(Lnm, n2(), l)) : rgb255(col, filmReflect(Lnm, n2(), lamN()));
    cache.set(key, c); return c;
  };
  for (let r = 0; r < f.ch; r++) {
    const c = color(wedge() ? (r + 0.5) * f.cell / H * L_MAX : L());
    for (let q = 0; q < f.cw; q++) { const i = 4 * (r * f.cw + q); f.data[i] = c[0]; f.data[i + 1] = c[1]; f.data[i + 2] = c[2]; f.data[i + 3] = 255; }
  }
  f.put();
  S.axis.style.display = S.mark.style.display = S.grip.style.display = wedge() ? '' : 'none';
  S.k.set(S.mark, { y1: Yf(L()), y2: Yf(L()) }); S.k.set(S.grip, { cy: Yf(L()) });
}

// 파동. 위상은 sin(kp − ωt)이고 p는 광선을 따라 잰 공기 속 길이(막 속은 n2배)다
function draw() {
  if (!S) return;
  if (white()) return;
  const { K, yT, top, sc, wv, A } = S, G = geo(), lam = lamN(), wt = 2 * Math.PI * CNM * t / lam, kpx = 2 * Math.PI / (lam * sc);
  const film = 2 * Math.PI * filmRatio(L(), n2(), lam);   // 막 속 2L에서 쌓인 위상
  wv.i.setAttribute('d', waveOn(G.x0, top, G.xa, yT, s => kpx * (s - G.len) - wt));
  wv.r1.setAttribute('d', waveOn(G.xa, yT, G.xa + G.up * Math.tan(TH), top, s => kpx * s - wt + Math.PI));
  const l1 = Math.hypot(G.xb - G.xa, G.Lp);
  const fp = s => film * s / (2 * l1) - wt;
  const Af = A * Math.min(1, G.Lp / (3 * A));   // 막 안에서는 막 두께를 넘지 않게 줄인다
  const p1 = waveOn(G.xa, yT, G.xb, G.yB, fp, Af), p2 = waveOn(G.xb, G.yB, G.xc, yT, s => fp(s + l1), Af);
  wv.f.setAttribute('d', p1 + p2.replace(/^M/, 'L'));
  wv.r2.setAttribute('d', waveOn(G.xc, yT, G.xc + G.up * Math.tan(TH), top, s => film + kpx * s - wt));
  // 같은 높이 zc에서 두 반사광의 변위
  const zc = yT - G.up * 0.45, s = (yT - zc) / Math.cos(TH), nx = -Math.cos(TH), ny = -Math.sin(TH);   // 광선 방향 (sin, −cos)의 법선
  S.k.set(S.cmp, { y1: zc, y2: zc });
  const e1 = A * 1.6 * Math.sin(kpx * s - wt + Math.PI), e2 = A * 1.6 * Math.sin(film + kpx * s - wt);
  const x1 = G.xa + (yT - zc) * Math.tan(TH), x2 = G.xc + (yT - zc) * Math.tan(TH);
  S.ar.r1.set(x1, zc, x1 - nx * e1, zc - ny * e1); S.ar.r2.set(x2, zc, x2 - nx * e2, zc - ny * e2);
}

// 탐침이 어두운 줄 가운데(2L = mλ/n2)에서 10 nm(slider 두 칸) 안이면 맞춘 것으로 본다. 쐐기, 단색 빛일 때만 기록한다.
function onDark() {
  if (white() || !wedge()) return false;
  const half = lamN() / n2() / 2, m = Math.round(L() / half);
  return Math.abs(L() - m * half) <= 10 + 1e-9;
}

function readout() {
  const lam = lamN(), r = filmRatio(L(), n2(), lam);
  $('lam').disabled = white();
  const ok = onDark();
  $('Lval').innerHTML = tex(`${L()}\\ \\mathrm{nm}`);
  $('nval').textContent = n2().toFixed(2);
  $('lamval').innerHTML = tex(`${lam}\\ \\mathrm{nm}`);
  $('r1').innerHTML = `${wedge() ? '탐침 ' : ''}${tex(`L = ${L()}\\ \\mathrm{nm}`)}` + (white() || ok ? '' : `<span class="gray"> ${wedge() ? '어두운 줄 밖' : '평평한 막'}</span>`);
  if (white()) {
    const ls = brightWavelengths(L(), n2(), 380, 780).filter(l => l >= 430 && l <= 690);
    $('r2').innerHTML = `밝은 파장 ${tex(`\\textcolor{#840025}{\\lambda = ${ls.length ? ls.map(l => `${sig(l)}`).join(',\\ ') + '\\ \\mathrm{nm}' : '\\text{없음}'}}`)}`;
    $('r3').innerHTML = '';
    $('r3').style.display = 'none';
  } else {
    $('r3').style.display = '';
    $('r2').innerHTML = tex(`\\textcolor{#840025}{2L/\\lambda_{n2} = ${sig(r)}}`);
    $('r3').innerHTML = `반사 세기 ${tex(sig(meetBrightness(2 * Math.PI * r + Math.PI)))}`;
  }
}

function update() {
  readout();
  if (!S) return;
  sideStatic(); face();
  draw();
  drawGraph();
}

// 기록 그래프. 가로 줄 번호 m, 세로 두께 L (nm)
stage($('graphs'), k => {
  const { el, w, h } = k, L0 = 62, R = w - 18, T = 70, B = h - 56;
  const P = panel(k, { L: L0, T, R, B, id: 'clip35f', xname: `어두운 줄 번호 ${it('m')}`, yname: `${it('L')} (nm)` });
  P.set(0, 12, 0, 1000, 2, 200);
  legend(k, R, T - 44, [{ mark: 'ring', color: COLOR.b, text: '지금' }, { mark: 'dot', color: INK, text: '기록' }]);
  G = { k, P };
  G.refKey = legend(k, R, T - 20, [{ mark: 'line', color: COLOR.a, text: `${it('L')} = ${it('m')}${it('λ')}/2${sb('n', '2')} (35.4.7)` }]);
  G.ref = el('path', { fill: 'none', stroke: COLOR.a, 'stroke-width': 2.2 }, P.layer);
  G.pts = el('g', {}, P.layer);
  G.cur = el('circle', { r: 7, fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5 }, P.layer);
  drawGraph();
});
function keyNow() { return `${n2()}|${lamN()}`; }
function ranked() { return recs.filter(r => r.key === keyNow()).sort((a, b) => a.L - b.L); }
function drawGraph() {
  if (!G) return;
  const { k, P } = G, lam = lamN(), nn = n2(), mine = ranked();
  G.ref.style.display = G.refKey.style.display = $('ref').checked ? '' : 'none';
  G.ref.setAttribute('d', P.path(m => darkThickness(m, nn, lam), 0, 12, 24));
  G.pts.replaceChildren();
  mine.forEach((r, m) => dot(k, P, m, r.L, true, INK, G.pts));
  const m = mine.filter(r => r.L < L() - 2.5).length;
  G.cur.style.display = white() ? 'none' : '';
  k.set(G.cur, { cx: P.gx(m), cy: P.gy(L()) });
}

clock({ step(dt) { t += dt; draw(); return true; }, reset() {
  for (const [id, v] of [['L', 300], ['n2', 1.33], ['light', 'mono'], ['lam', 550], ['shape', 'wedge']]) $(id).value = v;
  $('speed').value = '1'; $('ref').checked = false; t = 0; recs = []; update();
} });
$('ref').addEventListener('change', drawGraph);
for (const id of ['L', 'n2', 'lam']) $(id).addEventListener('input', update);
for (const id of ['light', 'shape']) $(id).addEventListener('change', update);
// 기록을 켜 두면 0.4 s마다 탐침 두께를 찍는다. 같은 n2, λ에서 같은 어두운 줄에는 점 하나만 둔다.
// 이미 있는 점보다 지금 탐침이 줄 가운데에 더 가까우면 그 점을 바꾼다(탐침을 줄 너머로 끌어도 줄 번호가 밀리지 않게).
autoRecord({ every: 0.4, ready: () => (white() ? '흰빛' : !wedge() ? '평평한 막' : onDark() ? '' : '어두운 줄 밖'), take() {
  const key = keyNow(), half = lamN() / n2() / 2, m = Math.round(L() / half), off = x => Math.abs(x - m * half);
  const i = recs.findIndex(r => r.key === key && Math.round(r.L / half) === m);
  if (i >= 0 && off(recs[i].L) <= off(L())) return false;
  if (i >= 0) recs.splice(i, 1);
  recs.push({ L: L(), key });
  if (recs.length > 60) recs.shift();
  drawGraph(); return true;
} });
