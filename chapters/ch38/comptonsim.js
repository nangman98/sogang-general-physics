// 38장 "콤프턴 산란" 시뮬레이션(공용 틀 core/simshell.js). 교재 그림 38.3.3처럼 파장 λ의 X선 광자가 x축을 따라 와서 정지한 표적(느슨한 전자 또는 탄소 원자)과 충돌한다.
// 광자는 x축과 각 ϕ로 산란되고 파장이 λ′ = λ + (h/mc)(1 − cos ϕ) (38.3.5)로 길어진다. 표적은 x축 아래로 각 θ로 튕긴다.
// 표적이 받은 운동 에너지 K = hc/λ − hc/λ′ (38.3.2)와 θ (38.3.3, 38.3.4)는 quantum.js compton이 푼다.
// 화면의 물결 길이는 들어오는 파장 λ를 일정한 화면 길이로 두고 λ′은 λ′/λ 배로 그린다. 튕기는 표적의 화면 거리는 받은 운동량에 비례한다(ϕ = 180°에서 가장 멀다).
// 아래 띠는 교재 그림 38.3.2처럼 파장 축에 λ와 λ′ 봉우리를 찍는다. 오른쪽 그래프는 Δλ–ϕ 곡선과 지금 각의 점이다.
// 산란된 광자 방향 끝 손잡이를 끌거나 slider로 ϕ를 바꾼다. 충돌 장면은 2.8 s마다 되풀이한다.
import { ME, compton, comptonWavelength, H } from './quantum.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, nice, minus } from '../../core/simshell.js';
import { clamp, halo, it, text, dragger, setSlider, plotFrame, texNum, svgNum, qname, cardBox } from './scenery.js';

const IN = 1.0, OUT = 1.4, HOLD = 0.4, PER = IN + OUT + HOLD;
const LIN = '#0072B2', LOUT = '#D55E00';
const MASS = { e: ME, C: 1.99e-26 };
const $ = id => document.getElementById(id);
const phi = () => Number($('phi').value) * Math.PI / 180, lam = () => Number($('lam').value) * 1e-12, m = () => MASS[$('target').value];
let tt = 0, S = null, G = null;
const drag = dragger($('scene'));
const pm = x => x * 1e12;
// 길이 단위. pm 값이 0.01보다 작으면 fm로
const lu = x => (Math.abs(pm(x)) < 0.01 && x !== 0 ? ['fm', 1e15] : ['pm', 1e12]);

function reads() {
  const r = compton(lam(), phi(), m()), [u, f] = lu(r.dl || comptonWavelength(m()));
  $('lpval').innerHTML = tex(`\\lambda' = ${texNum(pm(r.lp))}\\ \\mathrm{pm}`);
  $('dlval').innerHTML = tex(`\\textcolor{#840025}{\\Delta\\lambda = ${r.dl > 0 ? texNum(r.dl * f) : '0'}\\ \\mathrm{${u}}}`);
  const [ku, kf] = r.K >= 1e6 ? ['MeV', 1e-6] : r.K >= 1e3 ? ['keV', 1e-3] : ['eV', 1];
  $('Kval').innerHTML = tex(`K = ${r.K > 0 ? texNum(r.K * kf) : '0'}\\ \\mathrm{${ku}}`);
  $('phival').innerHTML = tex(`${Number($('phi').value)}^\\circ`);
  $('lamval').innerHTML = tex(`${texNum(pm(lam()))}\\ \\mathrm{pm}`);
}
reads();

