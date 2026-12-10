// 31장 "강제 진동" 시뮬레이션(공용 틀 core/simshell.js, 2026-12-08 고침). 학생이 알아내는 것 하나
//   "축전기의 전류 진폭은 ω_d에 비례해 커지고 인덕터의 전류 진폭은 ω_d에 반비례해 준다(저항은 ω_d와 상관없다)."
// 교류 발전기 ℰ = ℰ_m sin ω_d t (31.3.1)에 저항(R = 100 Ω), 축전기(C = 15.0 μF), 인덕터(L = 230 mH) 가운데 하나를 이은 회로다.
// 전류는 소자의 규칙에서 한 주기의 1/200 간격으로 만든다. 저항은 i = v/R, 축전기는 q = Cv의 변화량 i = Δq/Δt,
// 인덕터는 L di/dt = v를 쌓는다(회로가 오래 돌던 상태에서 시작한다). 식 31.3.2의 값을 그리지 않는다.
// 아래 도선의 교류 전류계는 지난 한 주기 동안 잰 |i|의 가장 큰 값, 곧 전류 진폭 I를 보인다(바꾼 뒤 한 주기 동안은 —).
// 오른쪽 장면은 위상자 그림이다. V는 각 ω_d t로 돌고 I는 전류계가 잰 진폭과 i의 위상으로 그린다. 두 위상자 사이 각을 각도기 눈금으로 읽는다.
// 오른쪽 위는 같은 시간축의 v-t, i-t 그래프, 오른쪽 아래는 기록 그래프다. "기록"은 연속 기록이다. 켜 두면 0.5 s마다 (ω_d, I)를 찍고(같은 소자, ω_d, ℰ_m의 점이 직전에 있으면 건너뜀) 세 소자의 식 곡선
// I = ℰ_m/R (31.3.6), ℰ_m/X_C (31.3.15), ℰ_m/X_L (31.3.25)을 체크로 겹친다(처음에는 꺼 둠). 지금 ℰ_m과 같은 점은 채우고 다른 점은 속을 비운다.
// ↺는 소자, ω_d, ℰ_m을 처음 값으로 돌리고 기록도 지운다.
// 소자나 ω_d, ℰ_m을 바꾸면 전류계를 다시 잰다. V 위상자 끝을 끌면 ℰ_m이 바뀐다.
import { single, vAt, XC, XL } from './ac.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, span } from '../../core/simshell.js';
import { paints, wire, inductor, capacitorPlates, resistor, generator, sym, sub, halo, num, numText, scope, niceUp, clamp, dragger, setSlider, ammeter, meterPaint, peakMeter, BFLD, CUR, VOLT, EFLD, it, SERIF } from './scenery.js';
import { recPanel, legend } from './recplot.js';
import { autoRecord } from '../../core/autorec.js';

