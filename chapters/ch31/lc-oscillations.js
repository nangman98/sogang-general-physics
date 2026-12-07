// 31장 "LC 진동" 시뮬레이션(공용 틀 core/simshell.js). 전하 Q = 100 μC로 충전한 축전기를 t = 0에 인덕터(와 저항)에 이은 회로다.
// 왼쪽 장면은 왼쪽 도선의 인덕터 L(속의 자기장 화살표와 둘레 자기장선), 오른쪽 도선의 평행판 축전기 C(판의 전하와 판 사이 전기장선),
// 아래 도선의 저항 R(0보다 클 때만), 위 도선 위의 전류 i 화살표, 오른쪽 끝의 전기 에너지 U_E와 자기 에너지 U_B 막대(점선은 처음 에너지 Q²/2C)다.
// 오른쪽은 같은 시간축의 q-t, i-t 그래프(q-t 칸의 점선은 진폭 ±Qe^(−Rt/2L)/cos φ)이고 창 폭(약 세 주기)을 다 쓰면 다음 창으로 넘긴다. 진동은 멈추지 않고 이어진다.
// q는 위 판의 전하, i = dq/dt는 위 도선에서 오른쪽(위 판 쪽)으로 흐를 때 양이다. 계산은 ac.js의 lcState(31.1.4, 31.1.12, 31.2.4–31.2.5)다.
// L, C, R을 바꾸면 t = 0부터 다시 한다. 실제 주기가 수 ms라 배속은 1/10000×–1/300×이다.
import { lcState, omegaLC, omegaDamped } from './ac.js';
import { tex } from '../../core/simkit.js';
import { stage, clock, bigArrow, span } from '../../core/simshell.js';
import { paints, wire, inductor, capacitorPlates, resistor, sym, sub, halo, num, numText, scope, niceUp, clamp, EFLD, BFLD, CUR, it } from './scenery.js';

const Q = 100e-6;
const $ = id => document.getElementById(id);
const par = () => ({ L: +$('L').value * 1e-3, C: +$('C').value * 1e-6, R: +$('R').value });
let t = 0, S = null, G = null;

