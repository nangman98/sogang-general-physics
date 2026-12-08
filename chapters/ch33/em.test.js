import test from 'node:test';
import assert from 'node:assert/strict';
import { C, MEDIA, frequency, fields, cosSquared, oneHalf, between, twoSheets, throughSheets, refractAngle, criticalAngle, sig,
  antenna, retune, emitted, fieldAt, crossing } from './em.js';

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

// 2026-12-08 다시 만든 "전자기파" 시뮬레이션. 손계산은 E/E_m = sin(kx − ωt) (33.1.1), k = 2π/λ, ω = 2πf, λ = c/f로 따로 했다.
test('em wave sim: field from the antenna arrives x/c later and equals sin(kx − ωt)', () => {
  let a = antenna(100e6);                                    // 기본 100 MHz, λ = 3 m
  near(fieldAt(a, 0.75, 20e-9), 1, 1e-9);                    // kx − ωt = π/2 − 4π → 1
  near(fieldAt(a, 1.5, 20e-9), 0, 1e-9);                     // π − 4π → 0
  a = antenna(50e6);                                         // 끝값 50 MHz, λ = 6 m
  near(fieldAt(a, 1.5, 30e-9), -1, 1e-9);                    // π/2 − 3π → −1
  a = antenna(300e6);                                        // 끝값 300 MHz: 12 m 떨어진 곳은 40 ns 전에는 장이 없다
  assert.equal(fieldAt(a, 12, 30e-9), 0);
  near(fieldAt(a, 12, 40e-9 + 1 / 300e6 / 4), -1, 1e-9);     // 도착 뒤 1/4 주기: −sin(π/2)
  // 10 ns에 200 MHz로 바꿈: 안테나 위상 2π + 2π·2e8·2.5e-9 = 3π, 3 m 떨어진 곳은 2.5 ns 전 상태(위상 π/2)
  a = antenna(100e6); retune(a, 10e-9, 200e6);
  near(emitted(a, 12.5e-9), 0, 1e-9); near(fieldAt(a, 3, 12.5e-9), -1, 1e-9);
});

test('em wave sim: arrival times measured by two probes give c, crest spacing gives c/f', () => {
  near(crossing(0, 0, 1, 0.1, 0.05), 0.5); assert.equal(crossing(0, 0.2, 1, 0.3, 0.05), null);
  for (const [x1, x2, f] of [[2, 6, 100e6], [0.5, 11.5, 50e6], [3, 3.4, 300e6]]) {
    const a = antenna(f), tA = [null, null], prev = [0, 0];
    for (let t = 0, dt = 0.05e-9; t < 50e-9; t += dt) [x1, x2].forEach((x, i) => {
      const v = Math.abs(fieldAt(a, x, t + dt)); if (tA[i] === null) tA[i] = crossing(t, prev[i], t + dt, v, 0.05); prev[i] = v;
    });
    near((x2 - x1) / (tA[1] - tA[0]), 3.0e8, 2e-3);         // (x2 − x1)/Δt, 손계산 c = 3.00e8 m/s
  }
  // 한 순간 이웃한 마루 사이 거리: 손계산 λ = c/f = 6 m, 3 m, 1 m
  for (const [f, lam] of [[50e6, 6], [100e6, 3], [300e6, 1]]) {
    const a = antenna(f), t = 60e-9, crest = [];
    for (let x = 0.001; x < 12 && crest.length < 2; x += 0.001) { const e0 = fieldAt(a, x - 0.001, t), e1 = fieldAt(a, x, t), e2 = fieldAt(a, x + 0.001, t); if (e1 > e0 && e1 >= e2 && e1 > 0.99) crest.push(x); }
    near(crest[1] - crest[0], lam, 2e-3);
  }
});

test('polarization sim: sheets in a row, third sheet between crossed sheets (33.4.1, 33.4.3)', () => {
  let I = throughSheets(1, true, [0, 40]);                  // 기본값 0.5, 0.5 cos²40° = 0.293412
  near(I[0], 0.5); near(I[1], 0.2934120444, 1e-9);
  I = throughSheets(1, true, [0, 90]); assert.equal(I[1], 0);   // 끝값 수직인 두 판
  I = throughSheets(1, true, [0, 45, 90]);                  // 가운데 45° 판: 0.5 → 0.25 → 0.125
  near(I[1], 0.25); near(I[2], 0.125);
  I = throughSheets(1, false, [30, -75]);                   // 수직 편광 빛: 0.75 → 0.75 cos²75° = 0.0502405
  near(I[0], 0.75); near(I[1], 0.0502404736, 1e-9);
});

test('refraction sim: unknown medium n = 1.61 (33.5.2)', () => {
  near(refractAngle(MEDIA.air.n, MEDIA.unknown.n, 40), 23.53835, 1e-5);   // 기본 입사각 sin θ2 = 1.00029 sin 40°/1.61
  near(refractAngle(1, MEDIA.unknown.n, 70), 35.7084, 1e-5);
  near(Math.sin(40 * Math.PI / 180) / Math.sin(refractAngle(1, 1.61, 40) * Math.PI / 180), 1.61);   // 기울기의 역수가 n
  assert.equal(refractAngle(MEDIA.unknown.n, 1, 60), null);              // 임계각 sin⁻¹(1/1.61) = 38.4°를 넘음
});
