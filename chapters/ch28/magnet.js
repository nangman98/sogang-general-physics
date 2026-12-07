// 28장 시뮬레이션 계산(DOM 없음). 교재 식 28.1.2–28.1.3 (자기력), 28.4.3–28.4.7 (원운동과 나선), 28.6.2–28.6.3 (도선), 28.8.1–28.8.4 (쌍극자).
export const E_CHARGE = 1.60e-19, M_E = 9.11e-31, M_P = 1.67e-27;   // C, kg (교재 부록 값을 세 자리로)
export const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];
export const dot = ([a, b, c], [x, y, z]) => a * x + b * y + c * z;
export const scale = (k, [a, b, c]) => [k * a, k * b, k * c];
export const norm = v => Math.hypot(...v);
// 도 단위 sin, cos. 0°, 90°, 180°처럼 딱 떨어지는 각에서 부동소수 찌꺼기(1.2×10⁻¹⁶) 없이 0을 낸다.
export const sinD = d => (Math.abs(d % 180) < 1e-9 ? 0 : Math.sin(d * Math.PI / 180));
export const cosD = d => (Math.abs((d - 90) % 180) < 1e-9 ? 0 : Math.cos(d * Math.PI / 180));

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