stage($('scene'), k => {
  const { el, w, h } = k, q = clamp(Math.min(w / 620, h / 440), 0.8, 1.35), card = cardBox($('scene'));
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <radialGradient id="eball" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#d4ecfa"/><stop offset="1" stop-color="#56B4E9"/></radialGradient>
    <radialGradient id="cball" cx="0.38" cy="0.35" r="0.7"><stop offset="0" stop-color="#d9dde1"/><stop offset="1" stop-color="#5f6870"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const band = 84 * q, top = card.b + 6, yc = top + (h - band - top) * 0.6, cx = 0.52 * w;
  const R = Math.min(0.44 * w, yc - top - 14 * q, 300 * q);   // 나가는 광자 거리
  el('rect', { x: 0, y: h - band, width: w, height: band, fill: '#ffffff', opacity: 0.7 });
  el('line', { x1: 0, y1: h - band, x2: w, y2: h - band, stroke: '#c9d3dc' });
  el('line', { x1: 12 * q, y1: yc, x2: w - 12 * q, y2: yc, stroke: '#9aa5b0', 'stroke-width': 1.2, 'stroke-dasharray': '6 5' });
  halo(text(el, it('x'), { x: w - 14 * q, y: yc - 8 * q, 'text-anchor': 'end', 'font-size': 18 * q, fill: '#4c5a66' }));
  S = { el, w, h, q, cx, yc, R, band, set: k.set };
  S.arcs = el('g'); S.guide = el('line', { stroke: LOUT, 'stroke-width': 1.3, 'stroke-dasharray': '5 4', opacity: 0.7 });
  S.epath = el('line', { stroke: '#000000', 'stroke-width': 1.3, 'stroke-dasharray': '5 4', opacity: 0.6 });
  S.win = el('path', { fill: 'none', stroke: LIN, 'stroke-width': 3 * q, 'stroke-linecap': 'round' });
  S.wout = el('path', { fill: 'none', stroke: LOUT, 'stroke-width': 3 * q, 'stroke-linecap': 'round' });
  S.hin = el('polygon', { fill: LIN }); S.hout = el('polygon', { fill: LOUT });
  S.ball = el('g');
  S.earr = bigArrow(k, '#000000', { bw: 6 * q, hl: 14 * q, hw: 18 * q });
  S.labs = el('g');
  S.spec = el('g');
  S.grip = el('circle', { r: 9 * q, fill: '#ffffff', stroke: LOUT, 'stroke-width': 3, style: 'cursor: grab' });
  drag(S.grip, (X, Y) => { const a = Math.atan2(S.yc - Y, X - S.cx) * 180 / Math.PI; setSlider($('phi'), a < -90 ? 180 : clamp(a, 0, 180)); });
  build();
});

// 물결(파동 묶음) 경로. (x0, y0)에서 방향 a(rad)로 길이 len, 파장 wl(px), 진폭 amp. 끝 2파장은 진폭을 줄인다.
function packet(x0, y0, a, len, wl, amp) {
  const n = Math.max(30, Math.round(len / 2)), ux = Math.cos(a), uy = -Math.sin(a), nx = -uy, ny = ux, P = [];
  for (let i = 0; i <= n; i++) {
    const s = len * i / n, env = Math.min(1, s / (0.8 * wl), (len - s) / (0.8 * wl)), y = amp * env * Math.sin(2 * Math.PI * s / wl);
    P.push(`${(x0 + ux * s + nx * y).toFixed(1)},${(y0 + uy * s + ny * y).toFixed(1)}`);
  }
  return 'M' + P.join(' L');
}
function head(x, y, a, s) {
  const ux = Math.cos(a), uy = -Math.sin(a), nx = -uy, ny = ux;
  return `${x + ux * s},${y + uy * s} ${x - ux * s * 0.2 + nx * s * 0.7},${y - uy * s * 0.2 + ny * s * 0.7} ${x - ux * s * 0.2 - nx * s * 0.7},${y - uy * s * 0.2 - ny * s * 0.7}`;
}

// 각, 표적, 파장이 바뀌면 고정 그림(각 호, 이름, 파장 축)을 다시 만든다.
function build() {
  if (!S) return;
  const { el, w, h, q, cx, yc, R } = S, a = phi(), r = compton(lam(), a, m());
  S.r = r;
  // 표적
  S.ball.replaceChildren();
  const isE = $('target').value === 'e', br = (isE ? 12 : 17) * q;
  el('circle', { r: br, fill: `url(#${isE ? 'eball' : 'cball'})`, stroke: '#000000', 'stroke-width': 1.3 }, S.ball);
  if (isE) el('text', { y: 6 * q, 'text-anchor': 'middle', 'font-size': 18 * q, 'font-weight': 700, fill: COLOR.ink }, S.ball).textContent = '−';
  else el('text', { y: 5 * q, 'text-anchor': 'middle', 'font-size': 13 * q, 'font-weight': 700, fill: '#ffffff' }, S.ball).textContent = 'C';
  // 산란 방향 점선과 표적이 갈 길
  S.set(S.guide, { x1: cx, y1: yc, x2: cx + R * Math.cos(a), y2: yc - R * Math.sin(a) });
  S.pmax = compton(lam(), Math.PI, m());   // 표적이 받는 운동량이 가장 큰 경우
  const pe = Math.hypot(H / lam() - H / r.lp * Math.cos(a), H / r.lp * Math.sin(a)), pmx = H / lam() + H / S.pmax.lp;
  S.ed = 0.75 * Math.min(R, h - S.band - yc - 20 * q) * pe / pmx;
  S.set(S.epath, { x1: cx, y1: yc, x2: cx + S.ed * Math.cos(r.theta) * 1.15, y2: yc + S.ed * Math.sin(r.theta) * 1.15 });
  S.epath.style.display = S.ed < 2 ? 'none' : '';
  // 각 호와 이름. ϕ는 축 위, θ는 축 아래
  S.arcs.replaceChildren(); S.labs.replaceChildren();
  const ra = 46 * q, rb = 62 * q;
  if (a > 0.01) {
    el('path', { d: `M${cx + ra},${yc} A${ra},${ra} 0 0 0 ${cx + ra * Math.cos(a)},${yc - ra * Math.sin(a)}`, fill: 'none', stroke: '#000000', 'stroke-width': 1.5 }, S.arcs);
    halo(text(el, it('ϕ'), { x: cx + (ra + 16 * q) * Math.cos(a / 2), y: yc - (ra + 16 * q) * Math.sin(a / 2) + 7 * q, 'text-anchor': 'middle', 'font-size': 20 * q, fill: COLOR.ink }, S.labs));
  }
  if (S.ed >= 2 && r.theta > 0.01) {
    el('path', { d: `M${cx + rb},${yc} A${rb},${rb} 0 0 1 ${cx + rb * Math.cos(r.theta)},${yc + rb * Math.sin(r.theta)}`, fill: 'none', stroke: '#000000', 'stroke-width': 1.5 }, S.arcs);
    halo(text(el, it('θ'), { x: cx + (rb + 14 * q) * Math.cos(r.theta / 2), y: yc + (rb + 14 * q) * Math.sin(r.theta / 2) + 7 * q, 'text-anchor': 'middle', 'font-size': 20 * q, fill: COLOR.ink }, S.labs));
  }
  S.set(S.grip, { cx: cx + R * Math.cos(a), cy: yc - R * Math.sin(a) });
  spectrum();
  graph();
  draw();
}

