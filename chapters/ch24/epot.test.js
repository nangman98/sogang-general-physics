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

import { crossing, handWork, fromFar, stepCharges, kinetic } from './epot.js';
import { upTo, slopeThroughOrigin } from './recplot.js';

test('24-1 particle released between plates, measured at the gate (24.1.9)', () => {
  // 양성자, ΔV = 500 V, d = 5 cm, 왼쪽 판에서 출발: |qΔV| = 500 eV, v = √(2K/m) = 3.097×10⁵ m/s
  const a = crossing(E_CH, MP, 500, 0.05, 0);
  near(a.K / EV, 500); near(a.v, 3.0972e5); near(a.dVc, -500); near(a.xEnd, 0.05);
  // 판 간격을 10 cm로 바꿔도 K는 그대로다
  near(crossing(E_CH, MP, 500, 0.10, 0).K / EV, 500);
  // 전자, ΔV = 1000 V(끝값), d = 2 cm, 오른쪽 판(0 V)에서 출발해 왼쪽 판으로: K = 1000 eV, v = 1.875×10⁷ m/s
  const b = crossing(-E_CH, ME, 1000, 0.02, 0.02);
  near(b.K / EV, 1000); near(b.v, 1.87537e7); near(b.xEnd, 0, 1e-3, 1e-12); near(b.dVc, 1000);
  // 양성자, ΔV = 250 V, d = 10 cm, 0.4d에서 출발: 거쳐 간 퍼텐셜 차 −150 V, K = 150 eV, v = 1.696×10⁵ m/s
  const c = crossing(E_CH, MP, 250, 0.10, 0.04);
  near(c.dVc, -150); near(c.K / EV, 150); near(c.v, 1.69642e5);
  near(c.at(c.T).x, 0.10); near(c.at(c.T + 1e-6).x, 0.10 + c.v * 1e-6);   // 판 밖에서는 같은 속력
  // ΔV = 0이면 움직이지 않는다
  const z = crossing(E_CH, MP, 0, 0.05, 0.01);
  assert.equal(z.v, 0); assert.equal(z.T, Infinity); near(z.at(1).x, 0.01);
});

test('24-4 work done by the hand equals U, in any order (24.7.4, 24.1.10)', () => {
  const A = { q: 3 * nC, x: 0, y: 0 }, B = { q: 2 * nC, x: 0.05, y: 0 }, Cc = { q: -4 * nC, x: 0, y: 0.03 };
  // 첫 전하는 일이 0, 둘째 전하는 U_12 = k(3 nC)(2 nC)/0.05 m = 1.0788 μJ
  near(fromFar(A.q, [], [A.x, A.y]), 0, 1e-3, 1e-20);
  near(fromFar(B.q, [A], [B.x, B.y]), 1.0788e-6, 2e-3);
  // −4 nC를 3 nC에서 3 cm 자리로: k(3)(−4)/0.03 = −3.596 μJ (2 nC는 칸에 있다)
  near(fromFar(Cc.q, [A], [Cc.x, Cc.y]), -3.596e-6, 2e-3);
  // 순서 A, B, C와 C, B, A의 합이 같고 U와 같다
  const W1 = fromFar(A.q, [], [A.x, A.y]) + fromFar(B.q, [A], [B.x, B.y]) + fromFar(Cc.q, [A, B], [Cc.x, Cc.y]);
  const W2 = fromFar(Cc.q, [], [Cc.x, Cc.y]) + fromFar(B.q, [Cc], [B.x, B.y]) + fromFar(A.q, [Cc, B], [A.x, A.y]);
  const U = systemU([A, B, Cc]).U;   // 1.0788 − 3.596 + k(2)(−4)/0.05831 = −3.751 μJ
  near(U, -3.7506e-6, 1e-3); near(W1, U, 3e-3); near(W2, U, 3e-3);
  // 닫힌 길을 돌면 손의 일은 0
  const loop = [[0.05, 0], [0.05, 0.04], [-0.04, 0.04], [-0.04, -0.03], [0.05, -0.03], [0.05, 0]];
  near(handWork(2 * nC, loop, [A]), 0, 1e-3, 1e-11);
});

test('24-4 released charges keep U + K constant', () => {
  const ps = [{ q: 3 * nC, m: 1e-3, x: 0, y: 0, vx: 0, vy: 0 }, { q: -4 * nC, m: 1e-3, x: 0.05, y: 0, vx: 0, vy: 0 }];
  const U0 = pairU(3 * nC, -4 * nC, 0.05);   // −2.158 μJ
  near(U0, -2.1576e-6);
  for (let i = 0; i < 2000; i++) stepCharges(ps, 2e-4);
  const r = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y);
  assert.ok(r < 0.05);
  near(kinetic(ps) + pairU(3 * nC, -4 * nC, r), U0, 1e-4);
  near(ps[0].vx + ps[1].vx, 0, 1e-3, 1e-12);   // 운동량 보존
});

test('record graph helpers', () => {
  assert.equal(upTo(0.83), 1); assert.equal(upTo(1.3), 1.5); assert.equal(upTo(708), 800); assert.equal(upTo(2400), 2500);
  near(slopeThroughOrigin([[1, 2], [2, 4], [3, 6]]), 2);
  assert.equal(slopeThroughOrigin([]), null);
});

test('24-2 equipotential page, uniform field: W = −q0(V_f − V_i) on any path (24.2.4)', () => {
  // 판 간격 20 cm, 오른쪽 판 0 V이므로 V = E·(0.10 m − x). q0 = 1.00 nC
  // 기본값 E = 1000 V/m, i (−6, −3) cm → f (4, 2) cm 곧은 길. 손계산 V_i = 160 V, V_f = 60.0 V, W = 1e-9·1000·0.10 = 1.00×10⁻⁷ J
  const U = E => () => [E, 0];
  near(pathWork(1 * nC, [[-0.06, -0.03], [0.04, 0.02]], U(1000)), 1.0e-7);
  // 같은 끝점을 돌아가는 길(위로 6 cm, 오른쪽, 아래로)도 같은 일
  near(pathWork(1 * nC, [[-0.06, -0.03], [-0.06, 0.05], [0.04, 0.05], [0.04, 0.02]], U(1000)), 1.0e-7);
  // 끝값 E = 2000 V/m, i (−9, 0) → f (9, 5) cm. 손계산 ΔV = −2000·0.18 = −360 V, W = 3.60×10⁻⁷ J
  near(pathWork(1 * nC, [[-0.09, 0], [0, 0.06], [0.09, 0.05]], U(2000)), 3.6e-7);
  // 중간값 E = 500 V/m, 왼쪽으로 가면(f가 i보다 왼쪽) 일이 음수. i (5, 0) → f (−3, −4) cm, 손계산 W = 1e-9·500·(−0.08) = −4.00×10⁻⁸ J
  near(pathWork(1 * nC, [[0.05, 0], [-0.03, -0.04]], U(500)), -4.0e-8);
  // E = 0이면 어느 길이든 0
  near(pathWork(1 * nC, [[0, 0], [0.05, 0.05]], U(0)), 0, 1e-3, 1e-20);
});
