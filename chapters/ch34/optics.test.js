import test from 'node:test';
import assert from 'node:assert/strict';
import { mirrorFocal, lensFocal, imageDistance, magnification, image, sig, mirrorRays, lensRays, bestFocus, spreadAt, heightsAt } from './optics.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('focal length of a mirror (34.2.1) and of a lens', () => {
  near(mirrorFocal(40, 'concave'), 20);
  near(mirrorFocal(40, 'convex'), -20);
  assert.equal(mirrorFocal(40, 'plane'), Infinity);
  near(lensFocal(20, 'converging'), 20);
  near(lensFocal(20, 'diverging'), -20);
});

// 손계산은 1/i = 1/f − 1/p, m = −i/p로 따로 한 값이다.
test('mirror sim: concave r = 40 cm at default, ends and middle (34.2.2, 34.2.4)', () => {
  let q = image(60, 20);   // 1/i = 1/20 − 1/60 = 2/60 → i = 30, m = −0.5
  near(q.i, 30); near(q.m, -0.5); assert.equal(q.real, true);
  q = image(100, 20);      // 1/i = 5/100 − 1/100 = 4/100 → i = 25, m = −0.25
  near(q.i, 25); near(q.m, -0.25);
  q = image(2, 20);        // 1/i = 1/20 − 10/20 = −9/20 → i = −2.2222, m = 1.1111
  near(q.i, -2.2222222222, 1e-8); near(q.m, 1.1111111111, 1e-8); assert.equal(q.real, false);
  q = image(12, 20);       // 1/i = 3/60 − 5/60 = −2/60 → i = −30, m = 2.5
  near(q.i, -30); near(q.m, 2.5);
  q = image(40, 20);       // object at C: i = 40, m = −1
  near(q.i, 40); near(q.m, -1);
  assert.equal(imageDistance(20, 20), Infinity);   // object at F: no image
});

test('mirror sim: convex and plane mirrors (34.1.2, 34.2.2)', () => {
  let q = image(30, -20);  // 1/i = −1/20 − 1/30 = −5/60 → i = −12, m = 0.4
  near(q.i, -12); near(q.m, 0.4); assert.equal(q.real, false);
  q = image(100, -30);     // 1/i = −1/30 − 1/100 = −13/300 → i = −23.0769, m = 0.230769
  near(q.i, -23.0769230769, 1e-8); near(q.m, 0.2307692308, 1e-8);
  q = image(2, -5);        // 1/i = −1/5 − 1/2 = −7/10 → i = −1.428571, m = 0.714286
  near(q.i, -1.4285714286, 1e-8); near(q.m, 0.7142857143, 1e-8);
  q = image(50, Infinity); // plane: i = −p, m = +1
  near(q.i, -50); near(q.m, 1);
  near(magnification(10, -10), 1);
});

test('lens sim: converging and diverging lenses (34.4.1, 34.2.4)', () => {
  let q = image(45, 20);   // 1/i = 1/20 − 1/45 = 25/900 → i = 36, m = −0.8
  near(q.i, 36); near(q.m, -0.8); assert.equal(q.real, true);
  q = image(100, 5);       // 1/i = 20/100 − 1/100 = 19/100 → i = 5.263158, m = −0.0526316
  near(q.i, 5.2631578947, 1e-8); near(q.m, -0.0526315789, 1e-8);
  q = image(12, 20);       // i = −30, m = 2.5
  near(q.i, -30); near(q.m, 2.5); assert.equal(q.real, false);
  q = image(60, 50);       // 1/i = 6/300 − 5/300 = 1/300 → i = 300, m = −5
  near(q.i, 300); near(q.m, -5);
  q = image(30, -20);      // 1/i = −1/20 − 1/30 = −1/12 → i = −12, m = 0.4
  near(q.i, -12); near(q.m, 0.4); assert.equal(q.real, false);
  q = image(2, -50);       // 1/i = −1/50 − 25/50 = −26/50 → i = −1.923077, m = 0.961538
  near(q.i, -1.9230769231, 1e-8); near(q.m, 0.9615384615, 1e-8);
});

