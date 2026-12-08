// 29장 전류가 만드는 자기장 계산(DOM 없음). 단위는 SI(m, A, T). 종이 면은 x–y 평면이고 y는 위, 전류 i > 0은 종이 면에서 나오는 쪽(⊙)이다.
// 무한 직선 도선(29.1.4), 평행 도선 사이의 힘(29.2.1, 29.2.3), 앙페르 법칙의 선적분(29.3.1)과 굵은 도선(29.3.4, 29.3.7), 솔레노이드(29.4.3).
// 장면의 자기장선은 벡터 퍼텐셜의 z 성분 A의 등고선이다. 2차원에서 B = (∂A/∂y, −∂A/∂x)이므로 A가 같은 선이 자기장선이고
// A 간격을 일정하게 두면 선 사이 간격이 1/B에 비례한다.

export const MU0 = 4 * Math.PI * 1e-7;   // T·m/A (29.1.2)

// 무한 직선 도선에서 수직 거리 R인 곳의 자기장 크기 (29.1.4)
export const wireB = (i, R) => MU0 * Math.abs(i) / (2 * Math.PI * R);

// 도선들 [{x, y, i}]이 점 (x, y)에 만드는 자기장 [Bx, By]. 나오는 전류 둘레에서 반시계 방향이다.
export function wiresB(wires, x, y) {
  let bx = 0, by = 0;
  for (const w of wires) {
    const dx = x - w.x, dy = y - w.y, r2 = dx * dx + dy * dy, k = MU0 * w.i / (2 * Math.PI * r2);
    bx -= k * dy; by += k * dx;
  }
  return [bx, by];
}
// 같은 도선들의 A. 상수만큼의 차이는 등고선에 상관없다.
export function wiresA(wires, x, y) {
  let a = 0;
  for (const w of wires) a -= MU0 * w.i / (2 * Math.PI) * 0.5 * Math.log((x - w.x) ** 2 + (y - w.y) ** 2);
  return a;
}

// 평행 도선. 도선 a의 전류가 거리 d인 도선 b 자리에 만드는 자기장 B_a (29.2.1)와 도선 b의 길이 L이 받는 힘 F_ba (29.2.3).
// F_ba의 부호는 +가 도선 a 쪽(끌림), −가 반대쪽(밀림)이다.
export const fieldAtB = (ia, d) => MU0 * Math.abs(ia) / (2 * Math.PI * d);
export const forceBA = (ia, ib, L, d) => MU0 * L * ia * ib / (2 * Math.PI * d);

// 닫힌 다각형 고리 [[x, y], …]를 따라 ∮B·ds를 변마다 n칸 중점 합으로 적분한다(꼭짓점 순서가 적분 방향).
export function loopIntegral(poly, wires, n = 400) {
  let s = 0;
  for (let k = 0; k < poly.length; k++) {
    const [x1, y1] = poly[k], [x2, y2] = poly[(k + 1) % poly.length], dx = (x2 - x1) / n, dy = (y2 - y1) / n;
    for (let j = 0; j < n; j++) {
      const [bx, by] = wiresB(wires, x1 + (j + 0.5) * dx, y1 + (j + 0.5) * dy);
      s += bx * dx + by * dy;
    }
  }
  return s;
}
// 점 (x, y)를 고리가 감은 횟수(반시계 +1). 고리가 꼬여도 앙페르 법칙의 부호와 맞는다.
export function winding(poly, x, y) {
  let a = 0;
  for (let k = 0; k < poly.length; k++) {
    const [x1, y1] = poly[k], [x2, y2] = poly[(k + 1) % poly.length];
    a += Math.atan2((x1 - x) * (y2 - y) - (y1 - y) * (x2 - x), (x1 - x) * (x2 - x) + (y1 - y) * (y2 - y));
  }
  return Math.round(a / (2 * Math.PI));
}
// 고리가 둘러싼 알짜 전류 i_enc. 오른손 손가락을 적분 방향으로 감을 때 엄지 쪽(나오는 쪽)이 +다.
export const enclosed = (poly, wires) => wires.reduce((s, w) => s + winding(poly, w.x, w.y) * w.i, 0);
// 점과 선분 사이 거리. 고리가 도선을 자르지 않게 막는 데 쓴다.
export function segDist(px, py, [x1, y1], [x2, y2]) {
  const dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy, u = L2 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / L2)) : 0;
  return Math.hypot(px - x1 - u * dx, py - y1 - u * dy);
}

