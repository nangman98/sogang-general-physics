// 41장 계산 모듈(DOM 없음). 화면 맨 위 식 옆에 적은 상수 값만 쓴다.
// 에너지는 eV, 온도는 K, 수 밀도는 m⁻³, 파장은 nm, 전류는 A다.
export const K_B = 8.62e-5;     // 볼츠만 상수 k (eV/K)
export const H = 6.63e-34;      // 플랑크 상수 h (J·s)
export const M_E = 9.11e-31;    // 전자 질량 m (kg)
export const EV = 1.60e-19;     // 1 eV (J)
export const C = 3.00e8;        // 빛의 속력 c (m/s)

// 점유 확률 P(E) = 1/(e^{(E − E_F)/kT} + 1) (41.1.6). T = 0이면 E_F 아래 1, 위 0, E = E_F에서 0.5다.
export function occupancy(E, EF, T) {
  const d = E - EF;
  if (T <= 0) return d < 0 ? 1 : d > 0 ? 0 : 0.5;
  const x = d / (K_B * T);
  if (x > 700) return 0;
  return 1 / (Math.exp(x) + 1);
}

// 상태 밀도 N(E) = 8√2 π m^{3/2} E^{1/2}/h³ (41.1.5). E는 eV, 값은 m⁻³ eV⁻¹.
export const DOS = 8 * Math.SQRT2 * Math.PI * M_E ** 1.5 / H ** 3 * EV ** 1.5;   // N(E) = DOS √E
export const dos = E => (E > 0 ? DOS * Math.sqrt(E) : 0);

// 페르미 에너지. T = 0에서 E_F까지 N(E)를 더한 넓이가 n이라는 조건 n = (2/3)·DOS·E_F^{3/2} (41.1.8)에서 구한다.
// 이 식을 풀어 쓰면 E_F = (3/(16√2 π))^{2/3} h² n^{2/3}/m이고 계수 0.1212…를 교재는 0.121로 적는다 (41.1.9).
// 계수를 반올림하지 않아야 칠한 넓이가 n과 같게 나온다. eV 단위.
export const fermiEnergy = n => (1.5 * n / DOS) ** (2 / 3);
export const densityFromEF = EF => 2 / 3 * DOS * EF ** 1.5;

// 점유 상태 밀도 N_o(E) = N(E) P(E) (41.1.7)
export const occupied = (E, EF, T) => dos(E) * occupancy(E, EF, T);

// 칠한 넓이 ∫ N_o(E) dE (m⁻³). E_F는 고정한다. E_F − 40kT 아래는 P = 1로 보고 ∫ N(E) dE = (2/3)·DOS·E^{3/2}로 더하고,
// 그 위 E_F + 40kT까지는 심프슨 법칙으로 더한다. T = 0이면 E_F까지 (2/3)·DOS·E_F^{3/2}이다.
export function occupiedArea(EF, T, steps = 2000) {
  if (T <= 0) return 2 / 3 * DOS * EF ** 1.5;
  const a = Math.max(0, EF - 40 * K_B * T), b = EF + 40 * K_B * T, h = (b - a) / steps;
  let s = occupied(a, EF, T) + occupied(b, EF, T);
  for (let i = 1; i < steps; i++) s += (i % 2 ? 4 : 2) * occupied(a + i * h, EF, T);
  return 2 / 3 * DOS * a ** 1.5 + s * h / 3;
}

// 발광 다이오드의 빛 파장 λ = hc/E_g (41.3.1), nm.
export const wavelength = Eg => H * C / (Eg * EV) * 1e9;

