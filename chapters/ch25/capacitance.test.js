import test from 'node:test';
import assert from 'node:assert/strict';
import { EPS0, parallelPlate, charge, fieldOf, energy, parallel, series, withDielectric, plates, network, partlyFilled, SOLIDS, sig, sigText } from './capacitance.js';

const near = (x, y, r = 1e-9) => assert.ok(Math.abs(x - y) <= r * Math.abs(y) + 1e-30, `${x} vs ${y}`);

test('parallel-plate capacitance (25.2.7)', () => {
  near(EPS0, 8.85e-12);
  near(parallelPlate(0.02, 0.004), 4.425e-11);     // 200 cm², 4 mm (default)
  near(parallelPlate(0.005, 0.01), 4.425e-12);     // 50 cm², 10 mm (smallest)
  near(parallelPlate(0.04, 0.0005), 7.08e-10);     // 400 cm², 0.5 mm (largest)
  near(charge(4.425e-11, 12), 5.31e-10);           // (25.1.1)
  near(fieldOf(5.31e-10, 0.02), 3000);             // (25.2.5) equals V/d = 12/0.004
  near(energy(5.31e-10, 4.425e-11), 3.186e-9);     // (25.4.1) = CV²/2
});

test('battery connected or disconnected (25.1.1, 25.2.5, 25.4.1)', () => {
  const on = plates({ A: 0.02, d: 0.004, Vb: 12, connected: true });
  near(on.C, 4.425e-11); near(on.q, 5.31e-10); near(on.V, 12); near(on.E, 3000); near(on.U, 3.186e-9);
  // disconnect, then double the gap: q and E stay, V and U double
  const off = plates({ A: 0.02, d: 0.008, Vb: 0, connected: false, qHeld: 5.31e-10 });
  near(off.C, 2.2125e-11); near(off.q, 5.31e-10); near(off.V, 24); near(off.E, 3000); near(off.U, 6.372e-9);
  // connected, largest A and V, smallest d
  const big = plates({ A: 0.04, d: 0.0005, Vb: 24, connected: true });
  near(big.q, 1.6992e-8); near(big.E, 48000); near(big.U, 2.0390e-7, 1e-4);
  const zero = plates({ A: 0.01, d: 0.002, Vb: 0, connected: true });
  near(zero.q, 0); near(zero.E, 0); near(zero.U, 0);
});

test('capacitors in parallel and in series (25.3.1, 25.3.2)', () => {
  const uF = 1e-6;
  const p = network([2 * uF, 4 * uF, 6 * uF], 12, 'parallel');
  near(p.Ceq, 12e-6); near(p.q[0], 24e-6); near(p.q[1], 48e-6); near(p.q[2], 72e-6);
  assert.deepEqual(p.V, [12, 12, 12]);
  const s = network([2 * uF, 4 * uF, 6 * uF], 12, 'series');
  near(s.Ceq, 1.0909091e-6, 1e-7); near(s.q[2], 13.090909e-6, 1e-7);
  near(s.V[0], 6.5454545, 1e-7); near(s.V[1], 3.2727273, 1e-7); near(s.V[2], 2.1818182, 1e-7);
  near(s.V[0] + s.V[1] + s.V[2], 12);
  const s1 = network([uF, uF, uF], 24, 'series');
  near(s1.Ceq, 0.33333333e-6, 1e-7); near(s1.q[0], 8e-6); near(s1.V[1], 8);
  const p10 = network([10 * uF, 10 * uF, 10 * uF], 24, 'parallel');
  near(p10.Ceq, 30e-6); near(p10.q[0], 240e-6);
  for (const Cs of [[1, 7, 3], [9, 2, 5], [4, 4, 10]]) assert.ok(series(Cs) < Math.min(...Cs));
  near(parallel([1, 2, 3]), 6);
});