const EL = { R: 100, C: 15e-6, L: 0.230 }, EMAX = 50, WMAX = 2000, INK = '#1a1a1a', KC = { R: '#000000', C: EFLD, L: BFLD };
const START = { kind: 'C', wd: '377', Em: '36' };
const NAME = { R: ['R', 'R = 100 Ω'], C: ['C', 'C = 15.0 μF'], L: ['L', 'L = 230 mH'] };
const $ = id => document.getElementById(id);
const par = () => ({ kind: $('kind').value, wd: +$('wd').value, Em: +$('Em').value });
const drag = dragger($('scene'));
const meter = peakMeter();
let t = 0, S = null, G = null, GK = null, Iax = 1, cur = 0, qPrev = 0, hist = [], recs = [];
const per = () => 2 * Math.PI / par().wd;
// 소자 규칙으로 전류를 한 조각 넘긴다
function advance(dt) {
  if (!(dt > 0)) return;
  const p = par(), n = Math.max(1, Math.ceil(dt / (per() / 200))), h = dt / n;
  for (let j = 0; j < n; j++) {
    const t1 = t + h, v1 = vAt(p.Em, p.wd, t1);
    if (p.kind === 'R') cur = v1 / EL.R;
    else if (p.kind === 'C') { const q1 = EL.C * v1; cur = (q1 - qPrev) / h; qPrev = q1; }
    else cur += p.Em / (p.wd * EL.L) * (Math.cos(p.wd * t) - Math.cos(p.wd * t1));
    t = t1; hist.push({ t, v: v1, i: cur }); meter.push(t, cur);
  }
}
// 처음 상태(또는 바꾼 뒤): 축전기 전하는 지금 v에 맞추고, 인덕터 전류는 오래 돈 상태 i = −(ℰ_m/ω_d L) cos ω_d t
function prime(keep = false) {
  const p = par(), v = vAt(p.Em, p.wd, t);
  qPrev = EL.C * v;
  cur = p.kind === 'R' ? v / EL.R : p.kind === 'L' ? -p.Em / (p.wd * EL.L) * Math.cos(p.wd * t) : EL.C * p.Em * p.wd * Math.cos(p.wd * t);
  meter.clear(t); if (!keep || t === 0 || !hist.length) hist = [{ t, v, i: cur }];
}
function at(u, key) {
  let lo = 0, hi = hist.length - 1;
  if (u <= hist[0].t) return hist[0][key];
  if (u >= hist[hi].t) return hist[hi][key];
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (hist[m].t <= u) lo = m; else hi = m; }
  const a = hist[lo], b = hist[hi]; return a[key] + (b[key] - a[key]) * (u - a.t) / (b.t - a.t);
}

