import test from 'node:test';
import assert from 'node:assert/strict';
import { E_CHARGE, M_E, N_CU, currentDensity, current, resistance, ohmCurrent, rhoAt, driftSpeed, rhoFree, METALS, sig, sigText } from './current.js';

const near = (x, y, r = 1e-9) => assert.ok(Math.abs(x - y) <= r * Math.abs(y) + 1e-30, `${x} vs ${y}`);
const metal = k => METALS.find(m => m.key === k);

test('current density and current in copper (26.2.4, 26.2.2)', () => {
  near(currentDensity(N_CU, 4e-5), 5.4336e5);      // default v_d
  near(current(5.4336e5, 1e-6), 0.54336);           // A = 1 mm²
  near(currentDensity(N_CU, 2e-4), 2.7168e6);      // largest v_d
  near(current(2.7168e6, 10e-6), 27.168);           // A = 10 mm²
  near(current(currentDensity(N_CU, 1e-5), 0.1e-6), 0.013584);
  near(currentDensity(N_CU, 0), 0);
});

test('resistance of a wire (26.3.9, 26.3.1)', () => {
  const R = resistance(1.69e-8, 2, 0.5e-6);
  near(R, 0.0676); near(ohmCurrent(0.5, R), 7.3964497, 1e-7);
  near(resistance(10.6e-8, 10, 0.05e-6), 21.2);    // platinum, longest and thinnest
  near(resistance(1.62e-8, 0.5, 2e-6), 0.00405);    // silver, shortest and thickest
});

test('resistivity against temperature (26.3.10)', () => {
  const cu = metal('copper'), fe = metal('iron'), mn = metal('manganin');
  near(rhoAt(cu.rho, cu.alpha, 293), 1.69e-8);
  near(rhoAt(cu.rho, cu.alpha, 500), 3.194269e-8, 1e-7);
  near(rhoAt(fe.rho, fe.alpha, 200), 3.82844e-8, 1e-7);
  near(rhoAt(mn.rho, mn.alpha, 800), 4.8248876e-8, 1e-7);
  for (const m of METALS) assert.ok(rhoAt(m.rho, m.alpha, 200) > 0);
});

test('free-electron model (26.4.2, 26.4.5)', () => {
  near(E_CHARGE, 1.60e-19); near(M_E, 9.11e-31);
  near(rhoFree(2.48e-14), 1.69013e-8, 1e-5);
  near(driftSpeed(0.1, 2.48e-14), 4.35565e-4, 1e-5);   // V = 0.1 V over L = 1 m
  near(driftSpeed(-0.05, 2.48e-14), -2.177826e-4, 1e-5);
  near(current(currentDensity(N_CU, driftSpeed(0.1, 2.48e-14)), 1e-6), 5.91672, 1e-5);
  near(driftSpeed(0.02, 2.48e-14), 8.71131e-5, 1e-5);
  // R = V/i does not depend on V
  const i = V => current(currentDensity(N_CU, driftSpeed(V, 2.48e-14)), 1e-6);
  near(0.1 / i(0.1), 0.0169013, 1e-5); near(-0.03 / i(-0.03), 0.0169013, 1e-5);
});

test('three significant figures', () => {
  assert.equal(sig(5.4336e5), '5.43\\times10^{5}');
  assert.equal(sig(0.54336), '0.543');
  assert.equal(sig(27.168), '27.2');
  assert.equal(sigText(-4.35565e-4), '−4.36×10⁻⁴');
});

import { DOT_N, DOT_Q, carrierBox, stepCarriers, drudeGas, stepDrude, resetDrude, tauMeasured, driftMeasured } from './current.js';

