// 31장 시뮬레이션 계산(DOM 없음). 교재 31.1–31.4, 31.6의 식. 단위는 모두 SI(H, F, Ω, V, A, s, rad/s)다.

// (31.1.4) 저항 없는 LC 회로의 각진동수 ω = 1/√(LC)
export const omegaLC = (L, C) => 1 / Math.sqrt(L * C);
// (31.2.5) 감쇠 각진동수 ω' = √(ω² − (R/2L)²). R ≥ 2√(L/C)이면 진동하지 않으므로 NaN
export function omegaDamped(L, C, R) {
  const w2 = 1 / (L * C) - (R / (2 * L)) ** 2;
  return w2 > 0 ? Math.sqrt(w2) : NaN;
}
// 충전한 축전기(전하 Q, 전류 0)를 t = 0에 인덕터와 저항에 이은 직렬 RLC 회로(진동하는 경우 R < 2√(L/C)).
// L d²q/dt² + R dq/dt + q/C = 0 (31.2.3)의 해는 q = A e^(−Rt/2L) cos(ω't + φ) (31.2.4)이고
// q(0) = Q, i(0) = 0에서 tan φ = −(R/2L)/ω', A = Q/cos φ다. R = 0이면 φ = 0, A = Q로 q = Q cos ωt (31.1.12)다.
// 에너지는 U_E = q²/2C (31.1.1), U_B = Li²/2 (31.1.2)다.
export function lcState(L, C, R, Q, t) {
  const g = R / (2 * L), wp = omegaDamped(L, C, R), phi = Math.atan2(-g, wp), A = Q / Math.cos(phi);
  const e = Math.exp(-g * t), th = wp * t + phi;
  const q = A * e * Math.cos(th);
  const i = A * e * (-g * Math.cos(th) - wp * Math.sin(th));   // i = dq/dt
  return { q, i, UE: q * q / (2 * C), UB: L * i * i / 2, env: A * e, A, phi, wp };
}

// 강제 진동(31.3). 기전력 ℰ = ℰ_m sin ω_d t (31.3.1)를 소자 하나에 걸 때.
// (31.3.12) X_C = 1/ω_dC, (31.3.22) X_L = ω_dL
export const XC = (wd, C) => 1 / (wd * C);
export const XL = (wd, L) => wd * L;
// kind는 'R', 'C', 'L'. 소자 양단 전위차 v = ℰ_m sin ω_d t이고 전류 i = I sin(ω_d t − φ) (31.3.2).
// 저항은 φ = 0, I = ℰ_m/R (31.3.6), 축전기는 φ = −90°, I = ℰ_m/X_C (31.3.15), 인덕터는 φ = +90°, I = ℰ_m/X_L (31.3.25).
export function single(kind, wd, Em, { R, C, L }) {
  const X = kind === 'R' ? R : kind === 'C' ? XC(wd, C) : XL(wd, L);
  const phi = kind === 'R' ? 0 : kind === 'C' ? -Math.PI / 2 : Math.PI / 2;
  return { X, I: Em / X, phi };
}
// 순간값. v = ℰ_m sin ω_d t, i = I sin(ω_d t − φ)
export const vAt = (Em, wd, t) => Em * Math.sin(wd * t);
export const iAt = (I, wd, phi, t) => I * Math.sin(wd * t - phi);

// 직렬 RLC(31.4). (31.4.7) Z = √(R² + (X_L − X_C)²), (31.4.9) I = ℰ_m/Z, (31.4.11) tan φ = (X_L − X_C)/R,
// 위상자 진폭 V_R = IR, V_L = IX_L, V_C = IX_C.
export function rlc(Em, R, L, C, wd) {
  const xl = XL(wd, L), xc = XC(wd, C), Z = Math.hypot(R, xl - xc), I = Em / Z;
  return { XL: xl, XC: xc, Z, I, phi: Math.atan((xl - xc) / R), VR: I * R, VL: I * xl, VC: I * xc };
}

// 이상적인 변압기(31.6). (31.6.3) V_s = V_pN_s/N_p, 2차 전류 I_s = V_s/R, (31.6.4) I_p = I_sN_s/N_p,
// (31.6.6) R_eq = (N_p/N_s)²R. 스위치 S를 열면 2차 회로에 전류가 없고 1차 전류도 0으로 본다(교재처럼 자화 전류는 무시).
export function transformer(Vp, Np, Ns, R, closed = true) {
  const Vs = Vp * Ns / Np, Is = closed ? Vs / R : 0;
  return { Vs, Is, Ip: Is * Ns / Np, Req: (Np / Ns) ** 2 * R };
}

// 직렬 RLC 회로를 작은 시간 간격으로 푼다(2026-12-08). 상태 { q, i }, 구동 기전력 e(t) (없으면 0).
// L di/dt + Ri + q/C = e(t) (31.2.3, 31.4 회로의 고리 규칙)을 4차 룽게–쿠타로 h만큼 넘긴다.
export function rlcStep({ q, i }, { L, C, R = 0, e = () => 0 }, t, h) {
  const f = (tt, qq, ii) => [ii, (e(tt) - R * ii - qq / C) / L];
  const [a1, b1] = f(t, q, i), [a2, b2] = f(t + h / 2, q + a1 * h / 2, i + b1 * h / 2);
  const [a3, b3] = f(t + h / 2, q + a2 * h / 2, i + b2 * h / 2), [a4, b4] = f(t + h, q + a3 * h, i + b3 * h);
  return { q: q + h * (a1 + 2 * a2 + 2 * a3 + a4) / 6, i: i + h * (b1 + 2 * b2 + 2 * b3 + b4) / 6 };
}
// dt를 n조각으로 나눠 넘긴다. 조각마다 on(t, s)를 부른다.
// 조각은 hmax 이하이고 회로 자체의 시간 L/R, √(LC)보다 충분히 짧게 한다(룽게–쿠타가 흩어지지 않게).
export function rlcRun(s, p, t, dt, hmax, on = () => {}) {
  hmax = Math.min(hmax, p.R > 0 ? 0.5 * p.L / p.R : Infinity, Math.sqrt(p.L * p.C) / 20);
  const n = Math.max(1, Math.ceil(dt / hmax)), h = dt / n;
  for (let j = 0; j < n; j++) { s = rlcStep(s, p, t, h); t += h; on(t, s); }
  return s;
}
// 시간 기록 [{ t, y }]에서 이웃한 마루(극댓값)의 시각들. 끝점은 빼고, y가 minY 아래인 마루도 뺀다.
export function peaks(hist, key = 'q', minY = -Infinity) {
  const out = [];
  for (let j = 1; j < hist.length - 1; j++) {
    const a = hist[j - 1][key], b = hist[j][key], c = hist[j + 1][key];
    if (b > a && b >= c && b > minY) {
      // 세 점을 지나는 포물선의 꼭짓점 시각
      const t0 = hist[j - 1].t, t1 = hist[j].t, t2 = hist[j + 1].t, d = (a - 2 * b + c);
      out.push(Math.abs(d) > 0 && Math.abs((t2 - t0) - 2 * (t1 - t0)) < 1e-12 * t2 ? t1 + (t1 - t0) * (a - c) / (2 * d) : t1);
    }
  }
  return out;
}
