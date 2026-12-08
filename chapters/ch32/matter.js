// 32장 시뮬레이션 계산(DOM 없음). 교재 32.2–32.3(유도 자기장, 변위 전류), 32.7(상자성), 32.8(강자성)의 식. 단위는 SI다.

export const MU0 = 4 * Math.PI * 1e-7;   // T·m/A (29.1.2)
export const EPS0 = 8.85e-12;            // C²/N·m²
export const KB = 1.38e-23;              // J/K, 볼츠만 상수

// 원형 평행판(반지름 R) 축전기를 일정한 전류 i로 충전할 때. 판 사이 전기장은 고르고 변위 전류는 i_d = ε0 dΦ_E/dt = i (32.3.1, 32.3.6).
// 반지름 r인 고리가 둘러싼 변위 전류 i_d,enc = i_d r²/R² (r ≤ R), i_d (r ≥ R).
export const idEnc = (id, R, r) => (r < R ? id * r * r / (R * R) : id);
// 고리 위 유도 자기장. ∮B·ds = μ0 i_d,enc (32.3.5)에서 B·2πr = μ0 i_d,enc이므로
// 판 안쪽 B = (μ0 i_d/2πR²) r (32.3.7), 바깥 B = μ0 i_d/2πr (32.3.8).
export function inducedB(id, R, r) {
  if (r <= 0) return 0;
  return r < R ? MU0 * id * r / (2 * Math.PI * R * R) : MU0 * id / (2 * Math.PI * r);
}
// 판 사이 전기장의 시간 변화율 dE/dt = i/(ε0 πR²) (E = q/ε0A에서)
export const dEdt = (i, R) => i / (EPS0 * Math.PI * R * R);

// 상자성(32.7). 원자 쌍극자 모멘트 μ가 온도 T에서 외부 자기장 B_ext 쪽으로 늘어서는 정도.
// 고전 모형(쌍극자 방향이 연속)에서 M/M_max = L(x) = coth x − 1/x, x = μB_ext/kT (랑주뱅 함수).
// B_ext/T가 작으면 L(x) ≈ x/3이므로 M = C B_ext/T (32.7.2)이고 퀴리 상수는 C = M_max μ/3k다. M_max = Nμ/V.
export function langevin(x) {
  const a = Math.abs(x);
  if (a < 1e-3) return x / 3 - x * x * x / 45;
  return 1 / Math.tanh(x) - 1 / x;
}
export const magnetization = (mu, B, T) => langevin(mu * B / (KB * T));   // M/M_max
export const curieOverMmax = mu => mu / (3 * KB);                          // C/M_max (K/T)
// 쌍극자 하나의 방향 u = cos θ(θ는 B_ext와 이루는 각)의 평균. 분포 p(u) ∝ e^(xu)에서 평균이 L(x)다.
// 0과 1 사이 수 v를 그 분포의 u로 바꾼다(역누적분포). 그림의 쌍극자 방향을 뽑을 때 쓴다.
export function sampleCos(x, v) {
  if (Math.abs(x) < 1e-6) return 2 * v - 1;
  // p(u) ∝ e^(xu), F(u) = (e^(xu) − e^(−x))/(e^x − e^(−x))
  return Math.log(Math.exp(-x) + v * (Math.exp(x) - Math.exp(-x))) / x;
}

// 강자성(32.8). 롤런드 고리 코일만의 자기장 B_0 = μ0 i_P n (32.8.1), 철심 안 자기장 B = B_0 + B_M (32.8.2).
export const coilB0 = (i, n) => MU0 * i * n;

