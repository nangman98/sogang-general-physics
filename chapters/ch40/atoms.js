// 40장 계산 모듈(DOM 없음). 슈테른–게를라흐 실험의 힘, X선 차단 파장과 특성선, 볼츠만 분포.
// 상수는 시뮬레이션 쪽 맨 위 식 옆에 적은 값이다.
export const MU_B = 9.274e-24;     // 보어 마그네톤 μ_B (J/T), 40.1.8
export const H = 6.626e-34;        // 플랑크 상수 h (J·s)
export const C = 2.998e8;          // 빛의 속력 c (m/s)
export const EV = 1.602e-19;       // 1 eV (J)
export const K_B = 8.62e-5;        // 볼츠만 상수 k (eV/K)

// 40.1.13 스핀 자기 쌍극자 모멘트의 z 성분 μ_s,z = −2 m_s μ_B. m_s = ±1/2.
export const spinMuZ = ms => -2 * ms * MU_B;
// 40.2.3 F_z = μ_z dB/dz. dBdz는 T/m.
export const sgForce = (muZ, dBdz) => muZ * dBdz;
// 은 원자(교재 예제의 값 M = 1.8×10⁻²⁵ kg, v = 750 m/s)가 길이 w인 자석 속에서 F_z로 고르게 가속되어 휜 거리 F w²/(2Mv²)와
// 자석을 나온 뒤 거리 D를 곧게 가서 유리판에 닿은 자리 z = F w²/(2Mv²) · (1 + 2D/w). F는 N, 길이는 m, 결과는 m.
export const AG = { M: 1.8e-25, v: 750, w: 0.035, D: 0.035 };
export const sgExit = (F, a = AG) => F * a.w * a.w / (2 * a.M * a.v * a.v);
export const sgPlate = (F, a = AG) => sgExit(F, a) * (1 + 2 * a.D / a.w);

// 40.6.1 차단 파장 λ_min = hc/K_0. K0는 keV, 결과는 m.
export const lambdaMin = K0 => H * C / (K0 * 1e3 * EV);
// 표적 원소의 원자 번호와 K_α, K_β 선의 파장(pm, 측정값), K 껍질 전자를 떼어 내는 에너지 EK (keV).
export const TARGETS = {
  Cu: { name: '구리', sym: 'Cu', Z: 29, Ka: 154.2, Kb: 139.2, EK: 8.98 },
  Mo: { name: '몰리브데넘', sym: 'Mo', Z: 42, Ka: 71.1, Kb: 63.2, EK: 20.0 },
  Ag: { name: '은', sym: 'Ag', Z: 47, Ka: 56.1, Kb: 49.7, EK: 25.5 },
};
// 연속 스펙트럼의 모양(상대 세기). 크라머스 꼴 (λ/λ_min − 1)/λ². λ ≤ λ_min이면 0.
export const continuum = (lam, lmin) => (lam <= lmin ? 0 : (lam / lmin - 1) / (lam * lam));

// 40.7.2 N_x/N_0 = e^{−(E_x − E_0)/kT}. dE는 eV, T는 K.
export const boltzmann = (dE, T) => Math.exp(-dE / (K_B * T));
// 원자 N개가 두 준위에 열평형으로 놓일 때 들뜬 원자 수(반올림).
export const thermalExcited = (N, dE, T) => { const r = boltzmann(dE, T); return Math.round(N * r / (1 + r)); };

// ── X선 스펙트럼 시뮬레이션(2026-12-08 다시 만듦) ──
// 브래그 결정 분광기. 플루오린화 리튬(LiF) 결정의 면 간격 d = 201.4 pm, 1차 반사 λ = 2d sin θ (pm).
export const LIF_2D = 402.8;
export const braggLambda = thDeg => LIF_2D * Math.sin(thDeg * Math.PI / 180);
export const braggTheta = lamPm => Math.asin(Math.min(1, lamPm / LIF_2D)) * 180 / Math.PI;
// 전자 하나가 표적에서 내는 X선 광자 하나의 파장(pm). K0는 keV.
// K0 > EK이면 확률 pK로 K 껍질 전자를 떼어 내고 K_α(83 %) 또는 K_β(17 %) 광자를 낸다. pK는 K0/EK − 1에 따라 0.06까지 는다.
// 아니면 제동 복사다. 전자가 잃는 에너지 E는 0부터 K0까지 어느 값이든 될 수 있고 광자 수는 (K0 − E)/E에 비례한다(두꺼운 표적의 크라머스 꼴).
// 가장 긴 파장 lmax(pm)보다 긴 광자는 세지 않으므로 E ≥ hc/lmax에서만 뽑는다. 어떤 광자도 hc/K0보다 짧을 수 없다(40.6.1).
export function xPhoton(K0, t, rand, lmax = 220) {
  const hc = H * C / EV * 1e9;   // keV·pm
  const pK = K0 > t.EK ? 0.06 * Math.min(1, K0 / t.EK - 1) : 0;
  if (rand() < pK) {
    const g = Math.sqrt(-2 * Math.log(Math.max(1e-12, rand()))) * Math.cos(2 * Math.PI * rand());
    return (rand() < 0.83 ? t.Ka : t.Kb) + 0.25 * g;
  }
  const Emin = hc / lmax;
  if (K0 <= Emin) return Infinity;
  const fmax = (K0 - Emin) / Emin;
  for (;;) {
    const E = Emin + (K0 - Emin) * rand();
    if (rand() * fmax <= (K0 - E) / E) return hc / E;
  }
}
// 씨앗을 주는 난수(mulberry32)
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
