// 40장 "슈테른–게를라흐 실험" 시뮬레이션. 옆에서 본 장치다. 왼쪽 오븐에서 나온 은 원자를 두 슬릿으로 가는 빔으로 만들어
// 위의 뾰족한 S극과 아래의 홈 파인 N극 사이로 보낸다. 극 사이 자기장(분홍 자기력선)은 뾰족한 극 쪽으로 몰려 위로 갈수록 세다(dB/dz > 0).
// 원자는 극 사이를 지나는 동안 F_z = μ_z dB/dz (40.2.3)를 받아 포물선으로 휘고, 극을 나온 뒤에는 곧게 가서 오른쪽 유리판에 점을 남긴다.
// 양자 모형은 μ_z = −2m_sμ_B (40.1.13)이고 m_s = ±1/2이 반씩 나와 μ_z = ±μ_B 두 값뿐이다. 고전 모형은 μ_z가 −μ_B와 +μ_B 사이에 고르게 퍼진다.
// 휘는 정도는 F_z에 비례하게 키워 그렸다(교재 예제의 실제 휨은 0.1 mm 남짓이다). 극 사이를 지나는 원자에는 F_z 화살표(주황)를 단다.
// 읽기 칸은 마지막 원자의 F_z(진한 빨강)와 유리판 위쪽, 아래쪽에 닿은 원자 수다. 기울기나 모형을 바꾸면 유리판을 닦고 처음으로 돌아간다.
// 재생 중에는 0.12 s마다 원자 하나를 쏜다. 쏘기는 곧바로 하나를 쏜다.
import { MU_B, spinMuZ, sgForce } from './atoms.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, it, sb, halo, clamp, sig, SERIF } from './scenery.js';

