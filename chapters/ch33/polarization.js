// 33장 "편광" 시뮬레이션(공용 틀 core/simshell.js). 광원에서 나온 빛이 편광판 P_1, P_2를 차례로 지나 스크린에 닿는다(교재 그림 33.4.5).
// 판은 빛줄기를 비스듬히 본 모습이라 타원으로 그리고, 판 위 빗금이 편광 방향이다. 판의 편광 방향 각은 수직에서 잰다(테두리 눈금 10°마다, 맨 위가 0°).
// 들어오는 빛이 편광되지 않았으면 P_1을 지난 세기는 I_1 = I_0/2 (33.4.1, 1/2 규칙), 수직으로 편광됐으면 I_1 = I_0 cos²θ_1 (33.4.3)이다.
// P_2를 지난 세기는 I_2 = I_1 cos²θ (33.4.3)이고 θ는 두 판의 편광 방향 사이 각(0–90°)이다. I_0은 P_1에 들어오는 빛의 세기다.
// 판 앞, 사이, 뒤에 전기장 진동 방향을 양쪽 화살표(초록)로 그리고 길이는 그 자리 전기장 진폭(√I에 비례)이다. 편광되지 않은 빛은 여러 방향 화살표다.
// 빛줄기와 스크린의 밝기는 그 자리 세기에 비례한다. 판의 손잡이를 끌어 돌리면 편광 방향이 바뀐다(1° 단위).
// 오른쪽 그래프는 θ에 따른 I_2/I_0 = (I_1/I_0) cos²θ 곡선과 지금 θ의 점이다.
import { twoSheets, sig } from './em.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { sym, place, cardBox, dragHub } from './draw33.js';

