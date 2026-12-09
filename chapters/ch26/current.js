// 26장 시뮬레이션 계산(DOM 없음). 교재 식 26.2.2, 26.2.4 (전류 밀도), 26.3.1, 26.3.9, 26.3.10 (저항, 비저항),
// 26.4.2, 26.4.5 (자유 전자 모형). 단위는 모두 SI다.
export const E_CHARGE = 1.60e-19;   // C
export const M_E = 9.11e-31;        // kg, 전자 질량
export const N_CU = 8.49e28;        // m⁻³, 구리의 전도 전자 수 밀도 (교재 표 26.5.1)
export const T0 = 293;              // K, 표 26.3.1의 기준 온도(20 °C)

export const currentDensity = (n, vd, e = E_CHARGE) => n * e * vd;   // (26.2.4) J = (ne) v_d
export const current = (J, A) => J * A;                               // (26.2.2) J = i / A
export const resistance = (rho, L, A) => rho * L / A;                 // (26.3.9) R = ρ L / A
export const ohmCurrent = (V, R) => V / R;                            // (26.3.1) R = V / i
export const rhoAt = (rho0, alpha, T, T0_ = T0) => rho0 * (1 + alpha * (T - T0_));   // (26.3.10)
export const driftSpeed = (E, tau, e = E_CHARGE, m = M_E) => e * E * tau / m;       // (26.4.2) v_d = eEτ/m
export const rhoFree = (tau, n = N_CU, e = E_CHARGE, m = M_E) => m / (e * e * n * tau);   // (26.4.5) ρ = m/(e²nτ)

// 금속의 20 °C 비저항 ρ (Ω·m)와 비저항의 온도 계수 α (K⁻¹) (교재 표 26.3.1).
export const METALS = [
  { key: 'silver', name: '은 (silver)', rho: 1.62e-8, alpha: 4.1e-3 },
  { key: 'copper', name: '구리 (copper)', rho: 1.69e-8, alpha: 4.3e-3 },
  { key: 'gold', name: '금 (gold)', rho: 2.35e-8, alpha: 4.0e-3 },
  { key: 'aluminum', name: '알루미늄 (aluminum)', rho: 2.75e-8, alpha: 4.4e-3 },
  { key: 'manganin', name: '망가닌 (manganin)', rho: 4.82e-8, alpha: 0.002e-3 },
  { key: 'tungsten', name: '텅스텐 (tungsten)', rho: 5.25e-8, alpha: 4.5e-3 },
  { key: 'iron', name: '철 (iron)', rho: 9.68e-8, alpha: 6.5e-3 },
  { key: 'platinum', name: '백금 (platinum)', rho: 10.6e-8, alpha: 3.9e-3 },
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

// 26-1 "전류와 유동 속력" 시뮬레이션의 운반자 모형. 구리 도선 한 토막(길이 L, 단면적 A)을 옆에서 본 상자 속에 점을 고르게 뿌린다.
// 점 하나는 운반자 DOT_N개를 나타낸다(점 수 밀도 DOT_DENSITY). 점은 무작위 방향으로 빠르기 u로 가다가 평균 tau마다 방향을 바꾸고
// 여기에 유동 속도 v_d(양전하는 +x, 전자는 −x)가 더해진다. x는 주기 경계(오른쪽 끝을 나가면 왼쪽 끝으로)이고 y는 벽에서 튕긴다.
export const DOT_DENSITY = 4e9;                       // 점 수 / m³ (1 mm³에 4개)
export const DOT_N = N_CU / DOT_DENSITY;              // 점 하나의 운반자 수
export const DOT_Q = DOT_N * E_CHARGE;                // 점 하나의 전하 크기 (C)
export function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export function carrierBox({ A, L, seed = 7, u, tau }) {
  const D = 2 * Math.sqrt(A / Math.PI), n = Math.max(1, Math.round(DOT_DENSITY * A * L)), rnd = mulberry(seed), P = [];
  for (let i = 0; i < n; i++) { const a = rnd() * 2 * Math.PI; P.push({ x: rnd() * L, y: (rnd() - 0.5) * D, vx: u * Math.cos(a), vy: u * Math.sin(a), t: -Math.log(1 - rnd()) * tau }); }
  return { P, L, D, A, rnd, u, tau };
}
// dt만큼 움직이고 가운데 단면(x = L/2)을 +x로 지난 점 수 − −x로 지난 점 수를 돌려준다.
export function stepCarriers(b, dt, vdx) {
  const { P, L, D, rnd, u, tau } = b, lo = -D / 2, hi = D / 2, xc = L / 2;
  let net = 0;
  for (const p of P) {
    p.t -= dt;
    if (p.t <= 0) { const a = rnd() * 2 * Math.PI; p.vx = u * Math.cos(a); p.vy = u * Math.sin(a); p.t = -Math.log(1 - rnd()) * tau; }
    const x0 = p.x;
    p.x += (p.vx + vdx) * dt; p.y += p.vy * dt;
    if (p.y < lo) { p.y = 2 * lo - p.y; p.vy = -p.vy; } else if (p.y > hi) { p.y = 2 * hi - p.y; p.vy = -p.vy; }
    if (x0 < xc && p.x >= xc) net++; else if (x0 >= xc && p.x < xc) net--;
    if (p.x >= L) p.x -= L; else if (p.x < 0) p.x += L;
  }
  return net;
}

// 26-3 "옴의 법칙" 시뮬레이션의 자유 전자 모형(26.4). 전자 n개가 평균 자유 시간 tau(지수 분포)마다 이온과 충돌해 무작위 방향의
// 열운동 속도로 다시 출발하고, 충돌 사이에는 a = −eE/m (26.4.1)로 가속된다. 열운동 부분은 평균이 0이라서 유동 속도는
// 충돌 뒤 전기장이 더해 준 속도 a·(마지막 충돌 뒤 지난 시간)의 평균으로 잰다. 충돌 수를 세어 평균 자유 시간도 잰다.
export function drudeGas({ n = 300, tau, seed = 11 }) {
  const rnd = mulberry(seed), P = [];
  for (let i = 0; i < n; i++) { const th = rnd() * 2 * Math.PI; P.push({ th, age: -Math.log(1 - rnd()) * tau, next: -Math.log(1 - rnd()) * tau }); }   // 마지막 충돌 뒤 시간도 평형 분포(평균 τ인 지수 분포)에서 뽑는다(2026-12-09, 처음 측정이 낮게 나오지 않게)
  return { P, tau, rnd, T: 0, hits: 0, ageSum: 0, samples: 0 };
}
// 실제 시간 dt만큼 진행. 진행 뒤 모든 전자의 나이(마지막 충돌 뒤 시간)를 표본으로 더한다.
export function stepDrude(g, dt) {
  const { P, rnd } = g;
  for (const p of P) {
    let left = dt;
    while (p.next <= left) { left -= p.next; p.age = 0; p.th = rnd() * 2 * Math.PI; p.next = -Math.log(1 - rnd()) * g.tau; g.hits++; }
    p.next -= left; p.age += left;
    g.ageSum += p.age; g.samples++;
  }
  g.T += dt;
}
export const resetDrude = g => { g.T = 0; g.hits = 0; g.ageSum = 0; g.samples = 0; };
export const tauMeasured = g => (g.hits ? g.P.length * g.T / g.hits : null);              // 잰 평균 자유 시간
export const driftMeasured = (g, a) => (g.samples ? a * g.ageSum / g.samples : null);    // 잰 유동 속도(가속도 a 방향)
