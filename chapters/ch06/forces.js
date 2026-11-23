// 6장 시뮬레이션 계산. 교재 식 6.1.1–6.1.2 (마찰력), 6.2.1–6.2.3 (항력과 종단 속력), 6.3.1–6.3.2 (등속 원운동의 힘).
// DOM 없이 돌아가서 forces.test.js에서 시험한다.
export const G = 9.8;   // m/s², 교재 2.5

// 수평 바닥 위 상자(질량 m)를 +x 쪽 수평 힘 F(≥ 0)로 민다. 수직항력은 F_N = mg (5.2.7)이다.
// 멈춰 있고(v = 0) F가 f_s,max = μ_s F_N (6.1.1) 이하이면 정지 마찰력 f_s = F가 F를 상쇄한다.
// 미끄러지는 동안(또는 F가 f_s,max를 넘으면) 마찰력은 f_k = μ_k F_N (6.1.2)이고 움직임 반대쪽(−x)이다.
export function frictionAt(F, m, mus, muk, v, g = G) {
  const FN = m * g, fsMax = mus * FN, fk = muk * FN;
  if (v <= 0 && F <= fsMax) return { FN, fsMax, fk, f: F, a: 0, sliding: false };
  return { FN, fsMax, fk, f: fk, a: (F - fk) / m, sliding: true };
}

// dt 동안 F가 일정할 때의 상자 운동. 조각마다 가속도가 일정하므로 x += v h + a h²/2, v += a h로 정확히 적분한다.
// 감속하던 상자가 멈추는 시각은 따로 풀어 그 자리에서 v = 0으로 끊고, 남은 시간은 정지 마찰로 멈춰 있다.
// 돌려주는 값은 조각 목록 [{ h, f, x, v }]. h는 조각의 길이(s), f는 그동안의 마찰력 크기, x와 v는 조각 끝의 값이다.
export function slide(x, v, F, m, mus, muk, dt, g = G) {
  const out = [];
  let left = dt;
  for (let i = 0; i < 4 && left > 1e-12; i++) {
    const s = frictionAt(F, m, mus, muk, v, g);
    if (!s.sliding) { out.push({ h: left, f: s.f, x, v: 0 }); break; }
    const stop = s.a < 0 ? -v / s.a : Infinity, h = Math.min(left, stop);
    x += v * h + s.a * h * h / 2;
    v = h === stop ? 0 : v + s.a * h;
    out.push({ h, f: s.f, x, v });
    left -= h;
  }
  return out;
}

// 항력 (6.2.1) D = ½CρAv², 종단 속력 (6.2.3) v_t = √(2F_g/(CρA)).
export const drag = (C, rho, A, v) => 0.5 * C * rho * A * v * v;
export const terminal = (Fg, C, rho, A) => Math.sqrt(2 * Fg / (C * rho * A));

// 아래쪽을 +로 잡은 낙하. m dv/dt = mg − ½CρAv² (6.2.2)는 dv/dt = g(1 − v²/v_t²)이고 A가 일정한 동안의 해는
// v < v_t이면 v = v_t tanh(u), v > v_t이면 v = v_t coth(u), u = g t/v_t + (처음 값에서 정한 상수)다. 떨어진 거리 y는 그 적분이다.
// 프레임마다 이 해로 dt만큼 진행하므로 오차가 없다. v_t가 바뀌면(단면적 A를 바꾸면) 그 순간의 v에서 새 해를 잇는다.
const lnCosh = u => Math.abs(u) + Math.log1p(Math.exp(-2 * Math.abs(u))) - Math.LN2;
const lnSinh = u => u + Math.log1p(-Math.exp(-2 * u)) - Math.LN2;   // u > 0
export function fall(y, v, vt, dt, g = G) {
  const tau = vt / g;
  if (Math.abs(v - vt) < 1e-12 * vt) return { y: y + vt * dt, v: vt };
  if (v < vt) {
    const c = Math.atanh(v / vt), u = c + dt / tau;
    return { y: y + vt * tau * (lnCosh(u) - lnCosh(c)), v: vt * Math.tanh(u) };
  }
  const c = Math.atanh(vt / v), u = c + dt / tau;
  return { y: y + vt * tau * (lnSinh(u) - lnSinh(c)), v: vt / Math.tanh(u) };
}

// 반지름 R인 원을 속력 v로 도는 질량 m의 물체. 구심 가속도 (6.3.1) a = v²/R, 구심력 (6.3.2) F = mv²/R.
export const centripetal = (m, v, R) => ({ a: v * v / R, F: m * v * v / R });
