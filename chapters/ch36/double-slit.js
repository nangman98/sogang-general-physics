// 36장 "이중 슬릿 회절" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "중앙 회절 포락선 안 밝은 무늬 수는 d/a로 정해지고, 간섭 극대가 회절 극소와 겹치면 그 무늬는 빠진다."
// 왼쪽은 정면에서 본 슬릿판(뒤에서 빛을 비춤)이고 a, d를 같은 배율로 그린다. 오른쪽 슬릿 아래 손잡이를 끌면 d, 오른쪽 가장자리 손잡이를 끌면 a가 바뀐다.
// 오른쪽 위 띠는 스크린 무늬, 아래는 세기 그래프다. 세기는 닫힌 식이 아니라 두 슬릿 속 점 파원 NS개씩의 위상자를 더해 구한다
// (35장 이중 슬릿은 두 점 파원, 여기서는 폭이 있는 두 슬릿). 점선은 슬릿 하나만의 무늬를 같은 방법으로 구한 회절 포락선이다.
// 학생이 띠나 그래프의 밝은 무늬를 누르면 가장 가까운 극대에 표시가 붙고(다시 누르면 지운다) 표시 수를 센다. 마지막에 누른 무늬의
// 각과 세기를 읽는다. "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (d/a, 표시 수)를 오른쪽 그래프에 찍고(같은 d/a에는 마지막 표시 수 하나) 체크를 켜면 중앙 포락선 안 무늬 수 2⌈d/a⌉ − 1 계단을 겹친다(처음에는 끔).
// 한 슬릿을 가리면 진폭이 절반이라 세기는 단일 슬릿 무늬의 1/4이다. d는 a보다 작아지지 않는다. ↺는 설정을 처음으로 돌리고 표시와 기록을 지운다.
import { slitSources, doubleSources, phasorSum, peaks, brightInEnvelope } from './diffraction.js';
import { spectral, css, rgb255, raster, sym, draggable, sig, plotPanel, legend, it } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const START = { d: 19.4, a: 4.05, lam: 550, cover: false }, NS = 24, ROOM = 54, BLUE = '#0072B2', NOW = '#D55E00', INK = '#1a1a1a', MARK = '#CC79A7';
const d = () => +$('d').value, a = () => +$('a').value, lam = () => +$('lam').value / 1000, cover = () => $('cover').checked;   // µm
const RANGES = [5, 10, 15, 20, 30, 45, 60, 90];
let S = null, G = null, marks = [], last = null, recs = [], PK = [], TH = 15;

