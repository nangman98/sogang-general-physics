// 33장 "반사와 굴절" 시뮬레이션(2026-12-08 고침, 계산 em.js, 기록 그래프 recplot.js).
// 학생이 알아내는 것 하나: 입사각을 바꿔도 sin θ1과 sin θ2의 비는 일정하고 그 비가 두 굴절률의 비 n2/n1이다(33.5.2).
// 그래서 sin θ1–sin θ2 점들의 기울기로 미지 물질의 굴절률을 구한다. 전반사가 일어나면 굴절 광선이 없어 더 잴 수 없다(33.6.2).
// 장면: 위아래 두 매질(교재 표 33.5.1의 공기, 물, 크라운 유리, 다이아몬드와 굴절률을 숨긴 미지 물질)의 경계면 한 점 O로 레이저를 비춘다.
// 레이저를 끌면 입사각 θ1이 바뀐다(1° 단위). 반사 광선은 θ1′ = θ1 (33.5.1), 굴절 광선은 n2 sin θ2 = n1 sin θ1 (33.5.2)로 꺾인다.
// 측정: 굴절 쪽 매질에 반원 각도기가 있고 학생이 각도기 팔(0.5° 단위)을 끌어 굴절 광선에 맞추면 팔의 각을 읽는다.
// "기록"은 연속 기록이다. 켜 두면 0.4 s마다 (sin θ1, sin θ팔)을 오른쪽 그래프에 찍는다. 굴절 광선이 없으면(전반사) 기록하지 않는다. 같은 매질 기록이 둘 이상이면
// 원점을 지나는 직선으로 맞춘 기울기와 그 역수(n2/n1)를 적는다. 식 (33.5.2) 직선은 미지 물질일 때 숨긴다. ↺는 설정을 처음 값으로 돌리고 기록을 지운다.
// 팔이 굴절 광선에서 1° 넘게 벗어나 있으면 팔 값을 회색 "맞추기 전"으로 보이고 찍지 않는다(2026-12-09).
import { MEDIA, refractAngle, criticalAngle, sig } from './em.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { sym, place, cardBox, dragHub } from './draw33.js';
import { panel, legend, dot, it, sb, slopeThroughOrigin, INK } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const RAD = Math.PI / 180, RAYC = '#D55E00', A1 = '#0072B2', ARM = '#1a1a1a';
const FILL = { air: ['#f4f8fc', '#eef4fa'], water: ['#a9d4ef', '#5f9fce'], crown: ['#d7ece6', '#a9cfc3'], diamond: ['#eef0f8', '#c9cde6'], unknown: ['#f1e3cf', '#d9bf9c'] };
const START = { top: 'air', bot: 'water', side: 'top', th1: 40, arm: 20 };
const $ = id => document.getElementById(id);
const th1 = () => +$('th1').value, fromTop = () => $('side').value === 'top';
let S = null, G = null, arm = START.arm, recs = [];
const media = () => { const up = fromTop(), t = $('top').value, b = $('bot').value; return { k1: up ? t : b, k2: up ? b : t, n1: MEDIA[up ? t : b].n, n2: MEDIA[up ? b : t].n }; };
const setKey = () => `${$('top').value}|${$('bot').value}|${$('side').value}`;
const hidden = () => $('bot').value === 'unknown';

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380));
  el('defs').innerHTML = `<linearGradient id="laser33" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7881"/><stop offset="0.45" stop-color="#d3d8dc"/><stop offset="1" stop-color="#3f464d"/></linearGradient>
    <linearGradient id="mt33" x1="0" y1="0" x2="0" y2="1"><stop id="mt0" offset="0"/><stop id="mt1" offset="1"/></linearGradient>
    <linearGradient id="mb33" x1="0" y1="0" x2="0" y2="1"><stop id="mb0" offset="0"/><stop id="mb1" offset="1"/></linearGradient>`;
  S = { k, el, w, h, K, AY: 0.5 * h, OX: 0.44 * w };
  S.top = el('rect', { x: 0, y: 0, width: w, height: S.AY, fill: 'url(#mt33)' });
  S.bot = el('rect', { x: 0, y: S.AY, width: w, height: h - S.AY, fill: 'url(#mb33)' });
  S.prot = el('g');
  el('line', { x1: 0, y1: S.AY, x2: w, y2: S.AY, stroke: '#1a1a1a', 'stroke-width': 1.5 });
  el('line', { x1: S.OX, y1: 6, x2: S.OX, y2: h - 6, stroke: '#1a1a1a', 'stroke-width': 1.2, 'stroke-dasharray': '7 6' });
  S.layer = el('g');
  draw();
});

