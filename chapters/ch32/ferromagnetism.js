// 32장 "강자성" 시뮬레이션(공용 틀 core/simshell.js). 철심을 코일 P로 감은 롤런드 고리(교재 그림 32.8.1). 코일만의 자기장 B_0 = μ0 i_P n (32.8.1),
// 철심 안 자기장 B = B_0 + B_M (32.8.2)이다(n = 1000 turns/m).
// 왼쪽 장면은 고리(구리 감은 선, 코일 전류 i_P 화살표, 철심 안 B 화살표)와 철심 한 부분을 키워 본 자기 구역 96칸이다(모형의 구역 960개 가운데 켜짐값 순서로 고르게 고른 것).
// 칸마다 자기 쌍극자 방향(+는 B_0 쪽, 노랑, −는 반대, 하늘색)을 화살표로 보이고 방향이 다른 칸 사이에만 구역 벽(검은 선)을 긋는다.
// B_M은 matter.js의 자기 이력 모형(구역마다 켜지는 B_0, 꺼지는 B_0가 다른 프라이자흐 모형, 포화 1.5 T)이다. 칸의 켜짐값은 공간에서 매끄럽게 바뀌게
// 늘어놓아 B_0를 키우면 + 구역이 이웃으로 커진다. 오른쪽 그래프는 B_M–B_0의 지나온 길과 지금 점이고 점을 끌면 i_P가 바뀐다.
// "기록"(2026-12-09)은 i_P = 0에 돌아왔을 때의 잔류 B_M을 그래프 세로축 위 점(번호)으로 남기고 왼쪽 위 목록에 그 직전에 다녀온 끝 i_P와 함께 적는다.
// 연속 기록이다. 켜 두면 0.3 s마다 살펴 i_P = 0이고 직전 점과 B_M이나 다녀온 끝이 다를 때만 찍는다. i_P가 0이 아니면 기다린다. 같은 i_P = 0에서도 다녀온 길에 따라 B_M이 다른 것(잔류 자기화)을 학생이 기록으로 견준다.
// 처음으로(↺)는 자기화되지 않은 처음 상태(점 a)로 되돌리고 기록을 지운다. slider를 크게 옮겨도 그 사이 값을 차례로 지난다.
import { coilB0, hysteresis, makeCells } from './matter.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { paints, sym, sub, halo, num, numText, clamp, dragger, setSlider, plotFrame, it, BFLD, CUR, RED } from './scenery.js';