// 세기(°). 위상자 합. 한 슬릿을 가리면 그 슬릿의 파원을 뺀다(남은 진폭 절반).
function Ideg(deg, which = 'both') {
  const th = deg * Math.PI / 180;
  if (which === 'one' || cover()) return phasorSum(slitSources(a(), NS, d() / 2), lam(), th).I / (which === 'one' ? 1 : 4);
  return phasorSum(doubleSources(d(), a(), NS), lam(), th).I;
}
// 그래프 각 범위. 중앙 포락선(첫 회절 극소)의 1.5배 이상인 깔끔한 값
function range() {
  const s = lam() / a(), env = s >= 1 ? 90 : Math.asin(s) * 180 / Math.PI;
  return RANGES.find(v => v >= Math.min(90, 1.5 * env)) ?? 90;
}
function findPeaks() { PK = peaks(Ideg, -TH, TH, 4000, 2e-3).map(([x]) => x); }

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.4, h / 420));
  const rb = document.querySelector('.readout').getBoundingClientRect(), sb = $('scene').getBoundingClientRect(), top = rb.bottom - sb.top + 12;
  const xL = Math.round(0.3 * w), x0 = xL + 30 * K, x1 = w - 16 * K;
  const by0 = top, by1 = Math.round(by0 + (h - by0 - 70 * K) * 0.26), gy0 = by1 + 30 * K, gy1 = h - 40 * K, gyv = v => gy1 - (gy1 - gy0 - 8) * v;
  const pT = top, pB = h - 16 * K, sc = (xL - 24) / ROOM, pm = xL / 2;   // 슬릿판 위아래, px/µm, 가운데
  el('defs').innerHTML = `
    <linearGradient id="d36-plate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b434b"/><stop offset="0.5" stop-color="#5a646e"/><stop offset="1" stop-color="#2c3238"/></linearGradient>
    <linearGradient id="d36-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6670"/><stop offset="0.5" stop-color="#b4bcc4"/><stop offset="1" stop-color="#4c545d"/></linearGradient>
    <clipPath id="d36-clip"><rect x="10" y="${pT}" width="${xL - 20}" height="${pB - pT}"/></clipPath>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: '#f6f8fa' });
  el('rect', { x: 10, y: pT, width: xL - 20, height: pB - pT, rx: 6, fill: 'url(#d36-plate)', stroke: '#111' });
  const plate = el('g', { 'clip-path': 'url(#d36-clip)' });
  el('rect', { x: x0 - 6, y: by0 - 6, width: x1 - x0 + 12, height: by1 - by0 + 12, rx: 5, fill: 'url(#d36-steel)', stroke: '#111' });
  const band = raster(k, x0, by0, x1 - x0, by1 - by0, 1);
  el('rect', { x: x0, y: gy0, width: x1 - x0, height: gy1 - gy0, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 1.2 });
  for (const v of [0, 0.5, 1]) {
    el('line', { x1: x0 - 5, y1: gyv(v), x2: x0, y2: gyv(v), stroke: COLOR.ink });
    el('text', { x: x0 - 8, y: gyv(v) + 4.5 * K, 'text-anchor': 'end', 'font-size': 12 * K, fill: '#444' }).textContent = String(v);
  }
  const ticks = el('g');
  el('text', { x: x1, y: gy1 + 34 * K, 'text-anchor': 'end', 'font-size': 14 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">θ</tspan> (°)';
  el('text', { x: x0 + 6, y: gy0 - 8 * K, 'font-size': 14 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan>/<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan><tspan font-size="0.7em" dy="3">m</tspan>';
  const env = el('polyline', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.5, 'stroke-dasharray': '6 4' });
  const curve = el('polyline', { fill: 'none', stroke: BLUE, 'stroke-width': 2.2, 'stroke-linejoin': 'round' });
  const mk = el('g');
  const lab = { a: sym(el, '#ffffff', 'a', '', 18 * K), d: sym(el, '#ffffff', 'd', '', 18 * K) };
  lab.a.setAttribute('stroke', '#1a1a1a'); lab.d.setAttribute('stroke', '#1a1a1a');
  const gd = el('circle', { r: 8 * K, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5 });
  const ga = el('rect', { width: 12 * K, height: 22 * K, rx: 3, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5 });
  const val = (id, v) => { $(id).value = v; $(id).dispatchEvent(new Event('input')); };
  draggable($('scene'), gd, k.toSvg, { cursor: 'ew-resize', move(p) { const v = Math.round(Math.max(2, Math.min(40, (p.x - pm) / S.sc * 2)) * 20) / 20; if (Math.abs(v - d()) > 1e-9) val('d', v); } });
  draggable($('scene'), ga, k.toSvg, { cursor: 'ew-resize', move(p) { const v = Math.round(Math.max(1, Math.min(20, ((p.x - pm) / S.sc - d() / 2) * 2)) * 20) / 20; if (Math.abs(v - a()) > 1e-9) val('a', v); } });
  // 띠나 그래프를 누르면 가장 가까운 밝은 무늬에 표시를 붙이거나 뗀다.
  const hit = el('rect', { x: x0, y: by0, width: x1 - x0, height: gy1 - by0, fill: '#ffffff', 'fill-opacity': 0, style: 'cursor: pointer' });
  hit.addEventListener('pointerdown', ev => {
    const p = k.toSvg(ev), deg = (p.x - (x0 + x1) / 2) / ((x1 - x0) / 2) * TH;
    if (!PK.length) return;
    const near = PK.reduce((b, x) => (Math.abs(x - deg) < Math.abs(b - deg) ? x : b));
    if (Math.abs(near - deg) > TH / 12) return;
    const i = marks.findIndex(x => Math.abs(x - near) < 1e-6);
    if (i >= 0) { marks.splice(i, 1); last = null; } else { marks.push(near); last = near; }
    pattern(); texts();
  });
  S = { k, el, K, w, h, xL, x0, x1, by0, by1, gy0, gy1, gyv, pT, pB, sc, sc0: sc, pm, plate, band, env, curve, lab, gd, ga, mk, ticks };
  update();
});

stage($('graphs'), k => {
  const { el, w, h } = k;
  const P = plotPanel(k, { L: 58, T: 74, R: w - 18, B: h - 56, xr: [0, 8], yr: [0, 16], xticks: [0, 1, 2, 3, 4, 5, 6, 7, 8], yticks: [0, 2, 4, 6, 8, 10, 12, 14, 16],
    xname: `${it('d')}/${it('a')}`, yname: '중앙 포락선 안 밝은 무늬 수' });
  const st = [];
  for (let x = 1.0005; x <= 8; x += 0.0025) st.push(`${P.gx(x).toFixed(1)},${P.gy(brightInEnvelope(x, 1)).toFixed(1)}`);
  const ref = el('polyline', { points: st.join(' '), fill: 'none', stroke: BLUE, 'stroke-width': 2.2 }, P.g);
  G = { k, P, ref, pts: el('g', {}, P.g) };
  legend(k, [[(x, y, g) => el('circle', { cx: x, cy: y, r: 5, fill: INK }, g), '기록']], P.R, P.T - 46);
  G.refKey = legend(k, [[(x, y, g) => el('line', { x1: x - 12, x2: x + 10, y1: y, y2: y, stroke: BLUE, 'stroke-width': 2.2 }, g), `2⌈${it("d")}/${it("a")}⌉ − 1`]], P.R, P.T - 22);
  drawGraph();
});

function slits() {
  // 두 슬릿 바깥 끝(d + a)이 판 폭을 넘으면 배율을 줄여 판 안에 그린다(d 40 µm, a 20 µm에서 잘리던 것, 2026-12-09).
  S.sc = Math.min(S.sc0, (S.xL - 24) / (d() + a() + 6));
  const { el, K, plate, sc, pm, pT, pB, lab } = S, col = css(spectral(+$('lam').value)), aw = a() * sc, half = d() * sc / 2;
  plate.replaceChildren();
  const sT = pT + (pB - pT) * 0.2, sB = pB - (pB - pT) * 0.22;
  for (const [i, cx] of [[1, pm - half], [2, pm + half]]) {
    const off = i === 1 && cover();
    el('rect', { x: cx - aw / 2 - 3, y: sT - 3, width: aw + 6, height: sB - sT + 6, fill: col, opacity: off ? 0 : 0.25 }, plate);
    el('rect', { x: cx - aw / 2, y: sT, width: aw, height: sB - sT, fill: off ? '#1f2428' : col, stroke: '#000000', 'stroke-width': 0.8 }, plate);
    if (off) el('rect', { x: cx - aw / 2 - 6, y: sT - 8, width: aw + 12, height: sB - sT + 16, rx: 3, fill: '#15181b', stroke: '#000', opacity: 0.95 }, plate);
  }
  const yA = sT - 14 * K, yD = sB + 16 * K, xr = pm + half;
  el('path', { d: `M${xr - aw / 2},${yA - 5}v10M${xr - aw / 2},${yA}H${xr + aw / 2}M${xr + aw / 2},${yA - 5}v10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, plate);
  el('path', { d: `M${pm - half},${yD - 5}v10M${pm - half},${yD}H${pm + half}M${pm + half},${yD - 5}v10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, plate);
  const ax = xr + Math.max(aw / 2, 6) + 14 * K;
  S.k.set(lab.a, { x: Math.min(ax, S.xL - 22), y: yA + (ax > S.xL - 22 ? -14 * K : 6 * K) });
  S.k.set(lab.d, { x: pm, y: yD + 22 * K });
  S.k.set(S.gd, { cx: Math.min(xr, S.xL - 16), cy: sB - 14 * K });
  S.k.set(S.ga, { x: Math.min(xr + aw / 2, S.xL - 14) - 6 * K, y: (sT + sB) / 2 - 11 * K });
}

function pattern() {
  const { band, x0, x1, gyv, env, curve, el, mk, K, by0, by1, gy1 } = S, col = spectral(+$('lam').value), W = x1 - x0;
  const gx = deg => (x0 + x1) / 2 + W / 2 * deg / TH;
  const row = [];
  for (let c = 0; c < band.cw; c++) row.push(Ideg(((c + 0.5) / W * 2 - 1) * TH));
  for (let c = 0; c < band.cw; c++) { const o = rgb255(col, row[c]); for (let r = 0; r < band.ch; r++) { const i = 4 * (r * band.cw + c); band.data[i] = o[0]; band.data[i + 1] = o[1]; band.data[i + 2] = o[2]; band.data[i + 3] = 255; } }
  band.put();
  const pc = [], pe = [];
  for (let X = x0; X <= x1; X += 0.5) { const deg = (X - (x0 + x1) / 2) / (W / 2) * TH; pc.push(`${X},${gyv(Ideg(deg)).toFixed(1)}`); pe.push(`${X},${gyv(Ideg(deg, 'one')).toFixed(1)}`); }
  curve.setAttribute('points', pc.join(' ')); env.setAttribute('points', pe.join(' '));
  env.style.display = cover() ? 'none' : '';
  S.ticks.replaceChildren();
  const step = TH <= 10 ? (TH <= 5 ? 1 : 2.5) : TH <= 20 ? 5 : TH <= 45 ? 15 : 30;
  for (let v = -TH; v <= TH + 1e-9; v += step) {
    el('line', { x1: gx(v), y1: gy1, x2: gx(v), y2: gy1 + 5, stroke: COLOR.ink }, S.ticks);
    el('text', { x: gx(v), y: gy1 + 18 * K, 'text-anchor': 'middle', 'font-size': 12 * K, fill: '#444' }, S.ticks).textContent = String(v).replace('-', '−');
  }
  // 표시. 띠 위아래 세모와 그래프의 극대 점
  mk.replaceChildren();
  for (const m of marks) {
    const X = gx(m), Y = gyv(Ideg(m)), on = m === last;
    el('path', { d: `M${X - 6 * K},${by0 - 10 * K} h${12 * K} l${-6 * K},${9 * K} z`, fill: MARK, stroke: '#000', 'stroke-width': 1 }, mk);
    el('path', { d: `M${X - 6 * K},${by1 + 10 * K} h${12 * K} l${-6 * K},${-9 * K} z`, fill: MARK, stroke: '#000', 'stroke-width': 1 }, mk);
    el('circle', { cx: X, cy: Y, r: (on ? 6 : 4.5) * K, fill: on ? '#ffffff' : MARK, stroke: on ? NOW : '#000', 'stroke-width': on ? 2.5 : 1 }, mk);
  }
}

function drawGraph() {
  if (!G) return;
  const { k, P } = G;
  G.ref.style.display = G.refKey.style.display = $('ref').checked ? '' : 'none';
  G.pts.replaceChildren();
  for (const r of recs) k.el('circle', { cx: P.gx(r.x), cy: P.gy(r.y), r: 5, fill: INK, stroke: '#ffffff', 'stroke-width': 1 }, G.pts);
}

function texts() {
  $('dval').innerHTML = tex(`${sig(d())}\\ \\mathrm{\\mu m}`);
  $('aval').innerHTML = tex(`${sig(a())}\\ \\mathrm{\\mu m}`);
  $('lamval').innerHTML = tex(`${$('lam').value}\\ \\mathrm{nm}`);
  $('ratio').innerHTML = tex(`d/a = ${sig(d() / a())}`);
  $('count').innerHTML = `표시한 밝은 무늬 ${marks.length}개`;
  $('Ival').style.display = last === null ? 'none' : '';
  $('Ival').innerHTML = last === null ? '' : tex(`\\textcolor{#840025}{I/I_m = ${sig(Ideg(last))}}\\ (\\theta = ${sig(last)}{}^\\circ)`);
}

function update() {
  TH = range(); marks = []; last = null; findPeaks();
  if (S) { slits(); pattern(); }
  texts();
}

// d는 a보다 작아지지 않는다. 한쪽을 넘기면 다른 쪽을 같이 옮긴다.
$('d').addEventListener('input', () => { if (d() < a()) $('a').value = d(); update(); });
$('a').addEventListener('input', () => { if (a() > d()) $('d').value = a(); update(); });
$('lam').addEventListener('input', update);
$('cover').addEventListener('change', update);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 (d/a, 표시 수)를 찍는다. 같은 d/a의 점이 있으면 표시 수가 달라졌을 때만 그 점을 바꾼다
// (무늬를 하나씩 누르는 동안 1, 2, 3, … 점이 쌓이지 않게).
autoRecord({ every: 0.4, ready: () => (cover() ? '한 슬릿 가림' : marks.length ? '' : '무늬 표시 전'), take() {
  const x = d() / a(), y = marks.length, i = recs.findIndex(r => Math.abs(r.x - x) < 1e-9);
  if (i >= 0 && recs[i].y === y) return false;
  if (i >= 0) recs.splice(i, 1);
  recs.push({ x, y }); if (recs.length > 40) recs.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  for (const key of ['d', 'a', 'lam']) $(key).value = START[key];
  $('cover').checked = START.cover; $('ref').checked = false; recs = []; update(); drawGraph();
});
