import test from 'node:test';
import assert from 'node:assert/strict';
import { peakForce, avgForce, pulse, impulseTo, ball, elastic1D, inelastic1D, meetTime, glancing } from './momentum.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('force pulse: area under F(t) is J (9.4.3, 9.4.8)', () => {
  const J = 2.4, dt = 0.012, n = 20000;
  let area = 0;
  for (let i = 0; i < n; i++) area += pulse((i + 0.5) * dt / n, J, dt) * dt / n;
  near(area, J, 1e-7);
  near(avgForce(J, dt) * dt, J);
  near(peakForce(J, dt), Math.PI / 2 * avgForce(J, dt));
  near(impulseTo(dt / 2, J, dt), J / 2); near(impulseTo(dt, J, dt), J); near(impulseTo(-1, J, dt), 0);
  assert.equal(pulse(-0.001, J, dt), 0); assert.equal(pulse(dt + 1e-6, J, dt), 0);
});

test('ball against a wall: dp = J at every instant (9.4.4)', () => {
  const p = { m: 0.4, vi: -6, vf: 4, dt: 0.01, tc: 0.02, R: 0.11 };
  for (const t of [0, 0.019, 0.021, 0.025, 0.029, 0.04]) {
    const b = ball(p, t);
    near(p.m * b.v - p.m * p.vi, b.J, 1e-12);
  }
  near(ball(p, 0.02).x, p.R); near(ball(p, 0).x, p.R + 6 * 0.02);
  const h = 1e-7;                                                               // position and velocity agree
  for (const t of [0.022, 0.0255, 0.0299, 0.035]) near((ball(p, t + h).x - ball(p, t - h).x) / (2 * h), ball(p, t).v, 1e-5);
  for (const t of [0.021, 0.026]) near((ball(p, t + h).v - ball(p, t - h).v) / (2 * h), ball(p, t).F / p.m, 1e-3);
  near(ball(p, 0.03 + 1e-12).x, ball(p, 0.03 - 1e-12).x, 1e-9);                // continuous at the end of contact
});

test('one-dimensional collisions conserve momentum (9.6.2), elastic ones also K (9.7.6, 9.7.7)', () => {
  for (const [m1, m2] of [[1, 1], [0.5, 2], [3, 1]]) {
    const v = 0.8, [a, b] = elastic1D(m1, m2, v);
    near(m1 * a + m2 * b, m1 * v);
    near(m1 * a * a / 2 + m2 * b * b / 2, m1 * v * v / 2);
    near(a, (m1 - m2) / (m1 + m2) * v); near(b, 2 * m1 / (m1 + m2) * v);
    const [V, W] = inelastic1D(m1, m2, v);
    near(V, m1 / (m1 + m2) * v); near(V, W);                                    // (9.6.4)
    assert.ok((m1 + m2) * V * V / 2 < m1 * v * v / 2);                         // K is not conserved
  }
  const [a, b] = elastic1D(1, 1, 0.6);
  near(a, 0); near(b, 0.6);                                                     // equal masses exchange velocities
  const [c, d] = elastic1D(2, 1, 0.5, -0.3);                                    // moving target
  near(2 * c + d, 2 * 0.5 - 0.3); near(2 * c * c + d * d, 2 * 0.25 + 0.09);
  near(meetTime(0.5, 0.25, 0), 2); assert.equal(meetTime(0.5, 0, 0.1), Infinity);
});

test('glancing elastic collision (9.8.1-9.8.5)', () => {
  for (const [m1, m2, deg] of [[1, 1, 30], [0.5, 1.5, 50], [2, 1, 20], [1, 3, 75]]) {
    const v = 0.9, th2 = deg * Math.PI / 180, g = glancing(m1, m2, v, th2);
    near(m1 * g.v1[0] + m2 * g.v2[0], m1 * v);                                  // x: total momentum unchanged
    near(m1 * g.v1[1] + m2 * g.v2[1], 0);                                       // y
    near(m1 * v, m1 * g.v1f * Math.cos(g.th1) + m2 * g.v2f * Math.cos(th2));    // (9.8.3)
    near(0, -m1 * g.v1f * Math.sin(g.th1) + m2 * g.v2f * Math.sin(th2));        // (9.8.4)
    near(m1 * v * v / 2, m1 * g.v1f ** 2 / 2 + m2 * g.v2f ** 2 / 2);            // (9.8.5)
  }
  const e = glancing(1, 1, 1, 35 * Math.PI / 180);
  near(e.th1 + 35 * Math.PI / 180, Math.PI / 2);                                 // equal masses leave at right angles
  const h = glancing(0.5, 2, 1, 0), [a, b] = elastic1D(0.5, 2, 1);
  near(h.v1[0], a); near(h.v2[0], b); near(h.v1[1], 0);                         // head-on: the 1D result
});
