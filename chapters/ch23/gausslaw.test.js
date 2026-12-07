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
