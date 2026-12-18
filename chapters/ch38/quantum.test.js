import test from 'node:test';
import assert from 'node:assert/strict';
import { HEV, ME, U, photonEnergy, kmax, vstop, cutoff, current, comptonWavelength, shift, compton, momentum, deBroglie, fringe, prob, bOf, transmission , scatterLambda, graphitePhoton, CARBON } from './quantum.js';

const rel = (x, y, e = 2e-3) => assert.ok(Math.abs(x - y) <= e * Math.abs(y), `${x} vs ${y}`);
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('photoelectric effect (38.1.2, 38.2.1-38.2.3)', () => {
  // sodium, Phi = 2.28 eV (cutoff 5.5e14 Hz in Fig. 38.2.2): f0 = 2.28/4.14e-15 = 5.5072e14 Hz
  rel(cutoff(2.28), 5.5072e14);
  // default f = 7.00e14 Hz: hf = 4.14e-15 x 7e14 = 2.898 eV, Kmax = 0.618 eV, Vstop = 0.618 V
  rel(photonEnergy(7e14), 2.898); rel(kmax(7e14, 2.28), 0.618); rel(vstop(7e14, 2.28), 0.618);
  // slider ends: f = 3.0e14 (below cutoff) gives nothing, f = 2.0e15 Hz: hf = 8.28 eV, Kmax = 6.00 eV (sodium), 3.78 eV (tungsten 4.50 eV)
  near(kmax(3e14, 2.28), 0); rel(kmax(2e15, 2.28), 6.00); rel(kmax(2e15, 4.50), 3.78);
  // slope of Vstop-f is h/e = 4.14e-15 V/Hz
  rel((vstop(1.5e15, 2.28) - vstop(1e15, 2.28)) / 5e14, 4.14e-15);
  // current: R = 1.00e10 photons/s, V = 0 -> i = 1.60e-19 x 1e10 = 1.60e-9 A, half of Kmax stops half of them
  rel(current(7e14, 2.28, 1e10, 0), 1.6e-9);
  rel(current(7e14, 2.28, 1e10, 0.309), 0.8e-9);
  near(current(7e14, 2.28, 1e10, 0.7), 0);
  near(current(5e14, 2.28, 2e10, 0), 0);   // below cutoff: no current however bright
});

test('Compton shift (38.3.5)', () => {
  // electron Compton wavelength h/mc = 6.63e-34/(9.11e-31 x 3e8) = 2.4259e-12 m
  rel(comptonWavelength(ME), 2.4259e-12);
  near(shift(0, ME), 0);
  rel(shift(Math.PI / 2, ME), 2.4259e-12);
  rel(shift(Math.PI, ME), 4.8518e-12);
  // carbon atom m = 12 u = 1.992e-26 kg: h/mc = 1.1094e-16 m
  rel(shift(Math.PI / 2, 12 * U), 1.1094e-16);
});

test('Compton: energy to the electron and recoil angle (38.3.2-38.3.4)', () => {
  // lambda = 71.1 pm, phi = 90 deg: lambda' = 73.526 pm,
  // K = hc(1/lambda - 1/lambda')/e = 6.63e-34 x 3e8 x (1/71.1e-12 - 1/73.526e-12)/1.6e-19 = 576.87 eV
  const a = compton(71.1e-12, Math.PI / 2, ME);
  rel(a.lp, 73.526e-12, 1e-4); rel(a.K, 576.87, 1e-3);
  // theta: tan(theta) = (h/lambda')/(h/lambda) = lambda/lambda' = 0.96701 -> 44.04 deg
  rel(a.theta * 180 / Math.PI, 44.04, 1e-3);
  // phi = 180 deg: lambda' = 75.952 pm, electron goes straight ahead, K = 6.63e-34 x 3e8 x (1/71.1e-12 - 1/75.952e-12)/1.6e-19 = 1116.9 eV
  const b = compton(71.1e-12, Math.PI, ME);
  rel(b.lp, 75.952e-12, 1e-4); rel(b.K, 1116.9, 1e-3); near(b.theta, 0, 1e-9);
  // phi = 0: nothing changes
  const c = compton(10e-12, 0, ME);
  near(c.dl, 0); near(c.K, 0, 1e-9);
});

test('de Broglie wavelength (38.5.1)', () => {
  // K = 50 eV: p = sqrt(2 x 9.11e-31 x 50 x 1.6e-19) = 3.8181e-24 kg m/s, lambda = 6.63e-34/3.8181e-24 = 1.7365e-10 m
  rel(momentum(50), 3.8181e-24); rel(deBroglie(momentum(50)), 1.7365e-10);
  // K = 1 eV: p = 5.3994e-25, lambda = 1.2279e-9 m; K = 100 eV: lambda = 1.2279e-10 m
  rel(deBroglie(momentum(1)), 1.2279e-9); rel(deBroglie(momentum(100)), 1.2279e-10);
  // fringe spacing lambda D/d with d = 1.00 um, D = 1.00 m: 1.7365e-4 m for 50 eV
  rel(fringe(1.7365e-10, 1e-6, 1), 1.7365e-4);
  near(prob(0, 1e-10, 1e-6, 1), 1); near(prob(0.5e-4, 1e-10, 1e-6, 1), 0, 1e-12);   // first dark fringe at half the spacing
});

