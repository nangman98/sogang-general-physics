// 28장 시뮬레이션 계산(DOM 없음). 교재 식 28.1.2–28.1.3 (자기력), 28.4.3–28.4.7 (원운동과 나선), 28.6.2–28.6.3 (도선), 28.8.1–28.8.4 (쌍극자).
export const E_CHARGE = 1.60e-19, M_E = 9.11e-31, M_P = 1.67e-27;   // C, kg (교재 부록 값을 세 자리로)
export const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
export const dot = ([a, b, c], [x, y, z]) => a * x + b * y + c * z;
export const scale = (k, [a, b, c]) => [k * a, k * b, k * c];
export const norm = v => Math.hypot(...v);
// 도 단위 sin, cos. 0°, 90°, 180°처럼 딱 떨어지는 각에서 부동소수 찌꺼기(1.2×10⁻¹⁶) 없이 0을 낸다.
export const sinD = d => (Math.abs(d % 180) < 1e-9 ? 0 : Math.sin(d * Math.PI / 180));
export const cosD = d => (Math.abs((d - 90) % 180) < 1e-9 ? 0 : Math.cos(d * Math.PI / 180));

export const add = ([a, b, c], [x, y, z]) => [a + x, b + y, c + z];
export const M_ALPHA = 6.64e-27;   // kg, 알파 입자(전하 2e)
export const PARTICLES = { p: { q: E_CHARGE, m: M_P }, e: { q: -E_CHARGE, m: M_E }, a: { q: 2 * E_CHARGE, m: M_ALPHA } };

// 자기력만 받는 입자의 속도 한 걸음(보리스 회전). dv/dt = (q/m) v × B를 시간 dt만큼 진행한다. 속력은 그대로다.
export function borisStep(v, qm, B, dt) {
  const t = scale(qm * dt / 2, B), s = scale(2 / (1 + dot(t, t)), t), vp = add(v, cross(v, t));
  return add(v, cross(vp, s));
}
// 힘 측정기. 처음 속도 v에서 짧은 시간 dt 동안 n걸음 움직인 뒤의 속도 변화 Δv로 F = mΔv/dt를 잰다.
// 방향은 dt/2 때의 속도, B와 이루는 각으로 본다(도). Δv가 0이면 각은 null.
export function measureForce(m, q, v, B, dt, n = 20) {
  let u = [...v], mid = v;
  for (let j = 0; j < n; j++) { u = borisStep(u, q / m, B, dt / n); if (j === n / 2 - 1) mid = u; }
  const dv = add(u, scale(-1, v)), Fv = scale(m / dt, dv), F = norm(Fv);
  const ang = (a, b) => { const na = norm(a), nb = norm(b); return na > 0 && nb > 0 ? Math.acos(Math.max(-1, Math.min(1, dot(a, b) / (na * nb)))) * 180 / Math.PI : null; };
  return { dv: norm(dv), F, Fv, angV: F > 0 ? ang(Fv, mid) : null, angB: F > 0 ? ang(Fv, B) : null };
}
// 화면에 그릴 궤적. 길이 단위 r₀ = mv/(|q|B), 시간 단위 1/ω로 나눈 무차원 궤적을 보리스 걸음으로 s = 0…smax까지 n점 구한다.
// B는 +y 방향, 처음 속도는 xy 평면에서 +y와 각 phi(도). sign은 전하 부호. B = 0이면 곧은 길이다.
export function track(phiDeg, sign, smax, n = 120, field = true) {
  const v0 = [sinD(phiDeg), cosD(phiDeg), 0], pts = [[0, 0, 0]];
  let v = v0, x = [0, 0, 0];
  const ds = smax / n;
  for (let j = 0; j < n; j++) {
    const v1 = field ? borisStep(v, sign, [0, 1, 0], ds) : v;
    x = add(x, scale(ds / 2, add(v, v1))); v = v1; pts.push(x);
  }
  return pts;
}

