// 19장 "압력, 온도, rms 속력" 시뮬레이션(공용 틀 core/simshell.js). 한 변 L = 0.30 m인 정육면체 상자에 기체 n = 1.00 mol이 들어 있고
// 상자 벽은 온도 T로 유지된다. 상자 안에 분자 40개를 그린다. 분자끼리의 충돌은 교재처럼 무시하고 벽과는 탄성 충돌한다(교재 19.3).
// 분자 속도는 맥스웰 분포에서 뽑은 뒤 40개의 rms 속력이 v_rms = √(3RT/M) (19.3.5)과 같아지게 한 배율을 곱한다.
// 빗금 친 오른쪽 벽에 분자가 부딪칠 때마다 그 자리가 주황으로 반짝인다. 흰 분자 m 하나는 속도 v(파랑) 화살표를 달고,
// 오른쪽 벽에 부딪치면 벽에 넘겨준 운동량 2mv_x(주황) 화살표가 벽 밖에 잠깐 보인다(화살표 길이는 v_x에 비례).
// 상자 위 압력계는 p = nMv_rms²/(3V) (19.3.4)를 가리킨다. 왼쪽 온도계의 붉은 기둥 끝을 끌거나 slider로 T를 바꾼다.
// T를 바꾸면 모든 분자 속도에 √(T_new/T_old)를 곱하고 기체를 바꾸면 √(M_old/M_new)를 곱한다(방향은 그대로).
// 오른쪽은 지금 온도에서 교재 표 19.3.1의 일곱 기체의 v_rms 막대와 분자 하나의 평균 병진 운동에너지 K_avg = (3/2)kT (19.4.2) 막대다.
// 고른 기체 막대를 진하게 칠하고, 막대나 화학식을 누르면 그 기체로 바뀐다.
// 분자는 실제 속력으로 실제 크기의 상자를 움직이고 시간만 느리게 돌린다(화면 1 s = 실제 0.5 ms, t 읽기는 실제 시간).
// 상자·글자·화살표는 장면 크기에 맞춰 함께 키운다(배율 K).
import { GASES, vrms, pressure, kavg, rng, sampleVelocities, rmsOf } from './kinetic.js';
import { COLOR, tex, fmt } from '../../core/simkit.js';
import { stage, clock, bigArrow } from '../../core/simshell.js';
import { paints, cube, cubeBack, cubeFront, swarm, thermometer, dragger, setSlider, plotFrame, qname, sub, halo, sym, clamp, SERIF } from './scenery.js';

const N = 40, L = 0.30, V = L ** 3, n = 1.0, SLOW = 5e-4, P_MAX = 400;   // 화면 1 s = 실제 SLOW s, 압력계 눈금 끝 400 kPa
const $ = id => document.getElementById(id);
const T = () => Number($('T').value), gas = () => GASES.find(g => g.key === $('gas').value);
let t = 0, Tnow = T(), Mnow = gas().M, seed = 1;   // 분자 속도가 지금 맞춰진 온도와 몰질량
let S = null, G = null, mol = null, kick = null;   // 장면, 그래프, 분자들, 흰 분자가 벽에 넘겨준 운동량 화살표
let pos = [], vel = [];
const drag = { scene: dragger($('scene')), graphs: dragger($('graphs')) };
resetMolecules();

