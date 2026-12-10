// 41장 "점유 확률" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "온도를 올려도 E_F에서 kT 남짓 떨어진 전자만 들뜨고 깊은 전자는 그대로다. 그렇게 생긴 점유 비율이 P(E) (41.1.6)이다."
// 구리(E_F = 7.0 eV)의 E_F 둘레 6.4–7.6 eV에 0.04 eV 간격 준위 31개를 두고 준위마다 자리 6개(같은 에너지 상태)를 둔다.
// 전자 93개는 0 K처럼 E_F 아래를 모두 채우고 E_F 준위의 절반을 채운 채로 시작한다. 재생하면 몬테카를로 규칙(solids.js mcTry)대로
// 전자 하나와 빈자리 하나를 무작위로 골라, 에너지가 내려가거나 같으면 늘 옮기고 ΔE만큼 오르면 확률 e^{−ΔE/kT}로만 옮긴다.
// 오른 에너지는 격자(구리 이온의 떨림)에서 받고 내린 에너지는 격자에 준다. 빈자리로만 옮기므로 한 자리에 전자는 하나다(파울리 배타 원리).
// 위 그래프의 점은 준위마다 찬 자리 비율을 온도를 바꾼 뒤 1 s부터 시간 평균한 값이고, 식 (41.1.6) 곡선(진한 빨강)을 기준선으로 겹친다.
// "기록"은 연속 기록이다. 켜 두면 평균을 1 s 넘게 모은 뒤 1 s마다 지금 온도의 평균 점을 남기고(다른 온도는 속 빈 회색 점)
// 아래 그래프에 (T, E_F 위 전자 수 평균)을 찍는다. 같은 온도의 점은 새 평균으로 바꾼다.
// 아래 그래프의 점선은 교재 식으로 기대하는 값 Σ 6·P(E_i) (E_i > E_F)이고 kT에 거의 비례한다. 온도계 손잡이를 끌어도 T가 바뀐다.
// T의 범위 0–1350 K는 구리가 고체인 온도(녹는점 1358 K)다.
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { occupancy, K_B, ladder, groundState, mcTry, levelCounts, excitedNow, excitedExpected, slotLevel, rng } from './solids.js';
import { dragger, setSlider, plotFrame, sub, halo, sym, clamp, it, texNum } from './scenery.js';

const LD = ladder({ EF: 7.0, dE: 0.04, half: 15, g: 6 }), EF = LD.EF, E0 = 6.4, E1 = 7.6, TMAX = 1350;
const RATE = 4000, BURN = 1, YMAX2 = 14;   // 1초(화면 시간 × 배속)에 옮기기 시도 수, 평균에서 버리는 처음 시간(s), 아래 그래프 세로축 끝
const ORANGE = COLOR.b, BLUE = COLOR.a, RED = COLOR.c, INK = COLOR.ink;
const $ = id => document.getElementById(id);
const T = () => Number($('T').value);
const drag = dragger($('scene'));
const FE = '<tspan font-style="normal">F</tspan>';
let S = null, G = null, st, rand, pos, hops, carry, sum, sumN, tAvg, since, rec = [], time = 0;

