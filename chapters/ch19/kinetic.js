// 19장 시뮬레이션 계산. 교재 19.2(기체 상수), 19.3(압력과 rms 속력), 19.4(병진 운동에너지), 19.6(맥스웰 속력 분포),
// 19.8(자유도와 몰비열, 표 19.8.1), 19.9(단열 과정, 표 19.9.1). 단위는 SI(몰질량 kg/mol, 속력 m/s, 압력 Pa, 에너지 J)다.
export const R = 8.31;          // 기체 상수 J/(mol·K) (19.2.2)
export const kB = 1.38e-23;     // 볼츠만 상수 J/K (19.2.3)

// 교재 표 19.3.1의 기체와 몰질량(kg/mol). sub는 화면에 쓰는 화학식이다.
export const GASES = [
  { key: 'H2', name: '수소', sub: 'H₂', M: 2.02e-3 },
  { key: 'He', name: '헬륨', sub: 'He', M: 4.0e-3 },
  { key: 'H2O', name: '수증기', sub: 'H₂O', M: 18.0e-3 },
  { key: 'N2', name: '질소', sub: 'N₂', M: 28.0e-3 },
  { key: 'O2', name: '산소', sub: 'O₂', M: 32.0e-3 },
  { key: 'CO2', name: '이산화탄소', sub: 'CO₂', M: 44.0e-3 },
  { key: 'SO2', name: '이산화황', sub: 'SO₂', M: 64.1e-3 },
];

export const vrms = (T, M) => Math.sqrt(3 * R * T / M);                 // (19.3.5)
export const pressure = (n, M, v, V) => n * M * v * v / (3 * V);       // (19.3.4) p = nM v_rms² / 3V
export const kavg = T => 1.5 * kB * T;                                  // (19.4.2)
export const vavg = (T, M) => Math.sqrt(8 * R * T / (Math.PI * M));     // (19.6.5)
export const vprob = (T, M) => Math.sqrt(2 * R * T / M);                // (19.6.9)

// 맥스웰 속력 분포 P(v) (19.6.1). 단위 s/m.
export function maxwell(v, T, M) {
  const a = M / (2 * Math.PI * R * T);
  return 4 * Math.PI * a ** 1.5 * v * v * Math.exp(-M * v * v / (2 * R * T));
}

// v1에서 v2까지 P(v)의 넓이, 곧 그 속력 구간에 든 분자의 비율 (19.6.3). 심프슨 적분(구간 n개, 짝수).
export function frac(v1, v2, T, M, n = 600) {
  if (v2 <= v1) return 0;
  const h = (v2 - v1) / n;
  let s = maxwell(v1, T, M) + maxwell(v2, T, M);
  for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * maxwell(v1 + i * h, T, M);
  return s * h / 3;
}

// 씨앗이 같으면 같은 수열을 내는 난수(mulberry32). 0 ≤ 값 < 1.
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// 평균 0, 표준편차 1인 정규 난수(Box–Muller).
export const gauss = rand => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());

// 분자 N개의 속도 [vx, vy, vz]를 맥스웰 분포에서 뽑는다. 성분마다 평균 0, 분산 RT/M인 정규 분포라서
// (v_x²)avg = (v²)avg/3 이고 (v²)avg = 3RT/M 이다 (19.3.3, 19.6.7). 이 분포를 따르는 속력 v = |v⃗|가 19.6.1을 따른다.
export function sampleVelocities(N, T, M, rand) {
  const s = Math.sqrt(R * T / M), out = [];
  for (let i = 0; i < N; i++) out.push([s * gauss(rand), s * gauss(rand), s * gauss(rand)]);
  return out;
}
export const speed = v => Math.hypot(v[0], v[1], v[2]);
// 속도 표본의 rms 속력. √((v²)avg)
export const rmsOf = vs => Math.sqrt(vs.reduce((s, v) => s + v[0] * v[0] + v[1] * v[1] + v[2] * v[2], 0) / vs.length);

// 교재 표 19.8.1의 몰비열. C_V = (f/2)R (19.8.1), C_p = C_V + R (19.7.13), γ = C_p/C_V.
export const KINDS = {
  mono: { name: '단원자 기체', f: 3, CV: 1.5 * R, Cp: 2.5 * R },
  di: { name: '이원자 기체', f: 5, CV: 2.5 * R, Cp: 3.5 * R },
};
export const gammaOf = kind => kind.Cp / kind.CV;

// 처음 상태 (n, T_i, V_i)에서 단열 과정으로 부피 V가 된 상태.
// p_iV_i^γ = pV^γ (19.9.2), T_iV_i^(γ−1) = TV^(γ−1) (19.9.4), 이상 기체 pV = nRT (19.2.1).
// 기체가 한 일은 W = −ΔE_int = nC_V(T_i − T) (표 19.9.1, 19.7.9).
export function adiabatic({ n, Ti, Vi, kind, V }) {
  const g = gammaOf(kind), pi = n * R * Ti / Vi;
  const p = pi * (Vi / V) ** g, T = Ti * (Vi / V) ** (g - 1);
  return { p, T, W: n * kind.CV * (Ti - T), pi };
}
export const isotherm = (n, T, V) => n * R * T / V;   // (19.2.6) p = nRT(1/V)
