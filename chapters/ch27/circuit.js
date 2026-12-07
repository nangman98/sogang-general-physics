// 27장 시뮬레이션 계산(DOM 없음). 교재 식 27.1.2–27.1.16 (단일 고리), 27.1.7, 27.2.7 (등가 저항), 27.4.3–27.4.10 (RC 회로).

// 내부 저항 r인 실제 전지(기전력 E)에 저항 R을 이은 단일 고리 회로.
// (27.1.4) i = E/(R + r), (27.1.13) V = E − ir, (27.1.14) P = iV, (27.1.16) P_r = i²r
export function singleLoop(E, r, R) {
  const i = E / (R + r), V = E - i * r;
  return { i, V, P: i * V, Pr: i * i * r, PR: i * i * R };
}

// 점 a에서 시계 방향으로 회로를 돌며 만나는 전위(V_a = 0 기준). 전지(E만큼 오름) → 내부 저항 r(ir만큼 내림) → 점 b → 저항 R(iR만큼 내림) → a.
// 반환하는 마디는 [이름, 전위]이고 마지막은 다시 a다. 고리 법칙(27.1.3)에 따라 마지막 전위는 0이다.
export function loopPotentials(E, r, R) {
  const { i } = singleLoop(E, r, R);
  return [['a', 0], ['E+', E], ['b', E - i * r], ['R+', E - i * r], ['a', E - i * r - i * R]];
}

// 등가 저항. (27.1.7) 직렬 R_eq = ΣR_j, (27.2.7) 병렬 1/R_eq = Σ1/R_j
export const seriesEq = Rs => Rs.reduce((s, R) => s + R, 0);
export const parallelEq = Rs => 1 / Rs.reduce((s, R) => s + 1 / R, 0);

// 이상적인 전지(기전력 E)에 저항들을 병렬('parallel')이나 직렬('series')로 이은 회로.
// 병렬이면 가지마다 V_j = E, i_j = E/R_j, 직렬이면 모두 같은 i = E/R_eq, V_j = iR_j.
export function network(E, Rs, mode) {
  const Req = mode === 'parallel' ? parallelEq(Rs) : seriesEq(Rs), i = E / Req;
  const parts = Rs.map(R => (mode === 'parallel' ? { V: E, i: E / R } : { V: i * R, i }));
  return { Req, i, parts };
}

// RC 회로. 스위치가 'a'이면 충전(27.4.3), 'b'이면 방전(27.4.9)이다. 처음 전하 q에서 dt만큼 지난 전하(정확한 해).
// 충전 q(t) = CE + (q₀ − CE)e^{−t/RC} (q₀ = 0이면 27.4.4), 방전 q(t) = q₀e^{−t/RC} (27.4.10)
export const tau = (R, C) => R * C;   // (27.4.7)
export function rcAdvance(q, sw, E, R, C, dt) {
  const qf = sw === 'a' ? C * E : 0;
  return qf + (q - qf) * Math.exp(-dt / (R * C));
}
// 전류 i = dq/dt. 충전 (E − q/C)/R (q = 0에서 27.4.5), 방전 −q/RC (27.4.11의 꼴)
export const rcCurrent = (q, sw, E, R, C) => (sw === 'a' ? (E - q / C) / R : -q / (R * C));
export const charge = (t, E, R, C) => C * E * (1 - Math.exp(-t / (R * C)));     // (27.4.4)
export const chargeCurrent = (t, E, R, C) => (E / R) * Math.exp(-t / (R * C)); // (27.4.5)
export const discharge = (t, q0, R, C) => q0 * Math.exp(-t / (R * C));          // (27.4.10)

// 유효숫자 n자리. |x| ≥ 10⁴ 또는 0 < |x| < 10⁻²이면 지수 표기. tex는 KaTeX 글, txt는 SVG 글(음수는 U+2212, 위 첨자 숫자).
export function sig(x, n = 3) {
  if (!Number.isFinite(x) || x === 0) return { m: '0', e: null };
  const r = +x.toPrecision(n), a = Math.abs(r);
  if (a >= 1e4 || a < 1e-2) { const [m, e] = x.toExponential(n - 1).split('e'); return { m, e: +e }; }
  return { m: a >= 10 ** (n - 1) ? String(Math.round(r)) : r.toFixed(n - 1 - Math.floor(Math.log10(a) + 1e-9)), e: null };
}
export const sigTex = (x, n = 3) => { const { m, e } = sig(x, n); return e === null ? m : `${m}\\times10^{${e}}`; };
const SUP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
export const sigTxt = (x, n = 3) => {
  const { m, e } = sig(x, n), mm = m.replace('-', '−');
  return e === null ? mm : `${mm}×10${String(e).split('').map(c => SUP[c]).join('')}`;
};
