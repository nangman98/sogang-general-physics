import test from 'node:test';
import assert from 'node:assert/strict';
import { G, omegaOf, spring, smallPeriod, swing, thetaAt, cycleTime } from './oscillation.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('undamped spring-block is x_m cos(wt + phi) with v and a of 15.1.6-15.1.8', () => {
  for (const [xm, k, m, phi] of [[0.1, 16, 1, 0], [0.2, 50, 0.5, Math.PI / 4], [0.05, 10, 2, -Math.PI / 2]]) {
    const w = Math.sqrt(k / m);
    near(omegaOf(k, m), w);
    for (const t of [0, 0.3, 1.7, 4.2]) {
      const s = spring(xm, k, m, phi, 0, t);
      near(s.x, xm * Math.cos(w * t + phi));
      near(s.v, -w * xm * Math.sin(w * t + phi));
      near(s.a, -w * w * s.x);              // a = -w^2 x (15.1.8)
      near(m * s.a, -k * s.x);              // F = -kx (15.1.10)
      near(s.env, xm);
    }
  }
});

test('period T = 2 pi sqrt(m/k): x repeats after T (15.1.13)', () => {
  const k = 20, m = 1.3, T = 2 * Math.PI * Math.sqrt(m / k);
  for (const t of [0, 0.4, 1.1]) near(spring(0.1, k, m, 0.7, 0, t + T).x, spring(0.1, k, m, 0.7, 0, t).x);
  // stiffer spring: shorter period; heavier block: longer period
  assert.ok(2 * Math.PI / omegaOf(40, 1.3) < T && 2 * Math.PI / omegaOf(20, 2.6) > T);
});

test('damped solution satisfies m a + b v + k x = 0 and v, a are its derivatives (15.5.3-15.5.5)', () => {
  const xm = 0.15, k = 12, m = 0.8, phi = 0.4, b = 0.9, d = 1e-5;
  near(omegaOf(k, m, b), Math.sqrt(k / m - b * b / (4 * m * m)));
  for (const t of [0, 0.5, 2.3, 5.9]) {
    const s = spring(xm, k, m, phi, b, t);
    near(m * s.a + b * s.v + k * s.x, 0, 1e-12);
    near(s.v, (spring(xm, k, m, phi, b, t + d).x - spring(xm, k, m, phi, b, t - d).x) / (2 * d), 1e-8);
    near(s.a, (spring(xm, k, m, phi, b, t + d).v - spring(xm, k, m, phi, b, t - d).v) / (2 * d), 1e-7);
    near(s.env, xm * Math.exp(-b * t / (2 * m)));
    assert.ok(Math.abs(s.x) <= s.env + 1e-15);
  }
});

test('pendulum: small swing follows theta_m cos(wt) with T = 2 pi sqrt(L/g) (15.4.5)', () => {
  const L = 1.2, th0 = 0.5 * Math.PI / 180, r = swing(L, th0, 6), w = Math.sqrt(G / L);
  for (const t of [0.5, 2.0, 3.3, 5.9]) near(thetaAt(r, t), th0 * Math.cos(w * t), 1e-3 * th0);   // sin θ ≈ θ: within 0.1% of θ_m
  near(cycleTime(r), smallPeriod(L), 2e-5);
  near(smallPeriod(1), 2 * Math.PI / Math.sqrt(G));
  near(smallPeriod(4) / smallPeriod(1), 2);   // four times as long: twice the period
});

test('pendulum integration keeps energy and matches the exact large-angle period', () => {
  const L = 1.0, th0 = 60 * Math.PI / 180, r = swing(L, th0, 8);
  const E = i => 0.5 * L * L * r.om[i] ** 2 - G * L * Math.cos(r.th[i]);   // energy per unit mass
  for (const i of [0, 4000, 9000, r.th.length - 1]) near(E(i), E(0), 1e-10);
  // exact period of the full equation 2 pi sqrt(L/g) / AGM(1, cos(th0/2)), used only to check the integrator
  let a = 1, b = Math.cos(th0 / 2);
  for (let i = 0; i < 30; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  near(cycleTime(r), smallPeriod(L) / a, 1e-6);
  assert.ok(cycleTime(r) > smallPeriod(L) * 1.07);   // a 60 deg swing takes longer than the small-angle T
  // the motion never goes past the release angle
  assert.ok(Math.max(...r.th.map(Math.abs)) <= th0 + 1e-12);
});
