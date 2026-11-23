import test from 'node:test';
import assert from 'node:assert/strict';
import { GM, R_EARTH as R, escapeSpeed, period, elements, launch, at } from './gravity.js';

const rel = (x, y, e, msg = '') => assert.ok(Math.abs(x - y) <= e * Math.abs(y), `${msg} ${x} vs ${y}`);
const energy = (p, i) => (p.vx[i] ** 2 + p.vy[i] ** 2) / 2 - GM / Math.hypot(p.x[i], p.y[i]);
const angmom = (p, i) => p.x[i] * p.vy[i] - p.y[i] * p.vx[i];

test('escape speed of Earth matches table 13.5.1 (13.5.8)', () => {
  rel(escapeSpeed(GM, R), 11.2e3, 0.005);
});

test('law of periods: T^2/a^3 = 4 pi^2/GM for every a (13.6.5)', () => {
  for (const a of [R, 2.5 * R, 9 * R]) rel(period(GM, a) ** 2 / a ** 3, 4 * Math.PI ** 2 / GM, 1e-12);
});

test('orbit elements of a horizontal launch: perigee at the pad, Earth at a focus', () => {
  const v = 10e3, el = elements(GM, 0, R, v, 0);
  assert.ok(el.bound);
  rel(el.rp, R, 1e-12, 'rp');
  rel(el.a, R / (2 - v * v * R / GM), 1e-12, 'a');
  rel(Math.hypot(el.fx, el.fy), 2 * el.e * el.a, 1e-12, 'focus distance');   // FF' = 2ea
  rel(el.ra + el.rp, 2 * el.a, 1e-12, 'ra + rp = 2a');
});

test('closed orbit: energy and angular momentum drift, period, return to the pad', () => {
  const v = 10e3, el = elements(GM, 0, R, v, 0), T = period(GM, el.a);
  const p = launch(GM, R, v, 0, { tMax: 2 * T, dt: 2, nOut: 4000 });
  assert.equal(p.end, 'time');                       // never touches the surface again
  const n = p.t.length - 1;
  rel(energy(p, n), energy(p, 0), 1e-9, 'energy');
  rel(angmom(p, n), angmom(p, 0), 1e-12, 'angular momentum');
  for (const k of [1, 2]) {                          // back at the pad after T and 2T
    const q = at(p, k * T);
    assert.ok(Math.hypot(q.x, q.y - R) < 1e-5 * R, `return after ${k}T`);
  }
  let rmax = 0;
  for (let i = 0; i <= n; i++) rmax = Math.max(rmax, Math.hypot(p.x[i], p.y[i]));
  rel(rmax, el.ra, 1e-6, 'apogee');
});

test('law of areas: equal areas in equal times (13.6.1-13.6.3)', () => {
  const v = 10.4e3, el = elements(GM, 0, R, v, 0), T = period(GM, el.a);
  const p = launch(GM, R, v, 0, { tMax: T, dt: 1, nOut: 20000 });
  const parts = [];
  for (let k = 0; k < 12; k++) parts.push(at(p, (k + 1) * T / 12).A - at(p, k * T / 12).A);
  for (const d of parts) rel(d, parts[0], 1e-6, 'wedge');
  rel(at(p, T).A, Math.PI * el.a * el.b, 1e-5, 'one revolution sweeps the ellipse');
  rel(parts[0] / (T / 12), Math.abs(angmom(p, 0)) / 2, 1e-6, 'dA/dt = L/2m');
});

test('escape speed does not depend on direction (13.5.8)', () => {
  const ve = escapeSpeed(GM, R);
  for (const th of [0, 30, 60, 90]) {
    assert.ok(elements(GM, 0, R, 1.001 * ve * Math.cos(th * Math.PI / 180), 1.001 * ve * Math.sin(th * Math.PI / 180)).E > 0);
    assert.ok(elements(GM, 0, R, 0.999 * ve * Math.cos(th * Math.PI / 180), 0.999 * ve * Math.sin(th * Math.PI / 180)).E < 0);
  }
});

test('fired straight up: returns below the escape speed, keeps going at it', () => {
  const ve = escapeSpeed(GM, R);
  const back = launch(GM, R, 0.9 * ve, 90, { tMax: 40 * 3600, dt: 2 });
  assert.equal(back.end, 'crash');
  rel(Math.hypot(back.x.at(-1), back.y.at(-1)), R, 1e-9, 'lands on the surface');
  const away = launch(GM, R, ve, 90, { tMax: 40 * 3600, dt: 2 });
  assert.notEqual(away.end, 'crash');
  for (let i = 1; i < away.t.length; i++) {          // r keeps growing, speed keeps dropping but stays positive
    assert.ok(away.y[i] > away.y[i - 1]);
    assert.ok(away.vy[i] < away.vy[i - 1] && away.vy[i] > 0);
  }
  const n = away.t.length - 1;
  assert.ok(Math.abs(energy(away, n)) < 1e-6 * GM / R);   // total energy stays zero
});

test('too slow horizontally: hits the ground right away', () => {
  const p = launch(GM, R, 7e3, 0, { tMax: 3600, dt: 2 });
  assert.equal(p.end, 'crash');
  assert.ok(p.tHit < 10);
});
