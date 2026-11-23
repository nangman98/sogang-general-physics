import test from 'node:test';
import assert from 'node:assert/strict';
import { inertia, angAccel, spin, stoolInertia, angMom, omegaAfter } from './rotation.js';

const near = (x, y, e = 1e-12) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('rotational inertia of particles (10.4.3)', () => {
  near(inertia([[1, 0.15], [1, 0.15]]), 0.045);
  near(inertia([[1, 0.45], [1, 0.45]]), 0.405);
  near(inertia([[2, 0.3]]), 0.18);
  near(inertia([]), 0);
});

test('same torque, mass farther from the axis gives smaller alpha (10.7.1)', () => {
  const tau = 0.06, Inear = inertia([[1, 0.15], [1, 0.15]]), Ifar = inertia([[1, 0.45], [1, 0.45]]);
  near(angAccel(tau, Inear) * Inear, tau);         // τ_net = Iα
  near(angAccel(tau, Inear) / angAccel(tau, Ifar), 9);   // r가 3배면 I는 9배, α는 1/9
});

test('constant angular acceleration from rest (10.2.1, 10.2.2)', () => {
  const { w, th } = spin(2, 3);
  near(w, 6); near(th, 9);
  near(spin(2, 0).w, 0);
});

test('stool system keeps L = Iω while the dumbbells move (11.7.6, 11.8.3)', () => {
  const I0 = 1.5, m = 3, wi = 1.2;
  const Ii = stoolInertia(I0, m, 0.8), L = angMom(Ii, wi);
  near(Ii, 1.5 + 2 * 3 * 0.64);
  for (const r of [0.2, 0.35, 0.5, 0.65, 0.8]) {
    const If = stoolInertia(I0, m, r), wf = omegaAfter(Ii, wi, If);
    near(angMom(If, wf), L, 1e-12);
  }
  assert.ok(omegaAfter(Ii, wi, stoolInertia(I0, m, 0.2)) > wi);   // 팔을 당기면 I가 줄어 ω가 커진다
});
