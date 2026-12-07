import test from 'node:test';
import assert from 'node:assert/strict';
import { omegaLC, omegaDamped, lcState, XC, XL, single, vAt, iAt, rlc, transformer } from './ac.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) <= e * Math.max(1, Math.abs(y)), `${x} vs ${y}`);
const close = (x, y, rel = 1e-4) => assert.ok(Math.abs(x - y) <= rel * Math.abs(y), `${x} vs ${y}`);

test('LC angular frequency (31.1.4) against hand values', () => {
  close(omegaLC(10e-3, 10e-6), 3162.28);      // sim default L = 10 mH, C = 10 uF
  close(omegaLC(100e-3, 20e-6), 707.107);     // largest L and C
  close(omegaLC(10e-3, 1e-6), 10000);         // smallest L and C
  close(omegaLC(50e-3, 5e-6), 2000);          // middle
});

test('damped angular frequency (31.2.5)', () => {
  close(omegaDamped(50e-3, 10e-6, 20), 1400);  // w^2 = 2e6, (R/2L)^2 = 4e4
  close(omegaDamped(10e-3, 10e-6, 0), 3162.28);
  close(omegaDamped(100e-3, 20e-6, 40), 678.233); // w^2 = 5e5, (R/2L)^2 = 4e4
  assert.ok(Number.isNaN(omegaDamped(10e-3, 10e-6, 70)));   // R > 2 sqrt(L/C) = 63.2 ohm
});

test('undamped LC: q = Q cos wt, energy U_E + U_B = Q^2/2C (31.1.1, 31.1.2, 31.1.12)', () => {
  const L = 10e-3, C = 10e-6, Q = 100e-6, w = 3162.2777, T = 2 * Math.PI / w;
  const s0 = lcState(L, C, 0, Q, 0);
  near(s0.q, Q); near(s0.i, 0); close(s0.UE, 5e-4); near(s0.UB, 0);
  const s1 = lcState(L, C, 0, Q, T / 4);
  assert.ok(Math.abs(s1.q) < 1e-6 * Q);
  close(Math.abs(s1.i), 0.316228);            // i max = wQ
  close(s1.UB, 5e-4);                         // all energy in the inductor
  for (const t of [1e-4, 7e-4, 1.3e-3]) { const s = lcState(L, C, 0, Q, t); close(s.UE + s.UB, 5e-4, 1e-9); }
  close(lcState(L, C, 0, Q, T).q, Q, 1e-9);
});

test('damped LC satisfies L q" + R q\' + q/C = 0 with q(0) = Q, i(0) = 0 (31.2.3, 31.2.4)', () => {
  const L = 50e-3, C = 10e-6, R = 20, Q = 100e-6, h = 1e-7;
  const s0 = lcState(L, C, R, Q, 0);
  close(s0.q, Q, 1e-9); assert.ok(Math.abs(s0.i) < 1e-12);
  for (const t of [3e-4, 2e-3, 6e-3]) {
    const a = lcState(L, C, R, Q, t - h), b = lcState(L, C, R, Q, t), c = lcState(L, C, R, Q, t + h);
    const dq = (c.q - a.q) / (2 * h), d2 = (c.q - 2 * b.q + a.q) / (h * h);
    close(b.i, dq, 1e-5);
    assert.ok(Math.abs(L * d2 + R * dq + b.q / C) < 1e-4 * Math.abs(b.q / C) + 1e-6);
  }
  // envelope Q e^{-Rt/2L} / cos(phi): at t = 0.01 s, e^{-2} = 0.135335, tan(phi) = -200/1400
  close(lcState(L, C, R, Q, 0.01).env, 100e-6 * 0.135335 * Math.sqrt(1 + (200 / 1400) ** 2), 1e-5);
});

test('reactances and single-element currents (31.3.6, 31.3.12, 31.3.15, 31.3.22, 31.3.25)', () => {
  close(XC(377, 15e-6), 176.835);
  close(XL(377, 0.230), 86.71);
  const p = { R: 50, C: 15e-6, L: 0.230 };
  const c = single('C', 377, 36, p); close(c.I, 0.203580); near(c.phi, -Math.PI / 2);
  const l = single('L', 377, 36, p); close(l.I, 0.415177); near(l.phi, Math.PI / 2);
  const r = single('R', 377, 36, p); close(r.I, 0.72); near(r.phi, 0);
  close(single('C', 100, 10, p).I, 0.015);    // X_C = 666.67 ohm
  close(single('L', 2000, 50, p).I, 0.108696); // X_L = 460 ohm
  // capacitor current peaks a quarter period before the voltage, inductor current a quarter period after
  const wd = 377, T = 2 * Math.PI / wd;
  near(iAt(c.I, wd, c.phi, 0), c.I);          // i_C max at t = 0 where v = 0 rising
  near(vAt(36, wd, T / 4), 36);
  near(iAt(l.I, wd, l.phi, T / 2), l.I);
});

test('series RLC impedance, current amplitude and phase (31.4.7-31.4.13)', () => {
  const a = rlc(10, 50, 0.1, 10e-6, 1000);     // resonance: w = 1/sqrt(LC) = 1000
  close(a.XL, 100); close(a.XC, 100); close(a.Z, 50); close(a.I, 0.2); near(a.phi, 0);
  const b = rlc(10, 50, 0.1, 10e-6, 500);
  close(b.Z, 158.114); close(b.I, 0.0632456); close(b.phi * 180 / Math.PI, -71.5651);
  const c = rlc(10, 50, 0.1, 10e-6, 2000);
  close(c.Z, 158.114); close(c.phi * 180 / Math.PI, 71.5651);
  const d = rlc(10, 200, 0.2, 5e-6, 300);       // X_L = 60, X_C = 666.67
  close(d.Z, 638.84); close(d.I, 0.0156533);
  close(Math.hypot(b.VR, b.VL - b.VC), 10, 1e-9);   // E_m is the phasor sum
});

test('ideal transformer (31.6.3, 31.6.4, 31.6.6)', () => {
  const a = transformer(120, 200, 400, 100);
  close(a.Vs, 240); close(a.Is, 2.4); close(a.Ip, 4.8); close(a.Req, 25);
  const b = transformer(240, 1000, 50, 10);
  close(b.Vs, 12); close(b.Is, 1.2); close(b.Ip, 0.06); close(b.Req, 4000);
  const c = transformer(100, 500, 500, 50);
  close(c.Vs, 100); close(c.Is, 2); close(c.Ip, 2); close(c.Req, 50);
  for (const t of [a, b, c]) close(t.Ip * [120, 240, 100][[a, b, c].indexOf(t)], t.Is * t.Vs, 1e-9);   // I_pV_p = I_sV_s
  const o = transformer(120, 200, 400, 100, false);
  close(o.Vs, 240); near(o.Is, 0); near(o.Ip, 0);
});
