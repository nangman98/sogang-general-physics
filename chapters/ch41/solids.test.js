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
  near(ledCurrent(1.5, 1.9, 100), 0);                // 문턱 아래
  near(ledCurrent(-5, 1.9, 100), 0);                 // 역방향 바이어스
  rel(ledCurrent(4.2, 3.4, 100), 0.008);
});