test('barrier tunneling (38.9.1, 38.9.2)', () => {
  // Ub - E = 6.8 - 5.1 = 1.7 eV: b = sqrt(8 pi^2 x 9.11e-31 x 1.7 x 1.6e-19)/6.63e-34 = 6.6716e9 1/m
  rel(bOf(6.8, 5.1), 6.6716e9);
  // L = 0.200 nm (default): T = exp(-2 x 6.6716e9 x 2e-10) = exp(-2.6686) = 0.069358
  rel(transmission(6.8, 5.1, 2e-10), 0.069358, 3e-3);
  // L = 750 pm: exp(-10.007) = 4.5e-5
  rel(transmission(6.8, 5.1, 750e-12), 4.5e-5, 1e-2);
  // L = 1.00 nm, Ub - E = 9.5 eV (slider ends): b = 1.5771e10, T = exp(-31.542) = 1.99e-14
  rel(bOf(10, 0.5), 1.5771e10); rel(transmission(10, 0.5, 1e-9), 1.99e-14, 1e-2);
  // L = 0.05 nm, Ub - E = 0.1 eV: b = 1.6181e9, T = exp(-0.16181) = 0.8506
  rel(transmission(5, 4.9, 5e-11), 0.8506, 1e-3);
});

test('barrier wave function for the |psi|^2 picture (Fig. 38.9.3)', async () => {
  const { barrier } = await import('./quantum.js');
  for (const [Ub, En, L] of [[6.8, 5.1, 2e-10], [10, 0.5, 1e-9], [5, 4.9, 5e-11], [6.8, 5.1, 7.5e-10]]) {
    const s = barrier(Ub, En, L);
    near(s.r2 + s.t2, 1, 1e-9);                                       // nothing is lost
    rel(s.psi2(L - 1e-16), s.psi2(L + 1e-16), 1e-4);                  // continuous at x = L
    near(s.psi2(-1e-16), s.psi2(1e-16), 1e-4);                        // continuous at x = 0
  }
  // thick barrier: exact T approaches 16 (E/Ub)(1 - E/Ub) e^{-2bL}; for 6.8, 5.1 eV, L = 750 pm: 16 x 0.75 x 0.25 x 4.5e-5 = 1.35e-4
  rel(barrier(6.8, 5.1, 7.5e-10).t2, 16 * 0.75 * 0.25 * transmission(6.8, 5.1, 7.5e-10), 2e-3);
  // the sim decides pass or bounce with t2 (2026-12-18). Closed form T = [1 + Ub^2 sinh^2(bL) / (4E(Ub - E))]^-1
  // 5.1 eV, L = 0.2 nm: bL = 1.33430, sinh = 1.76701, T = 1/(1 + 46.24 x 3.12232/34.68) = 0.19368
  near(barrier(6.8, 5.1, 2e-10).t2, 0.19368, 1e-4);
  // 6.7 eV: b = 1.6181e9 m^-1, bL = 0.32362, sinh = 0.32929, T = 1/(1 + 46.24 x 0.108434/2.68) = 0.34832
  near(barrier(6.8, 6.7, 2e-10).t2, 0.34832, 1e-4);
});

test('Compton wavelength found from energy and momentum conservation only (38.3.2-38.3.5)', () => {
  // Mo K-alpha 71.1 pm on a loose electron: phi = 90 deg -> 73.526 pm, 180 deg -> 75.952 pm, 0 -> 71.1 pm (same numbers as 38.3.5)
  rel(scatterLambda(71.1e-12, Math.PI / 2, ME), 73.526e-12, 1e-5);
  rel(scatterLambda(71.1e-12, Math.PI, ME), 75.952e-12, 1e-5);
  rel(scatterLambda(71.1e-12, 0, ME), 71.1e-12, 1e-9);
  // shift does not depend on the incoming wavelength: Cu K-alpha 154.1 pm at 90 deg -> 156.526 pm, Ag K-alpha 56.1 pm at 135 deg -> 56.1 + 2.4259(1 + 0.70711) = 60.241 pm
  rel(scatterLambda(154.1e-12, Math.PI / 2, ME), 156.526e-12, 1e-5);
  rel(scatterLambda(56.1e-12, 3 * Math.PI / 4, ME), 60.2413e-12, 1e-5);
  // carbon atom (whole atom recoils): shift at 90 deg = h/(Mc) = 6.63e-34/(1.99e-26 x 3e8) = 1.1106e-16 m, tiny
  rel(scatterLambda(71.1e-12, Math.PI / 2, CARBON) - 71.1e-12, 1.1106e-16, 1e-2);
  // with no spread and only loose electrons the graphite photon equals the conservation result
  rel(graphitePhoton(71.1e-12, Math.PI / 2, Math.random, { pFree: 1, sFree: 0, sInst: 0 }), 73.526e-12, 1e-5);
});
