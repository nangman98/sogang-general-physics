// 33장 "반사와 굴절" 시뮬레이션(공용 틀 core/simshell.js). 위아래 두 매질(교재 표 33.5.1의 공기, 물, 크라운 유리, 다이아몬드)의 경계면 한 점 O로
// 레이저 광선을 비춘다. 레이저는 위 매질이나 아래 매질에 둔다(교재 그림 33.5.1b, 33.6.1a). 레이저가 있는 매질의 굴절률이 n_1, 다른 쪽이 n_2다.
// 각은 모두 경계면의 법선(점선)에서 잰다. 반사각은 입사각과 같고(θ_1′ = θ_1, 33.5.1) 굴절각은 n_2 sin θ_2 = n_1 sin θ_1 (33.5.2)로 정한다.
// n_1 > n_2이면 임계각 θ_c = sin⁻¹(n_2/n_1) (33.6.2)가 있고 θ_1 > θ_c이면 굴절 광선이 없이 모두 반사된다(전반사). 두 굴절률이 같으면 반사도 꺾임도 없다.
// 레이저를 끌어 입사각을 바꾼다(1° 단위). 입사각 호는 파랑, 굴절각 호는 보라다.
import { MEDIA, refractAngle, criticalAngle, sig } from './em.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { sym, place, cardBox, dragHub } from './draw33.js';

const RAD = Math.PI / 180, RAYC = '#D55E00', A1 = '#0072B2', A2 = '#CC79A7';
const FILL = { air: ['#f4f8fc', '#eef4fa'], water: ['#a9d4ef', '#5f9fce'], crown: ['#d7ece6', '#a9cfc3'], diamond: ['#eef0f8', '#c9cde6'] };
const $ = id => document.getElementById(id);
const th1 = () => +$('th1').value, fromTop = () => $('side').value === 'top';
let S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 380));
  el('defs').innerHTML = `<linearGradient id="laser33" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6f7881"/><stop offset="0.45" stop-color="#d3d8dc"/><stop offset="1" stop-color="#3f464d"/></linearGradient>
    <linearGradient id="mt33" x1="0" y1="0" x2="0" y2="1"><stop id="mt0" offset="0"/><stop id="mt1" offset="1"/></linearGradient>
    <linearGradient id="mb33" x1="0" y1="0" x2="0" y2="1"><stop id="mb0" offset="0"/><stop id="mb1" offset="1"/></linearGradient>`;
  S = { k, el, w, h, K, AY: 0.5 * h, OX: 0.5 * w };
  S.top = el('rect', { x: 0, y: 0, width: w, height: S.AY, fill: 'url(#mt33)' });
  S.bot = el('rect', { x: 0, y: S.AY, width: w, height: h - S.AY, fill: 'url(#mb33)' });
  el('line', { x1: 0, y1: S.AY, x2: w, y2: S.AY, stroke: '#1a1a1a', 'stroke-width': 1.5 });
  el('line', { x1: S.OX, y1: 6, x2: S.OX, y2: h - 6, stroke: '#1a1a1a', 'stroke-width': 1.2, 'stroke-dasharray': '7 6' });
  S.layer = el('g');
  draw();
});

