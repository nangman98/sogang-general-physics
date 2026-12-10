// 41장 "점유 상태 밀도" 시뮬레이션(2026-12-08 다시 만듦). 학생이 알아내는 것 하나
//   "상자 속 허용 상태를 아래부터 채우면 상태 밀도 N(E)는 √E 꼴로 생겨나고, 맨 위 채운 에너지 E_F는 n^{2/3}에 비례해 오른다."
// 한 변 L = 3.00 nm인 금속 상자에 전자 N개를 붓는다. 허용 상태는 정수 세 개 (n_x, n_y, n_z)이고(주기 경계, solids.js boxStates)
// 에너지는 E = (h²/2mL²)(n_x² + n_y² + n_z²)이다. 0 K이므로 전자는 에너지가 낮은 상태부터 둘씩(스핀 위·아래) 채운다.
// 장면 오른쪽은 n_z = 0 단면의 상태 점이다. 채운 상태는 음전하 채움색, 빈 상태는 흰 점이고 맨 위 채운 상태의 에너지 E_F를
// 반지름 √(E_F/(h²/2mL²))인 점선 원으로 그린다. 전자를 더 부으면 채운 영역이 공처럼 커진다.
// 위 그래프의 막대는 채운 전자를 0.5 eV 칸으로 세어 부피 L³과 칸 폭으로 나눈 값이라 0 K의 점유 상태 밀도 N_o(E) (41.1.7)다.
// 교재 식 기준선은 상태 밀도 N(E) (41.1.5, 파랑 점선)와 0 K의 N_o(E) = N(E)P(E) (진한 빨강, E_F는 식 41.1.9)다.
// "기록"은 연속 기록이다. 켜 두면 0.3 s마다 지금 상자의 (n, E_F)를 아래 그래프에 찍는다(같은 n은 한 번만). "식" 체크는 식 (41.1.9) 곡선을 겹친다. 가로축을 n^{2/3}로 바꾸면 기록 점이 원점을 지나는 직선에 놓이고
// 채운 점이 둘 이상이면 그 기울기(교재 0.121h²/m)를 적는다. 금속을 고르면 그 금속의 n (41.1.2–41.1.4)에 맞게 N을 정한다.
import { COLOR, tex } from '../../core/simkit.js';
import { stage } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { dos, boxStates, topFilled, filledHist, fermi0121 } from './solids.js';
import { plotFrame, sub, halo, sym, clamp, it, texNum, svgNum } from './scenery.js';

const L = 3.00e-9, V = L ** 3, EMAX = 16, BIN = 0.5, NB = EMAX / BIN, NMAX = 3, START = 716;
const B = boxStates(L, 16.5), RG = 10;   // 단면은 n_x, n_y = −10 … 10
const RED = COLOR.c, BLUE = COLOR.a, INK = COLOR.ink, QNEG = '#56B4E9';
const $ = id => document.getElementById(id);
const Nt = () => Number($('N').value), nOf = N => N / V;
const FE = '<tspan font-style="normal">F</tspan>';
let S = null, G = null, Nc = Nt(), rec = [], anim = 0;
// 상태 번호(에너지 순서). 단면 점마다 그 상태가 몇 번째로 채워지는지 안다.
const order = new Map(B.list.map((s, i) => [`${s.x},${s.y},${s.z}`, i]));
// 상자 앞면의 전자 점 자리(0–1 좌표). 늘 같은 자리에서 N에 비례한 개수만 보인다.
const seed = (() => { let a = 7; const r = () => ((a = (a * 16807) % 2147483647) / 2147483647); return Array.from({ length: 340 }, () => [r(), r(), r()]); })();

// 가로축 값. n은 10²⁸ m⁻³, n^{2/3}은 10¹⁹ m⁻²
const AX = {
  n: { max: 26, ticks: [0, 5, 10, 15, 20, 25], x: n => n / 1e28, name: () => `${it('n')} (10<tspan baseline-shift="super" font-size="0.7em">28</tspan> m<tspan baseline-shift="super" font-size="0.7em">−3</tspan>)` },
  n23: { max: 4, ticks: [0, 1, 2, 3, 4], x: n => n ** (2 / 3) / 1e19, name: () => `${it('n')}<tspan baseline-shift="super" font-size="0.7em">2/3</tspan> (10<tspan baseline-shift="super" font-size="0.7em">19</tspan> m<tspan baseline-shift="super" font-size="0.7em">−2</tspan>)` },
};

