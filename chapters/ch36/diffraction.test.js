// 36장 계산 모듈 시험. 기대값은 교재 식에 수를 넣어 따로 계산한 값이다(베셀 함수 값은 수표 값).
import test from 'node:test';
import assert from 'node:assert/strict';
import { slitMin, alpha, singleI, circleMin, rayleigh, J1, airy, airyI, doubleI, brightInEnvelope, lineAngle, halfWidth, gratingI,
  slitSources, doubleSources, gratingSources, phasorSum, phasorChain, peaks, dip, pairDip, SOURCES, needN, spectrumLines } from './diffraction.js';

const near = (x, y, e = 1e-4) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);
const deg = r => r * 180 / Math.PI, rad = g => g * Math.PI / 180;

test('단일 슬릿 설정 (36.1.3, 36.2.2, 36.2.3)', () => {
  // 기본값 a = 2.00 µm, λ = 550 nm: sin θ1 = 0.275 → 15.962°
  near(deg(slitMin(1, 2000, 550)), 15.9620, 1e-3);
  // θ = 10°: α = π·2000/550·sin 10° = 1.98375, I/I_m = (sin α/α)² = 0.213186
  near(alpha(2000, 550, rad(10)), 1.98375); near(singleI(2000, 550, rad(10)), 0.213186);
  near(singleI(2000, 550, 0), 1); near(singleI(2000, 550, slitMin(1, 2000, 550)), 0, 1e-12);
  // 끝값 a = 10.0 µm, λ = 430 nm: sin θ1 = 0.043 → 2.4645°. a = 0.400 µm < λ = 690 nm이면 극소가 없다
  near(deg(slitMin(1, 10000, 430)), 2.46448, 1e-3);
  assert.equal(slitMin(1, 400, 690), null);
  // a = λ이면 첫 극소가 90°
  near(deg(slitMin(1, 550, 550)), 90, 1e-6);
});

test('원형 구멍과 레일리 기준 (36.3.1, 36.3.3)', () => {
  // 기본값 λ = 550 nm, d = 5.00 mm: θ_R = 1.22 × 550e−9/5e−3 = 1.342e−4 rad
  near(rayleigh(550e-9, 5e-3), 1.342e-4, 1e-9);
  // 끝값 λ = 430 nm, d = 10.0 mm: 5.246e−5 rad. λ = 690 nm, d = 2.00 mm: 4.209e−4 rad
  near(rayleigh(430e-9, 10e-3), 5.246e-5, 1e-9); near(rayleigh(690e-9, 2e-3), 4.209e-4, 1e-9);
  near(deg(circleMin(550, 5e6)), deg(Math.asin(1.342e-4)), 1e-9);
  // 베셀 함수 수표 J1(1) = 0.440051, J1(2) = 0.576725, 첫 영점 x = 3.8317
  near(J1(1), 0.440051); near(J1(2), 0.576725); near(J1(3.8317), 0, 1e-4);
  near(airy(1), 0.774578); near(airy(2), 0.332612); near(airy(0), 1);
  // 첫 어두운 고리 x = 3.8317 = π d sin θ/λ → sin θ = 1.2197 λ/d (1.22 λ/d)
  near(airyI(5e6, 550, Math.asin(3.8317 / Math.PI * 550 / 5e6)), 0, 1e-6);
});

test('이중 슬릿 회절 설정 (36.4.1, 36.4.2, 36.4.3)', () => {
  // 기본값 d = 19.44 µm, a = 4.05 µm, λ = 405 nm: d/a = 4.8, 첫 회절 극소 sin θ = 0.1 → 5.7392°, 중앙 포락선 안 밝은 무늬 9개(m = 0, ±1, …, ±4)
  near(deg(slitMin(1, 4.05, 0.405)), 5.73917, 1e-3);
  assert.equal(brightInEnvelope(19.44, 4.05), 9);
  // θ = 1°: β = 2.63176, α = 0.548284, I/I_m = cos²β (sin α/α)² = 0.688483
  near(doubleI(19.44, 4.05, 0.405, rad(1)), 0.688483);
  // d/a = 5 이면 m = ±5 무늬는 극소와 겹쳐 사라지고 안에는 9개. d/a = 2.5 이면 5개
  assert.equal(brightInEnvelope(20, 4), 9); assert.equal(brightInEnvelope(10, 4), 5);
  near(doubleI(20, 4, 0.5, Math.asin(5 * 0.5 / 20)), 0, 1e-12);
  // a → 0이면 간섭 인자만 남는다: m = 1 밝은 무늬에서 1
  near(doubleI(20, 1e-6, 0.5, Math.asin(0.5 / 20)), 1, 1e-9);
});

test('회절 격자 설정 (36.5.1, 36.5.4)', () => {
  // 기본값 d = 1.70 µm, λ = 550 nm: θ1 = 18.877°, θ2 = 40.320°, θ3 = 76.069°, m = 4는 없다
  near(deg(lineAngle(1, 1.7, 0.55)), 18.8765, 1e-3); near(deg(lineAngle(2, 1.7, 0.55)), 40.3202, 1e-3);
  near(deg(lineAngle(3, 1.7, 0.55)), 76.0694, 1e-3); assert.equal(lineAngle(4, 1.7, 0.55), null);
  // N = 20, m = 1 선의 반폭 λ/(N d cos θ1) = 0.0170959 rad
  near(halfWidth(20, 1.7, 0.55, lineAngle(1, 1.7, 0.55)), 0.0170959, 1e-6);
  // 선에서 세기 1, N = 5, θ = 5°에서 [sin 5β/(5 sin β)]² = 0.0560728
  near(gratingI(5, 1.7, 0.55, lineAngle(1, 1.7, 0.55)), 1, 1e-9);
  near(gratingI(5, 1.7, 0.55, rad(5)), 0.0560728);
  // N = 2이면 이중 슬릿 간섭 인자 cos²β와 같다
  near(gratingI(2, 1.7, 0.55, rad(5)), Math.cos(Math.PI * 1.7 / 0.55 * Math.sin(rad(5))) ** 2, 1e-12);
});