function draw() {
  if (!S) return;
  const { el, w, h, K, AY, OX } = S, top = $('top').value, bot = $('bot').value, up = fromTop();
  for (const [id, m] of [['mt', top], ['mb', bot]]) { document.getElementById(id + '0').setAttribute('stop-color', FILL[m][0]); document.getElementById(id + '1').setAttribute('stop-color', FILL[m][1]); }
  const n1 = MEDIA[up ? top : bot].n, n2 = MEDIA[up ? bot : top].n, a = th1(), b = refractAngle(n1, n2, a), c = criticalAngle(n1, n2), same = n1 === n2;
  S.layer.replaceChildren();
  const g = el('g', {}, S.layer), sg = up ? -1 : 1;   // 레이저 쪽이 화면 위(−y)면 −1
  const LL = 96 * K, LW = 24 * K, R = Math.max(40, Math.min(0.5 * h - LL * 0.75 - 14, 0.36 * w)), dir = (ang, side) => [Math.sin(ang * RAD), side * Math.cos(ang * RAD)];
  const far = (d) => { let t = Infinity; if (d[0] > 1e-9) t = Math.min(t, (w - OX) / d[0]); if (d[0] < -1e-9) t = Math.min(t, -OX / d[0]); if (d[1] > 1e-9) t = Math.min(t, (h - AY) / d[1]); if (d[1] < -1e-9) t = Math.min(t, -AY / d[1]); return [OX + d[0] * t, AY + d[1] * t]; };
  // 레이저. 몸통 끝 구멍이 O를 향한다.
  const di = dir(a, sg), Lp = [OX - di[0] * R, AY + di[1] * R], ang = Math.atan2(AY - Lp[1], OX - Lp[0]) / RAD;
  // 광선. 입사, 반사, 굴절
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
  if (!same) beam([OX, AY], far([Math.sin(a * RAD), sg * Math.cos(a * RAD)]), tir ? 3.2 : 2.2);   // 반사 광선은 레이저 쪽 매질로
  if (!tir) beam([OX, AY], far([Math.sin(b * RAD), -sg * Math.cos(b * RAD)]));                  // 굴절 광선은 반대쪽 매질로
  // 각 호. θ_1(입사, 법선 위쪽에서 왼쪽), θ_1′(반사), θ_2(굴절, 반대 매질)
  const arc = (r, a0, a1, side, xs, color) => {
    const pts = [];
    for (let j = 0; j <= 24; j++) { const t = (a0 + (a1 - a0) * j / 24) * RAD; pts.push(`${(OX + xs * r * Math.sin(t)).toFixed(1)},${(AY + side * r * Math.cos(t)).toFixed(1)}`); }
    el('polyline', { points: pts.join(' '), fill: 'none', stroke: color, 'stroke-width': 2.4 }, g);
  };
  const ra = 70 * K;
  if (a > 0.5) { arc(ra, 0, a, sg, -1, A1); if (!same) arc(ra, 0, a, sg, 1, A1); }
  if (!tir && b > 0.5) arc(ra * 1.15, 0, b, -sg, 1, A2);
  // 레이저 몸통(광선 위에 그린다)
  const lz = el('g', { transform: `translate(${Lp[0].toFixed(1)},${Lp[1].toFixed(1)}) rotate(${ang.toFixed(2)})` }, g);
  el('rect', { x: -LL, y: -LW / 2, width: LL, height: LW, rx: 5, fill: 'url(#laser33)', stroke: '#2b3036', 'stroke-width': 1.2 }, lz);
  el('rect', { x: -6, y: -LW * 0.36, width: 8, height: LW * 0.72, rx: 2, fill: '#2b3036' }, lz);
  el('rect', { x: -LL * 0.62, y: -LW / 2 - 4, width: 16 * K, height: 5, rx: 2, fill: '#b23a1d' }, lz);
  el('rect', { x: -LL - 12, y: -LW / 2 - 10, width: LL + 24, height: LW + 20, fill: '#ffffff', 'fill-opacity': 0.01, 'data-drag': 'laser', style: 'cursor: grab' }, lz);
  // 라벨
  const lab = el('g', { 'pointer-events': 'none' }, g), taken = cardBox($('scene')), sz = 18 * Math.sqrt(K);
  const nm = (m, n, sub) => `${MEDIA[m].name} <tspan font-style="italic" font-family="Times New Roman, serif">n</tspan><tspan font-size="0.7em" dy="4">${sub}</tspan><tspan dy="-4"> = ${n === 1.00029 ? '1.00029' : n.toFixed(2)}</tspan>`;
  const tl = el('text', { 'font-size': 16 * Math.sqrt(K), 'text-anchor': 'end', fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, lab);
  tl.innerHTML = nm(top, MEDIA[top].n, up ? '1' : '2');
  place(tl, [[w - 14, 26 * K], [w - 14, AY - 14]], taken);
  const bl = el('text', { 'font-size': 16 * Math.sqrt(K), 'text-anchor': 'end', fill: '#1a1a1a', stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' }, lab);
  bl.innerHTML = nm(bot, MEDIA[bot].n, up ? '2' : '1');
  place(bl, [[w - 14, h - 14], [w - 14, AY + 26 * K]], taken);
  const at = (r, t, side, xs) => [OX + xs * r * Math.sin(t * RAD), AY + side * r * Math.cos(t * RAD) + 6];
  const rl = ra + 24 * K;
  if (a > 3) place(sym(el, lab, 'θ', '1', sz, A1, false), [at(rl, a / 2, sg, -1), at(rl + 16, a / 2, sg, -1), at(rl, Math.max(a / 2, 8) + 8, sg, -1)], taken);
  if (a > 3 && !same) place(sym(el, lab, 'θ′', '1', sz, A1, false), [at(rl, a / 2, sg, 1), at(rl + 16, a / 2, sg, 1), at(rl, Math.max(a / 2, 8) + 8, sg, 1)], taken);
  if (!tir && b > 3) place(sym(el, lab, 'θ', '2', sz, A2, false), [at(rl * 1.12, b / 2, -sg, 1), at(rl * 1.12 + 16, b / 2, -sg, 1), at(rl * 1.12, b / 2 + 10, -sg, 1)], taken);
  place(sym(el, lab, 'O', '', sz * 0.9, '#1a1a1a', false), [[OX - 14, AY + (up ? 20 : -8) * K], [OX + 14, AY + (up ? 20 : -8) * K]], taken);
  readout(a, b, c);
}

function readout(a, b, c) {
  $('th1val').innerHTML = tex(`${a}^\\circ`);
  $('r1').innerHTML = tex(`\\theta_1 = ${a}^\\circ`);
  $('r2').innerHTML = b === null ? `${tex('\\textcolor{#840025}{\\theta_2}')} <span style="color:#840025">없음 (전반사)</span>` : tex(`\\textcolor{#840025}{\\theta_2 = ${sig(b)}^\\circ}`);
  $('rc').innerHTML = c === null ? `${tex('\\theta_c')} 없음` : tex(`\\theta_c = ${sig(c)}^\\circ`);
}

dragHub($('scene'), () => S.k.toSvg, {
  laser: q => {
    const dx = Math.abs(q.x - S.OX), dy = Math.abs(q.y - S.AY), v = Math.max(0, Math.min(90, Math.round(Math.atan2(dx, dy) / RAD)));
    if (v !== th1()) { $('th1').value = v; draw(); }
  },
});
for (const id of ['top', 'bot', 'side', 'th1']) { $(id).addEventListener('input', draw); $(id).addEventListener('change', draw); }
