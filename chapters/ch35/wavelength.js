// 35장 "파장과 굴절률" 시뮬레이션(2026-12-08 다시 만듦, 계산 light.js, 기록 그래프 recplot.js).
// 학생이 알아내는 것 하나: 굴절률 n인 매질 속 파장은 λ/n (35.1.6)이고, 그래서 같은 길이를 지나도 매질 속 빛은 위상이 더 쌓인다.
// 장면: 레이저에서 같은 위상으로 나온 두 빛. 위 빛은 굴절률 n, 길이 L인 매질 막대를 지나고 아래 빛은 진공을 지난다. 빛 위 사인 곡선은
// 전기장의 한 순간 모양이고 진동수는 어디서나 같아서 매질 속에서는 마루 사이가 좁아진다. 두 빛은 렌즈로 모여 점 P에서 만난다
// (렌즈부터 P까지 두 길은 길이가 같다). P의 광도계는 두 빛의 위상차로 한 주기 동안 (E1 + E2)²의 평균을 구해 밝기(0–1)를 보인다.
// 측정 1: 위 빛 아래 자의 두 표시를 끌어 마루에 맞춘다. 두 표시 사이 길이를 "마루 간격 수" N으로 나눈 값이 잰 파장이다.
// 두 표시가 모두 막대 안이면 그 파장은 굴절률 n에서, 모두 막대 밖이면 진공(n = 1)에서 잰 것이다.
// 측정 2: 막대 길이 L(막대 오른쪽 끝 손잡이나 slider)을 바꾸며 P 밝기를 본다.
// "기록"은 (n, 잰 파장)을 위 그래프에, (L, P 밝기)를 아래 그래프에 찍는다. 위에는 식 λ/n (35.1.6), 아래에는 위상차 N2 − N1 = L(n − 1)/λ (35.1.9)로
// 구한 밝기 cos²(π(N2 − N1))을 겹친다. 시간은 fs 단위이고 빛은 c = 0.3 µm/fs로 간다(1× 배속에서 화면 1 s가 1 fs). ↺는 시간과 기록을 지운다.
import { mediumWavelength, waveDiff, pairBrightness, meetBrightness, C } from './light.js';
import { spectral, css, sym, draggable, sig } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { panel, legend, dot, it, sb, INK } from './recplot.js';

