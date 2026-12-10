// 40장 "유도 방출" 시뮬레이션. 왼쪽 전반사 거울과 오른쪽 부분 반사 거울 사이에 두 준위 원자 30개(3줄 × 10개)가 있다.
// 원자마다 바닥 상태 E_0(아래 선)와 들뜬 상태 E_x(위 선)를 그리고 전자가 있는 준위에 점을 찍는다. 두 준위 간격은 E_x − E_0 = 2.00 eV다.
// 광자(주황 물결)는 줄을 따라 거울 사이를 오간다. 원자 곁을 지날 때 확률 P_HIT로 그 원자와 상호 작용한다.
// 바닥 상태 원자면 흡수(광자가 사라지고 원자가 들뜬다), 들뜬 원자면 유도 방출(원자가 내려가고 같은 방향, 같은 위상의 광자가 하나 더 생긴다)이다.
// 원자 하나당 두 과정의 확률은 같다. 오른쪽 거울에 닿은 광자는 확률 OUT으로 빠져나간다.
// 밀도 반전을 끄면 열평형이다. 들뜬 원자 수는 볼츠만 식 N_x = N_0 e^{−(E_x−E_0)/kT} (40.7.2)를 따르는 수로 맞춰지고,
// 흡수로 그보다 많아진 원자는 평균 TAU 만에 자발 방출로 내려가고(광자는 아무 방향으로 나간다) 모자라면 열로 들뜬다.
// 밀도 반전을 켜면 펌프 램프가 바닥 상태 원자를 평균 TAU_P 만에 다시 들뜨게 하고(목표 들뜬 원자 수 PUMP) 들뜬 원자는 평균 TAU_SP 만에 자발 방출한다.
// 읽기 칸은 원자를 세어 얻은 N_x/N_0(진한 빨강), 흡수와 유도 방출 횟수, 거울 사이의 광자 수다.
// 장면 오른쪽(좁으면 아래) 도표는 두 준위에 놓인 원자를 점으로 쌓은 것이다. 온도를 바꾸거나 밀도 반전을 켜고 끄면 횟수를 0으로 돌린다.
// 학생이 알아내는 것 하나 "열평형에서는 들뜬 원자가 적어 흡수가 많고 빛이 불어나지 않으며, 밀도 반전일 때만 거울 사이 광자 수가 늘어난다."
// 오른쪽 위 그래프는 거울 사이 광자 수의 시간 기록(최근 30 s)이다. 아래 그래프는 열평형에서 센 (T, N_x/N_0) 점이다. "기록"은 연속 기록이라
// 켜 두면 1 s마다 점을 찍는다. "식 (40.7.2)"를 켜면(처음에는 꺼 둔다) e^{−(E_x − E_0)/kT} 곡선을 겹친다.
// 밀도 반전 중에는 온도가 쓰이지 않으므로 온도 slider를 막고 기록도 쉰다.
// ↺는 온도, 밀도 반전, 체크를 처음 값으로 돌리고 기록과 시간 기록을 지운다.
import { boltzmann, thermalExcited } from './atoms.js';
import { COLOR, tex } from '../../core/simkit.js';
import { stage, clock } from '../../core/simshell.js';
import { autoRecord } from '../../core/autorec.js';
import { paints, it, sb, halo, clamp, sig, wavePath, SERIF, plotFrame } from './scenery.js';

const ROWS = 3, COLS = 10, N = ROWS * COLS, DE = 2.0;          // 원자 배치, 두 준위 간격(eV)
const V = 260, P_HIT = 0.35, OUT = 0.3, TAU = 1.5, TAU_P = 2.0, TAU_SP = 8, PUMP = 24, AXIAL = 0.25, CAP = 160;
const ORANGE = COLOR.b, RED = COLOR.c;
const $ = id => document.getElementById(id);
const T = () => Number($('T').value), inv = () => $('inv').checked;
let S = null, G = null, atoms = [], photons = [], sparks = [], nAbs = 0, nStim = 0, time = 0, trace = [], recs = [], tt = 0;   // trace [시각, 광자 수], tt 시간 기록용 시계
const WIN = 30;   // 시간 기록 창(s)

