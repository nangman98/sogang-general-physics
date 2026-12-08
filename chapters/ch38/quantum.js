// 38장 시뮬레이션 계산(DOM 없음). 교재 식 38.1.2–38.1.3 (광자), 38.2.1–38.2.3 (광전 효과), 38.3.1–38.3.5 (콤프턴 산란),
// 38.5.1 (드브로이 파장), 38.9.1–38.9.2 (터널 효과). 상수는 화면에 적은 유효숫자 셋 값을 그대로 쓴다.
export const H = 6.63e-34;      // J·s (38.1.3)
export const HEV = 4.14e-15;    // eV·s (38.1.3)
export const C = 3.00e8;        // m/s
export const E = 1.60e-19;      // C, 기본 전하
export const ME = 9.11e-31;     // kg, 전자 질량
export const U = 1.66e-27;      // kg, 원자 질량 단위

// 광전 효과. 진동수 f(Hz), 일함수 phi(eV). 에너지는 eV, 전압은 V다.
export const photonEnergy = f => HEV * f;                                  // (38.1.2) E = hf
export const kmax = (f, phi) => Math.max(0, HEV * f - phi);                // (38.2.2) hf = K_max + Φ
export const vstop = (f, phi) => kmax(f, phi);                             // (38.2.1) K_max = eV_stop, eV 단위라 수가 같다
export const cutoff = phi => phi / HEV;                                    // hf0 = Φ
// 전류. 초당 광자 수 R가 표적에 닿고 hf > Φ이면 광자 하나가 전자 하나를 떼어 낸다고 본다. 떼어 낸 전자의 운동 에너지는 0과 K_max 사이에
// 고르게 퍼져 있다고 보고, 저지 전위차 V(집전기가 V만큼 낮다)를 넘는 전자만 집전기에 닿는다. 전류(A).
export function current(f, phi, R, V) {
  const K = kmax(f, phi);
  if (K <= 0 || R <= 0) return 0;
  const frac = V <= 0 ? 1 : Math.max(0, 1 - V / K);
  return E * R * frac;
}

// 콤프턴 산란. 들어오는 파장 lam(m), 산란각 phi(rad), 표적 질량 m(kg).
export const comptonWavelength = m => H / (m * C);
export const shift = (phi, m) => comptonWavelength(m) * (1 - Math.cos(phi));   // (38.3.5)
// 산란된 파장, 튕긴 표적의 운동 에너지(eV, 에너지 보존 38.3.2에서 hf − hf′), 튕긴 각 θ(rad, x축 아래로, 운동량 보존 38.3.3–38.3.4)
export function compton(lam, phi, m) {
  const lp = lam + shift(phi, m);
  const K = H * C * (1 / lam - 1 / lp) / E;
  const px = H / lam - H / lp * Math.cos(phi), py = H / lp * Math.sin(phi);   // 표적이 받은 운동량(아래쪽 +)
  return { lp, dl: lp - lam, K, theta: Math.atan2(py, px) };
}

// 물질파. 운동 에너지 K(eV)인 전자(느린 전자라 p = √(2mK)), 드브로이 파장 λ = h/p (38.5.1)
export const momentum = (K, m = ME) => Math.sqrt(2 * m * K * E);
export const deBroglie = p => H / p;
// 이중 슬릿 간격 d, 화면 거리 D에서 밝은 무늬 간격 Δy = λD/d (35장)와 화면 위치 y에 닿을 상대 확률 cos²(πd y/λD)
export const fringe = (lam, d, D) => lam * D / d;
export const prob = (y, lam, d, D) => Math.cos(Math.PI * d * y / (lam * D)) ** 2;

