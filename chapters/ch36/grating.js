// 36장 "회절 격자" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "선의 자리는 d sin θ = mλ로 d가 정하고 선의 폭은 N이 정한다. 가까운 두 파장을 가르려면 N이 λ/(mΔλ) 정도로 커야 한다."
// 장면은 위에서 본 격자 분광기다. 왼쪽 시준기에서 온 평행광이 가운데 격자(슬릿 N개, 간격 d)를 지나 차수 m마다 다른 각으로 갈라진다.
// 학생은 각도 눈금판 둘레의 망원경을 끌어(또는 slider로) 선을 찾고 망원경 각 θ로 d sin θ를 읽어 파장을 구한다.
// 오른쪽 위는 망원경 시야다. 시야 폭(2°, 0.2°, 0.05°)을 골라 확대하고 시야 안 세기 단면을 함께 그린다. 세기는 아주 좁은 슬릿 N개의
// 위상자 합 [sin Nβ/(N sin β)]²를 두 파장에 대해 더한 것이다. 두 선 사이 골 깊이를 읽기 칸에 적는다.
// "기록"은 연속 기록이다. 켜 두고 N을 줄여 가면 두 선이 겨우 갈라져 보이는 가장 작은 N에서 (λ/(mΔλ), N)이 오른쪽 아래 로그 그래프에 남는다. 기준선은 두 선의 각 간격이
// 반폭 Δθ_hw = λ/(N d cos θ) (36.5.4)와 같아지는 N = λ/(mΔλ)다(체크, 처음에는 끔). 두 선이 갈라져 보일 때(골 0.5 % 넘음)만 찍고 같은 λ/(mΔλ)에는 갈라져 보인 가장 작은 N 하나만 둔다.
// 망원경이 선에서 벗어나 있으면 d sin θ를 회색 "맞추기 전"으로 둔다. θ slider 한 칸은 시야 폭의 1/100이다. ↺는 기록을 지우고 처음 설정으로 돌린다.
import { gratingI, SOURCES, needN, spectrumLines } from './diffraction.js';
import { spectral, css, sym, draggable, sig, plotPanel, legend, it } from './scenery.js';
import { tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';

const NS = [2, 3, 5, 10, 20, 50, 100, 150, 200, 300, 500, 700, 1000, 1500, 2000, 3000, 4000, 5000, 7000, 10000, 20000];
const START = { src: 'Na', d: '1666.7', N: 6, th: 20, fov: '2' }, BLUE = '#0072B2', NOW = '#D55E00', INK = '#1a1a1a', DEG = Math.PI / 180;
const $ = id => document.getElementById(id);
const N = () => NS[+$('N').value], dnm = () => +$('d').value, th = () => +$('th').value, fov = () => +$('fov').value, src = () => SOURCES[$('src').value];
let S = null, G = null, recs = [];

// 시야 안 세기(두 선 더함). deg는 망원경 각(°)
const Iat = deg => src().lams.reduce((s, l) => s + gratingI(N(), dnm(), l, deg * DEG), 0);
// 시야 안의 두 선(같은 차수 m). 없으면 null
function inField() {
  const half = fov() / 2;
  return spectrumLines(dnm(), src().lams).find(L => L.deg.every(v => Math.abs(v - th()) < half)) ?? null;
}
// 시야 안 단면 표본. 두 선 중심을 꼭 넣는다
function profile(n = 500) {
  const half = fov() / 2, xs = [];
  for (let i = 0; i <= n; i++) xs.push(th() - half + fov() * i / n);
  for (const L of spectrumLines(dnm(), src().lams)) for (const v of L.deg) if (Math.abs(v - th()) < half) {
    const hw = src().lams[0] / (N() * dnm() * Math.cos(v * DEG)) / DEG;
    for (let j = -30; j <= 30; j++) { const u = v + j * hw / 10; if (Math.abs(u - th()) < half) xs.push(u); }
  }
  return xs.sort((p, q) => p - q).map(x => [x, Iat(x)]);
}
// 두 선 사이 골 깊이(선이 시야에 있을 때). 1 − 골 바닥/낮은 봉우리
function depth(L) {
  if (!L) return null;
  const [a, b] = [...L.deg].sort((p, q) => p - q), f = Iat;
  if (b - a < 1e-12) return 0;
  let lo = Infinity; for (let i = 0; i <= 400; i++) lo = Math.min(lo, f(a + (b - a) * i / 400));
  const pk = Math.min(f(a), f(b));
  return Math.max(0, 1 - lo / pk);
}

texts();
stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.4, h / 420));
  const rb = document.querySelector('.readout').getBoundingClientRect(), sb = $('scene').getBoundingClientRect();
  const cx = Math.round(Math.max(0.36 * w, Math.min(0.5 * w, rb.right - sb.left + 24))), cy = Math.round(h / 2), R = Math.min(w - cx - 14 * K, h / 2 - 12 * K);
  el('defs').innerHTML = `
    <radialGradient id="g36-table" cx="0.5" cy="0.5" r="0.7"><stop offset="0" stop-color="#3a414a"/><stop offset="1" stop-color="#20252b"/></radialGradient>
    <linearGradient id="g36-tube" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4d9de"/><stop offset="0.5" stop-color="#8b949d"/><stop offset="1" stop-color="#4d555e"/></linearGradient>
    <linearGradient id="g36-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8d9a8"/><stop offset="1" stop-color="#a88f4f"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#g36-table)' });
  // 각도 눈금판(오른쪽 반원, 0°가 곧게 지나는 방향)
  const Rs = R * 0.98;
  el('path', { d: `M${cx},${cy - Rs} A${Rs},${Rs} 0 0 1 ${cx},${cy + Rs}`, fill: 'none', stroke: 'url(#g36-brass)', 'stroke-width': 10 * K });
  for (let v = -90; v <= 90; v += 2) {
    const L = v % 10 ? 5 : 10, c = Math.cos(v * DEG), s = -Math.sin(v * DEG);
    el('line', { x1: cx + (Rs - 5 * K) * c, y1: cy + (Rs - 5 * K) * s, x2: cx + (Rs - 5 * K - L * K) * c, y2: cy + (Rs - 5 * K - L * K) * s, stroke: '#2a2a2a', 'stroke-width': 1 });
    if (v % 30 === 0) el('text', { x: cx + (Rs - 26 * K) * c, y: cy + (Rs - 26 * K) * s + 4 * K, 'text-anchor': 'middle', 'font-size': 12 * K, fill: '#e8e8e8' }).textContent = String(v).replace('-', '−');
  }
  // 시준기(왼쪽)와 들어오는 빛
  const col = el('g');
  el('rect', { x: 8, y: cy - 11 * K, width: cx - 40 * K - 8, height: 22 * K, rx: 4, fill: 'url(#g36-tube)', stroke: '#111' }, col);
  el('rect', { x: 4, y: cy - 15 * K, width: 14 * K, height: 30 * K, rx: 2, fill: '#555d66', stroke: '#111' }, col);
  const beam = el('line', { x1: cx - 40 * K, y1: cy, x2: cx, y2: cy, 'stroke-width': 6 * K, 'stroke-opacity': 0.8 });
  const rays = el('g');
  // 격자(가운데 받침 위 얇은 판)
  el('circle', { cx, cy, r: 26 * K, fill: '#59616b', stroke: '#111' });
  el('rect', { x: cx - 3 * K, y: cy - 22 * K, width: 6 * K, height: 44 * K, fill: '#c9e3ef', stroke: '#2a4652', 'stroke-width': 1 });
  // 망원경
  const fovG = el('path', { fill: '#ffffff', 'fill-opacity': 0.14, stroke: '#ffffff', 'stroke-opacity': 0.5, 'stroke-width': 1 });
  const tel = el('g', { style: 'cursor: grab' });
  const r1 = 0.42 * R, r2 = 0.93 * R;
  el('rect', { x: r1, y: -12 * K, width: r2 - r1, height: 24 * K, rx: 4, fill: 'url(#g36-tube)', stroke: '#111' }, tel);
  el('rect', { x: r2 - 18 * K, y: -15 * K, width: 18 * K, height: 30 * K, rx: 3, fill: '#3e454d', stroke: '#111' }, tel);
  el('rect', { x: r1 - 4 * K, y: -15 * K, width: 10 * K, height: 30 * K, rx: 2, fill: '#3e454d', stroke: '#111' }, tel);
  el('line', { x1: 0, y1: 0, x2: r1, y2: 0, stroke: '#9aa3ab', 'stroke-width': 3 * K }, tel);
  const thLab = sym(el, '#ffffff', 'θ', '', 18 * K); thLab.setAttribute('stroke', '#1a1a1a');
  const arc = el('path', { fill: 'none', stroke: '#ffffff', 'stroke-width': 1.4 });
  draggable($('scene'), tel, k.toSvg, { move(p) {
    const v = Math.max(-90, Math.min(90, Math.atan2(cy - p.y, p.x - cx) / DEG));
    $('th').value = Math.round(v / 0.002) * 0.002; update();
  } });
  S = { k, el, K, w, h, cx, cy, R, beam, rays, tel, thLab, arc, fovG };
  update();
});

stage($('graphs'), k => {
  const { el, w, h } = k, h1 = Math.round(0.46 * h);
  // 망원경 시야: 둥근 시야(위)와 단면(아래)
  const fr = Math.min((h1 - 40) * 0.24, w * 0.16), fx = w / 2, fy = 30 + fr;
  el('text', { x: 12, y: 18, 'font-size': 15, fill: INK }).textContent = '망원경 시야';
  el('circle', { cx: fx, cy: fy, r: fr + 6, fill: '#3e454d', stroke: '#111' });
  el('clipPath', { id: 'g36-eye' }).innerHTML = `<circle cx="${fx}" cy="${fy}" r="${fr}"/>`;
  const eye = el('g', { 'clip-path': 'url(#g36-eye)' });
  el('rect', { x: fx - fr, y: fy - fr, width: 2 * fr, height: 2 * fr, fill: '#000000' }, eye);
  const bars = el('g', {}, eye);
  el('path', { d: `M${fx},${fy - fr} V${fy + fr} M${fx - fr},${fy} H${fx + fr}`, stroke: '#ffffff', 'stroke-opacity': 0.55, 'stroke-width': 1 }, eye);
  const pT = fy + fr + 22, pB = h1 - 30, pL = 52, pR = w - 18;
  el('rect', { x: pL, y: pT, width: pR - pL, height: pB - pT, fill: '#ffffff', stroke: INK, 'stroke-width': 1.2 });
  el('text', { x: pL - 4, y: pT - 6, 'font-size': 13, fill: INK }).innerHTML = `${it('I')} (선 하나의 봉우리 = 1)`;
  for (const v of [0, 1, 2]) {
    const Y = pB - (pB - pT - 6) * v / 2;
    el('line', { x1: pL - 5, y1: Y, x2: pL, y2: Y, stroke: INK });
    el('text', { x: pL - 8, y: Y + 4, 'text-anchor': 'end', 'font-size': 12, fill: '#555' }).textContent = String(v);
  }
  el('line', { x1: (pL + pR) / 2, y1: pT, x2: (pL + pR) / 2, y2: pB, stroke: '#9a9a9a', 'stroke-dasharray': '4 3' });
  const xl = [el('text', { x: pL, y: pB + 16, 'text-anchor': 'start', 'font-size': 12, fill: '#555' }), el('text', { x: pR, y: pB + 16, 'text-anchor': 'end', 'font-size': 12, fill: '#555' })];
  const prof = el('polyline', { fill: 'none', stroke: INK, 'stroke-width': 1.8, 'stroke-linejoin': 'round' });
  // 기록 칸(로그)
  const P = plotPanel(k, { L: 62, T: h1 + 52, R: w - 18, B: h - 52, xr: [10, 1e4], yr: [10, 1e4], xticks: [10, 100, 1000, 1e4], yticks: [10, 100, 1000, 1e4], xlog: true, ylog: true,
    xname: `${it('λ')}/(${it('m')}Δ${it('λ')})`, yname: `두 선을 가른 가장 작은 ${it('N')}` });
  const ref = el('line', { x1: P.gx(10), y1: P.gy(10), x2: P.gx(1e4), y2: P.gy(1e4), stroke: BLUE, 'stroke-width': 2.5 }, P.g);
  const refKey = legend(k, [
    [(x, y, g) => el('line', { x1: x - 12, x2: x + 10, y1: y, y2: y, stroke: BLUE, 'stroke-width': 2.5 }, g), `${it('N')} = ${it('λ')}/(${it('m')}Δ${it('λ')}) (36.5.4)`],
  ], P.R - 70, P.T - 34);
  legend(k, [
    [(x, y, g) => el('circle', { cx: x, cy: y, r: 5, fill: INK }, g), '기록'],
  ], P.R, P.T - 34);
  G = { k, fx, fy, fr, bars, pL, pR, pT, pB, xl, prof, P, ref, refKey, pts: el('g', {}, P.g) };
  drawGraphs();
});

function drawScene() {
  const { k, el, K, cx, cy, R, rays, tel, thLab, arc } = S, ls = src().lams, c = css(spectral((ls[0] + ls[1]) / 2));
  k.set(S.beam, { stroke: c });
  rays.replaceChildren();
  el('line', { x1: cx, y1: cy, x2: cx + R * 0.97, y2: cy, stroke: c, 'stroke-width': 3 * K, 'stroke-opacity': 0.8 }, rays);
  for (const L of spectrumLines(dnm(), ls)) {
    const v = (L.deg[0] + L.deg[1]) / 2 * DEG;
    el('line', { x1: cx, y1: cy, x2: cx + R * 0.97 * Math.cos(v), y2: cy - R * 0.97 * Math.sin(v), stroke: c, 'stroke-width': 2 * K, 'stroke-opacity': 0.75 }, rays);
  }
  k.set(tel, { transform: `translate(${cx},${cy}) rotate(${(-th()).toFixed(3)})` });
  // 망원경 시야(각 폭 fov)를 옅은 부채꼴로
  const f1 = (th() - fov() / 2) * DEG, f2 = (th() + fov() / 2) * DEG, Rf = 0.97 * R;
  S.fovG.setAttribute('d', `M${cx},${cy} L${cx + Rf * Math.cos(f1)},${cy - Rf * Math.sin(f1)} A${Rf},${Rf} 0 0 0 ${cx + Rf * Math.cos(f2)},${cy - Rf * Math.sin(f2)} Z`);
  const ar = 0.3 * R, t = th() * DEG;
  arc.setAttribute('d', Math.abs(t) > 0.02 ? `M${cx + ar},${cy} A${ar},${ar} 0 0 ${t > 0 ? 0 : 1} ${cx + ar * Math.cos(t)},${cy - ar * Math.sin(t)}` : '');
  const lr = ar + 14 * K, mid = t / 2 + (Math.abs(t) < 0.25 ? Math.sign(t || 1) * 0.2 : 0);
  k.set(thLab, { x: cx + lr * Math.cos(mid), y: cy - lr * Math.sin(mid) + 6 * K });
}

function drawGraphs() {
  if (!G) return;
  const { k, fx, fy, fr, bars, pL, pR, pT, pB, xl, prof, P } = G, ls = src().lams, half = fov() / 2;
  const prf = profile(), s1 = spectral(ls[0]), s2 = spectral(ls[1]);
  // 시야: 세로 띠 1 px마다 두 파장 세기를 색으로 더한다(띠 안 가장 밝은 표본)
  bars.replaceChildren();
  const n = Math.round(2 * fr), X0 = fx - fr;
  const best = new Array(n).fill(null).map(() => [0, 0]);
  for (const [x] of prf) {
    const i = Math.floor((x - th() + half) / fov() * n); if (i < 0 || i >= n) continue;
    const a = gratingI(N(), dnm(), ls[0], x * DEG), b = gratingI(N(), dnm(), ls[1], x * DEG);
    best[i][0] = Math.max(best[i][0], a); best[i][1] = Math.max(best[i][1], b);
  }
  for (let i = 0; i < n; i++) {
    const [a, b] = best[i]; if (a + b < 0.01) continue;
    const lin = [0, 1, 2].map(j => Math.min(1, s1[j] * a + s2[j] * b)), g = lin.map(u => Math.round(255 * (u <= 0.0031308 ? 12.92 * u : 1.055 * u ** (1 / 2.4) - 0.055)));
    k.el('rect', { x: X0 + i, y: fy - fr, width: 1.2, height: 2 * fr, fill: `rgb(${g.join(',')})` }, bars);
  }
  const gx = x => pL + (pR - pL) * (x - th() + half) / fov(), gy = v => pB - (pB - pT - 6) * v / 2;
  prof.setAttribute('points', prf.map(([x, v]) => `${gx(x).toFixed(2)},${gy(Math.min(2.1, v)).toFixed(1)}`).join(' '));
  xl[0].textContent = `${(th() - half).toFixed(3)}°`.replace('-', '−'); xl[1].textContent = `${(th() + half).toFixed(3)}°`.replace('-', '−');
  G.ref.style.display = G.refKey.style.display = $('ref').checked ? '' : 'none';
  G.pts.replaceChildren();
  for (const r of recs) k.el('circle', { cx: P.gx(r.x), cy: P.gy(r.y), r: 5, fill: INK, stroke: '#ffffff', 'stroke-width': 1 }, G.pts);
}

// 망원경 가운데가 선(두 파장 가운데 하나) 중심에서 시야 폭의 1/10 안이면 선에 맞춘 것으로 본다. 그 밖에서는 d sin θ를 회색으로 둔다.
function onLine() {
  const tol = fov() / 10;
  return spectrumLines(dnm(), src().lams).some(L => L.deg.some(v => Math.abs(v - th()) <= tol));
}

function texts() {
  const L = inField(), dp = depth(L);
  $('Nval').textContent = N();
  $('thval').innerHTML = tex(`${th().toFixed(3).replace('-', '−')}{}^\\circ`);
  $('r1').innerHTML = tex(`\\theta = ${th().toFixed(3).replace('-', '−')}{}^\\circ`);
  const v = `d\\sin\\theta = ${sig(dnm() * Math.sin(th() * DEG), 4)}\\ \\mathrm{nm}`;
  $('r2').innerHTML = onLine() ? tex(`\\textcolor{#840025}{${v}}`) : `<span class="gray">${tex(v)}</span>`;
  $('r3').innerHTML = !L ? '시야에 두 선이 없음' : dp > 0.005 ? `두 선 사이 골 ${tex(`${sig(100 * dp)}\\ \\%`)}` : '두 선이 하나로 보임';
  $('th').step = Math.max(0.001, fov() / 100);
}

function update() {
  texts();
  if (S) drawScene();
  drawGraphs();
}

for (const id of ['N', 'th']) $(id).addEventListener('input', update);
for (const id of ['src', 'd', 'fov']) $(id).addEventListener('change', update);
// 기록을 켜 두면 0.4 s마다 찍는다. 같은 λ/(mΔλ)의 점이 있으면 지금 N이 더 작을 때만 그 점을 바꾼다.
autoRecord({ every: 0.4, ready: () => { const L = inField(); return !L ? '시야에 선 없음' : depth(L) > 0.005 ? '' : '두 선이 하나로 보임'; }, take() {
  const L = inField(), x = needN(src().lams, Math.abs(L.m)), y = N(), i = recs.findIndex(r => Math.abs(r.x - x) < 1e-6);
  if (i >= 0 && recs[i].y <= y) return false;
  if (i >= 0) recs.splice(i, 1);
  recs.push({ x, y }); if (recs.length > 40) recs.shift();
  drawGraphs(); return true;
} });
$('reset').addEventListener('click', () => { for (const key in START) $(key).value = START[key]; $('ref').checked = false; recs = []; update(); });
$('ref').addEventListener('change', drawGraphs);
