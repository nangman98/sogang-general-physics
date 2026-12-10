// 36장 "단일 슬릿 회절" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "슬릿이 좁을수록 무늬가 넓어지고 첫 어두운 곳은 a sin θ = λ인 각에 생긴다."
// 장면 왼쪽은 위에서 본 폭 a인 슬릿이다. 빛 그림(캔버스)은 슬릿 안 점 파원들의 원형 파동을 더한 한 순간의 전기장이고 밝기는 E²에 비례한다.
// 오른쪽 먼 스크린 C 위 빛 검출기 P를 끌어(또는 slider) 각 θ를 바꾼다. 검출기 옆 세기 그래프와 검출기 값은 닫힌 식이 아니라
// 슬릿 속 점 파원 NS개의 위상자를 하나씩 더한 합으로 구한다(교재 36.2의 위상자 방법). 오른쪽 위 그래프는 그 위상자 사슬과 합 E_θ이고
// 사슬이 한 바퀴 닫히면 합이 0이라 어둡다. "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (λ/a, sin θ)를 아래 그래프에 찍고 체크를 켜면 식 (36.1.3)의 m = 1, 2, 3 직선을 겹친다
// (처음에는 끔). 검출기가 어두운 곳에서 벗어나 있으면 a sin θ를 회색으로 두고 찍지 않는다. ↺는 기록을 지우고 처음 설정으로 돌린다.
import { slitSources, phasorSum, phasorChain } from './diffraction.js';
import { spectral, rgb255, raster, sym, draggable, sig, plotPanel, legend, it } from './scenery.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const START = { a: 2, lam: 550, th: 10 }, NS = 60, CF = 0.3, A_MAX = 10, EF = '#009E73', BLUE = '#0072B2', NOW = '#D55E00', INK = '#1a1a1a';
const lam = () => +$('lam').value / 1000, a = () => +$('a').value, thDeg = () => +$('th').value, thP = () => thDeg() * Math.PI / 180;
const src = () => slitSources(a(), NS);
const Iat = th => phasorSum(src(), lam(), th).I;
let t = 0, S = null, G = null, recs = [];

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.4, h / 420));
  const xw = Math.round(0.6 * w), xb = Math.round(0.17 * w), xs = Math.round(0.68 * w), sw = 22 * K, yc = h / 2;
  // 가장 넓은 슬릿(a 10 µm)도 읽기 칸 아래에 들어가게 배율을 정한다(위 끝과 a 치수선이 읽기 칸에 가리던 것, 2026-12-09).
  const rc = document.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect(), cardB = rc.height ? rc.bottom - sv.top : 0;
  const Sc = Math.min((h - 60) / (A_MAX + 1), (xw - xb) / 9, 2 * (h / 2 - cardB - 10) / A_MAX);   // px/µm
  const sT = 40 * K, sB = h - 34 * K, ysc = (sT + sB) / 2, Ys = deg => ysc - deg * (sB - sT) / 180;
  el('defs').innerHTML = `
    <clipPath id="s36-clip"><rect x="0" y="0" width="${xw}" height="${h}"/></clipPath>
    <linearGradient id="s36-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#f9fafc"/></linearGradient>
    <linearGradient id="s36-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6670"/><stop offset="0.5" stop-color="#b4bcc4"/><stop offset="1" stop-color="#4c545d"/></linearGradient>
    <linearGradient id="s36-det" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b636b"/><stop offset="1" stop-color="#2f343a"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#s36-room)' });
  const field = raster(k, 0, 0, xw, h, 4);
  const g = { plate: el('g'), rays: el('g', { 'clip-path': 'url(#s36-clip)' }) };
  el('path', { d: `M${xw + 6 * K},${yc - 26 * K} l${7 * K},${-7 * K} l${-7 * K},${-7 * K} M${xw + 15 * K},${yc - 26 * K} l${7 * K},${-7 * K} l${-7 * K},${-7 * K}`, fill: 'none', stroke: '#8a8a8a', 'stroke-width': 1.5 });
  // 스크린 C와 θ 눈금
  el('rect', { x: xs - 4, y: sT - 4, width: sw + 8, height: sB - sT + 8, rx: 3, fill: 'url(#s36-steel)', stroke: '#2b3036' });
  const scr = raster(k, xs, sT, sw, sB - sT, 1);
  el('text', { x: xs + sw / 2, y: sT - 14 * K, 'text-anchor': 'middle', 'font-size': 16 * K, 'font-family': 'Times New Roman, serif' }).textContent = 'C';
  for (let v = -90; v <= 90; v += 30) {
    el('line', { x1: xs - 10 * K, y1: Ys(v), x2: xs - 4, y2: Ys(v), stroke: INK });
    el('text', { x: xs - 13 * K, y: Ys(v) + 4.5 * K, 'text-anchor': 'end', 'font-size': 12 * K, fill: '#444' }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: xs - 13 * K, y: sT - 14 * K, 'text-anchor': 'end', 'font-size': 13 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">θ</tspan> (°)';
  // 위상자 합으로 구한 세기(검출기 옆)
  const gL = xs + sw + 26 * K, gR = w - 14 * K, gx = v => gL + (gR - gL) * v;
  el('rect', { x: gL, y: sT, width: gR - gL, height: sB - sT, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  for (const v of [0, 0.5, 1]) {
    el('line', { x1: gx(v), y1: sB, x2: gx(v), y2: sB + 5, stroke: INK });
    el('text', { x: gx(v), y: sB + 18 * K, 'text-anchor': 'middle', 'font-size': 12 * K, fill: '#444' }).textContent = String(v);
  }
  el('text', { x: gR, y: sT - 14 * K, 'text-anchor': 'end', 'font-size': 14 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan>/<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan><tspan font-size="0.7em" dy="3">m</tspan>';
  const curve = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' });
  const pLine = el('line', { x1: xs + sw, x2: gR, stroke: INK, 'stroke-width': 1.2, 'stroke-dasharray': '4 3', 'pointer-events': 'none' });
  const pDot = el('circle', { r: 5 * K, fill: NOW, stroke: '#ffffff', 'stroke-width': 1.5, 'pointer-events': 'none' });
  // 빛 검출기: 스크린을 따라 움직이는 작은 상자와 창
  const det = el('g', { style: 'cursor: ns-resize' });
  el('rect', { x: xs - 8 * K, y: -9 * K, width: sw + 16 * K, height: 18 * K, rx: 4 * K, fill: 'url(#s36-det)', stroke: '#111', 'stroke-width': 1.2 }, det);
  el('rect', { x: xs + sw / 2 - 5 * K, y: -3 * K, width: 10 * K, height: 6 * K, fill: '#F0E442', stroke: '#000', 'stroke-width': 1 }, det);
  const pLab = sym(el, INK, 'P', '', 17 * K);
  const hit = el('rect', { x: xs - 6, y: sT, width: gR - xs + 6, height: sB - sT, fill: '#ffffff', 'fill-opacity': 0 });
  const move = p => { const v = Math.max(-90, Math.min(90, Math.round((ysc - p.y) * 180 / (sB - sT) * 20) / 20)); if (Math.abs(v - thDeg()) > 1e-9) { $('th').value = v; update(); } };
  draggable($('scene'), hit, k.toSvg, { cursor: 'ns-resize', move });
  draggable($('scene'), det, k.toSvg, { cursor: 'ns-resize', move });
  S = { k, el, K, w, h, xw, xb, xs, sw, yc, ysc, Sc, sT, sB, Ys, gx, gL, gR, field, scr, g, curve, pLine, pDot, pLab, det,
    lab: { a: sym(el, '#ffffff', 'a', '', 18 * K), th: sym(el, '#ffffff', 'θ', '', 18 * K) } };
  for (const l of Object.values(S.lab)) l.setAttribute('stroke', '#1a1a1a');
  S.lab.a.setAttribute('text-anchor', 'end');
  update();
});

// 오른쪽 그래프. 위 칸 위상자 사슬, 아래 칸 기록
stage($('graphs'), k => {
  const { el, w, h } = k, h1 = Math.round(0.42 * h);
  // 위상자 칸
  el('rect', { x: 8, y: 26, width: w - 16, height: h1 - 30, rx: 6, fill: '#ffffff', stroke: '#d0d0d0' });
  el('text', { x: 14, y: 18, 'font-size': 15, fill: INK }).innerHTML = `점 ${it('P')}의 위상자 ${NS}개와 합 ${it('E')}<tspan font-size="0.75em" dy="4">θ</tspan>`;
  // 곧은 사슬 길이(px) = 중앙 극대의 합. 반원으로 말린 사슬(높이 2SL/π)이 칸에 들어가게 하고, θ > 0이면 위로 말리므로 시작점을 칸 아래에 둔다.
  const SL = Math.min(w - 60, Math.PI * (h1 - 30 - 64) / 2);
  G = { k, SL, ox: (w - SL) / 2, top: 26 + 32, bot: h1 - 4 - 32 };
  G.oy = G.bot;
  G.ref = el('line', { x1: G.ox, y1: G.oy, x2: G.ox + SL, y2: G.oy, stroke: '#9a9a9a', 'stroke-width': 1.2, 'stroke-dasharray': '5 4' });
  G.chain = el('polyline', { fill: 'none', stroke: EF, 'stroke-width': 2, 'stroke-linejoin': 'round' });
  G.dots = el('g');
  G.E = bigArrow(k, EF, { bw: 6, hl: 16, hw: 18 });
  G.Elab = sym(el, EF, 'E', 'θ', 18);
  G.Em = el('text', { x: G.ox + SL, y: G.oy + 20, 'text-anchor': 'end', 'font-size': 13, fill: '#666666' });
  G.Em.innerHTML = `중앙 극대의 합 ${it('E')}<tspan font-size="0.75em" dy="4">m</tspan>`;
  // 기록 칸
  const P = plotPanel(k, { L: 62, T: h1 + 46, R: w - 18, B: h - 52, xr: [0, 1], yr: [0, 1.05], xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], yticks: [0, 0.2, 0.4, 0.6, 0.8, 1],
    xname: `${it('λ')}/${it('a')}`, yname: `sin ${it('θ')}` });
  G.P = P;
  G.ref = el('g', {}, P.g);
  for (const m of [1, 2, 3]) {
    el('line', { x1: P.gx(0), y1: P.gy(0), x2: P.gx(1 / m), y2: P.gy(1), stroke: BLUE, 'stroke-width': m === 1 ? 2.5 : 1.6, 'stroke-dasharray': m === 1 ? '' : '7 5' }, G.ref);
    const t = el('text', { x: m === 1 ? P.gx(0.92) + 4 : P.gx(1 / m) + 6, y: m === 1 ? P.gy(0.92) + 22 : P.gy(1) + 16, 'font-size': 13, fill: BLUE, stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, G.ref);
    t.innerHTML = `${it('m')} = ${m}`;
  }
  G.pts = el('g', {}, P.g);
  G.cur = el('circle', { r: 7, fill: 'none', stroke: NOW, 'stroke-width': 2.5 }, P.g);
  G.leg = (on) => {
    G.legG?.remove();
    G.legG = legend(k, [
      [(x, y, g) => el('circle', { cx: x, cy: y, r: 7, fill: 'none', stroke: NOW, 'stroke-width': 2.5 }, g), '지금'],
      [(x, y, g) => el('circle', { cx: x, cy: y, r: 5, fill: INK }, g), '기록'],
      ...(on ? [[(x, y, g) => el('line', { x1: x - 12, x2: x + 10, y1: y, y2: y, stroke: BLUE, 'stroke-width': 2.5 }, g), '식 (36.1.3)']] : []),
    ], P.R, P.T - 26);
  };
  drawGraphs();
});

function plate() {
  const { el, K, xb, xw, yc, h, Sc, g, lab } = S, half = a() * Sc / 2, bw = 8;
  g.plate.replaceChildren(); g.rays.replaceChildren();
  for (const [p, q] of [[0, yc - half], [yc + half, h]]) el('rect', { x: xb - bw / 2, y: p, width: bw, height: q - p, fill: 'url(#s36-steel)', stroke: '#2b3036', 'stroke-width': 1 }, g.plate);
  const xd = xb - 26 * K;
  el('path', { d: `M${xd - 5},${yc - half}h10M${xd},${yc - half}V${yc + half}M${xd - 5},${yc + half}h10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, g.plate);
  S.k.set(lab.a, { x: xd - 8, y: yc + 6 * K });
  const halo = (d, wd, dash) => { el('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': wd + 3, 'stroke-opacity': 0.7 }, g.rays); el('path', { d, fill: 'none', stroke: INK, 'stroke-width': wd, ...(dash ? { 'stroke-dasharray': dash } : {}) }, g.rays); };
  const R = Math.hypot(xw, h), p = thP();
  halo(`M${xb},${yc}H${xw}`, 1.2, '6 5');
  halo(`M${xb},${yc}l${R * Math.cos(p)},${-R * Math.sin(p)}`, 2, '8 5');
  const ar = Math.min(110 * K, 0.6 * (xw - xb)), as = Math.min(0, -p), ae = Math.max(0, -p);
  if (Math.abs(p) > 1e-3) halo(`M${xb + ar * Math.cos(as)},${yc + ar * Math.sin(as)}A${ar},${ar} 0 0 1 ${xb + ar * Math.cos(ae)},${yc + ar * Math.sin(ae)}`, 1.5);
  const lr = ar + 14 * K;
  S.k.set(lab.th, { x: xb + lr * Math.cos(-p / 2), y: yc + lr * Math.sin(-p / 2) + 6 * K + (Math.abs(p) < 0.12 ? -Math.sign(p || 1) * 14 * K : 0) });
}

