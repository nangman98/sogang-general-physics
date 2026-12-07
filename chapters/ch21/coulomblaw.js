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
