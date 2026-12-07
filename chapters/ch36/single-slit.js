// 36장 "단일 슬릿 회절" 시뮬레이션. 위에서 본 폭 a인 슬릿과 먼 스크린.
// 왼쪽 빛 그림(캔버스)은 한 순간의 전기장 E를 빛의 색으로 그린 것이고 밝기는 E²에 비례한다. 슬릿 안의 점마다 원형 파동을 내보내
// 더한 것(하위헌스 원리)이라 슬릿 가까이에서는 빛줄기가 곧게 가다 멀어지며 퍼진다. a와 λ는 같은 배율로 그린다.
// 점선은 극소 방향 a sin θ = mλ (36.1.3)이고 굵은 점선은 점 P 쪽이다. 오른쪽 스크린 C와 그래프는 각 θ를 세로축으로 한 먼 스크린의 무늬이고
// 세기는 I/I_m = (sin α/α)² (36.2.2), α = (πa/λ) sin θ (36.2.3)다. P는 스크린이나 그래프를 위아래로 끌어 옮긴다.
import { slitMin, singleI } from './diffraction.js';
import { spectral, rgb255, raster, sym, draggable, sig } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';

const $ = id => document.getElementById(id);
const lam = () => +$('lam').value / 1000, a = () => +$('a').value, thP = () => +$('th').value * Math.PI / 180;
const CF = 0.3, A_MAX = 10;   // 빛의 속력 (µm/fs), 슬릿 폭 최대 (µm)
let t = 0, S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380)), nar = w < 700;
  const xw = Math.round((nar ? 0.5 : 0.56) * w), xb = Math.round(0.2 * w), xs = Math.round((nar ? 0.62 : 0.7) * w), sw = (nar ? 18 : 30) * K, yc = h / 2;
  const Sc = Math.min((h - 60) / (A_MAX + 1), (xw - xb) / 10);   // px/µm
  const sT = 38 * K, sB = h - 34 * K, ysc = (sT + sB) / 2, Ys = deg => ysc - deg * (sB - sT) / 180;
  el('defs').innerHTML = `
    <clipPath id="s36-clip"><rect x="0" y="0" width="${xw}" height="${h}"/></clipPath>
    <linearGradient id="s36-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#f9fafc"/></linearGradient>
    <linearGradient id="s36-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6670"/><stop offset="0.5" stop-color="#b4bcc4"/><stop offset="1" stop-color="#4c545d"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#s36-room)' });
  const field = raster(k, 0, 0, xw, h, 4);
  const g = { plate: el('g'), rays: el('g', { 'clip-path': 'url(#s36-clip)' }) };
  el('path', { d: `M${xw + 14 * K},${yc - 26 * K} l${8 * K},${-8 * K} l${-8 * K},${-8 * K} M${xw + 24 * K},${yc - 26 * K} l${8 * K},${-8 * K} l${-8 * K},${-8 * K}`, fill: 'none', stroke: '#8a8a8a', 'stroke-width': 1.5 });
  // 스크린 C와 θ 눈금
  el('rect', { x: xs - 4, y: sT - 4, width: sw + 8, height: sB - sT + 8, rx: 3, fill: 'url(#s36-steel)', stroke: '#2b3036' });
  const scr = raster(k, xs, sT, sw, sB - sT, 1);
  el('text', { x: xs + sw / 2, y: sT - 16 * K, 'text-anchor': 'middle', 'font-size': 17 * K, 'font-family': 'Times New Roman, serif' }).textContent = 'C';
  for (let v = -90; v <= 90; v += 30) {
    el('line', { x1: xs - 12 * K, y1: Ys(v), x2: xs - 4, y2: Ys(v), stroke: COLOR.ink });
    el('text', { x: xs - 15 * K, y: Ys(v) + 4.5 * K, 'text-anchor': 'end', 'font-size': 13 * K, fill: '#444' }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: xs - 15 * K, y: sT - 22 * K, 'text-anchor': 'end', 'font-size': 14 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">θ</tspan> (°)';
  const gL = xs + sw + (nar ? 24 : 40) * K, gR = w - 18 * K, gx = v => gL + (gR - gL) * v;
  el('rect', { x: gL, y: sT, width: gR - gL, height: sB - sT, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 1.2 });
  for (const v of [0, 0.25, 0.5, 0.75, 1]) {
    el('line', { x1: gx(v), y1: sB, x2: gx(v), y2: sB + 5, stroke: COLOR.ink });
    el('text', { x: gx(v), y: sB + 18 * K, 'text-anchor': 'middle', 'font-size': 13 * K, fill: '#444' }).textContent = String(v);
  }
  el('text', { x: gR, y: sT - 16 * K, 'text-anchor': 'end', 'font-size': 15 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan>/<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan><tspan font-size="0.7em" dy="3">m</tspan>';
  const mins = el('g'), curve = el('polyline', { fill: 'none', stroke: COLOR.a, 'stroke-width': 2.2, 'stroke-linejoin': 'round' });
  const pLine = el('line', { x1: xs - 4, x2: gR, stroke: COLOR.ink, 'stroke-width': 1.2, 'stroke-dasharray': '4 3', 'pointer-events': 'none' });
  const pDot = el('circle', { r: 5 * K, fill: COLOR.a, stroke: '#ffffff', 'stroke-width': 1.5, 'pointer-events': 'none' });
  const pLab = sym(el, COLOR.ink, 'P', '', 18 * K);
  const hit = el('rect', { x: xs - 6, y: sT, width: gR - xs + 6, height: sB - sT, fill: '#ffffff', 'fill-opacity': 0 });
  const grip = el('circle', { cx: xs + sw / 2, r: 8 * K, fill: '#ffffff', 'fill-opacity': 0.85, stroke: COLOR.ink, 'stroke-width': 2.5 });
  const move = p => { const v = Math.max(-90, Math.min(90, Math.round((ysc - p.y) * 180 / (sB - sT) * 10) / 10)); if (Math.abs(v - +$('th').value) > 1e-9) { $('th').value = v; update(); } };
  draggable($('scene'), hit, k.toSvg, { cursor: 'ns-resize', move });
  draggable($('scene'), grip, k.toSvg, { cursor: 'ns-resize', move });
  S = { k, el, K, w, h, xw, xb, xs, sw, yc, ysc, Sc, sT, sB, Ys, gx, gL, gR, field, scr, g, mins, curve, pLine, pDot, pLab, grip,
    lab: { a: sym(el, COLOR.ink, 'a', '', 18 * K), th: sym(el, COLOR.ink, 'θ', '', 18 * K) } };
  S.lab.a.setAttribute('text-anchor', 'end');
  update();
});

function plate() {
  const { el, K, xb, xw, yc, h, Sc, g, lab } = S, half = a() * Sc / 2, bw = 8;
  g.plate.replaceChildren(); g.rays.replaceChildren();
  for (const [p, q] of [[0, yc - half], [yc + half, h]]) el('rect', { x: xb - bw / 2, y: p, width: bw, height: q - p, fill: 'url(#s36-steel)', stroke: '#2b3036', 'stroke-width': 1 }, g.plate);
  const xd = xb - 30 * K;
  el('path', { d: `M${xd - 5},${yc - half}h10M${xd},${yc - half}V${yc + half}M${xd - 5},${yc + half}h10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, g.plate);
  S.k.set(lab.a, { x: xd - 8, y: yc + 6 * K });
  el('text', { x: xb + 10, y: h - 10 * K, 'font-size': 17 * K, 'font-family': 'Times New Roman, serif', fill: '#ffffff' }, g.plate).textContent = 'B';
  const halo = (d, w, dash, op = 1) => { el('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': w + 3, 'stroke-opacity': 0.8 * op }, g.rays); el('path', { d, fill: 'none', stroke: COLOR.ink, 'stroke-width': w, 'stroke-opacity': op, ...(dash ? { 'stroke-dasharray': dash } : {}) }, g.rays); };
  const R = Math.hypot(xw, h);
  // 극소 방향(가는 점선)
  for (let m = 1; m <= 6; m++) {
    const q = slitMin(m, a(), lam()); if (q === null) break;
    for (const s of [1, -1]) halo(`M${xb},${yc}l${R * Math.cos(q)},${-s * R * Math.sin(q)}`, 1, '2 5', 0.8);
  }
  halo(`M${xb},${yc}H${xw}`, 1.2, '6 5');
  const p = thP();
  halo(`M${xb},${yc}l${R * Math.cos(p)},${-R * Math.sin(p)}`, 2, '8 5');
  const ar = 120 * K, as = Math.min(0, -p), ae = Math.max(0, -p);
  if (Math.abs(p) > 1e-3) halo(`M${xb + ar * Math.cos(as)},${yc + ar * Math.sin(as)}A${ar},${ar} 0 0 1 ${xb + ar * Math.cos(ae)},${yc + ar * Math.sin(ae)}`, 1.5);
  const lr = ar + 14 * K;
  S.k.set(lab.th, { x: xb + lr * Math.cos(-p / 2), y: yc + lr * Math.sin(-p / 2) + 6 * K + (Math.abs(p) < 0.12 ? -Math.sign(p || 1) * 14 * K : 0) });
}

