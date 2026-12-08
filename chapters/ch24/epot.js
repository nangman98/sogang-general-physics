// 24장 전기 퍼텐셜 계산(DOM 없음). 길이 m, 전하 C, 퍼텐셜 V, 에너지 J.
export const E_CH = 1.602e-19;    // 기본 전하 e (C)
export const EV = 1.602e-19;      // 1 eV (J) (24.1.14)
export const K = 8.99e9;          // 1/4πε0 (N·m²/C²) (21.1.5)
export const MP = 1.67e-27;       // 양성자 질량 (kg)
export const ME = 9.11e-31;       // 전자 질량 (kg)

// 평행한 두 판 사이 균일한 전기장. 왼쪽 판(x = 0)이 ΔV, 오른쪽 판(x = d)이 0 V. E = ΔV/d는 +x 방향.
export const plateV = (dV, d, x) => dV * (1 - x / d);

// 판 사이에서 멈춰 있다 놓인 입자. q가 양수면 왼쪽 판에서, 음수면 오른쪽 판에서 출발해 맞은편 판까지 간다.
// 돌려주는 값: 걸리는 시간 T, at(t) → { x, v, V, U, K } (U = qV (24.1.3), K = ½mv²).
export function release(q, m, dV, d) {
  const E = dV / d, a = q * E / m, x0 = q > 0 ? 0 : d;
  const T = dV > 0 ? Math.sqrt(2 * d / Math.abs(a)) : Infinity;
  const at = t => {
    const tt = Math.min(Math.max(t, 0), T), x = x0 + a * tt * tt / 2, v = a * tt, V = plateV(dV, d, x);
    return { x, v, V, U: q * V, K: m * v * v / 2 };
  };
  return { T, a, x0, at };
}

// 점전하들 [{ q, x, y }]의 퍼텐셜 (24.3.5, 24.3.6)
export const pointV = (charges, x, y) => charges.reduce((s, c) => s + (c.q ? K * c.q / Math.hypot(x - c.x, y - c.y) : 0), 0);
// 점전하들의 전기장 [Ex, Ey]
export function pointE(charges, x, y) {
  let ex = 0, ey = 0;
  for (const c of charges) { const dx = x - c.x, dy = y - c.y, r = Math.hypot(dx, dy), f = K * c.q / (r * r * r); ex += f * dx; ey += f * dy; }
  return [ex, ey];
}

// 경로 path = [[x, y], …]를 따라 전기장 Efn(x, y)가 전하 q0에 한 일 W = q0 ∫E·ds. 선분마다 n등분 가운데점 규칙.
export function pathWork(q0, path, Efn, n = 16) {
  let w = 0;
  for (let i = 1; i < path.length; i++) {
    const [x0, y0] = path[i - 1], [x1, y1] = path[i], dx = (x1 - x0) / n, dy = (y1 - y0) / n;
    for (let j = 0; j < n; j++) { const [ex, ey] = Efn(x0 + (j + 0.5) * dx, y0 + (j + 0.5) * dy); w += ex * dx + ey * dy; }
  }
  return q0 * w;
}

// 두 입자 계의 퍼텐셜 에너지 (24.7.4)와 여러 입자 계(모든 짝의 합)
export const pairU = (q1, q2, r) => K * q1 * q2 / r;
export function systemU(charges) {
  const pairs = [];
  for (let i = 0; i < charges.length; i++) for (let j = i + 1; j < charges.length; j++) {
    const a = charges[i], b = charges[j];
    pairs.push({ i, j, r: Math.hypot(a.x - b.x, a.y - b.y), U: pairU(a.q, b.q, Math.hypot(a.x - b.x, a.y - b.y)) });
  }
  return { pairs, U: pairs.reduce((s, p) => s + p.U, 0) };
}

