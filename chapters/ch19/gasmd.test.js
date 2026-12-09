// 19장 분자 시뮬레이션 엔진(gasmd.js) 시험. 기댓값은 교재 식으로 따로 손계산한 숫자다(R = 8.31 J/mol·K).
import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGas, place, sameSpeed, maxwellVel, isotropize, scaleVel, step, sumV2, speedOf, scatter } from './gasmd.js';
import { R, rng, vrms } from './kinetic.js';

const rel = (x, y, e) => assert.ok(Math.abs(x - y) <= e * Math.abs(y), `${x} vs ${y} (rel ${e})`);

test('moving wall: v′ = 2u − v and the gas loses the work it does', () => {
  const g = makeGas({ N: 1, L: [1, 1, 1] });
  g.x.set([0.5, 0.999, 0.5]); g.v.set([0, 500, 0]);
  const out = step(g, 1e-5, { piston: 10 });
  rel(g.v[1], -480, 1e-12);                           // 2(10) − 500
  rel(out.work, 0.5 * (500 ** 2 - 480 ** 2), 1e-12);  // 9800 J per kg
  const h = makeGas({ N: 1, L: [1, 1, 1] });          // pushed piston speeds the molecule up
  h.x.set([0.5, 0.999, 0.5]); h.v.set([0, 500, 0]);
  step(h, 1e-5, { piston: -10 });
  rel(h.v[1], -520, 1e-12);
});

// rms 쪽. 점 하나 0.0100 mol, 빗금 벽 A = 0.300 m × 0.300 m, 가로 L_x = V/A. 벽이 받은 충격량의 시간 평균으로 잰 압력이
// p = nRT/V (19.2.1) = nMv_rms²/3V (19.3.4)와 맞는지 본다. 기댓값은 손계산
//   N₂ 300 K, 1.00 mol, 0.0270 m³ → 92.3 kPa, v_rms 517 m/s
//   H₂ 1000 K, 0.50 mol, 0.0540 m³ → 76.9 kPa, v_rms 3513 m/s
//   SO₂ 80 K, 4.00 mol, 0.0090 m³ → 295.5 kPa, v_rms 176 m/s
test('pressure measured from wall impulses (rms page)', () => {
  for (const [M, T, n, V, p, v] of [[28.0e-3, 300, 1, 0.027, 92.33e3, 516.8], [2.02e-3, 1000, 0.5, 0.054, 76.94e3, 3513], [64.1e-3, 80, 4, 0.009, 295.47e3, 176.4]]) {
    const N = Math.round(n / 0.01), rand = rng(5), g = makeGas({ N, L: [V / 0.09, 0.3, 0.3] });
    place(g, rand); maxwellVel(g, Math.sqrt(R * T / M), rand); isotropize(g, vrms(T, M));
    rel(Math.sqrt(sumV2(g) / N), v, 0.002);
    let J = 0;
    const t = 0.3, dt = 1e-4;
    for (let s = 0; s < t / dt; s++) step(g, dt, { onWall: (a, side, dv) => { if (a === 0 && side === 1) J += dv; } });
    rel((n / N) * M * J / (0.09 * t), p, 0.04);
    rel(Math.sqrt(sumV2(g) / N), v, 0.002);           // elastic walls keep every speed
  }
});

test('scaling speeds by √(T₂/T₁) gives the new rms speed (19.3.5)', () => {
  const rand = rng(1), g = makeGas({ N: 100, L: [0.3, 0.3, 0.3] });
  maxwellVel(g, 1, rand); isotropize(g, vrms(300, 28e-3));
  scaleVel(g, Math.sqrt(1000 / 300));
  rel(Math.sqrt(sumV2(g) / 100), 943.6, 0.001);      // √(3·8.31·1000/0.028)
  scaleVel(g, Math.sqrt(28.0 / 2.02));                // same T, N₂ → H₂
  rel(Math.sqrt(sumV2(g) / 100), 3513, 0.001);
});

