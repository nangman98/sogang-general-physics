import test from 'node:test';
import assert from 'node:assert/strict';
import { K, force, forceOn, netForce } from './coulomblaw.js';
import { num, numTxt, nice125, arrowScale, barValue } from './view.js';
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

const rel = (x, y, e = 2e-3) => assert.ok(Math.abs(x - y) <= e * Math.abs(y), `${x} vs ${y}`);
const uC = 1e-6, cm = 1e-2;

// 손계산은 F = 8.99e9 |q1||q2| / r² 로 따로 했다.
test('Coulomb force against hand values (21.1.4)', () => {
  rel(force(2 * uC, 3 * uC, 20 * cm), 1.3485);        // 기본값 +2 μC, +3 μC, 20 cm
  rel(force(10 * uC, -10 * uC, 5 * cm), 359.6);       // 끝값 10 μC, −10 μC, 5 cm
  rel(force(0.5 * uC, 0.5 * uC, 50 * cm), 0.008990);  // 끝값 0.5 μC, 0.5 μC, 50 cm
  rel(force(-4 * uC, 6.5 * uC, 32 * cm), 2.2827);     // 중간값
  assert.equal(force(0, 5 * uC, 0.1), 0);
});

test('doubling r divides F by 4, sign does not change F', () => {
  rel(force(2e-6, 3e-6, 0.4) * 4, force(2e-6, 3e-6, 0.2), 1e-12);
  rel(force(-2e-6, 3e-6, 0.2), force(2e-6, 3e-6, 0.2), 1e-12);
});

test('direction: like charges repel, unlike attract, pair is equal and opposite', () => {
  const a = forceOn([0, 0], 2e-6, [0.2, 0], 3e-6), b = forceOn([0.2, 0], 3e-6, [0, 0], 2e-6);
  assert.ok(a[0] < 0 && b[0] > 0);
  rel(-a[0], 1.3485); rel(a[0], -b[0], 1e-12);
  const c = forceOn([0, 0], 2e-6, [0.2, 0], -3e-6);
  assert.ok(c[0] > 0);
});

test('net force by superposition (21.1.7)', () => {
  // q1 = +2 μC at origin, q2 = +3 μC at (12, 0) cm, q3 = −4 μC at (−6, 9) cm, q4 = +2 μC at (−8, −8) cm
  const r = netForce([0, 0], 2 * uC, [{ p: [0.12, 0], q: 3 * uC }, { p: [-0.06, 0.09], q: -4 * uC }, { p: [-0.08, -0.08], q: 2 * uC }]);
  // F12 = 8.99e9·6e-12/0.0144 = 3.7458 N toward −x
  rel(Math.hypot(...r.parts[0]), 3.7458); rel(r.parts[0][0], -3.7458);
  // F13 = 8.99e9·8e-12/0.0117 = 6.1470 N toward (−6, 9)/10.817
  rel(Math.hypot(...r.parts[1]), 6.1470);
  rel(r.parts[1][0], -6.1470 * 0.55470); rel(r.parts[1][1], 6.1470 * 0.83205);
  // F14 = 8.99e9·4e-12/0.0128 = 2.8094 N toward (+1, +1)/√2
  rel(Math.hypot(...r.parts[2]), 2.8094); rel(r.parts[2][0], 1.98653);
  // sum: x = −3.7458 − 3.4097 + 1.9865 = −5.1690, y = 0 + 5.1146 + 1.9865 = 7.1011
  rel(r.net[0], -5.1690); rel(r.net[1], 7.1011);
  rel(r.mag, 8.7831); rel(r.angle, 126.05);
});

test('a single other particle and a zero charge', () => {
  const r = netForce([0, 0], 1e-6, [{ p: [0, 0.1], q: -1e-6 }, { p: [0.1, 0], q: 0 }]);
  rel(r.mag, 0.899); rel(r.angle, 90);
  assert.equal(netForce([0, 0], 1e-6, [{ p: [1, 0], q: 0 }]).mag, 0);
});