const $ = id => document.getElementById(id);
const lam = () => +$('lam').value / 1000, n = () => +$('n').value, L = () => +$('L').value, NC = () => +$('N').value;   // λ, L은 µm
const CF = C * 1e-9, L_MAX = 4, BEFORE = 0.7, AFTER = 0.5;   // µm/fs
let t = 0, S = null, G = null, ptr = [0.25, 1.4], recs = [];   // ptr: 자 두 표시(막대 왼쪽 끝에서 잰 µm)

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 360));
  texts();
  const card = $('scene').parentNode.querySelector('.readout').getBoundingClientRect(), sv = $('scene').getBoundingClientRect();
  const top = (card.height ? card.bottom - sv.top : 90) + 34 * K;
  const hh = Math.max(22 * K, Math.min(46 * K, (h - top - 120 * K) / 4)), A = Math.max(8, hh - 16 * K);
  const Y2 = top + hh, rh = 22 * K, ry = Y2 + hh + 12 * K, Y1 = Math.max(ry + rh + 40 * K + A, h - 30 * K - A), Ym = (Y1 + Y2) / 2;
  const xs = 14 + 50 * K, xl = w - 120 * K, xp = w - 30 * K, Sc = (xl - 14 * K - xs) / (BEFORE + L_MAX + AFTER), xa = xs + BEFORE * Sc;
  el('defs').innerHTML = `
    <linearGradient id="w35-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#f9fafc"/></linearGradient>
    <linearGradient id="w35-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6670"/><stop offset="0.45" stop-color="#aeb7c0"/><stop offset="1" stop-color="#4c545d"/></linearGradient>
    <linearGradient id="w35-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7ecf2"/><stop offset="0.5" stop-color="#a9d1de"/><stop offset="1" stop-color="#cfe6ee"/></linearGradient>
    <linearGradient id="w35-lens" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9dbe6"/><stop offset="0.5" stop-color="#eef8fb"/><stop offset="1" stop-color="#b9dbe6"/></linearGradient>
    <linearGradient id="w35-rule" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf3d6"/><stop offset="1" stop-color="#e9d9a2"/></linearGradient>
    <linearGradient id="w35-box" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b636b"/><stop offset="1" stop-color="#2f343a"/></linearGradient>
    <linearGradient id="w35-lcd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#dfead2"/><stop offset="1" stop-color="#c4d4b4"/></linearGradient>
    <radialGradient id="w35-glow"><stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset="0.35" stop-color="currentColor" stop-opacity="0.95"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#w35-room)' });
  // 레이저 몸통과 두 출구
  el('rect', { x: 8, y: Y2 - 30 * K, width: xs - 12, height: Y1 - Y2 + 60 * K, rx: 8 * K, fill: 'url(#w35-steel)', stroke: '#33393f', 'stroke-width': 1.5 });
  for (const Y of [Y1, Y2]) { el('rect', { x: xs - 10 * K, y: Y - 9 * K, width: 10 * K, height: 18 * K, fill: '#2b3036' }); el('circle', { cx: xs - 2 * K, cy: Y, r: 4 * K, fill: '#111417' }); }
  const g = { beams: el('g'), slab: el('g') };
  // 렌즈와 점 P(광도계)
  const lh = Ym - Y2 + A + 10 * K, lt = 11 * K;
  el('path', { d: `M${xl},${Ym - lh} Q${xl + 2.2 * lt},${Ym} ${xl},${Ym + lh} Q${xl - 2.2 * lt},${Ym} ${xl},${Ym - lh}Z`, fill: 'url(#w35-lens)', stroke: '#5a6b78', 'stroke-width': 1.5 });
  const glow = el('circle', { cx: xp, cy: Ym, r: 20 * K, fill: 'url(#w35-glow)' });
  el('rect', { x: xp, y: Ym - 26 * K, width: 14 * K, height: 52 * K, rx: 3, fill: 'url(#w35-box)', stroke: '#1f2327' });
  const lw = 64 * K, lcdY = Ym + 36 * K;
  el('rect', { x: w - lw - 6, y: lcdY, width: lw, height: 26 * K, rx: 5, fill: 'url(#w35-box)', stroke: '#1f2327' });
  el('rect', { x: w - lw - 2, y: lcdY + 4, width: lw - 8, height: 26 * K - 8, rx: 3, fill: 'url(#w35-lcd)', stroke: '#1f2327', 'stroke-width': 0.8 });
  const lcd = el('text', { x: w - 14, y: lcdY + 13 * K + 5 * K, 'text-anchor': 'end', 'font-size': 14 * K, 'font-family': 'ui-monospace, Menlo, Consolas, monospace', fill: INK });
  el('text', { x: xp + 7 * K, y: Ym - 34 * K, 'text-anchor': 'middle', 'font-size': 18 * K, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' }).textContent = 'P';
  // 진공 쪽 이름
  const vac = el('text', { x: xa, y: Y1 - A - 10 * K, 'font-size': 15 * K, fill: '#4a5058' }); vac.textContent = '진공';
  const wave = { 2: el('path', { fill: 'none', stroke: COLOR.b, 'stroke-width': 2.4 * K, 'stroke-linejoin': 'round' }), 1: el('path', { fill: 'none', stroke: COLOR.a, 'stroke-width': 2.4 * K, 'stroke-linejoin': 'round' }) };
  // 자(막대 왼쪽 끝이 0 µm, 0.1 µm 눈금)
  el('rect', { x: xa - BEFORE * Sc + 4, y: ry, width: (BEFORE + L_MAX) * Sc + 4, height: rh, rx: 3, fill: 'url(#w35-rule)', stroke: '#8a7a45', 'stroke-width': 1.2 });
  for (let i = -Math.floor(BEFORE * 10) + 1; i <= L_MAX * 10; i++) {
    const X = xa + i / 10 * Sc, big = i % 10 === 0, mid = i % 5 === 0;
    el('line', { x1: X, y1: ry, x2: X, y2: ry + (big ? 10 : mid ? 7 : 4) * K, stroke: '#3a3320', 'stroke-width': big ? 1.2 : 0.7 });
    if (big) el('text', { x: X, y: ry + rh - 3 * K, 'text-anchor': 'middle', 'font-size': 10.5 * K, fill: '#3a3320' }).textContent = String(i / 10);
  }
  el('text', { x: xa + L_MAX * Sc + 12, y: ry + rh - 3 * K, 'font-size': 11 * K, fill: '#3a3320' }).textContent = 'µm';
  const mk = [0, 1].map(() => {
    const gg = el('g', { style: 'cursor: ew-resize' });
    el('line', { x1: 0, y1: Y2 - A - 6 * K - ry, x2: 0, y2: 0, stroke: INK, 'stroke-width': 1.1, 'stroke-dasharray': '4 4' }, gg);
    el('path', { d: `M0,0 l${-7 * K},${-11 * K} h${14 * K} z`, fill: INK, stroke: '#ffffff', 'stroke-width': 1 }, gg);
    el('rect', { x: -9 * K, y: -14 * K, width: 18 * K, height: rh + 14 * K, fill: '#ffffff', 'fill-opacity': 0.01 }, gg);
    return gg;
  });
  const lbar = el('path', { stroke: INK, 'stroke-width': 1.2, fill: 'none' }), ltxt = el('text', { 'font-size': 14 * K, 'text-anchor': 'middle', fill: '#840025', stroke: '#ffffff', 'stroke-width': 3, 'paint-order': 'stroke' });
  const lab = { n: sym(el, INK, 'n', '', 17 * K), L: sym(el, INK, 'L', '', 17 * K), l0: sym(el, INK, 'λ', '', 17 * K) };
  lab.n.setAttribute('text-anchor', 'start'); lab.L.setAttribute('text-anchor', 'start');
  const brk = el('path', { fill: 'none', stroke: INK, 'stroke-width': 1.3 });
  const grip = el('circle', { r: 8 * K, fill: '#ffffff', stroke: INK, 'stroke-width': 2.5 });
  S = { k, el, K, w, h, A, hh, Y1, Y2, Ym, xs, xl, xp, xa, Sc, ry, rh, g, glow, wave, lab, brk, grip, mk, lbar, ltxt, lcd };
  draggable($('scene'), grip, k.toSvg, { cursor: 'ew-resize', move(p) {
    const v = Math.max(0.2, Math.min(L_MAX, Math.round((p.x - xa) / Sc / 0.02) * 0.02));
    if (Math.abs(v - L()) > 1e-9) { $('L').value = v; update(); }
  } });
  mk.forEach((gg, i) => draggable($('scene'), gg, k.toSvg, { cursor: 'ew-resize', move(p) {
    const v = Math.max(-BEFORE + 0.05, Math.min(L_MAX, Math.round((p.x - xa) / Sc * 200) / 200));
    if (v !== ptr[i]) { ptr[i] = v; update(); }
  } }));
  update();
});

// 위 빛의 위상(rad). x는 화면 좌표, 막대 속에서는 같은 길이에 위상이 n배 쌓인다.
function phaseU(x, l) { return 2 * Math.PI / l * ((x - S.xs) / S.Sc + (n() - 1) * Math.max(0, Math.min(L(), (x - S.xa) / S.Sc))) - 2 * Math.PI * CF * t / l; }
function phaseL(x, l) { return 2 * Math.PI / l * (x - S.xs) / S.Sc - 2 * Math.PI * CF * t / l; }
function path(Y, ph) {
  const { xs, xl, xp, Ym, Sc, A } = S, l = lam();
  let d = '';
  for (let x = xs; x <= xl; x += 1.2) d += `${d ? 'L' : 'M'}${x.toFixed(1)},${(Y - A * Math.sin(ph(x, l))).toFixed(1)}`;
  const p0 = ph(xl, l), dx = xp - xl, dy = Ym - Y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  for (let s = 0; s <= len; s += 1.5) { const amp = A * Math.sin(p0 + 2 * Math.PI / l * s / Sc) * (1 - 0.6 * s / len); d += `L${(xl + ux * s - uy * amp).toFixed(1)},${(Y + uy * s + ux * amp).toFixed(1)}`; }
  return d;
}
// P 밝기. 렌즈에서 두 빛의 위상차로 구한다(렌즈부터 P까지는 같은 길이).
function Pbright() { return meetBrightness(phaseU(S.xl, lam()) - phaseL(S.xl, lam())); }
// 자로 잰 파장(µm)과 그 자리의 굴절률. 두 표시가 막대 안팎에 걸치면 null
function measured() {
  const [a, b] = ptr, inA = a >= 0 && a <= L(), inB = b >= 0 && b <= L();
  const nn = inA && inB ? n() : !inA && !inB && (a < 0) === (b < 0) ? 1 : null;
  return { n: nn, l: Math.abs(b - a) / NC() };
}

function slab() {
  const { el, K, hh, Y2, xa, Sc, g, lab, brk, ry, rh } = S, Lp = L() * Sc;
  g.slab.replaceChildren();
  const vac = n() < 1.005;
  el('rect', { x: xa, y: Y2 - hh, width: Lp, height: 2 * hh, rx: 3, fill: vac ? 'none' : 'url(#w35-glass)', 'fill-opacity': vac ? 0 : 0.35 + 0.55 * (n() - 1) / 1.42, stroke: '#4f6470', 'stroke-width': 1.4, 'stroke-dasharray': vac ? '5 4' : 'none' }, g.slab);
  if (!vac) el('rect', { x: xa + 3, y: Y2 - hh + 3, width: Math.max(0, Lp - 6), height: 4 * K, rx: 2, fill: '#ffffff', opacity: 0.6 }, g.slab);
  lab.n.innerHTML = `n<tspan font-style="normal"> = ${n().toFixed(2)}</tspan>`;
  S.k.set(lab.n, { x: xa, y: Y2 - hh - 7 * K });
  lab.L.innerHTML = `L<tspan font-style="normal"> = ${sig(L())} µm</tspan>`;
  const lw = lab.L.getBBox().width, lx = Math.min(xa + Lp + 14 * K, S.xl - 18 * K - lw);
  S.k.set(lab.L, { x: Math.max(xa + 90 * K, lx), y: Y2 - hh - 7 * K });
  S.k.set(S.grip, { cx: xa + Lp, cy: Y2 + hh });
  // 진공 속 λ 표시(아래 빛, 레이저 출구 바로 뒤)
  const l = lam(), yb = S.Y1 + S.A + 12 * K, x0 = S.xs + 0.08 * Sc;
  brk.setAttribute('d', `M${x0},${yb - 5 * K}v${10 * K}M${x0},${yb}H${x0 + l * Sc}M${x0 + l * Sc},${yb - 5 * K}v${10 * K}`);
  S.k.set(lab.l0, { x: x0 + l * Sc / 2, y: yb + 20 * K });
  // 자 표시
  const xm = ptr.map(u => xa + u * Sc);
  S.mk.forEach((gg, i) => S.k.set(gg, { transform: `translate(${xm[i].toFixed(1)},${ry.toFixed(1)})` }));
  const ya = ry + rh + 9 * K;
  S.lbar.setAttribute('d', `M${xm[0]},${ya - 4 * K}v${8 * K}M${xm[0]},${ya}H${xm[1]}M${xm[1]},${ya - 4 * K}v${8 * K}`);
  const tw = 80 * K;
  S.k.set(S.ltxt, { x: Math.max(tw / 2, Math.min(S.xl - tw / 2, (xm[0] + xm[1]) / 2)), y: ya + 18 * K });
  S.ltxt.innerHTML = `<tspan font-style="italic" font-family="Times New Roman, serif">ℓ</tspan> = ${Math.round(Math.abs(ptr[1] - ptr[0]) * 1000)} nm`;
}

function draw() {
  if (!S) return;
  const { el, g, K, xs, xl, xp, Ym, Y1, Y2, A } = S, col = spectral(+$('lam').value);
  g.beams.replaceChildren();
  for (const Y of [Y1, Y2]) el('path', { d: `M${xs},${Y}H${xl}L${xp},${Ym}`, fill: 'none', stroke: css(col), 'stroke-opacity': 0.28, 'stroke-width': 2 * A, 'stroke-linejoin': 'round' }, g.beams);
  S.wave[2].setAttribute('d', path(Y2, phaseU));
  S.wave[1].setAttribute('d', path(Y1, phaseL));
  const b = Pbright();
  S.glow.style.color = css(col);
  S.k.set(S.glow, { r: (6 + 22 * b) * K, opacity: 0.08 + 0.92 * b });
  S.lcd.textContent = b.toFixed(3);
  texts();
}

function texts() {
  $('lamval').innerHTML = tex(`${$('lam').value}\\ \\mathrm{nm}`);
  $('nval').innerHTML = tex(n().toFixed(2));
  $('Lval').innerHTML = tex(`${sig(L())}\\ \\mathrm{\\mu m}`);
  if (!S) { $('lnval').innerHTML = tex('\\ell/N'); $('Pval').innerHTML = tex('P'); return; }
  const m = measured();
  $('lnval').innerHTML = `자 ${tex(`\\textcolor{#840025}{\\ell/N = ${Math.round(m.l * 1000)}\\ \\mathrm{nm}}`)} ${m.n === null ? '(막대 안팎에 걸침)' : m.n === 1 ? '(진공)' : '(막대 속)'}`;
  $('Pval').innerHTML = `${tex('P')} 밝기 ${tex(sig(Pbright()))}`;
}

function update() { if (!S) return; slab(); draw(); drawGraphs(); }

// 그래프. 위 칸 λ_n–n, 아래 칸 P 밝기–L
stage($('graphs'), k => {
  const { el, w, h } = k, L0 = 62, R = w - 18, gap = 84, ph = (h - 48 - 52 - gap) / 2, T1 = 48, B1 = T1 + ph, T2 = B1 + gap, B2 = T2 + ph;
  const up = panel(k, { L: L0, T: T1, R, B: B1, id: 'clip35w1', xname: it('n'), yname: `잰 파장 (nm)` });
  up.set(1, 2.5, 0, 700, 0.25, 100);
  legend(k, R, T1 - 24, [{ mark: 'line', color: COLOR.a, text: `식 ${it('λ')}/${it('n')}` }, { mark: 'ring', color: COLOR.b, text: '지금' }, { mark: 'dot', color: INK, text: '기록' }]);
  const low = panel(k, { L: L0, T: T2, R, B: B2, id: 'clip35w2', xname: `${it('L')} (µm)`, yname: `${it('P')} 밝기` });
  low.set(0, 4, 0, 1, 0.5, 0.25);
  legend(k, R, T2 - 24, [{ mark: 'line', color: COLOR.a, text: `cos²(π(${sb('N', '2')} − ${sb('N', '1')}))` }]);
  G = { k, up, low };
  G.ref1 = el('path', { fill: 'none', stroke: COLOR.a, 'stroke-width': 2.2 }, up.layer);
  G.ref2 = el('path', { fill: 'none', stroke: COLOR.a, 'stroke-width': 2.2 }, low.layer);
  G.p1 = el('g', {}, up.layer); G.p2 = el('g', {}, low.layer);
  G.c1 = el('circle', { r: 7, fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5 }, up.layer);
  G.c2 = el('circle', { r: 7, fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5 }, low.layer);
  drawGraphs();
});

function drawGraphs() {
  if (!G || !S) return;
  const { k, up, low } = G, l = lam(), nn = n(), m = measured();
  G.ref1.setAttribute('d', up.path(x => mediumWavelength(l * 1000, x), 1, 2.5, 120));
  G.ref2.setAttribute('d', low.path(x => pairBrightness(waveDiff(x, l, 1, nn)), 0, 4, 600));
  G.p1.replaceChildren(); G.p2.replaceChildren();
  for (const r of recs) {
    if (r.top) dot(k, up, r.top.n, r.top.ln, r.lam === l, INK, G.p1);
    dot(k, low, r.L, r.I, r.lam === l && r.n === nn, INK, G.p2);
  }
  G.c1.style.display = m.n === null ? 'none' : '';
  if (m.n !== null) k.set(G.c1, { cx: up.gx(m.n), cy: up.gy(m.l * 1000) });
  k.set(G.c2, { cx: low.gx(L()), cy: low.gy(Pbright()) });
}

clock({ step(dt) { t += dt; draw(); drawGraphs(); return true; }, reset() {
  for (const [id, v] of [['lam', 550], ['n', 1.5], ['L', 2], ['N', 3]]) $(id).value = v;
  t = 0; recs = []; ptr = [0.25, 1.4]; update();
} });
for (const id of ['lam', 'n', 'L']) $(id).addEventListener('input', update);
$('N').addEventListener('change', update);
$('rec').addEventListener('click', () => {
  const m = measured(), l = lam();
  const top = m.n !== null && m.l > 0.02 ? { n: m.n, ln: m.l * 1000 } : null;
  if (top && recs.some(r => r.top && r.lam === l && r.top.n === top.n && Math.abs(r.top.ln - top.ln) < 1e-6)) recs.forEach(r => { if (r.top && r.lam === l && r.top.n === top.n && Math.abs(r.top.ln - top.ln) < 1e-6) r.top = null; });
  recs.push({ top, L: L(), I: Pbright(), n: n(), lam: l });
  if (recs.length > 40) recs.shift();
  drawGraphs();
});
