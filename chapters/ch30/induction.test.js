import test from 'node:test';
import assert from 'node:assert/strict';
import { poleFlux, magnetFlux, magnetPsi, magnetB, emf, pull, pullPower, tauL, rise, decay, rlStep, vL, energyB, dragCoef, terminalV, pullStep } from './induction.js';
import { sig } from './fieldlines.js';

const rel = (x, y, e = 1e-3) => assert.ok(Math.abs(x - y) <= e * Math.abs(y) + 1e-30, `${x} vs ${y}`);
const Q = 2e-4, a = 0.03, len = 0.08;

test('flux of the bar magnet through the loop, hand values', () => {
  // N pole 1 cm above: 1e-4 (1 - 1/sqrt(10)) - 1e-4 (1 - 9/sqrt(90)) = 1e-4 (0.683772 - 0.051317)
  rel(magnetFlux(Q, 0.01, len, a), 6.3246e-5);
  // N pole 5 cm above: 1e-4 (1 - 5/sqrt(34)) - 1e-4 (1 - 13/sqrt(178)) = 1e-4 (0.142507 - 0.025611)
  rel(magnetFlux(Q, 0.05, len, a), 1.1690e-5);
  rel(magnetFlux(Q, 0.05, len, a, 'S'), -1.1690e-5);     // flipped magnet: same size, other sign
  rel(poleFlux(Q, 0, a), 1e-4);                           // pole in the loop plane: half the pole's flux
  assert.ok(magnetFlux(Q, 0.01, len, a) > magnetFlux(Q, 0.02, len, a));   // nearer, more flux
  rel(magnetPsi(Q, 0.01, len, 'N', a, 0), magnetFlux(Q, 0.01, len, a), 1e-9);   // flux function at the loop rim
});

test('field direction below the N pole points away from it', () => {
  const [bx, by] = magnetB(Q, 0.02, len, 'N', 0, 0);
  assert.ok(by < 0 && Math.abs(bx) < 1e-12);
  const h = 1e-6, x = 0.02, y = 0.005, B = magnetB(Q, 0.02, len, 'N', x, y);
  // B is tangent to the lines of constant Psi: B . grad Psi = 0
  const gx = (magnetPsi(Q, 0.02, len, 'N', x + h, y) - magnetPsi(Q, 0.02, len, 'N', x - h, y)) / (2 * h);
  const gy = (magnetPsi(Q, 0.02, len, 'N', x, y + h) - magnetPsi(Q, 0.02, len, 'N', x, y - h)) / (2 * h);
  assert.ok(Math.abs(B[0] * gx + B[1] * gy) < 1e-6 * Math.hypot(...B) * Math.hypot(gx, gy));
});

test("Faraday's law (30.1.4, 30.1.5), hand values", () => {
  rel(emf(1, 2e-5, 0.01), -2e-3);         // 20 uWb in 10 ms, one turn: -2.00 mV
  rel(emf(50, 2e-5, 0.01), -0.1);         // 50 turns
  rel(emf(20, -1e-5, 0.5), 4e-4);         // flux falling: positive emf
});

test('pulling a loop out of the field (30.2.2-30.2.10), hand values', () => {
  const base = { B: 0.5, L: 0.08, v: 0.05, R: 0.05, D: 0.1 };
  const p = pull({ ...base, xr: 0.04 });   // energy-transfer-sim default, 4 cm out
  rel(p.x, 0.06); rel(p.flux, 2.4e-3); rel(p.E, 2e-3); rel(p.i, 0.04); rel(p.F, 1.6e-3); rel(p.P, 8e-5); rel(p.heat, 8e-5);
  rel(pullPower(0.5, 0.08, 0.05, 0.05), 8e-5);
  const q = pull({ B: 1, L: 0.1, v: 0.1, R: 0.01, D: 0.1, xr: 0.05 });   // top of every slider
  rel(q.E, 0.01); rel(q.i, 1); rel(q.F, 0.1); rel(q.P, 0.01);
  const r = pull({ B: 0.1, L: 0.02, v: 0.02, R: 0.2, D: 0.1, xr: 0.05 });   // bottom of every slider
  rel(r.E, 4e-5); rel(r.i, 2e-4); rel(r.F, 4e-7); rel(r.P, 8e-9);
  const twice = pull({ ...base, v: 0.1, xr: 0.04 });
  rel(twice.F, 2 * p.F); rel(twice.P, 4 * p.P);                          // twice the speed: twice the force, four times the power
  assert.equal(pull({ ...base, xr: -0.01 }).i, 0);                        // still all inside: no current
  assert.equal(pull({ ...base, xr: 0.11 }).i, 0);                         // all outside: no current
});