stage($('scene'), k => {
  const { el, w, h } = k, K = clamp(Math.min(h, 0.6 * w) / 330, 0.85, 1.4), q = Math.sqrt(K), fs = 15 * q;
  paints(el, `<linearGradient id="mirror40" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6f7a84"/><stop offset="0.5" stop-color="#eef2f5"/><stop offset="1" stop-color="#8d97a1"/></linearGradient>
    <linearGradient id="half40" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b9c6d0"/><stop offset="1" stop-color="#e8eef2"/></linearGradient>
    <linearGradient id="lampOn40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff9d6"/><stop offset="1" stop-color="#F0E442"/></linearGradient>
    <linearGradient id="lampOff40" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f2"/><stop offset="1" stop-color="#d4d4cf"/></linearGradient>
    <radialGradient id="atom40" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#ffffff" stop-opacity="0.9"/><stop offset="1" stop-color="#c7d3dc" stop-opacity="0.7"/></radialGradient>
    <radialGradient id="hotatom40" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#fff6dc"/><stop offset="1" stop-color="#f3c776" stop-opacity="0.85"/></radialGradient>`);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg40)' });
  reads();
  const rb = document.querySelector('.readout').getBoundingClientRect(), box = $('scene').getBoundingClientRect();
  const rbt = rb.bottom - box.top, narrow = w < 560;
  // 거울 사이 공간. 넓으면 왼쪽 70 %, 좁으면 전체 폭. 오른쪽(좁으면 아래)에 원자 수 도표.
  const c0 = 28 * q, c1 = narrow ? w - 28 * q : (w < 800 ? 0.64 : 0.68) * w, top = rbt + 74 * q, bot = narrow ? top + 0.5 * (h - top) : h - 52 * q;
  const rowY = Array.from({ length: ROWS }, (_, i) => top + (bot - top) * (i + 0.5) / ROWS), colX = Array.from({ length: COLS }, (_, j) => c0 + 26 * q + (c1 - c0 - 52 * q) * (j + 0.5) / COLS);
  const cell = Math.min((bot - top) / ROWS, (c1 - c0) / COLS) * 0.8;
  S = { k, el, set: k.set, q, fs, w, h, c0, c1, top, bot, rowY, colX, cell, narrow };
  // 펌프 램프(위)
  S.lamp = el('rect', { x: c0 + 40 * q, y: top - 46 * q, width: c1 - c0 - 80 * q, height: 18 * q, rx: 9 * q, stroke: '#6b6b5a', 'stroke-width': 1.3 });
  S.lampText = halo(el('text', { x: (c0 + c1) / 2, y: top - 52 * q, 'text-anchor': 'middle', 'font-size': fs }));
  S.lampText.textContent = '펌프 램프';
  // 거울
  el('rect', { x: c0 - 14 * q, y: top - 14 * q, width: 14 * q, height: bot - top + 28 * q, rx: 3, fill: 'url(#mirror40)', stroke: '#3b4248', 'stroke-width': 1.5 });
  el('rect', { x: c1, y: top - 14 * q, width: 10 * q, height: bot - top + 28 * q, rx: 3, fill: 'url(#half40)', stroke: '#3b4248', 'stroke-width': 1.5 });
  halo(el('text', { x: c0 - 7 * q, y: bot + 34 * q, 'text-anchor': 'start', 'font-size': 13 * q, fill: '#444444' })).textContent = '거울';
  halo(el('text', { x: c1 + 5 * q, y: bot + 34 * q, 'text-anchor': 'middle', 'font-size': 13 * q, fill: '#444444' })).textContent = '부분 반사 거울';
  S.atomG = el('g'); S.phG = el('g');
  // 원자 수 도표
  const dx0 = narrow ? 40 * q : c1 + (w < 800 ? 24 : 70) * q, dx1 = w - 24 * q, dy0 = narrow ? bot + 70 * q : rbt + 70 * q, dy1 = narrow ? h - 24 * q : h - 70 * q;
  S.dia = { x0: dx0, x1: dx1, yx: dy0 + 0.25 * (dy1 - dy0), y0: dy0 + 0.85 * (dy1 - dy0) };
  for (const [y, name] of [[S.dia.yx, 'x'], [S.dia.y0, '0']]) {
    el('line', { x1: dx0 + 30 * q, y1: y, x2: dx1, y2: y, stroke: COLOR.ink, 'stroke-width': 2.2 });
    el('text', { x: dx0 + 24 * q, y: y + 5 * q, 'text-anchor': 'end', 'font-size': 18 * q }).innerHTML = `${it('E')}${sb(name)}`;
  }
  const mid = (S.dia.yx + S.dia.y0) / 2, ax = dx0 + 44 * q;
  el('line', { x1: ax, y1: S.dia.y0 - 4, x2: ax, y2: S.dia.yx + 4, stroke: COLOR.ink, 'stroke-width': 1.2 });
  const fsd = Math.min(fs, (dx1 - ax - 10 * q) / 9);
  el('text', { x: ax + 8 * q, y: mid - 4 * q, 'font-size': fsd }).innerHTML = `${it('E')}${sb('x')} − ${it('E')}${sb('0')}`;
  el('text', { x: ax + 8 * q, y: mid + fsd + 2 * q, 'font-size': fsd }).textContent = `= ${DE.toFixed(2)} eV`;
  S.pop = el('g');
  thermalize(); draw();
});

