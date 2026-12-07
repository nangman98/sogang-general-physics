// 35장 "영의 간섭 실험" 시뮬레이션. 위에서 본 이중 슬릿과 스크린.
// 왼쪽 빛 그림(캔버스)은 한 순간의 전기장 E를 빛의 색으로 그린 것이고 밝기는 E²에 비례한다. 평면파가 슬릿판 B에 닿으면
// 두 슬릿 S1, S2가 같은 위상의 원형 파동을 내고 두 파동이 겹쳐 보강(밝은 줄)과 상쇄(어두운 줄)가 번갈아 나타난다.
// 이 부분은 d와 λ를 같은 배율로 그려서 밝은 줄이 실제 각 θ로 뻗는다. 스크린 C는 거리 D에 있고(사이를 끊어 그림) 세로축은 실제 y (cm)다.
// 스크린의 무늬와 오른쪽 그래프는 I = 4I0 cos²(φ/2) (35.3.3), φ = (2πd/λ) sin θ (35.3.4), tan θ = y/D로 그린다. S2를 가리면 세기가 I0로 고르다.
// 점 P는 스크린이나 그래프를 위아래로 끌어 옮긴다. 슬릿 옆에 P로 가는 두 광선 r1, r2와 경로차 ΔL = d sin θ (35.2.1)를 그린다.
import { youngI, pathDiff, C } from './light.js';
import { spectral, rgb255, css, raster, sym, draggable, sig } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';

