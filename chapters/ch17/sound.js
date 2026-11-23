// 17장 시뮬레이션 계산. 교재 식 17.6.1–17.6.5 (맥놀이), 17.7.1 (도플러 효과).
export const V_SOUND = 343;   // m/s, 20 °C 공기 (교재 17.1)
const TAU = 2 * Math.PI;

// (17.6.1) 진폭 sm, 진동수 f(Hz)인 파가 검출기에서 만드는 변위. t는 s.
export const wave = (sm, f, t) => sm * Math.cos(TAU * f * t);
// (17.6.3)–(17.6.4) 두 파의 합 s = [2 sm cos ω′t] cos ωt. amp는 괄호 안의 값(부호 포함)이다.
export function beat(sm, f1, f2, t) {
  const amp = 2 * sm * Math.cos(Math.PI * (f1 - f2) * t);
  return { amp, s: amp * Math.cos(Math.PI * (f1 + f2) * t) };
}
// (17.6.5) 맥놀이 진동수. 교재는 f1 > f2로 두므로 큰 쪽에서 작은 쪽을 뺀다.
export const beatFrequency = (f1, f2) => Math.abs(f1 - f2);
// 들리는 소리의 진동수(두 진동수의 평균, 교재 17.6)
export const heardFrequency = (f1, f2) => (f1 + f2) / 2;

// (17.7.1) vD, vS는 상대 쪽으로 다가가면 양, 멀어지면 음인 속력이다. 다가가면 진동수가 오르는 부호가 된다.
export const doppler = (f, vD, vS, v = V_SOUND) => f * (v + vD) / (v - vS);
// 음원이 검출기 쪽으로 vS로 다가갈 때 그쪽으로 가는 파의 파장 λ′ = (v − vS)/f (교재 17.7.7 유도)
export const wavelengthToward = (f, vS, v = V_SOUND) => (v - vS) / f;

// 한 직선(x축) 위의 음원과 검출기. xS(t), uS(t)는 음원의 위치와 x 방향 속도, xD(t), uD(t)는 검출기의 것이다.
// 시각 t에 검출기에 닿는 파면을 음원이 낸 시각 te를 찾는다. v(t − te) = |xD(t) − xS(te)|이고
// 음원이 소리보다 느리면 근이 하나라 이분법으로 찾는다.
export function emissionTime(t, xD, xS, v = V_SOUND) {
  const d = xD(t);
  const g = te => v * (t - te) - Math.abs(d - xS(te));
  let lo = t - 1, hi = t;
  while (g(lo) < 0) lo -= 1;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (g(m) > 0) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
// 시각 t에 검출기가 듣는 진동수 f′과 검출기 쪽으로 오는 파의 파장 λ′. 파면을 낼 때의 음원 속도와 지금의 검출기 속도를 쓴다.
export function detect(t, src, det, f, v = V_SOUND) {
  const te = emissionTime(t, det.x, src.x, v), n = Math.sign(det.x(t) - src.x(te)) || 1;
  const vS = n * src.u(te), vD = -n * det.u(t);
  return { te, fp: doppler(f, vD, vS, v), lam: wavelengthToward(f, vS, v) };
}