// 열평형 들뜬 원자 수에 맞게 원자를 고른다.
function thermalize() {
  const nx = inv() ? PUMP : thermalExcited(N, DE, T());
  const order = Array.from({ length: N }, (_, i) => i).sort(() => Math.random() - 0.5);
  atoms = Array.from({ length: N }, (_, i) => ({ r: Math.floor(i / COLS), c: i % COLS, up: false }));
  for (let i = 0; i < nx; i++) atoms[order[i]].up = true;
}
function target() { return inv() ? PUMP : thermalExcited(N, DE, T()); }
function nUp() { return atoms.filter(a => a.up).length; }

function inject() {
  photons.push({ r: Math.floor(Math.random() * ROWS), off: 0, x: S.c0 + 2, dir: 1, ph: 0 });
}

function emitSpont(a) {
  // 자발 방출. 대부분 옆으로 빠져나가고 AXIAL의 확률로 줄을 따라 간다.
  const x = S.colX[a.c], y = S.rowY[a.r];
  if (Math.random() < AXIAL && photons.length < CAP) photons.push({ r: a.r, off: (Math.random() - 0.5) * 10 * S.q, x, dir: Math.random() < 0.5 ? 1 : -1, ph: 0 });
  else { const ang = Math.random() * 2 * Math.PI; sparks.push({ x, y, ang, s: 0 }); }
}

