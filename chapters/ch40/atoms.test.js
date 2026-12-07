import test from 'node:test';
import assert from 'node:assert/strict';
import { spinMuZ, sgForce, lambdaMin, TARGETS, continuum, boltzmann, thermalExcited, MU_B } from './atoms.js';

// 상대 오차 rel 안에서 같은지 본다. 손계산 값은 교재 식에 상수를 넣어 따로 계산한 숫자다.
const near = (x, y, rel = 2e-3) => assert.ok(Math.abs(x - y) <= rel * Math.abs(y) + 1e-300, `${x} vs ${y}`);

test('Stern–Gerlach force F_z = μ_z dB/dz with μ_s,z = −2m_sμ_B (40.2.3, 40.1.13, 40.2.5)', () => {
  near(spinMuZ(0.5), -9.274e-24);
  near(spinMuZ(-0.5), 9.274e-24);
  near(sgForce(MU_B, 1.4e3), 1.298e-20);         // dB/dz = 1.4 T/mm (기본값)
  near(sgForce(-MU_B, 2.0e3), -1.855e-20);       // slider 끝 2.0 T/mm
  near(sgForce(MU_B, 0.5e3), 4.637e-21);         // 0.5 T/mm
  assert.equal(sgForce(MU_B, 0), 0);             // 기울기 0이면 휘지 않는다
});

test('cutoff wavelength λ_min = hc/K_0 (40.6.1)', () => {
  near(lambdaMin(35), 35.43e-12);                // 기본값 35 keV
  near(lambdaMin(30), 41.33e-12);                // slider 아래 끝
  near(lambdaMin(100), 12.40e-12);               // slider 위 끝
  near(lambdaMin(64), 19.37e-12);
  assert.equal(continuum(30, 35.4), 0);          // 차단 파장보다 짧은 X선은 없다
  assert.ok(continuum(50, 35.4) > 0);
});

test('Kα lies above Kβ and both above λ_min in the slider range', () => {
  for (const t of Object.values(TARGETS)) {
    assert.ok(t.Ka > t.Kb);
    assert.ok(t.Kb * 1e-12 > lambdaMin(30));
  }
  // 모즐리 (40.6.5) √f가 Z에 따라 거의 직선. Cu, Mo, Ag 세 점의 기울기가 3 % 안에서 같다.
  const s = t => Math.sqrt(2.998e8 / (t.Ka * 1e-12));
  const a = (s(TARGETS.Mo) - s(TARGETS.Cu)) / 13, b = (s(TARGETS.Ag) - s(TARGETS.Mo)) / 5;
  assert.ok(Math.abs(a - b) / a < 0.03, `${a} ${b}`);
});

test('Boltzmann population N_x = N_0 e^{−(E_x − E_0)/kT} (40.7.2)', () => {
  near(boltzmann(2.0, 300), 2.582e-34);          // slider 아래 끝
  near(boltzmann(2.0, 10000), 0.09826);
  near(boltzmann(2.0, 30000), 0.4614);           // 기본값
  near(boltzmann(2.0, 100000), 0.7929);          // slider 위 끝
  assert.equal(thermalExcited(30, 2.0, 300), 0);
  assert.equal(thermalExcited(30, 2.0, 10000), 3);
  assert.equal(thermalExcited(30, 2.0, 30000), 9);
  assert.equal(thermalExcited(30, 2.0, 100000), 13);
});
