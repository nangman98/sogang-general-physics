// 31장 "직렬 RLC 회로" 시뮬레이션(공용 틀 core/simshell.js, 2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "전류 진폭은 ω_d = 1/√(LC)에서 가장 크고, R이 클수록 봉우리가 낮고 넓다(공명)."
// 교류 발전기(ℰ_m = 10.0 V)에 저항 R, 인덕터 L, 축전기 C를 직렬로 이은 회로(교재 그림 31.4.1a)다. 처음에 회로는 멈춰 있다(q = 0, i = 0).
// 전류는 고리 규칙 L di/dt + Ri + q/C = ℰ_m sin ω_d t를 구동 주기의 1/200 간격으로 풀어서 생긴다(ac.js rlcRun). 식 31.4.9의 값을 그리지 않는다.
// 처음에는 과도 진동이 섞이고 시간이 지나면 잦아들어 전류가 구동 진동수로 고르게 진동한다. 위 도선의 교류 전류계는
// 지난 한 구동 주기 동안 잰 |i|의 가장 큰 값을 보인다. 오른쪽 신호 발생기의 손잡이를 돌리면(또는 slider) ω_d가 바뀌고 회로는 이어서 돈다.
// 오른쪽 위는 i-t 그래프(창을 다 쓰면 다음 창), 오른쪽 아래는 기록 그래프다. "기록"은 연속 기록이다. 켜 두면 0.5 s마다 (ω_d, 잰 I)를 찍는다. 같은 R, L, C, ω_d의 점은 새로 잰 값으로 바꾼다(과도 진동이 잦아드는 것이 보인다). R, L, C가 같은 기록끼리
// 같은 색이고 체크를 켜면 지금 R, L, C의 식 31.4.9 곡선을 같은 색 점선으로 겹친다(처음에는 꺼 둠). R을 바꾸고 다시 찍으면 새 색이다.
// ↺는 slider, 회로, 기록을 처음으로 돌린다.
import { rlcRun, omegaLC, rlc } from './ac.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, span } from '../../core/simshell.js';
import { paints, wire, inductor, resistor, generator, halo, num, numText, clamp, scope, niceUp, setSlider, ammeter, meterPaint, peakMeter, CUR, SERIF, it } from './scenery.js';
import { recPanel } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const EM = 10, WMIN = 100, WMAX = 4000, INK = '#1a1a1a', SER = ['#0072B2', '#009E73', '#CC79A7', '#000000'], START = { wd: '800', R: '20', L: '100', C: '10' };   // 기록 색에서 i-t 곡선의 주황은 뺀다
const $ = id => document.getElementById(id);
const par = () => ({ wd: +$('wd').value, R: +$('R').value, L: +$('L').value * 1e-3, C: +$('C').value * 1e-6 });
const meter = peakMeter();
let t = 0, st = { q: 0, i: 0 }, hist = [{ t: 0, i: 0 }], S = null, G = null, GK = null, recs = [], series = [];
const per = () => 2 * Math.PI / par().wd;
const keyOf = p => `${p.R}|${p.L}|${p.C}`;
const colorOf = key => { let j = series.indexOf(key); if (j < 0) j = series.length; return SER[j % SER.length]; };
function at(u) {
  let lo = 0, hi = hist.length - 1;
  if (u <= hist[0].t) return hist[0].i;
  if (u >= hist[hi].t) return hist[hi].i;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (hist[m].t <= u) lo = m; else hi = m; }
  const a = hist[lo], b = hist[hi]; return a.i + (b.i - a.i) * (u - a.t) / (b.t - a.t);
}
// 손잡이 각(라디안, 위가 0, 시계 방향 +)과 ω_d. −135°–135°가 로그 눈금 100–4000 rad/s
const KN = 0.75 * Math.PI;
const angOf = w => -KN + 2 * KN * Math.log(w / WMIN) / Math.log(WMAX / WMIN);
const wOf = a => WMIN * (WMAX / WMIN) ** ((clamp(a, -KN, KN) + KN) / (2 * KN));

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 560), 0.85, 1.6), q = Math.sqrt(K);
  paints(el, meterPaint + `<linearGradient id="fgBody" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e8ebee"/><stop offset="1" stop-color="#b9c0c7"/></linearGradient>
    <radialGradient id="knob" cx="0.4" cy="0.35" r="0.75"><stop offset="0" stop-color="#7a828b"/><stop offset="0.7" stop-color="#3a4047"/><stop offset="1" stop-color="#22262a"/></radialGradient>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;
  const fgW = Math.min(0.3 * w, 200 * K), X1 = 66 * K, X2 = w - fgW - 70 * K, YT = cardB + 52 * K, YB = h - 44 * K, YM = (YT + YB) / 2, XM = (X1 + X2) / 2;
  el('rect', { x: X1 - 48 * K, y: YT - 38 * K, width: X2 - X1 + 96 * K, height: YB - YT + 72 * K, rx: 12, fill: 'url(#board)', stroke: '#c9bba0' });
  const eh = Math.min(0.55 * (YB - YT), 110 * K), rw = Math.min(0.3 * (X2 - X1), 90 * K), cg = 12 * K, ch = 40 * K, xA = X1 + 0.32 * (X2 - X1), xR = X1 + 0.75 * (X2 - X1);
  wire(el, [[X1, YM - 30 * K], [X1, YT], [xR - rw / 2, YT]], K);
  wire(el, [[xR + rw / 2, YT], [X2, YT], [X2, YM - eh / 2]], K);
  wire(el, [[X2, YM + eh / 2], [X2, YB], [XM + cg / 2, YB]], K);
  wire(el, [[XM - cg / 2, YB], [X1, YB], [X1, YM + 30 * K]], K);
  generator(el, X1, YM, 30 * K, K);
  resistor(el, xR, YT, rw, K);
  inductor(el, X2, YM, eh, 15 * K, 9, K, true);
  for (const s of [-1, 1]) el('rect', { x: XM + s * cg / 2 - (s < 0 ? 6 * K : 0), y: YB - ch / 2, width: 6 * K, height: ch, rx: 1.5, fill: 'url(#plateV)', stroke: '#4d5864', 'stroke-width': 1.2 });
  const lab = (x, y, html, anchor = 'middle', g) => { const t = el('text', { x, y, 'font-size': 15 * q, fill: INK, 'text-anchor': anchor }, g); t.innerHTML = html; return halo(t, 3); };
  const I = s => `<tspan font-family="${SERIF}" font-style="italic" font-size="1.15em">${s}</tspan>`;
  S = { el, set: k.set, K, q, w, h };
  S.lR = lab(xR, YT - 16 * K, ''); S.lL = lab(X2 - 24 * K, YM + 5, '', 'end'); S.lC = lab(XM, YB - ch / 2 - 10 * K, '');
  S.nm = { R: I('R'), L: I('L'), C: I('C') };
  lab(X1 + 36 * K, YM + 6, `${I('ℰ')}<tspan baseline-shift="sub" font-size="0.7em" font-family="${SERIF}" font-style="italic">m</tspan> = 10.0 V`, 'start');
  S.am = ammeter(el, xA, YT, K, undefined, 100);
  lab(xA, YT - S.am.H / 2 - 7 * K, '교류 전류계');
  // 신호 발생기(오른쪽). 손잡이를 돌려 ω_d를 고른다
  const fx = w - fgW - 18 * K, fy = Math.max(cardB + 10 * K, 0.5 * h - 0.62 * fgW), fh = Math.min(h - fy - 16 * K, 1.25 * fgW);
  el('rect', { x: fx + 3, y: fy + 4, width: fgW, height: fh, rx: 10, fill: '#00000022' });
  el('rect', { x: fx, y: fy, width: fgW, height: fh, rx: 10, fill: 'url(#fgBody)', stroke: INK, 'stroke-width': 1.3 });
  lab(fx + fgW / 2, fy + 22 * K, '신호 발생기');
  el('rect', { x: fx + 12 * K, y: fy + 32 * K, width: fgW - 24 * K, height: 34 * K, rx: 4, fill: '#dbe6cf', stroke: '#4d5864' });
  S.fgTxt = el('text', { x: fx + fgW - 20 * K, y: fy + 55 * K, 'text-anchor': 'end', 'font-size': 15 * q, 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK });
  const kr = Math.min(0.28 * fgW, (fh - 110 * K) / 2.6), kx = fx + fgW / 2, ky = fy + 66 * K + (fh - 66 * K) / 2;
  for (const w0 of [100, 200, 500, 1000, 2000, 4000]) {
    const a = angOf(w0), sx = Math.sin(a), sy = -Math.cos(a);
    el('line', { x1: kx + sx * (kr + 4 * K), y1: ky + sy * (kr + 4 * K), x2: kx + sx * (kr + 11 * K), y2: ky + sy * (kr + 11 * K), stroke: INK, 'stroke-width': 1.4 });
    el('text', { x: kx + sx * (kr + 24 * K), y: ky + sy * (kr + 24 * K) + 4, 'text-anchor': 'middle', 'font-size': 11 * q, fill: '#333333' }).textContent = w0 >= 1000 ? `${w0 / 1000}k` : w0;
  }
  el('circle', { cx: kx + 2, cy: ky + 3, r: kr, fill: '#00000030' });
  S.knob = el('g', { transform: `translate(${kx},${ky})`, style: 'cursor: grab', tabindex: 0, role: 'slider', 'aria-label': '구동 각진동수 손잡이, 돌려서 바꿈' });
  el('circle', { r: kr, fill: 'url(#knob)', stroke: INK, 'stroke-width': 1.3 }, S.knob);
  S.knobMark = el('line', { x1: 0, y1: -0.25 * kr, x2: 0, y2: -0.88 * kr, stroke: '#ffffff', 'stroke-width': 3.5 * K, 'stroke-linecap': 'round' }, S.knob);
  S.kx = kx; S.ky = ky;
  const svg = $('scene'), toP = ev => { const p = svg.createSVGPoint(); p.x = ev.clientX; p.y = ev.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); };
  let on = false;
  S.knob.addEventListener('pointerdown', ev => { ev.preventDefault(); on = true; svg.setPointerCapture(ev.pointerId); });
  svg.addEventListener('pointermove', ev => { if (!on) return; const p = toP(ev); setSlider($('wd'), wOf(Math.atan2(p.x - kx, -(p.y - ky)))); });
  for (const e of ['pointerup', 'pointercancel']) svg.addEventListener(e, () => { on = false; });
  S.knob.addEventListener('keydown', ev => { const d = ev.key === 'ArrowRight' || ev.key === 'ArrowUp' ? 1 : ev.key === 'ArrowLeft' || ev.key === 'ArrowDown' ? -1 : 0; if (d) { ev.preventDefault(); setSlider($('wd'), +$('wd').value + d * 10); } });
  draw();
});

stage($('graphs'), k => {
  const h1 = Math.round(0.4 * k.h);
  G = scope(k, { x: 0, y: 0, w: k.w, h: h1, panels: [{ key: 'i', series: [{ key: 'i', color: CUR, name: `${it('i')} (A)` }] }] });
  const T2 = h1 + 30, B2 = k.h - 44;
  GK = { k, P: recPanel(k, { L: G.L, T: T2, R: G.R, B: B2, xname: `${it('ω')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">d</tspan> (rad/s)`, yname: `잰 ${it('I')} (A)`, color: CUR }) };
  GK.curve = k.el('polyline', { fill: 'none', 'stroke-width': 2.2, 'stroke-dasharray': '7 5' }, GK.P.g);
  GK.w0 = k.el('line', { stroke: '#8a8a8a', 'stroke-width': 1.2, 'stroke-dasharray': '2 4' }, GK.P.g);
  GK.now = k.el('circle', { r: 7, fill: 'none', stroke: INK, 'stroke-width': 2.6 });
  GK.lg = k.el('g');
  ranges(); draw();
});