function fresh() {
  st = groundState(LD); rand = rng(41); hops = []; carry = 0; time = 0;
  pos = null; restartAvg();
}
function restartAvg() { sum = new Array(LD.E.length).fill(0); sumN = 0; tAvg = 0; since = 0; }
// 평균 낸 점유 비율과 E_F 위 전자 수. 평균 시간이 없으면 지금 값.
const avgOcc = () => (tAvg > 0 ? sum.map(v => v / (tAvg * LD.g)) : levelCounts(st, LD).map(v => v / LD.g));
const avgN = () => (tAvg > 0 ? sumN / tAvg : excitedNow(st, LD));
fresh();
// 장면을 짓기 전에 읽기 칸을 가장 긴 글로 채워 그 크기를 잰다.
$('ktval').innerHTML = tex('kT = 0.0000\\ \\mathrm{eV}');
$('nval').innerHTML = `${tex('E_{\\text{F}}')}보다 위 전자 00개, 평균 00.0개`;

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.8 * w) / 300, 0.8, 1.6), q = Math.sqrt(K);
  el('defs').innerHTML = `
    <linearGradient id="bg41o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="cu41o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9a77a"/><stop offset="0.45" stop-color="#c8743f"/><stop offset="1" stop-color="#8f4a22"/></linearGradient>
    <linearGradient id="cutop41o" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3c3a0"/><stop offset="1" stop-color="#d48a58"/></linearGradient>
    <linearGradient id="glass41o" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dfe6ec"/><stop offset="0.4" stop-color="#ffffff"/><stop offset="1" stop-color="#c9d2da"/></linearGradient>
    <linearGradient id="liq41o" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b3261e"/><stop offset="0.5" stop-color="#e4574b"/><stop offset="1" stop-color="#a01f18"/></linearGradient>
    <radialGradient id="ion41o" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#fbe3cf"/><stop offset="1" stop-color="#a65a2a"/></radialGradient>
    <radialGradient id="el41o" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#dff1fb"/><stop offset="1" stop-color="#56B4E9"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg41o)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight, cardR = card.offsetLeft + card.offsetWidth;
  // 준위 사다리(오른쪽). 준위마다 자리 6칸.
  const top = 34 * q, bot = h - 24 * q, nL = LD.E.length, row = (bot - top) / (nL - 1), cell = clamp(row * 0.92, 7, 22), Wl = LD.g * cell;
  const xr = w - 70 * q, xl = xr - Wl, xa = xl - 16 * q;
  const ey = v => bot - (bot - top) * (v - E0) / (E1 - E0);
  el('line', { x1: xa, y1: bot + 8, x2: xa, y2: top - 14 * q, stroke: INK, 'stroke-width': 1.5 });
  for (let v = E0; v <= E1 + 1e-9; v += 0.2) {
    el('line', { x1: xa - 6, y1: ey(v), x2: xa, y2: ey(v), stroke: INK, 'stroke-width': 1.5 });
    el('text', { x: xa - 10, y: ey(v) + 5 * q, 'text-anchor': 'end', 'font-size': 13 * q, fill: '#444444' }).textContent = v.toFixed(1);
  }
  el('text', { x: xa - 8 * q, y: top - 18 * q, 'text-anchor': 'end', 'font-size': 15 * q }).innerHTML = `${it('E')} (eV)`;
  const slotXY = s => [xl + (s % LD.g + 0.5) * cell, ey(LD.E[slotLevel(LD, s)])];
  for (let i = 0; i < nL; i++) {
    const y = ey(LD.E[i]);
    el('rect', { x: xl, y: y - cell * 0.42, width: Wl, height: cell * 0.84, rx: 2, fill: '#ffffff', stroke: '#9aa3ad', 'stroke-width': 0.8 });
    for (let j = 1; j < LD.g; j++) el('line', { x1: xl + j * cell, x2: xl + j * cell, y1: y - cell * 0.42, y2: y + cell * 0.42, stroke: '#d5dae0', 'stroke-width': 0.8 });
  }
  // E_F 점선과 이름
  const yF = ey(EF);
  el('line', { x1: xa, y1: yF, x2: xr + 14 * q, y2: yF, stroke: '#555555', 'stroke-width': 1.4, 'stroke-dasharray': '6 4' });
  halo(sym(el, sub('E', FE), { x: xr + 18 * q, y: yF + 6 * q, 'font-size': 19 * q, fill: INK }));
  // kT 괄호(E_F에서 위로 kT)
  const xb = xr + 14 * q;
  const br = el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.6 });
  const brLab = halo(el('text', { x: xb + 8 * q, 'font-size': 17 * q, 'font-family': 'Times New Roman, serif', 'font-style': 'italic' }));
  brLab.textContent = 'kT';
  const hopG = el('g'), elG = el('g');
  const dots = Array.from({ length: LD.N }, () => el('circle', { r: cell * 0.36, fill: 'url(#el41o)', stroke: '#000000', 'stroke-width': 0.9 }, elG));

  // 구리 덩어리(앞면과 윗면), 앞면의 격자 이온, 꽂은 온도계
  const bw = clamp(xa - 80 * q - 30, 110, 260), bh = clamp(0.34 * h, 90, 210), bx = 24, by = h - 18 - bh, d = 16 * q;
  el('path', { d: `M${bx},${by} L${bx + d},${by - d} L${bx + bw + d},${by - d} L${bx + bw},${by} Z`, fill: 'url(#cutop41o)', stroke: '#6b3415', 'stroke-width': 1.2 });
  el('path', { d: `M${bx + bw},${by} L${bx + bw + d},${by - d} L${bx + bw + d},${by + bh - d} L${bx + bw},${by + bh} Z`, fill: '#7a3d1b', stroke: '#6b3415', 'stroke-width': 1.2 });
  el('rect', { x: bx, y: by, width: bw, height: bh, fill: 'url(#cu41o)', stroke: '#6b3415', 'stroke-width': 1.2 });
  const ions = [], ig = el('g'), sp = clamp(bh / 6, 16, 30), nx = Math.floor((bw - 10) / sp), ny = Math.floor((bh - 34 * q) / sp);
  for (let a = 0; a < nx; a++) for (let b = 0; b < ny; b++) {
    const cx = bx + (bw - (nx - 1) * sp) / 2 + a * sp, cy = by + 10 + sp / 2 + b * sp;
    ions.push({ cx, cy, c: el('circle', { cx, cy, r: sp * 0.27, fill: 'url(#ion41o)', stroke: '#5a2a0c', 'stroke-width': 0.8 }, ig), ph: Math.random() * 6.28, f: 5 + 3 * Math.random() });
  }
  const cuLab = halo(el('text', { x: bx + bw / 2, y: by + bh - 10 * q, 'text-anchor': 'middle', 'font-size': 15 * q, 'font-weight': 700, fill: '#3a1a08' }), 3);
  cuLab.setAttribute('stroke', '#f1c6a6'); cuLab.textContent = '구리 (copper)';
  const tx = bx + bw + d + 26 * q, tw = 12 * q, bulb = 11 * q, ty0 = by + 0.3 * bh, ty1 = (cardR > tx - 60 * q ? cardB : 0) + 40 * q;
  const tTop = ty1, tBot = by - d - 10;
  const tyOf = v => tBot - (tBot - tTop) * v / TMAX;
  el('path', { d: `M${tx},${ty0} Q${tx - 10 * q},${by + 0.5 * bh} ${bx + bw},${by + 0.55 * bh}`, fill: 'none', stroke: '#4b5259', 'stroke-width': 2 });
  el('rect', { x: tx - tw / 2, y: ty1 - 12 * q, width: tw, height: ty0 - ty1 + 12 * q, rx: tw / 2, fill: 'url(#glass41o)', stroke: '#6b7480', 'stroke-width': 1.2 });
  el('circle', { cx: tx, cy: ty0, r: bulb, fill: 'url(#liq41o)', stroke: '#6b1510', 'stroke-width': 1.2 });
  const liq = el('rect', { x: tx - tw / 2 + 3, width: tw - 6, fill: 'url(#liq41o)' });
  for (let v = 0; v <= TMAX; v += 250) {
    const y = tyOf(v), major = v % 500 === 0;
    el('line', { x1: tx + tw / 2, y1: y, x2: tx + tw / 2 + (major ? 9 : 5) * q, y2: y, stroke: INK, 'stroke-width': 1.2 });
    if (major) el('text', { x: tx + tw / 2 + 13 * q, y: y + 5 * q, 'font-size': 13 * q, fill: '#444444' }).textContent = String(v);
  }
  el('text', { x: tx, y: ty1 - 20 * q, 'text-anchor': 'middle', 'font-size': 15 * q }).innerHTML = `${it('T')} (K)`;
  const tGrip = el('circle', { cx: tx, r: 8 * q, fill: '#ffffff', stroke: INK, 'stroke-width': 2.5, style: 'cursor: ns-resize' });
  drag(tGrip, (X, Y) => setSlider($('T'), TMAX * (tBot - Y) / (tBot - tTop)));
  S = { el, q, ey, xb, xr, cell, slotXY, br, brLab, hopG, dots, ions, sp, liq, tGrip, tyOf, ty0, yF };
  pos = null;
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.3), h1 = Math.round(0.56 * h);
  const P = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [E0, E1], yr: [0, 1.05], K: Kg, xticks: [6.4, 6.6, 6.8, 7, 7.2, 7.4, 7.6], yticks: [0, 0.5, 1],
    xfmt: v => v.toFixed(1), yfmt: v => (v === 0.5 ? '0.5' : String(v)), xname: `${it('E')} (eV)`, yname: '찬 자리 비율' });
  for (const v of [0.5, 1]) el('line', { x1: P.L, x2: P.R, y1: P.gy(v), y2: P.gy(v), stroke: COLOR.grid }, P.g);
  el('line', { x1: P.gx(EF), x2: P.gx(EF), y1: P.T, y2: P.B, stroke: '#555555', 'stroke-width': 1.3, 'stroke-dasharray': '6 4' }, P.g);
  const old = el('g', {}, P.g), curve = el('polyline', { fill: 'none', stroke: RED, 'stroke-width': 3, 'stroke-linejoin': 'round' }, P.g), live = el('g', {}, P.g);
  P.frame();
  halo(sym(el, sub('E', FE), { x: P.gx(EF) + 6, y: P.B - 10 * Kg, 'font-size': 17 * Kg, fill: INK }));
  // 범례(위 칸 오른쪽 위)
  const lg = el('g');
  const Q = plotFrame(k, { x: 0, y: h1 + 6, w, h: h - h1 - 6, xr: [0, TMAX], yr: [0, YMAX2], K: Kg, xticks: [0, 250, 500, 750, 1000, 1250], yticks: [0, 4, 8, 12],
    xname: `${it('T')} (K)`, yname: `${sub(it('E'), FE)}보다 위 전자 수` });
  const ref2 = el('polyline', { fill: 'none', stroke: BLUE, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }, Q.g);
  const pts2 = el('g', {}, Q.g), cur2 = el('circle', { r: 7, fill: 'none', stroke: ORANGE, 'stroke-width': 2.5 }, Q.g);
  Q.frame();
  const lg2 = el('g');
  G = { k, P, Q, old, curve, live, ref2, pts2, cur2, lg, lg2, Kg };
  legend();
  draw();
});

// 범례. 위 칸은 지금 평균, 기록, 식 곡선, 아래 칸은 지금, 기록, 기대값.
function legend() {
  const { k, P, Q, lg, lg2, Kg } = G, el = k.el, on = $('ref').checked;
  for (const [g, R, y, items] of [[lg, P.R, P.T - 0.65 * 16 * Kg - 5, [
    ['지금 평균', (x, y, p) => el('circle', { cx: x, cy: y, r: 4.5, fill: INK }, p)],
    ['기록', (x, y, p) => el('circle', { cx: x, cy: y, r: 4.5, fill: '#ffffff', stroke: '#8a8a8a', 'stroke-width': 1.5 }, p)],
    ...(on ? [['식 (41.1.6)', (x, y, p) => el('line', { x1: x - 11, x2: x + 11, y1: y, y2: y, stroke: RED, 'stroke-width': 3 }, p)]] : [])]],
  [lg2, Q.R, Q.T - 0.65 * 16 * Kg - 5, [
    ['지금', (x, y, p) => el('circle', { cx: x, cy: y, r: 5.5, fill: 'none', stroke: ORANGE, 'stroke-width': 2.5 }, p)],
    ['기록', (x, y, p) => el('circle', { cx: x, cy: y, r: 4.5, fill: INK }, p)],
    ...(on ? [['식으로 기대', (x, y, p) => el('line', { x1: x - 11, x2: x + 11, y1: y, y2: y, stroke: BLUE, 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }, p)]] : [])]]]) {
    g.replaceChildren();
    let x = R;
    for (const [txt, mark] of items.reverse()) {
      const t = el('text', { x, y: y + 5, 'text-anchor': 'end', 'font-size': 13 * Kg, fill: INK }, g); t.textContent = txt;
      x -= t.getBBox().width + 8; mark(x - 9, y, g); x -= 30;
    }
  }
}

function draw() {
  const t = T(), kT = K_B * t, occ = avgOcc(), nAvg = avgN(), nNow = excitedNow(st, LD);
  if (S) {
    const s = S, q = s.q;
    // 전자. 자리로 부드럽게 옮긴다.
    if (!pos) pos = Array.from({ length: LD.N }, (_, e) => s.slotXY(st.at[e]));
    for (let e = 0; e < LD.N; e++) { s.dots[e].setAttribute('cx', pos[e][0].toFixed(1)); s.dots[e].setAttribute('cy', pos[e][1].toFixed(1)); }
    // 최근에 옮긴 자취. 오르면 주황(격자에서 받음), 내리면 파랑(격자에 줌).
    s.hopG.replaceChildren();
    for (const hp of hops) {
      const [x1, y1] = s.slotXY(hp.from), [x2, y2] = s.slotXY(hp.to), a = Math.max(0, 1 - (time - hp.t) / 0.45);
      const mx = Math.max(x1, x2) + 18 * q + 0.15 * Math.abs(y2 - y1);
      s.el('path', { d: `M${x1.toFixed(1)},${y1.toFixed(1)} Q${mx.toFixed(1)},${((y1 + y2) / 2).toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`, fill: 'none',
        stroke: y2 < y1 ? ORANGE : BLUE, 'stroke-width': 1.8, 'stroke-opacity': a.toFixed(2) }, s.hopG);
    }
    const yk = s.ey(EF + kT), show = s.yF - yk >= 3;
    s.br.style.display = s.brLab.style.display = show ? '' : 'none';
    const xb = s.xr + 38 * q;
    s.br.setAttribute('d', `M${xb - 6 * q},${s.yF.toFixed(1)} H${xb} V${yk.toFixed(1)} H${xb - 6 * q}`);
    s.brLab.setAttribute('x', (xb + 5 * q).toFixed(1)); s.brLab.setAttribute('y', Math.min(s.yF - 22 * q, (s.yF + yk) / 2 + 6 * q).toFixed(1));
    // 격자 이온의 떨림. 진폭은 √T에 비례한다.
    const amp = 0.17 * s.sp * Math.sqrt(t / TMAX);
    for (const o of s.ions) {
      o.c.setAttribute('cx', (o.cx + amp * Math.sin(o.f * time + o.ph)).toFixed(1));
      o.c.setAttribute('cy', (o.cy + amp * Math.cos(1.3 * o.f * time + 2 * o.ph)).toFixed(1));
    }
    const yl = s.tyOf(t);
    s.liq.setAttribute('y', yl.toFixed(1)); s.liq.setAttribute('height', (s.ty0 - yl).toFixed(1));
    s.tGrip.setAttribute('cy', yl.toFixed(1));
  }
  if (G) {
    const { P, Q, k } = G, el = k.el, on = $('ref').checked;
    G.curve.style.display = on ? '' : 'none';
    const pts = [];
    for (let i = 0; i <= 300; i++) { const v = E0 + (E1 - E0) * i / 300; pts.push(`${P.gx(v).toFixed(1)},${P.gy(occupancy(v, EF, t)).toFixed(1)}`); }
    G.curve.setAttribute('points', pts.join(' '));
    G.old.replaceChildren();
    for (const r of rec) if (r.T !== t) r.occ.forEach((v, i) => el('circle', { cx: P.gx(LD.E[i]).toFixed(1), cy: P.gy(v).toFixed(1), r: 3.5, fill: '#ffffff', stroke: '#8a8a8a', 'stroke-width': 1.3 }, G.old));
    G.live.replaceChildren();
    occ.forEach((v, i) => el('circle', { cx: P.gx(LD.E[i]).toFixed(1), cy: P.gy(v).toFixed(1), r: 4.5, fill: INK }, G.live));
    G.ref2.style.display = on ? '' : 'none';
    const r2 = [];
    for (let i = 0; i <= 135; i++) { const T2 = 10 * i; r2.push(`${Q.gx(T2).toFixed(1)},${Q.gy(excitedExpected(LD, T2)).toFixed(1)}`); }
    G.ref2.setAttribute('points', r2.join(' '));
    G.pts2.replaceChildren();
    for (const r of rec) el('circle', { cx: Q.gx(r.T).toFixed(1), cy: Q.gy(r.n).toFixed(1), r: 5, fill: INK }, G.pts2);
    G.cur2.setAttribute('cx', Q.gx(t).toFixed(1)); G.cur2.setAttribute('cy', Q.gy(Math.min(nAvg, YMAX2)).toFixed(1));
  }
  $('ktval').innerHTML = tex(`kT = ${texNum(kT)}\\ \\mathrm{eV}`);
  $('nval').innerHTML = `${tex('E_{\\text{F}}')}보다 위 전자 ${tex(`${nNow}`)}개, 평균 ${tex(nAvg.toFixed(1))}개`;
  $('Tval').innerHTML = tex(`${t}\\ \\mathrm{K}`);
}

function step(dt) {
  time += dt;
  carry += RATE * dt;
  const n = Math.floor(carry); carry -= n;
  for (let i = 0; i < n; i++) { const m = mcTry(st, LD, T(), rand); if (m && m[1] !== m[2] && slotLevel(LD, m[1]) !== slotLevel(LD, m[2])) hops.push({ from: m[1], to: m[2], t: time }); }
  hops = hops.filter(hp => time - hp.t < 0.45).slice(-24);
  since += dt;
  if (since > BURN) {   // 온도를 바꾼 뒤 1 s가 지나면 평균에 더한다
    const c = levelCounts(st, LD);
    for (let i = 0; i < c.length; i++) sum[i] += c[i] * dt;
    sumN += excitedNow(st, LD) * dt; tAvg += dt;
  }
  if (S && pos) {
    const f = Math.min(1, 14 * dt / Math.max(0.25, Number($('speed').value)));
    for (let e = 0; e < LD.N; e++) { const [x, y] = S.slotXY(st.at[e]); pos[e][0] += (x - pos[e][0]) * f; pos[e][1] += (y - pos[e][1]) * f; }
  }
  draw();
  return true;
}

const ck = clock({ step, reset() { $('T').value = 1000; $('ref').checked = false; fresh(); rec = []; legend(); draw(); } });
$('T').addEventListener('input', () => { restartAvg(); draw(); });
$('ref').addEventListener('change', () => { legend(); draw(); });
// 기록을 켜 두면 1 s마다 지금 온도의 평균을 찍는다. 같은 온도의 점은 새 평균으로 바꾸고, 평균이 그대로면(멈춤) 건너뛴다.
autoRecord({ clock: ck, every: 1, ready: () => (tAvg < 1 ? '평균을 1 s 넘게 모은 뒤 기록' : ''), take() {
  const r = { T: T(), n: avgN(), occ: avgOcc() };
  if (rec.some(o => o.T === r.T && o.n === r.n)) return false;
  rec = rec.filter(o => o.T !== r.T); rec.push(r); if (rec.length > 60) rec.shift();
  draw(); return true;
} });
draw();