stage($('scene'), k => {
  const { el, set, w, h } = k, K = clamp(Math.min(h, 0.75 * w) / 240, 1, 1.8), q = Math.sqrt(K);
  paints(el);
  el('rect', { x: 0, y: 0, width: w, height: h, fill: 'url(#bg)' });
  // 왼쪽에 온도계, 가운데에 상자, 오른쪽에 2mv_x 화살표 자리. 상자 윗면은 읽기 카드(높이 약 128 px) 아래에 둔다.
  const CARD = 128, thx = 26 + 12 * q, xL = thx + 50 * q, right = Math.min(100 * K, 0.22 * w), bot = 34 * q;
  const Sz = Math.max(60, Math.min((h - CARD - 14 - bot) / 1.24, (w - xL - right) / 1.34));
  const x0 = xL + Math.max(0, (w - xL - right - 1.34 * Sz) / 2), y0 = h - bot, C = cube(x0, y0, Sz);
  // 실험대
  el('rect', { x: x0 - 16 * q, y: y0 - 2, width: C.W + 32 * q, height: 7 * q, rx: 2, fill: '#c9ced3', stroke: '#9aa2a9' });
  cubeBack(el, C);
  const molLayer = el('g'), flashLayer = el('g');
  cubeFront(el, C);
  // 압력계. 윗면 뒤쪽 오른편에 관을 세우고 그 위에 둥근 눈금판을 단다. 0에서 400 kPa까지 270°.
  const [px, py] = C.P(0.84, 1, 0.16), pipe = 0.06 * Sz, rg = Math.min(0.22 * Sz, (py - pipe - 14) / 2), cy = py - pipe - rg;
  el('rect', { x: px - 5 * q, y: cy, width: 10 * q, height: py - cy + 2, fill: 'url(#steel)', stroke: '#6f7a84', 'stroke-width': 1 });
  el('circle', { cx: px, cy, r: rg + 4 * q, fill: '#59636c' });
  el('circle', { cx: px, cy, r: rg, fill: 'url(#dial)', stroke: '#2f363d', 'stroke-width': 1.2 });
  const ang = p => (-225 + 270 * p / P_MAX) * Math.PI / 180;
  for (let p = 0; p <= P_MAX; p += 50) {
    const a = ang(p), r1 = rg * (p % 100 ? 0.86 : 0.8), r2 = rg * 0.94;
    el('line', { x1: px + r1 * Math.cos(a), y1: cy + r1 * Math.sin(a), x2: px + r2 * Math.cos(a), y2: cy + r2 * Math.sin(a), stroke: '#2f363d', 'stroke-width': p % 100 ? 1 : 1.6 });
    if (p % 100 === 0) el('text', { x: px + 0.58 * rg * Math.cos(a), y: cy + 0.58 * rg * Math.sin(a) + 0.09 * rg, 'text-anchor': 'middle', 'font-size': 0.25 * rg, fill: '#2f363d' }).textContent = p;
  }
  el('text', { x: px, y: cy + 0.66 * rg, 'text-anchor': 'middle', 'font-size': 0.21 * rg, fill: '#555555' }).textContent = 'kPa';
  const needle = el('line', { x1: px, y1: cy, stroke: COLOR.ink, 'stroke-width': 2.2 * q, 'stroke-linecap': 'round' });
  el('circle', { cx: px, cy, r: 3.5 * q, fill: COLOR.ink });
  // 상자 아래 글. 앞 모서리 길이 L과 기체의 몰수 n.
  const it = s => `<tspan font-style="italic" font-family="${SERIF}" font-size="1.12em">${s}</tspan>`;
  halo(el('text', { x: x0 + C.W / 2, y: y0 + 25 * q, 'text-anchor': 'middle', 'font-size': 16 * q, fill: '#2b3138' })).innerHTML =
    `${it('L')} = 0.30 m<tspan dx="${(1.6 * 16 * q).toFixed(0)}">${it('n')} = 1.00 mol</tspan>`;
  // 온도계. 붉은 기둥 끝을 위아래로 끈다.
  const th = thermometer(el, { x: thx, top: CARD + 22, bottom: h - 12, lo: 0, hi: 1000, ticks: [0, 200, 400, 600, 800, 1000], K });
  halo(el('text', { x: thx, y: CARD + 12, 'text-anchor': 'middle', 'font-size': 15 * q, fill: '#3a4148' })).innerHTML = `${it('T')} (K)`;
  drag.scene(th.grip, (X, Y) => setSlider($('T'), th.Tof(Y)));
  // 흰 분자의 v 화살표와 벽에 넘겨준 2mv_x 화살표
  const vArr = bigArrow(k, COLOR.vel, { bw: 5 * K, hl: 12 * K, hw: 15 * K }), kArr = bigArrow(k, COLOR.b, { bw: 6 * K, hl: 14 * K, hw: 17 * K });
  const vLab = halo(sym(el, 'v', { 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.vel, 'text-anchor': 'middle' }));
  const kLab = halo(sym(el, `<tspan font-style="normal">2</tspan>mv<tspan dy="0.3em" font-size="0.68em">x</tspan>`, { 'font-size': 20 * q, 'font-weight': 700, fill: COLOR.b, 'text-anchor': 'middle' }));
  const mLab = halo(sym(el, 'm', { 'font-size': 17 * q, fill: COLOR.ink, 'text-anchor': 'middle' }));
  const flashes = Array.from({ length: 30 }, () => el('circle', { r: 0, fill: 'none', stroke: COLOR.b, 'stroke-width': 2.5, opacity: 0 }, flashLayer));
  S = { el, set, K, q, C, Sz, molLayer, needle, ang, px, cy, rg, th, vArr, kArr, vLab, kLab, mLab, flashes, fi: 0, right };
  mol = swarm(el, molLayer, C, { r: 0.027 * Sz });
  mol.reset(pos, vel, i => i === 0 ? { fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2 } : null);
  for (const f of S.flashes) f.age = 9;
  draw();
});

