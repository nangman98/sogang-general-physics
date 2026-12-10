// 35장 "영의 간섭 실험" 시뮬레이션(2026-12-08 고침, 계산 light.js, 기록 그래프 recplot.js).
// 학생이 알아내는 것 하나: 스크린의 밝은 줄 간격 Δy는 λD/d다. 무늬는 두 슬릿에서 온 파동이 더해져 생긴다.
// 장면: 위에서 본 이중 슬릿. 왼쪽 빛 그림(캔버스)은 한 순간의 전기장을 빛의 색으로 그린 것이고 밝기는 E²에 비례한다. 평면파가 슬릿판 B에 닿으면
// 두 슬릿 S1, S2가 같은 위상의 원형 파동을 낸다. 이 부분은 d와 λ를 같은 배율로 그려서 밝은 줄이 실제 각으로 뻗는다.
// 스크린 C(거리 D, 사이를 끊어 그림)는 시간이 흐르는 동안 그 점에 온 두 파동 cos(kr1 − ωt) + cos(kr2 − ωt)의 제곱을 쌓는다(노출).
// r1, r2는 두 슬릿에서 그 점까지의 실제 거리다. 그래서 무늬는 ▶ 뒤 몇 주기에 걸쳐 드러나고 스크린 옆 그래프는 쌓인 세기 I/I0(시간 평균)이다.
// λ, d, D나 S2 가리기를 바꾸면 노출을 새로 시작한다.
// 측정: 스크린 왼쪽 cm 자의 두 표시를 끌어 밝은 줄에 맞춘다. 두 표시 사이 길이를 "줄 간격 수" N으로 나눈 값이 잰 간격이다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (λD/d, 잰 간격)을 오른쪽 그래프에 찍고 체크를 켜면 기울기 1 직선을 겹친다(처음에는 끔). 점 P는 스크린을 위아래로 끌어 옮기고 슬릿 옆에 P로 가는 두 광선과
// 경로차 ΔL = d sin θ (35.2.1)를 그린다. 두 표시가 밝은 줄에 맞지 않으면 잰 간격을 회색 "맞추기 전"으로 두고 찍지 않는다.
// ↺는 시간, 노출, 설정을 처음으로 돌리고 기록을 지운다.
import { pathDiff, slitPaths, C } from './light.js';
import { spectral, rgb255, raster, sym, draggable, sig } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { panel, legend, dot, it, INK } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const $ = id => document.getElementById(id);
const lam = () => +$('lam').value / 1000, d = () => +$('d').value, D = () => +$('D').value, yP = () => +$('y').value, cover = () => $('cover').checked, NC = () => +$('N').value;
const CF = C * 1e-9, Y_MAX = 50, D_MAX = 10;   // µm/fs, 스크린 반높이 (cm), 슬릿 간격 최대 (µm)
const th = () => Math.atan(yP() / 100 / D());
let t = 0, S = null, G = null, recs = [], ptr = [-10, 30], expo = null, texp = 0, rows = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380));
  const xw = Math.round(0.46 * w), xb = Math.round(0.17 * w), xs = Math.round(0.64 * w), sw = 18 * K, yc = (h - 30 * K) / 2;
  const Sc = Math.min((h - 30 * K - 40) / D_MAX, (xw - xb) / 12);
  const sT = 42 * K, sB = h - 34 * K, ysc = (sT + sB) / 2, Ys = y => ysc - y * (sB - sT) / 2 / Y_MAX;
  el('defs').innerHTML = `
    <linearGradient id="y35-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#f9fafc"/></linearGradient>
    <clipPath id="y35-clip"><rect x="0" y="0" width="${xw}" height="${h - 30 * K}"/></clipPath>
    <linearGradient id="y35-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6670"/><stop offset="0.5" stop-color="#b4bcc4"/><stop offset="1" stop-color="#4c545d"/></linearGradient>
    <linearGradient id="y35-rule" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stop-color="#fbf3d6"/><stop offset="1" stop-color="#e9d9a2"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#y35-room)' });
  const hf = h - 30 * K, field = raster(k, 0, 0, xw, hf, 3);
  const g = { plate: el('g'), rays: el('g', { 'clip-path': 'url(#y35-clip)' }) };
  el('path', { d: `M${xw + 10 * K},${yc - 26 * K} l${7 * K},${-7 * K} l${-7 * K},${-7 * K} M${xw + 19 * K},${yc - 26 * K} l${7 * K},${-7 * K} l${-7 * K},${-7 * K}`, fill: 'none', stroke: '#8a8a8a', 'stroke-width': 1.5 });
  const yD = h - 14 * K, cD = (xb + xw) / 2;
  el('path', { d: `M${xb},${yD - 5 * K}v${10 * K}M${xb},${yD}H${cD - 52 * K}M${cD + 52 * K},${yD}H${xs}M${xs},${yD - 5 * K}v${10 * K}`, fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.3 });
  el('rect', { x: xw - 6 * K, y: yD - 6 * K, width: 40 * K, height: 12 * K, fill: '#f6f8fa' });
  el('path', { d: `M${xw - 4 * K},${yD + 6 * K} l${8 * K},${-12 * K} M${xw + 24 * K},${yD + 6 * K} l${8 * K},${-12 * K}`, stroke: COLOR.ink, 'stroke-width': 1.3 });
  const Dlab = el('text', { x: cD, y: yD + 6 * K, 'text-anchor': 'middle', 'font-size': 16 * K, 'font-family': 'Times New Roman, serif', stroke: '#ffffff', 'stroke-width': 4, 'paint-order': 'stroke' });
  // 자(cm, 스크린 왼쪽)와 스크린 C
  const rw = 26 * K, rx = xs - 8 - rw;
  el('rect', { x: rx, y: sT - 4, width: rw, height: sB - sT + 8, rx: 3, fill: 'url(#y35-rule)', stroke: '#8a7a45', 'stroke-width': 1.2 });
  for (let v = -Y_MAX; v <= Y_MAX; v += 5) {
    const big = v % 25 === 0;
    el('line', { x1: rx + rw, y1: Ys(v), x2: rx + rw - (big ? 10 : 5) * K, y2: Ys(v), stroke: '#3a3320', 'stroke-width': big ? 1.2 : 0.8 });
    if (big) el('text', { x: rx + rw - 12 * K, y: Ys(v) + 4 * K, 'text-anchor': 'end', 'font-size': 10.5 * K, fill: '#3a3320' }).textContent = String(v).replace('-', '−');
  }
  el('text', { x: rx + rw / 2, y: sT - 10 * K, 'text-anchor': 'middle', 'font-size': 12 * K, fill: '#3a3320' }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">y</tspan> (cm)';
  el('rect', { x: xs - 4, y: sT - 4, width: sw + 8, height: sB - sT + 8, rx: 3, fill: 'url(#y35-steel)', stroke: '#2b3036' });
  const scr = raster(k, xs, sT, sw, sB - sT, 1);
  el('text', { x: xs + sw / 2, y: sT - 12 * K, 'text-anchor': 'middle', 'font-size': 16 * K, 'font-family': 'Times New Roman, serif' }).textContent = 'C';
  // 쌓인 세기 그래프 I/I0 (가로)
  const gL = xs + sw + 20 * K, gR = w - 14 * K, gx = v => gL + (gR - gL) * v / 4;
  el('rect', { x: gL, y: sT, width: gR - gL, height: sB - sT, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 1.2 });
  for (const v of [0, 2, 4]) {
    el('line', { x1: gx(v), y1: sB, x2: gx(v), y2: sB + 5, stroke: COLOR.ink });
    el('text', { x: gx(v), y: sB + 17 * K, 'text-anchor': 'middle', 'font-size': 12 * K, fill: '#444' }).textContent = String(v);
  }
  el('text', { x: gR, y: sT - 10 * K, 'text-anchor': 'end', 'font-size': 14 * K }).innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan>/<tspan font-style="italic" font-family="Times New Roman, serif">I</tspan><tspan font-size="0.7em" dy="3">0</tspan>';
  const curve = el('polyline', { fill: 'none', stroke: COLOR.a, 'stroke-width': 2, 'stroke-linejoin': 'round' });
  // 자 표시(두 개)와 점 P
  const mk = [0, 1].map(() => {
    const gg = el('g', { style: 'cursor: ns-resize' });
    el('line', { x1: 0, y1: 0, x2: gR - rx, y2: 0, stroke: INK, 'stroke-width': 1.1, 'stroke-dasharray': '4 4' }, gg);
    el('path', { d: `M0,0 l${-11 * K},${-7 * K} v${14 * K} z`, fill: INK, stroke: '#ffffff', 'stroke-width': 1 }, gg);
    el('rect', { x: -14 * K, y: -8 * K, width: rw + 14 * K, height: 16 * K, fill: '#ffffff', 'fill-opacity': 0.01 }, gg);
    return gg;
  });
  const pLine = el('line', { x1: xs - 4, x2: gR, stroke: COLOR.b, 'stroke-width': 1.4, 'pointer-events': 'none' });
  const pLab = sym(el, COLOR.b, 'P', '', 17 * K);
  const hit = el('rect', { x: xs - 4, y: sT, width: sw + 8, height: sB - sT, fill: '#ffffff', 'fill-opacity': 0 });
  const grip = el('circle', { cx: xs + sw / 2, r: 7 * K, fill: '#ffffff', 'fill-opacity': 0.85, stroke: COLOR.b, 'stroke-width': 2.5 });
  const move = p => { const v = Math.max(-Y_MAX, Math.min(Y_MAX, Math.round((ysc - p.y) * 2 * Y_MAX / (sB - sT) / 0.05) * 0.05)); if (Math.abs(v - yP()) > 1e-9) { $('y').value = v; update(); } };
  draggable($('scene'), hit, k.toSvg, { cursor: 'ns-resize', move });
  draggable($('scene'), grip, k.toSvg, { cursor: 'ns-resize', move });
  mk.forEach((gg, i) => draggable($('scene'), gg, k.toSvg, { cursor: 'ns-resize', move(p) {
    const v = Math.max(-Y_MAX, Math.min(Y_MAX, Math.round((ysc - p.y) * 2 * Y_MAX / (sB - sT) * 4) / 4));
    if (v !== ptr[i]) { ptr[i] = v; marks(); texts(); drawGraph(); }
  } }));
  S = { k, el, K, w, h: hf, xw, xb, xs, sw, rx, rw, yc, ysc, Sc, sT, sB, Ys, gx, gR, field, scr, g, Dlab, curve, pLine, pLab, grip, mk,
    lab: { S1: sym(el, COLOR.ink, 'S', '1', 17 * K), S2: sym(el, COLOR.ink, 'S', '2', 17 * K), d: sym(el, COLOR.ink, 'd', '', 17 * K),
      th: sym(el, COLOR.ink, 'θ', '', 17 * K), dL: sym(el, COLOR.b, 'ΔL', '', 16 * K) } };
  for (const key of ['S1', 'S2', 'd']) S.lab[key].setAttribute('text-anchor', 'end');
  rows = null;
  update();
});

// 노출을 새로 시작한다. 스크린 행마다 두 슬릿까지의 거리(µm)를 미리 구한다.
function newExposure() {
  if (!S) return;
  const H = S.sB - S.sT, n = S.scr.ch, dd = d(), DD = D() * 1e6;
  rows = Array.from({ length: n }, (_, r) => { const y = (S.ysc - (S.sT + r + 0.5)) * 2 * Y_MAX / H * 1e4; return slitPaths(dd, DD, y); });
  expo = new Float64Array(n); texp = 0;
}
function expose(t0, dt) {
  const kk = 2 * Math.PI / lam(), w = kk * CF, two = !cover(), m = Math.max(1, Math.ceil(dt / 0.05));
  for (let j = 0; j < m; j++) {
    const tt = t0 + (j + 0.5) * dt / m;
    for (let r = 0; r < rows.length; r++) {
      let E = Math.cos(kk * rows[r].r1 - w * tt);
      if (two) E += Math.cos(kk * rows[r].r2 - w * tt);
      expo[r] += E * E * dt / m;
    }
  }
  texp += dt;
}
// 쌓인 세기 I/I0. 한 슬릿 파동의 시간 평균 cos² = 1/2이 I0이다.
function Iof(r) { return texp > 0 ? expo[r] / texp / 0.5 : 0; }

function slitY() { return [S.yc + d() * S.Sc / 2, S.yc - d() * S.Sc / 2]; }

function plate() {
  const { el, K, xb, xw, yc, h, Sc, g, lab } = S, [y1, y2] = slitY(), gap = 2.5;
  g.plate.replaceChildren(); g.rays.replaceChildren();
  const bw = 8, segs = [[0, y2 - gap], [y2 + gap, y1 - gap], [y1 + gap, h]];
  for (const [a, b] of segs) if (b > a) el('rect', { x: xb - bw / 2, y: a, width: bw, height: b - a, fill: 'url(#y35-steel)', stroke: '#2b3036', 'stroke-width': 1 }, g.plate);
  if (cover()) el('rect', { x: xb - bw / 2 - 9, y: y2 - 9, width: 9, height: 18, rx: 2, fill: '#2b3036', stroke: '#111' }, g.plate);
  el('text', { x: xb + 10, y: h - 10 * K, 'font-size': 16 * K, 'font-family': 'Times New Roman, serif', fill: '#ffffff' }, g.plate).textContent = 'B';
  const spread = Math.max(0, (22 * K - (y1 - y2)) / 2);
  // 읽기 칸 아래 끝. S2와 θ 이름이 그 밑으로 들어가지 않게 내린다(d 10 µm, D 0.1 m에서 가리던 것, 2026-12-09).
  const rc = $('scene').parentNode.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect(), cardB = rc.height ? rc.bottom - sv.top : 0;
  S.k.set(lab.S2, { x: xb - 10, y: Math.max(y2 - spread + 6 * K, cardB + 20 * K) }); S.k.set(lab.S1, { x: xb - 10, y: y1 + spread + 6 * K });
  const xd = xb - 40 * K;
  el('path', { d: `M${xd - 5},${y2}h10M${xd},${y2}V${y1}M${xd - 5},${y1}h10`, fill: 'none', stroke: '#ffffff', 'stroke-width': 1.5 }, g.plate);
  S.k.set(lab.d, { x: xd - 8, y: yc + 6 * K });
  const a = th(), ux = Math.cos(a), uy = -Math.sin(a), R = xw - xb - 6;
  const halo = (dd, wd, color, dash) => { el('path', { d: dd, fill: 'none', stroke: '#ffffff', 'stroke-width': wd + 3, 'stroke-opacity': 0.9 }, g.rays); el('path', { d: dd, fill: 'none', stroke: color, 'stroke-width': wd, ...(dash ? { 'stroke-dasharray': dash } : {}) }, g.rays); };
  halo(`M${xb},${yc}H${xw - 4}`, 1.2, COLOR.ink, '6 5');
  halo(`M${xb},${yc}L${xb + ux * R},${yc + uy * R}`, 1.2, COLOR.ink, '6 5');
  const ar = 120 * K, as = Math.min(0, -a), ae = Math.max(0, -a);
  if (Math.abs(a) > 1e-3) halo(`M${xb + ar * Math.cos(as)},${yc + ar * Math.sin(as)}A${ar},${ar} 0 0 1 ${xb + ar * Math.cos(ae)},${yc + ar * Math.sin(ae)}`, 1.5, COLOR.ink);
  const lr = ar + 14 * K, am = Math.max(-a / 2, Math.asin(Math.max(-1, Math.min(0, (cardB + 18 * K - 6 * K - yc) / lr))));
  S.k.set(lab.th, { x: xb + lr * Math.cos(am), y: yc + lr * Math.sin(am) + 6 * K + (Math.abs(a) < 0.12 ? -Math.sign(a || 1) * 14 * K : 0) });
  const Lr = 95 * K;
  halo(`M${xb},${y1}l${ux * Lr},${uy * Lr}`, 2.2, COLOR.ink); halo(`M${xb},${y2}l${ux * Lr},${uy * Lr}`, 2.2, COLOR.ink);
  const dl = pathDiff(d(), a) * Sc, from = a >= 0 ? y1 : y2, other = a >= 0 ? y2 : y1, s = Math.abs(dl);
  const fx = xb + ux * s, fy = from + uy * s;
  if (s > 1) { halo(`M${xb},${other}L${fx},${fy}`, 1.2, COLOR.ink, '3 3'); halo(`M${xb},${from}L${fx},${fy}`, 4, COLOR.b); }
  lab.dL.style.display = s > 6 ? '' : 'none';
  const nx = a >= 0 ? -uy : uy, ny = a >= 0 ? ux : -ux;
  S.k.set(lab.dL, { x: xb + ux * s / 2 + nx * 18 * K + 14 * K, y: from + uy * s / 2 + ny * 18 * K + 6 * K });
}

// 스크린(쌓인 노출)과 세기 그래프
function screen() {
  const { scr, sT, gx, curve } = S, col = spectral(+$('lam').value);
  const pts = [];
  for (let r = 0; r < scr.ch; r++) {
    const I = Iof(r), c = rgb255(col, Math.min(1, I / 4));
    for (let q = 0; q < scr.cw; q++) { const i = 4 * (r * scr.cw + q); scr.data[i] = c[0]; scr.data[i + 1] = c[1]; scr.data[i + 2] = c[2]; scr.data[i + 3] = 255; }
    pts.push(`${gx(Math.min(4.2, I)).toFixed(1)},${(sT + r + 0.5).toFixed(1)}`);
  }
  scr.put();
  curve.setAttribute('points', texp > 0 ? pts.join(' ') : '');
}
function marks() {
  const { Ys, rx, rw, K } = S;
  S.mk.forEach((gg, i) => S.k.set(gg, { transform: `translate(${(rx + rw).toFixed(1)},${Ys(ptr[i]).toFixed(1)})` }));
  const Y = Ys(yP());
  S.k.set(S.pLine, { y1: Y, y2: Y }); S.k.set(S.grip, { cy: Y });
  S.k.set(S.pLab, { x: S.gR - 10 * K, y: Y + (Y < S.sT + 24 ? 20 : -6) * K });
}

// 한 순간의 빛 그림. 왼쪽은 평면파, 슬릿판 오른쪽은 슬릿마다 원형 파동
function field() {
  const { field: f, Sc, xb } = S, col = spectral(+$('lam').value), l = lam(), [y1, y2] = slitY(), two = !cover();
  const kk = 2 * Math.PI / l, ct = CF * t, c = f.cell, cw = f.cw, data = f.data, ph0 = kk * (xb / Sc - ct);
  const lut = []; for (let i = 0; i <= 64; i++) lut.push(rgb255(col, i / 64));
  for (let r = 0; r < f.ch; r++) {
    const Y = (r + 0.5) * c;
    for (let q = 0; q < cw; q++) {
      const X = (q + 0.5) * c; let b;
      if (X < xb) { const E = Math.cos(kk * (X / Sc - ct)); b = 0.6 * E * E; }
      else {
        const dx = (X - xb) / Sc;
        let E = Math.cos(kk * Math.hypot(dx, (Y - y1) / Sc) + ph0);
        if (two) E += Math.cos(kk * Math.hypot(dx, (Y - y2) / Sc) + ph0);
        b = E * E / 4;
      }
      const o = lut[Math.round(Math.min(1, b) * 64)], i = 4 * (r * cw + q);
      data[i] = o[0]; data[i + 1] = o[1]; data[i + 2] = o[2]; data[i + 3] = 255;
    }
  }
  f.put();
}

function measured() { return Math.abs(ptr[1] - ptr[0]) / NC(); }
// 두 표시가 각각 밝은 줄(d sin θ = mλ, 스크린 자리 y = D tan θ) 가운데에서 허용 폭 안에 있고 두 줄 번호 차가 N이면 맞춘 것으로 본다.
// 허용 폭은 줄 간격의 15 %이고 0.5 cm(자 눈금 반 칸)를 넘지 않으며 표시 한 칸(0.25 cm)의 반보다 작지 않다. S2를 가리면 줄이 없다.
function fitted() {
  if (cover()) return false;
  const l = lam(), dd = d(), Dc = D() * 100, gap = l * Dc / dd, tol = Math.max(0.13, Math.min(0.5, 0.15 * gap));
  const order = y => {
    const m = Math.round(Math.sin(Math.atan(y / Dc)) * dd / l), s = m * l / dd;
    return Math.abs(s) < 1 && Math.abs(Dc * Math.tan(Math.asin(s)) - y) <= tol + 1e-9 ? m : null;
  };
  const a = order(ptr[0]), b = order(ptr[1]);
  return a !== null && b !== null && Math.abs(a - b) === NC();
}
function texts() {
  const a = th(), r = pathDiff(d(), a) / lam();
  $('lamval').innerHTML = tex(`${$('lam').value}\\ \\mathrm{nm}`);
  $('dval').innerHTML = tex(`${sig(d())}\\ \\mathrm{\\mu m}`);
  $('Dval').innerHTML = tex(`${sig(D())}\\ \\mathrm{m}`);
  $('yval').innerHTML = tex(`${sig(yP())}\\ \\mathrm{cm}`);
  $('thval').innerHTML = `점 ${tex('P')}의 ${tex(`\\theta = ${sig(a * 180 / Math.PI)}{}^\\circ`)}`;
  $('mval').innerHTML = tex(`\\textcolor{#840025}{d\\sin\\theta/\\lambda = ${sig(r)}}`);
  const ok = fitted();
  $('lval').innerHTML = ok ? `자 ${tex(`\\ell/N = ${sig(measured())}\\ \\mathrm{cm}`)}` : `<span class="gray">자 ${tex(`\\ell/N = ${sig(measured())}\\ \\mathrm{cm}`)} 밝은 줄에 맞추기 전</span>`;
}

