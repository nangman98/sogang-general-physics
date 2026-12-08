// 22장 시뮬레이션 계산. 교재 식 21.1.6 (ε0), 22.2.2–22.2.3 (점전하의 전기장, 중첩), 22.3.1·22.3.5 (쌍극자의 전기장),
// 22.6.1 (F = qE), 22.7.2·22.7.7 (쌍극자의 토크와 퍼텐셜 에너지). 단위는 SI(C, m, N/C, kg, s, J)다.
export const EPS0 = 8.85e-12;              // C²/N·m², (21.1.6)
export const K = 1 / (4 * Math.PI * EPS0); // 1/4πε0 ≈ 8.99×10⁹ N·m²/C²

// (22.2.2) E = |q| / (4πε0 r²)
export const pointE = (q, r) => K * Math.abs(q) / (r * r);

// (22.2.3) 점 [x, y]의 알짜 전기장 벡터. charges = [{ p: [x, y], q }]
export function fieldAt([x, y], charges) {
  let ex = 0, ey = 0;
  for (const c of charges) {
    const dx = x - c.p[0], dy = y - c.p[1], r2 = dx * dx + dy * dy, r = Math.sqrt(r2), s = K * c.q / (r2 * r);
    ex += s * dx; ey += s * dy;
  }
  return [ex, ey];
}

// 쌍극자 축 위, 중심에서 z(> d/2)인 점 P. +q가 P 쪽에 있다(교재 그림 22.3.2).
// E(+)는 +q에서 멀어지는 쪽(+z), E(−)는 −q를 향하는 쪽(−z). (22.3.1) E = E(+) − E(−)
export function dipoleAxis(q, d, z) {
  const Ep = K * q / (z - d / 2) ** 2, Em = K * q / (z + d / 2) ** 2;
  return { Ep, Em, E: Ep - Em };
}
// (22.3.5) z ≫ d일 때 E = p / (2πε0 z³), p = qd
export const dipoleFar = (p, z) => p / (2 * Math.PI * EPS0 * z ** 3);

// 잉크젯 방울. 두 판 사이 전기장은 아래(−y) 방향이고 크기 E. (22.6.1) F = qE에서 F_y = −qE.
// 판에 들어올 때 속도는 +x 방향 vx. 판 길이 L을 지나는 시간 t = L/vx, 판 끝의 휨 y = a_y t²/2.
export function inkjet(q, E, m, L, vx) {
  const Fy = -q * E, ay = Fy / m, t = L / vx;
  return { Fy, ay, t, y: ay * t * t / 2 };
}
// 판 사이(x = 0부터)에서 시각 t의 방울 자리. 판 끝을 지나면 판 끝의 속도로 곧게 간다.
export function inkjetAt(ay, L, vx, t) {
  const tL = L / vx;
  if (t <= tL) return [vx * t, ay * t * t / 2];
  return [vx * t, ay * tL * tL / 2 + ay * tL * (t - tL)];
}

// (22.7.2) τ = pE sinθ, (22.7.7) U = −pE cosθ. θ는 라디안
export const torque = (p, E, th) => p * E * Math.sin(th);
export const energyU = (p, E, th) => -p * E * Math.cos(th);

// 강체 쌍극자의 회전 I θ'' = −pE sinθ를 RK4로 dt만큼 진행한다. w2 = pE/I. [θ, ω] → [θ, ω]
export function swingStep([th, om], w2, dt) {
  const f = (a, b) => [b, -w2 * Math.sin(a)];
  const k1 = f(th, om), k2 = f(th + k1[0] * dt / 2, om + k1[1] * dt / 2), k3 = f(th + k2[0] * dt / 2, om + k2[1] * dt / 2), k4 = f(th + k3[0] * dt, om + k3[1] * dt);
  return [th + dt / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), om + dt / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
}

// 전기력선 한 가닥. 시작점에서 dir(+1 전기장 방향, −1 반대 방향)으로 ds씩 따라간다.
// 전하 가까이(stopR 안) 닿거나 box 밖으로 나가거나 n걸음을 넘으면 멈춘다. 끝난 까닭(end: 'charge' | 'out' | 'long')과 닿은 전하 번호를 돌려준다.
export function traceLine(start, charges, { dir = 1, ds, stopR, box, n = 4000 }) {
  const pts = [start];
  let [x, y] = start;
  for (let i = 0; i < n; i++) {
    const step = (px, py) => { const [ex, ey] = fieldAt([px, py], charges), m = Math.hypot(ex, ey) || 1; return [dir * ex / m, dir * ey / m]; };
    const a = step(x, y), b = step(x + a[0] * ds / 2, y + a[1] * ds / 2);
    x += b[0] * ds; y += b[1] * ds;
    pts.push([x, y]);
    const hit = charges.findIndex(c => Math.hypot(x - c.p[0], y - c.p[1]) < stopR);
    if (hit >= 0 && i > 2) return { pts, end: 'charge', hit };
    if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return { pts, end: 'out', hit: -1 };
  }
  return { pts, end: 'long', hit: -1 };
}