// ── 위상자 합(2026-12-08). 시뮬레이션이 그리는 세기는 점 파원 위상자를 더한 값이고 교재 식과 맞아야 한다.
test('단일 슬릿 위상자 합 = 식 (36.2.2), 극소 (36.1.3)', () => {
  // 기본값 a = 2.00 µm, λ = 550 nm, θ = 10°: 식 (sin α/α)² = 0.213186. 점 파원 60개의 합은 0.2132
  near(phasorSum(slitSources(2, 60), 0.55, rad(10)).I, 0.213186, 2e-4);
  // 첫 어두운 곳 sin θ = λ/a = 0.275에서 사슬이 닫혀 합이 0. 끝값 a = 10.0 µm, λ = 430 nm(sin θ = 0.043), a = λ(θ = 90°)
  near(phasorSum(slitSources(2, 60), 0.55, Math.asin(0.275)).I, 0, 1e-20);
  near(phasorSum(slitSources(10, 60), 0.43, Math.asin(0.043)).I, 0, 1e-20);
  near(phasorSum(slitSources(0.55, 60), 0.55, rad(90)).I, 0, 1e-20);
  // m = 2 어두운 곳 sin θ = 2λ/a = 0.55
  near(phasorSum(slitSources(2, 60), 0.55, Math.asin(0.55)).I, 0, 1e-20);
  // 사슬 끝점은 합과 같고 θ = 0이면 길이 1인 곧은 사슬
  const c = phasorChain(slitSources(2, 60), 0.55, 0);
  near(c[60][0], 1, 1e-12); near(c[60][1], 0, 1e-12);
});

test('이중 슬릿 위상자 합과 무늬 수 (36.4.1)', () => {
  // d = 19.44 µm, a = 4.05 µm, λ = 405 nm, θ = 1°: 식 0.688483
  near(phasorSum(doubleSources(19.44, 4.05, 24), 0.405, rad(1)).I, 0.688483, 2e-3);
  // 중앙 포락선(sin θ < λ/a) 안 극대를 센다. d/a = 4.8 → 9개, d/a = 5 → 9개(m = ±5가 회절 극소와 겹침), d/a = 2.5 → 5개
  const count = (dd, aa, l) => {
    const env = Math.asin(l / aa) * 180 / Math.PI, f = v => phasorSum(doubleSources(dd, aa, 24), l, rad(v)).I;
    return peaks(f, -env, env, 4000, 2e-3).length;
  };
  assert.equal(count(19.44, 4.05, 0.55), 9); assert.equal(count(20, 4, 0.55), 9); assert.equal(count(10, 4, 0.55), 5);
});

test('레일리 기준의 골 깊이 (36.3.3)', () => {
  // θ = θ_R이면 두 에어리 봉우리 사이 골 깊이는 약 26.5 %(골 바닥 0.735). 두 배 떨어지면 거의 100 %, 절반이면 골이 없다
  const R = rayleigh(550e-9, 5e-3);
  near(pairDip(R, 5e-3, 550e-9), 0.265, 0.01);
  assert.ok(pairDip(2 * R, 5e-3, 550e-9) > 0.95);
  near(pairDip(0.5 * R, 5e-3, 550e-9), 0, 1e-9);
  // 끝값 d = 2.00 mm, λ = 690 nm에서도 같은 비율
  near(pairDip(rayleigh(690e-9, 2e-3), 2e-3, 690e-9), 0.265, 0.01);
});

test('격자 분광기 선 자리와 가르는 N (36.5.1, 36.5.4)', () => {
  // 600 줄/mm(d = 1666.7 nm), 나트륨 589.0 nm: sin θ = 0.35339 → 20.694°, 2차 sin θ = 0.70679 → 44.974°
  const L = spectrumLines(1666.7, SOURCES.Na.lams);
  assert.deepEqual(L.map(x => x.m), [-2, -1, 1, 2]);
  near(L[2].deg[0], 20.694, 2e-3); near(L[3].deg[0], 44.974, 2e-3);
  // 가르는 N = λ̄/(mΔλ). 나트륨 1차 589.3/0.6 = 982.2, 수은 2차 578.05/(2 × 2.1) = 137.6, 수소·중수소 1차 656.2/0.2 = 3281
  near(needN(SOURCES.Na.lams, 1), 982.17, 0.01); near(needN(SOURCES.Hg.lams, 2), 137.63, 0.01); near(needN(SOURCES.HD.lams, 1), 3281, 0.01);
  // N = 1000이면 나트륨 1차 두 선 사이 골이 보이고 N = 700이면 하나로 보인다
  const f = N => v => gratingI(N, 1666.7, 589.0, rad(v)) + gratingI(N, 1666.7, 589.6, rad(v));
  assert.ok(dip(f(1000), 20.68, 20.73, 2000) > 0.15);
  assert.ok(dip(f(700), 20.68, 20.73, 2000) < 0.01);
  // 위상자 합으로 구한 N = 5 격자 세기와 닫힌 식이 같다(θ = 5°에서 0.0560728)
  near(phasorSum(gratingSources(5, 1.7), 0.55, rad(5)).I, 0.0560728);
});
