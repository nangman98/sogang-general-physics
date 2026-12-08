// 30장 유도와 인덕턴스 계산(DOM 없음). 단위는 SI.
// 막대자석과 고리(30.1): 자석을 두 극에 자극 ±g가 모인 것으로 본다(자극 세기 Q = μ0 g). 극 하나가 축 위 높이 z(고리 면 위 +)에 있을 때
// 반지름 a인 고리를 아래 방향으로 지나는 선속은 Q/2 · (1 − z/√(z² + a²))이다(고리에서 본 입체각 몫). N극이 +, S극이 −다.
// 같은 식을 축에서 거리 ρ, 높이 y인 원에 쓰면 Ψ(ρ, y)가 나오고 Ψ가 같은 선이 자기장선이다.
// 끌려 나가는 고리(30.2): 선속 Φ_B = BLx (30.2.2), ℰ = BLv (30.2.3), i = BLv/R (30.2.4), F = B²L²v/R (30.2.7), P = Fv = i²R (30.2.8, 30.2.10).
// RL 회로(30.6): τ_L = L/R (30.6.7), 오름 i = (ℰ/R)(1 − e^(−t/τ_L)) (30.6.6), 내림 i = i0 e^(−t/τ_L) (30.6.10), U_B = Li²/2 (30.7.4).

// 극이 높이 z(m)에 있는 자극 세기 q(T·m², N극 +)가 반지름 a인 고리를 아래로 지나는 선속(Wb)
export const poleFlux = (q, z, a) => q / 2 * (1 - z / Math.hypot(z, a));
// 아래쪽 끝 높이 gap, 길이 len인 막대자석. down = 'N'이면 N극이 아래. 고리를 아래로 지나는 선속.
export function magnetFlux(Q, gap, len, a, down = 'N') {
  const s = down === 'N' ? 1 : -1;
  return s * (poleFlux(Q, gap, a) - poleFlux(Q, gap + len, a));
}
// 자기장선 함수. 축에서 ρ, 높이 y인 점. 자석 몸통 안(두 극 사이 축)에서만 끊긴다.
export function magnetPsi(Q, gap, len, down, rho, y) {
  const s = down === 'N' ? 1 : -1, f = zp => Q / 2 * (1 - (zp - y) / Math.hypot(zp - y, rho));
  return s * (f(gap) - f(gap + len));
}
// 같은 자석이 점 (x, y)(x는 축에서 잰 가로)에 만드는 자기장 방향을 볼 벡터 [Bx, By].
export function magnetB(Q, gap, len, down, x, y) {
  const s = down === 'N' ? 1 : -1;
  let bx = 0, by = 0;
  for (const [zp, q] of [[gap, s], [gap + len, -s]]) {
    const dx = x, dy = y - zp, r3 = Math.hypot(dx, dy) ** 3;
    bx += q * Q / (4 * Math.PI) * dx / r3; by += q * Q / (4 * Math.PI) * dy / r3;
  }
  return [bx, by];
}
// N바퀴 코일의 유도 기전력 (30.1.4, 30.1.5). dPhi는 선속 변화, dt는 걸린 시간.
export const emf = (N, dPhi, dt) => -N * dPhi / dt;

// 폭 L, 길이 D인 고리의 오른쪽 변이 자기장 경계(x = 0)에서 xr만큼 오른쪽에 있을 때. 자기장은 x < 0에 있다.
export function pull({ B, L, v, R, D, xr }) {
  const x = Math.max(0, Math.min(D, D - xr));          // 자기장 안에 남은 길이
  const on = xr > 0 && xr < D;                           // 경계를 지나는 동안
  const E = on ? B * L * v : 0, i = E / R, F = i * L * B;
  return { x, flux: B * L * x, E, i, F, P: F * v, heat: i * i * R, F2: i * x * B };
}
export const pullPower = (B, L, v, R) => B * B * L * L * v * v / R;   // (30.2.8)

// RL 회로
export const tauL = (L, R) => L / R;
export const rise = (E, R, L, t) => E / R * (1 - Math.exp(-t / tauL(L, R)));
export const decay = (i0, R, L, t) => i0 * Math.exp(-t / tauL(L, R));
// 지금 전류 i에서 dt 뒤의 전류. 스위치 a(기전력 연결)이면 ℰ/R로 다가가고 b이면 0으로 다가간다(정확한 지수 꼴).
export function rlStep(i, sw, E, R, L, dt) {
  const target = sw === 'a' ? E / R : 0;
  return target + (i - target) * Math.exp(-dt / tauL(L, R));
}
// 인덕터 양 끝 전위차 L di/dt (스위치 a이면 ℰ − iR, b이면 −iR)
export const vL = (i, sw, E, R) => (sw === 'a' ? E : 0) - i * R;
export const energyB = (L, i) => L * i * i / 2;   // (30.7.4)

// 일정한 힘 F로 끄는 고리(30.2, 2026-12-08). 질량 m, 폭 L, 길이 D, 저항 R. 오른쪽 변이 경계(x = 0)에서 xr만큼 나와 있다.
// 경계를 지나는 동안(0 < xr < D) 고리에 i = BLv/R가 흐르고 자기장 안 변이 받는 힘 iLB = B²L²v/R가 운동을 막는다(30.2.7).
// 그래서 m dv/dt = F − (B²L²/R)v이고 속력은 종단 속력 v = FR/B²L²으로 다가간다. 고리가 다 나오면 막는 힘이 없다.
export const dragCoef = (B, L, R) => B * B * L * L / R;
export const terminalV = (F, B, L, R) => F * R / (B * B * L * L);
// 상태 { xr, v }를 dt만큼 넘긴다. 1 ms 조각마다 선형 미분 방정식의 정확한 해를 쓴다.
export function pullStep(s, { F, m, B, L, R, D }, dt) {
  let { xr, v } = s;
  const k = dragCoef(B, L, R), n = Math.max(1, Math.ceil(dt / 1e-3)), h = dt / n;
  for (let j = 0; j < n; j++) {
    if (xr >= 0 && xr < D) {
      const vt = F / k, e = Math.exp(-k * h / m);
      xr += vt * h + (v - vt) * (m / k) * (1 - e); v = vt + (v - vt) * e;
    } else { xr += v * h + F / m * h * h / 2; v += F / m * h; }
  }
  return { xr, v };
}