// 판 사이 xs (0 ≤ xs ≤ d)에서 멈춰 있다 놓인 입자. 힘 qE 방향으로 가속되어 판의 구멍을 지난다(q > 0이면 x = d, 0 V 판으로,
// q < 0이면 x = 0, ΔV 판으로). 판 밖에는 전기장이 없어 그 뒤로는 같은 속력이다. 돌려주는 값: 가속도 a, 닿는 판 xEnd,
// 걸리는 시간 T, 닿을 때 속력 v, 운동 에너지 K = ½mv², 거쳐 간 퍼텐셜 차 dVc = V(xEnd) − V(xs), at(t) → { x, v }.
export function crossing(q, m, dV, d, xs) {
  const a = q * (dV / d) / m, xEnd = a > 0 ? d : a < 0 ? 0 : xs, s = Math.abs(xEnd - xs);
  const T = a !== 0 ? Math.sqrt(2 * s / Math.abs(a)) : Infinity, v = a !== 0 ? Math.abs(a) * T : 0;
  const at = t => {
    if (!(a !== 0)) return { x: xs, v: 0 };
    if (t <= T) return { x: xs + a * t * t / 2, v: a * t };
    return { x: xEnd + Math.sign(a) * v * (t - T), v: Math.sign(a) * v };
  };
  return { a, xEnd, T, v, K: m * v * v / 2, dVc: plateV(dV, d, xEnd) - plateV(dV, d, xs), at };
}

// 손이 전하 q를 경로 path(m)를 따라 천천히(가속 없이)옮길 때 한 일 W_app = −(전기장이 한 일) (24.1.10에서 ΔK = 0).
// 선분이 길면 0.5 mm마다 나눠 적분한다.
export function handWork(q, path, others) {
  const Ef = (x, y) => pointE(others, x, y);
  let w = 0;
  for (let i = 1; i < path.length; i++) {
    const L = Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]);
    w -= pathWork(q, [path[i - 1], path[i]], Ef, Math.max(16, Math.ceil(L / 5e-4)));
  }
  return w;
}
// 무한히 먼 곳(1 km 밖)에서 [x, y]까지 곧게 데려올 때 손이 한 일. 들어오는 방향은 16방향 가운데 다른 전하에서 가장 멀리 지나는 쪽이고
// 점 간격을 로그로 잡는다.
export function fromFar(q, others, [x, y]) {
  let best = 0, bs = -1;
  for (let k = 0; k < 16; k++) {
    const a = k * Math.PI / 8, ux = Math.cos(a), uy = Math.sin(a);
    const sc = Math.min(Infinity, ...others.map(o => { const t = Math.max(0, (o.x - x) * ux + (o.y - y) * uy); return Math.hypot(x + t * ux - o.x, y + t * uy - o.y); }));
    if (sc > bs + 1e-12) { bs = sc; best = a; }
  }
  const ux = Math.cos(best), uy = Math.sin(best), path = [];
  for (let e = 3; e >= -4; e -= 0.05) path.push([x + ux * 10 ** e, y + uy * 10 ** e]);
  path.push([x, y]);
  return handWork(q, path, others);
}
// 서로 쿨롱 힘만 받는 입자들 ps = [{ q, m, x, y, vx, vy }]를 dt만큼 속도 베를레로 움직인다.
function accel(ps) {
  return ps.map((a, i) => {
    let ax = 0, ay = 0;
    ps.forEach((b, j) => { if (i === j) return; const dx = a.x - b.x, dy = a.y - b.y, r = Math.hypot(dx, dy), f = K * a.q * b.q / (r * r * r) / a.m; ax += f * dx; ay += f * dy; });
    return [ax, ay];
  });
}
export function stepCharges(ps, dt) {
  const a0 = accel(ps);
  ps.forEach((p, i) => { p.vx += a0[i][0] * dt / 2; p.vy += a0[i][1] * dt / 2; p.x += p.vx * dt; p.y += p.vy * dt; });
  const a1 = accel(ps);
  ps.forEach((p, i) => { p.vx += a1[i][0] * dt / 2; p.vy += a1[i][1] * dt / 2; });
}
export const kinetic = ps => ps.reduce((s, p) => s + p.m * (p.vx * p.vx + p.vy * p.vy) / 2, 0);