// 쌍극자(+q는 (d/2, 0), −q는 (−d/2, 0), 교재 그림 22.3.2처럼 p는 −q에서 +q 쪽)가 점 [x, y]에 만드는 전기장.
// 각 전하의 전기장 Ep, Em과 합 E(22.2.3)를 벡터로 돌려준다.
export function dipoleAt([x, y], q, d) {
  const Ep = fieldAt([x, y], [{ p: [d / 2, 0], q }]), Em = fieldAt([x, y], [{ p: [-d / 2, 0], q: -q }]);
  return { Ep, Em, E: [Ep[0] + Em[0], Ep[1] + Em[1]] };
}
// 쌍극자 축 위(y = 0)이고 두 전하 바깥(|x| > d/2)인 점이면 중심에서의 거리 z = |x|, 아니면 null
export const axisZ = ([x, y], d) => (Math.abs(y) < 1e-12 && Math.abs(x) > d / 2 + 1e-12 ? Math.abs(x) : null);
// 로그-로그 그래프에서 두 점 (z1, E1), (z2, E2)를 잇는 선의 기울기 ln(E2/E1)/ln(z2/z1). E ∝ zⁿ이면 n
export const logSlope = ([z1, E1], [z2, E2]) => Math.log(E2 / E1) / Math.log(z2 / z1);

// 잉크젯 방울 한 개를 F = qE (22.6.1)로 한 걸음씩 날린다(2026-12-08). 판 앞(x = 0)에서 속도 (vx, 0)로 들어가고
// 판 사이(0 ≤ x ≤ L)에서는 a_y = −qE/m(전기장은 −y 방향), 판 밖에서는 힘이 없다. 걸음 dt 안에서는 가속도가 일정해서
// y += vy dt + a dt²/2, vy += a dt가 그 걸음에서 정확하다. 판 끝 x = L과 종이 x = D에서는 걸음을 잘라 맞춘다.
// |y|가 판 간격 gap에 이르면 그 걸음 안에서 닿은 시각을 다시 풀어 멈춘다.
// { pts: [[t, x, y]], end: 'paper' | 'plate', x, y, t } (s, m)
export function flyDrop(q, E, m, vx, L, D, gap, dt = 2e-7) {
  const a = -q * E / m, tL = L / vx, tD = D / vx, pts = [[0, 0, 0]];
  let t = 0, y = 0, vy = 0;
  while (t < tD - 1e-15) {
    const inside = t < tL - 1e-15, acc = inside ? a : 0, h = Math.min(dt, (inside ? tL : tD) - t);
    const y1 = y + vy * h + acc * h * h / 2;
    if (inside && Math.abs(y1) >= gap) {   // 이 걸음 안에서 |y| = gap 이 되는 시각 s (0 < s ≤ h)
      const g = Math.sign(y1) * gap, A = acc / 2, B = vy, C = y - g;
      const s = Math.abs(A) > 1e-30 ? (-B + Math.sign(A * Math.sign(y1)) * Math.sqrt(Math.max(0, B * B - 4 * A * C))) / (2 * A) : -C / B;
      const ss = Number.isFinite(s) && s > 0 && s <= h * (1 + 1e-9) ? s : h;
      t += ss; y = g;
      pts.push([t, vx * t, y]);
      return { pts, end: 'plate', x: vx * t, y, t };
    }
    y = y1; vy += acc * h; t += h;
    pts.push([t, vx * t, y]);
  }
  return { pts, end: 'paper', x: D, y, t };
}
// 교재 식으로 쓴 종이 위 휨(기준선). 판 끝 휨 a t_L²/2와 판을 나온 뒤 곧게 간 거리를 더하면 y_P = (−qE/m)(L/vx²)(D − L/2)
export const paperY = (qm, E, L, D, vx) => -qm * E * L * (D - L / 2) / (vx * vx);

// 강체 쌍극자(전하 ±q = ±p/d, 간격 d, p가 +x축에서 반시계로 φ)가 +x 방향 균일한 전기장 E에서 받는 토크의 z 성분(반시계 +).
// 두 전하가 받는 힘 F = ±qE (22.6.1)에 회전축(중심)에서 전하까지의 위치 벡터를 외적해 더한다. 결과는 −pE sin φ와 같다.
export function dipoleTorque(p, E, phi, d) {
  const q = p / d, rx = d / 2 * Math.cos(phi), ry = d / 2 * Math.sin(phi);
  const cross = (ax, ay, bx, by) => ax * by - ay * bx;
  return cross(rx, ry, q * E, 0) + cross(-rx, -ry, -q * E, 0);
}