// 스크린 무늬와 세기 그래프. 줄마다 위상자 합으로 세기를 구한다.
function pattern() {
  const { scr, sT, sB, gx, curve, Ys, ysc } = S, col = spectral(+$('lam').value), H = sB - sT, ys = src(), l = lam();
  const I = deg => phasorSum(ys, l, deg * Math.PI / 180).I;
  const row = [];
  for (let r = 0; r < scr.ch; r++) row.push(I((ysc - (sT + r + 0.5)) * 180 / H));
  for (let r = 0; r < scr.ch; r++) {
    const c = rgb255(col, row[r]);
    for (let q = 0; q < scr.cw; q++) { const i = 4 * (r * scr.cw + q); scr.data[i] = c[0]; scr.data[i + 1] = c[1]; scr.data[i + 2] = c[2]; scr.data[i + 3] = 255; }
  }
  scr.put();
  curve.setAttribute('points', row.map((v, r) => `${gx(v).toFixed(1)},${(sT + r + 0.5).toFixed(1)}`).join(' '));
  const Y = Ys(thDeg());
  S.k.set(S.pLine, { y1: Y, y2: Y }); S.k.set(S.pDot, { cx: gx(I(thDeg())), cy: Y });
  S.k.set(S.det, { transform: `translate(0,${Y.toFixed(1)})` });
  const up = Y > sT + 30 * S.K;
  S.k.set(S.pLab, { x: S.xs + S.sw + 12 * S.K, y: Y + (up ? -12 : 24) * S.K });
}

