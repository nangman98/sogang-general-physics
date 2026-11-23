// 8장 시뮬레이션 계산. 교재 식 8.1.9 (U = mgy), 8.2.1 (E_mec = K + U), 8.2.6 (K_2 + U_2 = K_1 + U_1),
// 8.3.2 (F = −dU/dx), 8.3.4 (K = E_mec − U), 8.4.7 (ΔE_th = f_k d), 8.5.1 (W = ΔE_mec + ΔE_th + ΔE_int).
export const G = 9.8;   // m/s², 교재 2.5

// 완전 타원 적분 K(m) = π / (2 AGM(1, √(1 − m))). m은 매개변수(모듈러스의 제곱)다.
export function ellipK(m) {
  let a = 1, b = Math.sqrt(1 - m);
  for (let i = 0; i < 40 && Math.abs(a - b) > 1e-15 * a; i++) [a, b] = [(a + b) / 2, Math.sqrt(a * b)];
  return Math.PI / (2 * a);
}
// 야코비 타원 함수 sn, cn (매개변수 m). 산술기하평균을 내려간 뒤 진폭 φ를 거슬러 올라와 sn = sin φ, cn = cos φ를 얻는다.
export function jacobi(u, m) {
  if (m < 1e-14) return { sn: Math.sin(u), cn: Math.cos(u) };
  const A = [1], C = [Math.sqrt(m)];
  let b = Math.sqrt(1 - m), n = 0;
  while (Math.abs(C[n]) > 1e-15 && n < 40) { A.push((A[n] + b) / 2); C.push((A[n] - b) / 2); b = Math.sqrt(A[n] * b); n++; }
  let phi = 2 ** n * A[n] * u;
  for (let i = n; i > 0; i--) phi = (phi + Math.asin(C[i] / A[i] * Math.sin(phi))) / 2;
  return { sn: Math.sin(phi), cn: Math.cos(phi) };
}

// 길이 L인 진자를 각 th0(rad)에서 가만히 놓은 뒤 t초가 지난 때의 각 th와 추의 속도 v(원을 따라, th가 느는 쪽이 +).
// 마찰과 공기 저항이 없을 때의 정확한 해다. k = sin(th0/2), ω0 = √(g/L)이면 sin(th/2) = k sn(ω0 t + K, k²), v = 2kω0L cn(…).
// 그래서 K = ½mv² = 2mgLk² cn², U = mgL(1 − cos th) = 2mgLk² sn²이고 둘의 합은 늘 mgL(1 − cos th0)다.
export function pendulum(L, th0, t, g = G) {
  const k = Math.sin(th0 / 2), w = Math.sqrt(g / L), m = k * k;
  const { sn, cn } = jacobi(w * t + ellipK(m), m);
  return { th: 2 * Math.asin(Math.max(-1, Math.min(1, k * sn))), v: 2 * k * w * L * cn };
}
export const period = (L, th0, g = G) => 4 * ellipK(Math.sin(th0 / 2) ** 2) / Math.sqrt(g / L);
// 가장 낮은 곳을 높이 0으로 잡은 추의 높이 y = L(1 − cos th).
export const bobHeight = (L, th) => L * (1 - Math.cos(th));

