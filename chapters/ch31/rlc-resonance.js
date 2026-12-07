// 31장 "직렬 RLC 회로" 시뮬레이션(공용 틀 core/simshell.js). 교류 발전기(ℰ_m = 10.0 V)에 저항 R, 인덕터 L, 축전기 C를 직렬로 이은 회로(교재 그림 31.4.1a)다.
// 왼쪽 장면은 회로와 소자마다 리액턴스, 오른쪽은 교재 그림 31.4.1d 꼴의 위상자 그림이다. 전류 위상자 I(주황, 가는 화살표)와 같은 방향의 V_R(파랑),
// 90° 앞선 V_L(분홍), 90° 뒤진 V_C(초록), 그 합인 기전력 위상자 ℰ_m(검정)과 I 사이 각 φ를 그린다. V_R 끝에서 ℰ_m 끝까지의 점선이 V_L − V_C다.
// 전위차 위상자는 가장 긴 것이 원 반지름의 0.9배가 되게 함께 줄이고, I는 1 A가 반지름의 0.9배다. 위상자는 I가 15°인 순간에 멈춰 그린다.
// 오른쪽 그래프는 공명 곡선 I(ω_d) (31.4.9)와 지금 점, 공명 각진동수 ω = 1/√(LC) (31.4.13) 점선이다. 점을 끌면 ω_d가 바뀐다.
// 계산은 ac.js의 rlc(31.4.7–31.4.11)다.
import { rlc, omegaLC } from './ac.js';
import { tex } from '../../core/simkit.js';
import { stage, bigArrow } from '../../core/simshell.js';
import { paints, wire, inductor, resistor, generator, sym, sub, halo, num, numText, clamp, dragger, setSlider, plotFrame, placeLabels, cardBox, CUR, VOLT, EFLD, BFLD, RED, SERIF, it } from './scenery.js';