// 자기 구역의 자기 이력 모형(프라이자흐 모형). 구역마다 켜지는 자기장 a와 꺼지는 자기장 b(a > b)를 두고
// B_0가 a를 넘으면 그 구역은 +방향, b 아래로 내려가면 −방향이 되며 그 사이에서는 앞의 상태를 지킨다.
// B_M = Bs (1 − f) × (구역 상태 평균) + Bs f tanh(B_0/w). f는 구역 방향이 돌지 않고 구역 안 쌍극자가 기우는 몫이다.
// 처음 상태(자기화되지 않음)는 (a + b)/2 < 0인 구역이 +, 나머지가 −다.
export function hysteresis({ cells, Bs = 1.5, f = 0.1, w = 1e-3 }) {
  const s = cells.map(c => ((c.a + c.b) / 2 < 0 ? 1 : -1));
  let B0 = 0;
  const api = {
    get B0() { return B0; },
    get states() { return s; },
    // B_0를 지금 값에서 x까지 바꾼다. 구역은 지나는 값 전부에 반응한다(끝값만 보면 되므로 한 번에 처리).
    to(x) {
      for (let j = 0; j < cells.length; j++) {
        if (x > B0 && x >= cells[j].a) s[j] = 1;
        if (x < B0 && x <= cells[j].b) s[j] = -1;
      }
      B0 = x;
      return api.BM();
    },
    BM() { let m = 0; for (const v of s) m += v; return Bs * ((1 - f) * m / s.length + f * Math.tanh(B0 / w)); },
    reset() { cells.forEach((c, j) => { s[j] = (c.a + c.b) / 2 < 0 ? 1 : -1; }); B0 = 0; },
  };
  return api;
}
// 정규 분포 분위수(근사, Acklam). 구역의 a, b를 고르게 뽑는 데 쓴다.
export function normInv(p) {
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687, 138.357751867269, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866, 66.80131188771972, -13.28068155211654];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996, 3.754408661907416];
  const q = Math.min(Math.max(p, 1e-9), 1 - 1e-9);
  if (q < 0.02425) { const r = Math.sqrt(-2 * Math.log(q)); return (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1); }
  if (q > 1 - 0.02425) return -normInv(1 - q);
  const r = q - 0.5, t = r * r;
  return (((((a[0] * t + a[1]) * t + a[2]) * t + a[3]) * t + a[4]) * t + a[5]) * r / (((((b[0] * t + b[1]) * t + b[2]) * t + b[3]) * t + b[4]) * t + 1);
}
// 구역 n개(짝수)의 (a, b). 보자력 몫 c = Hc + σc z1(> 0), 상호작용 몫 m = σm z2로 a = m + c, b = m − c. z는 고르게 퍼진 표준 정규 값이다.
export function makeCells(n, { Hc = 0.6e-3, sc = 0.25e-3, sm = 0.2e-3 } = {}) {
  const out = [], g = 1.32471795724474602596, a1 = 1 / g, a2 = 1 / (g * g);   // R2 저불일치 수열
  for (let j = 0; j < n / 2; j++) {
    const u1 = (0.5 + a1 * (j + 1)) % 1, u2 = (0.5 + a2 * (j + 1)) % 1;
    const c = Math.max(0.05 * Hc, Hc + sc * normInv(u1)), m = sm * normInv(u2);
    out.push({ a: m + c, b: m - c }, { a: c - m, b: -m - c });   // 거울 짝(−B_0에 대해 대칭)을 함께 넣어 고리가 원점 대칭이 되게 한다
  }
  return out;
}

// 자기장 측정기(32.3, 2026-12-08). 판의 전하 q일 때 반지름 r 고리를 지나는 전기 선속 Φ_E = (q/ε0πR²)·π(min(r, R))²,
// 시간 Δt 동안 선속이 ΔΦ_E 바뀌면 앙페르–맥스웰 법칙 ∮B·ds = μ0ε0 dΦ_E/dt (32.3.5)에서 B = μ0ε0(ΔΦ_E/Δt)/2πr.
export const fluxE = (q, R, r) => q / (EPS0 * Math.PI * R * R) * Math.PI * Math.min(r, R) ** 2;
export const bFromRate = (rate, r) => (r > 0 ? MU0 * EPS0 * rate / (2 * Math.PI * r) : 0);

// 상자성 쌍극자 메트로폴리스 걸음(32.7, 2026-12-08). dip = [[ux, uy, uz], …] 단위 벡터(y가 B_ext 쪽), x = μB_ext/kT.
// 쌍극자마다 tries번 작은 무작위 회전(폭 amp)을 제안하고 e^(x Δcos θ)의 확률로 받아들인다. rnd는 0–1 난수.
export function metropolis(dip, x, tries, amp, rnd) {
  for (const d of dip) for (let n = 0; n < tries; n++) {
    const [a, b, c] = d;
    const r1 = (2 * rnd() - 1) * amp, r2 = (2 * rnd() - 1) * amp, r3 = (2 * rnd() - 1) * amp;
    let na = a + r2 * c - r3 * b, nb = b + r3 * a - r1 * c, nc = c + r1 * b - r2 * a;   // 작은 회전(근사) 뒤 길이 1로
    const l = Math.hypot(na, nb, nc); na /= l; nb /= l; nc /= l;
    if (nb >= b || rnd() < Math.exp(x * (nb - b))) { d[0] = na; d[1] = nb; d[2] = nc; }
  }
}
