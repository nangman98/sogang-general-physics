import test from 'node:test';
import assert from 'node:assert/strict';
import { R, kB, GASES, vrms, pressure, kavg, vavg, vprob, maxwell, frac, rng, sampleVelocities, speed, rmsOf, KINDS, gammaOf, adiabatic, isotherm } from './kinetic.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) <= e, `${x} vs ${y}`);
const rel = (x, y, e) => assert.ok(Math.abs(x - y) <= e * Math.abs(y), `${x} vs ${y} (rel ${e})`);

test('rms speeds of Table 19.3.1 at 300 K (19.3.5)', () => {
  const table = { H2: 1920, He: 1370, H2O: 645, N2: 517, O2: 483, CO2: 412, SO2: 342 };
  for (const g of GASES) rel(vrms(300, g.M), table[g.key], 0.005);
});

test('pressure from rms speed equals the ideal gas law (19.3.4, 19.2.1)', () => {
  for (const g of GASES) for (const T of [80, 300, 1000]) {
    near(pressure(1, g.M, vrms(T, g.M), 0.027), 1 * R * T / 0.027, 1e-6);
    near(pressure(2.5, g.M, vrms(T, g.M), 0.01), isotherm(2.5, T, 0.01), 1e-6);
  }
});

test('average translational kinetic energy is the same for every gas (19.4.1, 19.4.2)', () => {
  const NA = R / kB;                          // k = R/N_A (19.2.3)
  for (const g of GASES) {
    const m = g.M / NA;                       // mass of one molecule
    rel(0.5 * m * vrms(300, g.M) ** 2, kavg(300), 1e-12);
  }
  rel(kavg(300), 6.21e-21, 0.001);
});

test('Maxwell distribution: area 1, averages and peak (19.6.2, 19.6.4-19.6.9)', () => {
  const M = 28e-3, T = 300, vp = vprob(T, M), top = 12 * vp;
  near(frac(0, top, T, M, 4000), 1, 1e-9);
  const integ = f => { const n = 4000, h = top / n; let s = f(0) + f(top); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(i * h); return s * h / 3; };
  rel(integ(v => v * maxwell(v, T, M)), vavg(T, M), 1e-9);          // (19.6.4) = (19.6.5)
  rel(Math.sqrt(integ(v => v * v * maxwell(v, T, M))), vrms(T, M), 1e-9);   // (19.6.6)-(19.6.8)
  const d = 1e-3 * vp;                                                // dP/dv = 0 at v_P
  assert.ok(maxwell(vp, T, M) > maxwell(vp - d, T, M) && maxwell(vp, T, M) > maxwell(vp + d, T, M));
  assert.ok(vp < vavg(T, M) && vavg(T, M) < vrms(T, M));
  // area under the curve stays 1 at another temperature, and the curve moves to slower speeds when it is colder (Fig. 19.6.1b)
  near(frac(0, 12 * vprob(80, M), 80, M, 4000), 1, 1e-9);
  assert.ok(vprob(80, M) < vp);
  near(frac(500, 400, T, M), 0);
});

test('sampled velocities follow the Maxwell distribution', () => {
  const M = 32e-3, T = 300, rand = rng(7), vs = sampleVelocities(200000, T, M, rand);
  rel(rmsOf(vs), vrms(T, M), 0.01);
  const vx2 = vs.reduce((s, v) => s + v[0] * v[0], 0) / vs.length;   // (v_x²)avg = (v²)avg/3
  rel(vx2, rmsOf(vs) ** 2 / 3, 0.02);
  const sp = vs.map(speed), vp = vprob(T, M);
  for (const [a, b] of [[0, 0.5 * vp], [0.5 * vp, vp], [vp, 1.5 * vp], [1.5 * vp, 2.5 * vp]]) {
    const counted = sp.filter(s => s >= a && s < b).length / sp.length;
    near(counted, frac(a, b, T, M), 0.006);
  }
  const r1 = rng(3), r2 = rng(3);
  for (let i = 0; i < 5; i++) assert.equal(r1(), r2());
});

test('adiabatic expansion (19.9.1-19.9.4, Table 19.8.1, Table 19.9.1)', () => {
  near(gammaOf(KINDS.mono), 5 / 3, 1e-12);
  near(gammaOf(KINDS.di), 7 / 5, 1e-12);
  near(KINDS.di.Cp - KINDS.di.CV, R, 1e-12);                          // (19.7.13)
  for (const kind of Object.values(KINDS)) {
    const g = gammaOf(kind), s0 = { n: 1, Ti: 400, Vi: 0.01, kind };
    const i = adiabatic({ ...s0, V: 0.01 });
    near(i.p, isotherm(1, 400, 0.01), 1e-9); near(i.T, 400); near(i.W, 0);
    for (const V of [0.006, 0.02, 0.03]) {
      const f = adiabatic({ ...s0, V });
      rel(f.p * V ** g, i.p * 0.01 ** g, 1e-12);                        // pV^γ = constant
      rel(f.T * V ** (g - 1), 400 * 0.01 ** (g - 1), 1e-12);           // TV^(γ−1) = constant
      rel(f.p * V, 1 * R * f.T, 1e-12);                                 // still pV = nRT
      const n = 2000, h = (V - 0.01) / n; let s = 0;                    // W = ∫p dV
      for (let k = 0; k <= n; k++) s += (k === 0 || k === n ? 1 : k % 2 ? 4 : 2) * adiabatic({ ...s0, V: 0.01 + k * h }).p;
      rel(s * h / 3, f.W, 1e-8);
      assert.equal(Math.sign(f.W), Math.sign(V - 0.01));                 // expansion: gas does work, cools
      assert.equal(Math.sign(f.T - 400), -Math.sign(V - 0.01));
    }
  }
});
