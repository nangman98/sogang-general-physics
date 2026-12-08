import test from 'node:test';
import assert from 'node:assert/strict';
import { EPS0, K, pointE, fieldAt, dipoleAxis, dipoleFar, inkjet, inkjetAt, torque, energyU, swingStep, traceLine, dipoleAt, axisZ, logSlope } from './efield.js';
import { num } from './view.js';

const rel = (x, y, e = 2e-3) => assert.ok(Math.abs(x - y) <= e * Math.abs(y), `${x} vs ${y}`);
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);
const nC = 1e-9, cm = 1e-2, deg = Math.PI / 180;

// 손계산은 1/(4π·8.85e-12) = 8.992e9 로 따로 했다.
test('1/4πε0 from ε0 (21.1.5, 21.1.6)', () => {
  rel(K, 8.992e9, 1e-4);
  assert.equal(EPS0, 8.85e-12);
});

test('field of a point charge against hand values (22.2.2)', () => {
  rel(pointE(5 * nC, 10 * cm), 4496);       // 기본값 5 nC, 10 cm
  rel(pointE(-10 * nC, 1 * cm), 8.992e5);   // 끝값 −10 nC, 1 cm
  rel(pointE(0.5 * nC, 40 * cm), 28.10);    // 끝값 0.5 nC, 40 cm
  rel(pointE(5 * nC, 20 * cm) * 4, pointE(5 * nC, 10 * cm), 1e-12);
});

test('superposition of fields (22.2.3)', () => {
  // +5 nC at (−8, 0) cm, −5 nC at (8, 0) cm. At the origin both fields point +x: 2·8.992e9·5e-9/0.0064 = 14050 N/C
  const f = fieldAt([0, 0], [{ p: [-0.08, 0], q: 5 * nC }, { p: [0.08, 0], q: -5 * nC }]);
  rel(f[0], 14050); near(f[1], 0, 1e-6);
  // single −5 nC at origin, point (0.06, 0.08): E = 8.992e9·5e-9/0.01 = 4496 toward the charge
  const g = fieldAt([0.06, 0.08], [{ p: [0, 0], q: -5 * nC }]);
  rel(g[0], -4496 * 0.6); rel(g[1], -4496 * 0.8);
});

test('dipole on its axis, exact and far (22.3.1, 22.3.5)', () => {
  // 기본값 q = 5 nC, d = 2 cm, z = 10 cm. E(+) = k q/0.09² = 5550.6, E(−) = k q/0.11² = 3715.7
  const a = dipoleAxis(5 * nC, 2 * cm, 10 * cm);
  rel(a.Ep, 5550.6); rel(a.Em, 3715.7); rel(a.E, 1834.9);
  rel(dipoleFar(5 * nC * 2 * cm, 10 * cm), 1798.6);   // p/(2πε0 z³) = 1e-10/(2π·8.85e-12·1e-3)
  // 끝값 q = 10 nC, d = 4 cm, z = 2.5 cm: E(+) = k·1e-8/0.005² = 3.5968e6, E(−) = k·1e-8/0.045² = 44405
  const b = dipoleAxis(10 * nC, 4 * cm, 2.5 * cm);
  rel(b.E, 3.5524e6);
  rel(dipoleFar(10 * nC * 4 * cm, 2.5 * cm), 4.6046e5);
  // 끝값 q = 1 nC, d = 0.5 cm, z = 20 cm: near the far value 2·k·5e-12/0.008 = 11.24
  const c = dipoleAxis(1 * nC, 0.5 * cm, 20 * cm);
  rel(c.E, 11.244, 2e-3); rel(dipoleFar(5e-12, 0.2), 11.240, 1e-3);
  // doubling z: dipole 1/8, point charge 1/4
  rel(dipoleFar(1e-10, 0.2) * 8, dipoleFar(1e-10, 0.1), 1e-12);
});