test('number format: 3 significant figures, powers of ten outside 1e-2 to 1e4', () => {
  assert.equal(num(1.3485), '1.35');
  assert.equal(num(359.6), '360');
  assert.equal(num(0.00899), '8.99\\times10^{-3}');
  assert.equal(num(12345), '1.23\\times10^{4}');
  assert.equal(num(9996), '1.00\\times10^{4}');
  assert.equal(num(0.0123), '0.0123');
  assert.equal(num(9.999e-3), '0.0100');
  assert.equal(numTxt(-0.00899), '−8.99×10⁻³');
  assert.equal(num(2, true), '+2.00');
});

test('arrow scale refits only on overflow or when far too short', () => {
  assert.equal(nice125(0.3), 0.5); assert.equal(nice125(2), 2); assert.equal(nice125(7), 10);
  const s = arrowScale(0, 1.35, 200);                // 1.35 N drawn 170 px
  near(s * 1.35, 170);
  assert.equal(arrowScale(s, 1.35 / 4, 200), s);     // r doubled: same scale, quarter length
  near(arrowScale(s, 5, 200) * 5, 170);              // too long: refit
  near(arrowScale(s, 0.01, 200) * 0.01, 170);        // far too short: refit
  assert.equal(barValue(170 / 1.35, 200), 0.5);      // 60 px of bar at 126 px/N is about 0.48 N, rounded up to 0.5
});

test('scale bar text drops trailing zeros only after the point', async () => {
  const { numShort } = await import('./view.js');
  assert.equal(numShort(1), '1'); assert.equal(numShort(0.5), '0.5'); assert.equal(numShort(200), '200');
  assert.equal(numShort(2e-3), '2×10⁻³'); assert.equal(numShort(50000), '5×10⁴');
});

// 쿨롱 법칙 시뮬레이션의 센서 값, 그래프 가로축, 기준선, 기울기. 손계산은 F = 8.99e9 |q1||q2| / r² 로 따로 했다.
import { sensors, pointF, AXES, sameSet, curve, slopeThroughOrigin } from './coulomblaw.js';

test('force sensors read equal and opposite x components', () => {
  let [a, b] = sensors(2, 3, 20);                        // 기본값, 밀힘. 구슬 1은 −x, 구슬 2는 +x
  rel(a, -1.3485); rel(b, 1.3485);
  [a, b] = sensors(10, -10, 5);                          // 끝값, 끌힘
  rel(a, 359.6); rel(b, -359.6);
  [a, b] = sensors(0.5, 10, 50);                         // 크기가 20배 다른 두 전하, 50 cm. 8.99e9·5e-12/0.25 = 0.1798 N
  rel(a, -0.1798); rel(b, 0.1798);
  assert.deepEqual(sensors(0, 5, 10).map(Math.abs), [0, 0]);
});

test('graph axes and the textbook curve through recorded points', () => {
  const p = { q1: 2, q2: 3, r: 20 };
  rel(pointF(p), 1.3485);
  rel(AXES.r.x(p), 20); rel(AXES.inv.x(p), 25); rel(AXES.qq.x(p), 6);
  rel(curve('r', p)(20), 1.3485); rel(curve('r', p)(40), 0.33713);          // r 두 배이면 1/4
  rel(curve('inv', p)(25), 1.3485); rel(curve('inv', p)(400), 21.576);      // 5 cm에서 8.99e9·6e-12·400
  rel(curve('qq', p)(6), 1.3485); rel(curve('qq', p)(100), 22.475);         // 10 μC, −10 μC, 20 cm
  assert.ok(sameSet('r', p, { q1: -1, q2: 6, r: 35 }));                    // |q1||q2| = 6
  assert.ok(!sameSet('inv', p, { q1: 2, q2: 4, r: 20 }));
  assert.ok(sameSet('qq', p, { q1: 5, q2: -5, r: 20 }) && !sameSet('qq', p, { q1: 2, q2: 3, r: 25 }));
});

