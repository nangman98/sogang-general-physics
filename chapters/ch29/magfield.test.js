import test from 'node:test';
import assert from 'node:assert/strict';
import { MU0, wireB, wiresB, wiresA, fieldAtB, forceBA, loopIntegral, enclosed, winding, thickB, thickEnc, circleIntegral, solenoidB, solenoidA } from './magfield.js';
import { sampleGrid, contour, sig, sigText } from './fieldlines.js';

const rel = (x, y, e = 1e-3) => assert.ok(Math.abs(x - y) <= e * Math.abs(y) + 1e-30, `${x} vs ${y}`);

test('mu_0 (29.1.2)', () => rel(MU0, 1.2566370614e-6, 1e-9));

test('long straight wire B = mu0 i / 2 pi R (29.1.4), hand values', () => {
  rel(wireB(5, 0.03), 3.333e-5);      // straight-wire-sim default: 5 A, 3 cm
  rel(wireB(10, 0.01), 2.0e-4);       // largest current, nearest point
  rel(wireB(0.5, 0.08), 1.25e-6);     // small current, far point
  rel(wireB(5, 0.06) * 2, wireB(5, 0.03));   // twice as far, half the field
  const [bx, by] = wiresB([{ x: 0, y: 0, i: 5 }], 0.03, 0);
  rel(by, 3.333e-5); assert.ok(Math.abs(bx) < 1e-15);   // out of the page: counterclockwise, so +y on the +x axis
  const [cx, cy] = wiresB([{ x: 0, y: 0, i: -5 }], 0, 0.03);
  rel(cx, 3.333e-5); assert.ok(Math.abs(cy) < 1e-15);   // into the page: clockwise
});

test('field lines are lines of constant A: B is the curl of A', () => {
  const W = [{ x: 0, y: 0, i: 4 }, { x: 0.03, y: 0.01, i: -2 }], h = 1e-7, x = 0.012, y = -0.02;
  const [bx, by] = wiresB(W, x, y);
  rel((wiresA(W, x, y + h) - wiresA(W, x, y - h)) / (2 * h), bx, 1e-5);
  rel(-(wiresA(W, x + h, y) - wiresA(W, x - h, y)) / (2 * h), by, 1e-5);
});

test('parallel currents B_a (29.2.1) and F_ba (29.2.3), hand values', () => {
  rel(fieldAtB(10, 0.05), 4.0e-5);
  rel(forceBA(10, 5, 1, 0.05), 2.0e-4);       // parallel-currents-sim default: 10 A, 5 A, 5 cm -> 0.200 mN/m
  rel(forceBA(10, 10, 1, 0.02), 1.0e-3);      // both at the top, nearest
  rel(forceBA(-10, 2, 1, 0.1), -4.0e-5);      // opposite currents repel
  rel(forceBA(10, 5, 1, 0.05), forceBA(5, 10, 1, 0.05));   // same size on either wire
  rel(forceBA(10, 5, 1, 0.1), 1.0e-4);        // twice as far, half the force
});

test("Ampere's law (29.3.1): numerical loop integral equals mu0 i_enc", () => {
  const W = [{ x: -0.02, y: 0.005, i: 5 }, { x: 0.015, y: -0.01, i: -3 }, { x: 0.05, y: 0.01, i: 4 }];
  const hex = [[-0.04, -0.03], [0.0, -0.035], [0.035, -0.02], [0.03, 0.025], [-0.01, 0.03], [-0.045, 0.02]];
  rel(enclosed(hex, W), 2);
  rel(loopIntegral(hex, W), 2.513e-6);                         // mu0 (5 - 3) A
  const wide = [[-0.06, -0.05], [0.08, -0.05], [0.08, 0.05], [-0.06, 0.05]];
  rel(loopIntegral(wide, W), 7.540e-6);                        // mu0 (5 - 3 + 4) A
  rel(loopIntegral([...wide].reverse(), W), -7.540e-6);        // clockwise: signs flip
  const one = [[-0.03, -0.02], [-0.01, -0.02], [-0.01, 0.02], [-0.03, 0.02]];
  rel(loopIntegral(one, W), 6.283e-6);                         // only i_1 = 5 A
  assert.ok(Math.abs(loopIntegral([[0.03, -0.03], [0.06, -0.03], [0.06, 0], [0.03, 0]], W.slice(0, 2))) < 1e-10);   // no current inside
  assert.equal(winding([[0, 0], [1, 0], [1, 1], [0, 1]], 0.5, 0.5), 1);
  assert.equal(winding([[0, 0], [1, 0], [1, 1], [0, 1]], 1.5, 0.5), 0);
});