test('field meter of the point-charge page against hand values (22.2.2)', () => {
  // 측정기 자리 (x, y) cm, 전하는 원점. 기본값 q = +5 nC, (4.5, 6) cm: r = 7.5 cm, E = 8.992e9·5e-9/0.075² = 7993 N/C, 밖을 향한다
  const a = fieldAt([0.045, 0.06], [{ p: [0, 0], q: 5 * nC }]);
  rel(Math.hypot(...a), 7993); rel(a[0] / Math.hypot(...a), 0.6); rel(a[1] / Math.hypot(...a), 0.8);
  // 끝값 q = +10 nC, r = 2 cm(가장 가까운 자리): 8.992e9·1e-8/4e-4 = 2.248e5 N/C
  rel(Math.hypot(...fieldAt([0.02, 0], [{ p: [0, 0], q: 10 * nC }])), 2.248e5);
  // 중간값 q = −2 nC, (10, −5) cm: r² = 0.0125 m², E = 8.992e9·2e-9/0.0125 = 1439 N/C, 전하를 향한다
  const c = fieldAt([0.1, -0.05], [{ p: [0, 0], q: -2 * nC }]);
  rel(Math.hypot(...c), 1439); assert.ok(c[0] < 0 && c[1] > 0);
  // 끝값 q = −10 nC, 1/r² = 400 m⁻²(r = 5 cm): E–1/r² 직선의 기울기 |q|/4πε0 = 89.92 N·m²/C
  rel(pointE(-10 * nC, 0.05) / 400, 89.92);
});

test('dipole field at the meter, parts and sum (22.2.3, 22.3.1)', () => {
  // 축 위 z = 3 cm(q = 5 nC, d = 2 cm): E(+) = 44.96/0.02² = 1.124e5, E(−) = 44.96/0.04² = 2.810e4, 합 8.430e4 N/C (+x)
  const a = dipoleAt([0.03, 0], 5 * nC, 2 * cm);
  rel(a.Ep[0], 1.124e5); rel(a.Em[0], -2.810e4); rel(a.E[0], 8.430e4); near(a.E[1], 0, 1e-6);
  // 반대쪽 축 위 x = −3 cm: 크기는 같고 방향도 +x(p 쪽)
  const b = dipoleAt([-0.03, 0], 5 * nC, 2 * cm);
  rel(b.E[0], 8.430e4);
  // 수직 이등분선 위 5 cm: 합은 p와 반대(−x), 크기 kp/(z² + d²/4)^{3/2} = 0.8992/0.0026^{1.5} = 6782 N/C
  const c = dipoleAt([0, 0.05], 5 * nC, 2 * cm);
  rel(-c.E[0], 6782); near(c.E[1], 0, 1e-6);
  // 끝값 q = 10 nC, d = 4 cm, 축 위 z = 20 cm: k·1e-8(1/0.18² − 1/0.22²) = 89.92·(30.864 − 20.661) = 917.5 N/C
  rel(dipoleAt([0.2, 0], 10 * nC, 4 * cm).E[0], 917.5);
});

test('axis position and log-log slope of recorded points', () => {
  assert.equal(axisZ([10, 0], 2), 10); assert.equal(axisZ([-3, 0], 2), 3);
  assert.equal(axisZ([0.5, 0], 2), null); assert.equal(axisZ([10, 0.5], 2), null);
  // 점전하는 정확히 −2
  near(logSlope([5, pointE(nC, 0.05)], [10, pointE(nC, 0.1)]), -2, 1e-12);
  // 쌍극자 q = 5 nC, d = 2 cm, z = 10, 20 cm: E = 1834.9, 225.92 → ln(225.92/1834.9)/ln 2 = −3.022
  near(logSlope([10, dipoleAxis(5 * nC, 2 * cm, 0.1).E], [20, dipoleAxis(5 * nC, 2 * cm, 0.2).E]), -3.022, 2e-3);
  // 가까운 z = 3, 5 cm: 8.430e4, 1.561e4 → ln(1.561e4/8.430e4)/ln(5/3) = −3.30(아직 −3에서 멀다)
  near(logSlope([3, dipoleAxis(5 * nC, 2 * cm, 0.03).E], [5, dipoleAxis(5 * nC, 2 * cm, 0.05).E]), -3.30, 1e-2);
});

