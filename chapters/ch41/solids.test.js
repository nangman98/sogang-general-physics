import test from 'node:test';
import assert from 'node:assert/strict';
import { occupancy, dos, fermiEnergy, densityFromEF, occupied, occupiedArea, wavelength, ledCurrent } from './solids.js';

const rel = (x, y, e = 1e-3) => assert.ok(Math.abs(x - y) <= e * Math.abs(y), `${x} vs ${y}`);
const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) <= e, `${x} vs ${y}`);

// 손계산은 P(E) = 1/(e^{(E−E_F)/kT} + 1), k = 8.62×10⁻⁵ eV/K, 구리 E_F = 7.0 eV로 따로 했다.
test('occupancy probability (41.1.6), simulation settings', () => {
  rel(occupancy(7.1, 7.0, 1000), 0.23865);          // 기본값. x = 0.1/0.0862 = 1.1601, e^x = 3.1902
  near(occupancy(6.0, 7.0, 0), 1);                   // T = 0, E_F 아래
  near(occupancy(8.0, 7.0, 0), 0);                   // T = 0, E_F 위
  near(occupancy(7.0, 7.0, 0), 0.5);                 // T = 0, E = E_F
  rel(occupancy(8.0, 7.0, 1350), 1.853e-4);          // 끝값. x = 1/0.11637 = 8.5933
  rel(occupancy(6.0, 7.0, 1350), 1 - 1.853e-4, 1e-6);
  rel(occupancy(6.9, 7.0, 300), 0.97951);            // 중간값. x = −3.8670, e^x = 0.020917
  near(occupancy(7.0, 7.0, 500), 0.5);               // E = E_F이면 온도와 상관없이 0.5
});

test('occupancy is symmetric about E_F', () => {
  for (const T of [100, 700, 1350]) for (const d of [0.01, 0.05, 0.3]) near(occupancy(7 + d, 7, T) + occupancy(7 - d, 7, T), 1, 1e-12);
});

// 손계산 N(E) = 8√2 π m^{3/2} E^{1/2}/h³. 8√2π = 35.543, m^{3/2} = 8.6953×10⁻⁴⁶, h³ = 2.9143×10⁻¹⁰⁰,
// 그래서 J 단위 계수 1.0605×10⁵⁶, eV 단위로 바꾸면 ×(1.60×10⁻¹⁹)^{3/2} = 6.787×10²⁷ m⁻³ eV⁻¹ (eV)^{−1/2}.
test('density of states (41.1.5)', () => {
  rel(dos(7), 1.7957e28);                            // 6.787×10²⁷ × √7
  rel(dos(1), 6.787e27);
  rel(dos(16), 2.7148e28);
  near(dos(0), 0);
});

// E_F는 T = 0에서 넓이 (2/3)·6.787×10²⁷·E_F^{3/2} = n이 되는 값이다. 0.121로 반올림한 41.1.9와는 0.2% 안에서 같다.
test('Fermi energy from n (41.1.8, 41.1.9)', () => {
  rel(fermiEnergy(8.49e28), 7.0613);                 // 기본값 구리. (1.5·8.49e28/6.787e27)^{2/3} = 18.764^{2/3}
  rel(fermiEnergy(1e28), 1.6967);                    // slider 아래 끝
  rel(fermiEnergy(25e28), 14.507);                   // slider 위 끝
  rel(fermiEnergy(2.65e28), 3.2492);                 // 나트륨
  rel(fermiEnergy(18.1e28), 11.697);                 // 알루미늄
  // 41.1.9 그대로 0.121 h² n^{2/3}/m = 0.121 × 4.8251×10⁻³⁷ × 1.9314×10¹⁹ J = 7.049 eV
  rel(fermiEnergy(8.49e28), 7.049, 2.5e-3);
  rel(densityFromEF(fermiEnergy(5.86e28)), 5.86e28, 1e-9);
});