test('three significant figures', () => {
  assert.equal(sig(30), '30.0');
  assert.equal(sig(-0.5), '-0.500');
  assert.equal(sig(2.5), '2.50');
  assert.equal(sig(300), '300');
  assert.equal(sig(1234), '1230');
  assert.equal(sig(9.999), '10.0');
  assert.equal(sig(-0.0526315789), '-0.0526');
  assert.equal(sig(0.00123), '1.23\\times10^{-3}');
  assert.equal(sig(-23456), '-2.35\\times10^{4}');
  assert.equal(sig(0), '0');
});

// 2026-12-08 광선 추적. 광선 7개가 가장 잘 모이는 면(bestFocus)이 상 자리다. 거울은 그 면이 x = −i, 렌즈는 x = +i.
// 손계산은 1/i = 1/f − 1/p로 따로 했다.
test('mirror sim: reflected rays meet where the mirror equation puts the image (34.2.2)', () => {
  const at = (p, r, kind) => { const R = mirrorRays(p, 10, r, kind, 16, 7), X = bestFocus(R); return { i: -X, w: spreadAt(R, X) }; };
  let q = at(60, 40, 'concave'); near(q.i, 30, 1e-9); near(q.w, 0, 1e-9);         // 기본값 1/i = 1/20 − 1/60 → 30 cm
  q = at(100, 40, 'concave'); near(q.i, 25, 1e-9);                                  // 끝값 p = 100 cm → 25 cm
  q = at(10, 40, 'concave'); near(q.i, -20, 1e-9);                                  // F 안쪽 1/i = 1/20 − 1/10 → −20 cm (허상)
  q = at(60, 40, 'convex'); near(q.i, -15, 1e-9);                                   // 1/i = −1/20 − 1/60 → −15 cm
  q = at(30, 40, 'plane'); near(q.i, -30, 1e-9);                                    // 평면 거울 i = −p (34.1.2)
  q = at(2, 10, 'concave'); near(q.i, -3.333333333, 1e-8);                           // 끝값 p = 2 cm, f = 5 cm → 1/i = 1/5 − 1/2 = −0.3 → −3.33 cm
  // 흐림 폭: 상 자리에서 15 cm 벗어난 스크린에서는 점들이 퍼진다
  const R = mirrorRays(60, 10, 40, 'concave', 16, 7);
  assert.ok(spreadAt(R, -45) > 5);
});

test('thin lens sim: refracted rays meet where the lens equation puts the image (34.4.1)', () => {
  const at = (p, f, block = false) => { const R = lensRays(p, 10, f, 14, 7, block), X = bestFocus(R); return { i: X, w: spreadAt(R, X), n: heightsAt(R, X).length }; };
  let q = at(45, 20); near(q.i, 36, 1e-9); near(q.w, 0, 1e-9);                     // 기본값 1/i = 1/20 − 1/45 → 36 cm
  q = at(45, -20); near(q.i, -13.846153846, 1e-8);                                  // 발산 렌즈 1/i = −1/20 − 1/45
  q = at(10, 20); near(q.i, -20, 1e-9);                                             // F 안쪽 허상
  q = at(30, 16); near(q.i, 34.285714286, 1e-8);                                    // 미지 렌즈 f = 16 cm, p = 30 cm
  q = at(100, 50); near(q.i, 100, 1e-9);                                            // 끝값 p = 100, f = 50 → 100 cm
  q = at(45, 20, true); near(q.i, 36, 1e-9); assert.equal(q.n, 4);                  // 위쪽 절반 가림: 광선 4개만 남아도 상 자리는 같다
  // 기록 점에 맞춘 절편: (1/p + 1/i)의 평균 = 1/f
  const pts = [30, 50, 80].map(p => 1 / p + 1 / at(p, 16).i);
  near(pts.reduce((a, b) => a + b) / 3, 0.0625, 1e-12);
});