test('ink drop between the plates against the textbook setting (22.6.1)', () => {
  // m = 1.3e-10 kg, L = 1.6 cm, Q = −1.5e-13 C, E = 1.4e6 N/C, vx = 18 m/s
  const r = inkjet(-1.5e-13, 1.4e6, 1.3e-10, 0.016, 18);
  rel(r.Fy, 2.1e-7); rel(r.ay, 1615.4); rel(r.y, 6.382e-4);
  // 끝값 q = +3e-13 C, E = 2e6 N/C, vx = 5 m/s: a = −6e-7/1.3e-10 = −4615.4, t = 3.2e-3 s, y = −0.023631 m
  const s = inkjet(3e-13, 2e6, 1.3e-10, 0.016, 5);
  rel(s.ay, -4615.4); rel(s.y, -0.023631);
  // 중간값 q = −0.8e-13 C, E = 0.5e6 N/C, vx = 40 m/s: a = 307.69, t = 4e-4 s, y = 2.4615e-5 m
  const u = inkjet(-0.8e-13, 0.5e6, 1.3e-10, 0.016, 40);
  rel(u.Fy, 4e-8); rel(u.y, 2.4615e-5);
  near(inkjet(0, 1e6, 1.3e-10, 0.016, 18).y, 0);
  // path: at the plate end the drop is at (L, y), afterwards it moves on a straight line
  const p = inkjetAt(r.ay, 0.016, 18, 0.016 / 18);
  rel(p[0], 0.016); rel(p[1], r.y);
  const q = inkjetAt(r.ay, 0.016, 18, 2 * 0.016 / 18);
  rel(q[1], 3 * r.y);   // y + vy·tL = y + 2y
});

test('dipole torque and energy against the textbook setting (22.7.2, 22.7.7)', () => {
  // water: p = 6.2e-30 C·m, E = 1.5e4 N/C
  rel(torque(6.2e-30, 1.5e4, 90 * deg), 9.3e-26);
  rel(torque(6.2e-30, 1.5e4, 30 * deg), 4.65e-26);
  near(torque(6.2e-30, 1.5e4, 0), 0);
  rel(energyU(6.2e-30, 1.5e4, 0), -9.3e-26);
  rel(energyU(6.2e-30, 1.5e4, 180 * deg), 9.3e-26);
  near(energyU(6.2e-30, 1.5e4, 90 * deg), 0, 1e-40);
  rel(energyU(6.2e-30, 1.5e4, 180 * deg) - energyU(6.2e-30, 1.5e4, 0), 1.86e-25);   // work to turn it around: 2pE
  rel(energyU(20e-30, 3e4, 60 * deg), -3e-25);
});

test('swing conserves energy and turns back at the starting angle', () => {
  let s = [60 * deg, 0], maxNeg = 0;
  const e0 = -Math.cos(s[0]);
  for (let i = 0; i < 20000; i++) { s = swingStep(s, 1, 1e-3); maxNeg = Math.min(maxNeg, s[0]); }
  near(0.5 * s[1] ** 2 - Math.cos(s[0]), e0, 1e-8);
  near(maxNeg, -60 * deg, 2e-3);
});

test('field line from a positive charge ends on the negative one', () => {
  const ch = [{ p: [-0.08, 0], q: 5e-9 }, { p: [0.08, 0], q: -5e-9 }];
  const r = traceLine([-0.075, 0.001], ch, { ds: 0.002, stopR: 0.005, box: [-0.3, -0.3, 0.3, 0.3] });
  assert.equal(r.end, 'charge'); assert.equal(r.hit, 1);
});

