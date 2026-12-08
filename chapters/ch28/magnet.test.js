import test from 'node:test';
import assert from 'node:assert/strict';
import { lorentz, forceMag, circulate, wireForce, wireForceMag, dipoleMoment, dipoleTorque, dipoleEnergy, cross, sigTex, sigTxt, M_P, M_E } from './magnet.js';

const near = (x, y, e = 1e-4) => assert.ok(Math.abs(x - y) <= e * Math.max(Math.abs(y), 1e-300), `${x} vs ${y}`);
const zero = (x, ref = 1e-18) => assert.ok(Math.abs(x) < 1e-12 * ref, `${x} not 0`);
const e = 1.60e-19;

// 손계산 값은 교재 식으로 따로 계산한 숫자다.
test('magnetic force magnitude (28.1.3): default and ends', () => {
  near(forceMag(2 * e, 8e6, 1.5, 70), 3.6083e-12);     // 2e, 8×10⁶ m/s, 1.5 T, 70°
  near(forceMag(2 * e, 8e6, 1.5, 90), 3.84e-12);
  near(forceMag(-3 * e, 1e7, 2, 150), 4.8e-12);
  zero(forceMag(e, 5e6, 1, 0), 8e-13); zero(forceMag(e, 5e6, 1, 180), 8e-13);
});
test('magnetic force direction (28.1.2): B along +y, v in the xy plane', () => {
  const F = lorentz(2 * e, [8e6, 0, 0], [0, 1.5, 0]);
  zero(F[0], 4e-12); zero(F[1], 4e-12); near(F[2], 3.84e-12);
  const G = lorentz(-2 * e, [8e6, 0, 0], [0, 1.5, 0]);
  near(G[2], -3.84e-12);                                // negative charge: opposite to v × B
  const v = [3e6, 4e6, 0], H = lorentz(e, v, [0, 1, 0]);
  zero(H[0] * v[0] + H[1] * v[1] + H[2] * v[2], 1e-6);        // F ⟂ v
  zero(H[1], 1e-12);                                           // F ⟂ B
  assert.deepEqual(cross([1, 0, 0], [0, 1, 0]), [0, 0, 1]);
});

test('circulating particle (28.4.3–28.4.7)', () => {
  const p = circulate(M_P, e, 1e6, 0.1, 90);
  near(p.r, 0.104375); near(p.T, 6.5581e-7); near(p.f, 1.52484e6); zero(p.p, 0.66);
  const q = circulate(M_E, -e, 1e6, 0.1, 90);
  near(q.r, 5.69375e-5); near(q.T, 3.57757e-10);
  const h = circulate(M_P, e, 1e6, 0.1, 60);
  near(h.r, 0.0903913); near(h.p, 0.327905);
  const s = circulate(M_P, e, 1e7, 2, 30);               // ends: 10⁷ m/s, 2 T
  near(s.r, 0.0260938); near(s.T, 3.27905e-8); near(s.p, 0.283974);
  near(circulate(M_P, e, 2e6, 0.1, 90).T, 6.5581e-7);   // period independent of speed
});

test('force on a wire (28.6.2, 28.6.3)', () => {
  near(wireForceMag(5, 0.2, 0.5, 90), 0.5);
  near(wireForceMag(5, 0.2, 0.5, 30), 0.25);
  near(wireForceMag(2, 0.1, 0.8, 45), 0.113137);
  near(wireForceMag(-10, 0.3, 1, 90), 3);
  zero(wireForceMag(10, 0.3, 1, 0), 3);
  const F = wireForce(5, [0, 0, 0.2], [0.5, 0, 0]);       // current up, B along +x → force along +y
  zero(F[0], 0.5); near(F[1], 0.5); zero(F[2], 0.5);
});

test('dipole moment, torque, energy (28.8.1, 28.8.2, 28.8.4)', () => {
  near(dipoleMoment(10, 2, 0.01), 0.2);
  near(dipoleTorque(0.2, 0.5, 90), 0.1); zero(dipoleTorque(0.2, 0.5, 0), 0.1);
  near(dipoleTorque(0.2, 0.5, 30), 0.05);
  near(dipoleEnergy(0.2, 0.5, 0), -0.1); near(dipoleEnergy(0.2, 0.5, 180), 0.1);
  near(dipoleEnergy(0.2, 0.5, 60), -0.05);
  near(dipoleMoment(50, 5, 0.04), 10); near(dipoleTorque(10, 1, 45), 7.07107);
});

