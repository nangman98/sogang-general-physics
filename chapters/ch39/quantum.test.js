import test from 'node:test';
import assert from 'node:assert/strict';
import { wellEnergy, wellEnergyEV, photonEV, photonLambda, absorbTo, density, probability, sampleX, rng, hydrogenEV, rydbergLambda } from './quantum.js';

// 상대 오차 rel 안에서 같은지 본다. 손계산 값은 교재 식에 상수를 넣어 따로 계산한 숫자다.
const near = (x, y, rel = 2e-3) => assert.ok(Math.abs(x - y) <= rel * Math.abs(y) + 1e-12, `${x} vs ${y}`);

test('infinite well levels E_n = (h²/8mL²)n² (39.1.4)', () => {
  near(wellEnergy(1, 100e-12), 6.025e-18);      // L = 100 pm (기본값 쪽 끝)
  near(wellEnergyEV(1, 100e-12), 37.61);
  near(wellEnergyEV(3, 100e-12), 338.5);
  near(wellEnergyEV(1, 1000e-12), 0.3761);      // L = 1000 pm (slider 끝)
  near(wellEnergyEV(3, 300e-12), 37.61);        // L = 300 pm (기본값), n = 3
  near(wellEnergyEV(1, 300e-12), 4.179);
});

test('photon energy and absorption hf = ΔE (39.1.6)', () => {
  near(photonEV(100e-9), 12.40);
  near(photonLambda(3 * 37.61), 10.99e-9);       // L = 100 pm, 1 → 2
  near(photonLambda(3 * 0.3761), 1099e-9);       // L = 1000 pm, 1 → 2
  near(photonLambda(3 * 4.179), 98.92e-9);       // L = 300 pm, 1 → 2
  assert.equal(absorbTo(photonEV(98.92e-9), 1, 300e-12), 2);
  assert.equal(absorbTo(photonEV(120e-9), 1, 300e-12), 0);   // 맞는 간격이 없으면 지나간다
  assert.equal(absorbTo(5 * 4.179, 2, 300e-12), 3);          // E3 − E2 = 5E1
  assert.equal(absorbTo(15 * 4.179, 1, 300e-12), 4);         // E4 − E1 = 15E1
});

test('probability density ψ² = A² sin²(nπx/L), A = √(2/L) (39.2.3)', () => {
  near(density(1, 50, 100), 0.02);
  near(density(2, 25, 100), 0.02);
  assert.ok(density(2, 50, 100) < 1e-12);         // 가운데 마디
  assert.equal(density(1, -1, 100), 0);
  // 구간 확률 (39.2.4). n = 1, 2, 15, 3에서 손계산 값
  near(probability(1, 0, 25, 100), 0.09085);
  near(probability(2, 0, 25, 100), 0.25);
  near(probability(15, 10, 40, 100), 0.30);
  near(probability(1, 25, 75, 100), 0.8183);
  near(probability(3, 0, 100, 100), 1);          // 정규화 (39.2.5)
});

test('sampled detections follow ψ²', () => {
  const r = rng(7);
  let k = 0;
  const N = 40000;
  for (let i = 0; i < N; i++) { const x = sampleX(1, 100, r); if (x >= 25 && x <= 75) k++; }
  assert.ok(Math.abs(k / N - 0.8183) < 0.01, `${k / N}`);
});

test('hydrogen levels and lines (39.5.12, 39.5.15)', () => {
  near(hydrogenEV(1), -13.61);
  near(hydrogenEV(2), -3.403);
  near(hydrogenEV(3), -1.512);
  assert.equal(hydrogenEV(Infinity), 0);
  near(rydbergLambda(2, 3), 656.1e-9);           // 발머 첫 선
  near(rydbergLambda(1, 2), 121.5e-9);           // 라이먼 첫 선
  near(rydbergLambda(3, 4), 1875e-9);            // 파셴 첫 선
  near(rydbergLambda(2, 20), 368.2e-9);
  near(rydbergLambda(1, Infinity), 91.13e-9);    // 라이먼 계열 한계
});

// ── 2026-12-08 다시 만든 수소 방전관과 우물 훑기 ──
import { excite, cascade } from './quantum.js';

test('discharge cascades end in the ground state and each photon obeys 39.5.15', () => {
  const r = rng(3);
  const seen = new Set();
  for (let i = 0; i < 3000; i++) {
    const n0 = excite(r, 6);
    assert.ok(n0 >= 2 && n0 <= 6);
    const c = cascade(n0, r);
    assert.equal(c[c.length - 1][1], 1);
    for (const [h, l] of c) { assert.ok(h > l); seen.add(`${l}-${h}`); }
  }
  assert.equal(seen.size, 15);                    // n ≤ 6 사이 전이 15개가 모두 나온다
  // 광자 에너지 hc/λ = E_high − E_low. 손계산 E_3 − E_2 = −1.512 + 3.403 = 1.891 eV ↔ 1239.8/1.891 = 655.6 nm
  near(photonEV(rydbergLambda(2, 3)), hydrogenEV(3) - hydrogenEV(2), 3e-3);
  near(photonEV(rydbergLambda(1, 2)), 10.21, 3e-3);   // 13.61 × 3/4
  near(rydbergLambda(5, 6), 7458e-9, 2e-3);           // 1/(1.097373e7 × (1/25 − 1/36)) = 7.458 μm
});

test('infinite well absorption lines from the ground state, L = 300 pm', () => {
  // 손계산 E_1 = h²/8mL² = 4.179 eV. 흡수선 hf = (n² − 1)E_1 = 12.54, 33.43, 62.69, 100.3 eV
  for (const [m, v] of [[2, 12.54], [3, 33.43], [4, 62.69], [5, 100.3]]) {
    near(wellEnergyEV(m, 300e-12) - wellEnergyEV(1, 300e-12), v);
    assert.equal(absorbTo(v * 1.008, 1, 300e-12, 5), m);   // 1 % 안이면 흡수
    assert.equal(absorbTo(v * 1.015, 1, 300e-12, 5), 0);
  }
  // L = 1000 pm이면 E_2 − E_1 = 3 × 0.3761 = 1.128 eV, L = 100 pm이면 112.8 eV (1/L²)
  near(wellEnergyEV(2, 1000e-12) - wellEnergyEV(1, 1000e-12), 1.128);
  near(wellEnergyEV(2, 100e-12) - wellEnergyEV(1, 100e-12), 112.8);
});
