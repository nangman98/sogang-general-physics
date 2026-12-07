import test from 'node:test';
import assert from 'node:assert/strict';
import { E_CH, EV, MP, ME, K, plateV, release, pointV, pointE, pathWork, pairU, systemU } from './epot.js';

const near = (x, y, rel = 1e-3, abs = 1e-12) => assert.ok(Math.abs(x - y) <= Math.max(abs, rel * Math.abs(y)), `${x} vs ${y}`);
const nC = 1e-9;

test('released particle between plates, ΔK = −qΔV (24.1.3, 24.1.9)', () => {
  // 양성자, ΔV = 500 V(기본값), d = 5 cm: 끝에서 K = 500 eV, U = 0, 걸리는 시간 0.323 μs
  const p = release(E_CH, MP, 500, 0.05), e0 = p.at(0), e1 = p.at(p.T);
  near(p.T, 3.2287e-7);
  near(e0.U / EV, 500); near(e0.K, 0, 1e-3, 1e-30); near(e0.V, 500);
  near(e1.K / EV, 500); near(e1.U / EV, 0, 1e-3, 1e-9); near(e1.x, 0.05);
  near((e1.K - e0.K) / EV, -1 * (e1.V - e0.V));          // ΔK = −qΔV, q = +e
  const h = p.at(p.T / Math.SQRT2);                       // 가운데(x = d/2)
  near(h.x, 0.025); near(h.V, 250); near(h.K / EV, 250);
  // 끝값 ΔV = 10 V 양성자: 2.28 μs
  near(release(E_CH, MP, 10, 0.05).T, 2.2830e-6);
  // 전자, ΔV = 1000 V(끝값): 오른쪽 판(0 V)에서 출발해 왼쪽 판(1000 V)으로. U는 0에서 −1000 eV로, K는 1000 eV로
  const q = release(-E_CH, ME, 1000, 0.05), a0 = q.at(0), a1 = q.at(q.T);
  near(q.T, 5.3323e-9); near(a0.x, 0.05); near(a0.U, 0, 1e-3, 1e-30);
  near(a1.x, 0, 1e-3, 1e-12); near(a1.V, 1000); near(a1.U / EV, -1000); near(a1.K / EV, 1000);
  near(release(-E_CH, ME, 250, 0.05).T, 1.06646e-8);   // 중간값
  near(plateV(500, 0.05, 0.01), 400);
});

test('potential of point charges (24.3.5, 24.3.6)', () => {
  near(pointV([{ q: 5 * nC, x: 0, y: 0 }], 0.05, 0), 899.0);
  near(pointV([{ q: -5 * nC, x: 0, y: 0 }], 0, 0.05), -899.0);
  near(pointV([{ q: 5 * nC, x: 0, y: 0 }, { q: -5 * nC, x: 0.18, y: 0.04 }], 0.06, 0), 393.806);
  near(pointV([{ q: 5 * nC, x: 0, y: 0 }, { q: 0, x: 0.1, y: 0 }], 0.1, 0.0), 449.5);   // 빈 전하(0 nC)는 보태지 않는다
  const [ex, ey] = pointE([{ q: 1 * nC, x: 0, y: 0 }], 0.03, 0.04);
  near(ex, 8.99e9 * 1e-9 / 0.0025 * 0.6); near(ey, 8.99e9 * 1e-9 / 0.0025 * 0.8);
});

test('work along a path does not depend on the path (24.2.4)', () => {
  const ch = [{ q: 5 * nC, x: 0, y: 0 }], Ef = (x, y) => pointE(ch, x, y);
  // 3 cm에서 6 cm로 곧게, 또는 돌아서. W = q0 k q (1/0.03 − 1/0.06) = 7.49×10⁻⁷ J
  near(pathWork(1 * nC, [[0.03, 0], [0.06, 0]], Ef), 7.4917e-7);
  near(pathWork(1 * nC, [[0.03, 0], [0, 0.03], [-0.04, 0.02], [0, -0.06]], Ef), 7.4917e-7, 2e-3);
  // 등퍼텐셜면(원) 위를 도는 경로는 0
  const arc = Array.from({ length: 50 }, (_, i) => [0.04 * Math.cos(i * 0.06), 0.04 * Math.sin(i * 0.06)]);
  near(pathWork(1 * nC, arc, Ef), 0, 1e-3, 1e-11);
  // 균일한 전기장 1000 V/m, 전기력선을 따라 5 cm: W = q0 E Δx = 5×10⁻⁸ J, ΔV = −50 V (24.2.7)
  near(pathWork(1 * nC, [[0, 0], [0.05, 0]], () => [1000, 0]), 5e-8);
  near(pathWork(1 * nC, [[0, 0], [0, 0.07]], () => [1000, 0]), 0, 1e-3, 1e-20);
});

test('potential energy of a system of charges (24.7.4)', () => {
  near(pairU(3 * nC, 2 * nC, 0.05), 1.0788e-6);
  near(pairU(3 * nC, -4 * nC, 0.04), -2.697e-6);
  const s = systemU([{ q: 3 * nC, x: 0, y: 0 }, { q: 2 * nC, x: 0.05, y: 0 }, { q: -4 * nC, x: 0, y: 0.04 }]);
  // r23 = √(0.05² + 0.04²) = 0.0640 m
  near(s.pairs[2].r, 0.064031);
  near(s.U, 1.0788e-6 - 2.697e-6 + 8.99e9 * 2e-9 * -4e-9 / 0.064031);
  // 순서를 바꿔 놓아도 같다
  const t = systemU([{ q: -4 * nC, x: 0, y: 0.04 }, { q: 3 * nC, x: 0, y: 0 }, { q: 2 * nC, x: 0.05, y: 0 }]);
  near(t.U, s.U);
  near(K, 8.99e9);
});