function step(dt) {
  time += dt;
  const { colX, c0, c1, q } = S;
  // 광자 이동과 상호 작용
  const born = [];
  for (const p of photons) {
    const x0 = p.x;
    p.x += p.dir * V * dt; p.ph += V * dt;
    for (let c = 0; c < COLS; c++) {
      const ax = colX[c];
      if ((x0 - ax) * (p.x - ax) > 0 || x0 === ax) continue;
      if (Math.random() >= P_HIT) continue;
      const a = atoms[p.r * COLS + c];
      if (a.up) { a.up = false; nStim++; if (photons.length + born.length < CAP) born.push({ r: p.r, off: p.off + (Math.random() < 0.5 ? -1 : 1) * 7 * q, x: ax + p.dir, dir: p.dir, ph: p.ph }); }
      else { a.up = true; nAbs++; p.gone = true; break; }
    }
    if (p.gone) continue;
    if (p.x <= c0) { p.x = 2 * c0 - p.x; p.dir = 1; }
    if (p.x >= c1 && p.dir > 0) {
      if (Math.random() < OUT) { p.gone = true; sparks.push({ x: c1 + 10 * q, y: S.rowY[p.r] + p.off, ang: 0, s: 0, beam: true }); }
      else { p.x = 2 * c1 - p.x; p.dir = -1; }
    }
  }
  for (const b of born) b.off = clamp(b.off, -16 * q, 16 * q);
  photons = photons.filter(p => !p.gone).concat(born);
  // 열평형으로 돌아가기, 또는 펌프와 자발 방출
  const tgt = target();
  for (const a of atoms) {
    if (inv()) {
      if (a.up && Math.random() < dt / TAU_SP) { a.up = false; emitSpont(a); }
      else if (!a.up && nUp() < tgt && Math.random() < dt / TAU_P) a.up = true;
    } else {
      const n = nUp();
      if (a.up && n > tgt && Math.random() < dt / TAU) { a.up = false; emitSpont(a); }
      else if (!a.up && n < tgt && Math.random() < dt / TAU) a.up = true;
    }
  }
  for (const s of sparks) s.s += dt;
  sparks = sparks.filter(s => s.s < (s.beam ? 1.6 : 0.8));
  draw();
  return true;
}

