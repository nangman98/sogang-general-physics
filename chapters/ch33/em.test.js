import test from 'node:test';
import assert from 'node:assert/strict';
import { C, MEDIA, frequency, fields, cosSquared, oneHalf, between, twoSheets, refractAngle, criticalAngle, sig } from './em.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e * Math.max(1, Math.abs(y)), `${x} vs ${y}`);

// 손계산은 교재 식으로 따로 한 값이다. f = c/λ, E = E_m sin(kx − ωt), B_m = E_m/c.
test('em wave sim: frequency at default and both ends of λ (c = 3.0e8 m/s)', () => {
  near(frequency(500e-9), 6.00e14);
  near(frequency(400e-9), 7.50e14);
  near(frequency(700e-9), 4.285714285714e14, 1e-12);
});

test('em wave sim: E and B at P (33.1.1, 33.1.2, 33.1.5)', () => {
  let f = fields(300, 500e-9, 125e-9, 0);              // kx = π/2 → E = E_m, B = E_m/c = 1.00e-6 T
  near(f.E, 300); near(f.B, 1.0e-6);
  f = fields(300, 500e-9, 0, 500e-9 / C / 4);            // ωt = π/2 → E = −E_m
  near(f.E, -300); near(f.B, -1.0e-6);
  f = fields(300, 700e-9, 600e-9, 1e-15);               // 2π(600/700 − 0.3/0.7) → sin = 0.433884
  near(f.E, 130.1651217, 1e-8); near(f.B, 4.33883739e-7, 1e-8);
  f = fields(300, 400e-9, 2000e-9, 3e-15);              // x = 5λ, t = 2.25T → sin(−4.5π) = −1
  near(f.E, -300, 1e-9);
  for (const [x, t] of [[130e-9, 0.7e-15], [1777e-9, 4.1e-15]]) { const g = fields(300, 550e-9, x, t); if (Math.abs(g.B) > 1e-12) near(g.E / g.B, 3.0e8); }
});

test('polarization sim: one-half rule and cosine-squared rule (33.4.1, 33.4.3)', () => {
  near(oneHalf(1), 0.5);
  near(cosSquared(1, 0), 1); near(cosSquared(1, 60), 0.25); assert.equal(cosSquared(1, 90), 0);
  near(between(0, 40), 40); near(between(30, -75), 75); near(between(-90, 90), 0); near(between(80, -80), 20);
  let r = twoSheets(1, true, 0, 40);     // default: I1 = 0.5, I2 = 0.5 cos²40° = 0.293412
  near(r.I1, 0.5); near(r.theta, 40); near(r.I2, 0.2934120444, 1e-9);
  r = twoSheets(1, true, 0, 90);         // crossed sheets: no light
  near(r.I1, 0.5); assert.equal(r.I2, 0);
  r = twoSheets(1, true, -90, 90);       // ends of both sliders: same direction
  near(r.theta, 0); near(r.I2, 0.5);
  r = twoSheets(1, false, 30, -75);      // vertical input: I1 = cos²30° = 0.75, θ = 75°, I2 = 0.0502405
  near(r.I1, 0.75); near(r.theta, 75); near(r.I2, 0.0502404736, 1e-9);
  r = twoSheets(1, false, 90, 0);        // vertical light into a horizontal sheet
  assert.equal(r.I1, 0); assert.equal(r.I2, 0);
});

test('refraction sim: Snell law and critical angle (33.5.2, 33.6.2)', () => {
  const air = MEDIA.air.n, water = MEDIA.water.n, crown = MEDIA.crown.n, dia = MEDIA.diamond.n;
  near(refractAngle(air, water, 40), 28.9102577567, 1e-9);   // default
  near(refractAngle(air, water, 0), 0);
  near(refractAngle(air, dia, 90), 24.4150090053, 1e-9);      // grazing incidence ends at θ_c of diamond
  near(refractAngle(water, dia, 30), 15.9497018446, 1e-9);
  assert.equal(refractAngle(water, air, 50), null);           // past θ_c = 48.77°
  assert.equal(refractAngle(crown, air, 50), null);
  near(refractAngle(air, air, 37), 37);
  near(criticalAngle(water, air), 48.7724191804, 1e-9);
  near(criticalAngle(crown, air), 41.1540270766, 1e-9);
  near(criticalAngle(crown, water), 61.0449756281, 1e-9);
  assert.equal(criticalAngle(air, water), null);
  assert.equal(criticalAngle(water, water), null);
});

test('three significant figures', () => {
  assert.equal(sig(6e14), '6.00\\times10^{14}');
  assert.equal(sig(-8.23e-7), '-8.23\\times10^{-7}');
  assert.equal(sig(28.9102577567), '28.9');
  assert.equal(sig(0.2934120444), '0.293');
  assert.equal(sig(0.0502404736), '0.0502');
  assert.equal(sig(300), '300');
  assert.equal(sig(-299.99), '-300');
  assert.equal(sig(0), '0');
});
