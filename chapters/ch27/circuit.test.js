import test from 'node:test';
import assert from 'node:assert/strict';
import { singleLoop, loopPotentials, seriesEq, parallelEq, network, tau, rcAdvance, rcCurrent, charge, chargeCurrent, discharge, sigTex, sigTxt } from './circuit.js';

const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) <= e * Math.max(1, Math.abs(y)), `${x} vs ${y}`);

// 손계산 값은 교재 식 27.1.4, 27.1.13, 27.1.14, 27.1.16으로 따로 계산한 숫자다.
test('single loop: default E = 12 V, r = 2 Ω, R = 4 Ω (27.1.4, 27.1.13–27.1.16)', () => {
  const s = singleLoop(12, 2, 4);
  near(s.i, 2); near(s.V, 8); near(s.P, 16); near(s.Pr, 8); near(s.PR, 16);
});
test('single loop: ideal battery r = 0 gives V = E (27.1.2)', () => {
  const s = singleLoop(1.5, 0, 10);
  near(s.i, 0.15); near(s.V, 1.5); near(s.P, 0.225); near(s.Pr, 0);
});
test('single loop: ends E = 24 V, r = 5 Ω, R = 0.5 Ω and E = 0', () => {
  const s = singleLoop(24, 5, 0.5);
  near(s.i, 4.363636); near(s.V, 2.181818); near(s.P, 9.520661); near(s.Pr, 95.206612);
  const z = singleLoop(0, 5, 50);
  near(z.i, 0); near(z.V, 0);
});
test('loop rule: potentials return to V_a (27.1.3)', () => {
  const p = loopPotentials(12, 2, 4);
  assert.deepEqual(p.map(q => q[0]), ['a', 'E+', 'b', 'R+', 'a']);
  near(p[1][1], 12); near(p[2][1], 8); near(p[4][1], 0);
});

test('equivalent resistance (27.1.7, 27.2.7, 27.2.8)', () => {
  near(parallelEq([2, 3, 6]), 1); near(seriesEq([2, 3, 6]), 11);
  near(parallelEq([4, 4]), 2); near(parallelEq([10, 40]), 8);
  near(parallelEq([5]), 5); near(seriesEq([5]), 5);
});
test('network: parallel and series with E = 12 V, R = 2, 3, 6 Ω', () => {
  const p = network(12, [2, 3, 6], 'parallel');
  near(p.Req, 1); near(p.i, 12);
  near(p.parts[0].i, 6); near(p.parts[1].i, 4); near(p.parts[2].i, 2);
  for (const q of p.parts) near(q.V, 12);
  near(p.parts.reduce((s, q) => s + q.i, 0), p.i);   // junction rule
  const s = network(12, [2, 3, 6], 'series');
  near(s.Req, 11); near(s.i, 1.090909);
  near(s.parts[0].V, 2.181818); near(s.parts[1].V, 3.272727); near(s.parts[2].V, 6.545455);
  for (const q of s.parts) near(q.i, 1.090909);
  const e = network(24, [1, 100, 100], 'parallel');
  near(e.Req, 0.980392); near(e.i, 24.48); near(e.parts[1].i, 0.24);
});

test('RC charging and discharging, τ = RC (27.4.4, 27.4.5, 27.4.7, 27.4.10)', () => {
  near(tau(1e3, 1e-3), 1);
  near(charge(1, 10, 1e3, 1e-3), 0.0063212);
  near(chargeCurrent(0, 10, 1e3, 1e-3), 0.01);
  near(chargeCurrent(1, 10, 1e3, 1e-3), 0.0036788);
  near(discharge(1, 0.01, 1e3, 1e-3), 0.0036788);
  near(rcAdvance(0, 'a', 10, 1e3, 1e-3, 1), 0.0063212);
  near(rcAdvance(0.01, 'b', 10, 1e3, 1e-3, 2), 0.0013534);
  // 작은 걸음을 이어도 한 번에 간 것과 같다
  let q = 0; for (let k = 0; k < 100; k++) q = rcAdvance(q, 'a', 10, 1e3, 1e-3, 0.01);
  near(q, 0.0063212);
  near(rcCurrent(0, 'a', 10, 1e3, 1e-3), 0.01);
  near(rcCurrent(0.01, 'b', 10, 1e3, 1e-3), -0.01);
  // 끝값 E = 24 V, R = 100 kΩ, C = 1000 µF (τ = 100 s), t = 50 s
  near(charge(50, 24, 1e5, 1e-3), 0.0094431);
  near(chargeCurrent(50, 24, 1e5, 1e-3), 1.45567e-4);
  // E = 1 V, R = 100 Ω, C = 1 µF (τ = 0.1 ms), t = τ
  near(charge(1e-4, 1, 100, 1e-6), 6.3212e-7);
});

test('significant figures and exponent notation', () => {
  assert.equal(sigTex(12.345), '12.3'); assert.equal(sigTex(0.05), '0.0500');
  assert.equal(sigTex(0.0099), '9.90\\times10^{-3}'); assert.equal(sigTex(9999.7), '1.00\\times10^{4}');
  assert.equal(sigTxt(-3.456e-5), '−3.46×10⁻⁵'); assert.equal(sigTex(0), '0'); assert.equal(sigTex(5), '5.00');
});