test('occupied states and the shaded area (41.1.7, 41.1.8)', () => {
  const EF = fermiEnergy(8.49e28);
  near(occupied(5, EF, 0), dos(5));
  near(occupied(8, EF, 0), 0);
  rel(occupied(EF, EF, 800), dos(EF) / 2);
  rel(occupiedArea(EF, 0), 8.49e28, 1e-9);           // T = 0이면 넓이가 n
  rel(occupiedArea(EF, 1000), 8.49e28, 1e-3);        // 온도를 올려도 넓이는 거의 그대로(E_F 근처 모서리만 둥글어짐)
  // E_F를 고정하면 넓이는 n(1 + (π²/8)(kT/E_F)²)쯤으로 조금 는다. n = 10²⁸, 3000 K이면 kT/E_F = 0.2586/1.6967 = 0.1524, 1 + 1.2337 × 0.02323 = 1.0287
  rel(occupiedArea(fermiEnergy(1e28), 3000), 1.0287e28, 2e-3);
  rel(occupiedArea(fermiEnergy(25e28), 3000), 25e28, 1e-3);
});

// 손계산 λ = hc/E_g = (6.63×10⁻³⁴)(3.00×10⁸)/(E_g × 1.60×10⁻¹⁹) = 1.989×10⁻²⁵ J·m / E_g.
test('LED wavelength (41.3.1)', () => {
  rel(wavelength(1.90), 654.28);                     // 기본값 1.989e-25/3.04e-19
  rel(wavelength(1.20), 1035.9);                     // slider 아래 끝
  rel(wavelength(3.40), 365.63);                     // slider 위 끝
  rel(wavelength(2.50), 497.25);                     // 중간
});

test('LED current with R = 100 Ω, threshold E_g/e', () => {
  rel(ledCurrent(3, 1.9, 100), 0.011);               // (3.0 − 1.90)/100
  rel(ledCurrent(5, 1.2, 100), 0.038);               // 끝값
  assert.ok(ledCurrent(1.5, 1.9, 100) < 1e-7);        // 문턱 아래(꺾임 폭 0.04 V라 0.04·ln(1 + e^{−10})/100 = 1.8×10⁻⁸ A)
  near(ledCurrent(-5, 1.9, 100), 0, 1e-12);          // 역방향 바이어스
  rel(ledCurrent(4.2, 3.4, 100), 0.008);
});

// ── 2026-12-08 다시 만든 시뮬레이션의 계산 ──
import { ladder, groundState, mcTry, levelCounts, excitedNow, excitedExpected, boxUnit, boxStates, topFilled, filledHist, fermi0121, LEDS, photonE, rng } from './solids.js';

// 점유 확률 시뮬레이션의 기대 들뜬 전자 수 Σ 6·P(E_F + 0.04i), i = 1…15. 손계산(계산기로 항마다 더함)
//  300 K  kT = 0.025860 eV  6/(e^{1.5468}+1) + 6/(e^{3.0936}+1) + … = 1.0542 + 0.2599 + 0.0574 + 0.0126 + 0.0028 + … = 1.387
//  1000 K kT = 0.0862 eV    2.3866 + 1.6213 + 1.1144 + 0.7470 + 0.4912 + 0.3194 + … = 7.511
//  1350 K kT = 0.11637 eV   합 10.558
test('excited electrons expected from P(E) (41.1.6) on the ladder', () => {
  const L = ladder();
  assert.equal(L.E.length, 31); assert.equal(L.N, 93); assert.equal(L.nSlots, 186);
  rel(excitedExpected(L, 300), 1.387, 2e-3);
  rel(excitedExpected(L, 1000), 7.511, 2e-3);
  rel(excitedExpected(L, 1350), 10.558, 2e-3);
  near(excitedExpected(L, 0), 0);
});