function protractor(g, sd, Rp) {
  const { el, OX, AY, K } = S;
  // 반투명 반원판과 눈금(법선에서 잰 각, 양쪽 0–90°)
  el('path', { d: `M${OX - Rp},${AY} A${Rp},${Rp} 0 0 ${sd > 0 ? 0 : 1} ${OX + Rp},${AY} Z`, fill: '#ffffff', 'fill-opacity': 0.45, stroke: '#4a5058', 'stroke-width': 1.2 }, g);
  for (let a = -90; a <= 90; a++) {
    const big = a % 10 === 0, mid = a % 5 === 0, L = big ? 14 : mid ? 9 : 5;
    if (!mid && Rp < 150) continue;
    const s = Math.sin(a * RAD), c = Math.cos(a * RAD);
    el('line', { x1: OX + Rp * s, y1: AY + sd * Rp * c, x2: OX + (Rp - L * K) * s, y2: AY + sd * (Rp - L * K) * c, stroke: '#2b3036', 'stroke-width': big ? 1.2 : 0.8 }, g);
    if (big && Math.abs(a) <= 80) el('text', { x: OX + (Rp - 26 * K) * s, y: AY + sd * (Rp - 26 * K) * c + 4 * K, 'text-anchor': 'middle', 'font-size': 10.5 * K, fill: '#2b3036', class: 'pt33' }, g).textContent = String(Math.abs(a));
  }
  el('circle', { cx: OX, cy: AY, r: 3, fill: '#2b3036' }, g);
}

