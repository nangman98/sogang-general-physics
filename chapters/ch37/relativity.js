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

// ── 빛 시계를 실제로 돌려 재기(2026-12-08). 빛은 어느 기준틀에서나 속력 c로 간다는 것만 쓴다.
// 역 기준틀에서 기차(광원과 거울)는 속력 v로 가고, 거울에 닿으려면 빛의 속도는 (v, √(c² − v²))다. 빛을 dt씩 움직여
// 거울(높이 D)에 닿으면 되돌리고 광원 높이로 돌아오는 순간을 직선 보간으로 찾는다. 돌려주는 값은 역 시계로 잰 Δt, 그동안 광원이 간 거리,
// 반쪽 경로 길이 L(빛이 간 길의 절반). beta = 0이면 기차 안 시계의 Δt0다.
export function runClock(D, beta, steps = 4000) {
  const v = beta * C, vy = Math.sqrt(C * C - v * v), dt = 2 * D / C / steps * 1.5;
  let t = 0, x = 0, y = 0, up = 1, path = 0;
  for (let i = 0; i < 100 * steps; i++) {
    const ny = y + up * vy * dt;
    if (up > 0 && ny >= D) { const f = (D - y) / (vy * dt); t += f * dt; x += v * f * dt; path += C * f * dt; y = D; up = -1; continue; }
    if (up < 0 && ny <= 0) { const f = y / (vy * dt); t += f * dt; x += v * f * dt; path += C * f * dt; return { dt: t, shift: x, L: path / 2 }; }
    y = ny; t += dt; x += v * dt; path += C * dt;
  }
  return null;
}
// 길이 L0인 우주선(우주선 기준틀에서 뒤 x′ = 0, 앞 x′ = L0)이 관찰자 기준틀에서 +x로 속력 βc로 간다. 뒤는 t = 0에 x = x0.
// 관찰자 시각 t에 앞의 자리는 로런츠 변환 x = γ(x′ + vt′), t = γ(t′ + vx′/c²)을 x′ = L0에 대해 t′로 풀어 구한다.
export function shipEnds(t, L0, beta, x0 = 0) {
  const v = beta * C, g = gamma(beta), tp = t / g - v * L0 / (C * C);
  return { back: x0 + v * t, front: x0 + g * (L0 + v * tp) };
}
// 관찰자 기준틀의 점 A(x = 0)를 앞, 뒤가 지나는 시각(A의 시계)
export function passA(L0, beta, x0) {
  const v = beta * C, f0 = shipEnds(0, L0, beta, x0).front;
  return { front: -f0 / v, back: -x0 / v };
}

// 가속관 안에서 일정한 힘을 받는 입자를 시간 단계로 움직인다(2026-12-08). 운동량의 정의 p = γmv (37.6.2)와 dp/dt = F만 쓴다.
// 에너지는 MeV, pc도 MeV, 길이는 m. 가속 구간 길이 d에서 해 준 일이 W = Fd가 되게 F = W/d로 둔다. 돌려주는 값은 끝에서의 pc, β.
// 운동 에너지 K = √((pc)² + (mc²)²) − mc²는 시험에서 W와 견준다.
export function accelerate(W, mc2, d = 1, n = 4000) {
  const F = W / d, T = (d / C + Math.sqrt(2 * d * mc2 / (F * C * C))), dt = T / n;
  let pc = 0, x = 0;
  for (let i = 0; i < 10 * n; i++) {
    const b0 = pc / Math.hypot(pc, mc2), pc1 = pc + F * C * dt, b1 = pc1 / Math.hypot(pc1, mc2), dx = 0.5 * (b0 + b1) * C * dt;
    if (x + dx >= d) { const f = (d - x) / dx; pc += f * F * C * dt; break; }
    x += dx; pc = pc1;
  }
  return { pc, beta: pc / Math.hypot(pc, mc2), K: Math.hypot(pc, mc2) - mc2 };
}
export const FLIGHT = 8.40;   // m, 두 검출기 사이(베르토치 실험의 비행 거리)