function draw() {
  if (!S) return;
  const { el, q, cell, rowY, colX } = S;
  S.lamp.setAttribute('fill', inv() ? 'url(#lampOn40)' : 'url(#lampOff40)');
  // 원자. 옅은 공 안에 두 준위 선과 전자 점. 들뜬 원자는 공이 따뜻한 색이다.
  S.atomG.replaceChildren();
  const r = cell / 2, lw = 0.62 * cell, gap = 0.36 * cell;
  for (const a of atoms) {
    const x = colX[a.c], y = rowY[a.r];
    el('circle', { cx: x, cy: y, r, fill: a.up ? 'url(#hotatom40)' : 'url(#atom40)', stroke: '#9aa7b2', 'stroke-width': 1 }, S.atomG);
    el('line', { x1: x - lw / 2, y1: y - gap / 2, x2: x + lw / 2, y2: y - gap / 2, stroke: COLOR.ink, 'stroke-width': 1.6 }, S.atomG);
    el('line', { x1: x - lw / 2, y1: y + gap / 2, x2: x + lw / 2, y2: y + gap / 2, stroke: COLOR.ink, 'stroke-width': 1.6 }, S.atomG);
    el('circle', { cx: x, cy: y + (a.up ? -gap / 2 : gap / 2), r: 4.2 * q, fill: '#56B4E9', stroke: COLOR.ink, 'stroke-width': 1 }, S.atomG);
  }
  // 광자와 옆으로 나가는 광자, 오른쪽 거울을 나간 빛
  S.phG.replaceChildren();
  for (const p of photons) {
    el('path', { d: wavePath(34 * q, 11 * q, 5 * q, -p.ph / (11 * q) * 2 * Math.PI), transform: `translate(${p.x.toFixed(1)},${(rowY[p.r] + p.off).toFixed(1)}) rotate(${p.dir > 0 ? 0 : 180})`,
      fill: 'none', stroke: ORANGE, 'stroke-width': 2.4 * q, 'stroke-linecap': 'round' }, S.phG);
  }
  for (const s of sparks) {
    const d = (s.beam ? V : 160) * s.s, x = s.x + d * Math.cos(s.ang), y = s.y + d * Math.sin(s.ang), o = s.beam ? 1 - s.s / 1.6 : 1 - s.s / 0.8;
    el('path', { d: wavePath(26 * q, 9 * q, 4 * q, -d / 5), transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${(s.ang * 180 / Math.PI).toFixed(1)})`,
      fill: 'none', stroke: ORANGE, 'stroke-width': 2 * q, 'stroke-linecap': 'round', opacity: Math.max(0, o).toFixed(2) }, S.phG);
  }
  // 원자 수 도표. 준위 선 위에 원자를 점으로 쌓는다(한 줄 15개).
  S.pop.replaceChildren();
  const nx = nUp(), n0 = N - nx, { x0, x1, yx, y0 } = S.dia, sp = Math.min(14 * q, (x1 - x0 - 60 * q) / 15);
  const dots = (n, y) => { for (let i = 0; i < n; i++) el('circle', { cx: x0 + 62 * q + (i % 15) * sp, cy: y - 7 * q - Math.floor(i / 15) * sp, r: 0.4 * sp, fill: '#56B4E9', stroke: COLOR.ink, 'stroke-width': 0.8 }, S.pop); };
  dots(nx, yx); dots(n0, y0);
  halo(el('text', { x: x1, y: yx + 20 * q, 'text-anchor': 'end', 'font-size': S.fs }, S.pop)).innerHTML = `${it('N')}${sb('x')} = ${nx}`;
  halo(el('text', { x: x1, y: y0 + 20 * q, 'text-anchor': 'end', 'font-size': S.fs }, S.pop)).innerHTML = `${it('N')}${sb('0')} = ${n0}`;
  reads();
}

function reads() {
  const nx = atoms.filter(a => a.up).length, n0 = N - nx;
  $('rval').innerHTML = tex(`\\textcolor{#840025}{${n0 ? `N_x/N_0 = ${nx}/${n0} = ${sig(nx / n0)}` : `N_x/N_0 = ${nx}/0`}}`);
  $('T').disabled = inv();
  $('cval').innerHTML = tex(`\\text{흡수 } ${nAbs}\\quad\\text{유도 방출 } ${nStim}`);
  $('pval').innerHTML = tex(`\\text{광자 수 } ${photons.length}`);
  $('Tval').innerHTML = tex(`${sig(T())}\\ \\mathrm{K}`);
}

function reset() { photons = []; sparks = []; nAbs = 0; nStim = 0; time = 0; thermalize(); draw(); }
const ck = clock({ step(dt) { const r = step(dt); tt += dt; trace.push([tt, photons.length]); while (trace.length && trace[0][0] < tt - WIN) trace.shift(); graph(); return r; }, reset });

// 오른쪽 그래프. 위 광자 수의 시간 기록, 아래 기록한 N_x/N_0와 볼츠만 곡선
stage($('graphs'), k => { G = { k }; graph(); });
function graph() {
  if (!G) return;
  G.root?.remove();
  const Gk = G.k, root = Gk.el('g'), kk = { ...Gk, el: (n, a = {}, p = root) => Gk.el(n, a, p) }, { el, w, h } = kk;
  G.root = root;
  const Kg = clamp(Math.min(w, h) / 420, 1, 1.2), h1 = Math.round(0.46 * h), t1 = Math.max(WIN, tt), t0 = t1 - WIN;
  const top = [20, 40, 80, 160].find(v => v >= Math.max(0, ...trace.map(p => p[1])) * 1.05) ?? 160;
  const A = plotFrame(kk, { x: 0, y: 0, w, h: h1, xr: [t0, t1], yr: [0, top], K: Kg, yticks: [0, top / 2, top], xticks: [0, 10, 20, 30].map(v => v + Math.ceil(t0 / 10) * 10).filter(v => v <= t1 + 1e-9),
    xname: `${it('t')} (s)`, yname: '거울 사이 광자 수' });
  if (trace.length > 1) el('polyline', { points: trace.map(([t, n]) => `${A.gx(t).toFixed(1)},${A.gy(n).toFixed(1)}`).join(' '), fill: 'none', stroke: ORANGE, 'stroke-width': 2.2 * Kg, 'stroke-linejoin': 'round' }, A.g);
  A.frame();
  const B = plotFrame(kk, { x: 0, y: h1 + 6, w, h: h - h1 - 6, xr: [0, 10], yr: [0, 1], K: Kg, xticks: [0, 2, 4, 6, 8, 10], yticks: [0, 0.5, 1], yfmt: v => String(v),
    xname: `${it('T')} (10<tspan baseline-shift="super" font-size="0.7em">4</tspan> K)`, yname: `${it('N')}${sb('x')}/${it('N')}${sb('0')} (센 값)` });
  const ref = $('ref').checked;
  if (ref) {
    const pts = []; for (let i = 1; i <= 200; i++) { const Tk = 0.05 * i; pts.push(`${B.gx(Tk).toFixed(1)},${B.gy(boltzmann(DE, Tk * 1e4)).toFixed(1)}`); }
    el('polyline', { points: pts.join(' '), fill: 'none', stroke: '#009E73', 'stroke-width': 2.4 * Kg }, B.g);
  }
  for (const [Tk, r] of recs) el('circle', { cx: B.gx(Tk), cy: B.gy(r), r: 5.5 * Kg, fill: '#56B4E9', stroke: '#000000', 'stroke-width': 1.2 }, B.g);
  B.frame();
  const lx = B.L + 16 * Kg; let ly = B.T + 20 * Kg;
  const row = (mk, t) => { mk(lx, ly - 5 * Kg); el('text', { x: lx + 18 * Kg, y: ly, 'font-size': 14 * Kg, fill: COLOR.ink }).innerHTML = t; ly += 22 * Kg; };
  row((x, y) => el('circle', { cx: x, cy: y, r: 5.5 * Kg, fill: '#56B4E9', stroke: '#000000', 'stroke-width': 1.2 }), '열평형에서 센 값');
  if (ref) row((x, y) => el('line', { x1: x - 10 * Kg, x2: x + 10 * Kg, y1: y, y2: y, stroke: '#009E73', 'stroke-width': 2.4 * Kg }), `${it('e')}<tspan baseline-shift="super" font-size="0.75em">−(${it('E')}x − ${it('E')}0)/${it('kT')}</tspan> (40.7.2)`);
}
$('inject').addEventListener('click', () => { if (!S) return; inject(); if (!ck.running) ck.start(); draw(); });
$('T').addEventListener('input', () => { nAbs = 0; nStim = 0; if (!inv()) thermalize(); draw(); });
$('inv').addEventListener('change', () => { nAbs = 0; nStim = 0; draw(); });
$('ref').addEventListener('change', graph);
// 기록을 켜 두면 1 s마다 (T, 센 N_x/N_0)를 찍는다. 원자 수가 흔들리므로 같은 T에서도 점을 따로 남기고, 직전 점과 T, 값이 모두 같으면 건너뛴다.
autoRecord({ clock: ck, every: 1, ready: () => (inv() ? '밀도 반전을 끄면 기록' : nUp() === N ? '바닥 상태 원자가 없어 기록하지 않음' : ''), take() {
  const nx = nUp(), r = [T() / 1e4, nx / (N - nx)], last = recs[recs.length - 1];
  if (last && last[0] === r[0] && last[1] === r[1]) return false;
  recs.push(r); if (recs.length > 80) recs.shift(); graph(); return true;
} });
$('reset').addEventListener('click', () => {   // clock의 reset 다음. 설정과 기록까지 처음으로
  $('T').value = 10000; $('inv').checked = false; $('ref').checked = false; recs = []; trace = []; tt = 0;
  reset(); graph();
});
// 재생을 누르면 광자가 하나도 없을 때 하나를 넣는다.
$('play').addEventListener('click', () => { if (ck.running && !photons.length && S) inject(); });
reset();