function draw() {
  if (!S) return;
  const { el, w, h, K, AY, OX } = S, top = $('top').value, bot = $('bot').value, up = fromTop();
  for (const [id, m] of [['mt', top], ['mb', bot]]) { document.getElementById(id + '0').setAttribute('stop-color', FILL[m][0]); document.getElementById(id + '1').setAttribute('stop-color', FILL[m][1]); }
  const { n1, n2 } = media(), a = th1(), b = refractAngle(n1, n2, a), same = n1 === n2;
  S.layer.replaceChildren(); S.prot.replaceChildren();
  // 각도기가 위 매질에 서면 읽기 칸을 오른쪽 아래로 옮겨 각도기 눈금을 가리지 않는다.
  $('scene').parentNode.querySelector('.readout').classList.toggle('br', !up);
  const g = el('g', {}, S.layer), sg = up ? -1 : 1;
  const LL = 96 * K, LW = 24 * K, R = Math.max(40, Math.min(0.5 * h - LL * 0.75 - 14, 0.38 * w)), dir = (ang, side) => [Math.sin(ang * RAD), side * Math.cos(ang * RAD)];
  const far = d => { let t = Infinity; if (d[0] > 1e-9) t = Math.min(t, (w - OX) / d[0]); if (d[0] < -1e-9) t = Math.min(t, -OX / d[0]); if (d[1] > 1e-9) t = Math.min(t, (h - AY) / d[1]); if (d[1] < -1e-9) t = Math.min(t, -AY / d[1]); return [OX + d[0] * t, AY + d[1] * t]; };
  // 각도기(굴절 쪽 매질, 광선 아래에 그린다)
  const Rp = Math.min(0.5 * h - 16, 0.5 * w - 20, 0.44 * h);
  protractor(S.prot, -sg, Rp);
  const di = dir(a, sg), Lp = [OX - di[0] * R, AY + di[1] * R], ang = Math.atan2(AY - Lp[1], OX - Lp[0]) / RAD;
  const beam = (p, q, wd = 3.2) => {
    el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: RAYC, 'stroke-width': wd + 5, opacity: 0.18, 'stroke-linecap': 'round' }, g);
    el('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: RAYC, 'stroke-width': wd, 'stroke-linecap': 'round' }, g);
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (L < 50) return;
    const ux = (q[0] - p[0]) / L, uy = (q[1] - p[1]) / L, m = [p[0] + ux * Math.min(0.55 * L, 150), p[1] + uy * Math.min(0.55 * L, 150)], hl = 13 * K, hw = 8 * K;
    el('path', { d: `M${m[0] + ux * hl},${m[1] + uy * hl} L${m[0] - uy * hw},${m[1] + ux * hw} L${m[0] + uy * hw},${m[1] - ux * hw} Z`, fill: RAYC }, g);
  };
  beam(Lp, [OX, AY]);
  const tir = b === null;
  if (!same) beam([OX, AY], far([Math.sin(a * RAD), sg * Math.cos(a * RAD)]), tir ? 3.2 : 2.2);
  if (!tir) beam([OX, AY], far([Math.sin(b * RAD), -sg * Math.cos(b * RAD)]));
  // 입사각 호
  const ra = 64 * K;
  if (a > 0.5) {
    const pts = [];
    for (let j = 0; j <= 24; j++) { const t = (a * j / 24) * RAD; pts.push(`${(OX - ra * Math.sin(t)).toFixed(1)},${(AY + sg * ra * Math.cos(t)).toFixed(1)}`); }
    el('polyline', { points: pts.join(' '), fill: 'none', stroke: A1, 'stroke-width': 2.4 }, g);
  }
  // 각도기 팔(굴절 쪽, 법선 오른쪽)
  const ae = [OX + (Rp + 6 * K) * Math.sin(arm * RAD), AY - sg * (Rp + 6 * K) * Math.cos(arm * RAD)];
  el('line', { x1: OX, y1: AY, x2: ae[0], y2: ae[1], stroke: ARM, 'stroke-width': 2, 'stroke-dasharray': '2 0' }, g);
  el('circle', { cx: ae[0], cy: ae[1], r: 9 * K, fill: '#ffffff', stroke: ARM, 'stroke-width': 2.2, 'data-drag': 'arm', style: 'cursor: grab' }, g);
  S.Rp = Rp; S.sg = sg;
  // 레이저 몸통
  const lz = el('g', { transform: `translate(${Lp[0].toFixed(1)},${Lp[1].toFixed(1)}) rotate(${ang.toFixed(2)})` }, g);
  el('rect', { x: -LL, y: -LW / 2, width: LL, height: LW, rx: 5, fill: 'url(#laser33)', stroke: '#2b3036', 'stroke-width': 1.2 }, lz);
  el('rect', { x: -6, y: -LW * 0.36, width: 8, height: LW * 0.72, rx: 2, fill: '#2b3036' }, lz);
  el('rect', { x: -LL * 0.62, y: -LW / 2 - 4, width: 16 * K, height: 5, rx: 2, fill: '#b23a1d' }, lz);
  el('rect', { x: -LL - 12, y: -LW / 2 - 10, width: LL + 24, height: LW + 20, fill: '#ffffff', 'fill-opacity': 0.01, 'data-drag': 'laser', style: 'cursor: grab' }, lz);
  // 이름
  const lab = el('g', { 'pointer-events': 'none' }, g), sz = 18 * Math.sqrt(K);
  const taken = [...cardBox($('scene')), ...[...S.prot.querySelectorAll('.pt33')].map(t => { const B = t.getBBox(); return { x: B.x - 1, y: B.y - 1, width: B.width + 2, height: B.height + 2 }; }),
    { x: ae[0] - 11 * K, y: ae[1] - 11 * K, width: 22 * K, height: 22 * K }];
  const nm = (m, sub) => `${MEDIA[m].name} <tspan font-style="italic" font-family="Times New Roman, serif">n</tspan><tspan font-size="0.7em" dy="4">${sub}</tspan><tspan dy="-4"> = ${MEDIA[m].hide ? '?' : MEDIA[m].n === 1.00029 ? '1.00029' : MEDIA[m].n.toFixed(2)}</tspan>`;
  const mk = html => { const t = el('text', { 'font-size': 16 * Math.sqrt(K), 'text-anchor': 'end', fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, lab); t.innerHTML = html; return t; };
  place(mk(nm(top, up ? '1' : '2')), [[w - 12, 24 * K], [w - 12, AY - 12], [w - 12, AY - 40 * K]], taken);
  place(mk(nm(bot, up ? '2' : '1')), [[w - 12, h - 12], [w - 12, AY + 24 * K], [w - 12, AY + 52 * K]], taken);
  const at = (r, t) => [OX - r * Math.sin(t * RAD), AY + sg * r * Math.cos(t * RAD) + 6];
  const rl = ra + 18 * K;
  if (a > 3) place(sym(el, lab, 'θ', '1', sz, A1, false), [at(rl, a / 2), at(rl + 16, a / 2), at(rl, Math.max(a / 2, 8) + 8)], taken);
  place(sym(el, lab, 'O', '', sz * 0.9, '#1a1a1a', false), [[OX - 14, AY + (up ? 20 : -8) * K], [OX - 14, AY + (up ? -8 : 20) * K]], taken);
  S.tir = tir; S.b = b;
  readout(a, b, criticalAngle(n1, n2));
  drawGraph();
}

