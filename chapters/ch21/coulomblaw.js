// 21장 시뮬레이션 계산. 교재 식 21.1.4 (쿨롱 법칙), 21.1.5 (k), 21.1.7 (중첩).
// 전하는 C, 거리는 m, 힘은 N이다. 위치는 [x, y].
export const K = 8.99e9;   // N·m²/C², (21.1.5) k = 1/4πε0

// (21.1.4) F = k|q1||q2|/r²
export const force = (q1, q2, r) => K * Math.abs(q1) * Math.abs(q2) / (r * r);

// 입자 a(전하 qa, 위치 pa)가 입자 b(전하 qb, 위치 pb)에게서 받는 힘 벡터.
// 부호가 같으면 b에서 곧장 멀어지고 다르면 b를 곧장 향한다.
export function forceOn(pa, qa, pb, qb) {
  const dx = pa[0] - pb[0], dy = pa[1] - pb[1], r = Math.hypot(dx, dy), s = K * qa * qb / (r * r * r);
  return [s * dx, s * dy];
}

// (21.1.7) 입자 1이 받는 알짜 정전기력. others = [{ p, q }]. 각 힘, 합, 크기, 방향 각(+x축에서 반시계, −180° 초과 180° 이하)
export function netForce(p1, q1, others) {
  const parts = others.map(o => forceOn(p1, q1, o.p, o.q));
  const net = parts.reduce((s, f) => [s[0] + f[0], s[1] + f[1]], [0, 0]);
  const mag = Math.hypot(net[0], net[1]);
  return { parts, net, mag, angle: mag ? Math.atan2(net[1], net[0]) * 180 / Math.PI : 0 };
}

// 쿨롱 법칙 시뮬레이션의 측정과 기록. 기록 점 p = { q1, q2 (μC), r (cm) }.
// 왼쪽 구슬 1과 오른쪽 구슬 2 밑의 힘 센서가 읽는 값(+x 성분, N). 두 값은 늘 크기가 같고 부호가 반대다.
export function sensors(q1, q2, r) {
  return [forceOn([0, 0], q1 * 1e-6, [r * 1e-2, 0], q2 * 1e-6)[0], forceOn([r * 1e-2, 0], q2 * 1e-6, [0, 0], q1 * 1e-6)[0]];
}
export const pointF = p => force(p.q1 * 1e-6, p.q2 * 1e-6, p.r * 1e-2);
// 그래프 가로축. r (cm), 1/r² (m⁻²), |q1||q2| (μC²)
export const AXES = {
  r: { max: 50, x: p => p.r },
  inv: { max: 400, x: p => 1 / (p.r * 1e-2) ** 2 },
  qq: { max: 100, x: p => Math.abs(p.q1 * p.q2) },
};
// 가로축이 r나 1/r²이면 |q1||q2|가 같은 점끼리, |q1||q2|이면 r가 같은 점끼리 한 곡선 위에 온다.
export const sameSet = (mode, a, b) => mode === 'qq' ? Math.abs(a.r - b.r) < 1e-9 : Math.abs(Math.abs(a.q1 * a.q2) - Math.abs(b.q1 * b.q2)) < 1e-9;
// 지금 설정 p에서 교재 식 (21.1.4)를 가로축 값 x의 함수로 쓴 기준선 F(x)
export function curve(mode, p) {
  const qq = Math.abs(p.q1 * p.q2) * 1e-12;
  if (mode === 'r') return x => K * qq / (x * 1e-2) ** 2;
  if (mode === 'inv') return x => K * qq * x;
  return x => K * x * 1e-12 / (p.r * 1e-2) ** 2;
}
// 원점을 지나는 직선 y = a x 를 최소제곱으로 맞춘 기울기 a = Σxy/Σx². 점이 없으면 null
export function slopeThroughOrigin(pts) {
  let sxy = 0, sxx = 0;
  for (const [x, y] of pts) { sxy += x * y; sxx += x * x; }
  return sxx > 0 ? sxy / sxx : null;
}

// 알짜 정전기력 시뮬레이션의 기준선. 입자 1(전하 q1)을 가로줄 y = y 위 x에 두었을 때 |F1,net| (21.1.7).
// others = [{ p: [x, y] (m), q (C) }]. 다른 입자 자리에서는 NaN
export function netOnLine(x, y, q1, others) {
  if (others.some(o => o.q && Math.hypot(o.p[0] - x, o.p[1] - y) < 1e-9)) return NaN;
  return netForce([x, y], q1, others).mag;
}
// 가로줄 y 위 [x0, x1]에서 |F1,net|이 가장 작은 자리. 촘촘히 훑은 뒤 황금분할로 좁힌다. 다른 입자에서 gap(m) 안은 건너뛴다.
// { x, F } (m, N)
export function lineMin(y, q1, others, x0, x1, gap = 3e-3) {
  const f = x => (others.some(o => o.q && Math.hypot(o.p[0] - x, o.p[1] - y) < gap) ? Infinity : netOnLine(x, y, q1, others));
  const n = 800;
  let bi = 0, bv = Infinity;
  for (let i = 0; i <= n; i++) { const v = f(x0 + (x1 - x0) * i / n); if (v < bv) { bv = v; bi = i; } }
  let a = x0 + (x1 - x0) * Math.max(0, bi - 1) / n, b = x0 + (x1 - x0) * Math.min(n, bi + 1) / n;
  const g = (Math.sqrt(5) - 1) / 2;
  for (let i = 0; i < 80; i++) {
    const c = b - g * (b - a), d = a + g * (b - a);
    if (f(c) < f(d)) b = d; else a = c;
  }
  const x = (a + b) / 2;
  return { x, F: f(x) };
}