// 파장 축(아래 띠). 0부터 λ + 2h/mc를 담는 1·2·5 끝값까지, λ와 λ′ 봉우리
function spectrum() {
  const { el, w, h, q, band } = S, r = S.r;
  S.spec.replaceChildren();
  const g = S.spec, x0 = 40 * q, x1 = w - 60 * q, yb = h - 30 * q, top = h - band + 30 * q;
  const hi = nice(pm(lam() + 2 * comptonWavelength(m())) * 1.08, 1e-3), gx = v => x0 + (x1 - x0) * v / hi;
  el('line', { x1: x0, y1: yb, x2: x1, y2: yb, stroke: '#000000', 'stroke-width': 1.3 }, g);
  for (let i = 0; i <= 5; i++) {
    const v = hi * i / 5;
    el('line', { x1: gx(v), y1: yb, x2: gx(v), y2: yb + 5 * q, stroke: '#000000' }, g);
    el('text', { x: gx(v), y: yb + 18 * q, 'text-anchor': 'middle', 'font-size': 12 * q, fill: '#555555' }, g).textContent = minus(v);
  }
  el('text', { x: x1 + 8 * q, y: yb + 5 * q, 'font-size': 15 * q, fill: COLOR.ink }, g).innerHTML = `${it('λ')} (pm)`;
  const peak = (v, fill) => { const X = gx(v), wd = 5 * q; el('path', { d: `M${X - wd},${yb} Q${X},${top - (yb - top) * 0.15} ${X + wd},${yb} Z`, fill, stroke: '#000000', 'stroke-width': 1 }, g); return X; };
  const Xa = peak(pm(lam()), '#56B4E9'), Xb = peak(pm(r.lp), '#E69F00');
  // 이름. 두 봉우리가 가까우면 λ는 왼쪽으로, λ′은 오른쪽으로 비킨다.
  const close = Xb - Xa < 30 * q;
  halo(text(el, it('λ'), { x: close ? Xa - 6 * q : Xa, y: top - 4 * q, 'text-anchor': close ? 'end' : 'middle', 'font-size': 18 * q, fill: LIN, 'font-weight': 700 }, g));
  halo(text(el, `${it('λ')}′`, { x: close ? Xb + 6 * q : Xb, y: top - 4 * q, 'text-anchor': close ? 'start' : 'middle', 'font-size': 18 * q, fill: LOUT, 'font-weight': 700 }, g));
}

