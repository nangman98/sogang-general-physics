// 7장 시뮬레이션 계산. 교재 식 7.1.1 (운동에너지), 7.2.5·7.2.8 (일정한 힘의 일, 일-운동에너지 정리), 7.4.2·7.4.4·7.4.6 (용수철 힘과 그 일).
// DOM 없이 돌아가서 energy.test.js에서 시험한다.
export const kinetic = (m, v) => m * v * v / 2;                        // (7.1.1) K = ½mv²
export const work = (F, d, phi) => F * d * Math.cos(phi);               // (7.2.5) W = Fd cos φ

// 마찰 없는 철사를 따라 +x 쪽으로 움직이는 구슬. 힘의 철사 방향 성분이 만드는 가속도 ax가 일정한 동안 dt만큼 진행한다.
// 구슬이 멈추거나(v = 0) 철사 끝 x = L에 닿으면 그 시각에서 끊는다. 돌려주는 값은 { x, v, h(쓴 시간), end(멈춤이나 끝) }.
export function bead(x, v, ax, dt, L) {
  let h = dt, end = false;
  if (ax < 0 && v > 0 && -v / ax <= h) { h = -v / ax; end = true; }   // 감속해 멈추는 시각
  const D = v * v + 2 * ax * (L - x);                                   // x + v t + ax t²/2 = L
  const tL = Math.abs(ax) < 1e-12 ? (v > 0 ? (L - x) / v : Infinity) : D >= 0 ? (-v + Math.sqrt(D)) / ax : Infinity;
  if (tL >= 0 && tL <= h) { h = tL; end = true; }
  const nx = h === tL ? L : x + v * h + ax * h * h / 2, nv = Math.max(0, v + ax * h);
  return { x: nx, v: end && h !== tL ? 0 : nv, h, end };
}

export const springForce = (k, x) => -k * x;                                   // (7.4.2) F_x = −kx
export const springWork = (k, xi, xf) => k * xi * xi / 2 - k * xf * xf / 2;    // (7.4.6) W_s = ½kx_i² − ½kx_f²
// 블록이 x1에서 x2로 곧게 갈 때 용수철 힘이 한 일. 힘이 x에 1차라 두 끝 힘의 평균 × 변위가 적분(7.4.4)과 같은 정확한 값이다.
export const springPiece = (k, x1, x2) => -k * (x1 + x2) / 2 * (x2 - x1);

// 꺾이는 점 목록 pts를 한 토막에 leg초씩 일정한 속력으로 지나는 경로. 시각 t의 자리.
export function along(pts, leg, t) {
  const n = pts.length - 1, s = Math.max(0, Math.min(n, t / leg)), i = Math.min(n - 1, Math.floor(s));
  return pts[i] + (pts[i + 1] - pts[i]) * (s - i);
}
// 같은 경로를 t0에서 t1까지 지날 때 거치는 자리들(사이에 낀 꺾이는 점과 끝 자리). 일을 꺾이는 점마다 나눠 더하는 데 쓴다.
export function stops(pts, leg, t0, t1) {
  const out = [];
  for (let c = Math.floor(t0 / leg + 1e-9) + 1; c * leg < t1 - 1e-12 && c < pts.length; c++) out.push(pts[c]);
  out.push(along(pts, leg, t1));
  return out;
}
