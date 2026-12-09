import test from 'node:test';
import assert from 'node:assert/strict';
import { EPS0, plateFlux, cylinderFlux, fluxSphere, fluxCube, qEnclosed, netFlux, sphereEnc, sphereField } from './gausslaw.js';

const near = (x, y, rel = 1e-3, abs = 1e-9) => assert.ok(Math.abs(x - y) <= Math.max(abs, rel * Math.abs(y)), `${x} vs ${y}`);
const nC = 1e-9;

test('flux through a flat plate, Φ = (E cos θ)A (23.1.3)', () => {
  near(plateFlux(500, 0.5, 60), 125);       // 기본값 500 N/C, 0.5 m², 60°
  near(plateFlux(1000, 1, 0), 1000);        // 끝값 θ = 0
  near(plateFlux(200, 0.1, 180), -20);      // 끝값 θ = 180°
  near(plateFlux(1000, 1, 90), 0);          // 스치면 0
  near(plateFlux(750, 0.3, 120), -112.5);   // 중간값
});

test('closed cylinder with axis along E (Fig. 23.1.6)', () => {
  for (const [E, A, c] of [[500, 0.5, 250], [1000, 1, 1000], [50, 0.1, 5]]) {
    const f = cylinderFlux(E, A);
    near(f.a, -c); near(f.c, c); near(f.b, 0); near(f.net, 0);
  }
});

test('Gauss law: ε0Φ equals the enclosed charge, sphere (23.2.1)', () => {
  const ch = [{ q: 3 * nC, x: 0.01, y: 0 }, { q: -2 * nC, x: 0.08, y: 0.01 }, { q: 1 * nC, x: -0.02, y: 0.06 }];
  // 반지름 5 cm, 중심 원점: 3 nC만 안
  near(fluxSphere(ch, 0, 0, 0.05), 338.98);
  near(EPS0 * fluxSphere(ch, 0, 0, 0.05), 3 * nC);
  // 반지름 9 cm: 셋 다 안, 3 − 2 + 1 = 2 nC
  near(EPS0 * fluxSphere(ch, 0, 0, 0.09), 2 * nC);
  // 작은 구 1 cm를 −2 nC 옆에(밖에) 두면 0
  near(fluxSphere(ch, 0.05, 0.05, 0.01), 0, 1e-3, 1e-4);
  // 면에 가까운 전하(면에서 3 mm 안쪽)도 정확
  near(fluxSphere([{ q: 1 * nC, x: 0.047, y: 0 }], 0, 0, 0.05), 112.994);
  near(fluxSphere([{ q: 1 * nC, x: 0.053, y: 0 }], 0, 0, 0.05), 0, 1e-3, 1e-4);
});

test('Gauss law with a cube surface (23.2.1)', () => {
  const ch = [{ q: 1 * nC, x: 0.02, y: -0.01 }, { q: -2 * nC, x: 0.06, y: 0 }];
  near(fluxCube(ch, 0, 0, 0.08), 112.994);            // 한 변 8 cm: 1 nC만 안
  near(fluxCube(ch, 0, 0, 0.14), -112.994);           // 한 변 14 cm: 1 − 2 = −1 nC
  near(fluxCube(ch, -0.2, 0, 0.04), 0, 1e-3, 1e-6);   // 둘 다 밖
  near(qEnclosed(ch, 'cube', 0, 0, 0.14), -1 * nC);
  near(EPS0 * netFlux(ch, 'sphere', 0, 0, 0.03), qEnclosed(ch, 'sphere', 0, 0, 0.03));
});

test('uniformly charged sphere and shell (23.6.1, 23.6.2, 23.6.5, 23.6.6)', () => {
  const q = 10 * nC, R = 0.05;
  near(sphereEnc(q, R, 0.025), 1.25e-9);              // q r³/R³
  near(sphereField(q, R, 0.025), 17983.6);            // 안, 중간값
  near(sphereField(q, R, 0.05), 35967.2);             // 표면
  near(sphereField(q, R, 0.1), 8991.80);              // 밖
  near(sphereField(q, R, 0), 0);                      // 중심
  near(sphereField(-5 * nC, 0.04, 0.02), -14049.7);   // 음전하는 안쪽으로
  near(sphereField(q, R, 0.03, true), 0);             // 껍질 안
  near(sphereEnc(q, R, 0.03, true), 0);
  near(sphereField(q, R, 0.1, true), 8991.80);        // 껍질 밖
});

