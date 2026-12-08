// 39장 계산 모듈(DOM 없음). 무한 퍼텐셜 우물의 에너지 준위와 확률 밀도, 수소 원자의 에너지 준위와 선 스펙트럼.
// 단위는 SI이고 eV가 붙은 함수만 eV로 돌려준다. 상수는 시뮬레이션 쪽 맨 위 식 옆에 적은 값이다.
export const H = 6.626e-34;        // 플랑크 상수 h (J·s)
export const ME = 9.109e-31;       // 전자 질량 m (kg)
export const C = 2.998e8;          // 빛의 속력 c (m/s)
export const EV = 1.602e-19;       // 1 eV (J)
export const RYD = 1.097373e7;     // 뤼드베리 상수 R (m⁻¹), 39.5.16
export const E_H = 13.61;          // 수소 바닥 상태 에너지의 크기 (eV), 39.5.12

// 39.1.4 E_n = (h²/8mL²) n². L은 m, 결과는 J.
export const wellEnergy = (n, L) => H * H / (8 * ME * L * L) * n * n;
export const wellEnergyEV = (n, L) => wellEnergy(n, L) / EV;
// 39.1.6 광자 에너지 hf = hc/λ (eV). λ는 m.
export const photonEV = lam => H * C / lam / EV;
// 에너지 ΔE(eV)인 광자의 파장 λ = hc/ΔE (m).
export const photonLambda = dE => H * C / (dE * EV);

// 준위 from에 있는 전자가 에너지 hf(eV)인 광자를 흡수해 올라갈 준위. 상대 오차 tol 안에서 E_m − E_from = hf인 m(> from), 없으면 0.
export function absorbTo(hf, from, L, nMax = 50, tol = 0.01) {
  const e0 = wellEnergyEV(from, L);
  for (let m = from + 1; m <= nMax; m++) {
    const d = wellEnergyEV(m, L) - e0;
    if (Math.abs(hf - d) <= tol * d) return m;
    if (d > hf * (1 + tol)) break;
  }
  return 0;
}

// 39.2.3 확률 밀도 ψ_n²(x) = A² sin²(nπx/L), A² = 2/L. 우물 밖(x < 0, x > L)에서는 0.
export const density = (n, x, L) => (x < 0 || x > L ? 0 : 2 / L * Math.sin(n * Math.PI * x / L) ** 2);
// 39.2.4 구간 [x1, x2]에서 검출할 확률 ∫ψ_n² dx. 적분하면 (x2 − x1)/L − [sin(2nπx2/L) − sin(2nπx1/L)]/(2nπ).
export function probability(n, x1, x2, L) {
  const a = Math.max(0, Math.min(x1, x2)), b = Math.min(L, Math.max(x1, x2)), k = 2 * n * Math.PI / L;
  return b <= a ? 0 : (b - a) / L - (Math.sin(k * b) - Math.sin(k * a)) / (2 * n * Math.PI);
}
// ψ_n²를 확률 분포로 하는 위치 하나(거부 표본). rng()는 [0, 1) 균일 난수.
export function sampleX(n, L, rng) {
  for (;;) {
    const x = rng() * L;
    if (rng() < Math.sin(n * Math.PI * x / L) ** 2) return x;
  }
}
// 씨앗을 주는 난수(mulberry32). 시험에서 같은 결과를 얻으려고 쓴다.
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 39.5.12 수소 원자의 에너지 E_n = −13.61 eV/n² (n = ∞이면 0).
export const hydrogenEV = n => (Number.isFinite(n) ? -E_H / (n * n) : 0);
// 39.5.15 1/λ = R(1/n_low² − 1/n_high²). 결과는 λ (m). n_high = ∞이면 계열 한계.
export const rydbergLambda = (nLow, nHigh) => 1 / (RYD * (1 / (nLow * nLow) - (Number.isFinite(nHigh) ? 1 / (nHigh * nHigh) : 0)));

// ── 수소 원자 시뮬레이션의 방전관(2026-12-08) ──
// 방전 속 전자가 바닥 상태 원자를 n = 2…nTop으로 들뜨게 한다. 들뜰 준위는 1/n³에 비례한 확률로 고른다.
export function excite(rand, nTop = 6) {
  const w = []; let s = 0;
  for (let n = 2; n <= nTop; n++) { s += 1 / n ** 3; w.push(s); }
  const u = rand() * s;
  return 2 + w.findIndex(v => u <= v);
}
// 준위 n에서 바닥 상태까지 내려오는 길. 아래 준위 가운데 하나를 같은 확률로 골라 뛰기를 되풀이한다. [[n_high, n_low], …]
export function cascade(n, rand) {
  const out = [];
  while (n > 1) { const m = 1 + Math.floor(rand() * (n - 1)); out.push([n, m]); n = m; }
  return out;
}