prime();
stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 560), 0.85, 1.6), q = Math.sqrt(K);
  paints(el, meterPaint);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;
  // 회로는 왼쪽 반, 카드 아래. 위상자 원은 오른쪽 반
  const X1 = 70 * K, X2 = 0.47 * w - 30 * K, YT = cardB + 44 * K, YB = h - 34 * K, YM = (YT + YB) / 2;
  el('rect', { x: X1 - 50 * K, y: YT - 36 * K, width: X2 - X1 + 100 * K, height: YB - YT + 62 * K, rx: 12, fill: 'url(#board)', stroke: '#c9bba0' });
  const eh = Math.min(0.55 * (YB - YT), 120 * K);
  wire(el, [[X1, YM - 30 * K], [X1, YT], [X2, YT], [X2, YM - eh / 2]], K);
  wire(el, [[X2, YM + eh / 2], [X2, YB], [X1, YB], [X1, YM + 30 * K]], K);
  generator(el, X1, YM, 30 * K, K);
  halo(sym(el, 'ℰ', { x: X1 - 34 * K, y: YM - 26 * K, 'text-anchor': 'end', 'font-size': 22 * q, fill: '#1a1a1a', 'font-style': 'normal', 'font-weight': 400 }));
  S = { el, set: k.set, K, q, w, h, X1, X2, YT, YB, YM, eh, elem: el('g'), fx: el('g') };
  S.am = ammeter(el, (X1 + X2) / 2, YB, K, undefined, 104);
  halo(el('text', { x: (X1 + X2) / 2, y: YB - S.am.H / 2 - 7 * K, 'text-anchor': 'middle', 'font-size': 14 * q, fill: INK }), 3).textContent = '교류 전류계';
  S.Iarrow = bigArrow(k, CUR, { bw: 7 * K, hl: 15 * K, hw: 19 * K });
  S.Il = halo(sym(el, 'i', { 'font-size': 21 * q, fill: CUR, 'text-anchor': 'middle' }));
  S.Barrow = bigArrow(k, BFLD, { bw: 7 * K, hl: 14 * K, hw: 18 * K });
  // 위상자 원
  const R = Math.min(0.38 * h, (w - X2 - 70 * K) / 2.2), PX = (X2 + 50 * K + w) / 2, PY = h / 2 + 8 * K;
  Object.assign(S, { R, PX, PY });
  el('circle', { cx: PX, cy: PY, r: 0.9 * R, fill: '#ffffff', stroke: '#d6dbe0', 'stroke-dasharray': '3 5' });
  el('line', { x1: PX - R, y1: PY, x2: PX + R, y2: PY, stroke: '#8a8a8a', 'stroke-width': 1.2 });
  el('line', { x1: PX, y1: PY + R, x2: PX, y2: PY - R, stroke: '#8a8a8a', 'stroke-width': 1.2 });
  // 회전 방향 ω_d
  const a0 = 0.35 * Math.PI, a1 = 0.6 * Math.PI, rr = R * 1.02;
  el('path', { d: `M${PX + rr * Math.cos(a0)},${PY - rr * Math.sin(a0)} A${rr},${rr} 0 0 0 ${PX + rr * Math.cos(a1)},${PY - rr * Math.sin(a1)}`, fill: 'none', stroke: '#1a1a1a', 'stroke-width': 1.6 });
  const ax = PX + rr * Math.cos(a1), ay = PY - rr * Math.sin(a1);
  el('path', { d: `M${ax},${ay} l${9 * K},${-5 * K} l${-1 * K},${10 * K} z`, fill: '#1a1a1a' });
  sym(el, `ω<tspan baseline-shift="sub" font-size="0.68em">d</tspan>`, { x: PX + rr * Math.cos(a0) + 6 * K, y: PY - rr * Math.sin(a0) - 4, 'font-size': 18 * q, fill: '#1a1a1a', 'font-weight': 400 });
  S.proj = el('g'); S.prot = el('g');
  S.V = bigArrow(k, VOLT, { bw: 10 * K, hl: 18 * K, hw: 24 * K });
  S.I = bigArrow(k, CUR, { bw: 4.5 * K, hl: 13 * K, hw: 14 * K });
  S.Vl = halo(sym(el, '', { 'font-size': 20 * q, fill: VOLT, 'text-anchor': 'middle' }));
  S.Il2 = halo(sym(el, '', { 'font-size': 20 * q, fill: CUR, 'text-anchor': 'middle' }));
  S.grip = el('circle', { r: 9 * K, fill: '#ffffff', stroke: VOLT, 'stroke-width': 3 });
  drag(S.grip, (x, y) => setSlider($('Em'), EMAX * Math.hypot(x - PX, y - PY) / (0.9 * R)));
  drawElement(); draw();
});
stage($('graphs'), k => {
  const h1 = Math.round(0.54 * k.h);
  G = scope(k, { x: 0, y: 0, w: k.w, h: h1, gap: 30, panels: [
    { key: 'v', series: [{ key: 'v', color: VOLT, name: `${it('v')} (V)` }] },
    { key: 'i', series: [{ key: 'i', color: CUR, name: `${it('i')} (A)` }] },
  ] });
  const T2 = h1 + 30, B2 = k.h - 44;
  GK = { k, P: recPanel(k, { L: G.L, T: T2, R: G.R, B: B2, xname: `${it('ω')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">d</tspan> (rad/s)`, yname: `잰 ${it('I')} (A)`, color: CUR }) };
  GK.lines = Object.fromEntries(Object.entries(KC).map(([kk, c]) => [kk, k.el('polyline', { fill: 'none', stroke: c, 'stroke-width': 2.2, 'stroke-dasharray': '7 5' }, GK.P.g)]));
  GK.now = k.el('circle', { r: 7, fill: 'none', stroke: CUR, 'stroke-width': 2.6 });
  const sb = s => `<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">${s}</tspan>`;
  // 기록 범례는 곡선이 지나지 않는 칸 위 가운데에, 식 곡선 범례는 칸 위 바깥에 한 줄로 둔다. 식 곡선과 그 범례는 체크로 켠다
  legend(k, G.L + 0.3 * (G.R - G.L), T2 + 8, [{ dot: true, color: INK, text: '기록 (소자 색)' }, { dot: true, hollow: true, color: CUR, text: '지금' }]);
  GK.lg = k.el('g'); let lx = G.L + 78;
  for (const [kk, txt] of [['R', `${it('ℰ')}${sb('m')}/${it('R')}`], ['C', `${it('ℰ')}${sb('m')}/${it('X')}${sb('C')}`], ['L', `${it('ℰ')}${sb('m')}/${it('X')}${sb('L')}`]]) {
    k.el('line', { x1: lx, x2: lx + 24, y1: T2 - 14, y2: T2 - 14, stroke: KC[kk], 'stroke-width': 2.6, 'stroke-dasharray': '7 5' }, GK.lg);
    const tt = k.el('text', { x: lx + 30, y: T2 - 9, 'font-size': 14, fill: INK }, GK.lg); tt.innerHTML = txt;
    lx += 30 + (tt.getComputedTextLength?.() || 50) + 16;
  }
  k.el('text', { x: lx, y: T2 - 9, 'font-size': 14, fill: '#555555' }, GK.lg).textContent = '(31.3.6, 31.3.15, 31.3.25)';
  ranges(); draw();
});