const EM = 10, IAX = 1, WMAX = 4000, THI = 15 * Math.PI / 180;
const $ = id => document.getElementById(id);
const par = () => ({ wd: +$('wd').value, R: +$('R').value, L: +$('L').value * 1e-3, C: +$('C').value * 1e-6 });
const dragG = dragger($('graphs'));
let S = null, G = null;
const xy = ([x, y]) => ({ x, y });

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 560), 0.85, 1.6), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;
  const X1 = 70 * K, X2 = 0.47 * w - 24 * K, YT = cardB + 46 * K, YB = h - 40 * K, YM = (YT + YB) / 2, XM = (X1 + X2) / 2;
  el('rect', { x: X1 - 50 * K, y: YT - 34 * K, width: X2 - X1 + 92 * K, height: YB - YT + 66 * K, rx: 12, fill: 'url(#board)', stroke: '#c9bba0' });
  const eh = Math.min(0.55 * (YB - YT), 110 * K), rw = Math.min(0.5 * (X2 - X1), 90 * K), cg = 12 * K, ch = 40 * K;
  wire(el, [[X1, YM - 30 * K], [X1, YT], [XM - rw / 2, YT]], K);
  wire(el, [[XM + rw / 2, YT], [X2, YT], [X2, YM - eh / 2]], K);
  wire(el, [[X2, YM + eh / 2], [X2, YB], [XM + cg / 2, YB]], K);
  wire(el, [[XM - cg / 2, YB], [X1, YB], [X1, YM + 30 * K]], K);
  generator(el, X1, YM, 30 * K, K);
  resistor(el, XM, YT, rw, K);
  inductor(el, X2, YM, eh, 15 * K, 9, K, true);
  for (const s of [-1, 1]) el('rect', { x: XM + s * cg / 2 - (s < 0 ? 6 * K : 0), y: YB - ch / 2, width: 6 * K, height: ch, rx: 1.5, fill: 'url(#plateV)', stroke: '#4d5864', 'stroke-width': 1.2 });
  const lab = (x, y, html, anchor = 'middle') => { const t = el('text', { x, y, 'font-size': 15 * q, fill: '#1a1a1a', 'text-anchor': anchor }); t.innerHTML = html; return halo(t, 3); };
  const I = s => `<tspan font-family="${SERIF}" font-style="italic" font-size="1.15em">${s}</tspan>`;
  lab(XM, YT - 16 * K, I('R'));
  lab(X1 + 36 * K, YM + 6, `${I('ℰ')}<tspan baseline-shift="sub" font-size="0.7em" font-family="${SERIF}" font-style="italic">m</tspan> = 10.0 V`, 'start');
  S = { el, set: k.set, K, q, w, h, svg: $('scene') };
  S.XL = lab(X2 - 26 * K, YM - 0.22 * eh, '', 'end');
  S.XC = lab(XM, YB - ch / 2 - 10 * K, '');
  S.XLh = I('X') + '<tspan baseline-shift="sub" font-size="0.7em" font-family="' + SERIF + '" font-style="italic">L</tspan>';
  S.XCh = I('X') + '<tspan baseline-shift="sub" font-size="0.7em" font-family="' + SERIF + '" font-style="italic">C</tspan>';
  // 위상자
  const R = Math.min(0.4 * h, (w - X2 - 70 * K) / 2.15), PX = (X2 + 50 * K + w) / 2, PY = h / 2 + 6 * K;
  Object.assign(S, { R, PX, PY });
  el('circle', { cx: PX, cy: PY, r: 0.9 * R, fill: '#ffffff', stroke: '#d6dbe0', 'stroke-dasharray': '3 5' });
  el('line', { x1: PX - R, y1: PY, x2: PX + R, y2: PY, stroke: '#b0b0b0', 'stroke-width': 1 });
  el('line', { x1: PX, y1: PY + R, x2: PX, y2: PY - R, stroke: '#b0b0b0', 'stroke-width': 1 });
  S.dash = el('line', { stroke: '#1a1a1a', 'stroke-width': 1.6, 'stroke-dasharray': '5 4' });
  S.arc = el('path', { fill: 'none', stroke: RED, 'stroke-width': 2 });
  const A = (c, bw) => bigArrow(k, c, { bw: bw * K, hl: 15 * K, hw: (bw + 10) * K });
  S.P = { VL: A(BFLD, 6), VC: A(EFLD, 6), VR: A(VOLT, 9), I: A(CUR, 4), E: A('#000000', 6) };
  const L = (c, html) => { const t = halo(sym(el, html, { 'font-size': 19 * q, fill: c })); return t; };
  S.LB = { E: L('#000000', `ℰ<tspan baseline-shift="sub" font-size="0.68em">m</tspan>`), VR: L(VOLT, sub('V', 'R')), I: L(CUR, 'I'), VL: L(BFLD, sub('V', 'L')), VC: L(EFLD, sub('V', 'C')), phi: L(RED, 'ϕ') };
  S.LB.E.setAttribute('font-style', 'normal'); S.LB.E.setAttribute('font-weight', 400);
  draw();
});
stage($('graphs'), k => {
  const P = plotFrame(k, { x: 0, y: 0, w: k.w, h: k.h, xr: [0, WMAX], yr: [0, IAX], xname: `${it('ω')}<tspan baseline-shift="sub" font-size="0.7em" font-style="italic">d</tspan> (rad/s)`, yname: `${it('I')} (A)`, color: CUR, grid: true });
  G = { k, P, w0: k.el('line', { stroke: '#1a1a1a', 'stroke-width': 1.4, 'stroke-dasharray': '5 4' }, P.g),
    curve: k.el('polyline', { fill: 'none', stroke: CUR, 'stroke-width': 2.8, 'stroke-linejoin': 'round' }, P.g),
    w0l: halo(k.el('text', { 'font-size': 17, 'text-anchor': 'middle' })),
    guide: k.el('line', { stroke: RED, 'stroke-width': 1.2, 'stroke-dasharray': '3 4' }, P.g) };
  P.frame();
  G.w0l.innerHTML = `${it('ω')} = 1/√<tspan font-style="italic" font-family="${SERIF}">LC</tspan>`;
  G.dot = k.el('circle', { r: 8, fill: RED, stroke: '#ffffff', 'stroke-width': 2.5 });
  dragG(G.dot, x => setSlider($('wd'), P.vx(x)));
  draw();
});

