// 35장 계산 모듈 시험. 기대값은 교재 식에 수를 넣어 따로 손으로 계산한 값이다.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mediumWavelength, waveDiff, pairBrightness, pathDiff, youngPhase, youngI, brightAngle, darkAngle,
  filmRatio, filmReflect, brightThickness, darkThickness, brightWavelengths, meetBrightness, slitPaths } from './light.js';

const near = (x, y, e = 1e-3) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);
const deg = r => r * 180 / Math.PI;

test('파장과 굴절률 시뮬레이션 설정 (35.1.6, 35.1.9)', () => {
  // 기본값 λ = 550 nm, n1 = 1.50, n2 = 1.60, L = 2.60 µm
  near(mediumWavelength(550, 1.50), 366.667); near(mediumWavelength(550, 1.60), 343.75);
  near(waveDiff(2600, 550, 1.50, 1.60), 0.472727);
  // 끝값 λ = 430 nm, n1 = 1.00, n2 = 2.42, L = 6.00 µm: 430/2.42 = 177.686 nm, 6000/430 × 1.42 = 19.8140
  near(mediumWavelength(430, 2.42), 177.686); near(waveDiff(6000, 430, 1.00, 2.42), 19.8140);
  // 중간값 λ = 500 nm, n1 = 1.50, n2 = 1.60, L = 8.50 µm: 17 × 0.1 = 1.70
  near(waveDiff(8500, 500, 1.50, 1.60), 1.70);
  // 끝값 n1 = n2이면 어긋남이 없다
  near(waveDiff(500, 700, 1.33, 1.33), 0);
});

test('두 빛의 밝기 (반 파장 어둡고 정수 파장 밝다)', () => {
  near(pairBrightness(0), 1); near(pairBrightness(0.5), 0); near(pairBrightness(1), 1);
  near(pairBrightness(0.25), 0.5); near(pairBrightness(1.70), 0.345492);   // cos²(1.7π) = cos²(54°) = 0.5878² = 0.3455
});

test('영의 간섭 실험 설정 (35.2.1, 35.2.3, 35.2.5, 35.3.3, 35.3.4)', () => {
  // 기본값 d = 3.00 µm, λ = 550 nm. 첫 밝은 무늬 sin θ = 0.55/3 = 0.18333 → 10.56°
  near(deg(brightAngle(1, 3000, 550)), 10.5634, 1e-3);
  near(deg(darkAngle(0, 3000, 550)), 5.2595, 1e-3);    // sin θ = 0.275/3 = 0.091667 → 5.2595°
  near(youngI(1, 3000, 550, brightAngle(1, 3000, 550)), 4);
  near(youngI(1, 3000, 550, darkAngle(0, 3000, 550)), 0);
  // θ = 30°, d = 3.00 µm: ΔL = 1.50 µm, ΔL/λ = 1500/550 = 2.7273, φ = 17.136 rad, I = 4cos²(2.7273π) = 4cos²(130.91°) = 4 × 0.65486² = 1.7154
  near(pathDiff(3000, Math.PI / 6), 1500);
  near(youngPhase(3000, 550, Math.PI / 6), 17.1360);
  near(youngI(1, 3000, 550, Math.PI / 6), 1.71537);
  // 끝값 d = 0.500 µm, λ = 700 nm: d < λ라서 m = 1 밝은 무늬가 없다. d = 10.0 µm, λ = 400 nm: sin θ = 0.04 → 2.2924°
  assert.equal(brightAngle(1, 500, 700), null);
  near(deg(brightAngle(1, 10000, 400)), 2.29244, 1e-3);
});

test('얇은 막 설정 (35.4.5, 35.4.6, 35.4.7)', () => {
  // 기본값 L = 300 nm, n2 = 1.33, λ = 550 nm: λ_n2 = 413.53 nm, 2L/λ_n2 = 600/413.53 = 1.4509 → 거의 밝음
  near(filmRatio(300, 1.33, 550), 1.450909);
  near(filmReflect(300, 1.33, 550), 0.97640);   // sin²(π·1.4509) = sin²(261.16°) = 0.98813² = 0.97640
  // 막이 아주 얇으면 r1의 반 파장만 남아 어둡다
  near(filmReflect(0, 1.33, 550), 0);
  // 밝은 두께 m = 0: L = λ/(4n2) = 550/5.32 = 103.38 nm. 어두운 두께 m = 1: L = λ/(2n2) = 206.77 nm
  near(brightThickness(0, 1.33, 550), 103.383); near(filmReflect(103.383, 1.33, 550), 1);
  near(darkThickness(1, 1.33, 550), 206.767); near(filmReflect(206.767, 1.33, 550), 0);
  // 끝값 L = 1000 nm, n2 = 2.42, λ = 400 nm: 2L/λ_n2 = 2000·2.42/400 = 12.1
  near(filmRatio(1000, 2.42, 400), 12.1);
  // L = 300 nm, n2 = 1.33: 밝은 파장 4Ln2/(2m+1) = 1596, 532, 319.2 nm → 400–700 nm 안은 532 nm 하나
  const ls = brightWavelengths(300, 1.33, 400, 700);
  assert.equal(ls.length, 1); near(ls[0], 532);
});