test('slope through the origin gives k|q1||q2| on the 1/r² axis', () => {
  const pts = [10, 20, 40].map(r => ({ q1: 2, q2: 3, r })).map(p => [AXES.inv.x(p), pointF(p)]);
  rel(slopeThroughOrigin(pts), 0.05394);                 // 8.99e9 · 6e-12 N·m²
  rel(slopeThroughOrigin(pts) / 6e-12, 8.99e9);
  const qs = [[1, 1], [2, 5], [10, 10]].map(([q1, q2]) => ({ q1, q2, r: 20 })).map(p => [AXES.qq.x(p), pointF(p)]);
  rel(slopeThroughOrigin(qs), 0.22475);                  // 8.99e9 · 1e-12 / 0.04 = 0.22475 N/μC²
  near(slopeThroughOrigin([[1, 2], [2, 3]]), 8 / 5);
  assert.equal(slopeThroughOrigin([]), null);
});

test('net force along a line and the zero between two charges (21.1.7)', async () => {
  const { netOnLine, lineMin } = await import('./coulomblaw.js');
  const uC = 1e-6, cm = 1e-2;
  // 기본 배치: q1 = +2 μC, q2 = +2 μC at (−10, 0) cm, q3 = +8 μC at (10, 0) cm, q4 = 0.
  const o = [{ p: [-10 * cm, 0], q: 2 * uC }, { p: [10 * cm, 0], q: 8 * uC }, { p: [-8 * cm, -8 * cm], q: 0 }];
  // 원점: F12 = 8.99e9·4e-12/0.01 = 3.596 N (+x), F13 = 8.99e9·16e-12/0.01 = 14.384 N (−x), 합 10.788 N
  assert.ok(Math.abs(netOnLine(0, 0, 2 * uC, o) - 10.788) < 2e-3);
  // x = −3.5 cm: F12 = 8.99e9·4e-12/0.065² = 8.5112 N, F13 = 8.99e9·16e-12/0.135² = 7.8924 N, 합 0.6188 N
  assert.ok(Math.abs(netOnLine(-3.5 * cm, 0, 2 * uC, o) - 0.6188) < 2e-3);
  // 0인 자리: 2/(x+10)² = 8/(10−x)² 에서 x = −10/3 cm = −3.333 cm
  const m = lineMin(0, 2 * uC, o, -0.2, 0.2);
  assert.ok(Math.abs(m.x / cm + 10 / 3) < 1e-3, `${m.x}`);
  assert.ok(m.F < 1e-4);
  // 끝값: q2 = −10 μC at (−10, 0), q3 = +10 μC at (10, 0)이면 두 전하 사이에는 0인 자리가 없고(두 힘이 같은 쪽),
  // 원점에서 2·8.99e9·2e-6·1e-5/0.01 = 35.96 N
  const o2 = [{ p: [-10 * cm, 0], q: -10 * uC }, { p: [10 * cm, 0], q: 10 * uC }, { p: [0, 0.15], q: 0 }];
  assert.ok(Math.abs(netOnLine(0, 0, 2 * uC, o2) - 35.96) < 0.01);
  // 중간값: y = 5 cm 줄 위 x = 0, 기본 배치. r = √(0.01 + 0.0025) = 0.1118 m.
  // F12 = 8.99e9·4e-12/0.0125 = 2.8768 N, 방향 (0.1, 0.05)/0.1118. F13 = 11.507 N, 방향 (−0.1, 0.05)/0.1118.
  // Fx = (2.8768 − 11.507)·0.8944 = −7.719, Fy = (2.8768 + 11.507)·0.4472 = 6.432, 크기 10.048 N
  assert.ok(Math.abs(netOnLine(0, 5 * cm, 2 * uC, o) - 10.048) < 5e-3);
});
