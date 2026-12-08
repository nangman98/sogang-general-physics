import test from 'node:test';
import assert from 'node:assert/strict';
import { C, gamma, properTime, dilate, lightClock, contract, passTimes, kinetic, classicalK, fromK, PARTICLES, runClock, accelerate, FLIGHT } from './relativity.js';

const rel = (x, y, e = 1e-3) => assert.ok(Math.abs(x - y) <= e * Math.abs(y), `${x} vs ${y}`);
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('Lorentz factor (37.1.8)', () => {
  near(gamma(0), 1);
  rel(gamma(0.6), 1.25, 1e-12);
  rel(gamma(0.8), 5 / 3, 1e-12);
  rel(gamma(0.99), 7.0888, 1e-4);         // 1/sqrt(1 - 0.9801) = 1/sqrt(0.0199)
  rel(gamma(0.9999), 70.712, 1e-4);        // textbook: gamma grows without bound
});

test('light clock in the train and on the platform (37.1.3, 37.1.4, 37.1.9)', () => {
  // D = 1.00 m: dt0 = 2(1.00)/2.99792458e8 = 6.6713e-9 s
  rel(properTime(1), 6.6713e-9, 1e-4);
  // beta = 0 (default start), 0.6, 0.99 (slider end)
  const a = lightClock(1, 0);
  rel(a.dt, 6.6713e-9, 1e-4); near(a.shift, 0); near(a.L, 1);
  const b = lightClock(1, 0.6);           // dt = 1.25 x 6.6713 ns = 8.3391 ns, v dt = 0.6 c dt = 1.5 m, L = sqrt(1 + 0.75^2) = 1.25 m
  rel(b.dt, 8.3391e-9, 1e-4); rel(b.shift, 1.5, 1e-9); rel(b.L, 1.25, 1e-9);
  rel(2 * b.L / C, b.dt, 1e-12);          // (37.1.4) dt = 2L/c
  const c = lightClock(1, 0.99);          // dt = 7.0888 x 6.6713 = 47.292 ns
  rel(c.dt, 4.7292e-8, 1e-4);
  rel(dilate(10, 0.8), 16.667, 1e-4);
});

test('length contraction (37.2.1)', () => {
  near(contract(100, 0), 100);
  rel(contract(100, 0.6), 80, 1e-12);
  rel(contract(230, 0.8), 138, 1e-12);
  rel(contract(500, 0.99), 70.534, 1e-4);   // 500 x sqrt(0.0199)
  rel(contract(50, 0.1), 49.749, 1e-4);
});

test('front and back of the ship pass point A (37.2.2, 37.2.3)', () => {
  // L0 = 230 m, beta = 0.8: observer L/v = 138/(0.8 c) = 5.7539e-7 s, ship L0/v = 230/(0.8 c) = 9.5899e-7 s
  const p = passTimes(230, 0.8);
  rel(p.observer, 5.7539e-7, 1e-4); rel(p.ship, 9.5899e-7, 1e-4);
  rel(p.ship / p.observer, 5 / 3, 1e-12);   // the two are tied by time dilation
  const q = passTimes(100, 0.1);           // 99.499/(0.1 c) = 3.3189e-6 s
  rel(q.observer, 3.3189e-6, 1e-4);
});

test('kinetic energy, classical limit, momentum (37.6.2, 37.6.12, 37.6.13, 37.6.16)', () => {
  const me = PARTICLES.electron.mc2, mp = PARTICLES.proton.mc2;
  near(me, 0.511); near(mp, 938);
  rel(kinetic(me, 0.6), 0.12775, 1e-4);       // 0.511 x 0.25
  rel(classicalK(me, 0.6), 0.09198, 1e-4);    // 0.5 x 0.511 x 0.36
  rel(kinetic(me, 0.01), classicalK(me, 0.01), 1e-4);   // slow: the two agree
  // K = 1.00 MeV electron: gamma = 1 + 1/0.511 = 2.9569, beta = sqrt(1 - 1/2.9569^2) = 0.94108, pc = 2.9569 x 0.511 x 0.94108 = 1.4220 MeV
  const e1 = fromK(1, me);
  rel(e1.gamma, 2.9569, 1e-4); rel(e1.beta, 0.94108, 1e-4); rel(e1.pc, 1.4220, 1e-4);
  rel(e1.E ** 2, e1.pc ** 2 + me ** 2, 1e-12);          // (37.6.16)
  // K = 0.511 keV electron (bottom of the slider): gamma = 1.001, beta = sqrt(1 - 1/1.002001) = 0.044688
  rel(fromK(0.000511, me).beta, 0.044688, 1e-4);
  // K = 100 mc^2 proton (top of the slider, 93.8 GeV): gamma = 101, beta = 0.99995
  rel(fromK(93800, mp).beta, 0.999951, 1e-5);
  rel(fromK(938, mp).gamma, 2, 1e-12);
  rel(kinetic(mp, fromK(500, mp).beta), 500, 1e-9);
});

test('light clock run step by step with light speed c in every frame (37.1.3, 37.1.4, 37.1.9)', () => {
  // beta = 0: dt0 = 2(1.00 m)/c = 6.6713 ns. beta = 0.6: 8.3391 ns, light travels 1.5 m sideways, L = 1.25 m. beta = 0.99: 47.292 ns
  const a = runClock(1, 0), b = runClock(1, 0.6), c = runClock(1, 0.99);
  rel(a.dt, 6.6713e-9, 1e-4); near(a.shift, 0); rel(a.L, 1, 1e-9);
  rel(b.dt, 8.3391e-9, 1e-4); rel(b.shift, 1.5, 1e-6); rel(b.L, 1.25, 1e-6);
  rel(c.dt, 4.7292e-8, 1e-4);
  // measured ratio equals gamma (37.1.8): 1.25 at 0.6, 1.6667 at 0.8
  rel(runClock(1, 0.8).dt / a.dt, 1.6667, 1e-4);
});

test('particle pushed by a constant force: speed stays below c, K = mc^2(gamma - 1) (37.6.2, 37.6.13)', () => {
  const me = PARTICLES.electron.mc2;
  // W = 1.00 MeV on an electron: gamma = 2.9569, beta = 0.94108. Work-energy: K = W
  const a = accelerate(1, me);
  rel(a.K, 1, 1e-3); rel(a.beta, 0.94108, 1e-3);
  // W = 5.11 keV (slider bottom 10^-2 mc^2): gamma = 1.01, beta = sqrt(1 - 1/1.0201) = 0.14037
  rel(accelerate(0.00511, me).beta, 0.14037, 1e-3);
  // W = 15 MeV (Bertozzi top): gamma = 1 + 15/0.511 = 30.354, beta = 0.99946; flight 8.40 m takes 8.40/(0.99946 c) = 28.035 ns
  const c = accelerate(15, me);
  rel(c.beta, 0.99946, 1e-4); rel(FLIGHT / (c.beta * C), 2.8035e-8, 1e-3);
  // classical 1/2 m v^2 = 15 MeV would give v = sqrt(2 x 15/0.511) c = 7.66 c, the run never passes c
  assert.ok(c.beta < 1);
});