function period(p) { const w = p.R > 0 ? omegaDamped(p.L, p.C, p.R) : omegaLC(p.L, p.C); return 2 * Math.PI / w; }
const winOf = p => niceUp(3 * period(p) * 1e3) / 1e3;

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h / 330, w / 560), 0.85, 1.6), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  // 회로판은 읽기 카드(왼쪽 위) 아래에서 시작하고 오른쪽 끝에 에너지 막대 둘과 그 값을 둔다.
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;
  const BX = w - 140 * K, X1 = 0.05 * w + 110 * K, X2 = BX - 110 * K, YT = cardB + 56 * K, YB = h - 50 * K, YM = (YT + YB) / 2;
  el('rect', { x: X1 - 60 * K, y: YT - 44 * K, width: X2 - X1 + 120 * K, height: YB - YT + 80 * K, rx: 12, fill: 'url(#board)', stroke: '#c9bba0' });
  const lenL = Math.min(0.5 * (YB - YT), 150 * K), rL = 17 * K, cw = 74 * K, gap = Math.min(54 * K, 0.3 * (YB - YT));
  const cap = { y1: YM - gap / 2 - 6 * K, y2: YM + gap / 2 + 6 * K };
  wire(el, [[X1, YM - lenL / 2], [X1, YT], [X2, YT], [X2, cap.y1]], K);
  wire(el, [[X2, cap.y2], [X2, YB], [X1, YB], [X1, YM + lenL / 2]], K);
  S = { el, set: k.set, K, q, w, h, X1, X2, YT, YB, YM, lenL, rL, cw, gap, BX };
  // 인덕터와 자기장(선 셋, 속 화살표)
  S.bl = el('g');
  for (let j = 0; j < 3; j++) el('ellipse', { cx: X1, cy: YM, rx: rL + (14 + 16 * j) * K, ry: lenL / 2 + (12 + 12 * j) * K, fill: 'none', stroke: BFLD, 'stroke-width': 2.2, 'stroke-dasharray': j ? '7 5' : '' }, S.bl);
  inductor(el, X1, YM, lenL, rL, 11, K, true);
  S.Barrow = bigArrow(k, BFLD, { bw: 7 * K, hl: 14 * K, hw: 18 * K });
  S.Bl = halo(sym(el, 'B', { 'font-size': 19 * q, fill: BFLD, 'text-anchor': 'middle' }));
  sym(el, 'L', { x: X1 - rL - 62 * K, y: YM + 7, 'font-size': 21 * q, fill: '#1a1a1a', 'text-anchor': 'middle' });
  // 축전기와 전기장선, 판의 전하
  S.ef = el('g');
  capacitorPlates(el, X2, YM, cw, gap, K);
  S.qs = el('g');
  sym(el, 'C', { x: X2 + cw / 2 + 18 * K, y: YM + 7, 'font-size': 21 * q, fill: '#1a1a1a' });
  // 저항(R > 0일 때만)
  S.res = el('g');
  resistor(el, (X1 + X2) / 2, YB, 76 * K, K, false, S.res);
  sym(el, 'R', { x: (X1 + X2) / 2, y: YB + 30 * K, 'font-size': 19 * q, fill: '#1a1a1a', 'text-anchor': 'middle' }, S.res);
  // 전류 화살표(위 도선 위)
  S.Iarrow = bigArrow(k, CUR, { bw: 7 * K, hl: 15 * K, hw: 19 * K });
  S.Il = halo(sym(el, 'i', { 'font-size': 21 * q, fill: CUR, 'text-anchor': 'middle' }));
  // 에너지 막대
  // 막대 아래에 이름, 그 아래에 값(mJ). 막대 사이 간격은 값 글자 폭에 맞춘다.
  const bw = 30 * K, pitch = 74 * K, bTop = 26 * K, bBot = h - 66 * q;
  el('text', { x: BX + pitch / 2 + bw / 2, y: bTop - 9 * K, 'text-anchor': 'middle', 'font-size': 15 * q, fill: '#1a1a1a' }).innerHTML = `${it('U')} (mJ)`;
  el('line', { x1: BX - 10 * K, y1: bBot, x2: BX + pitch + bw + 10 * K, y2: bBot, stroke: '#1a1a1a', 'stroke-width': 1.5 });
  S.bars = {}; S.bval = {};
  [['UE', EFLD, 'E'], ['UB', BFLD, 'B']].forEach(([key, c, s], i) => {
    const x = BX + i * pitch;
    el('rect', { x, y: bTop, width: bw, height: bBot - bTop, fill: '#ffffff', stroke: '#c8c8c8' });
    S.bars[key] = el('rect', { x, width: bw, fill: c, stroke: '#1a1a1a', 'stroke-width': 1.2 });
    sym(el, sub('U', s), { x: x + bw / 2, y: bBot + 21 * q, 'font-size': 18 * q, fill: '#1a1a1a', 'text-anchor': 'middle' });
    S.bval[key] = el('text', { x: x + bw / 2, y: bBot + 50 * q, 'font-size': 14 * q, fill: '#1a1a1a', 'text-anchor': 'middle', 'font-variant-numeric': 'tabular-nums' });
  });
  S.bTop = bTop; S.bBot = bBot; S.bw = bw;
  S.tot = el('line', { x1: BX - 8 * K, x2: BX + pitch + bw + 8 * K, stroke: '#1a1a1a', 'stroke-width': 1.5, 'stroke-dasharray': '5 4' });
  draw();
});
stage($('graphs'), k => {
  G = scope(k, { x: 0, y: 0, w: k.w, h: k.h, panels: [
    { key: 'q', series: [{ key: 'q', color: EFLD, name: `${it('q')} (μC)` },
      { key: 'e+', color: EFLD, name: '', width: 1.4, dash: '6 5', dot: false }, { key: 'e-', color: EFLD, name: '', width: 1.4, dash: '6 5', dot: false }] },
    { key: 'i', series: [{ key: 'i', color: CUR, name: `${it('i')} (A)` }] },
  ] });
  ranges(); draw();
});

function ranges() {
  if (!G) return;
  const p = par(), im = omegaLC(p.L, p.C) * Q;
  G.range('q', -100, 100);
  G.range('i', ...span(-im, im, 0.01));
  G.window(winOf(p), 0);
}

