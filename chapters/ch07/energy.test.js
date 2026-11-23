// 7장 계산(energy.js) 시험. 일-운동에너지 정리, 구슬의 멈춤과 끝, 용수철 힘의 일과 닫힌 경로.
import test from 'node:test';
import assert from 'node:assert/strict';
import { kinetic, work, bead, springForce, springWork, springPiece, along, stops } from './energy.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('kinetic energy and the joule (7.1.1)', () => {
  near(kinetic(3, 2), 6);                         // 3.0 kg at 2.0 m/s
  near(kinetic(1, 1), 0.5);
});

test('sign of work follows the angle (7.2.5)', () => {
  near(work(2, 3, 0), 6);
  near(work(2, 3, Math.PI / 2), 0);
  near(work(2, 3, Math.PI), -6);
  assert.ok(work(2, 3, Math.PI / 3) > 0 && work(2, 3, 2 * Math.PI / 3) < 0);
});

test('bead on a wire: Delta K = W for a constant force (7.2.8)', () => {
  const m = 1, F = 1.5, phi = Math.PI / 6, v0 = 1, ax = F * Math.cos(phi) / m;
  let x = 0, v = v0;
  for (let i = 0; i < 50; i++) ({ x, v } = bead(x, v, ax, 0.02, 100));
  near(kinetic(m, v) - kinetic(m, v0), work(F, x, phi), 1e-9);
  near(x, v0 * 1 + ax / 2, 1e-9);                 // after 1 s
});

test('bead stops exactly when the force takes energy out', () => {
  const ax = -2, v0 = 3, r = bead(0, v0, ax, 5, 100);
  assert.equal(r.end, true); near(r.h, 1.5); near(r.v, 0); near(r.x, 2.25);
  near(kinetic(1, 0) - kinetic(1, v0), work(2, r.x, Math.PI));   // all of K_i removed
});

test('bead reaches the end of the wire', () => {
  const r = bead(0, 1, 2, 10, 6);                 // 6 = t + t^2  ->  t = 2
  assert.equal(r.end, true); near(r.h, 2); near(r.x, 6); near(r.v, 5);
  const c = bead(0, 2, 0, 10, 6);                 // constant speed
  near(c.h, 3); near(c.x, 6); near(c.v, 2);
  const s = bead(1, 2, 0.5, 0.1, 6);              // an ordinary step
  assert.equal(s.end, false); near(s.x, 1 + 0.2 + 0.0025); near(s.v, 2.05);
});

test('spring force and its work (7.4.2, 7.4.6)', () => {
  near(springForce(50, 0.2), -10); near(springForce(50, -0.2), 10);
  near(springWork(50, 0.1, 0.3), 0.25 - 2.25);    // farther from x = 0: negative
  near(springWork(50, 0.3, 0.1), 2);              // closer: positive
  near(springWork(50, -0.2, 0.2), 0);             // same distance: zero
  near(springWork(50, 0, 0.2), -0.5 * 50 * 0.04);  // (7.4.7)
});

test('spring work is path independent and zero around a closed path (8.1)', () => {
  const k = 37, xi = -0.15, xf = 0.32;
  near(springPiece(k, xi, xf), springWork(k, xi, xf));
  let seed = 3;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pathSum = pts => pts.slice(1).reduce((s, x, i) => s + springPiece(k, pts[i], x), 0);
  for (let trial = 0; trial < 20; trial++) {
    const pts = [xi];
    for (let i = 0; i < 30; i++) pts.push(0.8 * rnd() - 0.4);
    pts.push(xf);
    near(pathSum(pts), springWork(k, xi, xf), 1e-12);
    near(pathSum([...pts, xi]), 0, 1e-12);        // back to the start
  }
});

test('preset path: position and the turning points crossed', () => {
  const pts = [0.1, 0.3, -0.4, 0.3, 0.1];
  near(along(pts, 2, 0), 0.1); near(along(pts, 2, 1), 0.2); near(along(pts, 2, 2), 0.3);
  near(along(pts, 2, 3), -0.05); near(along(pts, 2, 8), 0.1); near(along(pts, 2, 9), 0.1);
  assert.deepEqual(stops(pts, 2, 0.5, 1.5).length, 1);
  const s = stops(pts, 2, 1.9, 4.1);              // crosses t = 2 and t = 4
  near(s[0], 0.3); near(s[1], -0.4); near(s[2], along(pts, 2, 4.1));
  let x = 0.1, W = 0, t = 0;                      // walking the preset path in uneven frames gives W_s = 0 at the end
  for (const dt of [0.7, 1.9, 0.05, 2.6, 1.3, 1.45]) {
    for (const y of stops(pts, 2, t, t + dt)) { W += springPiece(50, x, y); x = y; }
    t += dt;
    if (Math.abs(t - 2) < 1e-9 || Math.abs(t - 6) < 1e-9) near(W, springWork(50, 0.1, 0.3));
  }
  near(t, 8); near(x, 0.1); near(W, 0, 1e-12);
});
