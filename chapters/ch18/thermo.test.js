import test from 'node:test';
import assert from 'node:assert/strict';
import { C_ICE, C_WATER, L_F, heatSteps, heatTotal, heatState, eint, segAt, ST, PATHS, along, polyWork } from './thermo.js';

const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('heating ice in three steps (18.4.3, 18.4.5)', () => {
  const m = 0.2, Ti = -20, [Q1, Q2, Q3] = heatSteps(m, Ti);
  near(Q1, C_ICE * m * 20); near(Q2, L_F * m); near(Q3, C_WATER * m * 100);
  near(heatTotal(m, Ti), Q1 + Q2 + Q3);
  near(heatState(0, m, Ti).T, -20);
  near(heatState(Q1 / 2, m, Ti).T, -10);                   // Q = c m (Tf - Ti)
  near(heatState(Q1 + Q2 / 4, m, Ti).T, 0);                // melting keeps T at 0 °C
  near(heatState(Q1 + Q2 / 4, m, Ti).melt, m / 4);         // Q = L m for the melted part
  near(heatState(Q1 + Q2 + Q3 / 2, m, Ti).T, 50);
  near(heatState(Q1 + Q2 + Q3 * 2, m, Ti).T, 100);         // stops at the boiling point
});

test('ice at 0 °C starts melting at once', () => {
  const s = heatState(1000, 0.1, 0);
  near(s.T, 0); near(s.melt, 1000 / L_F);
});

test('work is the area under the path (18.5.2)', () => {
  near(segAt(PATHS.iaf[0], 1).W, 300 * 3);                 // isobaric at 300 kPa from 1 L to 4 L, kPa·L = J
  near(segAt(PATHS.iaf[1], 1).W, 0);                       // constant volume
  near(along(PATHS.icf, 1).W, 100 * 3);
  // curve pV^k = const: compare with a fine trapezoid sum
  const c = PATHS.curve[0], pts = [];
  for (let j = 0; j <= 20000; j++) { const q = segAt(c, j / 20000); pts.push([q.V, q.p]); }
  near(segAt(c, 1).W, polyWork(pts), 1e-3);
  near(segAt(c, 1).p, ST.f[1]);
});

test('Q - W is the same for every path from i to f (18.5.3)', () => {
  const dE = eint(...ST.f.slice().reverse()) - eint(...ST.i.slice().reverse());
  near(dE, 1.5 * (400 - 300));
  for (const key of ['curve', 'iaf', 'icf']) {
    const r = along(PATHS[key], 1);
    near(r.Q - r.W, dE); near(r.dE, dE);
  }
  assert.ok(along(PATHS.iaf, 1).W > along(PATHS.curve, 1).W && along(PATHS.curve, 1).W > along(PATHS.icf, 1).W);
});

test('compression gives negative work and a cycle gives Q = W (18.5.7)', () => {
  const b = along(PATHS.back, 1), a = along(PATHS.curve, 1);
  near(b.W, -a.W); near(b.dE, -a.dE); assert.ok(b.W < 0);
  const c = along(PATHS.cycle, 1);
  near(c.dE, 0); near(c.Q, c.W); near(c.W, (300 - 100) * 3);   // clockwise: enclosed area, positive
  near(c.V, ST.i[0]); near(c.p, ST.i[1]);
});

test('heat in each step of path iaf', () => {
  const a = along(PATHS.iaf, 0.6 / 1.1);                  // end of the isobaric step (normalised lengths 0.6 and 0.5)
  near(a.V, ST.a[0]); near(a.p, ST.a[1]);
  near(a.Q, 1.5 * (1200 - 300) + 900);                     // heat absorbed while expanding at constant pressure
  near(along(PATHS.iaf, 1).Q - a.Q, 1.5 * (400 - 1200));   // heat lost while the wedged piston cools
  near(along(PATHS.iaf, 1).Q, 1050);
});