const $ = id => document.getElementById(id);
const lam = () => +$('lam').value / 1000, d = () => +$('d').value, D = () => +$('D').value, yP = () => +$('y').value, cover = () => $('cover').checked;
const CF = C * 1e-9, Y_MAX = 50, D_MAX = 10;   // µm/fs, 스크린 반높이 (cm), 슬릿 간격 최대 (µm)
const th = () => Math.atan(yP() / 100 / D());
let t = 0, S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380));
  const nar = w < 700, xw = Math.round((nar ? 0.5 : 0.56) * w), xb = Math.round(0.2 * w), xs = Math.round((nar ? 0.62 : 0.72) * w), sw = (nar ? 18 : 30) * K, yc = (h - 30 * K) / 2;
  const Sc = Math.min((h - 30 * K - 40) / D_MAX, (xw - xb) / 12);   // px/µm
  const sT = 38 * K, sB = h - 34 * K, ysc = (sT + sB) / 2, Ys = y => ysc - y * (sB - sT) / 2 / Y_MAX;   // 스크린 세로 좌표
  el('defs').innerHTML = `
    <linearGradient id="y35-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#f9fafc"/></linearGradient>
    <clipPath id="y35-clip"><rect x="0" y="0" width="${xw}" height="${h - 30 * K}"/></clipPath>
    <linearGradient id="y35-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6670"/><stop offset="0.5" stop-color="#b4bcc4"/><stop offset="1" stop-color="#4c545d"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#y35-room)' });
  const hf = h - 30 * K, field = raster(k, 0, 0, xw, hf, 3);   // 빛 그림 아래 띠에 거리 D 치수선
  const g = { over: el('g'), plate: el('g'), rays: el('g', { 'clip-path': 'url(#y35-clip)' }), screen: el('g'), graph: el('g') };
  // 끊긴 거리 D. 빛 그림 오른쪽 끝의 물결선과 아래 치수선
  
  el('path', { d: `M${xw + 14 * K},${yc - 26 * K} l${8 * K},${-8 * K} l${-8 * K},${-8 * K} M${xw + 24 * K},${yc - 26 * K} l${8 * K},${-8 * K} l${-8 * K},${-8 * K}`, fill: 'none', stroke: '#8a8a8a', 'stroke-width': 1.5 });
  const yD = h - 14 * K;
  const cD = (xb + xw) / 2;
  el('path', { d: `M${xb},${yD - 5 * K}v${10 * K}M${xb},${yD}H${cD - 58 * K}M${cD + 58 * K},${yD}H${xs}M${xs},${yD - 5 * K}v${10 * K}`, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.3 });
  el('rect', { x: xw - 8 * K, y: yD - 6 * K, width: 46 * K, height: 12 * K, fill: '#f6f8fa' });
  el('path', { d: `M${xw - 6 * K},${yD + 6 * K} l${8 * K},${-12 * K} M${xw + 28 * K},${yD + 6 * K} l${8 * K},${-12 * K}`, stroke: COLOR.ink, 'stroke-width': 1.3 });
  const Dlab = el('text', { x: cD, y: yD + 6 * K, 'text-anchor': 'middle', 'font-size': 17 * K, 'font-family': 'Times New Roman, serif', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' });
  // 스크린 C(무늬를 캔버스로) 테두리와 이름
  el('rect', { x: xs - 4, y: sT - 4, width: sw + 8, height: sB - sT + 8, rx: 3, fill: 'url(#y35-steel)', stroke: '#2b3036' });
  const scr = raster(k, xs, sT, sw, sB - sT, 1);
  el('text', { x: xs + sw / 2, y: sT - 16 * K, 'text-anchor': 'middle', 'font-size': 17 * K, 'font-family': 'Times New Roman, serif' }).textContent = 'C';
  // y 눈금(cm)
  for (let v = -Y_MAX; v <= Y_MAX; v += 25) {
    el('line', { x1: xs - 12 * K, y1: Ys(v), x2: xs - 4, y2: Ys(v), stroke: COLOR.ink });
    el('text', { x: xs - 15 * K, y: Ys(v) + 4.5 * K, 'text-anchor': 'end', 'font-size': 13 * K, fill: '#444' }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: xs - 15 * K, y: sT - 22 * K, 'text-anchor': 'end', 'font-size': 14 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">y</tspan> (cm)';
  // 세기 그래프 I/I0 (가로)
  const gL = xs + sw + (nar ? 24 : 40) * K, gR = w - 18 * K, gx = v => gL + (gR - gL) * v / 4;
  el('rect', { x: gL, y: sT, width: gR - gL, height: sB - sT, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 1.2 });
  for (const v of [0, 1, 2, 3, 4]) {
    el('line', { x1: gx(v), y1: sB, x2: gx(v), y2: sB + 5, stroke: COLOR.ink });
    el('text', { x: gx(v), y: sB + 18 * K, 'text-anchor': 'middle', 'font-size': 13 * K, fill: '#444' }).textContent = String(v);
  }
  el('text', { x: gR, y: sT - 16 * K, 'text-anchor': 'end', 'font-size': 15 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan>/<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan><tspan font-size="0.7em" dy="3">0</tspan>';
  const curve = el('polyline', { fill: 'none', stroke: COLOR.a, 'stroke-width': 2.2, 'stroke-linejoin': 'round' });
  // P 표시. 스크린과 그래프를 가로지르는 점선, 스크린 위 손잡이, 그래프 위 점
  const pLine = el('line', { x1: xs - 4, x2: gR, stroke: COLOR.ink, 'stroke-width': 1.2, 'stroke-dasharray': '4 3', 'pointer-events': 'none' });
  const pDot = el('circle', { r: 5 * K, fill: COLOR.a, stroke: '#ffffff', 'stroke-width': 1.5, 'pointer-events': 'none' });
  const pLab = sym(el, COLOR.ink, 'P', '', 18 * K);
  const hit = el('rect', { x: xs - 6, y: sT, width: gR - xs + 6, height: sB - sT, fill: '#ffffff', 'fill-opacity': 0 });
  const grip = el('circle', { cx: xs + sw / 2, r: 8 * K, fill: '#ffffff', 'fill-opacity': 0.85, stroke: COLOR.ink, 'stroke-width': 2.5 });
  const move = p => { const v = Math.max(-Y_MAX, Math.min(Y_MAX, Math.round((ysc - p.y) * 2 * Y_MAX / (sB - sT) / 0.05) * 0.05)); if (Math.abs(v - yP()) > 1e-9) { $('y').value = v; update(); } };
  draggable($('scene'), hit, k.toSvg, { cursor: 'ns-resize', move });
  draggable($('scene'), grip, k.toSvg, { cursor: 'ns-resize', move });
  S = { k, el, K, w, h: hf, xw, xb, xs, sw, yc, ysc, Sc, sT, sB, Ys, gx, field, scr, g, Dlab, curve, pLine, pDot, pLab, grip,
    lab: { S1: sym(el, COLOR.ink, 'S', '1', 18 * K), S2: sym(el, COLOR.ink, 'S', '2', 18 * K), d: sym(el, COLOR.ink, 'd', '', 18 * K),
      th: sym(el, COLOR.ink, 'θ', '', 18 * K), dL: sym(el, COLOR.b, 'ΔL', '', 17 * K), r1: sym(el, COLOR.ink, 'r', '1', 17 * K), r2: sym(el, COLOR.ink, 'r', '2', 17 * K) } };
  for (const key of ['S1', 'S2']) S.lab[key].setAttribute('text-anchor', 'end');
  S.lab.d.setAttribute('text-anchor', 'end');
  update();
});

// 슬릿 두 개의 화면 y(위가 S2)
function slitY() { return [S.yc + d() * S.Sc / 2, S.yc - d() * S.Sc / 2]; }

// 슬릿판, 광선, 경로차. 매개변수가 바뀔 때만 다시 그린다.
function plate() {
  const { el, K, xb, xw, yc, h, Sc, g, lab } = S, [y1, y2] = slitY(), gap = 2.5;
  g.plate.replaceChildren(); g.rays.replaceChildren();
  const bw = 8, segs = [[0, y2 - gap], [y2 + gap, y1 - gap], [y1 + gap, h]];
  for (const [a, b] of segs) if (b > a) el('rect', { x: xb - bw / 2, y: a, width: bw, height: b - a, fill: 'url(#y35-steel)', stroke: '#2b3036', 'stroke-width': 1 }, g.plate);
  if (cover()) el('rect', { x: xb - bw / 2 - 9, y: y2 - 9, width: 9, height: 18, rx: 2, fill: '#2b3036', stroke: '#111' }, g.plate);
  el('text', { x: xb + 10, y: h - 10 * K, 'font-size': 17 * K, 'font-family': 'Times New Roman, serif', fill: '#ffffff' }, g.plate).textContent = 'B';
  // 이름. 슬릿 사이가 좁으면 바깥으로 벌린다
  const spread = Math.max(0, (22 * K - (y1 - y2)) / 2);
  S.k.set(lab.S2, { x: xb - 10, y: y2 - spread + 6 * K }); S.k.set(lab.S1, { x: xb - 10, y: y1 + spread + 6 * K });
  const xd = xb - 44 * K;
  el('path', { d: `M${xd - 5},${y2}h10M${xd},${y2}V${y1}M${xd - 5},${y1}h10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, g.plate);
  S.k.set(lab.d, { x: xd - 8, y: yc + 6 * K });
  // 가운데 축과 P 쪽 방향, 각 θ
  const a = th(), ux = Math.cos(a), uy = -Math.sin(a), R = xw - xb - 6;
  const halo = (d, w, color, dash) => { el('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': w + 3, 'stroke-opacity': 0.9 }, g.rays); el('path', { d, fill: 'none', stroke: color, 'stroke-width': w, ...(dash ? { 'stroke-dasharray': dash } : {}) }, g.rays); };
  halo(`M${xb},${yc}H${xw - 4}`, 1.2, COLOR.ink, '6 5');
  halo(`M${xb},${yc}L${xb + ux * R},${yc + uy * R}`, 1.2, COLOR.ink, '6 5');
  const ar = 150 * K, as = Math.min(0, -a), ae = Math.max(0, -a);
  if (Math.abs(a) > 1e-3) halo(`M${xb + ar * Math.cos(as)},${yc + ar * Math.sin(as)}A${ar},${ar} 0 0 1 ${xb + ar * Math.cos(ae)},${yc + ar * Math.sin(ae)}`, 1.5, COLOR.ink);
  const am = -a / 2, lr = ar + 14 * K;
  S.k.set(lab.th, { x: xb + lr * Math.cos(am), y: yc + lr * Math.sin(am) + 6 * K + (Math.abs(a) < 0.12 ? -Math.sign(a || 1) * 14 * K : 0) });
  // 두 광선 r1, r2와 경로차 ΔL (S1 쪽이 길면 r1 위에, S2 쪽이 길면 r2 위에)
  const Lr = 115 * K;
  halo(`M${xb},${y1}l${ux * Lr},${uy * Lr}`, 2.2, COLOR.ink); halo(`M${xb},${y2}l${ux * Lr},${uy * Lr}`, 2.2, COLOR.ink);
  const sep = (y1 - y2) * Math.cos(a), showR = sep > 20 * K;
  lab.r1.style.display = lab.r2.style.display = showR ? '' : 'none';
  S.k.set(lab.r1, { x: xb + ux * (Lr + 10 * K), y: y1 + uy * (Lr + 10 * K) + 6 * K }); S.k.set(lab.r2, { x: xb + ux * (Lr + 10 * K), y: y2 + uy * (Lr + 10 * K) + 6 * K });
  const dl = pathDiff(d(), a) * Sc, from = a >= 0 ? y1 : y2, other = a >= 0 ? y2 : y1, s = Math.abs(dl);
  const fx = xb + ux * s, fy = from + uy * s;
  if (s > 1) {
    halo(`M${xb},${other}L${fx},${fy}`, 1.2, COLOR.ink, '3 3');
    halo(`M${xb},${from}L${fx},${fy}`, 4, COLOR.b);
  }
  lab.dL.style.display = s > 6 ? '' : 'none';
  const nx = a >= 0 ? -uy : uy, ny = a >= 0 ? ux : -ux;   // 광선 바깥쪽
  S.k.set(lab.dL, { x: xb + ux * s / 2 + nx * 18 * K + 14 * K, y: from + uy * s / 2 + ny * 18 * K + 6 * K });
}

