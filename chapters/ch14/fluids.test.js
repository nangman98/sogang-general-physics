import test from 'node:test';
import assert from 'node:assert/strict';
import { G, P0, LIQUIDS, pressure, hydraulic, dip, flowSpeed, bernoulliP, head, pipeShape, xRate, travel } from './fluids.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) <= e * Math.max(1, Math.abs(y)), `${x} vs ${y}`);

test('pressure grows linearly with depth (14.2.4)', () => {
  const rho = LIQUIDS.water.rho;
  near(pressure(P0, rho, 0), P0);
  near(pressure(P0, rho, 10) - pressure(P0, rho, 5), pressure(P0, rho, 5) - P0);   // equal steps
  near(pressure(P0, rho, 10) - P0, rho * G * 10);                                  // gauge pressure = rho g h
  near(pressure(P0, LIQUIDS.mercury.rho, 1) - P0, 13.6e3 * G);
});

test('hydraulic lever: force, stroke and work (14.4.2-14.4.5)', () => {
  const h = hydraulic(100, 10e-4, 200e-4, 0.2);
  near(h.dp, 100 / 10e-4);
  near(h.Fo, 2000);                    // A_o / A_i = 20
  near(h.Fo / 200e-4, h.dp);           // same pressure change at the output piston
  near(h.dout, 0.01);                  // 20 cm in, 1 cm out
  near(10e-4 * 0.2, 200e-4 * h.dout);  // same displaced volume
  near(h.Wi, h.Wo);                    // W = Fi di = Fo do
  const same = hydraulic(50, 30e-4, 30e-4, 0.1);
  near(same.Fo, 50); near(same.dout, 0.1);
});

test('buoyant force equals the weight of displaced water (14.5.1, 14.5.4)', () => {
  const rho = LIQUIDS.water.rho, L = 0.1;
  const half = dip(2, L, rho, 0.05);                       // heavy block, half in, wide tank
  near(half.d, 0.05); near(half.mf, rho * L * L * 0.05); near(half.Fb, half.mf * G);
  near(half.T, 2 * G - half.Fb); assert.equal(half.floating, false);
  const deep = dip(2, L, rho, 0.3), full = dip(2, L, rho, 0.1);
  near(deep.Fb, full.Fb);                                  // fully under: the force no longer grows with depth
  near(deep.Fb, rho * L ** 3 * G);
  const out = dip(2, L, rho, -0.02);
  near(out.Fb, 0); near(out.T, 2 * G);                     // in air the scale reads the weight
});

test('a floating block displaces its own weight and reads zero (14.5.2, 14.5.3)', () => {
  const rho = LIQUIDS.water.rho, L = 0.1, m = 0.4;
  const f = dip(m, L, rho, 0.09);
  assert.equal(f.floating, true);
  near(f.Fb, m * G); near(f.mf, m); near(f.T, 0);
  near(f.d, m / (rho * L * L));
  const g = dip(m, L, rho, 0.01);                          // not yet deep enough to float
  assert.equal(g.floating, false); assert.ok(g.T > 0);
});

test('water level rises by the submerged volume over the tank area', () => {
  const rho = LIQUIDS.water.rho, L = 0.1, At = 0.3 * 0.3;
  const r = dip(2, L, rho, 0.04, At);
  near(r.d, 0.04 + r.rise);                                // the surface came up to meet the block
  near(r.rise * At, L * L * r.d);
});

test('continuity and Bernoulli along a pipe (14.6.2, 14.7.1, 14.7.2)', () => {
  const rho = LIQUIDS.water.rho, p1 = 1.5e5, A1 = 0.07, v1 = 2, y1 = 0.3;
  const s = pipeShape({ len: 3, xa: 1, xb: 2, A1, A2: 0.035, y1, y2: 1.2 });
  near(flowSpeed(A1, v1, 0.035), 4);
  for (const x of [0, 0.5, 1.2, 1.5, 1.9, 2.5, 3]) {
    const v = flowSpeed(A1, v1, s.A(x)), p = bernoulliP(p1, rho, v1, y1, v, s.y(x));
    near(head(p, rho, v, s.y(x)), head(p1, rho, v1, y1));
    near(s.A(x) * v, A1 * v1);
  }
  const flat = pipeShape({ len: 3, xa: 1, xb: 2, A1, A2: 0.035, y1, y2: y1 });   // same height: faster means lower pressure (14.7.3)
  assert.ok(bernoulliP(p1, rho, v1, y1, flowSpeed(A1, v1, flat.A(2.5)), flat.y(2.5)) < p1);
  near(bernoulliP(p1, rho, 0, y1, 0, 1.3), p1 - rho * G * 1.0);                   // at rest: back to 14.2.3
});

test('a fluid element crosses a straight pipe at the inlet speed', () => {
  const s = pipeShape({ len: 3, xa: 1, xb: 2, A1: 0.07, A2: 0.07, y1: 0.3, y2: 0.3 });
  const tr = travel(s, 1.5);
  near(tr.t.at(-1), 2, 2e-3);
  const n = pipeShape({ len: 3, xa: 1, xb: 2, A1: 0.07, A2: 0.035, y1: 0.3, y2: 0.3 });
  // flat pipe: time = (1/(A1 v1)) ∫A dx = (A1 + A2 + (A1 + A2)/2)/(A1 v1) = 1.5 s
  near(travel(n, 1.5).t.at(-1), 1.5, 2e-3);
  assert.ok(xRate(n, 1.5, 2.5) > xRate(n, 1.5, 0.5));
});