// 퍼텐셜 에너지 곡선 U(x)(J, x는 m). 극값 점들을 잇고 이웃한 두 극값 사이는 반 주기 코사인으로 잇는다.
// 그래서 극값에서 기울기가 0이고 곡선이 매끈하다. 교재 그림 8.3.1처럼 왼쪽 벽, 우물(0 J), 언덕(3 J), 우물(1 J), 평평한 곳(4 J)이다.
export const CURVE = [[-1, 10], [2, 0], [4, 3], [6, 1], [8, 4]];
export const X_MAX = 10;
function seg(x) {
  const P = CURVE;
  if (x >= P[P.length - 1][0]) return null;
  let i = 0;
  while (i < P.length - 2 && x >= P[i + 1][0]) i++;
  const [x0, u0] = P[i], [x1, u1] = P[i + 1];
  return { x0, u0, x1, u1, s: (x - x0) / (x1 - x0) };
}
export function U(x) {
  const q = seg(x);
  if (!q) return CURVE[CURVE.length - 1][1];
  return q.u0 + (q.u1 - q.u0) * (1 - Math.cos(Math.PI * q.s)) / 2;
}
// (8.3.2) F(x) = −dU/dx. 극값(s = 0, 1)에서는 정확히 0이다.
export function F(x) {
  const q = seg(x);
  if (!q || q.s <= 0 || q.s >= 1) return 0;
  return -(q.u1 - q.u0) * Math.PI / (2 * (q.x1 - q.x0)) * Math.sin(Math.PI * q.s);
}
// U(x) = E인 점(되돌이점 후보)을 0 ≤ x ≤ X_MAX에서 모두 찾는다. 구간마다 U가 한쪽으로만 변하므로 코사인을 거꾸로 풀면 된다.
export function crossings(E) {
  const out = [];
  for (let i = 0; i < CURVE.length - 1; i++) {
    const [x0, u0] = CURVE[i], [x1, u1] = CURVE[i + 1];
    if (u0 === u1 || (E - u0) * (E - u1) > 0) continue;
    const r = (E - u0) / (u1 - u0), x = x0 + (x1 - x0) * Math.acos(1 - 2 * r) / Math.PI;
    if (x >= 0 && x <= X_MAX && !out.some(v => Math.abs(v - x) < 1e-9)) out.push(x);
  }
  return out.sort((a, b) => a - b);
}
// x가 들어 있는 허용 구간 [lo, hi] (U ≤ E). U(x) > E이면 null. 구간 끝은 되돌이점이거나 그림의 끝(0, X_MAX)이다.
// 언덕 꼭대기처럼 곡선이 아래에서 E에 닿기만 하는 점은 벽이 아니므로, 바깥쪽에서 U > E가 되는 점만 끝으로 삼는다.
export function allowed(E, x) {
  if (U(x) > E + 1e-12) return null;
  const c = crossings(E), wall = u => u >= 0 && u <= X_MAX && U(u) > E + 1e-12;
  const lo = [...c].reverse().find(v => v <= x + 1e-12 && wall(v - 1e-4)) ?? 0;
  const hi = c.find(v => v >= x - 1e-12 && wall(v + 1e-4)) ?? X_MAX;
  return [lo, hi];
}
// 질량 m인 입자를 U(x) 안에서 dt만큼 진행한다(4차 룽게–쿠타, 잘게 나눈 걸음). 역학적 에너지가 보존된다(검사는 conserve.test.js).
export function curveStep(x, v, dt, m, h = 1e-3) {
  const n = Math.max(1, Math.ceil(Math.abs(dt) / h)), s = dt / n, a = u => F(u) / m;
  for (let i = 0; i < n; i++) {
    const k1x = v, k1v = a(x);
    const k2x = v + s / 2 * k1v, k2v = a(x + s / 2 * k1x);
    const k3x = v + s / 2 * k2v, k3v = a(x + s / 2 * k2x);
    const k4x = v + s * k3v, k4v = a(x + s * k3x);
    x += s / 6 * (k1x + 2 * k2x + 2 * k3x + k4x);
    v += s / 6 * (k1v + 2 * k2v + 2 * k3v + k4v);
  }
  return [x, v];
}

// 마찰 있는 경사면(각 th)을 따라 내려가는 블록(질량 m). 운동 마찰력 f(크기)는 운동 반대쪽, 바깥 힘 F는 경사면을 따라 아래쪽이 +.
// 블록이 아래로 움직이는 동안 가속도는 일정하다. a = g sin th − f/m + F/m.
export const rampAccel = ({ m, th, f, F }, g = G) => g * Math.sin(th) - f / m + F / m;
// 출발점에서 경사면을 따라 s만큼 내려온 순간의 에너지. 높이는 y0 − s sin th, 속력은 v.
// W = F s (바깥 힘이 한 일), ΔE_th = f s (8.4.7), ΔE_mec = ΔK + ΔU. 셋 사이에 W = ΔE_mec + ΔE_th (8.5.1, ΔE_int = 0)가 성립한다.
export function rampEnergy({ m, th, f, F, y0, v0 }, s, v, g = G) {
  const K = m * v * v / 2, Uy = m * g * (y0 - s * Math.sin(th)), K1 = m * v0 * v0 / 2, U1 = m * g * y0;
  return { K, U: Uy, Eth: f * s, W: F * s, dEmec: K + Uy - K1 - U1, E1: K1 + U1 };
}
// 블록이 길이 D를 다 내려가거나 멈추는(v = 0) 시각. 처음부터 서 있고 가속도가 0 이하이면 0이다.
// 멈춘 뒤에는 그대로 서 있다(F ≥ −mg sin th로 두어 바깥 힘이 블록을 위로 끌어올리지 못한다).
export function rampEnd(p, g = G) {
  const a = rampAccel(p, g), { v0, D } = p;
  if (v0 <= 0 && a <= 0) return 0;
  const disc = v0 * v0 + 2 * a * D;
  const tD = Math.abs(a) < 1e-12 ? D / v0 : disc < 0 ? Infinity : (-v0 + Math.sqrt(disc)) / a;
  return Math.min(tD, a < 0 ? -v0 / a : Infinity);
}
// 시각 t의 위치 s(출발점에서 경사면을 따라 내려온 거리)와 속력 v. 가속도가 일정하므로 정확한 식이다.
export function rampAt(p, t, g = G) {
  const a = rampAccel(p, g), u = Math.min(t, rampEnd(p, g));
  return { s: p.v0 * u + a * u * u / 2, v: p.v0 + a * u };
}
