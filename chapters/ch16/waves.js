// 16장 줄의 파동 계산. 진행하는 사인파, 같은 방향 두 파동의 간섭, 고정단에서 반사되는 줄.
// DOM 없이 돌아가서 waves.test.js에서 시험한다.

// 진행하는 사인파. dir = +1이면 y = y_m sin(kx − ωt) (16.1.2), dir = −1이면 y = y_m sin(kx + ωt) (16.1.15).
export const travel = (ym, k, w, dir, x, t) => ym * Math.sin(k * x - dir * w * t);
// 파장 λ = 2π/k (16.1.5), 주기 T = 2π/ω (16.1.8), 파동 속력 v = ω/k (16.1.13)
export const wavelength = k => 2 * Math.PI / k;
export const periodOf = w => 2 * Math.PI / w;
export const speed = (k, w) => w / k;

// 위상차 φ만 다른 두 파동 y1 = y_m sin(kx − ωt), y2 = y_m sin(kx − ωt + φ)와 합성파 y′ (16.5.6), 그 진폭 (16.5.7)
export const pair = (ym, k, w, phi, x, t) => ({ y1: ym * Math.sin(k * x - w * t), y2: ym * Math.sin(k * x - w * t + phi) });
export const resultant = (ym, k, w, phi, x, t) => 2 * ym * Math.cos(phi / 2) * Math.sin(k * x - w * t + phi / 2);
export const resultantAmp = (ym, phi) => Math.abs(2 * ym * Math.cos(phi / 2));

// 양 끝이 고정된 줄의 공명 진동수 f = n v / 2L (16.7.9)와 파장 λ = 2L/n (16.7.8)
export const resonant = (n, v, L) => n * v / (2 * L);

// 길이 L인 줄. 왼쪽 끝(x = 0)은 진동자가 변위 s(τ)로 움직이고(τ < 0이면 0) 오른쪽 끝(x = L)은 벽에 묶여 있다.
// 처음에 줄은 가만히 있다. 진동자가 보낸 파동은 벽에서 뒤집혀 돌아오고(고정단 반사) 진동자 쪽 끝에서 다시 뒤집혀 나간다.
// 그 모든 진행파를 더한다. j번째 오른쪽 파동은 2jL만큼, 그 반사파는 2(j+1)L만큼 더 간 것이다.
// 이 합은 x = 0에서 s(t), x = L에서 0이 되고 줄의 파동 방정식을 그대로 만족한다(정확한 해).
export function stringY(x, t, L, v, s) {
  let y = 0;
  for (let j = 0; ; j++) {
    const t1 = t - (2 * j * L + x) / v;
    if (t1 < 0) break;
    y += s(t1);
    const t2 = t - (2 * (j + 1) * L - x) / v;
    if (t2 >= 0) y -= s(t2);
  }
  return y;
}

// 진동자의 움직임 두 가지. 사인 진동 a sin 2πfτ와, 길이 tp 동안 한 번 올라갔다 내려오는 펄스 A sin²(πτ/tp).
export const sineDrive = (a, f) => tau => (tau < 0 ? 0 : a * Math.sin(2 * Math.PI * f * tau));
export const pulseDrive = (A, tp) => tau => (tau < 0 || tau > tp ? 0 : A * Math.sin(Math.PI * tau / tp) ** 2);

// 펄스 한가운데의 자리와 방향. 진동자가 tp/2에 꼭대기를 보낸 뒤 거리 v(t − tp/2)를 가며 양 끝에서 되돌아온다.
// dir은 진행 방향(+1 오른쪽), sign은 처음 펄스와 같은 쪽(+1)인지 뒤집혔는지(−1)다. 끝에서 반사될 때마다 뒤집힌다.
export function pulseAt(t, L, v, tp) {
  const d = v * (t - tp / 2);
  if (d < 0) return null;
  const u = d % (2 * L), out = u < L;
  return { x: out ? u : 2 * L - u, dir: out ? 1 : -1, sign: out ? 1 : -1 };
}
