// 36장 회절 계산(DOM 없음). 길이는 같은 단위로 넣는다(시뮬레이션은 µm, nm, mm를 맞춰 넣는다). 각은 rad. 세기는 중앙 극대를 1로 둔다.

const asin = s => (Math.abs(s) <= 1 ? Math.asin(s) : null);
const sinc2 = x => (Math.abs(x) < 1e-9 ? 1 : (Math.sin(x) / x) ** 2);

// 단일 슬릿. 극소 a sin θ = mλ (36.1.3), α = (πa/λ) sin θ (36.2.3), I/I_m = (sin α/α)² (36.2.2)
export const slitMin = (m, a, lam) => asin(m * lam / a);
export const alpha = (a, lam, th) => Math.PI * a / lam * Math.sin(th);
export const singleI = (a, lam, th) => sinc2(alpha(a, lam, th));

// 원형 구멍. 첫 극소 sin θ = 1.22 λ/d (36.3.1), 레일리 기준 θ_R = 1.22 λ/d (36.3.3)
export const circleMin = (lam, d) => asin(1.22 * lam / d);
export const rayleigh = (lam, d) => 1.22 * lam / d;
// 1차 베셀 함수 J1(x) = (1/π)∫₀^π cos(τ − x sin τ) dτ. 심프슨 200칸
export function J1(x) {
  const n = 200, hh = Math.PI / n;
  let s = 0;
  for (let i = 0; i <= n; i++) { const tau = i * hh, f = Math.cos(tau - x * Math.sin(tau)); s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * f; }
  return s * hh / 3 / Math.PI;
}
// 원형 구멍 회절무늬 세기 [2 J1(x)/x]², x = (πd/λ) sin θ (에어리 무늬)
export const airy = x => (Math.abs(x) < 1e-9 ? 1 : (2 * J1(x) / x) ** 2);
export const airyI = (d, lam, th) => airy(Math.PI * d / lam * Math.sin(th));

// 이중 슬릿 회절. β = (πd/λ) sin θ (36.4.2), I/I_m = cos²β (sin α/α)² (36.4.1)
export const beta = (d, lam, th) => Math.PI * d / lam * Math.sin(th);
export const doubleI = (d, a, lam, th) => Math.cos(beta(d, lam, th)) ** 2 * singleI(a, lam, th);
// 중앙 포락선(|a sin θ| < λ) 안의 밝은 무늬 수. d sin θ = mλ인 m 가운데 |m| < d/a인 것(포락선 극소와 겹친 무늬는 사라진다)
export const brightInEnvelope = (d, a) => 2 * Math.ceil(d / a - 1e-9) - 1;

// 회절 격자. 선 d sin θ = mλ (36.5.1), 반폭 Δθ_hw = λ/(N d cos θ) (36.5.4)
export const lineAngle = (m, d, lam) => asin(m * lam / d);
export const halfWidth = (N, d, lam, th) => lam / (N * d * Math.cos(th));
// 아주 좁은 슬릿 N개의 세기 [sin(Nβ)/(N sin β)]². 선에서 1
export function gratingI(N, d, lam, th) {
  const b = beta(d, lam, th), s = Math.sin(b);
  if (Math.abs(s) < 1e-9) return 1;
  return (Math.sin(N * b) / (N * s)) ** 2;
}
