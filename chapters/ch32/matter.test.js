import test from 'node:test';
import assert from 'node:assert/strict';
import { MU0, idEnc, inducedB, langevin, magnetization, curieOverMmax, sampleCos, coilB0, hysteresis, makeCells, normInv } from './matter.js';

const close = (x, y, rel = 1e-4) => assert.ok(Math.abs(x - y) <= rel * Math.abs(y) + 1e-15, `${x} vs ${y}`);

test('induced magnetic field of a charging circular capacitor (32.3.5, 32.3.7, 32.3.8)', () => {
  // i_d = 2.00 A, R = 50 mm (sim default)
  close(inducedB(2, 0.05, 0.025), 4.00e-6);     // inside: mu0 i_d r / 2 pi R^2
  close(inducedB(2, 0.05, 0.05), 8.00e-6);      // at the rim
  close(inducedB(2, 0.05, 0.1), 4.00e-6);       // outside: mu0 i_d / 2 pi r
  close(inducedB(5, 0.02, 0.02), 5.00e-5);      // largest i, smallest R
  close(inducedB(0.5, 0.1, 0.2), 5.00e-7);      // smallest i, largest R, r = 200 mm
  assert.equal(inducedB(2, 0.05, 0), 0);
  close(idEnc(2, 0.05, 0.025), 0.5); close(idEnc(2, 0.05, 0.08), 2);
  // Ampere-Maxwell: B 2 pi r = mu0 i_d,enc on any loop
  for (const r of [0.01, 0.04, 0.07, 0.15]) close(inducedB(3, 0.06, r) * 2 * Math.PI * r, MU0 * idEnc(3, 0.06, r));
});

test('paramagnet: Langevin curve, Curie law at small B/T, saturation (32.7.2)', () => {
  close(langevin(1), 0.313035); close(langevin(5), 0.800091); close(langevin(0.01), 0.00333331);
  close(curieOverMmax(2e-23), 0.483092);                  // C / M_max in K/T
  close(magnetization(2e-23, 1, 1), 0.426633);            // B/T = 1 T/K
  close(magnetization(2e-23, 3, 1), 0.770335);            // B/T = 3 T/K
  close(magnetization(2e-23, 5, 300), 0.00805122);        // small B/T: on the Curie line
  close(magnetization(2e-23, 5, 300), 0.483092 * 5 / 300, 2e-3);
  assert.equal(magnetization(2e-23, 0, 50), 0);
  assert.ok(magnetization(2e-23, 5, 1) < 1 && magnetization(2e-23, 5, 1) > 0.85);
  // sampled cos(theta) has mean L(x)
  for (const x of [0.3, 2, 7]) { let m = 0; const n = 4000; for (let j = 0; j < n; j++) m += sampleCos(x, (j + 0.5) / n); close(m / n, langevin(x), 2e-3); }
});

test('Rowland ring field and hysteresis loop (32.8.1, 32.8.2)', () => {
  close(coilB0(2, 1000), 2.51327e-3);
  close(coilB0(-0.5, 1000), -6.28319e-4);
  close(normInv(0.975), 1.95996, 1e-5);
  const h = hysteresis({ cells: makeCells(300) });
  assert.ok(Math.abs(h.BM()) < 0.05);                     // unmagnetized start (point a)
  close(h.to(3e-3), 1.49926);                             // saturated (point b): all domains along B_0
  const Br = h.to(0);
  assert.ok(Br > 0.8);                                     // point c: magnetized with no coil current
  close(h.to(-3e-3), -1.49926);                           // point d
  close(h.to(0), -Br);                                     // point e
  // coercive field: B_M changes sign between 0.3 mT and 1.0 mT on the way up
  assert.ok(h.to(0.3e-3) < 0 && h.to(1.0e-3) > 0);
  h.reset(); assert.ok(Math.abs(h.BM()) < 0.05);
  // the curve does not retrace: same B_0, different B_M going up and down
  h.to(3e-3); const down = h.to(0.5e-3); h.to(-3e-3); const up = h.to(0.5e-3);
  assert.ok(down - up > 0.5);
});