test('field lines piercing a plate are counted in proportion to A cos θ (23.1.3)', async () => {
  const { PER_LINE, fieldLines, countPierce } = await import('./gausslaw.js');
  // 선 밀도 E/PER_LINE: 500 N/C이면 50가닥/m², 1.24 m × 1.24 m 칸에 약 76.9가닥
  const n = fieldLines(500, 0.62).length;
  assert.ok(Math.abs(n - 500 * 1.24 * 1.24 / PER_LINE) < 8, `${n}`);
  // 기본값 E = 500, A = 0.5, θ = 60°: Φ/10 = 500·0.5·0.5/10 = 12.5가닥 안팎
  for (const [E, A, th, want] of [[500, 0.5, 60, 12.5], [1000, 1, 0, 100], [1000, 1, 45, 70.71], [500, 0.5, 120, -12.5], [200, 0.8, 30, 13.86], [1000, 1, 180, -100]]) {
    const c = countPierce(E, A, th);
    assert.ok(Math.abs(c - want) <= 0.15 * Math.abs(want) + 2, `${E} ${A} ${th}: ${c} vs ${want}`);
  }
  assert.equal(countPierce(800, 0.6, 90), 0);
  assert.equal(countPierce(800, 0.6, 30), -countPierce(800, 0.6, 150));
});

test('charge grains inside a Gaussian sphere give q_enc and E (23.6.1, 23.6.2, 23.6.5)', async () => {
  const { grains, countIn, gaussE } = await import('./gausslaw.js');
  const ball = grains(1500), shell = grains(400, true);
  assert.equal(ball.length, 1500);
  assert.ok(ball.every(p => Math.hypot(...p) < 1));
  // 꽉 찬 구: 안의 개수가 1500 r³/R³ 에 1개 안으로 맞는다. r/R = 0.5이면 187.5개, 0.75이면 632.8개, 0.125이면 2.93개
  for (const [r, want] of [[2, 187.5], [3, 632.8], [0.5, 2.93], [3.9, 1390.6]]) assert.ok(Math.abs(countIn(ball, 4, r) - want) <= 1, `${r}: ${countIn(ball, 4, r)}`);
  assert.equal(countIn(ball, 4, 4), 1500);
  // 고르게 흩어졌는지 반쪽(z > 0)과 x > 0 반쪽이 거의 절반
  assert.ok(Math.abs(ball.filter(p => p[2] > 0).length - 750) < 30 && Math.abs(ball.filter(p => p[0] > 0).length - 750) < 30);
  // 껍질: 안에는 0개, 표면부터 전부
  assert.equal(countIn(shell, 4, 3.9), 0);
  assert.equal(countIn(shell, 4, 4), 400);
  // ε0 E 4πr² = q_enc. q_enc = 5 nC, r = 2 cm: E = 8.9918e9·5e-9/4e-4 = 1.12398e5 N/C
  near(gaussE(5e-9, 0.02), 1.12398e5);
  // q_enc = −10 nC, r = 8 cm: −8.9918e9·1e-8/6.4e-3 = −14049.7 N/C
  near(gaussE(-1e-8, 0.08), -14049.7);
  // q_enc = 0이면 0 (껍질 안)
  near(gaussE(0, 0.03), 0);
});

test('23-2 page: moving a charge outside the surface does not change ε0Φ, the charge sum does not decide it (23.2.1)', () => {
  // 처음 배치(cm) q1 = +3 nC (−2.5, 1), q2 = −2 nC (10, −2.5), q3 = +1 nC (−11, −3.5), 구 반지름 5 cm. 손계산 q_enc = 3 nC, 전하 합 = 2 nC
  const at = (x2, y2) => [{ q: 3 * nC, x: -0.025, y: 0.01 }, { q: -2 * nC, x: x2, y: y2 }, { q: 1 * nC, x: -0.11, y: -0.035 }];
  for (const [x2, y2] of [[0.10, -0.025], [0.06, 0], [0.0, -0.065]]) near(EPS0 * fluxSphere(at(x2, y2), 0, 0, 0.05), 3 * nC);
  // q2를 안으로(3, 0) 들이면 3 − 2 = 1 nC, 정육면체 한 변 10 cm(q1, q2 안)도 같은 1 nC
  near(EPS0 * fluxSphere(at(0.03, 0), 0, 0, 0.05), 1 * nC);
  near(EPS0 * fluxCube(at(0.03, 0), 0, 0, 0.10), 1 * nC);
});
