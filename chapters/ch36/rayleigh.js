// 36장 "레일리 기준" 시뮬레이션. 각간격 θ인 두 점 광원을 지름 d인 원형 렌즈로 본다.
// 왼쪽 그림은 두 광원과 렌즈이고 각 θ는 보기 쉽게 키워 그렸다(θ에 비례). 오른쪽 위는 렌즈가 만든 상으로 광원마다 에어리 무늬
// [2J1(x)/x]², x = (πd/λ) sin φ를 빛의 색으로 그려 더한 것이고(φ는 광원 상 중심에서 잰 각) 첫 어두운 고리는 sin φ = 1.22 λ/d (36.3.1)다.
// 오른쪽 아래는 두 상의 중심을 지나는 선의 세기로 점선이 각 광원, 실선이 합이다. 가로축은 두 그림이 같은 각 배율이다.
// θ_R = 1.22 λ/d (36.3.3)보다 θ가 크면 두 봉우리가 갈라져 구별되고 작으면 한 덩어리가 된다. 오른쪽 상을 좌우로 끌어 θ를 바꾼다.
import { rayleigh, airy } from './diffraction.js';
import { spectral, css, rgb255, raster, sym, draggable, sig } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';

const $ = id => document.getElementById(id);
const sep = () => +$('sep').value * 1e-4, dm = () => +$('d').value * 1e-3, lam = () => +$('lam').value * 1e-9;   // rad, m, m
const SPAN = 1.0e-3, SEP_MAX = 6e-4;   // 오른쪽 그림 가로 전체 각 (rad), θ 최대
// 에어리 세기 표(x = 0–120, 0.02 간격)
const LUT = []; for (let i = 0; i <= 6000; i++) LUT.push(airy(i * 0.02));
const ai = x => { const u = Math.abs(x) / 0.02, i = Math.floor(u); return i >= 6000 ? 0 : LUT[i] + (LUT[i + 1] - LUT[i]) * (u - i); };
let S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380)), nar = w < 700;
  const xL = Math.round((nar ? 0.3 : 0.32) * w), px0 = xL + 24 * K, px1 = w - 16 * K, xc = (px0 + px1) / 2, kx = (px1 - px0) / SPAN;   // px/rad
  const iy0 = 14 * K, iy1 = Math.round(iy0 + (h - 60 * K) * 0.52), gy0 = iy1 + 34 * K, gy1 = h - 40 * K;
  el('defs').innerHTML = `
    <linearGradient id="r36-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d2733"/><stop offset="1" stop-color="#36465a"/></linearGradient>
    <linearGradient id="r36-lens" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fc8d6"/><stop offset="0.5" stop-color="#eef8fb"/><stop offset="1" stop-color="#9fc8d6"/></linearGradient>
    <linearGradient id="r36-steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5d6670"/><stop offset="0.5" stop-color="#b4bcc4"/><stop offset="1" stop-color="#4c545d"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: xL, height: h, fill: 'url(#r36-room)' });
  el('rect', { x: xL, y: 0, width: w - xL, height: h, fill: '#f6f8fa' });
  // 상 그림 틀
  el('rect', { x: px0 - 6, y: iy0 - 6, width: px1 - px0 + 12, height: iy1 - iy0 + 12, rx: 5, fill: 'url(#r36-steel)', stroke: '#111' });
  const img = raster(k, px0, iy0, px1 - px0, iy1 - iy0, 2);
  const line = el('line', { x1: px0, x2: px1, y1: (iy0 + iy1) / 2, y2: (iy0 + iy1) / 2, stroke: '#ffffff', 'stroke-opacity': 0.5, 'stroke-dasharray': '3 5', 'pointer-events': 'none' });
  // 세기 그래프
  el('rect', { x: px0, y: gy0, width: px1 - px0, height: gy1 - gy0, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 1.2 });
  const gyv = v => gy1 - (gy1 - gy0 - 8) * v / 2;
  for (const v of [0, 1, 2]) {
    el('line', { x1: px0 - 5, y1: gyv(v), x2: px0, y2: gyv(v), stroke: COLOR.ink });
    el('text', { x: px0 - 8, y: gyv(v) + 4.5 * K, 'text-anchor': 'end', 'font-size': 13 * K, fill: '#444' }).textContent = String(v);
  }
  for (let v = -4; v <= 4; v += 2) {
    const X = xc + v * 1e-4 * kx;
    el('line', { x1: X, y1: gy1, x2: X, y2: gy1 + 5, stroke: COLOR.ink });
    el('text', { x: X, y: gy1 + 18 * K, 'text-anchor': 'middle', 'font-size': 13 * K, fill: '#444' }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: px1, y: gy1 + 34 * K, 'text-anchor': 'end', 'font-size': 14 * K }).innerHTML = '각 (10<tspan font-size="0.7em" dy="-6">−4</tspan><tspan dy="6"> rad)</tspan>';
  el('text', { x: px0 + 6, y: gy0 - 8 * K, 'font-size': 15 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan>/<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan><tspan font-size="0.7em" dy="3">m</tspan>';
  const c1 = el('polyline', { fill: 'none', stroke: COLOR.a, 'stroke-width': 1.8, 'stroke-dasharray': '6 4' }), c2 = el('polyline', { fill: 'none', stroke: COLOR.b, 'stroke-width': 1.8, 'stroke-dasharray': '6 4' });
  const sum = el('polyline', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 2.6, 'stroke-linejoin': 'round' });
  const brk = { th: el('path', { fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }), R: el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.5 }) };
  const lab = { th: sym(el, '#ffffff', 'θ', '', 18 * K), R: sym(el, COLOR.ink, 'θ', 'R', 18 * K), d: sym(el, '#ffffff', 'd', '', 18 * K), th2: sym(el, '#ffffff', 'θ', '', 18 * K) };
  lab.th.setAttribute('stroke', '#1a1a1a'); lab.d.setAttribute('stroke', '#1a1a1a'); lab.th2.setAttribute('stroke', '#1a1a1a');
  lab.R.querySelector('tspan').setAttribute('font-style', 'normal');
  // 왼쪽 두 광원과 렌즈
  const left = el('g');
  const hit = el('rect', { x: px0, y: iy0, width: px1 - px0, height: iy1 - iy0, fill: '#ffffff', 'fill-opacity': 0, style: 'cursor: ew-resize' });
  draggable($('scene'), hit, k.toSvg, { cursor: 'ew-resize', move(p) {
    const v = Math.max(0, Math.min(6, Math.round(2 * (p.x - xc) / kx / 1e-4 / 0.05) * 0.05));
    if (Math.abs(v - +$('sep').value) > 1e-9) { $('sep').value = v; update(); }
  } });
  S = { k, el, K, w, h, xL, px0, px1, xc, kx, iy0, iy1, gy0, gy1, gyv, img, c1, c2, sum, brk, lab, left };
  update();
});

function leftScene() {
  const { el, K, xL, h, left, lab } = S, top = 140, ym = (top + h) / 2, xs = 26 * K, xl = xL - 50 * K;
  left.replaceChildren();
  const half = Math.atan(sep() / SEP_MAX * Math.tan(15 * Math.PI / 180)), dy = (xl - xs) * Math.tan(half);
  const lh = dm() / 10e-3 * Math.min(h - top - 30, 260 * K) / 2, col = css(spectral(+$('lam').value));
  for (const s of [-1, 1]) {
    el('line', { x1: xs, y1: ym + s * dy, x2: xl, y2: ym, stroke: col, 'stroke-width': 2, 'stroke-opacity': 0.8 }, left);
  }
  el('path', { d: `M${xl},${ym - lh} Q${xl + 26 * K},${ym} ${xl},${ym + lh} Q${xl - 26 * K},${ym} ${xl},${ym - lh}Z`, fill: 'url(#r36-lens)', stroke: '#c9d7de', 'stroke-width': 1.2, opacity: 0.95 }, left);
  for (const s of [-1, 1]) {
    el('circle', { cx: xs, cy: ym + s * dy, r: 10 * K, fill: col, opacity: 0.35 }, left);
    el('circle', { cx: xs, cy: ym + s * dy, r: 5 * K, fill: '#F0E442', stroke: '#000000', 'stroke-width': 1 }, left);
  }
  const ar = Math.min(110 * K, (xl - xs) * 0.6);
  if (half > 0.004) el('path', { d: `M${xl - ar * Math.cos(half)},${ym - ar * Math.sin(half)}A${ar},${ar} 0 0 0 ${xl - ar * Math.cos(half)},${ym + ar * Math.sin(half)}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.4 }, left);
  S.k.set(lab.th2, { x: xl - ar - 14 * K, y: ym + 6 * K });
  lab.th2.style.display = half > 0.004 ? '' : 'none';
  const xd = xl + 22 * K;
  el('path', { d: `M${xd - 5},${ym - lh}h10M${xd},${ym - lh}V${ym + lh}M${xd - 5},${ym + lh}h10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, left);
  S.k.set(lab.d, { x: xd + 14 * K, y: ym + 6 * K });
}

function picture() {
  const { img, px0, iy0, iy1, xc, kx, gyv, K } = S, col = spectral(+$('lam').value), q = Math.PI * dm() / lam(), th = sep();
  const cy = (iy0 + iy1) / 2, x1 = xc - th / 2 * kx, x2 = xc + th / 2 * kx;
  const I = (X, Y) => ai(q * Math.hypot(X - x1, Y - cy) / kx) + ai(q * Math.hypot(X - x2, Y - cy) / kx);
  let top = 0; for (let X = S.px0; X <= S.px1; X += 1) top = Math.max(top, I(X, cy));
  const lut = []; for (let i = 0; i <= 128; i++) lut.push(rgb255(col, i / 128));
  for (let r = 0; r < img.ch; r++) {
    const Y = iy0 + (r + 0.5) * img.cell;
    for (let c = 0; c < img.cw; c++) {
      const o = lut[Math.round(Math.min(1, I(px0 + (c + 0.5) * img.cell, Y) / top) * 128)], i = 4 * (r * img.cw + c);
      img.data[i] = o[0]; img.data[i + 1] = o[1]; img.data[i + 2] = o[2]; img.data[i + 3] = 255;
    }
  }
  img.put();
  const p1 = [], p2 = [], ps = [];
  for (let X = S.px0; X <= S.px1; X += 1) {
    const a = ai(q * (X - x1) / kx), b = ai(q * (X - x2) / kx);
    p1.push(`${X},${gyv(a).toFixed(1)}`); p2.push(`${X},${gyv(b).toFixed(1)}`); ps.push(`${X},${gyv(a + b).toFixed(1)}`);
  }
  S.c1.setAttribute('points', p1.join(' ')); S.c2.setAttribute('points', p2.join(' ')); S.sum.setAttribute('points', ps.join(' '));
  // θ 괄호(상 아래쪽)와 θ_R 괄호(그래프 위쪽, 왼쪽 상 중심부터 그 첫 극소까지)
  const yb = iy1 - 18 * K, R = rayleigh(lam(), dm()) * kx, yr = S.gy0 + 16 * K;
  S.brk.th.setAttribute('d', `M${x1},${yb - 5}v10M${x1},${yb}H${x2}M${x2},${yb - 5}v10`);
  S.brk.th.style.display = S.lab.th.style.display = th > 0 ? '' : 'none';
  S.k.set(S.lab.th, { x: (x1 + x2) / 2, y: yb - 8 * K });
  S.brk.R.setAttribute('d', `M${x1},${yr - 5}v10M${x1},${yr}H${x1 + R}M${x1 + R},${yr - 5}v10`);
  S.k.set(S.lab.R, { x: x1 + R + 18 * K, y: yr + 6 * K });
}

function update() {
  if (!S) return;
  leftScene(); picture();
  const R = rayleigh(lam(), dm()), r = sep() / R;
  $('sepval').innerHTML = tex(`${sig(sep())}\\ \\mathrm{rad}`);
  $('dval').innerHTML = tex(`${sig(+$('d').value)}\\ \\mathrm{mm}`);
  $('lamval').innerHTML = tex(`${$('lam').value}\\ \\mathrm{nm}`);
  $('thv').innerHTML = tex(`\\theta = ${sig(sep())}\\ \\mathrm{rad}`);
  $('thR').innerHTML = tex(`\\textcolor{#840025}{\\theta_\\text{R} = ${sig(R)}\\ \\mathrm{rad}}`);
  $('ratio').innerHTML = `${tex(`\\theta/\\theta_\\text{R} = ${sig(r)}`)} ${Math.abs(r - 1) < 0.02 ? '겨우 구별됨' : r > 1 ? '구별됨' : '구별 안 됨'}`;
}

for (const id of ['sep', 'd', 'lam']) $(id).addEventListener('input', update);
