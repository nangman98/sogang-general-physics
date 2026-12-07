// 37장 시뮬레이션 계산(DOM 없음). 교재 식 37.1.3, 37.1.4, 37.1.8, 37.1.9 (시간 팽창), 37.2.1 (길이 수축),
// 37.6.2, 37.6.9, 37.6.12, 37.6.13, 37.6.16 (운동량과 에너지).
export const C = 299792458;                                      // m/s (37.1.1)
export const gamma = beta => 1 / Math.sqrt(1 - beta * beta);      // (37.1.8) γ = 1/√(1 − β²)
export const properTime = D => 2 * D / C;                         // (37.1.3) Δt0 = 2D/c, 기차 안 빛 시계 한 번 왕복
export const dilate = (dt0, beta) => gamma(beta) * dt0;           // (37.1.9) Δt = γ Δt0
// 역에서 본 빛 시계 한 번 왕복. 광원이 vΔt만큼 가는 동안 빛은 반쪽 경로 L을 두 번 간다 (37.1.4, 그림 37.1.5).
export function lightClock(D, beta) {
  const dt0 = properTime(D), dt = dilate(dt0, beta), shift = beta * C * dt;
  return { dt0, dt, shift, L: Math.hypot(D, shift / 2) };
}
export const contract = (L0, beta) => L0 * Math.sqrt(1 - beta * beta);   // (37.2.1) L = L0 √(1 − β²) = L0/γ
// 길이 L0인 우주선의 앞 B와 뒤 C가 점 A를 지나는 시간 간격. 관찰자 기준틀에서는 수축된 길이를 속력 v로 지나므로 L/v (A의 고유 시간),
// 우주선 기준틀에서는 A가 고유 길이 L0를 지나므로 L0/v (37.2.2, 37.2.3).
export function passTimes(L0, beta) {
  const v = beta * C;
  return { observer: contract(L0, beta) / v, ship: L0 / v };
}
// 질량 에너지 mc²(어떤 에너지 단위든)인 입자. 운동 에너지 K = mc²(γ − 1) (37.6.13)에서 속력을 거꾸로 구한다.
export const kinetic = (mc2, beta) => mc2 * (gamma(beta) - 1);            // (37.6.13)
export const classicalK = (mc2, beta) => 0.5 * mc2 * beta * beta;          // (37.6.12) K = ½mv² = ½mc²β²
export function fromK(K, mc2) {
  const g = 1 + K / mc2, beta = Math.sqrt(1 - 1 / (g * g));
  return { gamma: g, beta, E: g * mc2, pc: g * mc2 * beta };              // (37.6.9) E = γmc², (37.6.2) p = γmv 를 pc로
}
// 교재 표 37.6.1의 질량 에너지(MeV)
export const PARTICLES = { electron: { name: '전자', mc2: 0.511 }, proton: { name: '양성자', mc2: 938 } };