function draw() {
  const p = par(), r = rlc(EM, p.R, p.L, p.C, p.wd), w0 = omegaLC(p.L, p.C);
  if (S) {
    const { set, K, R, PX, PY } = S;
    S.XL.innerHTML = `${S.XLh} = ${numText(r.XL)} Ω`;
    S.XC.innerHTML = `${S.XCh} = ${numText(r.XC)} Ω`;
    const sc = 0.9 * R / Math.max(EM, r.VL, r.VC, r.VR), u = a => [Math.cos(a), -Math.sin(a)];
    const tip = (a, len) => [PX + len * u(a)[0], PY + len * u(a)[1]];
    const T = { VR: [THI, r.VR * sc], VL: [THI + Math.PI / 2, r.VL * sc], VC: [THI - Math.PI / 2, r.VC * sc], E: [THI + r.phi, EM * sc], I: [THI, 0.9 * R * r.I / IAX] };
    for (const key in T) { const [a, l] = T[key]; S.P[key].set(PX, PY, ...tip(a, l)); }
    const tR = tip(...T.VR), tE = tip(...T.E);
    set(S.dash, { x1: tR[0], y1: tR[1], x2: tE[0], y2: tE[1] });
    // φ 호(I에서 ℰ_m까지)
    const ra = Math.min(0.3 * R, 0.6 * EM * sc), a0 = THI, a1 = THI + r.phi;
    S.arc.setAttribute('d', `M${PX + ra * Math.cos(a0)},${PY - ra * Math.sin(a0)} A${ra},${ra} 0 0 ${r.phi > 0 ? 0 : 1} ${PX + ra * Math.cos(a1)},${PY - ra * Math.sin(a1)}`);
    const small = Math.abs(r.phi) < 0.06;
    S.arc.style.display = S.LB.phi.style.display = small ? 'none' : '';
    for (const key of ['VL', 'VC']) S.LB[key].style.display = T[key][1] < 6 ? 'none' : '';
    const am = (a0 + a1) / 2, scr = a => -a;   // 화면 각(y 아래가 양)
    placeLabels([
      { t: S.LB.E, x: tE[0], y: tE[1], ang: scr(T.E[0]), d: 10 * K },
      { t: S.LB.VL, ...xy(tip(...T.VL)), ang: scr(T.VL[0]), d: 8 * K },
      { t: S.LB.VC, ...xy(tip(...T.VC)), ang: scr(T.VC[0]), d: 8 * K },
      { t: S.LB.VR, x: tR[0], y: tR[1], ang: scr(T.VR[0]) - (r.phi >= 0 ? -1 : 1) * Math.PI / 3, d: 8 * K },
      { t: S.LB.I, ...xy(tip(...T.I)), ang: scr(T.I[0]) + (r.phi >= 0 ? 1 : -1) * Math.PI / 2, d: 8 * K },
      { t: S.LB.phi, x: PX + ra * Math.cos(am), y: PY - ra * Math.sin(am), ang: scr(am), d: 6 * K },
    ], [cardBox(S.svg)]);
  }
  if (G) {
    const { P } = G, pts = [];
    for (let i = 0; i <= 600; i++) { const wd = Math.max(1, WMAX * i / 600); pts.push(`${P.gx(wd).toFixed(1)},${P.gy(Math.min(1.2 * IAX, rlc(EM, p.R, p.L, p.C, wd).I)).toFixed(1)}`); }
    G.curve.setAttribute('points', pts.join(' '));
    G.k.set(G.w0, { x1: P.gx(w0), x2: P.gx(w0), y1: P.T, y2: P.B });
    G.k.set(G.w0l, { x: clamp(P.gx(w0), P.L + 110, P.R - 50), y: P.T - 8 });
    G.k.set(G.dot, { cx: P.gx(p.wd), cy: P.gy(r.I) });
    G.k.set(G.guide, { x1: P.L, x2: P.gx(p.wd), y1: P.gy(r.I), y2: P.gy(r.I) });
  }
  const deg = Math.abs(r.phi) < 1e-9 ? 0 : r.phi * 180 / Math.PI;
  $('Zval').innerHTML = tex(`Z = \\sqrt{R^2 + (X_L - X_C)^2} = ${num(r.Z)}\\ \\Omega`);
  $('Ival').innerHTML = tex(`\\textcolor{#840025}{I = \\mathcal{E}_m/Z = ${num(r.I)}\\ \\mathrm{A}}`);
  $('phval').innerHTML = tex(`\\phi = {${num(deg)}}^\\circ`);
  $('wval').innerHTML = tex(`${p.wd}\\ \\mathrm{rad/s}`);
  $('Rval').innerHTML = tex(`${p.R}\\ \\Omega`);
  $('Lval').innerHTML = tex(`${+$('L').value}\\ \\mathrm{mH}`);
  $('Cval').innerHTML = tex(`${(+$('C').value).toFixed(1)}\\ \\mu\\mathrm{F}`);
}
for (const id of ['wd', 'R', 'L', 'C']) $(id).addEventListener('input', draw);
draw();
