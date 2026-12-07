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
