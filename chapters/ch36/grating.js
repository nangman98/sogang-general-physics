// 36장 "회절 격자" 시뮬레이션. 격자 간격 d인 아주 좁은 슬릿 N개에 파장 λ인 빛(두 파장이면 λ2도)을 비춘다.
// 왼쪽은 정면에서 본 격자이고 d를 일정한 배율로 그린다(판에 다 들어가지 않는 슬릿은 판 밖으로 이어진다고 본다). 이웃한 두 슬릿 아래 손잡이를 끌면 d가 바뀐다.
// 오른쪽 위 띠는 스크린의 선, 아래는 세기 [sin Nβ/(N sin β)]², β = (πd/λ) sin θ이다. 선은 d sin θ = mλ (36.5.1)에 있고 반폭은 λ/(N d cos θ) (36.5.4)다.
// 선이 화면 한 칸보다 좁아도 보이게 띠는 칸 안의 가장 밝은 값으로, 그래프는 선 둘레를 촘촘히 짚어 그린다. 두 파장의 띠 색은 두 빛을 더한 색이다.
import { lineAngle, halfWidth, gratingI } from './diffraction.js';
import { spectral, css, raster, sym, draggable, sig } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';

const NS = [2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 100, 200, 500, 1000];
const $ = id => document.getElementById(id);
const N = () => NS[+$('N').value], d = () => +$('d').value, lam = () => +$('lam').value / 1000, lam2 = () => +$('lam2').value / 1000, two = () => $('two').checked;
const DEG = Math.PI / 180;
let S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380)), nar = w < 700;
  const xL = Math.round((nar ? 0.3 : 0.24) * w), x0 = xL + 34 * K, x1 = w - 16 * K, xc = (x0 + x1) / 2, gx = deg => xc + (x1 - x0) / 2 * deg / 90;
  const by0 = 150, by1 = Math.round(by0 + (h - by0 - 80 * K) * 0.3),   // 띠는 읽기 칸 아래, 위에 차수 이름
  gy0 = by1 + 34 * K, gy1 = h - 40 * K, gyv = v => gy1 - (gy1 - gy0 - 8) * v;
  const pT = 136, pB = h - 16 * K, sc = Math.min(14, (xL - 40) / 12);   // px/µm
  el('defs').innerHTML = `
    <linearGradient id="g36-plate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3b434b"/><stop offset="0.5" stop-color="#5a646e"/><stop offset="1" stop-color="#2c3238"/></linearGradient>
    <linearGradient id="g36-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6670"/><stop offset="0.5" stop-color="#b4bcc4"/><stop offset="1" stop-color="#4c545d"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: '#f6f8fa' });
  el('rect', { x: 10, y: pT, width: xL - 20, height: pB - pT, rx: 6, fill: 'url(#g36-plate)', stroke: '#111' });
  const plate = el('g', { 'clip-path': 'url(#g36-clip)' });
  el('defs').innerHTML += `<clipPath id="g36-clip"><rect x="16" y="${pT}" width="${xL - 32}" height="${pB - pT}"/></clipPath>`;
  el('rect', { x: x0 - 6, y: by0 - 6, width: x1 - x0 + 12, height: by1 - by0 + 12, rx: 5, fill: 'url(#g36-steel)', stroke: '#111' });
  const band = raster(k, x0, by0, x1 - x0, by1 - by0, 1);
  const orders = el('g');
  el('rect', { x: x0, y: gy0, width: x1 - x0, height: gy1 - gy0, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 1.2 });
  for (const v of [0, 0.5, 1]) {
    el('line', { x1: x0 - 5, y1: gyv(v), x2: x0, y2: gyv(v), stroke: COLOR.ink });
    el('text', { x: x0 - 8, y: gyv(v) + 4.5 * K, 'text-anchor': 'end', 'font-size': 13 * K, fill: '#444' }).textContent = String(v);
  }
  for (let v = -90; v <= 90; v += 30) {
    el('line', { x1: gx(v), y1: gy1, x2: gx(v), y2: gy1 + 5, stroke: COLOR.ink });
    el('text', { x: gx(v), y: gy1 + 18 * K, 'text-anchor': 'middle', 'font-size': 13 * K, fill: '#444' }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: x1, y: gy1 + 34 * K, 'text-anchor': 'end', 'font-size': 14 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">θ</tspan> (°)';
  el('text', { x: x0 + 6, y: gy0 - 8 * K, 'font-size': 15 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan>/<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan><tspan font-size="0.7em" dy="3">m</tspan>';
  const c2 = el('polyline', { fill: 'none', stroke: COLOR.b, 'stroke-width': 1.8, 'stroke-linejoin': 'round' });
  const c1 = el('polyline', { fill: 'none', stroke: COLOR.a, 'stroke-width': 1.8, 'stroke-linejoin': 'round' });
  const lab = { d: sym(el, '#ffffff', 'd', '', 18 * K) };
  lab.d.setAttribute('stroke', '#1a1a1a');
  const gd = el('circle', { r: 8 * K, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5 });
  const pm = xL / 2;
  draggable($('scene'), gd, k.toSvg, { cursor: 'ew-resize', move(p) {
    const sp = S.odd ? p.x - pm : 2 * (p.x - pm), v = Math.round(Math.max(1, Math.min(10, sp / sc)) * 20) / 20;   // 손잡이 슬릿과 가운데 사이
    if (Math.abs(v - d()) > 1e-9) { $('d').value = v; update(); }
  } });
  S = { k, el, K, w, h, xL, x0, x1, gx, by0, by1, gy0, gy1, gyv, pT, pB, sc, pm, plate, band, orders, c1, c2, lab, gd, odd: false };
  update();
});

// 격자 판. 판 가운데에 슬릿을 d 간격으로 놓고 판에 들어가는 만큼(최대 N개) 그린다.
function grating() {
  const { el, K, plate, sc, pm, pT, pB, xL, lab } = S, sp = d() * sc, fit = Math.floor((xL - 36) / sp) + 1, n = Math.min(N(), fit);
  const col = two() ? css([0.5 * (spectral(+$('lam').value)[0] + spectral(+$('lam2').value)[0]), 0.5 * (spectral(+$('lam').value)[1] + spectral(+$('lam2').value)[1]), 0.5 * (spectral(+$('lam').value)[2] + spectral(+$('lam2').value)[2])].map(u => Math.min(1, 1.6 * u))) : css(spectral(+$('lam').value));
  plate.replaceChildren();
  const sT = pT + (pB - pT) * 0.18, sB = pB - (pB - pT) * 0.24, xs = pm - (n - 1) * sp / 2, sw = Math.max(1.2, Math.min(4, sp * 0.18));
  for (let i = 0; i < n; i++) el('rect', { x: xs + i * sp - sw / 2, y: sT, width: sw, height: sB - sT, fill: col }, plate);
  const i0 = Math.floor((n - 1) / 2), xa = xs + i0 * sp, xb = xa + sp, yD = sB + 18 * K;
  el('path', { d: `M${xa},${yD - 5}v10M${xa},${yD}H${xb}M${xb},${yD - 5}v10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, plate);
  S.k.set(lab.d, { x: (xa + xb) / 2, y: yD + 24 * K });
  S.odd = n % 2 === 1;
  S.k.set(S.gd, { cx: xb, cy: sB - 12 * K });
}

