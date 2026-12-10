// 33장 "편광" 시뮬레이션(2026-12-08 고침, 계산 em.js, 기록 그래프 recplot.js).
// 학생이 알아내는 것 하나: 편광된 빛이 편광판을 지난 세기는 두 편광 방향 사이 각의 cos²에 비례하고(33.4.3)
// 편광되지 않은 빛은 첫 판에서 절반이 된다(33.4.1). 서로 수직인 두 판 사이에 비스듬한 판을 끼우면 빛이 다시 나온다.
// 장면: 광원에서 나온 빛이 편광판 P1, (끼우면) 가운데 판 P3, 편광판 P2를 차례로 지나 스크린에 닿는다. 판은 빛줄기를 비스듬히 본 타원이고
// 빗금이 편광 방향이다(수직에서 잰 각, 테두리 손잡이를 끌어 돌린다). 판 사이마다 전기장 진동 방향을 양쪽 화살표로 그리고 길이는 √I에 비례한다.
// 측정: 광도계를 빛줄기 따라 끌어 놓으면 그 자리 세기 I/I0을 화면에 보인다(I0은 P1에 들어오는 세기). "기록"은 연속 기록이다.
// 켜 두면 0.4 s마다 (θ, I/I0)를 오른쪽 그래프에 찍는다(직전 점과 같으면 건너뜀). θ는 P1과 P2의 편광 방향 사이 각(0–90°)이고 가운데 판을 끼운 기록은 주황 점이다.
// 기록이 셋 이상이면 식 (33.4.3) 곡선 I/I0 = (I1/I0)cos²θ를 켤 수 있다. ↺는 기록을 지우고 처음 설정으로 돌린다.
import { throughSheets, between, sig } from './em.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { sym, place, cardBox, dragHub } from './draw33.js';
import { panel, legend, dot, it, sb, INK } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const EC = '#009E73', RAD = Math.PI / 180, ORANGE = '#D55E00', START = { src: 'unpol', a1: 0, a2: 40, a3: 45, m: 0.86 };
const $ = id => document.getElementById(id);
const unpol = () => $('src').value === 'unpol', a1 = () => +$('a1').value, a2 = () => +$('a2').value, a3 = () => +$('a3').value, third = () => $('third').checked;
let S = null, G = null, recs = [], mfr = START.m;   // mfr: 광도계 자리(장치 폭에 대한 비)

