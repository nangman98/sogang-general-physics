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