// 2026-12-08 다시 만든 쪽. 손계산은 교재 식으로 따로 한 값이다.
test('두 빛이 만나는 점의 밝기 (표본 평균이 cos²(위상차/2))', () => {
  near(meetBrightness(0), 1, 1e-12); near(meetBrightness(Math.PI), 0, 1e-12); near(meetBrightness(Math.PI / 2), 0.5, 1e-12);
  // 파장과 굴절률 시뮬레이션: 위상차 2π·L(n − 1)/λ (35.1.9, n1 = 1)
  near(meetBrightness(2 * Math.PI * 2 * 0.5 / 0.55), 0.707708, 1e-6);     // 기본값 L = 2 µm, n = 1.50, λ = 550 nm: cos²(1.8182π)
  near(meetBrightness(2 * Math.PI * 0.5 * 0.5 / 0.55), 0.0202535, 1e-6);  // L = 0.5 µm
  near(meetBrightness(2 * Math.PI * 4 * 1.42 / 0.43), 0.626467, 1e-6);    // 끝값 L = 4 µm, n = 2.42, λ = 430 nm
  // 매질 속 파장 λ/n: 550/1.50 = 366.7 nm, 690/1.00 = 690 nm, 430/2.42 = 177.7 nm
  near(mediumWavelength(550, 1.5), 366.667); near(mediumWavelength(690, 1), 690); near(mediumWavelength(430, 2.42), 177.686);
});

test('영의 간섭 실험: 두 슬릿에서 온 파동의 실제 거리로 무늬가 생긴다', () => {
  const at = (d, D, y, lam) => meetBrightness(2 * Math.PI * slitPaths(d, D, y).dr / lam);   // µm
  // 기본값 d = 3 µm, D = 1 m, λ = 550 nm: 첫 밝은 줄 y = D tan(sin⁻¹(0.55/3)) = 18.649 cm, 첫 어두운 줄 y = D tan(sin⁻¹(0.275/3)) = 9.205 cm
  near(at(3, 1e6, 186494.26, 0.55), 1, 1e-6); near(at(3, 1e6, 92054.24, 0.55), 0, 1e-6); near(at(3, 1e6, 0, 0.55), 1, 1e-12);
  // 밝은 줄 간격: 작은 각이면 λD/d. 끝값 d = 10 µm, D = 2 m, λ = 690 nm: λD/d = 13.8 cm, 실제 첫 밝은 줄 D tan(sin⁻¹0.069) = 13.833 cm
  near(at(10, 2e6, 138329.4, 0.69), 1, 1e-4);
  // 경로차는 작은 각에서 d sin θ (35.2.1)
  const th = Math.atan(0.1865), q = slitPaths(3, 1e6, 186500);
  near(q.dr, 3 * Math.sin(th), 1e-4);
});

test('얇은 막: 어두운 줄 두께와 두 반사광의 합', () => {
  // 어두운 두께 L = mλ/2n2 (35.4.7): n2 = 1.33, λ = 550 nm → 0, 206.77, 413.53 nm. n2 = 1.50, λ = 600 nm → 200 nm 간격
  for (const [m, L] of [[0, 0], [1, 206.767], [2, 413.534]]) { near(darkThickness(m, 1.33, 550), L); near(meetBrightness(2 * Math.PI * filmRatio(L, 1.33, 550) + Math.PI), 0, 1e-6); }
  near(darkThickness(3, 1.5, 600), 600);
  // 기본 탐침 L = 300 nm: 2L/λ_n2 = 1.4509, 반사 세기 = cos²(π·1.4509 + π/2) = 0.97640
  near(meetBrightness(2 * Math.PI * filmRatio(300, 1.33, 550) + Math.PI), 0.97640, 1e-5);
});