// 균일한 B(−z, 종이 안쪽) 속에서 원점에서 +x로 출발한 입자를 보리스 걸음(한 바퀴 n걸음)으로 움직여 출발점을 다시 지나는 시각 T와
// 그동안 궤적의 가로 폭 절반 r을 잰다(28.2 원운동 시뮬레이션이 쓰는 같은 규칙).
export function lapMeasure(m, q, v, B, n = 400) {
  const Bv = [0, 0, -B], Tg = 2 * Math.PI * m / (Math.abs(q) * B), dt = Tg / n;
  let x = [0, 0, 0], u = [v, 0, 0], t = 0, xmin = 0, xmax = 0;
  for (let j = 0; j < 2 * n; j++) {
    const u1 = borisStep(u, q / m, Bv, dt), x1 = add(x, scale(dt / 2, add(u, u1)));
    if (j > 2 && x[0] < 0 && x1[0] >= 0 && u1[0] > 0) return { T: t + dt * (-x[0]) / (x1[0] - x[0]), r: (xmax - xmin) / 2 };
    x = x1; u = u1; t += dt; xmin = Math.min(xmin, x[0]); xmax = Math.max(xmax, x[0]);
  }
  return null;
}
// 토크계(28.4 쌍극자 시뮬레이션). 한 변 s = √A인 정사각형 코일의 세로 두 변이 받는 힘 F = N i s B (28.6.3)와 팔 길이 (s/2)|sin θ|의 곱 두 개
export const coilSideForce = (N, i, A, B) => N * i * Math.sqrt(A) * B;
export const coilTorqueFromSides = (N, i, A, B, thetaDeg) => 2 * coilSideForce(N, i, A, B) * (Math.sqrt(A) / 2) * Math.abs(sinD(thetaDeg));

// (28.1.2) F_B = q v × B
export const lorentz = (q, v, B) => scale(q, cross(v, B));
// (28.1.3) F_B = |q| v B sin φ
export const forceMag = (q, v, B, phiDeg) => Math.abs(q) * v * B * sinD(phiDeg);

// 질량 m, 전하 q인 입자가 균일한 자기장 B에서 속도와 B 사이 각 φ로 움직일 때 (28.4.3) r = m v⊥/(|q|B), (28.4.4) T = 2πm/(|q|B),
// (28.4.5) f = 1/T, (28.4.7) v⊥ = v sin φ, v∥ = v cos φ, 나선 간격 p = v∥ T
export function circulate(m, q, v, B, phiDeg) {
  const vp = v * sinD(phiDeg), va = v * cosD(phiDeg), T = 2 * Math.PI * m / (Math.abs(q) * B);
  return { r: m * vp / (Math.abs(q) * B), T, f: 1 / T, omega: Math.abs(q) * B / m, vperp: vp, vpar: va, p: va * T };
}

// (28.6.2) F_B = i L × B, (28.6.3) F_B = i L B sin φ
export const wireForce = (i, Lvec, B) => scale(i, cross(Lvec, B));
export const wireForceMag = (i, L, B, phiDeg) => Math.abs(i * L * B * sinD(phiDeg));

// (28.8.1) μ = NiA, (28.8.2) τ = μB sin θ, (28.8.4) U = −μB cos θ
export const dipoleMoment = (N, i, A) => N * i * A;
export const dipoleTorque = (mu, B, thetaDeg) => mu * B * sinD(thetaDeg);
export const dipoleEnergy = (mu, B, thetaDeg) => -mu * B * cosD(thetaDeg);

// 유효숫자 n자리. |x| ≥ 10⁴ 또는 0 < |x| < 10⁻²이면 지수 표기. sigTex는 KaTeX 글, sigTxt는 SVG 글(음수 U+2212, 위 첨자 숫자).
export function sig(x, n = 3) {
  if (!Number.isFinite(x) || x === 0) return { m: '0', e: null };
  const r = +x.toPrecision(n), a = Math.abs(r);
  if (a >= 1e4 || a < 1e-2) { const [m, e] = x.toExponential(n - 1).split('e'); return { m, e: +e }; }
  return { m: a >= 10 ** (n - 1) ? String(Math.round(r)) : r.toFixed(n - 1 - Math.floor(Math.log10(a) + 1e-9)), e: null };
}
export const sigTex = (x, n = 3) => { const { m, e } = sig(x, n); return e === null ? m : `${m}\\times10^{${e}}`; };
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sigTxt = (x, n = 3) => { const { m, e } = sig(x, n), mm = m.replace('-', '−'); return e === null ? mm : `${mm}×10${String(e).split('').map(c => SUP[c]).join('')}`; };
