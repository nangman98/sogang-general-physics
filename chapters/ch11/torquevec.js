// 11장 "토크" 시뮬레이션의 벡터 계산. 교재 식 11.4.1 (τ = r × F), 11.4.2 (τ = rF sin ϕ), 11.4.3 (τ = rF⊥), 11.4.4 (τ = r⊥F).
// r과 F는 xy 평면 벡터 [x, y]이고 τ는 z 성분만 있다. DOM 없이 돌아가 torquevec.test.js에서 시험한다.
export const rad = d => d * Math.PI / 180;
export const deg = a => a * 180 / Math.PI;
// 크기 m, x축에서 잰 방향각 d(도)인 xy 평면 벡터
export const polar = (m, d) => [m * Math.cos(rad(d)), m * Math.sin(rad(d))];
// τ = r × F의 z 성분(식 11.4.1). +면 +z, −면 −z 방향이다(오른손 규칙).
export const torqueZ = ([rx, ry], [Fx, Fy]) => rx * Fy - ry * Fx;
// 두 벡터의 꼬리를 맞댔을 때의 작은 각 ϕ(도, 0–180)
export function smallAngle(a, b) {
  const la = Math.hypot(...a), lb = Math.hypot(...b);
  if (la < 1e-12 || lb < 1e-12) return 0;
  return deg(Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (la * lb)))));
}
// F를 r에 수직인 성분 F⊥ = F sin ϕ와 r 방향 성분으로 나눈다. perp는 벡터, perpMag는 크기다.
export function splitF(r, F) {
  const L = Math.hypot(...r), u = [r[0] / L, r[1] / L], along = F[0] * u[0] + F[1] * u[1];
  const perp = [F[0] - along * u[0], F[1] - along * u[1]];
  return { along: [along * u[0], along * u[1]], perp, perpMag: Math.hypot(...perp) };
}
// F의 작용선(점 A를 지나고 F 방향인 직선)에 원점 O에서 내린 수선의 발 P. 모멘트 팔 r⊥ = |OP| = r sin ϕ (식 11.4.4)
export function momentArm(A, F) {
  const L = Math.hypot(...F);
  if (L < 1e-12) return { foot: [...A], arm: Math.hypot(...A) };
  const d = [F[0] / L, F[1] / L], t = -(A[0] * d[0] + A[1] * d[1]), foot = [A[0] + t * d[0], A[1] + t * d[1]];
  return { foot, arm: Math.hypot(...foot) };
}
// x축에서 잰 방향각 a에서 b까지 잰 각을 (−180, 180]로. +면 반시계(+z 쪽에서 볼 때)다.
export const signedTurn = (a, b) => { let d = ((b - a) % 360 + 360) % 360; if (d > 180) d -= 360; return d; };
