// 20장 시뮬레이션 계산. 교재 20.1(엔트로피 변화 20.1.1, 20.1.4, 제2법칙 20.1.5)과 20.2(카르노 기관 20.2.1–20.2.6).
// 단위는 SI(J, K, m³, Pa)다.
export const R = 8.31;       // 기체 상수 J/(mol·K) (19.2.2)
export const C_CU = 386;     // 구리의 비열 J/(kg·K) (교재 표 18.4.1)

// 단열 상자 속 같은 구리 토막 L, R(질량 m, 비열 c). 칸막이를 든 뒤 L에서 R로 열 Q가 옮겨 간 상태(Q < 0이면 R에서 L로).
// 온도는 Q = mcΔT (18.4.3)로 T_L = T_iL − Q/(mc), T_R = T_iR + Q/(mc)이다.
// 엔트로피 변화는 각 토막을 같은 처음·나중 온도 사이의 가역 과정(온도를 천천히 바꾸는 저장체)으로 바꿔 20.1.1을 적분한 값이다.
// dQ = mc dT 이므로 ΔS = ∫dQ/T = mc ln(T/T_i).
export function blocks({ m, c = C_CU, TiL, TiR, Q }) {
  const TL = TiL - Q / (m * c), TR = TiR + Q / (m * c);
  const dSL = m * c * Math.log(TL / TiL), dSR = m * c * Math.log(TR / TiR);
  return { TL, TR, dSL, dSR, dS: dSL + dSR };
}
// 두 토막이 같은 온도 T_f가 될 때까지 옮겨 가는 열(L → R이 +).
export const equilibrium = ({ m, c = C_CU, TiL, TiR }) => ({ Tf: (TiL + TiR) / 2, Qeq: m * c * (TiL - TiR) / 2 });

// 작업 물질이 단원자 이상 기체 n mol(C_V = 3R/2, γ = 5/3, 교재 표 19.8.1)인 카르노 순환 abcda(교재 그림 20.2.2).
// ab는 T_H 등온 팽창(V_a → V_b), bc는 단열 팽창, cd는 T_L 등온 압축, da는 단열 압축이다.
// 단열 과정은 TV^(γ−1) = 일정 (19.9.4)이라 V_c = V_b (T_H/T_L)^(1/(γ−1)), V_d = V_a (T_H/T_L)^(1/(γ−1)).
// 등온 과정의 열은 Q = nRT ln(V_f/V_i) (교재 표 19.9.1). |Q_H| = nRT_H ln(V_b/V_a), |Q_L| = nRT_L ln(V_c/V_d).
export const CV = 1.5 * R, GAMMA = 5 / 3;
export function carnot({ n, Va, Vb, TH, TL }) {
  const r = (TH / TL) ** (1 / (GAMMA - 1)), Vc = Vb * r, Vd = Va * r;
  const QH = n * R * TH * Math.log(Vb / Va), QL = n * R * TL * Math.log(Vc / Vd);
  return { n, TH, TL, Va, Vb, Vc, Vd, QH, QL, W: QH - QL, eps: 1 - TL / TH, dS: QH / TH - QL / TL };   // W (20.2.1), ε (20.2.4)
}
// 순환 위 한 상태. leg 0–3은 ab, bc, cd, da이고 u(0–1)는 그 과정에서 부피를 고르게 바꾼 진행 정도다.
// 단열 과정의 온도는 T = T_0 (V_0/V)^(γ−1) (19.9.4). 엔트로피는 a에서 잰 S − S_a = nR ln(V/V_a) + nC_V ln(T/T_H) (20.1.4).
export function cycleAt(C, leg, u) {
  const ends = [[C.Va, C.Vb], [C.Vb, C.Vc], [C.Vc, C.Vd], [C.Vd, C.Va]][leg];
  const V = ends[0] + (ends[1] - ends[0]) * u;
  const T = leg === 0 ? C.TH : leg === 2 ? C.TL : leg === 1 ? C.TH * (C.Vb / V) ** (GAMMA - 1) : C.TL * (C.Vd / V) ** (GAMMA - 1);
  return { V, T, p: C.n * R * T / V, S: C.n * R * Math.log(V / C.Va) + C.n * CV * Math.log(T / C.TH) };
}