function drawGraphs() {
  if (!G) return;
  G.oy = thP() >= 0 ? G.bot : G.top;
  G.k.set(G.ref, { y1: G.oy, y2: G.oy }); G.k.set(G.Em, { y: G.oy + (G.oy === G.bot ? 19 : -8) });
  const { k, SL, ox, oy, P } = G, ch = phasorChain(src(), lam(), thP());
  const pts = ch.map(([x, y]) => [ox + x * SL, oy - y * SL]);
  G.chain.setAttribute('points', pts.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' '));
  G.dots.replaceChildren();
  for (let i = 0; i < pts.length; i += 6) k.el('circle', { cx: pts[i][0], cy: pts[i][1], r: 1.8, fill: EF }, G.dots);
  const [ex, ey] = pts[pts.length - 1];
  G.E.set(ox, oy, ex, ey);
  const L = Math.hypot(ex - ox, ey - oy);
  G.Elab.style.display = L < 12 ? 'none' : '';
  const nx = L ? -(ey - oy) / L : 0, ny = L ? (ex - ox) / L : 1, s = ny > 0 ? 1 : -1;
  k.set(G.Elab, { x: (ox + ex) / 2 + nx * 18 * s, y: (oy + ey) / 2 + ny * 18 * s + 6 });
  const on = $('ref').checked;
  if (G.legOn !== on) { G.legOn = on; G.leg(on); }
  G.ref.style.display = on ? '' : 'none';
  G.pts.replaceChildren();
  for (const r of recs) k.el('circle', { cx: P.gx(r.x), cy: P.gy(r.y), r: 5, fill: INK, stroke: '#ffffff', 'stroke-width': 1 }, G.pts);
  const x = lam() / a(), y = Math.abs(Math.sin(thP()));
  G.cur.style.display = x <= 1.02 ? '' : 'none';
  k.set(G.cur, { cx: P.gx(x), cy: P.gy(y) });
}