$('nval').innerHTML = tex('n = N/L^3 = 0.00\\times10^{28}\\ \\mathrm{m^{-3}}');
$('efval').innerHTML = `맨 위 채운 상태 ${tex('E_{\\text{F}} = 00.0\\ \\mathrm{eV}')}`;
stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.8 * w) / 300, 0.8, 1.6), q = Math.sqrt(K);
  el('defs').innerHTML = `
    <linearGradient id="bg41s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef3f8"/><stop offset="1" stop-color="#f9fbfd"/></linearGradient>
    <linearGradient id="cu41s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e9a77a" stop-opacity="0.55"/><stop offset="1" stop-color="#8f4a22" stop-opacity="0.55"/></linearGradient>
    <linearGradient id="cutop41s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f3c3a0"/><stop offset="1" stop-color="#d48a58"/></linearGradient>`;
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg41s)' });
  const card = document.querySelector('.readout'), cardB = card.offsetTop + card.offsetHeight;
  // 단면(오른쪽 정사각형)
  const cardR = card.offsetLeft + card.offsetWidth;
  let side = Math.min(h - 70 * q, 0.62 * w), x0 = w - side - 24 * q, y0 = (h - side) / 2 + 12 * q;
  if (x0 < cardR + 10 && y0 - 30 * q < cardB) { y0 = cardB + 34 * q; side = Math.min(h - y0 - 26 * q, 0.62 * w); x0 = w - side - 24 * q; }
  const cell = side / (2 * RG + 1);
  const P = (a, b) => [x0 + (a + RG + 0.5) * cell, y0 + (RG - b + 0.5) * cell];
  el('rect', { x: x0, y: y0, width: side, height: side, fill: '#ffffff', stroke: '#9aa3ad', 'stroke-width': 1 });
  const [cx, cy] = P(0, 0);
  el('line', { x1: x0, x2: x0 + side, y1: cy, y2: cy, stroke: '#c9cfd6' }); el('line', { x1: cx, x2: cx, y1: y0, y2: y0 + side, stroke: '#c9cfd6' });
  for (const v of [-10, -5, 5, 10]) {
    el('text', { x: P(v, 0)[0], y: y0 + side + 15 * q, 'text-anchor': 'middle', 'font-size': 12 * q, fill: '#555555' }).textContent = String(v).replace('-', '−');
    el('text', { x: x0 - 5 * q, y: P(0, v)[1] + 4 * q, 'text-anchor': 'end', 'font-size': 12 * q, fill: '#555555' }).textContent = String(v).replace('-', '−');
  }
  halo(sym(el, sub('n', 'x'), { x: x0 + side - 4 * q, y: cy - 6 * q, 'text-anchor': 'end', 'font-size': 18 * q, fill: INK }), 3);
  halo(sym(el, sub('n', 'y'), { x: cx + 6 * q, y: y0 + 18 * q, 'font-size': 18 * q, fill: INK }), 3);
  el('text', { x: x0 + side / 2, y: y0 - 8 * q, 'text-anchor': 'middle', 'font-size': 14 * q, fill: '#333333' }).innerHTML = `${it('n')}<tspan baseline-shift="sub" font-size="0.7em">z</tspan> = 0 단면의 허용 상태`;
  const dots = [];
  for (let a = -RG; a <= RG; a++) for (let b = -RG; b <= RG; b++) {
    const i = order.get(`${a},${b},0`);
    if (i === undefined) continue;
    const [X, Y] = P(a, b);
    dots.push({ i, c: el('circle', { cx: X.toFixed(1), cy: Y.toFixed(1), r: (cell * 0.3).toFixed(1), 'stroke-width': 1 }) });
  }
  const ring = el('circle', { cx, cy, fill: 'none', stroke: RED, 'stroke-width': 2.2, 'stroke-dasharray': '7 5' });
  const ringLab = halo(sym(el, sub('E', FE), { 'font-size': 19 * q, fill: RED }), 4);
  // 상자(왼쪽, 비스듬한 정육면체)와 그 속 전자
  const bs = clamp(x0 - 90 * q, 70, 190), d = 0.35 * bs, bx = 24 * q, by = Math.max(cardB + d + 30 * q, (h - bs) / 2 + d / 2);
  el('path', { d: `M${bx},${by} l${d},${-d} h${bs} l${-d},${d} Z`, fill: 'url(#cutop41s)', stroke: '#6b3415', 'stroke-width': 1.2 });
  el('path', { d: `M${bx + bs},${by} l${d},${-d} v${bs} l${-d},${d} Z`, fill: '#b06a3c', stroke: '#6b3415', 'stroke-width': 1.2 });
  el('rect', { x: bx, y: by, width: bs, height: bs, fill: 'url(#cu41s)', stroke: '#6b3415', 'stroke-width': 1.2 });
  const eg = el('g');
  const edots = seed.map(([u, v, z]) => el('circle', { cx: (bx + 6 + u * (bs - 12) + z * d * 0.6).toFixed(1), cy: (by + 6 + v * (bs - 12) - z * d * 0.6).toFixed(1), r: 2.6 * q, fill: QNEG, stroke: '#000000', 'stroke-width': 0.6 }, eg));
  // 한 변 L 치수
  const yd = by + bs + 16 * q;
  el('path', { d: `M${bx},${yd - 5} V${yd + 5} M${bx + bs},${yd - 5} V${yd + 5} M${bx},${yd} H${bx + bs}`, stroke: INK, 'stroke-width': 1.2, fill: 'none' });
  halo(el('text', { x: bx + bs / 2, y: yd + 18 * q, 'text-anchor': 'middle', 'font-size': 15 * q }), 3).innerHTML = `${it('L')} = 3.00 nm`;
  S = { q, cell, cx, cy, dots, ring, ringLab, edots, x0, y0, side };
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.3), h1 = Math.round(0.54 * h);
  const P = plotFrame(k, { x: 0, y: 0, w, h: h1, xr: [0, EMAX], yr: [0, NMAX], K: Kg, xticks: [0, 4, 8, 12, 16], yticks: [0, 1, 2, 3],
    xname: `${it('E')} (eV)`, yname: `상태 밀도 (10<tspan baseline-shift="super" font-size="0.7em">28</tspan> m<tspan baseline-shift="super" font-size="0.7em">−3</tspan> eV<tspan baseline-shift="super" font-size="0.7em">−1</tspan>)` });
  const bars = Array.from({ length: NB }, () => el('rect', { fill: QNEG, 'fill-opacity': 0.8, stroke: '#000000', 'stroke-width': 0.8 }, P.g));
  const nE = el('polyline', { fill: 'none', stroke: BLUE, 'stroke-width': 2.4, 'stroke-dasharray': '7 5' }, P.g);
  const no = el('polyline', { fill: 'none', stroke: RED, 'stroke-width': 3, 'stroke-linejoin': 'round' }, P.g);
  P.frame();
  const lg = el('g');
  const Q = plotFrame(k, { x: 0, y: h1 + 6, w, h: h - h1 - 6, xr: [0, 26], yr: [0, 16], K: Kg, xticks: [], yticks: [0, 4, 8, 12, 16], xname: '', yname: `${sub(it('E'), FE)} (eV)` });
  const xname = el('text', { x: Q.R, y: Q.B + 5 * Kg + 13 * Kg + 1 + 1.25 * 16 * Kg, 'text-anchor': 'end', 'font-size': 16 * Kg });
  const xt = el('g');
  const ref = el('polyline', { fill: 'none', stroke: BLUE, 'stroke-width': 2.5 }, Q.g), pts = el('g', {}, Q.g);
  const cur = el('circle', { r: 7, fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5 }, Q.g);
  Q.frame();
  const lg2 = el('g'), slope = halo(el('text', { x: Q.R - 10, y: Q.B - 12, 'text-anchor': 'end', 'font-size': 14 * Kg, fill: INK }), 3);
  G = { k, P, Q, bars, nE, no, lg, lg2, xname, xt, ref, pts, cur, slope, Kg };
  legend();
  draw();
});