function ranges() {
  if (!G) return;
  const p = par(), win = niceUp(Math.max(3 * per(), 2 * 2 * p.L / p.R) * 1e3) / 1e3;
  G.window(win, Math.floor(t / win + 1e-9) * win);
  const im = EM / p.R;
  G.range('i', ...span(-im, im, 0.01));
}

function drawRec() {
  if (!GK) return;
  const P = GK.P, p = par(), key = keyOf(p), c = colorOf(key);
  P.set(WMAX, niceUp(Math.max(0.2, EM / p.R, ...recs.map(r => r.I)) * 1.05));
  P.curve(GK.curve, w => (w > 0 ? rlc(EM, p.R, p.L, p.C, w).I : NaN), 500, 20);
  GK.curve.setAttribute('stroke', c);
  const ref = $('ref').checked;
  for (const e of [GK.curve, GK.w0]) e.style.display = ref ? '' : 'none';
  const w0 = omegaLC(p.L, p.C);
  GK.k.set(GK.w0, { x1: P.gx(w0), x2: P.gx(w0), y1: P.T, y2: P.B });
  P.dots(recs.map(r => ({ x: r.wd, y: r.I, fill: colorOf(r.key), stroke: r.key === key ? INK : '#ffffff', r: r.key === key ? 5.5 : 4.5 })));
  const I = meter.read(per());
  GK.now.style.display = Number.isFinite(I) ? '' : 'none';
  if (Number.isFinite(I)) GK.k.set(GK.now, { cx: P.gx(p.wd), cy: Math.max(P.T, P.gy(I)), stroke: c });
  // 범례: 식 곡선, 1/√(LC) 점선, 기록 묶음(R, L, C)
  const el = GK.k.el, g = GK.lg; g.replaceChildren();
  const rows = ref ? [[c, '7 5', `지금 ${it('R')}, ${it('L')}, ${it('C')}의 식 (31.4.9)`], ['#8a8a8a', '2 4', `${it('ω')} = 1/√(${it('LC')}) (31.4.13)`]] : [];
  const keys = series.slice(-4);
  const x0 = P.R - 300, y0 = P.T + 8, H = 10 + (rows.length + keys.length) * 20;
  if (!rows.length && !keys.length) return;
  el('rect', { x: x0, y: y0, width: 292, height: H, rx: 4, fill: '#ffffff', 'fill-opacity': 0.92, stroke: '#d9d9d9' }, g);
  rows.forEach(([col, dash, txt], j) => {
    const y = y0 + 20 + j * 20;
    el('line', { x1: x0 + 10, x2: x0 + 36, y1: y - 4, y2: y - 4, stroke: col, 'stroke-width': 2.4, 'stroke-dasharray': dash }, g);
    el('text', { x: x0 + 44, y, 'font-size': 13, fill: INK }, g).innerHTML = txt;
  });
  keys.forEach((kk, j) => {
    const y = y0 + 20 + (rows.length + j) * 20, [R, L, C] = kk.split('|').map(Number);
    el('circle', { cx: x0 + 23, cy: y - 4, r: 5, fill: colorOf(kk), stroke: '#ffffff' }, g);
    el('text', { x: x0 + 44, y, 'font-size': 13, fill: INK }, g).textContent = `기록 R ${R} Ω, L ${numText(L * 1e3)} mH, C ${numText(C * 1e6)} μF`;
  });
}