stage($('graphs'), k => {
  const { el, w, h } = k, Kg = clamp(Math.min(w, h) / 420, 1, 1.35);
  const labs = 22 * Kg, half = (h - 2 * labs - 18 * Kg) / 2;
  const top = plotFrame(k, { x: 0, y: 0, w, h: half, xr: [0, 7], yr: [0, 4000], xticks: [], yticks: [0, 1000, 2000, 3000, 4000],
    yname: qname(sub('v', 'rms'), 'm/s'), color: COLOR.c, K: Kg });
  const bot = plotFrame(k, { x: 0, y: half + labs + 10 * Kg, w, h: half, xr: [0, 7], yr: [0, 25], xticks: [], yticks: [0, 5, 10, 15, 20, 25],
    yname: qname(sub('K', 'avg'), '10<tspan baseline-shift="super" font-size="0.72em">−21</tspan> J'), K: Kg });
  const bars = [];
  for (const [P, row] of [[top, 1], [bot, 2]]) {
    const list = GASES.map((g, i) => {
      const X = P.gx(i + 0.5), bw = 0.56 * (P.gx(1) - P.gx(0));
      const r = el('rect', { x: X - bw / 2, width: bw, style: 'cursor: pointer' }, P.g);
      const f = el('text', { x: X, y: P.B + 18 * Kg, 'text-anchor': 'middle', 'font-size': 15 * Kg, style: 'cursor: pointer' });
      f.textContent = g.sub;
      for (const e of [r, f]) e.addEventListener('pointerdown', () => { $('gas').value = g.key; $('gas').dispatchEvent(new Event('input')); });
      if (row === 2) el('text', { x: X, y: P.B + 18 * Kg + 17 * Kg, 'text-anchor': 'middle', 'font-size': 13 * Kg, fill: '#555555' }).textContent = (g.M * 1000).toFixed(g.M < 0.01 ? (g.M < 0.003 ? 2 : 1) : 1);
      return { r, f };
    });
    P.frame();
    bars.push(list);
  }
  const mrow = el('text', { x: 2, y: bot.B + 18 * Kg + 17 * Kg, 'font-size': 12 * Kg, fill: '#555555' });
  mrow.innerHTML = `<tspan font-style="italic" font-family="${SERIF}" font-size="1.1em">M</tspan> (g/mol)`;
  G = { top, bot, bars };
  draw();
});

// 처음으로. 분자 위치는 상자 안 아무 곳, 속도는 맥스웰 분포에서 뽑아 rms가 지금의 v_rms가 되게 맞춘다. 같은 씨앗이면 같은 분자들이다.
function resetMolecules() {
  const rand = rng(seed);
  pos = Array.from({ length: N }, () => [rand(), rand(), rand()]);
  vel = sampleVelocities(N, T(), gas().M, rand);
  const f = vrms(T(), gas().M) / rmsOf(vel);
  for (const v of vel) for (let a = 0; a < 3; a++) v[a] *= f;
  Tnow = T(); Mnow = gas().M;
  mol?.reset(pos, vel, i => i === 0 ? { fill: '#ffffff', stroke: COLOR.ink, 'stroke-width': 2 } : null);
}
// 온도나 기체가 바뀌면 속도 크기만 바꾼다. 3RT/M에 비례하는 v²의 평균이 새 값이 된다.
function rescale() {
  const f = Math.sqrt((T() / Tnow) * (Mnow / gas().M));
  for (const v of vel) for (let a = 0; a < 3; a++) v[a] *= f;
  Tnow = T(); Mnow = gas().M;
}