test('RL circuit (30.6.6-30.6.10, 30.7.4), hand values', () => {
  rel(tauL(5, 5), 1);
  rel(rise(10, 5, 5, 1), 1.2642);          // 2 A (1 - 1/e)
  rel(rise(10, 5, 5, 1) / 2, 0.632);       // 63 % at one time constant (30.6.8)
  rel(rise(12, 1, 10, 3), 12 * (1 - Math.exp(-0.3)));   // 3.1102 A
  rel(rise(12, 1, 10, 3), 3.1102);
  rel(decay(2, 5, 5, 2), 0.27067);         // 2 A e^-2
  rel(decay(1.2, 10, 1, 0.1), 0.44146);    // 1.2 e^-1
  let i = 0;
  for (let k = 0; k < 100; k++) i = rlStep(i, 'a', 10, 5, 5, 0.01);
  rel(i, 1.2642);
  for (let k = 0; k < 100; k++) i = rlStep(i, 'b', 10, 5, 5, 0.01);
  rel(i, 1.2642 / Math.E);
  rel(vL(1.2642, 'a', 10, 5), 3.679);      // E - iR
  rel(vL(1, 'b', 10, 5), -5);
  rel(energyB(5, 2), 10);
});

test('three significant figures', () => { assert.equal(sig(8e-5), '8.00\\times10^{−5}'); assert.equal(sig(1.2642), '1.26'); });

test('constant pull: terminal speed v = FR/B^2L^2 and power balance at terminal speed, hand values', () => {
  // B = 0.5 T, L = 10 cm, R = 0.02 ohm: B^2L^2/R = 0.25 * 0.01 / 0.02 = 0.125 N.s/m
  rel(dragCoef(0.5, 0.1, 0.02), 0.125);
  rel(terminalV(5e-3, 0.5, 0.1, 0.02), 0.04);            // sim default F = 5 mN: 4.00 cm/s
  rel(terminalV(10e-3, 0.4, 0.1, 0.05), 0.3125);         // weakest drag, largest F: 31.3 cm/s
  rel(terminalV(1e-3, 1, 0.1, 0.01), 1e-3);               // strongest drag, smallest F: 0.100 cm/s
  const p = { F: 5e-3, m: 0.02, B: 0.5, L: 0.1, R: 0.02, D: 0.1 };
  // tau = m/k = 0.16 s. After 1 s: v = 0.04 (1 - e^-6.25) = 0.039923 m/s
  const s = pullStep({ xr: 0, v: 0 }, p, 1);
  rel(s.v, 0.039923, 1e-4);
  // distance: vt t - vt tau (1 - e^-6.25) = 0.04 - 0.0064 * 0.99807 = 0.033612 m
  rel(s.xr, 0.033612, 1e-4);
  // at terminal speed the pulling power Fv equals the thermal power i^2R (30.2.10): i = BLv/R = 0.1 A, i^2R = 2e-4 W = 5e-3 * 0.04
  const q = pull({ B: 0.5, L: 0.1, v: 0.04, R: 0.02, D: 0.1, xr: 0.05 });
  rel(q.i, 0.1); rel(q.heat, 2e-4); rel(5e-3 * 0.04, 2e-4);
  // fully out of the field: free acceleration F/m = 0.25 m/s^2
  const f = pullStep({ xr: 0.11, v: 0.04 }, p, 0.2);
  rel(f.v, 0.09); rel(f.xr, 0.11 + 0.008 + 0.005);
});

test('energy-transfer-sim mass 2.00 g: slowest setting is steady before the loop leaves the field, hand values', () => {
  // F = 10 mN, B = 0.4 T, R = 0.05 ohm, L = 10 cm: k = 0.16 * 0.01 / 0.05 = 0.032 N.s/m, tau = 0.002 / 0.032 = 0.0625 s, vt = 0.3125 m/s
  const p = { F: 10e-3, m: 0.002, B: 0.4, L: 0.1, R: 0.05, D: 0.1 };
  const s = pullStep({ xr: 0, v: 0 }, p, 0.3);
  // t/tau = 4.8, e^-4.8 = 0.0082297: v = 0.3125 * 0.99177 = 0.30993, x = 0.3125 * (0.3 - 0.0625 * 0.99177) = 0.074379 m
  rel(s.v, 0.30993, 1e-4);
  rel(s.xr, 0.074379, 1e-4);
  assert.ok(s.xr < 0.1 && Math.abs(0.3125 - s.v) / s.v < 0.01);
});
