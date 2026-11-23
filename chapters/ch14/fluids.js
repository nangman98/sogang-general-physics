// 14장 시뮬레이션 계산. 교재 14.2 (정지 유체 14.2.4), 14.4 (파스칼 원리 14.4.2–14.4.5), 14.5 (아르키메데스 원리 14.5.1–14.5.4),
// 14.6–14.7 (연속 방정식 14.6.2, 베르누이 방정식 14.7.1). 밀도는 교재 표 14.1.1, 대기압은 1 atm = 1.01 × 10⁵ Pa (14.1).
export const G = 9.8;          // m/s²
export const P0 = 1.01e5;      // Pa, 1 atm
export const LIQUIDS = {       // kg/m³, 표 14.1.1
  water: { name: '물', rho: 0.998e3 },
  sea: { name: '바닷물', rho: 1.024e3 },
  mercury: { name: '수은', rho: 13.6e3 },
};

export const pressure = (p0, rho, h, g = G) => p0 + rho * g * h;                 // (14.2.4) p = p0 + ρgh

// 유압 지레. 입력 힘 Fi, 넓이 Ai, Ao(m²), 입력 피스톤이 내려간 거리 di(m).
export function hydraulic(Fi, Ai, Ao, di = 0) {
  const dp = Fi / Ai;                       // (14.4.2) 액체 모든 점의 압력 변화
  const Fo = Fi * Ao / Ai;                  // (14.4.3)
  const dout = di * Ai / Ao;                // (14.4.4) 같은 부피 V = Ai di = Ao do
  return { dp, Fo, dout, V: Ai * di, Wi: Fi * di, Wo: Fo * dout };   // (14.4.5) W = Fi di = Fo do
}

// 줄에 매단 정육면체 블록(한 변 L, 질량 m)을 물에 담근다. 손(줄 윗끝)이 블록 아래면을 처음 수면보다 depth만큼 아래로 내리려 한다.
// 그릇의 바닥 넓이 At가 유한하면 잠긴 부피만큼 수면이 올라간다. 블록이 뜰 수 있으면(밀어낸 물의 무게가 mg에 닿으면) 거기서 멈추고 줄이 느슨해진다.
// 돌려주는 값. 잠긴 깊이 d(m), 수면 상승 rise(m), 밀어낸 물의 질량 mf, 부력 Fb = mf g (14.5.1), 중력 Fg, 줄의 장력(저울 눈금, 겉보기 무게 14.5.4) T, 떴는지 floating.
export function dip(m, L, rho, depth, At = Infinity, g = G) {
  const k = L * L / At;                                         // 잠긴 깊이 1 m당 수면 상승
  let d = Math.min(L, Math.max(0, depth / (1 - k)));            // 줄이 팽팽할 때 d = depth + k d
  const dFloat = m / (rho * L * L);                             // 뜰 때 잠긴 깊이 (14.5.3) m g = ρ L² d g
  const floating = dFloat < L && d >= dFloat;
  if (floating) d = dFloat;
  const mf = rho * L * L * d, Fb = mf * g, Fg = m * g;
  return { d, rise: k * d, mf, Fb, Fg, T: floating ? 0 : Fg - Fb, floating };
}

// 베르누이 관. 입구(1)의 넓이 A1, 속력 v1, 압력 p1, 높이 y1과 어느 단면의 넓이 A, 높이 y.
export const flowSpeed = (A1, v1, A) => A1 * v1 / A;                                                // (14.6.2) A1 v1 = A v
export const bernoulliP = (p1, rho, v1, y1, v, y, g = G) => p1 + 0.5 * rho * (v1 * v1 - v * v) + rho * g * (y1 - y);   // (14.7.1)
export const head = (p, rho, v, y, g = G) => p + 0.5 * rho * v * v + rho * g * y;                    // (14.7.2) 관 어디서나 같다

// 관의 모양. 0 ≤ x ≤ xa는 입구 쪽(넓이 A1, 중심 높이 y1), xb ≤ x ≤ len은 출구 쪽(A2, y2)이고 그 사이는 코사인 꼴로 부드럽게 바뀐다.
export function pipeShape({ len, xa, xb, A1, A2, y1, y2 }) {
  const f = x => (x <= xa ? 0 : x >= xb ? 1 : (1 - Math.cos(Math.PI * (x - xa) / (xb - xa))) / 2);
  const df = x => (x <= xa || x >= xb ? 0 : Math.PI / (2 * (xb - xa)) * Math.sin(Math.PI * (x - xa) / (xb - xa)));
  return { len, xa, xb, A1, A2, y1, y2, A: x => A1 + (A2 - A1) * f(x), y: x => y1 + (y2 - y1) * f(x), slope: x => (y2 - y1) * df(x) };
}
// 중심선을 따라 속력 v(x) = A1 v1 / A(x)로 흐르는 유체 요소의 x 방향 빠르기 dx/dt = v / √(1 + y′²).
export const xRate = (shape, v1, x) => flowSpeed(shape.A1, v1, shape.A(x)) / Math.sqrt(1 + shape.slope(x) ** 2);
// 유체 요소가 x0에서 출발해 x까지 가는 데 걸리는 시간 표. 4차 Runge–Kutta, 간격 dt(s). 관 끝(len)을 지나면 멈춘다.
export function travel(shape, v1, x0 = 0, dt = 2e-3) {
  const T = [0], X = [x0];
  let x = x0, t = 0;
  while (x < shape.len && T.length < 1e6) {
    const k1 = xRate(shape, v1, x), k2 = xRate(shape, v1, x + k1 * dt / 2), k3 = xRate(shape, v1, x + k2 * dt / 2), k4 = xRate(shape, v1, x + k3 * dt);
    x += (k1 + 2 * k2 + 2 * k3 + k4) * dt / 6; t += dt;
    T.push(t); X.push(x);
  }
  return { t: T, x: X };
}
