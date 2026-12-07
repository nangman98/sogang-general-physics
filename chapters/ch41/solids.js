// 41장 계산 모듈(DOM 없음). 화면 맨 위 식 옆에 적은 상수 값만 쓴다.
// 에너지는 eV, 온도는 K, 수 밀도는 m⁻³, 파장은 nm, 전류는 A다.
export const K_B = 8.62e-5;     // 볼츠만 상수 k (eV/K)
export const H = 6.63e-34;      // 플랑크 상수 h (J·s)
export const M_E = 9.11e-31;    // 전자 질량 m (kg)
export const EV = 1.60e-19;     // 1 eV (J)
export const C = 3.00e8;        // 빛의 속력 c (m/s)

// 점유 확률 P(E) = 1/(e^{(E − E_F)/kT} + 1) (41.1.6). T = 0이면 E_F 아래 1, 위 0, E = E_F에서 0.5다.
export function occupancy(E, EF, T) {
  const d = E - EF;
  if (T <= 0) return d < 0 ? 1 : d > 0 ? 0 : 0.5;
  const x = d / (K_B * T);
  if (x > 700) return 0;
  return 1 / (Math.exp(x) + 1);
}

// 상태 밀도 N(E) = 8√2 π m^{3/2} E^{1/2}/h³ (41.1.5). E는 eV, 값은 m⁻³ eV⁻¹.
export const DOS = 8 * Math.SQRT2 * Math.PI * M_E ** 1.5 / H ** 3 * EV ** 1.5;   // N(E) = DOS √E
export const dos = E => (E > 0 ? DOS * Math.sqrt(E) : 0);

// 페르미 에너지. T = 0에서 E_F까지 N(E)를 더한 넓이가 n이라는 조건 n = (2/3)·DOS·E_F^{3/2} (41.1.8)에서 구한다.
// 이 식을 풀어 쓰면 E_F = (3/(16√2 π))^{2/3} h² n^{2/3}/m이고 계수 0.1212…를 교재는 0.121로 적는다 (41.1.9).
// 계수를 반올림하지 않아야 칠한 넓이가 n과 같게 나온다. eV 단위.
export const fermiEnergy = n => (1.5 * n / DOS) ** (2 / 3);
export const densityFromEF = EF => 2 / 3 * DOS * EF ** 1.5;

// 점유 상태 밀도 N_o(E) = N(E) P(E) (41.1.7)
export const occupied = (E, EF, T) => dos(E) * occupancy(E, EF, T);

// 칠한 넓이 ∫ N_o(E) dE (m⁻³). E_F는 고정한다. E_F − 40kT 아래는 P = 1로 보고 ∫ N(E) dE = (2/3)·DOS·E^{3/2}로 더하고,
// 그 위 E_F + 40kT까지는 심프슨 법칙으로 더한다. T = 0이면 E_F까지 (2/3)·DOS·E_F^{3/2}이다.
export function occupiedArea(EF, T, steps = 2000) {
  if (T <= 0) return 2 / 3 * DOS * EF ** 1.5;
  const a = Math.max(0, EF - 40 * K_B * T), b = EF + 40 * K_B * T, h = (b - a) / steps;
  let s = occupied(a, EF, T) + occupied(b, EF, T);
  for (let i = 1; i < steps; i++) s += (i % 2 ? 4 : 2) * occupied(a + i * h, EF, T);
  return 2 / 3 * DOS * a ** 1.5 + s * h / 3;
}

// 발광 다이오드의 빛 파장 λ = hc/E_g (41.3.1), nm.
export const wavelength = Eg => H * C / (Eg * EV) * 1e9;

// 저항 R과 전지 ℰ에 이은 p-n 접합의 전류(A). 접합은 순방향 전압이 E_g/e에 이르러야 전류를 흘리고,
// 그 뒤에는 접합 전압이 E_g/e로 머문다고 본다(문턱 전압 모형). 역방향 바이어스(ℰ < 0)에서는 0이다.
export const ledCurrent = (emf, Eg, R) => Math.max(0, emf - Eg) / R;