// 스크린 무늬와 세기 그래프
function pattern() {
  const { scr, sT, sB, gx, curve, Ys, ysc } = S, col = spectral(+$('lam').value), Dm = D(), H = sB - sT;
  const I = y => (cover() ? 1 : youngI(1, d(), lam(), Math.atan(y / 100 / Dm)));
  const pts = [];
  for (let r = 0; r < scr.ch; r++) {
    const y = (ysc - (sT + r + 0.5)) * 2 * Y_MAX / H, c = rgb255(col, I(y) / 4);
    for (let q = 0; q < scr.cw; q++) { const i = 4 * (r * scr.cw + q); scr.data[i] = c[0]; scr.data[i + 1] = c[1]; scr.data[i + 2] = c[2]; scr.data[i + 3] = 255; }
  }
  scr.put();
  for (let Y = sT; Y <= sB; Y += 1) pts.push(`${gx(I((ysc - Y) * 2 * Y_MAX / H)).toFixed(1)},${Y.toFixed(1)}`);
  curve.setAttribute('points', pts.join(' '));
  const Y = Ys(yP()), Ip = I(yP());
  S.k.set(S.pLine, { y1: Y, y2: Y }); S.k.set(S.pDot, { cx: gx(Ip), cy: Y }); S.k.set(S.grip, { cy: Y });
  S.k.set(S.pLab, { x: S.xs + S.sw + 16 * S.K, y: Y + (Y < sT + 24 ? 20 : -8) * S.K });
}

