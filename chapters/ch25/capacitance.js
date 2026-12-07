// 25장 시뮬레이션 계산(DOM 없음). 교재 식 25.1.1 (q = CV), 25.2.5–25.2.7 (평행판), 25.3.1–25.3.2 (병렬, 직렬),
// 25.4.1–25.4.2 (저장 에너지), 25.5.2 (유전체). 단위는 모두 SI(m², m, V, F, C, J)다.
export const EPS0 = 8.85e-12;   // F/m (25.2.8)

export const parallelPlate = (A, d) => EPS0 * A / d;          // (25.2.7) C = ε0 A / d
export const charge = (C, V) => C * V;                         // (25.1.1) q = CV
export const fieldOf = (q, A) => q / (EPS0 * A);               // (25.2.5) q = ε0 E A
export const energy = (q, C) => q * q / (2 * C);               // (25.4.1) U = q²/2C
export const parallel = Cs => Cs.reduce((s, c) => s + c, 0);   // (25.3.1)
export const series = Cs => 1 / Cs.reduce((s, c) => s + 1 / c, 0);   // (25.3.2)
export const withDielectric = (kappa, Cair) => kappa * Cair;    // (25.5.2) C = κ C_air

// 전지에 이은 평행판 축전기. 이어 있으면 극판 전위차가 전지 전위차 Vb이고, 떼어 있으면 뗄 때의 전하 qHeld가 그대로다.
// 돌려주는 값 C, q, V(극판 사이), E, U.
export function plates({ A, d, Vb, connected, qHeld }) {
  const C = parallelPlate(A, d), q = connected ? charge(C, Vb) : qHeld, V = q / C;
  return { C, q, V, E: fieldOf(q, A), U: energy(q, C) };
}

// 전지(전위차 V)에 이은 축전기 셋. mode가 'parallel'이면 모두 V를 받고(25.3.1), 'series'이면 모두 같은 전하 q = C_eq V를 갖는다(25.3.2).
export function network(Cs, V, mode) {
  if (mode === 'parallel') return { Ceq: parallel(Cs), q: Cs.map(c => c * V), V: Cs.map(() => V) };
  const Ceq = series(Cs), q = Ceq * V;
  return { Ceq, q: Cs.map(() => q), V: Cs.map(c => q / c) };
}

// 넓이 A, 간격 d인 평행판 축전기에 유전 상수 κ인 판을 극판 길이의 비율 f(0–1)만큼 넣었다. 넣은 부분과 빈 부분은 같은 전위차를 받는
// 두 평행판 축전기의 병렬연결이다(25.3.1, 25.5.2). f = 1이면 κ C_air, f = 0이면 C_air다.
export const partlyFilled = (kappa, f, A, d) => withDielectric(kappa, parallelPlate(f * A, d)) + parallelPlate((1 - f) * A, d);

// 유전체 판으로 쓸 수 있는 고체(교재 표 25.5.1, 20 °C).
export const SOLIDS = [
  { key: 'polystyrene', name: '폴리스타이렌 (polystyrene)', kappa: 2.6 },
  { key: 'paper', name: '종이 (paper)', kappa: 3.5 },
  { key: 'pyrex', name: '파이렉스 (Pyrex)', kappa: 4.7 },
  { key: 'mica', name: '루비 운모 (ruby mica)', kappa: 5.4 },
  { key: 'porcelain', name: '자기 (porcelain)', kappa: 6.5 },
];

// 유효숫자 n자리 KaTeX 글. 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 a×10^k로 쓴다. 0은 "0".
export function sig(x, n = 3) {
  if (!Number.isFinite(x)) return '?';
  const a = Math.abs(x);
  if (a === 0) return '0';
  let e = Math.floor(Math.log10(a)), m = Math.round(a / 10 ** e * 10 ** (n - 1) * (1 + 1e-12)) / 10 ** (n - 1);
  if (m >= 10) { m = 1; e += 1; }
  const s = x < 0 ? '-' : '';
  if (e >= 4 || e < -2) return `${s}${m.toFixed(n - 1)}\\times10^{${e}}`;
  return s + (m * 10 ** e).toFixed(Math.max(0, n - 1 - e));
}
// 같은 값을 SVG 글자로(음수는 U+2212, 지수는 위 첨자 숫자).
export function sigText(x, n = 3) {
  const sup = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  return sig(x, n).replace(/\\times10\^\{(-?\d+)\}/, (_, k) => '×10' + [...k].map(c => sup[c]).join('')).replace('-', '−');
}