function update() {
  if (!S) return;
  if (!rows || S.key !== `${$('lam').value}|${d()}|${D()}|${cover()}`) { S.key = `${$('lam').value}|${d()}|${D()}|${cover()}`; newExposure(); }
  S.Dlab.innerHTML = `<tspan font-style="italic">D</tspan> = ${sig(D())} m`;
  plate(); screen(); marks(); field(); texts(); drawGraph();
}

// 기록 그래프. 가로 λD/d (cm), 세로 잰 간격 (cm)
stage($('graphs'), k => {
  const { el, w, h } = k, L = 60, R = w - 18, T = 70, B = h - 56;
  const P = panel(k, { L, T, R, B, id: 'clip35d', xname: `${it('λ')}${it('D')}/${it('d')} (cm)`, yname: `잰 간격 ${it('ℓ')}/${it('N')} (cm)` });
  P.set(0, 50, 0, 50, 10, 10);
  legend(k, R, T - 44, [{ mark: 'ring', color: COLOR.b, text: '지금' }, { mark: 'dot', color: INK, text: '기록' }]);
  G = { k, P };
  G.refKey = legend(k, R, T - 20, [{ mark: 'line', color: COLOR.a, text: '기울기 1' }]);
  G.ref = el('path', { d: `M${P.gx(0)},${P.gy(0)}L${P.gx(50)},${P.gy(50)}`, fill: 'none', stroke: COLOR.a, 'stroke-width': 2.2 }, P.layer);
  G.pts = el('g', {}, P.layer);
  G.cur = el('circle', { r: 7, fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5 }, P.layer);
  drawGraph();
});
function lDd() { return lam() * 1e-6 * D() / (d() * 1e-6) * 100; }   // cm
function drawGraph() {
  if (!G) return;
  const { k, P } = G;
  G.ref.style.display = G.refKey.style.display = $('ref').checked ? '' : 'none';
  G.pts.replaceChildren();
  for (const r of recs) dot(k, P, r.x, r.y, true, INK, G.pts);
  k.set(G.cur, { cx: P.gx(lDd()), cy: P.gy(measured()) });
}

clock({
  step(dt) { if (rows) expose(t, dt); t += dt; screen(); field(); return true; },
  reset() {
    for (const [id, v] of [['lam', 550], ['d', 3], ['D', 1], ['y', 18.65], ['N', 2]]) $(id).value = v;
    $('speed').value = '1'; $('ref').checked = false; $('cover').checked = false; t = 0; recs = []; ptr = [-10, 30]; rows = null; update();
  },
});
for (const id of ['lam', 'd', 'D', 'y']) $(id).addEventListener('input', update);
for (const id of ['cover', 'N']) $(id).addEventListener('change', update);
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 (λD/d, 잰 간격)을 찍는다. 직전 점과 두 값이 같으면 건너뛴다.
autoRecord({ every: 0.4, ready: () => (cover() ? 'S₂ 가림' : fitted() ? '' : '밝은 줄에 맞추기 전'), take() {
  const r = { x: lDd(), y: measured() }, last = recs[recs.length - 1];
  if (last && last.x === r.x && last.y === r.y) return false;
  recs.push(r);
  if (recs.length > 40) recs.shift();
  drawGraph(); return true;
} });