test('26-1 counting dots through the middle section gives i = neAv_d (26.1.1, 26.2.4)', () => {
  near(DOT_N, 2.1225e19); near(DOT_Q, 3.396);
  // 무작위 운동 없이(u = 0) 세면 Δq/Δt가 neAv_d에 맞는다. 기본값 A = 4 mm², v_d = 4×10⁻⁵ m/s: 2.17 A
  const run = (A, vd, u, T, seed = 7) => { const b = carrierBox({ A, L: 6e-3, u, tau: 6, seed }); let N = 0; for (let t = 0; t < T; t += 0.5) N += stepCarriers(b, 0.5, vd); return N * DOT_Q / T; };
  near(run(4e-6, 4e-5, 0, 3000), 2.17344, 0.01);
  // 끝값 A = 1 mm², v_d = 2×10⁻⁴ m/s: 2.72 A
  near(run(1e-6, 2e-4, 0, 3000), 2.7168, 0.01);
  // A = 10 mm², v_d = 5×10⁻⁶ m/s: 0.679 A
  near(run(10e-6, 5e-6, 0, 6000), 0.6792, 0.02);
  // 무작위 운동이 있어도 오래 세면 같은 값(평균 0)
  near(run(4e-6, 4e-5, 3e-4, 8000), 2.17344, 0.05);
  // 유동이 없으면 0 근처
  assert.ok(Math.abs(run(4e-6, 0, 3e-4, 4000)) < 0.15);
});

test('26-3 free-electron collisions give τ, v_d = eEτ/m, ρ = m/(e²nτ) (26.4.2, 26.4.5)', () => {
  // 1/τ = 4×10¹³ s⁻¹(τ = 2.5×10⁻¹⁴ s), V = 0.05 V, L = 1 m: v_d = 2.20×10⁻⁴ m/s, ρ = 1.68×10⁻⁸ Ω·m
  const g = drudeGas({ tau: 2.5e-14 });
  for (let i = 0; i < 400; i++) stepDrude(g, 2.5e-15);
  resetDrude(g);
  for (let i = 0; i < 4000; i++) stepDrude(g, 2.5e-15);
  const a = 1.6e-19 * 0.05 / 9.11e-31;
  near(tauMeasured(g), 2.5e-14, 0.03);
  near(driftMeasured(g, a), 2.19539e-4, 0.03);
  near(rhoFree(tauMeasured(g)), 1.67660e-8, 0.03);
  // 끝값 1/τ = 10×10¹³과 1×10¹³ s⁻¹: ρ = 4.19×10⁻⁸, 4.19×10⁻⁹ Ω·m
  near(rhoFree(1e-14), 4.19151e-8, 1e-4); near(rhoFree(1e-13), 4.19151e-9, 1e-4);
  // i–V 기울기 ne²τA/(mL) = 59.6 A/V (τ = 2.5×10⁻¹⁴ s, A = 1 mm²)
  near(current(currentDensity(N_CU, driftSpeed(1, 2.5e-14)), 1e-6), 59.6443, 1e-4);
});

test('counted current with the drift page settings (u 1.5e-4 m/s, tau 1.5 s) approaches neAv_d (26.2.2, 26.2.4)', () => {
  // hand values: i = n e A v_d = 8.49e28 × 1.60e-19 × 4.00e-6 m² × 4.00e-5 m/s = 2.173 A (default),
  // 10.0 mm² and 2.00e-4 m/s → 27.17 A (largest), 1.00 mm² and 1.00e-5 m/s → 0.1358 A (small)
  for (const [A, vd, hand, tol] of [[4e-6, 4e-5, 2.173, 0.06], [10e-6, 2e-4, 27.17, 0.6], [1e-6, 1e-5, 0.1358, 0.06]]) {
    const b = carrierBox({ A, L: 6e-3, u: 1.5e-4, tau: 1.5, seed: 3 });
    let N = 0, t = 0;
    while (t < 2000) { N += stepCarriers(b, 0.5, vd); t += 0.5; }
    const i = N * DOT_Q / t;
    assert.ok(Math.abs(i - hand) < tol, `${i} vs ${hand}`);
  }
});
