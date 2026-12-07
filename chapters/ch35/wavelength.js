// 35장 "파장과 굴절률" 시뮬레이션. 레이저에서 같은 위상으로 나온 두 빛이 길이 L이 같고 굴절률이 n2(위), n1(아래)인 두 매질 막대를 지난다.
// 빛 위의 사인 곡선은 전기장의 한 순간 모양이다. 매질 안에서는 진동수가 그대로이고 파장이 λ/n (35.1.6)으로 줄어 위상이 더 쌓인다.
// 두 빛은 렌즈로 모여 스크린의 점 P에서 만난다. 렌즈부터 P까지 두 길은 길이가 같아서 P에서의 위상차는 매질에서 생긴 N2 − N1 (35.1.9) 파장이다.
// P의 밝기는 세기가 같은 두 빛의 간섭 cos²(π(N2 − N1))로 정한다. 시간은 fs 단위이고 빛은 c = 0.3 µm/fs로 간다(1× 배속에서 화면 1 s가 1 fs).
// 길이 L은 slider나 L 치수선 오른쪽 끝 손잡이를 끌어 바꾼다.
import { mediumWavelength, waveDiff, pairBrightness, C } from './light.js';
import { spectral, css, sym, draggable, sig } from './scenery.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';

const $ = id => document.getElementById(id);
const lam = () => +$('lam').value / 1000, n1 = () => +$('n1').value, n2 = () => +$('n2').value, L = () => +$('L').value;   // λ, L은 µm
const CF = C * 1e-9;   // µm/fs
const L_MAX = 6, BEFORE = 0.8, AFTER = 0.6;
let t = 0, S = null;

