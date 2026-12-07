// 31장 "강제 진동" 시뮬레이션(공용 틀 core/simshell.js). 교류 발전기 ℰ = ℰ_m sin ω_d t (31.3.1)에 저항(R = 100 Ω), 축전기(C = 15.0 μF),
// 인덕터(L = 230 mH) 가운데 하나를 이은 회로다. 소자 양단 전위차는 v = ℰ_m sin ω_d t, 전류는 i = I sin(ω_d t − φ) (31.3.2)이다.
// 왼쪽 장면은 회로(위 도선의 전류 i 화살표, 축전기면 판의 전하 q = Cv, 인덕터면 속의 자기장 화살표)와 오른쪽의 위상자 그림이다.
// 위상자 V는 각 ω_d t, 위상자 I는 각 ω_d t − φ로 반시계 방향으로 돌고 세로축 사영(점선)이 순간값 v, i다. V 위상자 끝을 끌면 ℰ_m이 바뀐다.
// 위상자 길이는 V가 50 V, I가 i-t 칸의 세로축 끝값일 때 원 반지름의 0.9배다.
// 오른쪽은 같은 시간축의 v-t, i-t 그래프이고 창 폭(약 두세 주기)을 다 쓰면 다음 창으로 넘긴다. 진동은 멈추지 않는다.
// 계산은 ac.js의 single(31.3.6, 31.3.12, 31.3.15, 31.3.22, 31.3.25)이다. 소자나 ω_d를 바꾸면 t = 0부터 다시 한다(ℰ_m은 그대로 이어 간다).
import { single, vAt, iAt } from './ac.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, span } from '../../core/simshell.js';
import { paints, wire, inductor, capacitorPlates, resistor, generator, sym, sub, halo, num, scope, niceUp, clamp, dragger, setSlider, BFLD, CUR, VOLT, it, SERIF } from './scenery.js';

const EL = { R: 100, C: 15e-6, L: 0.230 }, EMAX = 50;
const NAME = { R: ['R', 'R = 100 Ω'], C: ['C', 'C = 15.0 μF'], L: ['L', 'L = 230 mH'] };
const $ = id => document.getElementById(id);
const par = () => ({ kind: $('kind').value, wd: +$('wd').value, Em: +$('Em').value });
const drag = dragger($('scene'));
let t = 0, S = null, G = null, Iax = 1;

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 560), 0.85, 1.6), q = Math.sqrt(K);
  paints(el);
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
  S.proj = el('g');
  S.V = bigArrow(k, VOLT, { bw: 10 * K, hl: 18 * K, hw: 24 * K });
  S.I = bigArrow(k, CUR, { bw: 4.5 * K, hl: 13 * K, hw: 14 * K });
  S.Vl = halo(sym(el, '', { 'font-size': 20 * q, fill: VOLT, 'text-anchor': 'middle' }));
  S.Il2 = halo(sym(el, '', { 'font-size': 20 * q, fill: CUR, 'text-anchor': 'middle' }));
  S.grip = el('circle', { r: 9 * K, fill: '#ffffff', stroke: VOLT, 'stroke-width': 3 });
  drag(S.grip, (x, y) => setSlider($('Em'), EMAX * Math.hypot(x - PX, y - PY) / (0.9 * R)));
  drawElement(); draw();
});
stage($('graphs'), k => {
  G = scope(k, { x: 0, y: 0, w: k.w, h: k.h, panels: [
    { key: 'v', series: [{ key: 'v', color: VOLT, name: `${it('v')} (V)` }] },
    { key: 'i', series: [{ key: 'i', color: CUR, name: `${it('i')} (A)` }] },
  ] });
  ranges(); draw();
});

function ranges() {
  const p = par(), s = single(p.kind, p.wd, p.Em, EL);
  Iax = span(-s.I, s.I, 0.01)[1];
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
  const v = vAt(p.Em, p.wd, t), i = iAt(s.I, p.wd, s.phi, t), fi = i / Iax;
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
  const th = p.wd * t, thI = th - s.phi, lv = 0.9 * R * p.Em / EMAX, li = 0.9 * R * Math.abs(s.I) / Iax;
  const tipV = [PX + lv * Math.cos(th), PY - lv * Math.sin(th)], tipI = [PX + li * Math.cos(thI), PY - li * Math.sin(thI)];
  S.V.set(PX, PY, ...tipV); S.I.set(PX, PY, ...tipI);
  set(S.grip, { cx: tipV[0], cy: tipV[1] });
  S.proj.replaceChildren();
  for (const [tip, c] of [[tipV, VOLT], [tipI, CUR]]) {
    el('line', { x1: tip[0], y1: tip[1], x2: PX, y2: tip[1], stroke: c, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, S.proj);
    el('circle', { cx: PX, cy: tip[1], r: 4.5, fill: c, stroke: '#ffffff', 'stroke-width': 1.2 }, S.proj);
  }
  // 이름. 두 위상자가 30° 안으로 가까우면 서로 반대 옆으로 비킨다(저항이면 늘 겹친다)
  const k0 = p.kind, close = Math.abs(Math.sin((th - thI) / 2)) < Math.sin(Math.PI / 12);
  const place = (lab, tip, ang, len, side) => {
    const ux = Math.cos(ang), uy = -Math.sin(ang), nx = -uy, ny = ux, d = 20 * K, sd = close ? side * 15 * K : 0;
    set(lab, { x: PX + (len + d) * ux + sd * nx, y: PY + (len + d) * uy + sd * ny + 7 });
  };
  S.Vl.innerHTML = sub('V', k0); S.Il2.innerHTML = sub('I', k0);
  place(S.Vl, tipV, th, lv, 1); place(S.Il2, tipI, thI, li, -1);
  S.Il2.style.display = li < 8 ? 'none' : '';
  G.draw((key, u) => key === 'v' ? vAt(p.Em, p.wd, u) : iAt(s.I, p.wd, s.phi, u), t);
  // 읽기
  const X = p.kind === 'R' ? `R = ${num(s.X)}\\ \\Omega` : p.kind === 'C' ? `X_C = 1/\\omega_d C = ${num(s.X)}\\ \\Omega` : `X_L = \\omega_d L = ${num(s.X)}\\ \\Omega`;
  $('Xval').innerHTML = tex(X);
  $('Ival').innerHTML = tex(`\\textcolor{#840025}{I = \\mathcal{E}_m/${p.kind === 'R' ? 'R' : `X_${p.kind}`} = ${num(s.I)}\\ \\mathrm{A}}`);
  $('phval').innerHTML = tex(`\\textcolor{#840025}{\\phi = ${Math.round(s.phi * 180 / Math.PI)}^\\circ}`);
  $('tval').innerHTML = tex(`t = ${num(t * 1e3)}\\ \\mathrm{ms}`);
  $('wval').innerHTML = tex(`${p.wd}\\ \\mathrm{rad/s}`);
  $('Eval').innerHTML = tex(`${p.Em}\\ \\mathrm{V}`);
}

clock({ step(dt) { t += dt; draw(); return true; }, reset() { t = 0; ranges(); draw(); } });
$('kind').addEventListener('change', () => { t = 0; ranges(); drawElement(); draw(); });
$('wd').addEventListener('input', () => { t = 0; ranges(); draw(); });
$('Em').addEventListener('input', () => { ranges(); draw(); });
ranges(); draw();