// 팔이 굴절 광선에서 1° 안(각도기 눈금 한 칸)이면 맞춘 것으로 본다. 맞추기 전에는 팔 값을 회색으로 두고 기록하지 않는다.
function aligned(b) { return b !== null && Math.abs(arm - b) <= 1; }
function readout(a, b) {
  const s1 = Math.sin(a * RAD), s2 = Math.sin(arm * RAD), ok = aligned(b);
  $('th1val').innerHTML = tex(`${a}^\\circ`);
  $('r1').innerHTML = tex(`\\theta_1 = ${a}^\\circ`);
  $('r2').innerHTML = ok ? `각도기 ${tex(`\\textcolor{#840025}{\\theta_2 = ${sig(arm)}^\\circ}`)}` : `<span class="gray">각도기 ${tex(`\\theta_2 = ${sig(arm)}^\\circ`)} 맞추기 전</span>`;
  $('r3').innerHTML = b === null ? `굴절 광선 없음 (전반사)` : !ok ? `<span class="gray">팔을 굴절 광선에 맞추면 기록</span>`
    : s1 > 1e-9 && s2 > 1e-9 ? tex(`\\sin\\theta_1/\\sin\\theta_2 = ${sig(s1 / s2)}`) : `수직 입사`;
}

// 그래프. 가로 sin θ1, 세로 sin θ2 (팔로 잰 값)
stage($('graphs'), k => {
  const { el, w, h } = k, L = 60, R = w - 18, T = 70, B = h - 56;
  const P = panel(k, { L, T, R, B, id: 'clip33r', xname: `sin ${sb('θ', '1')}`, yname: `sin ${sb('θ', '2')}` });
  P.set(0, 1, 0, 1, 0.2, 0.2);
  legend(k, R, T - 44, [{ mark: 'ring', color: RAYC, text: '지금' }, { mark: 'dot', color: INK, text: '기록' }]);
  G = { k, P };
  G.refKey = legend(k, R, T - 20, [{ mark: 'line', color: A1, text: '식 (33.5.2)' }]);
  G.ref = el('path', { fill: 'none', stroke: A1, 'stroke-width': 2.2 }, P.layer);
  G.fit = el('line', { stroke: INK, 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, P.layer);
  G.pts = el('g', {}, P.layer);
  G.cur = el('circle', { r: 7, fill: 'none', stroke: RAYC, 'stroke-width': 2.5 }, P.layer);
  G.slope = el('text', { x: L + 12, y: T + 26, 'font-size': 15, fill: INK, stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' });
  G.slope2 = el('text', { x: L + 12, y: T + 48, 'font-size': 15, fill: INK, stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' });
  drawGraph();
});

function drawGraph() {
  if (!G) return;
  const { k, P } = G, { n1, n2 } = media(), key = setKey();
  $('ref').disabled = hidden();
  const on = $('ref').checked && !hidden();
  G.ref.style.display = G.refKey.style.display = on ? '' : 'none';
  if (on) G.ref.setAttribute('d', P.path(x => (n1 / n2) * x <= 1 ? (n1 / n2) * x : NaN, 0, 1, 400));
  G.pts.replaceChildren();
  const same = recs.filter(r => r.key === key);
  for (const r of recs) dot(k, P, r.s1, r.s2, r.key === key, INK, G.pts);
  k.set(G.cur, { cx: P.gx(Math.sin(th1() * RAD)), cy: P.gy(Math.sin(arm * RAD)) });
  const a = same.length >= 2 ? slopeThroughOrigin(same.map(r => [r.s1, r.s2])) : null;
  G.fit.style.display = G.slope.style.display = G.slope2.style.display = a ? '' : 'none';
  if (a) {
    const xe = Math.min(1, 1 / a);
    k.set(G.fit, { x1: P.gx(0), y1: P.gy(0), x2: P.gx(xe), y2: P.gy(a * xe) });
    G.slope.textContent = `기록 점 기울기 ${sig(a)}`;
    G.slope2.innerHTML = `1/기울기 = ${sig(1 / a)}`;
  }
}

dragHub($('scene'), () => S.k.toSvg, {
  laser: q => {
    const dx = Math.abs(q.x - S.OX), dy = Math.abs(q.y - S.AY), v = Math.max(0, Math.min(90, Math.round(Math.atan2(dx, dy) / RAD)));
    if (v !== th1()) { $('th1').value = v; draw(); }
  },
  arm: q => {
    const dx = Math.max(0, q.x - S.OX), dy = -S.sg * (S.AY - q.y), v = Math.max(0, Math.min(90, Math.round(Math.atan2(dx, Math.max(0, -dy) + 1e-9) / RAD * 2) / 2));
    if (v !== arm) { arm = v; draw(); }
  },
});
for (const id of ['top', 'bot', 'side', 'th1', 'ref']) { $(id).addEventListener('input', draw); $(id).addEventListener('change', draw); }
// 기록을 켜 두면 0.4 s마다 (sin θ1, sin θ팔)을 찍는다. 직전 점과 매질, θ1, 팔이 모두 같으면 건너뛴다.
autoRecord({ every: 0.4, ready: () => (S.b === null ? '전반사' : aligned(S.b) ? '' : '팔 맞추기 전'), take() {
  const r = { s1: Math.sin(th1() * RAD), s2: Math.sin(arm * RAD), key: setKey() }, last = recs[recs.length - 1];
  if (last && last.s1 === r.s1 && last.s2 === r.s2 && last.key === r.key) return false;
  recs.push(r);
  if (recs.length > 40) recs.shift();
  drawGraph(); return true;
} });
$('reset').addEventListener('click', () => {
  for (const id of ['top', 'bot', 'side', 'th1']) $(id).value = START[id];
  $('ref').checked = false; arm = START.arm; recs = []; draw();
});