function draw() {
  if (!S) return;
  const { q, cx, yc, R, set } = S, a = phi(), r = S.r, wl = 22 * q, wo = wl * r.lp / lam(), len = 3.2 * wl, amp = 9 * q;
  const u = tt % PER;
  // 들어오는 광자: 왼쪽에서 표적까지
  if (u < IN) {
    const xh = cx - 14 * q - (R + 10 * q) * (1 - u / IN);
    S.win.setAttribute('d', packet(xh - len, yc, 0, len, wl, amp)); S.hin.setAttribute('points', head(xh, yc, 0, 11 * q));
    S.win.style.display = S.hin.style.display = ''; S.wout.style.display = S.hout.style.display = 'none';
    set(S.ball, { transform: `translate(${cx},${yc})` });
    S.earr.g.style.display = 'none';
  } else {
    const v = Math.min(1, (u - IN) / OUT), lo = Math.min(wo * 3.2, R - 30 * q), d = 16 * q + (R - 16 * q - lo) * v;
    const hx = cx + (d + lo) * Math.cos(a), hy = yc - (d + lo) * Math.sin(a);
    S.wout.setAttribute('d', packet(cx + d * Math.cos(a), yc - d * Math.sin(a), a, lo, wo, amp)); S.hout.setAttribute('points', head(hx, hy, a, 11 * q));
    S.win.style.display = S.hin.style.display = 'none'; S.wout.style.display = S.hout.style.display = '';
    const ex = cx + S.ed * v * Math.cos(r.theta), ey = yc + S.ed * v * Math.sin(r.theta);
    set(S.ball, { transform: `translate(${ex.toFixed(1)},${ey.toFixed(1)})` });
    const al = S.ed > 2 ? 22 * q + 30 * q * S.ed / R : 0;
    S.earr.set(ex + 16 * q * Math.cos(r.theta), ey + 16 * q * Math.sin(r.theta), ex + (16 * q + al) * Math.cos(r.theta), ey + (16 * q + al) * Math.sin(r.theta));
    S.earr.g.style.display = al ? '' : 'none';
  }
}

stage($('graphs'), k => { G = { k }; graph(); });
function graph() {
  if (!G) return;
  G.root?.remove();
  const Gk = G.k, root = Gk.el('g'), kk = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = kk;
  G.root = root;
  const lc = comptonWavelength(m()), [u, f] = lu(lc), Kg = clamp(Math.min(w, h) / 420, 1, 1.3);
  const F = plotFrame(kk, { x: 0, y: 10, w, h: Math.min(h - 10, w * 0.95), xr: [0, 180], yr: [0, up(2 * lc * f * 1.05)], yticks: ticks(up(2 * lc * f * 1.05)), K: Kg, xticks: [0, 45, 90, 135, 180], xfmt: v => `${v}°`,
    xname: qname('ϕ', ''), yname: `Δ${qname('λ', u)}` });
  const P = Array.from({ length: 91 }, (_, i) => { const d = 2 * i; return `${F.gx(d).toFixed(1)},${F.gy(lc * (1 - Math.cos(d * Math.PI / 180)) * f).toFixed(1)}`; }).join(' ');
  el('polyline', { points: P, fill: 'none', stroke: LOUT, 'stroke-width': 3 * Kg }, F.g);
  el('line', { x1: F.gx(0), x2: F.gx(180), y1: F.gy(lc * f), y2: F.gy(lc * f), stroke: COLOR.gray, 'stroke-width': 1.2, 'stroke-dasharray': '5 4' }, F.g);
  const d = Number($('phi').value);
  el('circle', { cx: F.gx(d), cy: F.gy(lc * (1 - Math.cos(d * Math.PI / 180)) * f), r: 6.5 * Kg, fill: '#840025', stroke: '#ffffff', 'stroke-width': 1.5 }, F.g);
  F.frame();
  halo(text(el, `${it('h')}/${it('mc')}`, { x: F.L + 8 * Kg, y: F.gy(lc * f) - 7 * Kg, 'font-size': 15 * Kg, fill: '#555555' }));
}

// x 이상인 가장 작은 1·1.2·1.5·2·2.5·3·4·5·6·8 × 10^k (축 끝)
function up(x) { const e = 10 ** Math.floor(Math.log10(x)); for (const d of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (d * e >= x * (1 - 1e-9)) return +(d * e).toPrecision(6); }

// 0부터 hi까지 6칸 이하의 1·2·5 간격 눈금
function ticks(hi) { for (let e = 10 ** Math.floor(Math.log10(hi / 6)); ; e *= 10) for (const d of [1, 2, 5]) if (hi / (d * e) <= 6 + 1e-9 && Math.abs(hi / (d * e) - Math.round(hi / (d * e))) < 1e-6) return Array.from({ length: Math.round(hi / (d * e)) + 1 }, (_, i) => +(i * d * e).toPrecision(6)); }

function reset() { tt = 0; draw(); }
clock({ step(dt) { tt += dt; draw(); }, reset });
for (const id of ['phi', 'lam']) $(id).addEventListener('input', () => { reads(); build(); });
$('target').addEventListener('change', () => { reads(); build(); });
reset();
