// 6장 계산(forces.js) 시험. 마찰력, 항력 낙하의 정확한 해, 구심력.
import test from 'node:test';
import assert from 'node:assert/strict';
import { G, frictionAt, slide, drag, terminal, fall, centripetal } from './forces.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('static friction matches the push up to f_s,max (6.1.1)', () => {
  const s = frictionAt(5, 2, 0.5, 0.3, 0);
  near(s.FN, 2 * G); near(s.fsMax, 0.5 * 2 * G); near(s.fk, 0.3 * 2 * G);
  assert.equal(s.sliding, false); near(s.f, 5); near(s.a, 0);
  const edge = frictionAt(0.5 * 2 * G, 2, 0.5, 0.3, 0);   // exactly f_s,max: still at rest
  assert.equal(edge.sliding, false);
  near(frictionAt(0, 2, 0.5, 0.3, 0).f, 0);              // no push, no friction
});

test('breakaway: kinetic friction f_k = mu_k F_N (6.1.2)', () => {
  const s = frictionAt(10, 2, 0.5, 0.3, 0);               // 10 N > 9.8 N
  assert.equal(s.sliding, true); near(s.f, 0.3 * 2 * G); near(s.a, (10 - 0.3 * 2 * G) / 2);
  const k = frictionAt(1, 2, 0.5, 0.3, 3);                // still sliding with a weak push
  assert.equal(k.sliding, true); near(k.f, 0.3 * 2 * G); assert.ok(k.a < 0);
});

test('slide: constant push equal to f_k keeps constant velocity', () => {
  const fk = 0.3 * 2 * G, p = slide(0, 2, fk, 2, 0.5, 0.3, 1.5);
  assert.equal(p.length, 1); near(p[0].v, 2); near(p[0].x, 3); near(p[0].f, fk);
});

test('slide: decelerating block stops exactly, then static friction holds it', () => {
  const m = 2, fk = 0.3 * m * G, F = 2, a = (F - fk) / m, v0 = 1.5;
  const p = slide(0, v0, F, m, 0.5, 0.3, 2);
  const ts = -v0 / a;
  assert.equal(p.length, 2);
  near(p[0].h, ts); near(p[0].v, 0); near(p[0].x, v0 * ts + a * ts * ts / 2);
  near(p[1].h, 2 - ts); near(p[1].f, F); near(p[1].x, p[0].x); near(p[1].v, 0);
  let x = 0, v = v0;                                      // many small steps give the same stop point
  for (let i = 0; i < 400; i++) { const q = slide(x, v, F, m, 0.5, 0.3, 0.005); ({ x, v } = q[q.length - 1]); }
  near(x, p[1].x, 1e-9); near(v, 0);
});

test('drag force and terminal speed (6.2.1, 6.2.3)', () => {
  near(drag(0.5, 1.2, 0.02, 10), 0.5 * 0.5 * 1.2 * 0.02 * 100);
  const vt = terminal(9.8, 0.5, 1.2, 0.02);
  near(drag(0.5, 1.2, 0.02, vt), 9.8, 1e-9);              // D = F_g at v_t
  near(terminal(4 * 9.8, 0.5, 1.2, 0.02), 2 * vt);        // v_t grows as the square root of F_g
  near(terminal(9.8, 0.5, 1.2, 0.08), vt / 2);            // and falls as 1/sqrt(A)
});

test('fall: exact solution agrees with fine Euler steps and approaches v_t', () => {
  const vt = 40, g = G, k = g / (vt * vt);                 // dv/dt = g - k v^2
  const exact = fall(0, 0, vt, 3);
  let y = 0, v = 0;
  const h = 1e-5;
  for (let i = 0; i < 3 / h; i++) { const a = g - k * v * v; y += v * h + a * h * h / 2; v += a * h; }
  near(exact.v, v, 1e-3); near(exact.y, y, 1e-3);
  near(exact.v, vt * Math.tanh(g * 3 / vt));
  near(fall(0, 0, vt, 0.01).v, g * 0.01, 1e-4);           // starts like free fall
  near(fall(0, vt, vt, 2).v, vt); near(fall(0, vt, vt, 2).y, 2 * vt);
  const late = fall(0, 0, vt, 60);
  near(late.v, vt, 1e-6);
  let s = { y: 0, v: 0 };                                  // splitting the time changes nothing
  for (let i = 0; i < 30; i++) s = fall(s.y, s.v, vt, 0.1);
  near(s.v, exact.v, 1e-9); near(s.y, exact.y, 1e-9);
});

test('fall: faster than v_t slows down to v_t (larger area A)', () => {
  const vt = 20, v0 = 40, g = G, k = g / (vt * vt);
  const exact = fall(0, v0, vt, 2);
  let y = 0, v = v0;
  const h = 1e-5;
  for (let i = 0; i < 2 / h; i++) { const a = g - k * v * v; y += v * h + a * h * h / 2; v += a * h; }
  near(exact.v, v, 1e-3); near(exact.y, y, 1e-3);
  assert.ok(exact.v > vt && exact.v < v0);
  near(fall(0, v0, vt, 60).v, vt, 1e-6);
});

test('centripetal acceleration and force (6.3.1, 6.3.2)', () => {
  const c = centripetal(0.5, 2, 1.5);
  near(c.a, 4 / 1.5); near(c.F, 0.5 * 4 / 1.5); near(c.F, 0.5 * c.a);
  near(centripetal(0.5, 4, 1.5).F, 4 * c.F);              // double the speed: four times the force
  near(centripetal(0.5, 2, 3).F, c.F / 2);                 // double the radius: half the force
});
