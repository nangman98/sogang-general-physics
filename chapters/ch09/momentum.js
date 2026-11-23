// 9장 시뮬레이션 계산. 교재 식 9.3.1 (p = mv), 9.4.3–9.4.4 (J = ∫F dt = Δp), 9.4.8 (J = F_avg Δt),
// 9.6.2 (m1v1i + m2v2i = m1v1f + m2v2f), 9.6.4 (완전 비탄성), 9.7.6–9.7.7 (탄성, 정지한 표적), 9.8.1–9.8.5 (2차원 충돌).

// 벽에 부딪히는 공. 충돌하는 동안 벽이 공에 주는 힘은 반 사인 꼴 F(τ) = (πJ / 2Δt) sin(πτ/Δt) (0 ≤ τ ≤ Δt)이다.
// 넓이가 J인 종 모양 곡선이면 어떤 꼴이든 Δp는 같다. 이 꼴은 적분이 정확한 식으로 나와서 골랐다.
export const peakForce = (J, dt) => Math.PI * J / (2 * dt);
export const avgForce = (J, dt) => J / dt;                                   // (9.4.8)
export const pulse = (tau, J, dt) => (tau <= 0 || tau >= dt ? 0 : peakForce(J, dt) * Math.sin(Math.PI * tau / dt));
export const impulseTo = (tau, J, dt) => (tau <= 0 ? 0 : tau >= dt ? J : J * (1 - Math.cos(Math.PI * tau / dt)) / 2);
// 반지름 R인 공이 처음 속도 vi(< 0, 왼쪽으로)로 x = 0의 벽을 향해 가다가 시각 tc에 벽에 닿고, Δt 동안 힘을 받아 나중 속도 vf로 되나온다.
// x는 공 중심의 위치다. 힘을 받는 동안의 위치는 v(τ) = vi + J(τ)/m를 정확히 적분한 식이다.
export function ball({ m, vi, vf, dt, tc, R }, t) {
  const J = m * (vf - vi), tau = t - tc;
  if (tau <= 0) return { x: R + vi * tau, v: vi, F: 0, J: 0 };
  if (tau < dt) {
    const x = R + vi * tau + J / m * (tau / 2 - dt / (2 * Math.PI) * Math.sin(Math.PI * tau / dt));
    return { x, v: vi + impulseTo(tau, J, dt) / m, F: pulse(tau, J, dt), J: impulseTo(tau, J, dt) };
  }
  return { x: R + dt * (vi + vf) / 2 + vf * (tau - dt), v: vf, F: 0, J };
}

// 1차원 충돌의 나중 속도. 탄성 충돌은 (9.7.6, 9.7.7)을 움직이는 표적까지 넓힌 꼴, 완전 비탄성 충돌은 두 물체가 함께 V로 간다(9.6.3).
export function elastic1D(m1, m2, v1i, v2i = 0) {
  const M = m1 + m2;
  return [((m1 - m2) * v1i + 2 * m2 * v2i) / M, (2 * m1 * v1i + (m2 - m1) * v2i) / M];
}
export function inelastic1D(m1, m2, v1i, v2i = 0) {
  const V = (m1 * v1i + m2 * v2i) / (m1 + m2);
  return [V, V];
}
// 같은 속도로 움직이는 두 수레가 맞닿기까지 걸리는 시간. 사이 간격 gap(m), 속도 v1 > v2일 때만 닿는다.
export const meetTime = (gap, v1, v2) => (v1 - v2 > 1e-12 ? Math.max(0, gap / (v1 - v2)) : Infinity);

// 2차원 탄성 충돌(교재 그림 9.8.1). 물체 1이 x축을 따라 v1i로 와서 정지한 물체 2에 비스듬히 부딪힌다.
// 매끄러운 두 원판이 맞닿은 점에서 주고받는 힘은 두 중심을 잇는 선을 따른다. 그래서 물체 2는 그 선 방향(x축과 각 θ2)으로 간다.
// 운동량(9.8.3, 9.8.4)과 운동에너지(9.8.5)를 함께 풀면 v2f = 2 m1 v1i cos θ2 / (m1 + m2)이고, 물체 1의 나중 속도는 운동량 보존에서 나온다.
// th2는 위쪽(+y)이 +이다. 결과의 th1은 아래쪽으로 잰 각이다(교재 식 9.8.4의 부호).
export function glancing(m1, m2, v1i, th2) {
  const c = Math.cos(th2), s = Math.sin(th2), v2f = 2 * m1 * v1i * c / (m1 + m2);
  const p2 = [m2 * v2f * c, m2 * v2f * s], p1 = [m1 * v1i - p2[0], -p2[1]];
  const v1 = [p1[0] / m1, p1[1] / m1];
  return { v1: v1, v2: [v2f * c, v2f * s], v1f: Math.hypot(...v1), v2f, th1: Math.atan2(-v1[1], v1[0]) };
}