test('readout numbers', () => {
  assert.equal(num(4496), '4500'); assert.equal(num(8.992e5), '8.99\\times10^{5}'); assert.equal(num(6.382e-4), '6.38\\times10^{-4}');
});

test('ink drop flown step by step against hand values (22.6.1)', async () => {
  const { flyDrop, paperY } = await import('./efield.js');
  const L = 0.016, D = 0.021, GAP = 0.003;
  // 기본값 q = −1.5e-13 C, E = 1.4e6 N/C, m = 1.3e-10 kg, vx = 18 m/s.
  // a = 1.5e-13·1.4e6/1.3e-10 = 1615.38 m/s², t_L = 8.889e-4 s, y_L = 0.63818 mm, vy = 1.4359 m/s,
  // 판 뒤 5 mm를 2.778e-4 s에 가며 0.39885 mm 더 오른다. 종이에서 1.0370 mm
  const a = flyDrop(-1.5e-13, 1.4e6, 1.3e-10, 18, L, D, GAP);
  assert.equal(a.end, 'paper'); rel(a.y, 1.0370e-3, 1e-3);
  rel(paperY(-1.5e-13 / 1.3e-10, 1.4e6, L, D, 18), 1.0370e-3, 1e-3);
  // 같은 q/m(−0.75e-13 C, 0.65e-10 kg)이면 같은 자리
  rel(flyDrop(-0.75e-13, 1.4e6, 0.65e-10, 18, L, D, GAP).y, 1.0370e-3, 1e-3);
  // 끝값 q = +3e-13 C, m = 3e-10 kg, E = 2e6 N/C, vx = 40 m/s: a = −2000 m/s², y_P = −2000·0.016·0.013/1600 = −0.26 mm
  const b = flyDrop(3e-13, 2e6, 3e-10, 40, L, D, GAP);
  assert.equal(b.end, 'paper'); rel(b.y, -2.6e-4, 1e-3);
  // 끝값 q = −3e-13 C, m = 0.5e-10 kg, E = 2e6 N/C, vx = 5 m/s: a = 12000 m/s², √(2·0.003/12000) = 7.071e-4 s에 판에 닿고 x = 3.536 mm
  const c = flyDrop(-3e-13, 2e6, 0.5e-10, 5, L, D, GAP);
  assert.equal(c.end, 'plate'); rel(c.x, 3.536e-3, 1e-3); rel(c.y, 0.003, 1e-9);
  // E = 0이면 곧게 간다
  near(flyDrop(-1.5e-13, 0, 1.3e-10, 18, L, D, GAP).y, 0, 1e-15);
});

test('torque from the two charge forces against τ = pE sinθ hand values (22.7.2)', async () => {
  const { dipoleTorque } = await import('./efield.js');
  const d = 1e-10;
  // 기본값 p = 6.2e-30 C·m, E = 1.5e4 N/C, θ = 60°: 6.2e-30·1.5e4·0.86603 = 8.0541e-26 N·m (시계 방향이라 z 성분은 음수)
  rel(dipoleTorque(6.2e-30, 1.5e4, 60 * deg, d), -8.0541e-26);
  // 끝값 p = 20e-30, E = 3e4, θ = 90°: 6.0e-25
  rel(Math.abs(dipoleTorque(20e-30, 3e4, 90 * deg, d)), 6.0e-25);
  // 끝값 p = 1e-30, E = 1e3, θ = 30°: 5.0e-28
  rel(Math.abs(dipoleTorque(1e-30, 1e3, 30 * deg, d)), 5.0e-28);
  // 평형 θ = 0, 180°에서 0. φ가 −60°이면 반시계로 같은 크기
  near(dipoleTorque(6.2e-30, 1.5e4, 0, d), 0, 1e-40);
  near(dipoleTorque(6.2e-30, 1.5e4, Math.PI, d), 0, 1e-40);
  rel(dipoleTorque(6.2e-30, 1.5e4, -60 * deg, d), 8.0541e-26);
});