test('capacitor with a dielectric (25.5.2)', () => {
  const Cair = parallelPlate(0.01, 0.005);
  near(Cair, 1.77e-11);
  near(withDielectric(4.7, Cair), 8.319e-11);                 // Pyrex, filled
  near(partlyFilled(4.7, 1, 0.01, 0.005), 8.319e-11);
  near(partlyFilled(6.5, 0, 0.01, 0.005), 1.77e-11);          // slab out
  near(partlyFilled(2.6, 0.5, 0.01, 0.005), 3.186e-11);       // half in: Cair (2.6 + 1)/2
  // battery removed: q stays, V drops to 1/κ (porcelain)
  near(5.31e-10 / withDielectric(6.5, Cair), (5.31e-10 / Cair) / 6.5);
  assert.deepEqual(SOLIDS.map(s => s.kappa), [2.6, 3.5, 4.7, 5.4, 6.5]);
});

test('three significant figures', () => {
  assert.equal(sig(3000), '3000');
  assert.equal(sig(12000), '1.20\\times10^{4}');
  assert.equal(sig(0.0053), '5.30\\times10^{-3}');
  assert.equal(sig(0.0531), '0.0531');
  assert.equal(sig(9.996), '10.0');
  assert.equal(sig(-2.5), '-2.50');
  assert.equal(sig(0), '0');
  assert.equal(sigText(-1.2e-5), '−1.20×10⁻⁵');
  assert.equal(sigText(44.25), '44.3');
});

test('25-1 C = q/V from the two meters, record axes (25.2.7)', () => {
  // 전하계 q와 전압계 V로 구한 C. 기본값 A = 200 cm², d = 4 mm, V = 12 V: q = 0.531 nC, C = 44.3 pF
  const a = plates({ A: 0.02, d: 0.004, Vb: 12, connected: true });
  near(a.q, 5.31e-10); near(a.q / a.V, 4.425e-11);
  // 끝값 A = 50 cm², d = 10 mm, V = 0.5 V: q = 2.21 pC, C = 4.43 pF
  const b = plates({ A: 0.005, d: 0.01, Vb: 0.5, connected: true });
  near(b.q, 2.2125e-12); near(b.q / b.V, 4.425e-12);
  // A/d 축에서 기울기는 ε0: A/d = 80 m(400 cm², 0.5 mm)이면 C = 708 pF
  const c = plates({ A: 0.04, d: 0.0005, Vb: 24, connected: true });
  near(c.q / c.V / 80, 8.85e-12);
});

test('25-2 C_eq = (charge from the battery)/V (25.3.1, 25.3.2)', () => {
  const uF = 1e-6, qBat = (Cs, V, mode) => { const n = network(Cs, V, mode); return mode === 'parallel' ? n.q.reduce((s, q) => s + q, 0) : n.q[0]; };
  // 병렬 2, 4, 6 μF, 12 V: 전지가 내보낸 전하 144 μC, q/V = 12.0 μF, 전압계는 모두 12 V
  near(qBat([2 * uF, 4 * uF, 6 * uF], 12, 'parallel'), 144e-6);
  near(qBat([2 * uF, 4 * uF, 6 * uF], 12, 'parallel') / 12, 12e-6);
  // 직렬 2, 4, 6 μF, 12 V: 13.1 μC, q/V = 1.09 μF, 전하계는 모두 13.1 μC, 전압계 6.55, 3.27, 2.18 V
  const s = network([2 * uF, 4 * uF, 6 * uF], 12, 'series');
  near(qBat([2 * uF, 4 * uF, 6 * uF], 12, 'series'), 13.090909e-6, 1e-7);
  assert.ok(s.q.every(q => Math.abs(q - s.q[0]) < 1e-15));
  near(s.V[0], 6.5454545, 1e-7);
  // 끝값: 직렬 1, 10, 10 μF, 24 V → 1/(1 + 0.1 + 0.1) = 0.8333 μF, 20.0 μC
  near(qBat([uF, 10 * uF, 10 * uF], 24, 'series') / 24, 0.83333333e-6, 1e-7);
  // 끝값: 병렬 10, 10, 10 μF, 0.5 V → 30 μF, 15 μC
  near(qBat([10 * uF, 10 * uF, 10 * uF], 0.5, 'parallel'), 15e-6);
});
