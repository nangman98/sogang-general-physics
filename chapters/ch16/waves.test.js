import test from 'node:test';
import assert from 'node:assert/strict';
import { travel, wavelength, periodOf, speed, pair, resultant, resultantAmp, resonant, stringY, sineDrive, pulseDrive, pulseAt } from './waves.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('traveling wave repeats after one wavelength and one period, and moves at v = w/k (16.1.2-16.1.15)', () => {
  const ym = 0.04, k = 20, w = 6, lam = wavelength(k), T = periodOf(w), v = speed(k, w);
  near(lam, 2 * Math.PI / 20); near(T, 2 * Math.PI / 6); near(v, lam / T);
  for (const dir of [1, -1]) for (const [x, t] of [[0.1, 0.2], [0.37, 1.4], [0.9, 3.1]]) {
    const y = travel(ym, k, w, dir, x, t);
    near(travel(ym, k, w, dir, x + lam, t), y);
    near(travel(ym, k, w, dir, x, t + T), y);
    near(travel(ym, k, w, dir, x + dir * v * 0.3, t + 0.3), y);   // the shape moves dir * v
  }
  // one period later the wave has moved one wavelength
  near(travel(ym, k, w, 1, 0.2 + lam, 0 + T), travel(ym, k, w, 1, 0.2, 0));
});

test('superposition of two waves equals 16.5.6 and its amplitude is |2 y_m cos(phi/2)|', () => {
  const ym = 0.05, k = 4 * Math.PI, w = Math.PI;
  for (const phi of [0, Math.PI / 3, Math.PI / 2, 2 * Math.PI / 3, Math.PI, 1.5 * Math.PI]) {
    for (const [x, t] of [[0.13, 0.4], [0.71, 2.2]]) {
      const { y1, y2 } = pair(ym, k, w, phi, x, t);
      near(y1 + y2, resultant(ym, k, w, phi, x, t));
    }
    let big = 0;
    for (let i = 0; i <= 2000; i++) big = Math.max(big, Math.abs(resultant(ym, k, w, phi, i / 4000, 0)));
    near(big, resultantAmp(ym, phi), 1e-6);
  }
  near(resultantAmp(ym, 0), 2 * ym);          // fully constructive
  near(resultantAmp(ym, Math.PI), 0);         // fully destructive
  near(resultantAmp(ym, 2 * Math.PI), 2 * ym); // one wavelength of shift is no shift
});

test('string: driven end follows the oscillator and the tied end never moves', () => {
  const L = 1.2, v = 3, s = sineDrive(0.01, 2.2);
  for (const t of [0, 0.3, 1.7, 4.4, 7.9]) {
    near(stringY(0, t, L, v, s), s(t));
    near(stringY(L, t, L, v, s), 0);
  }
  near(stringY(0.6, 0.1, L, v, s), 0);   // the wave has not reached x = 0.6 m yet
});

test('a pulse comes back inverted from the tied end (hard reflection)', () => {
  const L = 1.2, v = 3, tp = 0.1, A = 0.1, s = pulseDrive(A, tp), x = 0.6;
  // incident pulse peak passes x at tp/2 + x/v, reflected peak at tp/2 + (2L - x)/v
  near(stringY(x, tp / 2 + x / v, L, v, s), A);
  near(stringY(x, tp / 2 + (2 * L - x) / v, L, v, s), -A);
  // after reflecting at both ends it is upright again
  near(stringY(x, tp / 2 + (2 * L + x) / v, L, v, s), A);
  const p = pulseAt(tp / 2 + (2 * L - x) / v, L, v, tp);
  near(p.x, x); assert.equal(p.dir, -1); assert.equal(p.sign, -1);
  assert.equal(pulseAt(0, L, v, tp), null);
});

test('only resonant frequencies f = n v / 2L build up a large standing wave (16.7.8, 16.7.9)', () => {
  const L = 1.2, v = 3, a = 0.01;
  near(resonant(1, v, L), 1.25); near(resonant(3, v, L), 3.75);
  const peak = (f, t0, t1) => {
    let m = 0;
    for (let t = t0; t <= t1; t += 0.01) for (let i = 1; i < 60; i++) m = Math.max(m, Math.abs(stringY(L * i / 60, t, L, v, sineDrive(a, f))));
    return m;
  };
  for (const n of [1, 2, 3]) {
    const f = resonant(n, v, L), early = peak(f, 0, 2), late = peak(f, 6, 8);
    assert.ok(late > 2.5 * early, `n=${n}: ${early} -> ${late}`);   // keeps growing
    assert.ok(late > 15 * a);
    // nodes at x = L - j lambda/2 stay still
    const lam = v / f;
    for (let j = 1; j < n; j++) for (const t of [7.1, 7.3]) assert.ok(Math.abs(stringY(L - j * lam / 2, t, L, v, sineDrive(a, f))) < 3 * a);
  }
  for (const f of [1.9, 3.1, 4.4]) assert.ok(peak(f, 6, 8) < 6 * a, `f=${f}`);   // off resonance: small
});