// 한 순간의 빛 그림. 왼쪽은 평면파, 슬릿판 오른쪽은 슬릿마다 원형 파동. 밝기는 E²에 비례한다(두 파동이 다 보강하면 1).
function draw() {
  if (!S) return;
  const { field, Sc, xb, h } = S, col = spectral(+$('lam').value), l = lam(), [y1, y2] = slitY(), two = !cover();
  const kk = 2 * Math.PI / l, ct = CF * t, c = field.cell, cw = field.cw, data = field.data, ph0 = kk * (xb / Sc - ct);
  const lut = []; for (let i = 0; i <= 64; i++) lut.push(rgb255(col, i / 64));
  for (let r = 0; r < field.ch; r++) {
    const Y = (r + 0.5) * c;
    for (let q = 0; q < cw; q++) {
      const X = (q + 0.5) * c; let b;
      if (X < xb) { const E = Math.cos(kk * (X / Sc - ct)); b = 0.6 * E * E; }
      else {
        const dx = (X - xb) / Sc, r1 = Math.hypot(dx, (Y - y1) / Sc);
        let E = Math.cos(kk * r1 + ph0);
        if (two) E += Math.cos(kk * Math.hypot(dx, (Y - y2) / Sc) + ph0);
        b = E * E / 4;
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
  const a = th(), r = pathDiff(d(), a) / lam(), m = Math.round(r), near = Math.abs(r - m) < 0.02;
  S.Dlab.innerHTML = `<tspan font-style="italic">D</tspan> = ${sig(D())} m`;
  $('lamval').innerHTML = tex(`${$('lam').value}\\ \\mathrm{nm}`);
  $('dval').innerHTML = tex(`${sig(d())}\\ \\mathrm{\\mu m}`);
  $('Dval').innerHTML = tex(`${sig(D())}\\ \\mathrm{m}`);
  $('yval').innerHTML = tex(`${sig(yP())}\\ \\mathrm{cm}`);
  $('thval').innerHTML = tex(`\\theta = ${sig(a * 180 / Math.PI)}{}^\\circ`);
  $('mval').innerHTML = tex(`\\textcolor{#840025}{\\Delta L/\\lambda = ${sig(r)}}${near && !cover() ? `,\\ m = ${Math.abs(m)}` : ''}`);
  $('Ival').innerHTML = tex(`I/I_0 = ${sig(cover() ? 1 : youngI(1, d(), lam(), a))}`);
  draw();
}

clock({ step(dt) { t += dt; draw(); return true; }, reset() { t = 0; draw(); } });
for (const id of ['lam', 'd', 'D', 'y']) $(id).addEventListener('input', update);
$('cover').addEventListener('change', update);
