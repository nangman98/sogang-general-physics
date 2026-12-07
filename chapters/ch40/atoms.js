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

// 40.6.1 차단 파장 λ_min = hc/K_0. K0는 keV, 결과는 m.
export const lambdaMin = K0 => H * C / (K0 * 1e3 * EV);
// 표적 원소의 원자 번호와 K_α, K_β 선의 파장(pm, 측정값).
export const TARGETS = {
  Cu: { name: '구리', sym: 'Cu', Z: 29, Ka: 154.2, Kb: 139.2 },
  Mo: { name: '몰리브데넘', sym: 'Mo', Z: 42, Ka: 71.1, Kb: 63.2 },
  Ag: { name: '은', sym: 'Ag', Z: 47, Ka: 56.1, Kb: 49.7 },
};
// 연속 스펙트럼의 모양(상대 세기). 크라머스 꼴 (λ/λ_min − 1)/λ². λ ≤ λ_min이면 0.
export const continuum = (lam, lmin) => (lam <= lmin ? 0 : (lam / lmin - 1) / (lam * lam));

// 40.7.2 N_x/N_0 = e^{−(E_x − E_0)/kT}. dE는 eV, T는 K.
export const boltzmann = (dE, T) => Math.exp(-dE / (K_B * T));
// 원자 N개가 두 준위에 열평형으로 놓일 때 들뜬 원자 수(반올림).
export const thermalExcited = (N, dE, T) => { const r = boltzmann(dE, T); return Math.round(N * r / (1 + r)); };