test('exact zeros at 0°, 90°, 180°', () => {
  for (const x of [forceMag(e, 5e6, 1, 180), dipoleEnergy(0.4, 0.5, 90), dipoleTorque(10, 1, 180), circulate(M_P, e, 1e6, 0.1, 90).p, wireForceMag(5, 0.2, 0.5, 180)]) assert.ok(x === 0, `${x}`);
});
test('significant figures', () => {
  assert.equal(sigTex(3.6083e-12), '3.61\\times10^{-12}'); assert.equal(sigTxt(-0.0567), '−0.0567');
  assert.equal(sigTex(0.104375), '0.104'); assert.equal(sigTex(152484), '1.52\\times10^{5}');
});

// 2026-12-08 다시 만든 시뮬레이션의 측정 규칙. 손계산은 교재 식 28.1.3, 28.4.3, 28.4.4, 28.6.3, 28.8.1–28.8.2로 따로 구한 숫자다.
import { measureForce, lapMeasure, coilTorqueFromSides, PARTICLES, track, borisStep } from './magnet.js';
const P = PARTICLES;
test('force meter: F = m|Δv|/Δt matches |q|vB sin ϕ and is perpendicular to v and B (28.1.3)', () => {
  const run = (k, v, B, phi) => { const p = P[k], w = Math.abs(p.q) * B / p.m, ph = phi * Math.PI / 180; return measureForce(p.m, p.q, [v * Math.sin(ph), v * Math.cos(ph), 0], [0, B, 0], 0.02 / w); };
  const a = run('p', 8e6, 1.5, 70); near(a.F, 1.8042e-12, 1e-3); near(a.angV, 90, 1e-6); near(a.angB, 90, 1e-6);
  near(run('a', 1e7, 2, 90).F, 6.4e-12, 1e-3);
  near(run('e', 5e6, 1, 30).F, 4.0e-13, 1e-3);
  assert.ok(run('p', 8e6, 1.5, 0).F < 1e-20);
});
test('boris step keeps the speed; display track bends toward +z for a positive charge', () => {
  const u = borisStep([3, 4, 0], 2, [0, 1, 0], 0.1); near(Math.hypot(...u), 5);
  const t = track(90, 1, 1.4); assert.ok(t[t.length - 1][2] > 0);
  const e = track(90, -1, 1.4); assert.ok(e[e.length - 1][2] < 0);
});
test('one lap of circular motion: r ∝ v, T independent of v (28.4.3, 28.4.4)', () => {
  const p = P.p, a = lapMeasure(p.m, p.q, 6e6, 0.5), b = lapMeasure(p.m, p.q, 3e6, 0.5);
  near(a.r, 0.12525, 2e-3); near(a.T, 1.3116e-7, 2e-3); near(b.r, 0.062625, 2e-3); near(b.T, 1.3116e-7, 2e-3);
  const e = lapMeasure(P.e.m, P.e.q, 3e6, 2); near(e.r, 8.541e-6, 2e-3); near(e.T, 1.7886e-11, 2e-3);
});
test('current balance force F = iLB sin ϕ (28.6.3) and coil torque from the side forces (28.8.2)', () => {
  near(wireForceMag(5, 0.08, 0.5, 90), 0.2); near(wireForceMag(10, 0.1, 1, 30), 0.5); near(wireForceMag(-6, 0.08, 0.5, 30), 0.12);
  near(coilTorqueFromSides(10, 2, 0.02, 0.5, 90), 0.2); near(coilTorqueFromSides(20, 2, 0.01, 0.5, 90), 0.2);
  near(coilTorqueFromSides(50, 5, 0.04, 1, 90), 10); near(coilTorqueFromSides(10, 2, 0.02, 0.5, 30), 0.1);
});
