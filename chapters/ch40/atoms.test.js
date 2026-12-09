import test from 'node:test';
import assert from 'node:assert/strict';
import { spinMuZ, sgForce, sgExit, sgPlate, lambdaMin, TARGETS, continuum, boltzmann, thermalExcited, MU_B } from './atoms.js';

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

test('Stern–Gerlach deflection of a silver atom, textbook sample values (M 1.8e-25 kg, v 750 m/s, w 3.5 cm, D 3.5 cm)', () => {
  // 손계산 d = μ_B (dB/dz) w² / (2Mv²) 과 유리판 자리 z = d(1 + 2D/w) = 3d
  near(sgExit(1.298e-20), 7.85e-5);               // 1.4 T/mm 교재 예제 0.0785 mm
  near(sgPlate(1.298e-20), 2.356e-4);              // 유리판 0.236 mm
  near(sgPlate(1.855e-20), 3.366e-4);              // 2.0 T/mm
  near(sgPlate(4.637e-21), 8.41e-5);               // 0.5 T/mm
  assert.equal(sgPlate(0), 0);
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

// ── 2026-12-08 X선 스펙트럼 시뮬레이션 ──
import { braggLambda, braggTheta, xPhoton, rng, LIF_2D } from './atoms.js';

test('Bragg spectrometer λ = 2d sin θ with LiF d = 201.4 pm', () => {
  near(braggLambda(10), 69.95);                  // 402.8 × 0.17365
  near(braggLambda(2), 14.06);                   // slider 아래 끝 402.8 × 0.034899
  near(braggLambda(30), 201.4);                  // slider 위 끝
  near(braggTheta(71.1), 10.17, 3e-3);           // Mo K_α
  assert.equal(LIF_2D, 402.8);
});

test('sampled x-ray photons never go below λ_min = hc/K_0 (40.6.1)', () => {
  const r = rng(4);
  for (const [K0, lm] of [[35, 35.43], [10, 124.0], [50, 24.80]]) {   // 손계산 1239.8/K0 pm
    let min = Infinity;
    for (let i = 0; i < 40000; i++) min = Math.min(min, xPhoton(K0, TARGETS.Mo, r));
    assert.ok(min >= lm * 0.999, `${K0}: ${min}`);
    assert.ok(min < lm * 1.03, `${K0}: ${min}`);   // 차단 파장 가까이까지 광자가 있다
  }
});

test('characteristic lines appear only when K_0 > E_K and stay at the target wavelengths', () => {
  const r = rng(6), near1 = (l, c) => Math.abs(l - c) < 1.5;
  const frac = (K0, t, c) => { let n = 0; for (let i = 0; i < 40000; i++) if (near1(xPhoton(K0, t, r), c)) n++; return n / 40000; };
  assert.ok(frac(35, TARGETS.Mo, 71.1) > 5 * frac(18, TARGETS.Mo, 71.1));   // 18 keV < 20.0 keV면 Mo K_α 봉우리가 없다
  assert.ok(frac(50, TARGETS.Mo, 71.1) > 0.03);
  assert.ok(frac(35, TARGETS.Cu, 154.2) > 0.03);
});