const GAP = 0.12, FLY = 1.2, GMAX = 2.0;   // 쏘는 간격(s), 오븐에서 유리판까지 걸리는 시간(s), slider 끝 기울기(T/mm)
const BF = COLOR.acc, ORANGE = COLOR.b, RED = COLOR.c;
const $ = id => document.getElementById(id);
const grad = () => Number($('grad').value), quantum = () => $('model').value === 'quantum';
let S = null, atoms = [], hits = [], wait = GAP, lastF = null, up = 0, down = 0;

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.5 * w) / 330, 0.85, 1.5), q = Math.sqrt(K), fs = 15 * q;
  paints(el, `<linearGradient id="hot40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffcf73"/><stop offset="1" stop-color="#e2581c"/></linearGradient>
    <linearGradient id="ironN40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa3ad"/><stop offset="1" stop-color="#4d555e"/></linearGradient>
    <linearGradient id="ironS40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d555e"/><stop offset="1" stop-color="#9aa3ad"/></linearGradient>
    <linearGradient id="glass40" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfe6ef" stop-opacity="0.9"/><stop offset="1" stop-color="#9cc7d8" stop-opacity="0.75"/></linearGradient>
    <radialGradient id="ag40" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8c939a"/></radialGradient>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg40)' });
  reads();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const rbt = rb.bottom - box.top, narrow = w < 700;
  const y0 = narrow ? rbt + (h - rbt) / 2 : Math.max(rbt + 90 * q, h * 0.55);
  const ox = 16 * q, ow = 92 * q, oh = 84 * q;
  const s1 = ox + ow + 36 * q, s2 = s1 + 0.07 * w, mx0 = s2 + 0.06 * w, mx1 = mx0 + 0.36 * w, xp = w - 0.1 * w;
  const half = Math.min(y0 - rbt - 20 * q, h - y0 - 34 * q), Zmax = 0.78 * half;   // 유리판에서 가장 크게 휘는 거리(px)
  const Zm = Zmax / (1 + 2 * (xp - mx1) / (mx1 - mx0));                              // 같은 원자가 극을 나올 때 휜 거리
  S = { k, el, set: k.set, K, q, fs, w, h, y0, ox, ow, s1, s2, mx0, mx1, xp, Zmax, Zm };
  // 오븐. 벽돌색 몸통과 달궈진 안쪽, 빔이 나가는 구멍
  el('rect', { x: ox, y: y0 - oh / 2, width: ow, height: oh, rx: 6 * q, fill: 'url(#steelv40)', stroke: '#4f5861', 'stroke-width': 1.5 });
  el('rect', { x: ox + 10 * q, y: y0 - oh / 2 + 10 * q, width: ow - 20 * q, height: oh - 20 * q, rx: 4 * q, fill: 'url(#hot40)', stroke: '#7a2e0e', 'stroke-width': 1.2 });
  for (let i = 0; i < 5; i++) el('path', { d: `M${ox + 18 * q + i * 13 * q},${y0 + oh / 2 - 14 * q} q${4 * q},${-10 * q} 0,${-20 * q} q${-4 * q},${-10 * q} 0,${-20 * q}`, fill: 'none', stroke: '#fff1c4', 'stroke-width': 2 });
  el('rect', { x: ox + ow - 3, y: y0 - 5 * q, width: 8 * q, height: 10 * q, fill: '#2b2f33' });
  halo(el('text', { x: ox + ow / 2, y: y0 + oh / 2 + 20 * q, 'text-anchor': 'middle', 'font-size': fs })).textContent = '오븐';
  // 슬릿 두 장
  for (const x of [s1, s2]) {
    el('rect', { x: x - 3 * q, y: y0 - 60 * q, width: 6 * q, height: 56 * q, fill: '#5c6570' });
    el('rect', { x: x - 3 * q, y: y0 + 4 * q, width: 6 * q, height: 56 * q, fill: '#5c6570' });
  }
  halo(el('text', { x: (s1 + s2) / 2, y: y0 + 80 * q, 'text-anchor': 'middle', 'font-size': fs })).textContent = '슬릿';
  // 자석. 위 S극은 아래로 뾰족, 아래 N극은 홈이 파였다.
  const tipY = y0 - Zm - 22 * q, grooveY = y0 + Zm + 30 * q, poleH = 70 * q, mw = mx1 - mx0;
  S.field = el('g');
  el('path', { d: `M${mx0},${tipY - 40 * q - poleH} L${mx1},${tipY - 40 * q - poleH} L${mx1},${tipY - 40 * q} L${mx0},${tipY - 40 * q} Z`, fill: 'url(#ironS40)', stroke: '#2d3238', 'stroke-width': 1.5 });
  el('rect', { x: mx0, y: tipY - 40 * q, width: mw, height: 40 * q, fill: 'none' });
  el('path', { d: `M${mx0},${tipY - 40 * q} L${mx1},${tipY - 40 * q} L${mx1},${tipY - 26 * q} L${mx0},${tipY - 26 * q} Z`, fill: '#6a737c', stroke: '#2d3238', 'stroke-width': 1.2 });
  // 옆에서 보면 뾰족한 날은 끝이 tipY인 띠다. 앞쪽으로 비스듬한 면을 두 겹 칠한다.
  el('path', { d: `M${mx0},${tipY - 26 * q} L${mx1},${tipY - 26 * q} L${mx1},${tipY} L${mx0},${tipY} Z`, fill: '#8a939c', stroke: '#2d3238', 'stroke-width': 1.2 });
  el('line', { x1: mx0, y1: tipY - 13 * q, x2: mx1, y2: tipY - 13 * q, stroke: '#b5bdc4', 'stroke-width': 1 });
  el('path', { d: `M${mx0},${grooveY} L${mx1},${grooveY} L${mx1},${grooveY + poleH} L${mx0},${grooveY + poleH} Z`, fill: 'url(#ironN40)', stroke: '#2d3238', 'stroke-width': 1.5 });
  el('path', { d: `M${mx0},${grooveY + 10 * q} L${mx1},${grooveY + 10 * q}`, stroke: '#2d3238', 'stroke-width': 1.2, 'stroke-dasharray': '6 4' });
  const pl = (x, y, t) => halo(el('text', { x, y, 'text-anchor': 'middle', 'font-size': 26 * q, 'font-weight': 700, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 3, 'paint-order': 'stroke' })).textContent = t;
  pl(mx0 + 40 * q, tipY - 40 * q - poleH / 2 + 9 * q, 'S'); pl(mx0 + 40 * q, grooveY + poleH / 2 + 14 * q, 'N');
  S.tipY = tipY; S.grooveY = grooveY;
  // z 축 표시
  const zx = mx1 + 34 * q;
  el('line', { x1: zx, y1: y0 + 10 * q, x2: zx, y2: y0 - 46 * q, stroke: COLOR.ink, 'stroke-width': 1.6, 'marker-end': 'url(#h-ink)' });
  halo(el('text', { x: zx + 12 * q, y: y0 - 38 * q, 'font-size': 18 * q })).innerHTML = it('z');
  // 휘지 않은 경로(점선)
  el('line', { x1: ox + ow, y1: y0, x2: xp, y2: y0, stroke: '#8a8a8a', 'stroke-width': 1.2, 'stroke-dasharray': '5 5' });
  // 유리판. 비스듬히 본 판이다.
  const pw = 34 * q, ph = 2 * Zmax + 70 * q;
  el('path', { d: `M${xp - pw / 2},${y0 - ph / 2 + 14 * q} L${xp + pw / 2},${y0 - ph / 2 - 14 * q} L${xp + pw / 2},${y0 + ph / 2 - 14 * q} L${xp - pw / 2},${y0 + ph / 2 + 14 * q} Z`, fill: 'url(#glass40)', stroke: '#4f7f93', 'stroke-width': 1.5 });
  halo(el('text', { x: xp, y: y0 + ph / 2 + 34 * q, 'text-anchor': 'middle', 'font-size': fs })).textContent = '유리판';
  S.pw = pw;
  S.dots = el('g'); S.trails = el('g'); S.atomG = el('g');
  S.FA = bigArrow(k, ORANGE, { bw: 5 * q, hl: 13 * q, hw: 15 * q });
  S.FL = halo(el('text', { 'font-size': 19 * q, fill: ORANGE, 'font-weight': 700, 'font-family': SERIF, 'font-style': 'italic' }));
  S.FL.innerHTML = `F${sb('z')}`;
  drawField(); drawDots(); draw();
});

// 자기력선. 아래 N극 홈에서 나와 위 뾰족한 날로 모인다. 선이 몰린 위쪽이 자기장이 세다. 기울기가 0이면 고른 평행선이다.
function drawField() {
  if (!S) return;
  const { el, q, mx0, mx1, tipY, grooveY } = S, g = grad() / GMAX, mw = mx1 - mx0;
  S.field.replaceChildren();
  const yb = grooveY, yt = tipY;
  for (let i = 0; i < 9; i++) {
    const u = (i + 0.5) / 9, xb = mx0 + 0.06 * mw + 0.88 * mw * u, c = mx0 + mw / 2, xt = c + (xb - c) * (1 - 0.75 * g);
    el('path', { d: `M${xb},${yb} C${xb},${yb - (yb - yt) * 0.45} ${xt},${yt + (yb - yt) * 0.35} ${xt},${yt}`, fill: 'none', stroke: BF, 'stroke-width': 1.6, opacity: 0.75 }, S.field);
    el('path', { d: `M${xb - 4 * q},${(yb + yt) / 2 + 6 * q} l${4 * q},${-8 * q} l${4 * q},${8 * q}`, fill: 'none', stroke: BF, 'stroke-width': 1.6, opacity: 0.75,
      transform: `translate(${((xt - xb) * 0.45).toFixed(1)},0)` }, S.field);
  }
  const lab = halo(el('text', { x: mx1 - 20 * q, y: (yb + yt) / 2 + 6 * q, 'text-anchor': 'end', 'font-size': 20 * q, fill: BF, 'font-weight': 700, 'font-family': SERIF, 'font-style': 'italic' }, S.field));
  lab.textContent = 'B';
}

// 원자 하나의 z 휨(px, 위가 +). 경로 위 가로 위치 x에서.
function zAt(a, x) {
  const { mx0, mx1, Zm } = S, s = a.F / (MU_B * GMAX * 1e3), mw = mx1 - mx0;
  if (x <= mx0) return 0;
  if (x <= mx1) return Zm * s * ((x - mx0) / mw) ** 2;
  return Zm * s * (1 + 2 * (x - mx1) / mw);
}

function fire() {
  const muz = quantum() ? spinMuZ(Math.random() < 0.5 ? 0.5 : -0.5) : MU_B * (2 * Math.random() - 1);
  atoms.push({ t: 0, F: sgForce(muz, grad() * 1e3), y: Math.random() * 2 - 1 });
  wait = 0;
}

function drawDots() {
  if (!S) return;
  const { el, xp, y0, pw, q } = S;
  S.dots.replaceChildren();
  for (const d of hits) {
    const x = xp + d.y * pw * 0.35, y = y0 - d.z - d.y * 14 * q * 0.7;
    el('circle', { cx: x, cy: y, r: 2.4 * q, fill: '#2b2f33', opacity: 0.8 }, S.dots);
  }
}

function draw() {
  if (!S) return;
  const { el, q, ox, ow, xp, y0, mx0, mx1 } = S, x0 = ox + ow;
  S.atomG.replaceChildren(); S.trails.replaceChildren();
  let inMag = null;
  for (const a of atoms) {
    const x = x0 + (xp - x0) * Math.min(1, a.t / FLY), z = zAt(a, x);
    // 지나온 길(옅은 선)
    const pts = [];
    for (let i = 0; i <= 24; i++) { const xx = x0 + (x - x0) * i / 24; pts.push(`${xx.toFixed(1)},${(y0 - zAt(a, xx)).toFixed(1)}`); }
    el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#8c939a', 'stroke-width': 1.2, opacity: 0.5 }, S.trails);
    el('circle', { cx: x, cy: y0 - z, r: 5.5 * q, fill: 'url(#ag40)', stroke: '#3b4248', 'stroke-width': 1 }, S.atomG);
    if (x > mx0 && x < mx1) inMag = { x, y: y0 - z, F: a.F };
  }
  // 극 사이를 지나는 원자 하나에 F_z 화살표
  if (inMag && Math.abs(inMag.F) > 1e-30) {
    const len = 46 * q * inMag.F / (MU_B * GMAX * 1e3);
    S.FA.set(inMag.x, inMag.y, inMag.x, inMag.y - len);
    S.set(S.FL, { x: inMag.x + 10 * q, y: inMag.y - len / 2 + 6 * q });
    S.FL.style.display = Math.abs(len) > 14 * q ? '' : 'none';
  } else { S.FA.set(0, 0, 0, 0); S.FL.style.display = 'none'; }
  reads();
}

function reads() {
  // 아직 닿은 원자가 없으면 모형이 허락하는 F_z를 보인다(양자는 두 값, 고전은 그 사이 모든 값).
  const f = sig(MU_B * grad() * 1e3);
  const pre = grad() === 0 ? 'F_z = 0\\ \\mathrm{N}' : quantum() ? `F_z = \\pm ${f}\\ \\mathrm{N}` : `-${f} \\le F_z \\le ${f}\\ \\mathrm{N}`;
  $('Fval').innerHTML = tex(`\\textcolor{#840025}{${lastF === null ? pre : `F_z = ${sig(lastF)}\\ \\mathrm{N}`}}`);
  $('cval').innerHTML = tex(`\\text{위 } ${up}\\quad \\text{아래 } ${down}`);
  $('gradval').innerHTML = tex(`${grad().toFixed(1)}\\ \\mathrm{T/mm}`);
}

const ck = clock({
  step(dt) {
    wait += dt;
    if (wait >= GAP) fire();
    for (const a of atoms) a.t += dt;
    for (const a of atoms) if (a.t >= FLY && !a.done) {
      a.done = true;
      const z = zAt(a, S.xp);
      hits.push({ z, y: a.y }); if (hits.length > 1500) hits.shift();
      if (z > 0.5) up++; else if (z < -0.5) down++;
      lastF = a.F;
      S.el('circle', { cx: S.xp + a.y * S.pw * 0.35, cy: S.y0 - z - a.y * 14 * S.q * 0.7, r: 2.4 * S.q, fill: '#2b2f33', opacity: 0.8 }, S.dots);
    }
    atoms = atoms.filter(a => !a.done);
    draw();
    return true;
  },
  reset,
});
function reset() { atoms = []; hits = []; wait = GAP; lastF = null; up = 0; down = 0; drawDots(); draw(); }
$('fire').addEventListener('click', () => { if (!ck.running) { ck.start(); } fire(); });
$('grad').addEventListener('input', () => { reset(); drawField(); });
$('model').addEventListener('change', reset);
reset();