function draw() {
  if (!S || !G) return;
  const g = gas(), v = vrms(T(), g.M), p = pressure(n, g.M, v, V) / 1000, K = S.K, q = S.q;
  mol.draw();
  S.th.set(T());
  const a = S.ang(Math.min(p, P_MAX)), r = 0.78 * S.rg;
  S.set(S.needle, { x2: S.px + r * Math.cos(a), y2: S.cy + r * Math.sin(a) });
  // 흰 분자 m과 속도 화살표. 속도 1000 m/s가 화면 30K px(최대 90K px).
  const [X, Y] = mol.at(0), u = vel[0], sp = Math.hypot(...u);
  const dX = u[0] * S.Sz - u[2] * S.C.dx, dY = -u[1] * S.Sz - u[2] * S.C.dy, dl = Math.hypot(dX, dY) || 1;
  const len = Math.min(90 * K, 30 * K * sp / 1000), rr = mol.r * 1.2;
  S.vArr.set(X + dX / dl * rr, Y + dY / dl * rr, X + dX / dl * (rr + len), Y + dY / dl * (rr + len));
  S.set(S.vLab, { x: X + dX / dl * (rr + len + 16 * q), y: Y + dY / dl * (rr + len + 16 * q) + 7 * q });
  S.vLab.style.display = len < 12 ? 'none' : '';
  S.set(S.mLab, { x: X - dX / dl * 18 * q, y: Y - dY / dl * 18 * q + 6 * q });
  // 벽에 넘겨준 운동량 2mv_x. 부딪친 뒤 0.8 s 동안 보인다.
  const show = kick && kick.age < 0.8;
  S.kArr.g.style.display = S.kLab.style.display = show ? '' : 'none';
  if (show) {
    const L2 = Math.min(S.right - 14 * q, 2 * 30 * K * kick.vx / 1000);
    S.kArr.set(kick.X, kick.Y, kick.X + L2, kick.Y);
    S.set(S.kLab, { x: kick.X + Math.max(L2, 30 * q) / 2, y: kick.Y - 14 * K });
    S.kArr.g.style.opacity = S.kLab.style.opacity = String(Math.min(1, 2.5 * (0.8 - kick.age)));
  }
  for (const f of S.flashes) {
    const on = f.age < 0.35;
    f.setAttribute('opacity', on ? (0.9 * (1 - f.age / 0.35)).toFixed(2) : 0);
    if (on) f.setAttribute('r', (3 * q + 10 * q * f.age / 0.35).toFixed(1));
  }
  // 막대
  G.bars[0].forEach(({ r, f }, i) => {
    const vi = vrms(T(), GASES[i].M), on = GASES[i] === g;
    r.setAttribute('y', G.top.gy(vi).toFixed(1)); r.setAttribute('height', (G.top.B - G.top.gy(vi)).toFixed(1));
    r.setAttribute('fill', on ? COLOR.c : '#dcc0c7');
    f.setAttribute('font-weight', on ? 700 : 400); f.setAttribute('fill', on ? COLOR.c : COLOR.ink);
  });
  const kv = kavg(T()) * 1e21;
  G.bars[1].forEach(({ r, f }, i) => {
    const on = GASES[i] === g;
    r.setAttribute('y', G.bot.gy(kv).toFixed(1)); r.setAttribute('height', (G.bot.B - G.bot.gy(kv)).toFixed(1));
    r.setAttribute('fill', on ? '#4a525a' : '#c4c9ce');
    f.setAttribute('font-weight', on ? 700 : 400);
  });
  $('vval').innerHTML = tex(`\\textcolor{#840025}{v_{rms} = ${fmt(v, 0)}\\ \\mathrm{m/s}}`);
  $('pval').innerHTML = tex(`p = ${fmt(p, 1)}\\ \\mathrm{kPa}`);
  $('kval').innerHTML = tex(`K_{avg} = ${fmt(kv, 2)}\\times10^{-21}\\ \\mathrm{J}`);
  $('tval').innerHTML = tex(`t = ${fmt(t * SLOW * 1000, 2)}\\ \\mathrm{ms}`);
  $('Tval').innerHTML = tex(`${T()}\\ \\mathrm{K}`);
}

function reset() {
  t = 0; kick = null;
  if (S) for (const f of S.flashes) f.age = 9;
  resetMolecules(); draw();
}
clock({
  step(dt) {
    dt = Math.max(0, dt);   // 첫 프레임의 dt가 조금 음수일 수 있다
    t += dt;
    if (S) for (const f of S.flashes) f.age += dt;
    if (kick) kick.age += dt;
    mol?.step(dt * SLOW, L, (i, vx) => {
      if (!S) return;
      const [, y, z] = pos[i], pad = mol.r / S.Sz, [X, Y] = S.C.P(1, pad + (1 - 2 * pad) * y, z);
      const f = S.flashes[S.fi++ % S.flashes.length];
      f.age = 0; f.setAttribute('cx', X.toFixed(1)); f.setAttribute('cy', Y.toFixed(1));
      if (i === 0) kick = { X: X + 3, Y, vx, age: 0 };
    });
    draw();
    return true;
  },
  reset,
});
$('T').addEventListener('input', () => { rescale(); draw(); });
$('gas').addEventListener('input', () => { rescale(); draw(); });
reset();