function drawRec() {
  if (!GK) return;
  const P = GK.P, p = par();
  const ym = niceUp(Math.max(1, ...['R', 'C', 'L'].map(kk => single(kk, kk === 'L' ? 150 : WMAX, p.Em, EL).I), ...recs.filter(r => r.Em === p.Em).map(r => r.I)) * 1.02);
  P.set(WMAX, ym);
  for (const kk of ['R', 'C', 'L']) P.curve(GK.lines[kk], w => (w > 0 ? single(kk, w, p.Em, EL).I : NaN), 300, 1);
  for (const e of [...Object.values(GK.lines), GK.lg]) e.style.display = $('ref').checked ? '' : 'none';
  P.dots(recs.map(r => ({ x: r.wd, y: r.I, fill: r.Em === p.Em ? KC[r.kind] : '#ffffff', stroke: r.Em === p.Em ? '#ffffff' : KC[r.kind] })));
  const I = meter.read(per());
  GK.now.style.display = Number.isFinite(I) ? '' : 'none';
  if (Number.isFinite(I)) GK.k.set(GK.now, { cx: P.gx(p.wd), cy: Math.max(P.T, P.gy(I)) });
}

function ranges() {
  const p = par(), s = single(p.kind, p.wd, p.Em, EL);
  Iax = span(-s.I, s.I, 0.01)[1];   // 세로축 끝(소자와 ω_d로 정한 눈금. 잰 값이 아님)
  if (!G) return;
  G.range('v', ...span(-p.Em, p.Em, 1));
  G.range('i', -Iax, Iax);
  G.window(niceUp(2.5 * 2 * Math.PI / p.wd * 1e3) / 1e3, 0);
}

// 고른 소자를 오른쪽 도선에 그린다.
function drawElement() {
  if (!S) return;
  const { el, K, q, X2, YM, eh } = S, kind = $('kind').value, g = S.elem;
  g.replaceChildren();
  if (kind === 'R') resistor(el, X2, YM, eh, K, true, g);
  if (kind === 'C') { wire(el, [[X2, YM - eh / 2], [X2, YM - 20 * K]], K, g); wire(el, [[X2, YM + 20 * K], [X2, YM + eh / 2]], K, g); capacitorPlates(el, X2, YM, 70 * K, 28 * K, K, g); }
  if (kind === 'L') inductor(el, X2, YM, eh, 16 * K, 10, K, true, g);
  const lab = el('text', { x: X2 - (kind === 'C' ? 44 : 30) * K, y: YM + 6, 'font-size': 16 * q, fill: '#1a1a1a', 'text-anchor': 'end' }, g);
  const [s, rest] = [NAME[kind][0], NAME[kind][1].slice(1)];
  lab.innerHTML = `<tspan font-family="${SERIF}" font-style="italic" font-size="1.15em">${s}</tspan>${rest}`;
  S.Barrow.g.style.display = kind === 'L' ? '' : 'none';
}

