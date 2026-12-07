// 35장 간섭 계산(DOM 없음). 길이는 모두 같은 단위(시뮬레이션은 nm나 µm)로 넣는다. 각은 rad.

export const C = 3.0e8;   // 진공 속 빛의 속력 (m/s)

// 매질 속 파장 λ_n = λ/n (35.1.6)
export const mediumWavelength = (lam, n) => lam / n;
// 길이 L인 두 매질을 지난 두 빛의 파장 수 차이 N2 − N1 = (L/λ)(n2 − n1) (35.1.9)
export const waveDiff = (L, lam, n1, n2) => L / lam * (n2 - n1);
// 세기가 같은 두 빛이 파장 dN만큼 어긋나 만날 때 세기 / 같은 위상일 때 세기. 위상차 φ = 2π dN이고 세기는 cos²(φ/2)에 비례한다
export const pairBrightness = dN => Math.cos(Math.PI * dN) ** 2;

// 영의 간섭 실험. 경로차 ΔL = d sin θ (35.2.1)
export const pathDiff = (d, th) => d * Math.sin(th);
// 위상차 φ = (2πd/λ) sin θ (35.3.4)
export const youngPhase = (d, lam, th) => 2 * Math.PI * d / lam * Math.sin(th);
// 세기 I = 4 I0 cos²(φ/2) (35.3.3)
export const youngI = (I0, d, lam, th) => 4 * I0 * Math.cos(youngPhase(d, lam, th) / 2) ** 2;
// 밝은 무늬 d sin θ = mλ (35.2.3)와 어두운 무늬 d sin θ = (m + ½)λ (35.2.5)의 각. 없으면 null
const asin = s => (Math.abs(s) <= 1 ? Math.asin(s) : null);
export const brightAngle = (m, d, lam) => asin(m * lam / d);
export const darkAngle = (m, d, lam) => asin((m + 0.5) * lam / d);

// 공기 속 얇은 막(수직 입사). 막 속 파장 λ_n2 = λ/n2 (35.4.5), 경로차 2L을 막 속 파장으로 잰 값
export const filmRatio = (L, n2, lam) => 2 * L / mediumWavelength(lam, n2);
// 반사광 세기 / 가장 밝을 때 세기. r1은 반사로 반 파장 바뀌므로 위상차는 2π(2L/λ_n2) + π이고 세기는 cos²(위상차/2)에 비례한다
export const filmReflect = (L, n2, lam) => Math.cos(Math.PI * filmRatio(L, n2, lam) + Math.PI / 2) ** 2;
// 밝은 두께 2L = (m + ½)λ/n2 (35.4.6)와 어두운 두께 2L = mλ/n2 (35.4.7)
export const brightThickness = (m, n2, lam) => (m + 0.5) * lam / n2 / 2;
export const darkThickness = (m, n2, lam) => m * lam / n2 / 2;
// 두께 L에서 반사광이 밝은 공기 속 파장 λ = 2n2·2L/(2m + 1) 가운데 [lo, hi] 안의 것(긴 것부터)
export function brightWavelengths(L, n2, lo, hi) {
  const out = [];
  for (let m = 0; m < 200; m++) { const l = 4 * L * n2 / (2 * m + 1); if (l < lo) break; if (l <= hi) out.push(l); }
  return out;
}