function draw() {
  const p = par(), I = meter.read(per());
  if (S) {
    S.lR.innerHTML = `${S.nm.R} = ${p.R} Ω`; S.lL.innerHTML = `${S.nm.L} = ${+$('L').value} mH`; S.lC.innerHTML = `${S.nm.C} = ${numText(+$('C').value)} μF`;
    S.am.set(Number.isFinite(I) ? `${numText(I)} A` : '— A');
    S.fgTxt.textContent = `${p.wd} rad/s`;
    S.knob.setAttribute('transform', `translate(${S.kx},${S.ky}) rotate(${(angOf(p.wd) * 180 / Math.PI).toFixed(2)})`);
  }
  if (G) G.draw((_, u) => at(u), t);
  drawRec();
  $('wval').innerHTML = tex(`${p.wd}\\ \\mathrm{rad/s}`);
  $('Rval').innerHTML = tex(`${p.R}\\ \\Omega`);
  $('Lval').innerHTML = tex(`${+$('L').value}\\ \\mathrm{mH}`);
  $('Cval').innerHTML = tex(`${(+$('C').value).toFixed(1)}\\ \\mu\\mathrm{F}`);
  $('Ival').innerHTML = tex(`\\textcolor{#840025}{I = ${Number.isFinite(I) ? num(I) : '\\text{—}'}\\ \\mathrm{A}}`);
  $('w0val').innerHTML = tex(`1/\\sqrt{LC} = ${num(omegaLC(p.L, p.C))}\\ \\mathrm{rad/s}`);
  $('tval').innerHTML = tex(`t = ${num(t * 1e3)}\\ \\mathrm{ms}`);
}