function legend() {
  if (!G) return;
  const { k, P, Q, lg, lg2, Kg } = G, el = k.el, on = $('ref').checked, y2 = Q.T - 0.65 * 16 * Kg - 5;
  const row = (g, R, y, items) => {
    g.replaceChildren();
    let x = R;
    for (const [html, mark] of items.reverse()) {
      const t = el('text', { x, y: y + 5, 'text-anchor': 'end', 'font-size': 13 * Kg, fill: INK }, g); t.innerHTML = html;
      x -= t.getBBox().width + 8; mark(x - 9, y, g); x -= 28;
    }
  };
  // 위 칸은 그래프 안 왼쪽 위에 세로로 쌓는다(√E 곡선과 막대는 왼쪽 위가 비어 있다).
  const col = (g, x, y, items) => {
    g.replaceChildren();
    items.forEach(([html, mark], i) => {
      const yy = y + i * 20 * Kg;
      mark(x + 11, yy, g);
      el('text', { x: x + 28, y: yy + 5, 'font-size': 13 * Kg, fill: INK }, g).innerHTML = html;
    });
  };
  col(lg, P.L + 8, P.T + 14 * Kg, [
    ['채운 전자', (x, y, p) => el('rect', { x: x - 7, y: y - 6, width: 14, height: 12, fill: QNEG, stroke: '#000000', 'stroke-width': 0.8 }, p)],
    ...(on ? [[`${it('N')}(${it('E')}) (41.1.5)`, (x, y, p) => el('line', { x1: x - 11, x2: x + 11, y1: y, y2: y, stroke: BLUE, 'stroke-width': 2.4, 'stroke-dasharray': '6 4' }, p)],
      [`0 K ${sub(it('N'), 'o')}(${it('E')})`, (x, y, p) => el('line', { x1: x - 11, x2: x + 11, y1: y, y2: y, stroke: RED, 'stroke-width': 3 }, p)]] : [])]);
  row(lg2, Q.R, y2, [
    ['지금', (x, y, p) => el('circle', { cx: x, cy: y, r: 5.5, fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5 }, p)],
    ['기록', (x, y, p) => el('circle', { cx: x, cy: y, r: 4.5, fill: INK }, p)],
    ...(on ? [['식 (41.1.9)', (x, y, p) => el('line', { x1: x - 11, x2: x + 11, y1: y, y2: y, stroke: BLUE, 'stroke-width': 2.5 }, p)]] : [])]);
}