const N = 1000, NC = 12, NR = 8, BX = 3, BY = 2;   // 그래프 축 B_0 ±3 mT, B_M ±2 T
const $ = id => document.getElementById(id);
const dragG = dragger($('graphs'));
// 구역은 960개로 B_M을 구하고 그 가운데 켜짐값 순서로 고르게 10개마다 하나씩 96개를 칸에 보인다.
// 칸 배치는 매끄러운 무늬 f(c, r)의 순서대로 켜짐값(a)이 작은 구역부터 놓는다.
const cells = makeCells(10 * NC * NR), order = [];
for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) order.push({ j: r * NC + c, f: Math.sin(0.9 * c + 0.4) + Math.cos(1.1 * r - 0.3 * c) + 0.6 * Math.sin(0.5 * c * r + 1) });
order.sort((p, q) => p.f - q.f);
const byA = cells.map((c, j) => j).sort((p, q) => cells[p].a - cells[q].a).filter((j, k) => k % 10 === 5);
const place = new Array(NC * NR);   // place[칸 번호] = 구역 번호
order.forEach((o, k) => { place[o.j] = byA[k]; });
const H = hysteresis({ cells });
let path = [[0, 0]], S = null, G = null, recs = [], ext = 0;   // ext: 지금까지 다녀온 끝 i_P(부호가 바뀌면 새로 잰다)

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 560), 0.85, 1.6), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;
  // 고리(왼쪽 아래)와 자기 구역(오른쪽)
  const Ro = Math.min(0.2 * w, (h - cardB - 40 * K) / 2), Ri = 0.62 * Ro, RX = 26 * K + Ro + 18 * K, RY = cardB + 20 * K + Ro + 10 * K;
  S = { el, set: k.set, K, q, w, h, RX, RY, Ro, Ri };
  el('circle', { cx: RX, cy: RY, r: Ro, fill: 'url(#iron)', stroke: '#2f363d', 'stroke-width': 1.5 });
  el('circle', { cx: RX, cy: RY, r: Ri, fill: '#f4f6f8', stroke: '#2f363d', 'stroke-width': 1.5 });
  // 감은 선. 고리를 가로지르는 구리선 36가닥
  for (let j = 0; j < 36; j++) {
    const a = 2 * Math.PI * j / 36 + 0.05;
    if (Math.abs(a - 0.3 * Math.PI) < 0.12) continue;   // 끌어낸 선 자리
    el('line', { x1: RX + (Ri - 3 * K) * Math.cos(a), y1: RY + (Ri - 3 * K) * Math.sin(a), x2: RX + (Ro + 3 * K) * Math.cos(a + 0.06), y2: RY + (Ro + 3 * K) * Math.sin(a + 0.06), stroke: 'url(#copper)', 'stroke-width': 4 * K, 'stroke-linecap': 'round' });
  }
  // 끌어낸 두 선(오른쪽 아래)과 전류 화살표
  const la = 0.3 * Math.PI, lx = RX + Ro * Math.cos(la), ly = RY + Ro * Math.sin(la);
  for (const d of [-6, 6]) el('line', { x1: lx + d * K * Math.sin(la), y1: ly - d * K * Math.cos(la), x2: lx + 46 * K * Math.cos(la) + d * K * Math.sin(la), y2: ly + 46 * K * Math.sin(la) - d * K * Math.cos(la), stroke: '#b9692e', 'stroke-width': 3 * K, 'stroke-linecap': 'round' });
  S.Ia = bigArrow(k, CUR, { bw: 5 * K, hl: 12 * K, hw: 15 * K });
  S.lead = { x: lx + 6 * K * Math.sin(la), y: ly - 6 * K * Math.cos(la), ux: Math.cos(la), uy: Math.sin(la) };
  S.Il = halo(sym(el, sub('i', 'P'), { 'font-size': 18 * q, fill: CUR, 'text-anchor': 'middle' }));
  halo(sym(el, 'P', { x: RX - Ro - 8 * K, y: RY - Ro * 0.75, 'font-size': 18 * q, fill: '#1a1a1a', 'font-style': 'normal', 'text-anchor': 'end' }));
  // 철심 안 B(시계 방향이 양). 고리 가운데 반지름의 호 화살표 둘
  S.arcs = [el('path', { fill: 'none', stroke: BFLD, 'stroke-linecap': 'round' }), el('path', { fill: 'none', stroke: BFLD, 'stroke-linecap': 'round' })];
  S.heads = [el('path', { fill: BFLD }), el('path', { fill: BFLD })];
  S.Bl = halo(sym(el, 'B', { 'font-size': 19 * q, fill: BFLD, 'text-anchor': 'middle' }));
  // 자기 구역(고리 위쪽 한 부분을 키운 것)
  const gx0 = RX + Ro + 44 * K, gx1 = w - 16 * K, cw = (gx1 - gx0) / NC, gy0 = Math.max(cardB + 20 * K, 0.5 * h - 0.5 * cw * NR), gy1 = gy0 + cw * NR;
  Object.assign(S, { gx0, gy0, cw });
  const zx = RX, zy = RY - (Ro + Ri) / 2, zr = (Ro - Ri) / 2 + 4 * K;
  el('circle', { cx: zx, cy: zy, r: zr, fill: 'none', stroke: '#1a1a1a', 'stroke-width': 1.5, 'stroke-dasharray': '4 3' });
  el('path', { d: `M${zx + zr * 0.7},${zy - zr * 0.7} L${gx0},${gy0} M${zx + zr * 0.7},${zy + zr * 0.7} L${gx0},${gy1}`, stroke: '#8a8a8a', 'stroke-width': 1.2, 'stroke-dasharray': '4 3' });
  S.cellG = el('g'); S.walls = el('path', { fill: 'none', stroke: '#1a1a1a', 'stroke-width': 2.2, 'stroke-linecap': 'round' });
  el('rect', { x: gx0, y: gy0, width: cw * NC, height: cw * NR, fill: 'none', stroke: '#1a1a1a', 'stroke-width': 2 });
  S.cellEls = [];
  for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
    const x = gx0 + c * cw, y = gy0 + r * cw;
    S.cellEls.push({ x, y, rect: el('rect', { x, y, width: cw, height: cw }, S.cellG), arr: el('path', { fill: '#1a1a1a' }, S.cellG) });
  }
  el('text', { x: gx0, y: gy1 + 20 * q, 'font-size': 14 * q, fill: '#1a1a1a' }).textContent = '자기 구역';
  draw();
});
stage($('graphs'), k => {
  const P = plotFrame(k, { x: 0, y: 0, w: k.w, h: k.h, xr: [-BX, BX], yr: [-BY, BY], xname: `${it('B')}<tspan baseline-shift="sub" font-size="0.7em">0</tspan> (mT)`, yname: `${it('B')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">M</tspan> (T)`, color: '#1a1a1a', grid: true });
  const el = k.el;
  el('line', { x1: P.gx(0), x2: P.gx(0), y1: P.T, y2: P.B, stroke: '#8a8a8a' }, P.g);
  el('line', { x1: P.L, x2: P.R, y1: P.gy(0), y2: P.gy(0), stroke: '#8a8a8a' }, P.g);
  G = { k, P, path: el('polyline', { fill: 'none', stroke: '#1a1a1a', 'stroke-width': 2.4, 'stroke-linejoin': 'round' }, P.g) };
  P.frame();
  G.recs = el('g'); G.list = el('g');
  G.dot = el('circle', { r: 8, fill: RED, stroke: '#ffffff', 'stroke-width': 2.5 });
  dragG(G.dot, x => setSlider($('i'), clamp(P.vx(x), -BX, BX) * 1e-3 / coilB0(1, N)));
  draw();
});