function draw() {
  if (!S || !G) return;
  const p = par(), s = single(p.kind, p.wd, p.Em, EL), { el, set, K, q, X1, X2, YT, YM, eh, R, PX, PY } = S;
  const v = vAt(p.Em, p.wd, t), i = cur, fi = i / Iax, Im = meter.read(per());
  // 회로. 위 도선의 전류 화살표(오른쪽이 i > 0), 축전기 판 전하, 인덕터 속 자기장
  const xm = (X1 + X2) / 2, ay = YT - 20 * K, al = 0.45 * (X2 - X1) * fi;
  S.Iarrow.set(xm - al / 2, ay, xm + al / 2, ay);
  set(S.Il, { x: xm + al / 2 + Math.sign(al || 1) * 16 * K, y: ay + 7 });
  S.Il.style.display = Math.abs(al) < 6 ? 'none' : '';
  S.fx.replaceChildren();
  if (p.kind === 'C') {
    const n = Math.round(6 * Math.abs(v) / EMAX), rq = 5 * q, cw = 70 * K;
    for (const [yy, sg] of [[YM - 14 * K - 6 * K - rq - 2, Math.sign(v)], [YM + 14 * K + 6 * K + rq + 2, -Math.sign(v)]]) for (let j = 0; j < n; j++) {
      const xx = X2 - cw / 2 + cw * (j + 0.5) / 6 + (6 - n) * cw / 12;
      el('circle', { cx: xx, cy: yy, r: rq, fill: sg > 0 ? 'url(#qpos)' : 'url(#qneg)', stroke: '#1a1a1a', 'stroke-width': 0.9 }, S.fx);
      el('path', { d: sg > 0 ? `M${xx - 3 * q},${yy} h${6 * q} M${xx},${yy - 3 * q} v${6 * q}` : `M${xx - 3 * q},${yy} h${6 * q}`, stroke: '#1a1a1a', 'stroke-width': 1.2 }, S.fx);
    }
  }
  if (p.kind === 'L') { const b = 0.8 * eh * fi; S.Barrow.set(X2, YM - b / 2, X2, YM + b / 2); }   // i > 0이면 오른쪽 도선에서 아래로 흐른다
  // 위상자
  const th = p.wd * t, thI = th - s.phi, lv = 0.9 * R * p.Em / EMAX, li = Number.isFinite(Im) ? 0.9 * R * Im / Iax : 0;
  const tipV = [PX + lv * Math.cos(th), PY - lv * Math.sin(th)], tipI = [PX + li * Math.cos(thI), PY - li * Math.sin(thI)];
  S.V.set(PX, PY, ...tipV); S.I.set(PX, PY, ...tipI);
  set(S.grip, { cx: tipV[0], cy: tipV[1] });
  S.proj.replaceChildren();
  for (const [tip, c] of [[tipV, VOLT], [tipI, CUR]]) {
    el('line', { x1: tip[0], y1: tip[1], x2: PX, y2: tip[1], stroke: c, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, S.proj);
    el('circle', { cx: PX, cy: tip[1], r: 4.5, fill: c, stroke: '#ffffff', 'stroke-width': 1.2 }, S.proj);
  }
  drawProtractor(th, thI, Math.min(lv, li || lv));
  // 이름. 두 위상자가 30° 안으로 가까우면 서로 반대 옆으로 비킨다(저항이면 늘 겹친다)
  const k0 = p.kind, close = Math.abs(Math.sin((th - thI) / 2)) < Math.sin(Math.PI / 12);
  const place = (lab, tip, ang, len, side) => {
    const ux = Math.cos(ang), uy = -Math.sin(ang), nx = -uy, ny = ux, d = 20 * K, sd = close ? side * 15 * K : 0;
    set(lab, { x: PX + (len + d) * ux + sd * nx, y: PY + (len + d) * uy + sd * ny + 7 });
  };
  S.Vl.innerHTML = sub('V', k0); S.Il2.innerHTML = sub('I', k0);
  place(S.Vl, tipV, th, lv, 1); place(S.Il2, tipI, thI, li, -1);
  S.Il2.style.display = li < 8 ? 'none' : '';
  G.draw((key, u) => at(u, key), t);
  drawRec();
  const sb = `X_${p.kind}`;
  $('Ival').innerHTML = tex(`\\textcolor{#840025}{I = ${Number.isFinite(Im) ? num(Im) : '\\text{—}'}\\ \\mathrm{A}}`);
  $('Xval').innerHTML = tex(`\\mathcal{E}_m/I = ${Number.isFinite(Im) ? num(p.Em / Im) : '\\text{—}'}\\ \\Omega`);
  $('phval').innerHTML = tex(`\\phi = ${Math.round(s.phi * 180 / Math.PI)}^\\circ`);
  $('tval').innerHTML = tex(`t = ${num(t * 1e3)}\\ \\mathrm{ms}`);
  $('wval').innerHTML = tex(`${p.wd}\\ \\mathrm{rad/s}`);
  $('Eval').innerHTML = tex(`${p.Em}\\ \\mathrm{V}`);
  S.am.set(Number.isFinite(Im) ? `${numText(Im)} A` : '— A');
}

// 각도기. 두 위상자 사이에 15°마다 눈금을 단 호를 긋는다(반지름은 짧은 위상자의 0.45배, 적어도 원 반지름의 0.25배).
function drawProtractor(th, thI, len) {
  const { el, PX, PY, R, K } = S, g = S.prot; g.replaceChildren();
  const d = thI - th; if (Math.abs(d) < 1e-6) return;
  const r = Math.max(0.25 * R, 0.45 * len), n = Math.round(Math.abs(d) / (Math.PI / 12));
  const P = a => [PX + r * Math.cos(a), PY - r * Math.sin(a)];
  const [x0, y0] = P(th), [x1, y1] = P(thI);
  el('path', { d: `M${x0},${y0} A${r},${r} 0 0 ${d > 0 ? 0 : 1} ${x1},${y1}`, fill: 'none', stroke: INK, 'stroke-width': 1.4 }, g);
  for (let j = 0; j <= n; j++) {
    const a = th + Math.sign(d) * j * Math.PI / 12, l = j % 6 === 0 ? 9 : j % 2 === 0 ? 6 : 4;
    el('line', { x1: PX + (r - l * K) * Math.cos(a), y1: PY - (r - l * K) * Math.sin(a), x2: PX + r * Math.cos(a), y2: PY - r * Math.sin(a), stroke: INK, 'stroke-width': 1.2 }, g);
  }
}

const ck = clock({ step(dt) { advance(dt); if (hist.length > 6000) hist = hist.filter(h => h.t >= G.t0 - G.win / 20); draw(); return true; }, reset() {
  for (const id in START) $(id).value = START[id];
  $('ref').checked = false; t = 0; recs = []; prime(); ranges(); drawElement(); draw();
} });
$('ref').addEventListener('change', drawRec);
$('kind').addEventListener('change', () => { t = 0; prime(); ranges(); drawElement(); draw(); });
$('wd').addEventListener('input', () => { t = 0; prime(); ranges(); draw(); });
$('Em').addEventListener('input', () => { prime(true); ranges(); draw(); });
// 기록을 켜 두면 0.5 s마다 지금 (ω_d, I)를 찍는다. 전류계가 한 주기를 잴 때까지는 기다리고 직전 점과 소자, ω_d, ℰ_m이 같으면 건너뛴다.
autoRecord({ every: 0.5, clock: ck, ready: () => (Number.isFinite(meter.read(per())) ? '' : '전류계가 한 주기를 재는 중'), take() {
  const p = par(), I = meter.read(per()), last = recs[recs.length - 1];
  if (last && last.kind === p.kind && last.wd === p.wd && last.Em === p.Em) return false;
  recs.push({ ...p, I }); if (recs.length > 60) recs.shift(); drawRec(); return true;
} });
prime(); ranges(); draw();