function pattern() {
  const { scr, sT, sB, gx, curve, Ys, ysc, el, mins, gL, gR } = S, col = spectral(+$('lam').value), H = sB - sT;
  const I = deg => singleI(a(), lam(), deg * Math.PI / 180);
  for (let r = 0; r < scr.ch; r++) {
    const c = rgb255(col, I((ysc - (sT + r + 0.5)) * 180 / H));
    for (let q = 0; q < scr.cw; q++) { const i = 4 * (r * scr.cw + q); scr.data[i] = c[0]; scr.data[i + 1] = c[1]; scr.data[i + 2] = c[2]; scr.data[i + 3] = 255; }
  }
  scr.put();
  const pts = [];
  for (let Y = sT; Y <= sB; Y += 0.5) pts.push(`${gx(I((ysc - Y) * 180 / H)).toFixed(1)},${Y.toFixed(1)}`);
  curve.setAttribute('points', pts.join(' '));
  mins.replaceChildren();
  for (let m = 1; m <= 40; m++) {
    const q = slitMin(m, a(), lam()); if (q === null) break;
    for (const s of [1, -1]) el('line', { x1: gL, x2: gR, y1: Ys(s * q * 180 / Math.PI), y2: Ys(s * q * 180 / Math.PI), stroke: '#c8c8c8', 'stroke-width': 1 }, mins);
  }
  const Y = Ys(+$('th').value);
  S.k.set(S.pLine, { y1: Y, y2: Y }); S.k.set(S.pDot, { cx: gx(I(+$('th').value)), cy: Y }); S.k.set(S.grip, { cy: Y });
  S.k.set(S.pLab, { x: S.xs + S.sw + 16 * S.K, y: Y + (Y < sT + 24 ? 20 : -8) * S.K });
}