// 한 순간의 빛 그림. 슬릿 안 점 n개(파장의 4분의 1 간격, 6–40개)의 원형 파동을 더한다.
function draw() {
  if (!S) return;
  const { field, Sc, xb } = S, col = spectral(+$('lam').value), l = lam(), aa = a();
  const kk = 2 * Math.PI / l, ct = CF * t, c = field.cell, cw = field.cw, data = field.data, ph0 = kk * (xb / Sc - ct);
  const n = Math.max(6, Math.min(40, Math.round(4 * aa / l))), ys = slitSources(aa, n, S.yc / Sc);
  const lut = []; for (let i = 0; i <= 64; i++) lut.push(rgb255(col, i / 64));
  for (let r = 0; r < field.ch; r++) {
    const Y = (r + 0.5) * c / Sc;
    for (let q = 0; q < cw; q++) {
      const X = (q + 0.5) * c; let b;
      if (X < xb) { const E = Math.cos(kk * (X / Sc - ct)); b = 0.6 * E * E; }
      else {
        const dx = (X - xb) / Sc, dx2 = dx * dx; let E = 0;
        for (let j = 0; j < n; j++) { const dy = Y - ys[j]; E += Math.cos(kk * Math.sqrt(dx2 + dy * dy) + ph0); }
        E /= n; b = E * E;
      }
      const o = lut[Math.round(Math.min(1, b) * 64)], i = 4 * (r * cw + q);
      data[i] = o[0]; data[i + 1] = o[1]; data[i + 2] = o[2]; data[i + 3] = 255;
    }
  }
  field.put();
}