// speeds 쪽. 처음에 모든 분자가 같은 속력 517 m/s(N₂, 300 K의 v_rms)이면 충돌한 뒤 속력이 퍼져 맥스웰 분포가 된다.
// 손계산(19.6.1을 erf로 적분) 600–900 m/s 0.229, 400–600 m/s 0.359, v_avg = √(8RT/πM) = 476 m/s (19.6.5)
test('collisions turn one speed into the Maxwell distribution (speeds page)', () => {
  const M = 28e-3, T = 300, N = 400, rand = rng(9), g = makeGas({ N, L: [1, 1, 1], r: 0.02 });
  place(g, rand); sameSpeed(g, vrms(T, M), rand);
  const E0 = sumV2(g);
  // 충돌을 끄면 속력이 하나도 바뀌지 않는다.
  for (let s = 0; s < 100; s++) step(g, 1 / 60 * 0.8 / 517, { collide: false });
  for (let i = 0; i < N; i++) rel(speedOf(g, i), 516.8, 1e-4);
  // 충돌을 켜고 분자 하나당 5번 넘게 부딪친 뒤 30번 찍어 평균한다.
  while (2 * g.collisions / N < 5) step(g, 1 / 60 * 0.8 / 517, { collide: true });
  let fA = 0, fB = 0, avg = 0;
  for (let k = 0; k < 30; k++) {
    for (let s = 0; s < 6; s++) step(g, 1 / 60 * 0.8 / 517, { collide: true });
    const sp = Array.from({ length: N }, (_, i) => speedOf(g, i));
    fA += sp.filter(v => v >= 600 && v <= 900).length / N / 30;
    fB += sp.filter(v => v >= 400 && v <= 600).length / N / 30;
    avg += sp.reduce((a, b) => a + b, 0) / N / 30;
  }
  rel(sumV2(g), E0, 1e-9);                            // elastic collisions keep the energy, so v_rms stays 517 m/s
  assert.ok(Math.abs(fA - 0.229) < 0.03, `600–900: ${fA}`);
  assert.ok(Math.abs(fB - 0.359) < 0.03, `400–600: ${fB}`);
  rel(avg, 476.2, 0.02);
});

// adiabatic 쪽. 아르곤 1.00 mol, 단면 0.100 m², V_i = 0.0100 m³, T_i = 400 K, 분자 150개, 피스톤 10 m/s(화면 20 s).
// 손계산 단열(19.9.4) T = 400(V_i/V)^(2/3) → V = 0.0200 m³ 252 K, 0.0300 m³ 192 K, 압축 0.0070 m³ 507 K.
// 등온 W = nRT ln(V_f/V_i) = 8.31·400·ln 3 = 3652 J이고 ΔE_int = 0이라 열역학 제1법칙에서 Q = W다.
function cylinder(seed) {
  const M = 39.9e-3, side = Math.sqrt(0.1), rand = rng(seed), g = makeGas({ N: 150, L: [side, 0.1, side], r: 0.004, inset: false });
  place(g, rand); maxwellVel(g, 1, rand); isotropize(g, vrms(400, M));
  return { g, T: () => M * sumV2(g) / (3 * R * 150), J: e => e * M / 150 };
}
function run(c, Vf, u, opt, at = []) {
  const dt = 1e-3 / 60, seen = {};
  let W = 0, Q = 0;
  while (Math.abs(c.g.L[1] * 0.1 - Vf) > 1e-9) {
    const left = (Vf / 0.1 - c.g.L[1]) / u, o = step(c.g, Math.min(dt, left), { collide: true, piston: u, ...opt });
    W += o.work; Q += o.heat;
    for (const V of at) if (!(V in seen) && c.g.L[1] * 0.1 >= V) seen[V] = c.T();
  }
  return { T: c.T(), W: c.J(W), Q: c.J(Q), seen };
}
test('adiabatic expansion cools the gas along TV^(γ−1) = constant (adiabatic page)', () => {
  const r = run(cylinder(21), 0.03, 10, { rough: true }, [0.02]);
  rel(r.seen[0.02], 252.0, 0.04);
  rel(r.T, 192.3, 0.04);
  assert.equal(r.Q, 0);
  rel(r.W, 1.5 * 8.31 * (400 - r.T), 1e-6);           // W = −ΔE_int = nC_V(T_i − T), Q = 0
  const c = run(cylinder(22), 0.007, -10, { rough: true });
  rel(c.T, 507.4, 0.04);
});
test('the same expansion touching a 400 K reservoir stays at 400 K and takes in Q = W', () => {
  const r = run(cylinder(21), 0.03, 10, { thermal: Math.sqrt(8.31 * 400 / 39.9e-3) });
  rel(r.W, 3652, 0.12);
  rel(r.Q, 3652, 0.2);
  rel(r.T, 400, 0.2);
});