// 저항 R과 전지 ℰ에 이은 p-n 접합의 전류(A). 접합은 순방향 전압이 E_g/e 가까이 이르러야 전류를 흘리고,
// 그 뒤에는 접합 전압이 E_g/e 근처에 머문다고 본다(문턱 전압 모형). 문턱의 꺾임은 폭 s(V)로 매끄럽게 했다:
// I = (s/R) ln(1 + e^{(ℰ − E_g/e)/s}). ℰ가 문턱보다 충분히 크면 I = (ℰ − E_g/e)/R이라 곧은 부분을 늘이면 ℰ = E_g/e에서 0이 된다.
// 역방향 바이어스(ℰ < 0)에서는 거의 0이다.
export function ledCurrent(emf, Eg, R, s = 0.04) {
  const x = (emf - Eg) / s;
  return s * (x > 30 ? x : Math.log1p(Math.exp(x))) / R;
}
// 색을 모르는 LED 여섯 개의 에너지 간격 E_g (eV). 갈륨 비소(적외선)부터 질화 갈륨 계열(자외선 가까이)까지의 값이다.
export const LEDS = [1.42, 1.91, 2.10, 2.25, 2.70, 3.10];
// LED가 내는 광자 하나의 에너지(eV). 결합하는 전자와 양공의 에너지가 조금씩 달라 E_g 둘레로 퍼진다(표준 편차 sd).
export function photonE(Eg, rand, sd = 0.04) {
  const u = Math.max(1e-12, rand()), v = rand();
  return Eg + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
// 씨앗을 주는 난수(mulberry32)
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── 점유 확률 시뮬레이션의 몬테카를로(2026-12-08) ──
// E_F 둘레에 간격 dE인 준위 2·half + 1개를 두고 준위마다 자리 g개(같은 에너지 상태)를 둔다. 전자는 E_F 아래 준위를 모두 채우고
// E_F 준위의 자리 절반을 채운 수(g·half + g/2)다. 위아래가 대칭이라 이 전자 수에서 화학 퍼텐셜이 E_F에 머문다.
export function ladder({ EF = 7.0, dE = 0.04, half = 15, g = 6 } = {}) {
  const E = Array.from({ length: 2 * half + 1 }, (_, i) => +(EF + (i - half) * dE).toFixed(6));
  return { EF, dE, half, g, E, nSlots: E.length * g, N: g * half + g / 2 };
}
// 바닥 상태(0 K). who[자리] = 전자 번호(빈자리 −1), at[전자] = 자리. 자리 번호는 준위 i의 j번째 자리가 i·g + j.
export function groundState(L) {
  const who = new Int32Array(L.nSlots).fill(-1), at = new Int32Array(L.N);
  for (let e = 0; e < L.N; e++) { at[e] = e; who[e] = e; }
  const empty = [];
  for (let s = L.N; s < L.nSlots; s++) empty.push(s);
  return { who, at, empty };
}
export const slotLevel = (L, s) => Math.floor(s / L.g);
// 몬테카를로 한 번. 전자 하나와 빈자리 하나를 무작위로 골라 옮기려 한다. 에너지가 ΔE만큼 오르면 확률 e^{−ΔE/kT}로만,
// 내려가거나 같으면 늘 옮긴다(격자와 에너지를 주고받음). 빈자리로만 옮기므로 한 자리에 전자는 하나뿐이다(파울리 배타 원리).
// 옮겼으면 [전자, 처음 자리, 새 자리], 아니면 null.
export function mcTry(st, L, T, rand) {
  const e = Math.floor(rand() * L.N), k = Math.floor(rand() * st.empty.length), from = st.at[e], to = st.empty[k];
  const dE = L.E[slotLevel(L, to)] - L.E[slotLevel(L, from)];
  if (dE > 0 && (T <= 0 || rand() >= Math.exp(-dE / (K_B * T)))) return null;
  st.at[e] = to; st.who[to] = e; st.who[from] = -1; st.empty[k] = from;
  return [e, from, to];
}
// 준위마다 지금 찬 자리 수
export function levelCounts(st, L) {
  const c = new Array(L.E.length).fill(0);
  for (let e = 0; e < L.N; e++) c[slotLevel(L, st.at[e])]++;
  return c;
}
// E_F보다 위 준위에 있는 전자 수(지금)와 교재 식으로 기대하는 값 Σ g·P(E_i) (E_i > E_F)
export const excitedNow = (st, L) => { let n = 0; for (let e = 0; e < L.N; e++) if (slotLevel(L, st.at[e]) > L.half) n++; return n; };
export const excitedExpected = (L, T) => L.E.slice(L.half + 1).reduce((s, E) => s + L.g * occupancy(E, L.EF, T), 0);

// ── 점유 상태 밀도 시뮬레이션의 상자 속 상태(2026-12-08) ──
// 한 변 L(m)인 정육면체 상자에 주기 경계 조건을 두면 허용 상태는 정수 세 개 (n_x, n_y, n_z)로 정해지고
// 에너지는 E = (h²/2mL²)(n_x² + n_y² + n_z²)다. 상태마다 전자 두 개(스핀 위·아래)가 들어간다.
// 벽에서 파동 함수가 0인 상자(양의 정수만)는 이 크기에서 벽 효과로 E_F가 10 % 넘게 높게 나와 교재 식과 견주기 어려워 주기 경계를 쓴다.
export const boxUnit = L => H * H / (2 * M_E * L * L) / EV;   // eV
// 에너지가 Emax(eV) 아래인 상태를 에너지 순으로. 같은 에너지 안에서는 (n_x, n_y, n_z) 사전 순.
export function boxStates(L, Emax) {
  const u = boxUnit(L), K = Math.floor(Emax / u), m = Math.floor(Math.sqrt(K)), out = [];
  for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) for (let z = -m; z <= m; z++) {
    const k = x * x + y * y + z * z;
    if (k <= K) out.push({ k, x, y, z });
  }
  out.sort((a, b) => a.k - b.k || a.x - b.x || a.y - b.y || a.z - b.z);
  return { u, list: out };
}
// 전자 N개를 아래부터 채웠을 때 맨 위 전자가 든 상태의 에너지(eV). N = 0이면 0.
export const topFilled = (B, N) => (N > 0 ? B.list[Math.ceil(N / 2) - 1].k * B.u : 0);
// 채운 전자를 에너지 칸(폭 bin eV, 칸 nb개)으로 센다. 칸 [i·bin, (i+1)·bin).
export function filledHist(B, N, bin, nb) {
  const c = new Array(nb).fill(0);
  for (let s = 0; s < Math.ceil(N / 2); s++) {
    const i = Math.floor(B.list[s].k * B.u / bin + 1e-9);
    if (i < nb) c[i] += Math.min(2, N - 2 * s);
  }
  return c;
}
// 교재 식 41.1.9 그대로 E_F = 0.121 h² n^{2/3}/m (eV)
export const fermi0121 = n => 0.121 * H * H * n ** (2 / 3) / M_E / EV;