function texts() {
  const I = Iat(thP()), r = a() * Math.sin(thP()) / lam();
  $('aval').innerHTML = tex(`${sig(a())}\\ \\mathrm{\\mu m}`);
  $('lamval').innerHTML = tex(`${$('lam').value}\\ \\mathrm{nm}`);
  $('thval').innerHTML = tex(`${sig(thDeg())}{}^\\circ`);
  $('thread').innerHTML = tex(`\\theta = ${sig(thDeg())}{}^\\circ`);
  $('Iread').innerHTML = tex(`I/I_m = ${I < 1e-7 ? '0' : sig(I)}`);
  $('rread').innerHTML = dark() ? tex(`\\textcolor{#840025}{a\\sin\\theta = ${sig(r)}\\,\\lambda}`)
    : `<span class="gray">${tex(`a\\sin\\theta = ${sig(r)}\\,\\lambda`)} 어두운 곳 밖</span>`;
}
// 검출기가 어두운 곳(a sin θ = mλ, m ≥ 1)에서 a sin θ/λ로 0.03 안이면 맞춘 것으로 본다. 그 밖에서는 찍지 않는다.
function dark() {
  const r = Math.abs(a() * Math.sin(thP()) / lam()), m = Math.round(r);
  return m >= 1 && Math.abs(r - m) <= 0.03 && lam() / a() <= 1.02;
}

function update() {
  texts();
  if (S) { plate(); pattern(); draw(); }
  drawGraphs();
}

clock({ step(dt) { t += dt; draw(); return true; }, reset() {
  t = 0; recs = []; for (const key in START) $(key).value = START[key]; $('ref').checked = false; update();
} });
$('ref').addEventListener('change', drawGraphs);
for (const id of ['a', 'lam', 'th']) $(id).addEventListener('input', update);
// 기록을 켜 두면 0.4 s마다 (λ/a, sin θ)를 찍는다. 같은 점이 이미 있으면 건너뛴다.
autoRecord({ every: 0.4, ready: () => (dark() ? '' : '어두운 곳 밖'), take() {
  const x = lam() / a(), y = Math.abs(Math.sin(thP()));
  if (recs.some(r => Math.abs(r.x - x) < 1e-9 && Math.abs(r.y - y) < 1e-9)) return false;
  recs.push({ x, y }); if (recs.length > 40) recs.shift();
  drawGraphs(); return true;
} });