// 단열 팽창 쪽처럼 분자 2000개(그리는 150개는 서로 충돌, 나머지 1850개는 scatter)로 30 s(화면) 동안 0.0100 → 0.0300 m³, 멈춘 뒤 1 s 더.
// 교재 손계산 T_f = 400·3^(−2/3) = 192.3 K, 등온이면 Q = nRT ln 3 = 8.31·400·1.0986 = 3652 J.
function run2000(opt, seed) {
  const M = 39.9e-3, SLOW = 2e-3, rand = rng(seed), mk = (N, r) => {
    const g = makeGas({ N, L: [Math.sqrt(0.1), 0.1, Math.sqrt(0.1)], r, inset: false });
    place(g, rand); maxwellVel(g, 1, rand); isotropize(g, vrms(400, M)); return g;
  };
  const gv = mk(150, 0.004), gh = mk(1850, 0.004), dt = SLOW / 60, u = 0.2 / (30 * SLOW), p = 1 - Math.exp(-2e4 * dt);
  let W = 0, Q = 0, k = 0;
  const Tnow = () => M * (sumV2(gv) + sumV2(gh)) / (3 * 8.31 * 2000), last = [];
  while (gv.L[1] < 0.3 - 1e-12 || k++ < 60) {
    const uu = Math.min(u, (0.3 - gv.L[1]) / dt);
    scatter(gh, p, rand);
    const a = step(gv, dt, { collide: true, piston: uu, rand, ...opt }), b = step(gh, dt, { piston: uu, rand, ...opt });
    gh.L[1] = gv.L[1]; W += a.work + b.work; Q += a.heat + b.heat;
    last.push(Tnow()); if (last.length > 60) last.shift();
  }
  const J = x => x * M / 2000;
  return { T: last.reduce((s, x) => s + x, 0) / last.length, W: J(W), Q: J(Q) };   // T는 화면처럼 마지막 1 s(60걸음) 평균
}
test('scatter keeps every speed and the energy', () => {
  const rand = rng(4), g = makeGas({ N: 50, L: [1, 1, 1] });
  maxwellVel(g, 300, rand);
  const s0 = Array.from({ length: 50 }, (_, i) => speedOf(g, i)), e0 = sumV2(g);
  scatter(g, 1, rand);
  for (let i = 0; i < 50; i++) rel(speedOf(g, i), s0[i], 1e-12);
  rel(sumV2(g), e0, 1e-12);
});
test('2000 molecules (adiabatic page) give T_f = 192 K and Q = 3652 J within 3 %', () => {
  const a = run2000({ rough: true }, 21);
  rel(a.T, 192.3, 0.03);
  const b = run2000({ thermal: Math.sqrt(8.31 * 400 / 39.9e-3) }, 21);
  rel(b.T, 400, 0.04);
  rel(b.Q, 3652, 0.05);
  rel(b.W, 3652, 0.05);
});