// 한 순간의 빛 그림. 슬릿 안 점 n개(파장의 4분의 1 간격, 6–40개)의 원형 파동을 더한다. 밝기 E²은 슬릿 정면에서 1이다.
function draw() {
  if (!S) return;
  const { field, Sc, xb, yc } = S, col = spectral(+$('lam').value), l = lam(), aa = a();
  const kk = 2 * Math.PI / l, ct = CF * t, c = field.cell, cw = field.cw, data = field.data, ph0 = kk * (xb / Sc - ct);
  const n = Math.max(6, Math.min(40, Math.round(4 * aa / l))), ys = [];
  for (let j = 0; j < n; j++) ys.push((yc + (j + 0.5 - n / 2) * aa * Sc / n) / Sc);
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
  $('tval').innerHTML = tex(`t = ${t.toFixed(2)}\\ \\mathrm{fs}`);
}

function update() {
  if (!S) return;
  plate(); pattern();
  const q = slitMin(1, a(), lam());
  $('aval').innerHTML = tex(`${sig(a())}\\ \\mathrm{\\mu m}`);
  $('lamval').innerHTML = tex(`${$('lam').value}\\ \\mathrm{nm}`);
  $('thval').innerHTML = tex(`${sig(+$('th').value)}{}^\\circ`);
  $('t1val').innerHTML = q === null ? `${tex('\\textcolor{#840025}{\\theta_1}')} 없음` : tex(`\\textcolor{#840025}{\\theta_1 = ${sig(q * 180 / Math.PI)}{}^\\circ}`);
  $('alval').innerHTML = tex(`a/\\lambda = ${sig(a() / lam())}`);
  $('Ival').innerHTML = tex(`I/I_m = ${sig(singleI(a(), lam(), thP()))}`);
  draw();
}

clock({ step(dt) { t += dt; draw(); return true; }, reset() { t = 0; draw(); } });
for (const id of ['a', 'lam', 'th']) $(id).addEventListener('input', update);