function draw() {
  if (!S || !G) return;
  const p = par(), s = lcState(p.L, p.C, p.R, Q, t), { el, set, K, q, X1, X2, YT, YM, lenL, cw, gap } = S;
  const im = omegaLC(p.L, p.C) * Q, fi = s.i / im, fq = s.q / Q;
  // 인덕터 자기장. 세기는 |i|에 비례(선의 진하기와 속 화살표 길이)
  S.bl.setAttribute('opacity', (0.12 + 0.88 * Math.abs(fi)).toFixed(2));
  const aL = 0.85 * lenL * fi;
  S.Barrow.set(X1, YM + aL / 2, X1, YM - aL / 2);
  set(S.Bl, { x: X1 + S.rL + 14 * K, y: YM - Math.sign(fi || 1) * lenL * 0.3 + 7 });
  S.Bl.style.display = Math.abs(fi) < 0.05 ? 'none' : '';
  // 판의 전하(판마다 최대 7개)와 전기장선(최대 6개). 위 판이 q
  S.qs.replaceChildren(); S.ef.replaceChildren();
  const n = Math.round(7 * Math.abs(fq)), m = Math.round(6 * Math.abs(fq)), rq = 5.5 * q;
  for (const [yy, sg] of [[YM - gap / 2 - 6 * K - rq - 2, Math.sign(fq)], [YM + gap / 2 + 6 * K + rq + 2, -Math.sign(fq)]]) {
    for (let j = 0; j < n; j++) {
      const xx = X2 - cw / 2 + cw * (j + 0.5) / 7 + (7 - n) * cw / 14;
      el('circle', { cx: xx, cy: yy, r: rq, fill: sg > 0 ? 'url(#qpos)' : 'url(#qneg)', stroke: '#1a1a1a', 'stroke-width': 0.9 }, S.qs);
      el('path', { d: sg > 0 ? `M${xx - 3 * q},${yy} h${6 * q} M${xx},${yy - 3 * q} v${6 * q}` : `M${xx - 3 * q},${yy} h${6 * q}`, stroke: '#1a1a1a', 'stroke-width': 1.3 }, S.qs);
    }
  }
  for (let j = 0; j < m; j++) {
    const xx = X2 - cw / 2 + cw * (j + 0.5) / m, down = fq > 0, y1 = YM - gap / 2 + 2, y2 = YM + gap / 2 - 2 , dir = down ? 1 : -1;
    el('line', { x1: xx, y1, x2: xx, y2, stroke: EFLD, 'stroke-width': 2 }, S.ef);
    el('path', { d: `M${xx},${YM + dir * 7 * K} l${-4 * K},${-dir * 8 * K} h${8 * K} z`, fill: EFLD }, S.ef);
  }
  // 저항
  S.res.style.display = p.R > 0 ? '' : 'none';
  // 전류 화살표. 위 도선 위쪽에 가운데를 두고 길이는 |i|/ωQ에 비례
  const xm = (X1 + X2) / 2, ay = YT - 22 * K, al = 0.42 * (X2 - X1) * fi;
  S.Iarrow.set(xm - al / 2, ay, xm + al / 2, ay);
  set(S.Il, { x: xm + al / 2 + Math.sign(al || 1) * 18 * K, y: ay + 7 });
  S.Il.style.display = Math.abs(al) < 6 ? 'none' : '';
  // 에너지 막대. 처음 에너지 U = Q²/2C가 막대 높이의 90 %
  const U0 = Q * Q / (2 * p.C), Hb = 0.9 * (S.bBot - S.bTop);
  for (const key of ['UE', 'UB']) { const hh = Hb * s[key] / U0; set(S.bars[key], { y: S.bBot - hh, height: Math.max(0, hh) }); S.bval[key].textContent = numText(s[key] < 1e-9 * U0 ? 0 : s[key] * 1e3); }
  set(S.tot, { y1: S.bBot - Hb, y2: S.bBot - Hb });
  G.draw((key, u) => { const r = lcState(p.L, p.C, p.R, Q, u); return key === 'q' ? r.q * 1e6 : key === 'i' ? r.i : (key === 'e+' ? 1e6 : -1e6) * r.env; }, t);
  // 읽기
  const w0 = omegaLC(p.L, p.C), wp = omegaDamped(p.L, p.C, p.R);
  $('wval').innerHTML = tex(`\\textcolor{#840025}{\\omega = ${num(w0)}\\ \\mathrm{rad/s}}`);
  $('Tval').innerHTML = tex(p.R > 0 ? `T = 2\\pi/\\omega' = ${num(2 * Math.PI / wp * 1e3)}\\ \\mathrm{ms}` : `T = 2\\pi/\\omega = ${num(2 * Math.PI / w0 * 1e3)}\\ \\mathrm{ms}`);
  $('tval').innerHTML = tex(`t = ${num(t * 1e3)}\\ \\mathrm{ms}`);
  $('Lval').innerHTML = tex(`${+$('L').value}\\ \\mathrm{mH}`);
  $('Cval').innerHTML = tex(`${(+$('C').value).toFixed(1)}\\ \\mu\\mathrm{F}`);
  $('Rval').innerHTML = tex(`${+$('R').value}\\ \\Omega`);
}

clock({
  step(dt) { t += dt; draw(); return true; },
  reset() { t = 0; ranges(); draw(); },
});
for (const id of ['L', 'C', 'R']) $(id).addEventListener('input', () => { t = 0; ranges(); draw(); });
draw();