test('thick wire inside (29.3.7) and outside (29.3.4), hand values', () => {
  rel(thickB(10, 0.02, 0.01), 5.0e-5);   // half radius
  rel(thickB(10, 0.02, 0.02), 1.0e-4);   // surface
  rel(thickB(10, 0.02, 0.04), 5.0e-5);   // twice the radius
  assert.equal(thickB(10, 0.02, 0), 0);
  rel(thickEnc(10, 0.02, 0.01), 2.5);
  rel(circleIntegral(10, 0.02, 0.01), MU0 * 2.5, 1e-9);
  rel(circleIntegral(10, 0.02, 0.05), 1.2566e-5);
});

test('solenoid B = mu0 i n (29.4.3), hand values and the long finite model', () => {
  rel(solenoidB(2, 500), 1.2566e-3);     // solenoid-sim default 2 A, 5 turns/cm
  rel(solenoidB(5, 1000), 6.283e-3);     // top end
  rel(solenoidB(0.5, 100), 6.283e-5);    // bottom end
  const h = 1e-6, A = (x, y) => solenoidA(2, 500, 2, 0.04, x, y);
  rel((A(0, h) - A(0, -h)) / (2 * h), 1.2407e-3, 2e-3);        // 2 m long, 4 cm wide sheets: mu0 i n (2/pi) atan(50)
  assert.ok(Math.abs((A(0, 0.05 + h) - A(0, 0.05 - h)) / (2 * h)) < 3e-5);   // outside, nearly 0
  const S = (x, y) => solenoidA(2, 500, 0.04, 0.04, x, y);   // short: weaker in the middle
  assert.ok((S(0, h) - S(0, -h)) / (2 * h) < 0.8 * 1.2566e-3);
});

test('contour of r^2 is a closed circle', () => {
  const g = sampleGrid((x, y) => x * x + y * y, -2, -2, 2, 2, 81, 81);
  const L = contour(g, 1);
  assert.equal(L.length, 1); assert.ok(L[0].closed);
  for (const [x, y] of L[0].pts) assert.ok(Math.abs(Math.hypot(x, y) - 1) < 0.01);
});

test('three significant figures', () => {
  assert.equal(sig(3.3333e-5), '3.33\\times10^{−5}');
  assert.equal(sig(33.333), '33.3');
  assert.equal(sig(0.2), '0.200');
  assert.equal(sig(-1.2566), '−1.26');
  assert.equal(sig(9.996), '10.0');
  assert.equal(sig(1234.5), '1230');
  assert.equal(sig(12345), '1.23\\times10^{4}');
  assert.equal(sigText(0.0040), '4.00×10⁻³');
  assert.equal(sig(0), '0');
});

// 2026-12-08 솔레노이드 측정기. 고리 합으로 잰 B를 교재 식 (29.4.3) B = μ0 i n과 손계산으로 견준다.
import { loopField, coilField } from './magfield.js';
test('single loop on the axis: B = μ0 I a²/2(a² + z²)^{3/2}', () => {
  rel(loopField(0.02, 2, 0, 0)[0], 6.2832e-5, 1e-4);           // μ0·2/(2·0.02) = 6.28×10⁻⁵ T
  rel(loopField(0.02, 2, 0.02, 0)[0], 2.2214e-5, 1e-3);        // 중심에서 a만큼 떨어진 축 위
  const off = loopField(0.02, 2, 0, 1e-6); rel(off[0], 6.2832e-5, 1e-3);
});
test('long solenoid: B inside ≈ μ0 i n, about half at the end (29.4.3)', () => {
  rel(coilField(2, 500, 0.2, 0.04, 0, 0)[0], 1.2566e-3, 2e-2);   // i = 2 A, n = 5 cm⁻¹, 20 cm: μ0in = 1.26 mT
  rel(coilField(2, 500, 0.2, 0.04, 0, 0.01)[0], 1.2566e-3, 3e-2);
  rel(coilField(5, 1000, 0.24, 0.04, 0, 0)[0], 6.2832e-3, 2e-2);  // 5 A, 10 cm⁻¹, 24 cm: 6.28 mT
  rel(coilField(2, 500, 0.2, 0.04, 0.1, 0)[0], 6.2832e-4, 4e-2);  // 끝에서 절반
  assert.ok(Math.abs(coilField(2, 500, 0.2, 0.04, 0, 0.05)[0]) < 2e-5);   // 바깥은 거의 0
});