function restart() { t = 0; st = { q: 0, i: 0 }; hist = [{ t: 0, i: 0 }]; meter.clear(0); ranges(); draw(); }
const ck = clock({
  step(dt) {
    const p = par(), e = u => EM * Math.sin(p.wd * u);
    st = rlcRun(st, { ...p, e }, t, dt, per() / 200, (u, s) => { hist.push({ t: u, i: s.i }); meter.push(u, s.i); });
    t += dt;
    if (G && hist.length > 6000) hist = hist.filter(x => x.t >= G.t0 - G.win / 20);
    draw(); return true;
  },
  reset() { for (const id in START) $(id).value = START[id]; $('ref').checked = false; recs = []; series = []; restart(); },
});
// ω_d를 바꾸면 회로는 그대로 이어 돌고 전류계만 다시 잰다. R, L, C를 바꿔도 이어 돈다(새 과도 진동이 생긴다).
for (const id of ['wd', 'R', 'L', 'C']) $(id).addEventListener('input', () => { meter.clear(t); ranges(); draw(); });
$('ref').addEventListener('change', drawRec);
// 기록을 켜 두면 0.5 s마다 지금 (ω_d, I)를 찍는다. 전류계가 한 주기를 잴 때까지는 기다린다.
// 같은 R, L, C, ω_d의 점은 새로 잰 값으로 바꾸므로 가만히 두면 점이 늘지 않고 값만 자리 잡는다. 값까지 같으면 건너뛴다.
autoRecord({ every: 0.5, clock: ck, ready: () => (Number.isFinite(meter.read(per())) ? '' : '전류계가 한 주기를 재는 중'), take() {
  const p = par(), I = meter.read(per()), key = keyOf(p);
  if (recs.some(r => r.key === key && r.wd === p.wd && r.I === I)) return false;
  if (!series.includes(key)) series.push(key);
  recs = recs.filter(r => !(r.key === key && r.wd === p.wd));
  recs.push({ wd: p.wd, I, key }); if (recs.length > 80) recs.shift();
  drawRec(); return true;
} });
restart();