// B_0를 지금 값에서 목표값까지 0.02 mT 이하 걸음으로 옮기며 지나온 길에 점을 더한다.
function go(target) {
  const from = H.B0, n = Math.max(1, Math.ceil(Math.abs(target - from) / 2e-5));
  for (let j = 1; j <= n; j++) { const b = from + (target - from) * j / n; path.push([b, H.to(b)]); }
  if (path.length > 6000) path = path.slice(-6000);
}

function draw() {
  const B0 = H.B0, BM = H.BM(), Bs = 1.5;
  if (S) {
    const { el, set, K, RX, RY, Ro, Ri } = S, st = H.states;
    // 자기 구역
    S.cellEls.forEach((c, j) => {
      const up = st[place[j]] > 0, cw = S.cw, cx = c.x + cw / 2, cy = c.y + cw / 2, L = 0.32 * cw, d = up ? 1 : -1;
      c.rect.setAttribute('fill', up ? '#F0E442' : '#56B4E9');
      c.arr.setAttribute('d', `M${cx - d * L},${cy - 1.2 * K} H${cx + d * (L - 5 * K)} V${cy - 4 * K} L${cx + d * L},${cy} L${cx + d * (L - 5 * K)},${cy + 4 * K} V${cy + 1.2 * K} H${cx - d * L} Z`);
    });
    let d = '';
    for (let r = 0; r < NR; r++) for (let c = 0; c < NC; c++) {
      const j = r * NC + c, x = S.gx0 + c * S.cw, y = S.gy0 + r * S.cw, s0 = st[place[j]];
      if (c < NC - 1 && st[place[j + 1]] !== s0) d += `M${(x + S.cw).toFixed(1)},${y.toFixed(1)} v${S.cw.toFixed(1)}`;
      if (r < NR - 1 && st[place[j + NC]] !== s0) d += `M${x.toFixed(1)},${(y + S.cw).toFixed(1)} h${S.cw.toFixed(1)}`;
    }
    S.walls.setAttribute('d', d);
    // 철심 안 B 화살표. 굵기와 길이가 |B|/1.5 T에 비례, 양이면 시계 방향
    const B = B0 + BM, f = clamp(Math.abs(B) / Bs, 0, 1), rm = (Ro + Ri) / 2, span = 1.1 * f, sg = Math.sign(B);
    [Math.PI * 0.75, -Math.PI * 0.25].forEach((c0, j) => {
      const a0 = c0 - sg * span / 2, a1 = c0 + sg * span / 2, show = f > 0.02;
      S.arcs[j].style.display = S.heads[j].style.display = show ? '' : 'none';
      if (!show) return;
      S.arcs[j].setAttribute('d', `M${RX + rm * Math.cos(a0)},${RY + rm * Math.sin(a0)} A${rm},${rm} 0 0 ${sg > 0 ? 1 : 0} ${RX + rm * Math.cos(a1)},${RY + rm * Math.sin(a1)}`);
      S.arcs[j].setAttribute('stroke-width', (3 + 5 * f) * K);
      const tx = -Math.sin(a1) * sg, ty = Math.cos(a1) * sg, nx = -ty, ny = tx, hx = RX + rm * Math.cos(a1) + tx * 10 * K, hy = RY + rm * Math.sin(a1) + ty * 10 * K, hw = (7 + 4 * f) * K;
      S.heads[j].setAttribute('d', `M${hx},${hy} L${hx - tx * 14 * K + nx * hw},${hy - ty * 14 * K + ny * hw} L${hx - tx * 14 * K - nx * hw},${hy - ty * 14 * K - ny * hw} Z`);
    });
    set(S.Bl, { x: RX, y: RY + 7 });
    S.Bl.style.display = f > 0.02 ? '' : 'none';
    // 코일 전류(끌어낸 선 옆). 양이면 고리로 들어가는 쪽
    const i = +$('i').value, L = 34 * K * Math.abs(i) / 2, { x, y, ux, uy } = S.lead, mx = x + 30 * K * ux + 12 * K * uy, my = y + 30 * K * uy - 12 * K * ux;
    const s = i >= 0 ? -1 : 1;
    S.Ia.set(mx - s * ux * L / 2, my - s * uy * L / 2, mx + s * ux * L / 2, my + s * uy * L / 2);
    set(S.Il, { x: mx + 18 * K * uy, y: my - 18 * K * ux + 6 });
    S.Il.style.display = L < 6 ? 'none' : '';
  }
  if (G) {
    const { P, k } = G;
    G.path.setAttribute('points', path.map(([b, m]) => `${P.gx(b * 1e3).toFixed(1)},${P.gy(m).toFixed(1)}`).join(' '));
    k.set(G.dot, { cx: P.gx(B0 * 1e3), cy: P.gy(BM) });
    drawRec();
  }
  $('B0val').innerHTML = tex(`B_0 = \\mu_0 i_P n = ${num(B0 * 1e3)}\\ \\mathrm{mT}`);
  $('BMval').innerHTML = tex(`B_M = ${num(BM)}\\ \\mathrm{T}`);
  $('Bval').innerHTML = tex(`\\textcolor{#840025}{B = ${num(B0 + BM)}\\ \\mathrm{T}}`);
  $('ival').innerHTML = tex(`${(+$('i').value).toFixed(2)}\\ \\mathrm{A}`);
}

