// 13장 시뮬레이션 계산. 교재 13.5 (탈출 속력 13.5.8), 13.6 (케플러 법칙 13.6.1–13.6.5), 표 13.5.1 (지구의 질량과 반지름).
// 지구 중심을 원점, 발사대를 (0, R)에 두고 위성의 운동을 GM/r² 끌림만으로 적분한다(지구는 움직이지 않는다, M ≫ m).
// 적분은 4차 symplectic(Yoshida) 방법이고 고정 시간 간격이다. 에너지와 각운동량이 거의 보존되는지 gravity.test.js에서 확인한다.
export const G = 6.67e-11;          // N·m²/kg² (13.1.2)
export const M_EARTH = 5.98e24;     // kg, 표 13.5.1
export const R_EARTH = 6.37e6;      // m, 표 13.5.1
export const GM = G * M_EARTH;

export const escapeSpeed = (gm, R) => Math.sqrt(2 * gm / R);                  // (13.5.8) v = √(2GM/R)
export const period = (gm, a) => 2 * Math.PI * Math.sqrt(a ** 3 / gm);         // (13.6.5) T² = (4π²/GM) a³

// 위치와 속도에서 궤도의 모양. E는 단위 질량당 역학적 에너지, h는 단위 질량당 각운동량(z 성분, 시계 방향이면 음수).
// 묶인 궤도(E < 0)이면 긴반지름 a, 이심률 e, 근점 거리 rp = a(1 − e), 원점 거리 ra = a(1 + e), 빈 초점 F′과 타원 중심의 위치를 준다.
export function elements(gm, x, y, vx, vy) {
  const r = Math.hypot(x, y), v2 = vx * vx + vy * vy, rv = x * vx + y * vy;
  const E = v2 / 2 - gm / r, h = x * vy - y * vx;
  const ex = ((v2 - gm / r) * x - rv * vx) / gm, ey = ((v2 - gm / r) * y - rv * vy) / gm, e = Math.hypot(ex, ey);
  const out = { E, h, e, bound: E < 0 };
  if (E < 0) {
    const a = -gm / (2 * E);
    // 이심률 벡터는 원점(초점 F)에서 근점 쪽을 향한다. 타원 중심은 그 반대쪽으로 ea, 빈 초점은 2ea 떨어져 있다.
    const ux = e > 1e-12 ? ex / e : 1, uy = e > 1e-12 ? ey / e : 0;
    Object.assign(out, { a, rp: a * (1 - e), ra: a * (1 + e), ux, uy, cx: -ux * e * a, cy: -uy * e * a, fx: -2 * ux * e * a, fy: -2 * uy * e * a, b: a * Math.sqrt(Math.max(0, 1 - e * e)) });
  }
  return out;
}

// Yoshida 4차 symplectic 한 걸음. s = [x, y, vx, vy]를 제자리에서 바꾼다.
const W1 = 1 / (2 - 2 ** (1 / 3)), W0 = -(2 ** (1 / 3)) / (2 - 2 ** (1 / 3));
const C = [W1 / 2, (W0 + W1) / 2, (W0 + W1) / 2, W1 / 2], D = [W1, W0, W1];
export function step(s, dt, gm) {
  for (let i = 0; i < 4; i++) {
    s[0] += C[i] * s[2] * dt; s[1] += C[i] * s[3] * dt;
    if (i < 3) {
      const r2 = s[0] * s[0] + s[1] * s[1], k = -gm / (r2 * Math.sqrt(r2)) * D[i] * dt;
      s[2] += k * s[0]; s[3] += k * s[1];
    }
  }
  return s;
}

// 지표의 발사대 (0, R)에서 처음 속력 v0, 지평선 위 발사각 th(°, 0이면 +x 쪽 수평, 90이면 곧장 위)로 쏜 위성의 궤적.
// tMax(s)까지 또는 지표에 다시 닿을 때(crash)까지 dt 간격으로 적분하고, 약 nOut개의 점을 남긴다.
// 점마다 시각 t, 위치 x, y, 속도 vx, vy와 출발 뒤 위성과 지구 중심을 잇는 선이 쓸고 간 넓이 A(삼각형 넓이를 더함)를 담는다.
// rStop을 주면 중심에서 그만큼 멀어졌을 때 멈춘다.
export function launch(gm, R, v0, th, { tMax, dt = 2, nOut = 3000, rStop = Infinity }) {
  const c = Math.cos(th * Math.PI / 180), sn = Math.sin(th * Math.PI / 180);
  const s = [0, R, v0 * c, v0 * sn];
  const n = Math.max(1, Math.ceil(tMax / dt)), every = Math.max(1, Math.round(n / nOut));
  const T = [0], X = [0], Y = [R], VX = [s[2]], VY = [s[3]], A = [0];
  let t = 0, area = 0, end = 'time', tHit = null;
  for (let i = 1; i <= n; i++) {
    const x0 = s[0], y0 = s[1];
    step(s, dt, gm); t = i * dt;
    let r = Math.hypot(s[0], s[1]);
    if (r < R * (1 - 1e-7)) {
      // 이번 걸음 안에서 지표(r = R)를 지난 곳을 직선으로 이어 찾는다.
      const r0 = Math.hypot(x0, y0), f = r0 > R ? (r0 - R) / (r0 - r) : 0;
      s[0] = x0 + f * (s[0] - x0); s[1] = y0 + f * (s[1] - y0); t = (i - 1 + f) * dt; r = R;
      area += Math.abs(x0 * s[1] - y0 * s[0]) / 2;
      end = 'crash'; tHit = t;
      T.push(t); X.push(s[0]); Y.push(s[1]); VX.push(s[2]); VY.push(s[3]); A.push(area);
      break;
    }
    area += Math.abs(x0 * s[1] - y0 * s[0]) / 2;
    if (i % every === 0 || i === n || r > rStop) { T.push(t); X.push(s[0]); Y.push(s[1]); VX.push(s[2]); VY.push(s[3]); A.push(area); }
    if (r > rStop) { end = 'far'; break; }
  }
  return { t: T, x: X, y: Y, vx: VX, vy: VY, A, end, tHit };
}

// 남긴 점 사이 시각 t의 위치와 속도(위치는 속도를 쓴 3차 Hermite 보간). 마지막 점 뒤에는 마지막 점에 머문다.
export function at(path, t) {
  const T = path.t, n = T.length - 1;
  if (t <= 0) return { x: path.x[0], y: path.y[0], vx: path.vx[0], vy: path.vy[0], A: 0, i: 0 };
  if (t >= T[n]) return { x: path.x[n], y: path.y[n], vx: path.vx[n], vy: path.vy[n], A: path.A[n], i: n };
  let lo = 0, hi = n;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (T[m] <= t) lo = m; else hi = m; }
  const h = T[hi] - T[lo], u = (t - T[lo]) / h, u2 = u * u, u3 = u2 * u;
  const h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2;
  const d00 = (6 * u2 - 6 * u) / h, d10 = 3 * u2 - 4 * u + 1, d01 = (-6 * u2 + 6 * u) / h, d11 = 3 * u2 - 2 * u;
  const P = k => h00 * path[k][lo] + h10 * h * path['v' + k][lo] + h01 * path[k][hi] + h11 * h * path['v' + k][hi];
  const V = k => d00 * path[k][lo] + d10 * path['v' + k][lo] + d01 * path[k][hi] + d11 * path['v' + k][hi];
  return { x: P('x'), y: P('y'), vx: V('x'), vy: V('y'), A: path.A[lo] + u * (path.A[hi] - path.A[lo]), i: lo };
}
