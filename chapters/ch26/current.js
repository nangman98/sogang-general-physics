// 26장 시뮬레이션 계산(DOM 없음). 교재 식 26.2.2, 26.2.4 (전류 밀도), 26.3.1, 26.3.9, 26.3.10 (저항, 비저항),
// 26.4.2, 26.4.5 (자유 전자 모형). 단위는 모두 SI다.
export const E_CHARGE = 1.60e-19;   // C
export const M_E = 9.11e-31;        // kg, 전자 질량
export const N_CU = 8.49e28;        // m⁻³, 구리의 전도 전자 수 밀도 (교재 표 26.5.1)
export const T0 = 293;              // K, 표 26.3.1의 기준 온도(20 °C)

export const currentDensity = (n, vd, e = E_CHARGE) => n * e * vd;   // (26.2.4) J = (ne) v_d
export const current = (J, A) => J * A;                               // (26.2.2) J = i / A
export const resistance = (rho, L, A) => rho * L / A;                 // (26.3.9) R = ρ L / A
export const ohmCurrent = (V, R) => V / R;                            // (26.3.1) R = V / i
export const rhoAt = (rho0, alpha, T, T0_ = T0) => rho0 * (1 + alpha * (T - T0_));   // (26.3.10)
export const driftSpeed = (E, tau, e = E_CHARGE, m = M_E) => e * E * tau / m;       // (26.4.2) v_d = eEτ/m
export const rhoFree = (tau, n = N_CU, e = E_CHARGE, m = M_E) => m / (e * e * n * tau);   // (26.4.5) ρ = m/(e²nτ)

// 금속의 20 °C 비저항 ρ (Ω·m)와 비저항의 온도 계수 α (K⁻¹) (교재 표 26.3.1).
export const METALS = [
  { key: 'silver', name: '은 (silver)', rho: 1.62e-8, alpha: 4.1e-3 },
  { key: 'copper', name: '구리 (copper)', rho: 1.69e-8, alpha: 4.3e-3 },
  { key: 'gold', name: '금 (gold)', rho: 2.35e-8, alpha: 4.0e-3 },
  { key: 'aluminum', name: '알루미늄 (aluminum)', rho: 2.75e-8, alpha: 4.4e-3 },
  { key: 'manganin', name: '망가닌 (manganin)', rho: 4.82e-8, alpha: 0.002e-3 },
  { key: 'tungsten', name: '텅스텐 (tungsten)', rho: 5.25e-8, alpha: 4.5e-3 },
  { key: 'iron', name: '철 (iron)', rho: 9.68e-8, alpha: 6.5e-3 },
  { key: 'platinum', name: '백금 (platinum)', rho: 10.6e-8, alpha: 3.9e-3 },
];

// 유효숫자 n자리 KaTeX 글. 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 a×10^k로 쓴다. 0은 "0".
export function sig(x, n = 3) {
  if (!Number.isFinite(x)) return '?';
  const a = Math.abs(x);
  if (a === 0) return '0';
  let e = Math.floor(Math.log10(a)), m = Math.round(a / 10 ** e * 10 ** (n - 1) * (1 + 1e-12)) / 10 ** (n - 1);
  if (m >= 10) { m = 1; e += 1; }
  const s = x < 0 ? '-' : '';
  if (e >= 4 || e < -2) return `${s}${m.toFixed(n - 1)}\\times10^{${e}}`;
  return s + (m * 10 ** e).toFixed(Math.max(0, n - 1 - e));
}
// 같은 값을 SVG 글자로(음수는 U+2212, 지수는 위 첨자 숫자).
export function sigText(x, n = 3) {
  const sup = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return sig(x, n).replace(/\\times10\^\{(-?\d+)\}/, (_, k) => '×10' + [...k].map(c => sup[c]).join('')).replace('-', '−');
}