function draw() {
  const N = Nc, n = nOf(N), EF = topFilled(B, N), filled = Math.ceil(N / 2);
  if (S) {
    const s = S;
    for (const o of s.dots) {
      const on = o.i < filled;
      o.c.setAttribute('fill', on ? QNEG : '#ffffff'); o.c.setAttribute('stroke', on ? '#000000' : '#aab2bb');
    }
    const r = Math.sqrt(EF / B.u) * s.cell;
    s.ring.setAttribute('r', r.toFixed(1));
    s.ring.style.display = r > 2 ? '' : 'none';
    const a = -Math.PI / 4, lx = s.cx + (r + 6 * s.q) * Math.cos(a), ly = s.cy + (r + 6 * s.q) * Math.sin(a);
    s.ringLab.setAttribute('x', Math.min(lx, s.x0 + s.side - 30 * s.q).toFixed(1)); s.ringLab.setAttribute('y', Math.max(ly, s.y0 + 40 * s.q).toFixed(1));
    const m = Math.round(seed.length * N / 6750);
    s.edots.forEach((c, i) => { c.style.display = i < m ? '' : 'none'; });
  }
  if (G) {
    const { P, Q, k } = G, el = k.el, on = $('ref').checked, mode = $('axis').value, A = AX[mode];
    const c = filledHist(B, N, BIN, NB);
    G.bars.forEach((r, i) => {
      const v = c[i] / (V * BIN) / 1e28, y = Math.max(P.T - 2, P.gy(v));
      r.setAttribute('x', P.gx(i * BIN).toFixed(1)); r.setAttribute('width', (P.gx(BIN) - P.gx(0)).toFixed(1));
      r.setAttribute('y', y.toFixed(1)); r.setAttribute('height', Math.max(0, P.B - y).toFixed(1));
      r.style.display = c[i] ? '' : 'none';
    });
    G.nE.style.display = G.no.style.display = on ? '' : 'none';
    const E0 = fermi0121(n), a = [], b = [];
    for (let i = 0; i <= 320; i++) {
      const E = EMAX * i / 320, y = dos(E) / 1e28;
      a.push(`${P.gx(E).toFixed(1)},${P.gy(y).toFixed(1)}`);
      if (E <= E0) b.push(`${P.gx(E).toFixed(1)},${P.gy(y).toFixed(1)}`);
    }
    const yE0 = P.gy(dos(E0) / 1e28);
    b.push(`${P.gx(E0).toFixed(1)},${yE0.toFixed(1)}`, `${P.gx(E0).toFixed(1)},${P.B}`, `${P.gx(EMAX)},${P.B}`);
    G.nE.setAttribute('points', a.join(' ')); G.no.setAttribute('points', b.join(' '));
    // 아래 칸
    const gx = v => Q.L + (Q.R - Q.L) * v / A.max;
    G.xt.replaceChildren();
    for (const v of A.ticks) {
      el('line', { x1: gx(v), x2: gx(v), y1: Q.B, y2: Q.B + 5 * G.Kg, stroke: INK }, G.xt);
      el('text', { x: gx(v), y: Q.B + 5 * G.Kg + 13 * G.Kg + 1, 'text-anchor': 'middle', 'font-size': 13 * G.Kg, fill: '#555555' }, G.xt).textContent = String(v);
    }
    G.xname.innerHTML = A.name();
    G.ref.style.display = on ? '' : 'none';
    const r = [];
    for (let i = 0; i <= 200; i++) { const nn = 26e28 * i / 200; r.push(`${gx(A.x(nn)).toFixed(1)},${Q.gy(fermi0121(nn)).toFixed(1)}`); }
    G.ref.setAttribute('points', r.join(' '));
    G.pts.replaceChildren();
    for (const p of rec) el('circle', { cx: gx(A.x(p.n)).toFixed(1), cy: Q.gy(p.EF).toFixed(1), r: 5, fill: INK }, G.pts);
    G.cur.setAttribute('cx', gx(A.x(n)).toFixed(1)); G.cur.setAttribute('cy', Q.gy(EF).toFixed(1));
    // n^{2/3} 축에서 기록 점이 둘 이상이면 원점을 지나는 직선의 기울기(eV·m²)
    const sl = mode === 'n23' && rec.length >= 2 ? rec.reduce((s, p) => s + p.n ** (2 / 3) * p.EF, 0) / rec.reduce((s, p) => s + p.n ** (4 / 3), 0) : null;
    G.slope.style.display = sl === null ? 'none' : '';
    if (sl !== null) G.slope.innerHTML = `기록 점 기울기 ${svgNum(sl)} eV·m²`;
  }
  $('nval').innerHTML = tex(`n = N/L^3 = ${texNum(n)}\\ \\mathrm{m^{-3}}`);
  $('efval').innerHTML = `맨 위 채운 상태 ${tex(`E_{\\text{F}} = ${texNum(EF)}\\ \\mathrm{eV}`)}`;
  $('Nval').innerHTML = tex(`${Nt()}`);
}