stage($('scene'), k => {
  const { el, w, h } = k;
  const K = Math.max(1, Math.min(1.5, h / 360)), top = 135;
  const hh = Math.min(60 * K, (h - top - 84 * K) / 4), A = Math.max(8, hh - 34 * K);   // 막대 반높이와 진폭. 위 이름 18K, 사이 20K, 아래 치수선 46K
  const Y2 = top + hh + 18 * K, Y1 = h - hh - 46 * K, Ym = (Y1 + Y2) / 2;
  const xs = 14 + 62 * K, xl = w - 150 * K, xp = w - 34 * K, Sc = (xl - 16 * K - xs) / (BEFORE + L_MAX + AFTER), xa = xs + BEFORE * Sc;
  el('defs').innerHTML = `
    <linearGradient id="w35-room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef2f6"/><stop offset="1" stop-color="#f9fafc"/></linearGradient>
    <linearGradient id="w35-steel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5d6670"/><stop offset="0.45" stop-color="#aeb7c0"/><stop offset="1" stop-color="#4c545d"/></linearGradient>
    <linearGradient id="w35-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7ecf2"/><stop offset="0.5" stop-color="#a9d1de"/><stop offset="1" stop-color="#cfe6ee"/></linearGradient>
    <linearGradient id="w35-lens" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9dbe6"/><stop offset="0.5" stop-color="#eef8fb"/><stop offset="1" stop-color="#b9dbe6"/></linearGradient>
    <radialGradient id="w35-glow"><stop offset="0" stop-color="#ffffff" stop-opacity="1"/><stop offset="0.35" stop-color="currentColor" stop-opacity="0.95"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#w35-room)' });
  // 광학대(받침 레일)
  el('rect', { x: 6, y: h - 16 * K, width: w - 12, height: 10 * K, rx: 3, fill: 'url(#w35-steel)', opacity: 0.6 });
  // 레이저 몸통과 두 출구
  el('rect', { x: 12, y: Y2 - 40 * K, width: xs - 16, height: Y1 - Y2 + 80 * K, rx: 8 * K, fill: 'url(#w35-steel)', stroke: '#33393f', 'stroke-width': 1.5 });
  for (const Y of [Y1, Y2]) {
    el('rect', { x: xs - 10 * K, y: Y - 9 * K, width: 10 * K, height: 18 * K, fill: '#2b3036' });
    el('circle', { cx: xs - 2 * K, cy: Y, r: 4 * K, fill: '#111417' });
  }
  const g = { beams: el('g'), slabs: el('g') };
  // 렌즈
  const lh = Ym - Y2 + hh, lt = 11 * K;
  el('path', { d: `M${xl},${Ym - lh} Q${xl + 2.2 * lt},${Ym} ${xl},${Ym + lh} Q${xl - 2.2 * lt},${Ym} ${xl},${Ym - lh}Z`, fill: 'url(#w35-lens)', stroke: '#5a6b78', 'stroke-width': 1.5 });
  // 스크린과 P
  el('rect', { x: xp, y: Ym - 70 * K, width: 9 * K, height: 140 * K, rx: 2, fill: '#3c4248', stroke: '#1f2327' });
  const glow = el('circle', { cx: xp, cy: Ym, r: 26 * K, fill: 'url(#w35-glow)' });
  el('text', { x: xp + 4 * K, y: Ym + 70 * K + 20 * K, 'text-anchor': 'middle', 'font-size': 18 * K, 'font-style': 'italic', 'font-family': 'Times New Roman, serif' }).textContent = 'P';
  const wave = { 2: el('path', { fill: 'none', stroke: COLOR.b, 'stroke-width': 2.4 * K, 'stroke-linejoin': 'round' }),
    1: el('path', { fill: 'none', stroke: COLOR.a, 'stroke-width': 2.4 * K, 'stroke-linejoin': 'round' }) };
  const lab = { n2: sym(el, COLOR.ink, 'n', '2', 18 * K), n1: sym(el, COLOR.ink, 'n', '1', 18 * K),
    l0: sym(el, COLOR.ink, 'λ', '', 18 * K), l2: sym(el, COLOR.ink, 'λ', 'n2', 18 * K), l1: sym(el, COLOR.ink, 'λ', 'n1', 18 * K),
    L: sym(el, COLOR.ink, 'L', '', 18 * K) };
  for (const key of ['n2', 'n1', 'L']) lab[key].setAttribute('text-anchor', 'start');
  const brk = { l0: el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.4 }), l2: el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.4 }),
    l1: el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.4 }), L: el('path', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 1.4 }) };
  const grip = el('circle', { r: 8 * K, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5 });
  draggable($('scene'), grip, k.toSvg, { cursor: 'ew-resize', move(p) {
    const v = Math.max(0.5, Math.min(L_MAX, Math.round((p.x - xa) / Sc / 0.05) * 0.05));
    if (Math.abs(v - L()) > 1e-9) { $('L').value = v; update(); }
  } });
  S = { k, el, K, w, h, A, hh, Y1, Y2, Ym, xs, xl, xp, xa, Sc, g, glow, wave, lab, brk, grip };
  update();
});

// 매질 막대와 치수선. 굴절률이 1이면 진공이라 점선 테두리만 남긴다.
function slabs() {
  const { el, K, hh, Y1, Y2, xa, Sc, g, lab, brk } = S, Lp = L() * Sc;
  g.slabs.replaceChildren();
  for (const [Y, n] of [[Y2, n2()], [Y1, n1()]]) {
    const vac = n < 1.005;
    el('rect', { x: xa, y: Y - hh, width: Lp, height: 2 * hh, rx: 3, fill: vac ? 'none' : 'url(#w35-glass)', 'fill-opacity': vac ? 0 : 0.35 + 0.55 * (n - 1) / 1.42,
      stroke: '#4f6470', 'stroke-width': 1.4, 'stroke-dasharray': vac ? '5 4' : 'none' }, g.slabs);
    if (!vac) el('rect', { x: xa + 3, y: Y - hh + 3, width: Math.max(0, Lp - 6), height: 4 * K, rx: 2, fill: '#ffffff', opacity: 0.6 }, g.slabs);
  }
  const lt = (e, x, y, txt) => { S.k.set(e, { x, y }); if (txt) e.lastChild.textContent = txt; };
  lab.n2.innerHTML = `n<tspan font-size="${Math.round(12.6 * K)}" dy="${Math.round(5 * K)}">2</tspan><tspan font-style="normal" dy="${-Math.round(5 * K)}"> = ${n2().toFixed(2)}</tspan>`;
  lab.n1.innerHTML = `n<tspan font-size="${Math.round(12.6 * K)}" dy="${Math.round(5 * K)}">1</tspan><tspan font-style="normal" dy="${-Math.round(5 * K)}"> = ${n1().toFixed(2)}</tspan>`;
  lt(lab.n2, xa, Y2 - hh - 8 * K); lt(lab.n1, xa, Y1 - hh - 8 * K);
  // 치수선. 양 끝 짧은 세로선과 가운데 가로선
  const bar = (e, x1, x2, y, tick = 5 * K) => e.setAttribute('d', `M${x1},${y - tick}v${2 * tick}M${x1},${y}H${x2}M${x2},${y - tick}v${2 * tick}`);
  const yL = Y1 + hh + 14 * K;
  bar(brk.L, xa, xa + Lp, yL); lt(lab.L, xa + Lp + 16 * K, yL + 6 * K);
  lab.L.innerHTML = `L<tspan font-style="normal"> = ${sig(L())} µm</tspan>`;
  S.k.set(S.grip, { cx: xa + Lp, cy: yL });
  const l = lam(), yb2 = Y2 - S.A - 12 * K, yb1 = Y1 - S.A - 12 * K;
  bar(brk.l0, S.xs + 0.12 * Sc, S.xs + 0.12 * Sc + l * Sc, yb2); lt(lab.l0, S.xs + 0.12 * Sc + l * Sc / 2, yb2 - 7 * K);
  const w2 = mediumWavelength(l, n2()) * Sc, w1 = mediumWavelength(l, n1()) * Sc, x0 = xa + Math.max(4 * K, (Lp - Math.max(w1, w2)) / 2);
  bar(brk.l2, x0, x0 + w2, yb2); lt(lab.l2, x0 + w2 / 2, yb2 - 7 * K);
  bar(brk.l1, x0, x0 + w1, yb1); lt(lab.l1, x0 + w1 / 2, yb1 - 7 * K);
}

// 한 빛의 경로를 따라 전기장 모양을 잇는다. 위상은 광로(진공 길이 + (n − 1)·매질 길이)에 비례한다.
function path(Y, n) {
  const { xs, xl, xp, Ym, xa, Sc, A } = S, l = lam(), ph0 = 2 * Math.PI * CF * t / l, Lu = L();
  const phase = x => 2 * Math.PI / l * ((x - xs) / Sc + (n - 1) * Math.max(0, Math.min(Lu, (x - xa) / Sc))) - ph0;
  let d = '';
  for (let x = xs; x <= xl; x += 1.5) d += `${d ? 'L' : 'M'}${x.toFixed(1)},${(Y - A * Math.sin(phase(x))).toFixed(1)}`;
  const p0 = phase(xl), dx = xp - xl, dy = Ym - Y, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  for (let s = 0; s <= len; s += 1.5) {
    const amp = A * Math.sin(p0 + 2 * Math.PI / l * s / Sc) * (1 - 0.6 * s / len);
    d += `L${(xl + ux * s - uy * amp).toFixed(1)},${(Y + uy * s + ux * amp).toFixed(1)}`;
  }
  return d;
}

function draw() {
  if (!S) return;
  const { el, g, K, xs, xl, xp, Ym, Y1, Y2, A } = S, col = spectral(+$('lam').value);
  g.beams.replaceChildren();
  for (const Y of [Y1, Y2]) el('path', { d: `M${xs},${Y}H${xl}L${xp},${Ym}`, fill: 'none', stroke: css(col), 'stroke-opacity': 0.28, 'stroke-width': 2 * A, 'stroke-linejoin': 'round' }, g.beams);
  S.wave[2].setAttribute('d', path(Y2, n2()));
  S.wave[1].setAttribute('d', path(Y1, n1()));
  const b = pairBrightness(waveDiff(L(), lam(), n1(), n2()));
  S.glow.style.color = css(col);
  S.k.set(S.glow, { r: (6 + 24 * b) * K, opacity: 0.08 + 0.92 * b });
  $('tval').innerHTML = tex(`t = ${t.toFixed(2)}\\ \\mathrm{fs}`);
}

function update() {
  if (!S) return;
  const l = +$('lam').value;
  slabs();
  $('lamval').innerHTML = tex(`${l}\\ \\mathrm{nm}`);
  $('n1val').textContent = n1().toFixed(2); $('n2val').textContent = n2().toFixed(2);
  $('Lval').innerHTML = tex(`${sig(L())}\\ \\mathrm{\\mu m}`);
  $('l1val').innerHTML = tex(`\\textcolor{#840025}{\\lambda_{n1} = ${sig(mediumWavelength(l, n1()))}\\ \\mathrm{nm}}`);
  $('l2val').innerHTML = tex(`\\textcolor{#840025}{\\lambda_{n2} = ${sig(mediumWavelength(l, n2()))}\\ \\mathrm{nm}}`);
  $('dNval').innerHTML = tex(`N_2 - N_1 = ${sig(waveDiff(L(), lam(), n1(), n2()))}`);
  draw();
}

clock({ step(dt) { t += dt; draw(); return true; }, reset() { t = 0; draw(); } });
for (const id of ['lam', 'n1', 'n2', 'L']) $(id).addEventListener('input', update);
