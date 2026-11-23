// 15장 진동 계산. 용수철–블록의 단순 조화 운동(감쇠 포함)과 단진자.
// DOM 없이 돌아가서 oscillation.test.js에서 시험한다.

// 자유 낙하 가속도의 크기 (m/s²)
export const G = 9.8;

// 감쇠 진동자의 각진동수 ω′ = √(k/m − b²/4m²) (15.5.5). b = 0이면 ω = √(k/m) (15.1.12)다.
export const omegaOf = (k, m, b = 0) => Math.sqrt(k / m - (b * b) / (4 * m * m));

// x(t) = x_m e^(−bt/2m) cos(ω′t + φ) (15.5.4)와 그 도함수 v, a. b = 0이면 15.1.3, 15.1.6, 15.1.7 그대로다.
// 이 x(t)는 m a + b v + k x = 0 (15.5.3)의 정확한 해다. env는 진폭 x_m e^(−bt/2m)이다.
export function spring(xm, k, m, phi, b, t) {
  const w = omegaOf(k, m, b), g = b / (2 * m), env = xm * Math.exp(-g * t);
  const c = Math.cos(w * t + phi), s = Math.sin(w * t + phi);
  return {
    x: env * c,
    v: env * (-g * c - w * s),
    a: env * ((g * g - w * w) * c + 2 * g * w * s),
    env,
  };
}

// 작은 각 단진자의 주기 T = 2π√(L/g) (15.4.5)
export const smallPeriod = (L, g = G) => 2 * Math.PI * Math.sqrt(L / g);

// 단진자. −L(mg sin θ) = Iα (15.4.2)에 I = mL²을 넣으면 α = −(g/L) sin θ이고 m이 지워진다.
// sin θ를 θ로 두지 않고 이 식을 4차 Runge–Kutta로 적분한다. θ0(rad)에서 가만히 놓아 tEnd까지 h 간격으로 기록한다.
export function swing(L, th0, tEnd, h = 1 / 2000, g = G) {
  const n = Math.ceil(tEnd / h - 1e-9), th = new Float64Array(n + 1), om = new Float64Array(n + 1);
  const f = q => -(g / L) * Math.sin(q);
  let q = th0, w = 0;
  th[0] = q; om[0] = w;
  for (let i = 1; i <= n; i++) {
    const k1q = w, k1w = f(q);
    const k2q = w + 0.5 * h * k1w, k2w = f(q + 0.5 * h * k1q);
    const k3q = w + 0.5 * h * k2w, k3w = f(q + 0.5 * h * k2q);
    const k4q = w + h * k3w, k4w = f(q + h * k3q);
    q += (h / 6) * (k1q + 2 * k2q + 2 * k3q + k4q);
    w += (h / 6) * (k1w + 2 * k2w + 2 * k3w + k4w);
    th[i] = q; om[i] = w;
  }
  return { h, th, om, L, g };
}

// 기록 사이의 시각 t에서 θ. 이웃 두 점의 θ와 dθ/dt로 3차 Hermite 보간한다.
export function thetaAt(r, t) {
  const n = r.th.length - 1, u = Math.max(0, Math.min(n, t / r.h)), i = Math.min(n - 1, Math.floor(u)), s = u - i, h = r.h;
  const s2 = s * s, s3 = s2 * s;
  return (2 * s3 - 3 * s2 + 1) * r.th[i] + (s3 - 2 * s2 + s) * h * r.om[i] + (-2 * s3 + 3 * s2) * r.th[i + 1] + (s3 - s2) * h * r.om[i + 1];
}

// 가만히 놓은 추가 처음 자리로 돌아오기까지 걸린 시간. dθ/dt의 부호가 두 번째로 바뀌는 시각을
// 그 구간의 각가속도로 선형 보간해 찾는다. 기록 안에서 한 번 진동하지 못하면 NaN이다.
export function cycleTime(r) {
  let flips = 0;
  for (let i = 1; i < r.om.length; i++) {
    if (r.om[i - 1] * r.om[i] < 0 || (r.om[i] === 0 && i > 1)) {
      if (++flips === 2) return (i - 1) * r.h + r.h * r.om[i - 1] / (r.om[i - 1] - r.om[i]);
    }
  }
  return NaN;
}
