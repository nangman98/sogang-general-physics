import test from 'node:test';
import assert from 'node:assert/strict';
import { wave, beat, beatFrequency, heardFrequency, doppler, wavelengthToward, emissionTime, detect, V_SOUND } from './sound.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('sum of two equal-amplitude waves is the beat form (17.6.1-17.6.4)', () => {
  for (const t of [0, 0.0013, 0.0371, 0.12, 0.2499]) {
    const { s } = beat(1.5, 224, 216, t);
    near(s, wave(1.5, 224, t) + wave(1.5, 216, t), 1e-12);
  }
});

test('amplitude peaks repeat at the beat frequency (17.6.5)', () => {
  const f1 = 224, f2 = 216, fb = beatFrequency(f1, f2);
  assert.equal(fb, 8);
  near(Math.abs(beat(1, f1, f2, 0).amp), 2);
  near(Math.abs(beat(1, f1, f2, 1 / fb).amp), 2);          // next loud moment
  near(beat(1, f1, f2, 0.5 / fb).amp, 0, 1e-12);            // quiet in between
  assert.equal(beatFrequency(216, 224), 8);
  assert.equal(heardFrequency(224, 216), 220);
});

test('equal frequencies give no beats', () => {
  for (const t of [0, 0.05, 0.2]) near(Math.abs(beat(1, 220, 220, t).amp), 2);
});

test('Doppler sign rule and special cases (17.7.1, 17.7.6, 17.7.9)', () => {
  const f = 100, v = V_SOUND;
  near(doppler(f, 0, 0), f);
  near(doppler(f, 30, 0), f * (v + 30) / v);                 // detector toward, source still
  near(doppler(f, -30, 0), f * (v - 30) / v);                // detector away
  near(doppler(f, 0, 30), f * v / (v - 30));                 // source toward
  near(doppler(f, 0, -30), f * v / (v + 30));                // source away
  assert.ok(doppler(f, 20, 20) > f && doppler(f, -20, -20) < f);
  near(wavelengthToward(f, 0), v / f);
  near(wavelengthToward(f, 40), (v - 40) / f);
});

test('counting wavefronts that reach a moving detector gives f prime', () => {
  const f = 100, uS = 35, uD = -25;                          // source moves right toward D, D moves left toward S
  const src = { x: t => -20 + uS * t, u: () => uS }, det = { x: t => 25 + uD * t, u: () => uD };
  // wavefront k leaves S at t = k/f. Count fronts that arrive at D between t = 0.05 s and 0.35 s.
  const arrivals = [0.05, 0.35].map(t => emissionTime(t, det.x, src.x) * f);
  const counted = Math.floor(arrivals[1]) - Math.floor(arrivals[0]);
  const fp = detect(0.2, src, det, f).fp;
  near(fp, doppler(f, 25, 35));
  assert.ok(Math.abs(counted - fp * 0.3) <= 1, `${counted} fronts vs ${fp * 0.3}`);
  near(detect(0.2, src, det, f).lam, (V_SOUND - 35) / f);
});

test('detector motion does not change the wavelength (17.7)', () => {
  const src = { x: () => 0, u: () => 0 };
  const det = { x: t => 30 - 40 * t, u: () => -40 };
  const r = detect(0.1, src, det, 100);
  near(r.lam, V_SOUND / 100);
  near(r.fp, 100 * (V_SOUND + 40) / V_SOUND);
});