// θ(°)에서 세기. 두 파장이면 각각
function I1(deg) { return gratingI(N(), d(), lam(), deg * DEG); }
function I2(deg) { return gratingI(N(), d(), lam2(), deg * DEG); }
// 선 둘레를 촘촘히 짚은 θ(°) 표본
function samples(l) {
  const xs = [];
  for (let v = -90; v <= 90; v += 0.05) xs.push(v);
  for (let m = -Math.floor(d() / l); m <= Math.floor(d() / l); m++) {
    const q = lineAngle(m, d(), l); if (q === null) continue;
    const hw = halfWidth(N(), d(), l, q) / DEG;
    for (let j = -40; j <= 40; j++) { const v = q / DEG + j * hw / 8; if (v > -90 && v < 90) xs.push(v); }
  }
  return xs.sort((p, q) => p - q);
}

function pattern() {
  const { band, x0, x1, gx, gyv, c1, c2, el, orders, K, by0 } = S, W = x1 - x0, s1 = spectral(+$('lam').value), s2 = spectral(+$('lam2').value);
  // 띠. 칸마다 그 칸 안 표본의 가장 큰 세기. 선이 칸 안에 있으면 1
  const lines = l => { const o = []; for (let m = -Math.floor(d() / l); m <= Math.floor(d() / l); m++) { const q = lineAngle(m, d(), l); if (q !== null) o.push(q / DEG); } return o; };
  const L1 = lines(lam()), L2 = two() ? lines(lam2()) : [];
  const per = 180 / W;
  for (let c = 0; c < band.cw; c++) {
    const a0 = -90 + c * per, a1 = a0 + per;
    let m1 = 0, m2 = 0;
    for (let j = 0; j <= 4; j++) { const v = a0 + per * j / 4; m1 = Math.max(m1, I1(v)); if (two()) m2 = Math.max(m2, I2(v)); }
    if (L1.some(v => v >= a0 && v < a1)) m1 = 1;
    if (L2.some(v => v >= a0 && v < a1)) m2 = 1;
    const lin = [0, 1, 2].map(i => Math.min(1, s1[i] * m1 + s2[i] * m2));
    const o = lin.map(u => Math.round(255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055)));
    for (let r = 0; r < band.ch; r++) { const i = 4 * (r * band.cw + c); band.data[i] = o[0]; band.data[i + 1] = o[1]; band.data[i + 2] = o[2]; band.data[i + 3] = 255; }
  }
  band.put();
  const pts = (f, l) => samples(l).map(v => `${gx(v).toFixed(2)},${gyv(f(v)).toFixed(1)}`).join(' ');
  c1.setAttribute('points', pts(I1, lam()));
  c2.setAttribute('points', two() ? pts(I2, lam2()) : '');
  // 차수 이름(띠 위). 이웃 이름과 22 px 넘게 떨어진 것만
  orders.replaceChildren();
  el('text', { x: x0 - 10, y: by0 - 9 * K, 'text-anchor': 'end', 'font-size': 15 * K, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' }, orders).textContent = 'm';
  const ms = []; for (let m = -Math.floor(d() / lam()); m <= Math.floor(d() / lam()); m++) { const q = lineAngle(m, d(), lam()); if (q !== null) ms.push([m, gx(q / DEG)]); }
  const keep = [[null, x0 - 12 * K]], gap = 24 * K;   // 맨 왼쪽 m 이름 자리
  for (const [m, X] of ms.sort((p, q) => Math.abs(p[0]) - Math.abs(q[0]))) if (keep.every(([, Y]) => Math.abs(Y - X) > gap)) keep.push([m, X]);
  for (const [m, X] of keep.slice(1)) el('text', { x: X, y: by0 - 9 * K, 'text-anchor': 'middle', 'font-size': 14 * K, fill: '#333' }, orders).textContent = String(m).replace('-', '−');
}

function list(l) {
  const out = [];
  for (let m = 1; m <= 3; m++) { const q = lineAngle(m, d(), l); if (q === null) break; out.push(`\\theta_${m} = ${sig(q / DEG)}{}^\\circ`); }
  if (lineAngle(4, d(), l) !== null) out.push('\\ldots');
  return out.length ? out.join(',\\ ') : '\\text{없음}';
}

function update() {
  if (!S) return;
  $('lam2').disabled = !two();
  grating(); pattern();
  $('Nval').textContent = N();
  $('dval').innerHTML = tex(`${sig(d())}\\ \\mathrm{\\mu m}`);
  $('lamval').innerHTML = tex(`${$('lam').value}\\ \\mathrm{nm}`);
  $('lam2val').innerHTML = tex(`${$('lam2').value}\\ \\mathrm{nm}`);
  $('r1').innerHTML = tex(`\\textcolor{#840025}{${list(lam())}}`);
  $('r2').style.display = two() ? '' : 'none';
  $('r2').innerHTML = `${tex('\\lambda_2')} 선 ${tex(`\\textcolor{#840025}{${list(lam2())}}`)}`;
  const q = lineAngle(1, d(), lam());
  $('r3').innerHTML = q === null ? '' : tex(`\\Delta\\theta_\\text{hw} = ${sig(halfWidth(N(), d(), lam(), q) / DEG)}{}^\\circ\\ (m = 1)`);
  $('r3').style.display = q === null ? 'none' : '';
}

for (const id of ['N', 'd', 'lam', 'lam2']) $(id).addEventListener('input', update);
$('two').addEventListener('change', update);