// 기록 점(세로축 위, 번호)과 왼쪽 위 목록(최근 4개)
function drawRec() {
  const { P, k } = G, el = k.el;
  G.recs.replaceChildren(); G.list.replaceChildren();
  recs.forEach((r, j) => {
    const x = P.gx(0), y = P.gy(r.BM);
    el('path', { d: `M${x},${y - 7} L${x + 7},${y} L${x},${y + 7} L${x - 7},${y} Z`, fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 1.5 }, G.recs);
    halo(el('text', { x: x + 11, y: y + (r.BM >= 0 ? -6 : 16), 'font-size': 13, fill: '#1a1a1a' }, G.recs), 3).textContent = String(j + 1);
  });
  recs.slice(-4).forEach((r, j) => {
    const n = recs.length - Math.min(4, recs.length) + j + 1;
    el('text', { x: P.L + 10, y: P.T + 20 + 20 * j, 'font-size': 13, fill: '#1a1a1a' }, G.list).innerHTML =
      `${n}  ${it('B')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">M</tspan> = ${numText(r.BM)} T  (앞서 ${it('i')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">P</tspan> = ${numText(r.ext)} A)`;
  });
}
$('i').addEventListener('input', () => {
  const i = +$('i').value;
  if (i !== 0 && (Math.sign(i) !== Math.sign(ext) || Math.abs(i) > Math.abs(ext))) ext = i;
  go(coilB0(i, N)); draw();
});
// 기록을 켜 두면 0.3 s마다 살펴 i_P = 0일 때 잔류 B_M을 찍는다. 직전 점과 B_M, 다녀온 끝이 같으면 건너뛴다(가만히 있으면 점이 쌓이지 않는다).
autoRecord({ every: 0.3, ready: () => (+$('i').value !== 0 ? '0 A에서 기록' : path.length < 2 ? '전류를 바꾸기' : ''), take() {
  const BM = H.BM(), last = recs[recs.length - 1];
  if (last && Math.abs(last.BM - BM) < 1e-9 && last.ext === ext) return false;
  recs.push({ BM, ext }); if (recs.length > 12) recs.shift(); draw(); return true;
} });
$('reset').addEventListener('click', () => { H.reset(); path = [[0, 0]]; recs = []; ext = 0; $('i').value = 0; draw(); });
draw();