// 터널 효과. 장벽 높이 Ub, 전자 에너지 En(eV), 두께 L(m).
export const bOf = (Ub, En, m = ME) => Math.sqrt(8 * Math.PI ** 2 * m * (Ub - En) * E / H ** 2);   // (38.9.2), 1/m
export const transmission = (Ub, En, L, m = ME) => Math.exp(-2 * bOf(Ub, En, m) * L);              // (38.9.1)
// 사각 장벽(0 ≤ x ≤ L, 높이 Ub)을 만난 전자(에너지 En < Ub)의 정상 상태 파동 함수. 들어오는 파동의 진폭을 1로 두고
// x < 0에서 e^{ikx} + re^{−ikx}, 장벽 안에서 Ae^{bx} + Be^{−bx}, x > L에서 te^{ikx}로 놓아 경계에서 ψ와 dψ/dx를 잇는다.
// 장벽 그림(교재 그림 38.9.3)의 확률 밀도 |ψ|²를 그리는 데 쓴다. 돌려주는 값 { psi2(x), t2, r2 }.
export function barrier(Ub, En, L, m = ME) {
  const hb = H / (2 * Math.PI), k = Math.sqrt(2 * m * En * E) / hb, b = bOf(Ub, En, m);
  const c = (re, im = 0) => ({ re, im }), add = (p, q) => c(p.re + q.re, p.im + q.im), sub = (p, q) => c(p.re - q.re, p.im - q.im);
  const mul = (p, q) => c(p.re * q.re - p.im * q.im, p.re * q.im + p.im * q.re), sc = (p, s) => c(p.re * s, p.im * s);
  const div = (p, q) => { const d = q.re * q.re + q.im * q.im; return c((p.re * q.re + p.im * q.im) / d, (p.im * q.re - p.re * q.im) / d); };
  const eikL = c(Math.cos(k * L), Math.sin(k * L)), ik = c(0, k / b);
  // t = 1일 때의 A, B
  const A1 = sc(mul(eikL, add(c(1), ik)), Math.exp(-b * L) / 2), B1 = sc(mul(eikL, sub(c(1), ik)), Math.exp(b * L) / 2);
  const s = sc(add(add(A1, B1), div(sc(sub(A1, B1), b), c(0, k))), 0.5), t = div(c(1), s);
  const A = mul(A1, t), B = mul(B1, t), r = sub(add(A, B), c(1));
  const abs2 = p => p.re * p.re + p.im * p.im;
  const psi2 = x => {
    if (x < 0) return abs2(add(c(Math.cos(k * x), Math.sin(k * x)), mul(r, c(Math.cos(k * x), -Math.sin(k * x)))));
    if (x > L) return abs2(t);
    return abs2(add(sc(A, Math.exp(b * x)), sc(B, Math.exp(-b * x))));
  };
  return { psi2, t2: abs2(t), r2: abs2(r), k, b };
}

// ── 콤프턴 산란을 보존 법칙으로 풀기(2026-12-08). 식 (38.3.5)를 쓰지 않고 에너지 보존 (38.3.2)과 운동량 보존 (38.3.3, 38.3.4)만으로
// 각 phi로 나간 광자의 파장 λ′을 이분법으로 찾는다. 튕긴 표적의 운동 에너지는 K = (pc)²/(√((pc)² + (mc²)²) + mc²)로 써서
// 무거운 표적(탄소 원자)에서도 뺄셈 오차가 없다. lam(m), phi(rad), m(kg). 돌려주는 값 λ′(m).
export function scatterLambda(lam, phi, m) {
  const mc2 = m * C * C, hc = H * C;
  const f = lp => {
    const px = H / lam - H / lp * Math.cos(phi), py = H / lp * Math.sin(phi), pc2 = (px * px + py * py) * C * C;
    return hc / lam - hc / lp - pc2 / (Math.sqrt(pc2 + mc2 * mc2) + mc2);
  };
  let a = lam, b = lam + 3 * H / (m * C) + 1e-15;   // f(a) ≤ 0(광자가 에너지를 잃지 않으면 표적이 받을 에너지가 없다), f(b) > 0
  for (let i = 0; i < 200; i++) { const c = (a + b) / 2; if (f(c) < 0) a = c; else b = c; }
  return (a + b) / 2;
}
// 흑연 표적에서 산란된 광자 하나의 파장(m). 느슨한 전자와 부딪치면(확률 pFree) 보존 법칙으로 푼 λ′에 전자 운동에 따른 퍼짐 sFree를 더하고,
// 원자에 단단히 묶인 전자와 부딪치면 탄소 원자 전체가 튕긴다고 본다. 두 경우 모두 분광기 분해능 sInst만큼 퍼진다. rand는 0–1 난수 함수.
export const CARBON = 1.99e-26;   // kg
export function graphitePhoton(lam, phi, rand, { pFree = 0.65, sFree = 0.45e-12, sInst = 0.2e-12 } = {}) {
  const g = () => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());
  const free = rand() < pFree, lp = scatterLambda(lam, phi, free ? ME : CARBON);
  return lp + (free ? sFree * g() : 0) + sInst * g();
}