// 판 차례와 판마다 지난 세기
function chain() {
  const sh = [{ id: 'a1', a: a1(), name: '1' }];
  if (third()) sh.push({ id: 'a3', a: a3(), name: '3' });
  sh.push({ id: 'a2', a: a2(), name: '2' });
  const I = throughSheets(1, unpol(), sh.map(s => s.a));
  sh.forEach((s, j) => { s.I = I[j]; });
  return sh;
}

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380));
  el('defs').innerHTML = `<linearGradient id="room33p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9edf2"/><stop offset="1" stop-color="#f7f8fa"/></linearGradient>
    <linearGradient id="lamp33" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa3ab"/><stop offset="0.5" stop-color="#e3e7ea"/><stop offset="1" stop-color="#6f7881"/></linearGradient>
    <radialGradient id="sheet33" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#b9bec4" stop-opacity="0.35"/><stop offset="1" stop-color="#6d737a" stop-opacity="0.5"/></radialGradient>
    <radialGradient id="spot33" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#fff7c2"/><stop offset="0.6" stop-color="#ffe680"/><stop offset="1" stop-color="#ffe680" stop-opacity="0"/></radialGradient>
    <linearGradient id="beam33" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0" stop-opacity="0.2"/><stop offset="0.5" stop-color="#ffe066"/><stop offset="1" stop-color="#fff3a0" stop-opacity="0.2"/></linearGradient>
    <linearGradient id="met33" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b636b"/><stop offset="1" stop-color="#2f343a"/></linearGradient>
    <linearGradient id="lcd33" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#room33p)' });
  readout(chain());
  const cb = cardBox($('scene')), cardB = cb.length ? cb[0].y + cb[0].height : 0, devR = w - 10;
  const RY = Math.min(0.24 * h, 0.12 * devR), RX = 0.5 * RY;
  const floorY = h - 22 * K, AY = Math.max(cardB + 1.15 * RY + 16, Math.min(0.5 * h, floorY - RY - 40 * K - 52 * K));
  const xs = { src: 14, p1: 0.3 * devR, p3: 0.48 * devR, p2: 0.66 * devR, scr: devR - 0.5 * RX - 10 };
  S = { k, el, w, h, K, AY, RX, RY, xs, floorY, devR };
  el('rect', { x: 10, y: floorY, width: devR - 10, height: 10, rx: 3, fill: '#c2c8cd', stroke: '#6f7881', 'stroke-width': 1 });
  S.beam = el('g');
  const lh = 0.9 * RY, lw = Math.max(50, 0.1 * devR);
  el('rect', { x: xs.src, y: AY - lh / 2, width: lw, height: lh, rx: 8, fill: 'url(#lamp33)', stroke: '#4f5861', 'stroke-width': 1.2 });
  for (let j = 1; j < 5; j++) el('line', { x1: xs.src + 10, y1: AY - lh / 2 + j * lh / 5, x2: xs.src + lw * 0.5, y2: AY - lh / 2 + j * lh / 5, stroke: '#5c6570', 'stroke-width': 1.5 });
  el('ellipse', { cx: xs.src + lw, cy: AY, rx: 0.18 * lh, ry: 0.36 * lh, fill: '#fff7c2', stroke: '#4f5861', 'stroke-width': 1.2 });
  el('rect', { x: xs.src + lw * 0.3, y: AY + lh / 2, width: 8, height: floorY - AY - lh / 2, fill: '#8d959d' });
  S.x0 = xs.src + lw + 0.18 * lh;
  const sh = 1.15 * RY, sx = xs.scr;
  el('rect', { x: sx - 4, y: AY + sh, width: 8, height: floorY - AY - sh, fill: '#8d959d' });
  el('polygon', { points: `${sx - 0.5 * RX},${AY - sh * 0.92} ${sx + 0.5 * RX},${AY - sh} ${sx + 0.5 * RX},${AY + sh} ${sx - 0.5 * RX},${AY + sh * 0.92}`, fill: '#2f3338', stroke: '#1a1a1a', 'stroke-width': 1.2 });
  S.spot = el('ellipse', { cx: sx, cy: AY, rx: 0.42 * RX, ry: 0.42 * RY, fill: 'url(#spot33)' });
  S.sheets = el('g'); S.vecs = el('g'); S.meter = el('g', { style: 'cursor: ew-resize', 'data-drag': 'meter' }); S.lab = el('g', { 'pointer-events': 'none' }); S.handles = el('g');
  draw();
});

// 판 위 좌표(u 오른쪽, v 위, 단위원) → 화면
function D(cx, u, v) { return [cx + S.RX * u, S.AY - S.RY * v]; }

function sheet(g, cx, ang, id) {
  const { el, RX, RY, AY, K, floorY } = S, t = ang * RAD, d = [Math.sin(t), Math.cos(t)], n = [Math.cos(t), -Math.sin(t)];
  el('rect', { x: cx - 4, y: AY + RY + 4, width: 8, height: floorY - AY - RY - 4, fill: '#8d959d' }, g);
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
  const kp = D(cx, 1.08 * d[0], 1.08 * d[1]);
  S.knobs.push({ x: kp[0] - 10 * K, y: kp[1] - 10 * K, width: 20 * K, height: 20 * K });
  el('circle', { cx: kp[0], cy: kp[1], r: 8 * K, fill: '#ffffff', stroke: '#1a1a1a', 'stroke-width': 2, 'data-drag': id, style: 'cursor: grab' }, S.handles);
}

function osc(cx, ang, L) {
  const t = ang * RAD, [ax, ay] = D(cx, 0, 0), [bx, by] = D(cx, L * Math.sin(t), L * Math.cos(t)), K = S.K;
  for (const [ex, ey] of [[bx, by], [2 * ax - bx, 2 * ay - by]]) {
    const a = bigArrow(S.k, EC, { bw: 4 * K, hl: 11 * K, hw: 13 * K }); S.vecs.appendChild(a.g); a.set(ax, ay, ex, ey);
  }
  return [bx, by];
}

// 광도계 자리(px). 판 바로 위에는 놓지 않는다.
function meterX(sh) {
  const { xs, RX, x0 } = S, lo = x0 + 14, hi = xs.scr - 0.5 * RX - 16;
  let x = Math.max(lo, Math.min(hi, xs.src + mfr * (S.devR - xs.src)));
  for (const s of sh) { const c = xs['p' + s.name], m = RX * 1.08 + 16; if (Math.abs(x - c) < m) x = x < c ? c - m : c + m; }
  return x;
}
// 광도계 자리의 세기 I/I0
function meterI(sh, x) {
  let I = 1;
  for (const s of sh) if (S.xs['p' + s.name] < x) I = s.I;
  return I;
}

function draw() {
  if (!S) return;
  const { el, AY, RX, RY, xs, K } = S, sh = chain(), last = sh[sh.length - 1].I;
  for (const g of [S.beam, S.sheets, S.vecs, S.lab, S.handles, S.meter]) g.replaceChildren();
  S.knobs = [];
  const bh = 0.36 * RY, seg = (x0, x1, I) => el('rect', { x: x0, y: AY - bh / 2, width: Math.max(0, x1 - x0), height: bh, fill: 'url(#beam33)', opacity: (0.08 + 0.92 * I).toFixed(3) }, S.beam);
  const xsOf = s => xs['p' + s.name];
  let xPrev = S.x0, Iprev = 1;
  for (const s of sh) { seg(xPrev, xsOf(s), Iprev); xPrev = xsOf(s); Iprev = s.I; }
  seg(xPrev, xs.scr, last);
  S.spot.setAttribute('opacity', last.toFixed(3));
  for (const s of sh) sheet(S.sheets, xsOf(s), s.a, s.id);
  // 진동 방향. 첫 판 앞, 판 사이마다
  const L0 = 0.62, c0 = (S.x0 + xs.p1 - RX) / 2;
  if (unpol()) for (const a of [0, 60, 120]) osc(c0, a, L0); else osc(c0, 0, L0);
  const tips = sh.map((s, j) => { const nx = j + 1 < sh.length ? xsOf(sh[j + 1]) : xs.scr, c = (xsOf(s) + nx) / 2; return { c, t: s.I > 1e-4 ? osc(c, s.a, L0 * Math.sqrt(s.I)) : null, I: s.I }; });
  // θ 표시. P2 위에 P1 방향(점선)과 P2 방향 사이 호
  const diff = ((a2() - a1()) % 180 + 270) % 180 - 90, th = Math.abs(diff), base = a1(), end = base + diff;
  const dl = [D(xs.p2, -0.95 * Math.sin(base * RAD), -0.95 * Math.cos(base * RAD)), D(xs.p2, 0.95 * Math.sin(base * RAD), 0.95 * Math.cos(base * RAD))];
  el('line', { x1: dl[0][0], y1: dl[0][1], x2: dl[1][0], y2: dl[1][1], stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-dasharray': '6 4' }, S.sheets);
  const arc = [];
  for (let j = 0; j <= 30; j++) { const a = (base + (end - base) * j / 30) * RAD; arc.push(D(xs.p2, 0.55 * Math.sin(a), 0.55 * Math.cos(a)).map(v => v.toFixed(1)).join(',')); }
  if (th > 0.5) el('polyline', { points: arc.join(' '), fill: 'none', stroke: '#ffffff', 'stroke-width': 2.2 }, S.sheets);
  // 광도계. 빛을 받는 판과 받침, 받침 위 화면
  const mx = meterX(sh), mI = meterI(sh, mx), mh = 0.62 * RY, mw = 16 * K, lw = 62 * K, lh = 26 * K, ly = AY + RY + 12 * K;
  el('rect', { x: mx - 3, y: AY + mh / 2, width: 6, height: S.floorY - AY - mh / 2, fill: '#8d959d' }, S.meter);
  el('rect', { x: mx - mw / 2, y: AY - mh / 2, width: mw, height: mh, rx: 4, fill: 'url(#met33)', stroke: '#1f2327' }, S.meter);
  el('rect', { x: mx - mw / 2 - 3, y: AY - mh * 0.36, width: 5, height: 0.72 * mh, rx: 2, fill: '#f6f2d8', stroke: '#1f2327', 'stroke-width': 0.8 }, S.meter);
  el('rect', { x: mx - lw / 2, y: ly, width: lw, height: lh, rx: 5, fill: 'url(#met33)', stroke: '#1f2327' }, S.meter);
  el('rect', { x: mx - lw / 2 + 4, y: ly + 4, width: lw - 8, height: lh - 8, rx: 3, fill: 'url(#lcd33)', stroke: '#1f2327', 'stroke-width': 0.8 }, S.meter);
  el('text', { x: mx + lw / 2 - 8, y: ly + lh / 2 + 5 * K, 'text-anchor': 'end', 'font-size': 14 * K, 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK }, S.meter).textContent = mI.toFixed(3);
  el('rect', { x: mx - lw / 2, y: AY - mh / 2 - 4, width: lw, height: ly + lh - AY + mh / 2 + 8, fill: '#ffffff', 'fill-opacity': 0.01 }, S.meter);
  // 이름
  const taken = [...cardBox($('scene')), ...S.knobs, { x: mx - lw / 2 - 2, y: ly - 2, width: lw + 4, height: lh + 4 }], sz = 19 * Math.sqrt(K);
  for (const s of sh) place(sym(el, S.lab, 'P', s.name, sz), [[xsOf(s), AY - RY * 1.08 - 12], [xsOf(s) + RX * 0.8 + 14, AY - RY * 0.9], [xsOf(s) - RX * 0.8 - 14, AY - RY * 0.9], [xsOf(s) + RX + 18, AY + RY + 8], [xsOf(s) - RX - 18, AY + RY + 8]], taken);
  if (th > 4) {
    const mid = (base + (end - base) / 2) * RAD, q = D(xs.p2, 0.75 * Math.sin(mid), 0.75 * Math.cos(mid));
    place(sym(el, S.lab, 'θ', '', sz, '#ffffff', false), [[q[0], q[1] + 6]], taken);
    S.lab.lastChild.setAttribute('stroke', '#2a2e33');
  }
  for (const q of tips) if (q.t && q.I > 0.03) place(sym(el, S.lab, 'E', '', sz, EC), labelSpots(q.t, q.c), taken);
  S.mx = mx;
  readout(sh, mI);
  drawGraph();
}

function labelSpots(t, cx) {
  const o = [2 * cx - t[0], 2 * S.AY - t[1]], r = [];
  for (const p of [t, o]) r.push([p[0] + 14, p[1] - 4], [p[0] - 14, p[1] - 4], [p[0], p[1] - 14], [p[0], p[1] + 22], [p[0] + 18, p[1] + 14], [p[0] - 18, p[1] + 14]);
  return r;
}

// 그래프. 가로 θ 0–90°, 세로 I/I0 0–1
stage($('graphs'), k => {
  const { el, w, h } = k, L = 60, R = w - 18, T = 54, B = h - 56;
  const P = panel(k, { L, T, R, B, id: 'clip33p', xname: `${it('θ')} (°)`, yname: `${sb('I', '')}/${sb('I', '0')}` });
  P.yt.innerHTML = `${it('I')}/${sb('I', '0')}`;
  P.set(0, 90, 0, 1, 15, 0.25);
  const lgY = T - 26;
  legend(k, R, lgY, [{ mark: 'dot', color: ORANGE, text: `${sb('P', '3')} 끼움` }, { mark: 'dot', color: INK, text: '기록' }, { mark: 'ring', color: '#0072B2', text: '지금' }]);
  G = { k, P };
  G.ref = el('path', { fill: 'none', stroke: '#0072B2', 'stroke-width': 2.2, 'stroke-dasharray': '7 5' }, P.layer);
  G.refKey = legend(k, R, lgY - 22, [{ mark: 'dash', color: '#0072B2', text: '식 (33.4.3)' }]);
  G.pts = el('g', {}, P.layer);
  G.cur = el('circle', { r: 7, fill: 'none', stroke: '#0072B2', 'stroke-width': 2.5 }, P.layer);
  drawGraph();
});

function drawGraph() {
  if (!G || !S) return;
  const { k, P } = G, sh = chain(), I1 = sh[0].I, th = between(a1(), a2());
  $('ref').disabled = recs.length < 3;
  if ($('ref').disabled) $('ref').checked = false;
  const on = $('ref').checked;
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) G.ref.setAttribute('d', P.path(x => I1 * Math.cos(x * RAD) ** 2, 0, 90));
  G.pts.replaceChildren();
  // 지금 광원과 다른 광원으로 잰 기록은 속 빈 옅은 점으로 둔다(한 그래프에 섞여 읽히지 않게)
  for (const r of recs) dot(k, P, r.th, r.I, r.src === $('src').value, r.third ? ORANGE : INK, G.pts);
  k.set(G.cur, { cx: P.gx(th), cy: P.gy(meterI(sh, S.mx ?? 0)) });
}

function readout(sh, mI = 0) {
  $('a1val').innerHTML = tex(`${a1()}^\\circ`);
  $('a2val').innerHTML = tex(`${a2()}^\\circ`);
  $('a3val').innerHTML = tex(`${a3()}^\\circ`);
  $('a3').disabled = !third();
  $('thval').innerHTML = tex(`\\theta = ${between(a1(), a2())}^\\circ`);
  $('Ival').innerHTML = `광도계 ${tex(`\\textcolor{#840025}{I/I_0 = ${mI > 1e-6 ? sig(mI) : '0'}}`)}`;
}

const turn = id => q => {
  const cx = S.xs['p' + id.slice(1)], u = (q.x - cx) / S.RX, v = -(q.y - S.AY) / S.RY;
  let a = Math.round(Math.atan2(u, v) / RAD);
  if (a > 90) a -= 180; if (a < -90) a += 180;
  if (a !== +$(id).value) { $(id).value = a; draw(); }
};
dragHub($('scene'), () => S.k.toSvg, {
  a1: turn('a1'), a2: turn('a2'), a3: turn('a3'),
  meter: q => { mfr = Math.max(0, Math.min(1, (q.x - S.xs.src) / (S.devR - S.xs.src))); draw(); },
});
for (const id of ['src', 'a1', 'a2', 'a3', 'third']) { $(id).addEventListener('input', draw); $(id).addEventListener('change', draw); }
$('ref').addEventListener('change', drawGraph);
// 기록을 켜 두면 0.4 s마다 (θ, I/I0)를 찍는다. 직전 점과 θ, I/I0, 판, 광원이 모두 같으면 건너뛴다.
autoRecord({ every: 0.4, take() {
  const sh = chain(), I = meterI(sh, S.mx), th = between(a1(), a2()), r = { th, I, third: third(), src: $('src').value }, last = recs[recs.length - 1];
  if (last && last.th === r.th && last.I === r.I && last.third === r.third && last.src === r.src) return false;
  recs.push(r);
  if (recs.length > 40) recs.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  $('src').value = START.src; $('a1').value = START.a1; $('a2').value = START.a2; $('a3').value = START.a3; $('third').checked = false;
  mfr = START.m; recs = []; $('ref').checked = false; draw();
});
