// 41장 "점유 상태 밀도" 시뮬레이션. 왼쪽은 고른 금속 덩어리와 그 속 전도 전자(점 개수가 n에 비례), 오른쪽은 상태의 그릇이다.
// 그릇은 세로가 에너지 E(0–16 eV), 높이 E에서 폭이 상태 밀도 N(E) ∝ √E (41.1.5)에 비례한다. 높이마다 P(E) (41.1.6)만큼 진하게 칠하므로
// 칠한 넓이가 ∫ N(E) P(E) dE = ∫ N_o(E) dE (41.1.7)에 비례한다. E_F 수면의 손잡이를 끌면 그 E_F에 맞는 n으로 바뀐다.
// 오른쪽 그래프는 같은 에너지 축의 N(E), P(E), N_o(E)이고 N_o(E) 아래 넓이를 칠했다(교재 그림 41.1.8).
// E_F는 T = 0에서 칠한 넓이가 n이 되는 값(41.1.8, 41.1.9)이다. 온도를 올려도 E_F는 그대로 두고 P(E)만 바뀐다.
// 금속의 n(10²⁸ m⁻³)은 원자 하나에 전도 전자 Na 1, Ag 1, Cu 1, Al 3개로 센 값이다(41.1.2–41.1.4).
import { COLOR, tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { occupancy, dos, fermiEnergy, densityFromEF, occupiedArea } from './solids.js';
import { dragger, setSlider, plotFrame, sub, halo, sym, clamp, it, texNum, SERIF } from './scenery.js';

const EMAX = 16, NMAX = 3;   // 에너지 축 끝(eV), N 축 끝(10²⁸ m⁻³ eV⁻¹)
const METALS = { '2.65': ['나트륨', '#d9dde0', '#a9b0b6'], '5.86': ['은', '#eef0f2', '#a5abb2'], '8.49': ['구리', '#e9a77a', '#8f4a22'], '18.1': ['알루미늄', '#e2e6ea', '#9aa3ab'] };
const $ = id => document.getElementById(id);
const n = () => Number($('n').value) * 1e28, T = () => Number($('T').value);
const drag = dragger($('scene'));
let S = null, G = null;
// 전자 점 자리(덩어리 앞면 안의 0–1 좌표). 늘 같은 자리에서 n에 비례한 개수만 보인다.
const seed = (() => { let a = 11; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647); return Array.from({ length: 80 }, () => [r(), r()]); })();
const ON = 'normal';
const EFname = () => sub('E', `<tspan font-style="${ON}">F</tspan>`);

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.8 * w) / 300, 0.8, 1.6), q = Math.sqrt(K);
  el('defs').innerHTML = `
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="mtl" x1="0" y1="0" x2="1" y2="1"><stop id="m0" offset="0"/><stop id="m1" offset="1"/></linearGradient>
    <linearGradient id="glassv" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#dde5ec" stop-opacity="0.9"/><stop offset="0.5" stop-color="#ffffff" stop-opacity="0.6"/><stop offset="1" stop-color="#d3dce4" stop-opacity="0.9"/></linearGradient>
    <radialGradient id="eball" cx="0.35" cy="0.35" r="0.7"><stop offset="0" stop-color="#bfe3f7"/><stop offset="1" stop-color="#56B4E9"/></radialGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight, cardR = card.offsetLeft + card.offsetWidth;

  // 상태의 그릇. 가운데 축 xc, 높이 E에서 반폭 hw·√(E/EMAX).
  const hw = clamp(0.17 * w, 50, 120), xc = w - hw - 70 * q;
  const top = (xc - hw - 60 * q < cardR ? cardB : 0) + 40 * q, bot = h - 26 * q;
  const ey = v => bot - (bot - top) * v / EMAX, half = v => hw * Math.sqrt(Math.max(0, v) / EMAX);
  const xa = xc - hw - 22 * q;
  el('line', { x1: xa, y1: bot, x2: xa, y2: top - 16 * q, stroke: COLOR.ink, 'stroke-width': 1.5 });
  for (let v = 0; v <= EMAX; v += 4) {
    el('line', { x1: xa - 6, y1: ey(v), x2: xa, y2: ey(v), stroke: COLOR.ink, 'stroke-width': 1.5 });
    el('text', { x: xa - 10, y: ey(v) + 5 * q, 'text-anchor': 'end', 'font-size': 14 * q, fill: '#444444' }).textContent = String(v);
  }
  el('text', { x: xa, y: top - 24 * q, 'text-anchor': 'middle', 'font-size': 16 * q }).innerHTML = `${it('E')} (eV)`;
  const NS = 160, strips = [];
  for (let i = 0; i < NS; i++) {
    const v0 = EMAX * i / NS, v1 = EMAX * (i + 1) / NS, vm = (v0 + v1) / 2;
    strips.push({ v: vm, r: el('rect', { x: xc - half(vm), y: ey(v1), width: 2 * half(vm), height: ey(v0) - ey(v1) + 0.6, fill: '#56B4E9' }) });
  }
  const wall = [];
  for (let i = 0; i <= 80; i++) { const v = EMAX * i / 80; wall.push([xc - half(v), ey(v)]); }
  const wallR = wall.map(([x, y]) => [2 * xc - x, y]).reverse();
  el('polyline', { points: [...wall.slice().reverse(), ...wallR.reverse()].map(p => p.map(u => u.toFixed(1)).join(',')).join(' '), fill: 'url(#glassv)', 'fill-opacity': 0.35, stroke: 'none' });
  // 칠한 영역의 테두리(검정). 높이마다 P(E)만큼 진하게 칠하므로 테두리는 E_F 아래의 그릇 벽과 E_F 선이다.
  const edge = el('path', { fill: 'none', stroke: '#000000', 'stroke-width': 1.5 });
  el('polyline', { points: wall.map(p => p.map(u => u.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: '#4c565f', 'stroke-width': 2.5 });
  el('polyline', { points: wallR.map(p => p.map(u => u.toFixed(1)).join(',')).join(' '), fill: 'none', stroke: '#4c565f', 'stroke-width': 2.5 });
  const efLine = el('line', { stroke: '#555555', 'stroke-width': 1.4, 'stroke-dasharray': '6 4' });
  const efLab = halo(sym(el, EFname(), { 'font-size': 19 * q, fill: COLOR.ink }));
  const nLab = halo(sym(el, 'n', { 'text-anchor': 'middle', 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.ink }));
  const grip = el('circle', { r: 8 * q, fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2.5, style: 'cursor: ns-resize' });
  drag(grip, (X, Y) => setSlider($('n'), densityFromEF(clamp(EMAX * (bot - Y) / (bot - top), 0.1, EMAX)) / 1e28));

  // 금속 덩어리와 전도 전자
  const bw = clamp(xa - 60 * q - 24, 100, 230), bh = clamp(0.32 * h, 80, 170), d = 18 * q, bx = 24, by = h - 18 - bh;
  el('path', { d: `M${bx},${by} L${bx + d},${by - d} L${bx + bw + d},${by - d} L${bx + bw},${by} Z`, fill: 'url(#mtl)', stroke: '#4a4f55', 'stroke-width': 1.2 });
  const side = el('path', { d: `M${bx + bw},${by} L${bx + bw + d},${by - d} L${bx + bw + d},${by + bh - d} L${bx + bw},${by + bh} Z`, stroke: '#4a4f55', 'stroke-width': 1.2 });
  el('rect', { x: bx, y: by, width: bw, height: bh, fill: 'url(#mtl)', stroke: '#4a4f55', 'stroke-width': 1.2 });
  el('rect', { x: bx, y: by, width: bw, height: bh, fill: '#ffffff', 'fill-opacity': 0.25 });
  const dots = seed.map(([u, v]) => el('circle', { cx: bx + 8 + u * (bw - 16), cy: by + 8 + v * (bh - 40 * q), r: 4 * q, fill: 'url(#eball)', stroke: '#000000', 'stroke-width': 0.8 }));
  const mLab = halo(el('text', { x: bx + bw / 2, y: by + bh - 10 * q, 'text-anchor': 'middle', 'font-size': 15 * q, 'font-weight': 700, fill: '#1a1a1a' }), 3);
  S = { q, ey, half, xc, hw, xa, strips, edge, efLine, efLab, nLab, grip, dots, mLab, side, bot };
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.3), gap = 6 * Kg, ph = (h - 2 * gap) / 3;
  const xticks = [0, 4, 8, 12, 16], unit = `10<tspan baseline-shift="super" font-size="0.7em">28</tspan> m<tspan baseline-shift="super" font-size="0.7em">−3</tspan> eV<tspan baseline-shift="super" font-size="0.7em">−1</tspan>`;
  const mk = (i, yr, yticks, yname, xname) => plotFrame(k, { x: 0, y: i * (ph + gap), w, h: ph, xr: [0, EMAX], yr, K: Kg, xticks, yticks, yname, xname: xname ? `${it('E')} (eV)` : '' });
  const PN = mk(0, [0, NMAX], [0, 1, 2, 3], `${it('N')}(${it('E')}) (${unit})`);
  const PP = mk(1, [0, 1.15], [0, 0.5, 1], `${it('P')}(${it('E')})`);
  const PO = mk(2, [0, NMAX], [0, 1, 2, 3], `${sub(it('N'), 'o')}(${it('E')}) (${unit})`, true);
  const nPts = []; for (let i = 0; i <= 200; i++) { const v = EMAX * i / 200; nPts.push(`${PN.gx(v).toFixed(1)},${PN.gy(dos(v) / 1e28).toFixed(1)}`); }
  el('polyline', { points: nPts.join(' '), fill: 'none', stroke: COLOR.a, 'stroke-width': 3 }, PN.g);
  const ef = [PN, PP, PO].map(P => el('line', { y1: P.T, y2: P.B, stroke: '#555555', 'stroke-width': 1.3, 'stroke-dasharray': '6 4' }, P.g));
  const pc = el('polyline', { fill: 'none', stroke: COLOR.ink, 'stroke-width': 3, 'stroke-linejoin': 'round' }, PP.g);
  const area = el('polygon', { fill: '#56B4E9', 'fill-opacity': 0.8, stroke: '#000000', 'stroke-width': 1 }, PO.g);
  const oc = el('polyline', { fill: 'none', stroke: COLOR.b, 'stroke-width': 3, 'stroke-linejoin': 'round' }, PO.g);
  const nl = halo(sym(el, 'n', { 'text-anchor': 'middle', 'font-size': 20 * Kg, 'font-weight': 700, fill: COLOR.ink }, PO.g));
  for (const P of [PN, PP, PO]) P.frame();
  const efl = halo(sym(el, EFname(), { 'font-size': 17 * Kg, fill: COLOR.ink }));
  G = { PN, PP, PO, ef, pc, area, oc, nl, efl, Kg };
  draw();
});

function draw() {
  const N = n(), t = T(), EF = fermiEnergy(N), A = occupiedArea(EF, t);
  if (S) {
    const s = S, y = s.ey(EF), hf = s.half(EF);
    for (const st of s.strips) st.r.setAttribute('fill-opacity', (0.85 * occupancy(st.v, EF, t)).toFixed(3));
    const pts = [];
    for (let i = 0; i <= 60; i++) { const v = EF * i / 60; pts.push(`${(s.xc - s.half(v)).toFixed(1)},${s.ey(v).toFixed(1)}`); }
    for (let i = 60; i >= 0; i--) { const v = EF * i / 60; pts.push(`${(s.xc + s.half(v)).toFixed(1)},${s.ey(v).toFixed(1)}`); }
    s.edge.setAttribute('d', `M${pts.join(' L')} Z`);
    s.edge.style.display = t === 0 ? '' : 'none';
    s.efLine.setAttribute('x1', (s.xa).toFixed(1)); s.efLine.setAttribute('x2', (s.xc + s.hw + 12 * s.q).toFixed(1));
    s.efLine.setAttribute('y1', y.toFixed(1)); s.efLine.setAttribute('y2', y.toFixed(1));
    s.efLab.setAttribute('x', (s.xc + s.hw + 18 * s.q).toFixed(1)); s.efLab.setAttribute('y', (y + 6 * s.q).toFixed(1));
    s.grip.setAttribute('cx', (s.xc + hf).toFixed(1)); s.grip.setAttribute('cy', y.toFixed(1));
    // n 글자는 칠한 부분 가운데(높이 E_F/2쯤)에 둔다. 칠한 부분이 낮으면 숨긴다.
    const ny = s.ey(0.45 * EF) + 7 * s.q;
    s.nLab.setAttribute('x', s.xc.toFixed(1)); s.nLab.setAttribute('y', ny.toFixed(1));
    s.nLab.style.display = s.bot - y > 44 * s.q ? '' : 'none';
    const cnt = Math.round(3 * N / 1e28);
    s.dots.forEach((d, i) => { d.style.display = i < cnt ? '' : 'none'; });
    const m = METALS[$('metal').value];
    const [c0, c1] = m ? [m[1], m[2]] : ['#d0d5da', '#8a939b'];
    document.getElementById('m0')?.setAttribute('stop-color', c0); document.getElementById('m1')?.setAttribute('stop-color', c1);
    s.side.setAttribute('fill', c1);
    s.mLab.textContent = m ? m[0] : '';
  }
  if (G) {
    const { PN, PP, PO, Kg } = G, pp = [], op = [];
    for (let i = 0; i <= 480; i++) {
      const v = EMAX * i / 480, p = occupancy(v, EF, t);
      pp.push(`${PP.gx(v).toFixed(1)},${PP.gy(p).toFixed(1)}`);
      op.push(`${PO.gx(v).toFixed(1)},${PO.gy(dos(v) * p / 1e28).toFixed(1)}`);
    }
    G.pc.setAttribute('points', pp.join(' '));
    G.oc.setAttribute('points', op.join(' '));
    G.area.setAttribute('points', `${op.join(' ')} ${PO.gx(EMAX).toFixed(1)},${PO.gy(0).toFixed(1)} ${PO.gx(0).toFixed(1)},${PO.gy(0).toFixed(1)}`);
    const X = PN.gx(EF);
    for (const l of G.ef) { l.setAttribute('x1', X.toFixed(1)); l.setAttribute('x2', X.toFixed(1)); }
    // E_F 이름은 맨 위 칸의 이름 줄 높이에 둔다. 오른쪽 끝에 가까우면 선 왼쪽에 단다.
    const right = X < PN.R - 40 * Kg;
    G.efl.setAttribute('x', (X + (right ? 5 : -5)).toFixed(1)); G.efl.setAttribute('text-anchor', right ? 'start' : 'end');
    G.efl.setAttribute('y', (PN.T + 20 * Kg).toFixed(1));
    G.nl.setAttribute('x', PO.gx(0.6 * EF).toFixed(1)); G.nl.setAttribute('y', (PO.gy(0.3 * dos(0.6 * EF) / 1e28) + 7 * Kg).toFixed(1));
    G.nl.style.display = PO.gx(EF) - PO.L > 70 * Kg ? '' : 'none';
  }
  $('nval').innerHTML = tex(`n = ${texNum(N)}\\ \\mathrm{m^{-3}}`);
  $('efval').innerHTML = tex(`E_{\\text{F}} = ${texNum(EF)}\\ \\mathrm{eV}`);
  $('aval').innerHTML = tex(`\\textcolor{#840025}{\\textstyle\\int N_{\\text{o}}(E)\\,dE = ${texNum(A)}\\ \\mathrm{m^{-3}}}`);
  $('nsl').innerHTML = tex(`${texNum(N)}\\ \\mathrm{m^{-3}}`);
  $('Tval').innerHTML = tex(`${t}\\ \\mathrm{K}`);
}
$('metal').addEventListener('change', () => { if ($('metal').value) setSlider($('n'), Number($('metal').value)); draw(); });
$('n').addEventListener('input', () => {
  const v = Number($('n').value), hit = Object.keys(METALS).find(key => Math.abs(Number(key) - v) < 1e-9);
  $('metal').value = hit ?? '';
  draw();
});
$('T').addEventListener('input', draw);
draw();