// 반지름 R인 굵은 도선에 전류 i가 고르게 흐를 때 축에서 r인 곳의 자기장. 밖 (29.3.4), 안 (29.3.7).
export const thickB = (i, R, r) => r >= R ? MU0 * Math.abs(i) / (2 * Math.PI * r) : MU0 * Math.abs(i) * r / (2 * Math.PI * R * R);
// 반지름 r인 원형 고리가 둘러싼 전류
export const thickEnc = (i, R, r) => r >= R ? i : i * r * r / (R * R);
// 반지름 r인 원을 n칸으로 나눠 B·ds를 더한다(굵은 도선의 B는 원에 접한다).
export function circleIntegral(i, R, r, n = 720) {
  let s = 0;
  for (let j = 0; j < n; j++) s += thickB(i, R, r) * (2 * Math.PI * r / n);
  return s;
}

// 이상적인 솔레노이드 안의 자기장 (29.4.3). n은 단위 길이당 감은 수(1/m).
export const solenoidB = (i, n) => MU0 * i * n;
// 단면이 x1…x2, 높이 y0인 전류 판(단위 길이당 전류 K, 나오는 쪽 +)의 A. ∫ln√(u² + h²)du = u ln√(u² + h²) − u + h atan(u/h)를 쓴다.
export function sheetA(K, x1, x2, y0, x, y) {
  const h = y - y0, F = u => {
    const r2 = u * u + h * h;
    return (r2 > 0 ? 0.5 * u * Math.log(r2) : 0) - u + (h ? h * Math.atan(u / h) : 0);
  };
  return -MU0 * K / (2 * Math.PI) * (F(x2 - x) - F(x1 - x));
}
// 길이 len, 지름 D인 솔레노이드 단면(가운데가 원점, 축이 x). 위 줄은 나오는 전류, 아래 줄은 들어가는 전류.
export const solenoidA = (i, n, len, D, x, y) => sheetA(i * n, -len / 2, len / 2, D / 2, x, y) + sheetA(-i * n, -len / 2, len / 2, -D / 2, x, y);

// 원형 고리 하나(반지름 a, 전류 I)가 축에서 ρ, 고리 면에서 축 방향으로 z 떨어진 점에 만드는 자기장 [B_z, B_ρ] (비오–사바르 법칙을 고리 둘레로 적분한 값).
// 완전 타원 적분 K(m), E(m)는 산술 기하 평균으로 구한다. 축 위(ρ = 0)에서는 B_z = μ0Ia²/2(a² + z²)^{3/2}다.
function ellipKE(m) {
  let a = 1, b = Math.sqrt(1 - m), c = Math.sqrt(m), s = c * c / 2, p = 1;
  for (let j = 0; j < 30 && Math.abs(c) > 1e-15; j++) { const an = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = an; p *= 2; s += p * c * c / 2; }
  const K = Math.PI / (2 * a); return [K, K * (1 - s)];
}
export function loopField(a, I, z, rho) {
  rho = Math.abs(rho);
  if (rho < 1e-12 * a) return [MU0 * I * a * a / (2 * (a * a + z * z) ** 1.5), 0];
  const r2 = a * a + rho * rho + z * z, al2 = r2 - 2 * a * rho, be2 = r2 + 2 * a * rho, be = Math.sqrt(be2), m = 1 - al2 / be2, [K, E] = ellipKE(m), C = MU0 * I / Math.PI;
  return [C / (2 * al2 * be) * ((a * a - rho * rho - z * z) * E + al2 * K), C * z / (2 * al2 * be * rho) * (r2 * E - al2 * K)];
}
// 길이 len, 지름 D인 솔레노이드(단위 길이당 n번, 전류 i)를 축 위 x_j = −len/2 + (j + 0.5)/n 자리의 고리 N = round(n·len)개로 보고
// 축을 지나는 면의 점 (x, y)(축이 x, y는 축에서 잰 부호 있는 거리)의 자기장 [B_x, B_y]를 고리마다 더한다(단위 m, A, T).
export function coilField(i, n, len, D, x, y) {
  const N = Math.round(n * len); let Bx = 0, Br = 0;
  for (let j = 0; j < N; j++) { const [bz, br] = loopField(D / 2, i, x - (-len / 2 + (j + 0.5) / n), y); Bx += bz; Br += br; }
  return [Bx, Math.sign(y) * Br];
}