const EC = '#009E73', RAD = Math.PI / 180;
const $ = id => document.getElementById(id);
const unpol = () => $('src').value === 'unpol', a1 = () => +$('a1').value, a2 = () => +$('a2').value;
let S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380)), fs = 14 * Math.sqrt(K);
  el('defs').innerHTML = `<linearGradient id="room33p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9edf2"/><stop offset="1" stop-color="#f7f8fa"/></linearGradient>
    <linearGradient id="lamp33" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa3ab"/><stop offset="0.5" stop-color="#e3e7ea"/><stop offset="1" stop-color="#6f7881"/></linearGradient>
    <radialGradient id="sheet33" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#b9bec4" stop-opacity="0.35"/><stop offset="1" stop-color="#6d737a" stop-opacity="0.5"/></radialGradient>
    <radialGradient id="spot33" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff7c2"/><stop offset="0.6" stop-color="#ffe680"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient>
    <linearGradient id="beam33" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0" stop-opacity="0.2"/><stop offset="0.5" stop-color="#ffe066"/><stop offset="1" stop-color="#fff3a0" stop-opacity="0.2"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room33p)' });
  const narrow = w < 700;
  readout(twoSheets(1, unpol(), a1(), a2()));
  // 배치. 넓으면 장치 | 그래프, 좁으면 장치만 위에, 그래프는 아래.
  const gw = narrow ? w - 70 : Math.min(300, 0.24 * w), devR = narrow ? w - 10 : w - gw - 70;
  const RY = Math.min(narrow ? 0.18 * h : 0.3 * h, 0.13 * devR), RX = 0.5 * RY;
  const cb = cardBox($('scene')), cardB = cb.length ? cb[0].y + cb[0].height : 0;
  const AY = narrow ? Math.max(0.36 * h, cardB + 1.15 * RY + 4) : 0.47 * h;
  const xs = { src: 20, p1: 0.36 * devR, p2: 0.64 * devR, scr: devR - 0.5 * RX - 10 };
  S = { k, el, w, h, K, fs, AY, RX, RY, xs };
  // 광학대 바닥 레일
  const floorY = AY + RY + 26 * K;
  el('rect', { x: 10, y: floorY, width: devR - 10, height: 10, rx: 3, fill: '#c2c8cd', stroke: '#6f7881', 'stroke-width': 1 });
  S.beam = el('g');
  // 광원(전구 상자)
  const lh = 0.9 * RY, lw = Math.max(60, 0.12 * devR);
  el('rect', { x: xs.src, y: AY - lh / 2, width: lw, height: lh, rx: 8, fill: 'url(#lamp33)', stroke: '#4f5861', 'stroke-width': 1.2 });
  for (let j = 1; j < 5; j++) el('line', { x1: xs.src + 10, y1: AY - lh / 2 + j * lh / 5, x2: xs.src + lw * 0.5, y2: AY - lh / 2 + j * lh / 5, stroke: '#5c6570', 'stroke-width': 1.5 });
  el('ellipse', { cx: xs.src + lw, cy: AY, rx: 0.18 * lh, ry: 0.36 * lh, fill: '#fff7c2', stroke: '#4f5861', 'stroke-width': 1.2 });
  el('rect', { x: xs.src + lw * 0.3, y: AY + lh / 2, width: 8, height: floorY - AY - lh / 2, fill: '#8d959d' });
  S.x0 = xs.src + lw + 0.18 * lh;
  // 스크린(비스듬히 본 판)
  const sh = 1.15 * RY, sx = xs.scr;
  el('rect', { x: sx - 4, y: AY + sh, width: 8, height: floorY - AY - sh, fill: '#8d959d' });
  el('polygon', { points: `${sx - 0.5 * RX},${AY - sh * 0.92} ${sx + 0.5 * RX},${AY - sh} ${sx + 0.5 * RX},${AY + sh} ${sx - 0.5 * RX},${AY + sh * 0.92}`, fill: '#2f3338', stroke: '#1a1a1a', 'stroke-width': 1.2 });
  S.spot = el('ellipse', { cx: sx, cy: AY, rx: 0.42 * RX, ry: 0.42 * RY, fill: 'url(#spot33)' });
  S.sheets = el('g'); S.vecs = el('g'); S.lab = el('g', { 'pointer-events': 'none' }); S.handles = el('g');
  // 그래프 자리
  S.gr = narrow ? { x0: 56, x1: w - 16, y0: floorY + 34, y1: h - 34 } : { x0: w - gw - 10, x1: w - 18, y0: AY - 0.7 * RY - 10, y1: AY + 0.9 * RY };
  S.graph = el('g');
  draw();
});

// 판 위 좌표(u 오른쪽, v 위, 단위원) → 화면
function D(cx, u, v) { return [cx + S.RX * u, S.AY - S.RY * v]; }

// 편광판 한 장. 고리 테두리와 눈금, 편광 방향 빗금, 손잡이.
function sheet(g, cx, ang, name) {
  const { el, RX, RY, AY, K } = S, t = ang * RAD, d = [Math.sin(t), Math.cos(t)], n = [Math.cos(t), -Math.sin(t)];
  el('rect', { x: cx - 4, y: AY + RY + 4, width: 8, height: 22 * K, fill: '#8d959d' }, g);
  el('ellipse', { cx, cy: AY, rx: RX * 1.08, ry: RY * 1.08, fill: '#3c4248', stroke: '#1a1a1a', 'stroke-width': 1.2 }, g);
  el('ellipse', { cx, cy: AY, rx: RX, ry: RY, fill: 'url(#sheet33)', stroke: '#1a1a1a', 'stroke-width': 1 }, g);
  for (let a = -180; a < 180; a += 10) {
    const r0 = a % 90 === 0 ? 0.9 : 0.95, p = D(cx, r0 * Math.sin(a * RAD), r0 * Math.cos(a * RAD)), q = D(cx, Math.sin(a * RAD), Math.cos(a * RAD));
    el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: '#d9dde1', 'stroke-width': a === 0 ? 2 : 0.8 }, g);
  }
  for (let o = -0.8; o <= 0.81; o += 0.16) {
    const hh = Math.sqrt(1 - o * o) * 0.86, p = D(cx, o * n[0] - hh * d[0], o * n[1] - hh * d[1]), q = D(cx, o * n[0] + hh * d[0], o * n[1] + hh * d[1]);
    el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: '#2a2e33', 'stroke-width': 1.3, opacity: 0.7 }, g);
  }
  // 손잡이. 편광 방향 위쪽 끝 테두리에 붙은 둥근 꼭지.
  const kp = D(cx, 1.08 * d[0], 1.08 * d[1]);
  el('circle', { cx: kp[0], cy: kp[1], r: 8 * K, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 2, 'data-drag': name, style: 'cursor: grab' }, S.handles);
}

// 전기장 진동 방향 양쪽 화살표. 판 위 좌표의 방향 ang(수직에서), 반길이 L(px 단위 RY 비율).
function osc(cx, ang, L) {
  const t = ang * RAD, [ax, ay] = D(cx, 0, 0), [bx, by] = D(cx, L * Math.sin(t), L * Math.cos(t)), K = S.K;
  for (const [ex, ey] of [[bx, by], [2 * ax - bx, 2 * ay - by]]) {
    const a = bigArrow(S.k, EC, { bw: 4 * K, hl: 11 * K, hw: 13 * K }); S.vecs.appendChild(a.g); a.set(ax, ay, ex, ey);
  }
  return [bx, by];
}

function draw() {
  if (!S) return;
  const { el, AY, RX, RY, xs, K, w, h } = S, r = twoSheets(1, unpol(), a1(), a2());
  S.beam.replaceChildren(); S.sheets.replaceChildren(); S.vecs.replaceChildren(); S.lab.replaceChildren(); S.handles.replaceChildren(); S.graph.replaceChildren();
  // 빛줄기. 구간마다 세기에 비례한 불투명도
  const bh = 0.36 * RY, seg = (x0, x1, I) => el('rect', { x: x0, y: AY - bh / 2, width: x1 - x0, height: bh, fill: 'url(#beam33)', opacity: (0.08 + 0.92 * I).toFixed(3) }, S.beam);
  seg(S.x0, xs.p1, 1); seg(xs.p1, xs.p2, r.I1); seg(xs.p2, xs.scr, r.I2);
  S.spot.setAttribute('opacity', r.I2.toFixed(3));
  sheet(S.sheets, xs.p1, a1(), 'a1'); sheet(S.sheets, xs.p2, a2(), 'a2');
  // 진동 방향. 판 앞(가운데), 사이, 뒤
  const L0 = 0.62, c0 = (S.x0 + xs.p1 - RX) / 2, c1 = (xs.p1 + xs.p2) / 2, c2 = (xs.p2 + xs.scr) / 2;
  if (unpol()) for (const a of [0, 60, 120]) osc(c0, a, L0); else osc(c0, 0, L0);
  const t1 = osc(c1, a1(), L0 * Math.sqrt(r.I1)), t2 = osc(c2, a2(), L0 * Math.sqrt(r.I2));
  // θ 표시. P_2 위에 P_1 방향(점선)과 P_2 방향 사이 호
  const diff = ((a2() - a1()) % 180 + 270) % 180 - 90, th = Math.abs(diff), base = a1(), end = base + diff;   // P_1 방향에서 P_2 방향까지 작은 쪽으로
  const dl = [D(xs.p2, -0.95 * Math.sin(base * RAD), -0.95 * Math.cos(base * RAD)), D(xs.p2, 0.95 * Math.sin(base * RAD), 0.95 * Math.cos(base * RAD))];
  el('line', { x1: dl[0][0], y1: dl[0][1], x2: dl[1][0], y2: dl[1][1], stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }, S.sheets);
  const arc = [];
  for (let j = 0; j <= 30; j++) { const a = (base + (end - base) * j / 30) * RAD; arc.push(D(xs.p2, 0.55 * Math.sin(a), 0.55 * Math.cos(a)).map(v => v.toFixed(1)).join(',')); }
  if (th > 0.5) el('polyline', { points: arc.join(' '), fill: 'none', stroke: '#ffffff', 'stroke-width': 2.2 }, S.sheets);
  // 라벨
  const taken = cardBox($('scene')), sz = 19 * Math.sqrt(K);
  for (const [cx, nm] of [[xs.p1, '1'], [xs.p2, '2']]) place(sym(el, S.lab, 'P', nm, sz), [[cx + RX + 22, AY + RY + 8], [cx - RX - 22, AY + RY + 8], [cx, AY + RY + 30 * K]], taken);
  if (th > 4) {
    const mid = (base + (end - base) / 2) * RAD, q = D(xs.p2, 0.75 * Math.sin(mid), 0.75 * Math.cos(mid));
    place(sym(el, S.lab, 'θ', '', sz, '#ffffff', false), [[q[0], q[1] + 6]], taken);
    S.lab.lastChild.setAttribute('stroke', '#2a2e33');
  }
  if (r.I1 > 0.03) place(sym(el, S.lab, 'E', '', sz, EC), labelSpots(t1, c1), taken);
  if (r.I2 > 0.03) place(sym(el, S.lab, 'E', '', sz, EC), labelSpots(t2, c2), taken);
  graph(r);
  readout(r);
}

// E 라벨 후보 자리. 화살표 위쪽 끝 둘레와 아래쪽 끝 둘레.
function labelSpots(t, cx) {
  const o = [2 * cx - t[0], 2 * S.AY - t[1]], r = [];
  for (const p of [t, o]) r.push([p[0] + 14, p[1] - 4], [p[0] - 14, p[1] - 4], [p[0], p[1] - 14], [p[0], p[1] + 22], [p[0] + 18, p[1] + 14], [p[0] - 18, p[1] + 14]);
  return r;
}

// θ(0–90°)에 따른 I_2/I_0 그래프
function graph(r) {
  const { el, fs } = S, { x0, x1, y0, y1 } = S.gr, g = S.graph, X = th => x0 + (x1 - x0) * th / 90, Y = v => y1 - (y1 - y0) * v;
  el('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 1.2 }, g);
  for (const v of [0, 0.5, 1]) {
    el('line', { x1: x0 - 5, x2: x0, y1: Y(v), y2: Y(v), stroke: '#1a1a1a' }, g);
    el('text', { x: x0 - 8, y: Y(v) + 4, 'text-anchor': 'end', 'font-size': 13, fill: '#555555' }, g).textContent = String(v);
  }
  for (const th of [0, 30, 60, 90]) {
    el('line', { x1: X(th), x2: X(th), y1: y1, y2: y1 + 5, stroke: '#1a1a1a' }, g);
    el('text', { x: X(th), y: y1 + 19, 'text-anchor': 'middle', 'font-size': 13, fill: '#555555' }, g).textContent = `${th}°`;
  }
  const nm = el('text', { x: x0, y: y0 - 8, 'font-size': 16, fill: '#1a1a1a' }, g);
  nm.innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">I</tspan><tspan font-style="italic" font-family="Times New Roman, serif" font-size="0.8em" dy="4">2</tspan><tspan dy="-4">/</tspan><tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">I</tspan><tspan font-style="italic" font-family="Times New Roman, serif" font-size="0.8em" dy="4">0</tspan>';
  const tl = el('text', { x: x1, y: y1 + 36, 'text-anchor': 'end', 'font-size': 16 }, g);
  tl.innerHTML = '<tspan font-style="italic" font-family="Times New Roman, serif" font-size="1.15em">θ</tspan>';
  const pts = [];
  for (let j = 0; j <= 90; j++) pts.push(`${X(j).toFixed(1)},${Y(r.I1 * Math.cos(j * RAD) ** 2).toFixed(1)}`);
  el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#0072B2', 'stroke-width': 2.5 }, g);
  el('circle', { cx: X(r.theta), cy: Y(r.I2), r: 5.5, fill: '#840025', stroke: '#ffffff', 'stroke-width': 1.5 }, g);
}

function readout(r) {
  $('a1val').innerHTML = tex(`${a1()}^\\circ`);
  $('a2val').innerHTML = tex(`${a2()}^\\circ`);
  $('thval').innerHTML = tex(`\\theta = ${r.theta}^\\circ`);
  $('I1val').innerHTML = tex(`I_1 = ${r.I1 ? `${sig(r.I1)}\\,I_0` : '0'}`);
  $('I2val').innerHTML = tex(`\\textcolor{#840025}{I_2 = ${r.I2 ? `${sig(r.I2)}\\,I_0` : '0'}}`);
}

// 손잡이 끌기. 판 중심에서 포인터까지의 방향(판 위 좌표)을 편광 방향으로 둔다. 편광 방향은 축이라 −90°–90°로 접는다.
const turn = (id, cx) => q => {
  const u = (q.x - cx()) / S.RX, v = -(q.y - S.AY) / S.RY;
  let a = Math.round(Math.atan2(u, v) / RAD);
  if (a > 90) a -= 180; if (a < -90) a += 180;
  if (a !== +$(id).value) { $(id).value = a; draw(); }
};
dragHub($('scene'), () => S.k.toSvg, { a1: turn('a1', () => S.xs.p1), a2: turn('a2', () => S.xs.p2) });
for (const id of ['src', 'a1', 'a2']) $(id).addEventListener('input', draw);
$('src').addEventListener('change', draw);