// 전자를 붓거나 뺀다. 지금 수 Nc가 slider 값으로 한 화면마다 조금씩 다가간다.
function pour() {
  const t = Nt(), d = t - Nc;
  if (d === 0) { anim = 0; return; }
  const s = Math.sign(d) * Math.min(Math.abs(d), Math.max(4, Math.round(Math.abs(d) * 0.08 / 2) * 2));
  Nc += s;
  draw();
  anim = requestAnimationFrame(pour);
}
$('N').addEventListener('input', () => { $('metal').value = ''; if (!anim) anim = requestAnimationFrame(pour); draw(); });
$('metal').addEventListener('change', () => {
  const v = $('metal').value;
  if (!v) return;
  $('N').value = Math.round(Number(v) * 1e28 * V / 2) * 2;
  if (!anim) anim = requestAnimationFrame(pour);
  draw();
});
for (const id of ['axis', 'ref']) $(id).addEventListener('change', () => { legend(); draw(); });
// 기록을 켜 두면 0.3 s마다 지금 상자에 든 전자 수 Nc로 (n, E_F)를 찍는다. 전자를 붓는 동안에도 찍고, 이미 찍은 n이면 건너뛴다.
autoRecord({ every: 0.3, take() {
  const p = { n: nOf(Nc), EF: topFilled(B, Nc) };
  if (rec.some(o => o.n === p.n)) return false;
  rec.push(p); if (rec.length > 120) rec.shift();
  draw(); return true;
} });
$('reset').addEventListener('click', () => { cancelAnimationFrame(anim); anim = 0; $('N').value = START; $('metal').value = ''; Nc = START; rec = []; $('axis').value = 'n'; $('ref').checked = false; legend(); draw(); });
draw();
