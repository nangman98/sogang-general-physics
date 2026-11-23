import test from 'node:test';
import assert from 'node:assert/strict';
import { G, ellipK, jacobi, pendulum, period, bobHeight, U, F, crossings, allowed, curveStep, X_MAX, rampAccel, rampEnergy, rampEnd, rampAt } from './conserve.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('elliptic functions', () => {
  near(ellipK(0), Math.PI / 2);
  near(ellipK(0.5), 1.8540746773013719, 1e-12);
  for (const m of [0, 0.3, 0.9]) for (const u of [0, 0.4, 1.7, -2.3]) {
    const { sn, cn } = jacobi(u, m);
    near(sn * sn + cn * cn, 1, 1e-12);
  }
  near(jacobi(ellipK(0.6), 0.6).sn, 1, 1e-12);         // sn(K) = 1
  near(jacobi(0.7, 0).sn, Math.sin(0.7), 1e-14);
});

test('pendulum: released from rest, energy K + U constant (8.2.6)', () => {
  for (const [L, deg] of [[1, 10], [2, 45], [0.6, 80]]) {
    const th0 = deg * Math.PI / 180, m = 1.3, E = m * G * bobHeight(L, th0);
    const p0 = pendulum(L, th0, 0);
    near(p0.th, th0, 1e-12); near(p0.v, 0, 1e-12);
    for (let t = 0; t < 6; t += 0.137) {
      const { th, v } = pendulum(L, th0, t);
      near(m * v * v / 2 + m * G * bobHeight(L, th), E, 1e-9 * E + 1e-12);
    }
  }
});

test('pendulum obeys the equation of motion and the period', () => {
  const L = 1.5, th0 = 1.1, h = 1e-4;
  for (const t of [0.2, 0.9, 1.6]) {
    const a = pendulum(L, th0, t - h).th, b = pendulum(L, th0, t).th, c = pendulum(L, th0, t + h).th;
    near((a - 2 * b + c) / (h * h), -(G / L) * Math.sin(b), 1e-4);             // th'' = −(g/L) sin th
    near((c - a) / (2 * h) * L, pendulum(L, th0, t).v, 1e-6);                  // v = L th'
  }
  const T = period(L, th0);
  near(pendulum(L, th0, T).th, th0, 1e-9);
  near(pendulum(L, th0, T / 2).th, -th0, 1e-9);
  near(period(2, 1e-4), 2 * Math.PI * Math.sqrt(2 / G), 1e-7);               // small swings
});

test('potential energy curve and force (8.3.2)', () => {
  near(U(2), 0); near(U(4), 3); near(U(6), 1); near(U(8), 4); near(U(9.5), 4);
  for (const x of [2, 4, 6, 8, 9]) near(F(x), 0);                             // slope zero at the extrema and on the flat part
  for (const x of [0.3, 1.7, 3.1, 4.4, 5.5, 7.2]) {
    const h = 1e-6;
    near(F(x), -(U(x + h) - U(x - h)) / (2 * h), 1e-6);
  }
  assert.ok(F(1) > 0 && F(3) < 0 && F(5) > 0 && F(7) < 0);                   // force points downhill
  assert.ok(U(0) > 6);                                                        // the left wall is higher than any E on the slider
});

test('turning points and allowed regions (8.3.4)', () => {
  const c = crossings(2);
  assert.equal(c.length, 4);
  for (const x of c) near(U(x), 2, 1e-12);
  const [lo, hi] = allowed(2, 2);
  near(lo, c[0]); near(hi, c[1]);
  assert.equal(allowed(2, 4), null);                                          // U(4) = 3 > 2, not allowed
  const r = allowed(5, 5);
  near(r[1], X_MAX);                                                          // E above the plateau: no turning point on the right
  near(allowed(1, 6)[0], 6); near(allowed(1, 6)[1], 6);                       // E = U at the bottom of the well: stuck
});

test('motion on the curve keeps E_mec and turns at K = 0', () => {
  const m = 1, E = 2, x0 = 2;
  let x = x0, v = Math.sqrt(2 * (E - U(x0)) / m), xmax = x;
  for (let i = 0; i < 400; i++) {
    [x, v] = curveStep(x, v, 0.025, m);
    near(m * v * v / 2 + U(x), E, 1e-6);
    xmax = Math.max(xmax, x);
  }
  near(xmax, crossings(E)[1], 2e-3);
  let y = 4, w = 0;                                                           // unstable equilibrium: stays
  for (let i = 0; i < 100; i++) [y, w] = curveStep(y, w, 0.05, m);
  near(y, 4); near(w, 0);
});

test('block on a ramp with friction and a pull: W = dE_mec + dE_th (8.4.7, 8.5.1)', () => {
  const p = { m: 2, th: Math.PI / 6, f: 4, F: 3, y0: 2, v0: 1.5 };
  const a = rampAccel(p);
  near(a, G / 2 - 2 + 1.5);
  for (const t of [0.1, 0.5, 0.9]) {
    const s = p.v0 * t + a * t * t / 2, v = p.v0 + a * t, e = rampEnergy(p, s, v);
    near(e.W, e.dEmec + e.Eth, 1e-9);                                        // with dE_int = 0
    near(e.K + e.U + e.Eth, e.E1 + e.W, 1e-9);                                // total energy changes only by W
  }
  const iso = { ...p, F: 0 };                                                 // isolated: dE_mec + dE_th = 0 (8.5.2)
  const t = 0.4, s = iso.v0 * t + rampAccel(iso) * t * t / 2, e = rampEnergy(iso, s, iso.v0 + rampAccel(iso) * t);
  near(e.dEmec + e.Eth, 0, 1e-9);
  near(e.K + e.U, e.E1 - e.Eth, 1e-9);                                        // (8.5.3) with dE_int = 0
});

test('ramp run ends at the bottom or when the block stops', () => {
  const base = { m: 2, th: Math.PI / 6, f: 4, F: 0, v0: 1, D: 4 };
  const T = rampEnd(base), e = rampAt(base, T + 5);
  near(e.s, 4, 1e-9);                                                         // slides all the way down
  assert.ok(e.v > base.v0);
  const slow = { ...base, f: 10, F: -4, v0: 2 }, Ts = rampEnd(slow), es = rampAt(slow, 99);
  near(es.v, 0, 1e-9); near(Ts, 2 / -rampAccel(slow));                        // a < 0: stops before the bottom
  assert.ok(es.s < 4);
  assert.equal(rampEnd({ ...base, f: 10, v0: 0 }), 0);                        // at rest and a <= 0: stays
  near(rampAt({ ...base, f: 9.8, v0: 2 }, 1).s, 2);                           // a = 0: constant speed
});
