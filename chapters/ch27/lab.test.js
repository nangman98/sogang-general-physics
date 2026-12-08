import test from 'node:test';
import assert from 'node:assert/strict';
import { num, numTxt, upTo, lineFit, slopeThroughOrigin } from './lab.js';
import { singleLoop, network, charge } from './circuit.js';

const near = (x, y, e = 1e-6) => assert.ok(Math.abs(x - y) <= e * Math.max(1, Math.abs(y)), `${x} vs ${y}`);

// 27-1. 전류계 i와 단자 전위차 V = ℰ − ir 점을 R마다 찍으면 기울기 −r, 절편 ℰ인 직선(27.1.13). 손계산 값은 교재 식으로 따로 구했다.
test('single loop (i, V) points: E = 12 V, r = 2 Ω at R = 4, 10, 1 Ω', () => {
  const pts = [4, 10, 1].map(R => { const s = singleLoop(12, 2, R); return [s.i, s.V]; });
  near(pts[0][0], 2); near(pts[0][1], 8); near(pts[1][0], 1); near(pts[1][1], 10); near(pts[2][0], 4); near(pts[2][1], 4);
  const [a, b] = lineFit(pts); near(a, 12); near(b, -2);
});
test('single loop ends: E = 24 V, r = 5 Ω, R = 0.5 Ω and 50 Ω; loop sum is zero', () => {
  const s = singleLoop(24, 5, 0.5), t = singleLoop(24, 5, 50);
  near(s.i, 4.363636); near(s.V, 2.181818); near(t.i, 0.436364); near(t.V, 21.818182);
  near(24 - s.i * 5 - s.i * 0.5, 0);
});
// 27-2. ℰ = 12 V. R = 20, 30, 60, 40 Ω를 차례로 병렬로 더할 때 전지 전류와 ℰ/i(27.2.7)
test('adding parallel branches: R_eq falls below the smallest resistor', () => {
  const R = [20, 30, 60, 40];
  const i = [1, 2, 3, 4].map(n => network(12, R.slice(0, n), 'parallel').i);
  near(i[0], 0.6); near(i[1], 1.0); near(i[2], 1.2); near(i[3], 1.5);
  near(12 / i[1], 12); near(12 / i[2], 10); near(12 / i[3], 8);
  near(network(12, R.slice(0, 4), 'parallel').parts[0].i, 0.6);   // 첫 가지 전류는 그대로
  near(network(12, [1, 30, 60, 100], 'parallel').Req, 0.943396);
  near(network(12, [20, 30, 60], 'series').Req, 110); near(network(12, [100, 100, 100, 100], 'series').i, 0.03);
});
// 27-3. q가 Cℰ의 1 − 1/e = 63.2 %가 되는 시각은 RC (27.4.4, 27.4.7)
test('RC: q/CE at t = RC is 63.2 % for three settings', () => {
  for (const [E, R, C] of [[12, 1e4, 1e-4], [1, 10, 1e-9], [24, 1e6, 1e-3]]) near(charge(R * C, E, R, C) / (C * E), 0.632121);
  near(charge(0.5, 12, 1e4, 1e-4) / 1.2e-3, 0.393469);
});
test('lab helpers', () => {
  near(slopeThroughOrigin([[1, 2], [2, 4], [3, 6]]), 2);
  assert.equal(lineFit([[1, 1]]), null);
  assert.equal(upTo(4.1), 5); assert.equal(upTo(0.0123), 0.0125); assert.equal(upTo(130), 150);
  assert.equal(num(-0.00345), '-3.45\\times10^{-3}'); assert.equal(numTxt(-12.34), '−12.3'); assert.equal(numTxt(12345), '1.23×10⁴');
});