test('Monte Carlo occupancy approaches P(E) (41.1.6)', () => {
  const L = ladder(), st = groundState(L), r = rng(5);
  for (let i = 0; i < 4e5; i++) mcTry(st, L, 0, r);            // 0 K에서는 E_F 위로 하나도 오르지 않는다
  assert.equal(excitedNow(st, L), 0);
  const sum = new Array(L.E.length).fill(0);
  let n = 0, ex = 0;
  for (let i = 0; i < 3e6; i++) { mcTry(st, L, 1000, r); if (i > 2e5 && i % 200 === 0) { levelCounts(st, L).forEach((c, j) => { sum[j] += c; }); ex += excitedNow(st, L); n++; } }
  const occ = sum.map(v => v / (n * L.g));
  // 1000 K의 P(E) 손계산. E − E_F = 0, ±0.04, ±0.12, −0.4 eV에서 0.5, 0.3978/0.6022, 0.1858/0.8142, 0.9900
  for (const [j, p] of [[15, 0.5], [16, 0.3978], [14, 0.6022], [18, 0.1858], [12, 0.8142], [5, 0.9900]]) assert.ok(Math.abs(occ[j] - p) < 0.03, `${j} ${occ[j]} ${p}`);
  assert.ok(Math.abs(ex / n - 7.511) < 0.5, `${ex / n}`);
  // 자리마다 전자는 하나뿐이다
  const seen = new Set(st.at); assert.equal(seen.size, L.N);
});

// 점유 상태 밀도 시뮬레이션. L = 3.00 nm, h²/2mL² = (6.63e-34)²/(2·9.11e-31·9e-18)/1.60e-19 = 0.16754 eV
test('box states and the top filled energy', () => {
  rel(boxUnit(3e-9), 0.16754, 1e-3);
  const B = boxStates(3e-9, 16.5);
  assert.equal(B.list[0].k, 0);
  // 상태 수: k = 0 하나, k = 1 여섯, k = 2 열둘, k = 3 여덟
  assert.equal(topFilled(B, 2), 0);
  rel(topFilled(B, 14), 0.16754, 1e-3);          // 7상태 → k = 1
  rel(topFilled(B, 40), 3 * 0.16754, 1e-3);      // 1 + 6 + 12 = 19상태 < 20 → k = 3
  // 구리 n = 8.49e28 → N = n L³ = 2292. 맨 위 채운 에너지는 41.1.9 손계산 7.049 eV와 1 % 안에서 같다
  rel(topFilled(B, 2292), 7.049, 1e-2);
  rel(topFilled(B, 716), 3.249, 3e-2);           // 나트륨 2.65e28, 41.1.9 손계산 3.249 eV
  rel(topFilled(B, 6750), 14.505, 1e-2);         // n = 25e28 (slider 끝), 손계산 14.505 eV
  rel(fermi0121(8.49e28), 7.049, 1e-3);
  // 칸으로 센 전자 수의 합은 N
  assert.equal(filledHist(B, 2292, 0.5, 32).reduce((a, b) => a + b, 0), 2292);
  assert.equal(filledHist(B, 715, 0.5, 32).reduce((a, b) => a + b, 0), 715);
  // 6–8 eV 칸에서 센 수는 N(E) (41.1.5) 넓이 ∫N dE·L³ = (2/3)·6.787e27·(8^{1.5} − 6^{1.5})·2.7e-26 = 969와 6 % 안(껍질마다 상태가 몰려 칸 값이 흔들린다)
  const c = filledHist(B, 6750, 0.5, 32), cnt = c.slice(12, 16).reduce((a, b) => a + b, 0);
  assert.ok(Math.abs(cnt - 969) < 0.06 * 969, `${cnt}`);
});

test('LED photons are centred on E_g and give λ = hc/E_g (41.3.1)', () => {
  assert.equal(LEDS.length, 6);
  const r = rng(2);
  let s = 0; const N = 20000;
  for (let i = 0; i < N; i++) s += photonE(1.91, r);
  rel(1.989e-25 / (s / N * 1.60e-19) * 1e9, 1.989e-25 / (1.91 * 1.60e-19) * 1e9, 2e-3);   // 651.0 nm
  rel(wavelength(1.42), 875.4);                     // 1번 LED 1.989e-25/(1.42·1.6e-19)
  rel(wavelength(3.10), 401.0);                     // 6번 LED
  // 곧은 부분을 늘이면 ℰ = E_g/e에서 0. ℰ = 3.0 V와 4.0 V의 전류로 그은 직선의 x 절편
  const i3 = ledCurrent(3, 1.91, 100), i4 = ledCurrent(4, 1.91, 100);
  rel(3 - i3 / ((i4 - i3) / 1), 1.91, 1e-3);
});
