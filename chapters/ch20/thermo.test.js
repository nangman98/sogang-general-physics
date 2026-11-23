import test from 'node:test';
import assert from 'node:assert/strict';
import { R, C_CU, blocks, equilibrium, CV, GAMMA, carnot, cycleAt } from './thermo.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) <= e, `${x} vs ${y}`);
const rel = (x, y, e) => assert.ok(Math.abs(x - y) <= e * Math.abs(y), `${x} vs ${y} (rel ${e})`);

test('two copper blocks: energy, entropy of each block, second law (20.1.1, 20.1.5)', () => {
  for (const [TiL, TiR, m] of [[360, 280, 1], [300, 450, 2.5], [500, 200, 0.5]]) {
    const { Tf, Qeq } = equilibrium({ m, TiL, TiR });
    const z = blocks({ m, TiL, TiR, Q: 0 });
    near(z.dS, 0); near(z.TL, TiL);
    const f = blocks({ m, TiL, TiR, Q: Qeq });
    near(f.TL, Tf, 1e-9); near(f.TR, Tf, 1e-9);
    near(m * C_CU * (f.TL - TiL) + m * C_CU * (f.TR - TiR), 0, 1e-6);      // heat lost by one block = heat gained by the other
    assert.ok(f.dS > 0);                                                  // irreversible: ΔS > 0
    assert.ok(Math.sign(f.dSL) === -Math.sign(TiL - TiR) && Math.sign(f.dSR) === Math.sign(TiL - TiR));
    // ΔS = ∫dQ/T along the reversible replacement (dQ = mc dT)
    const n = 4000, h = (Tf - TiL) / n; let s = 0;
    for (let i = 0; i <= n; i++) s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * m * C_CU / (TiL + i * h);
    rel(s * h / 3, f.dSL, 1e-9);
    // total entropy grows while heat flows from hot to cold and is largest at T_f
    let prev = -Infinity;
    for (let k = 0; k <= 50; k++) { const d = blocks({ m, TiL, TiR, Q: Qeq * k / 50 }).dS; assert.ok(d >= prev - 1e-12); prev = d; }
    assert.ok(blocks({ m, TiL, TiR, Q: Qeq * 1.1 }).dS < f.dS);
  }
});

test('Carnot cycle: heat, work, efficiency, entropy (20.2.1-20.2.6)', () => {
  for (const [TH, TL, Vb] of [[600, 300, 0.02], [700, 200, 0.03], [400, 350, 0.015]]) {
    const C = carnot({ n: 1, Va: 0.01, Vb, TH, TL });
    rel(C.W / C.QH, 1 - TL / TH, 1e-12);                     // ε = |W|/|Q_H| = 1 − T_L/T_H
    near(C.eps, 1 - TL / TH);
    rel(C.QH / TH, C.QL / TL, 1e-12);                        // (20.2.3)
    near(C.dS, 0, 1e-12);                                    // (20.2.2) with ΔS = 0
    assert.ok(C.QH > C.QL && C.W > 0 && C.eps < 1);
    // corners: isotherms at T_H and T_L, adiabats keep pV^γ
    const a = cycleAt(C, 0, 0), b = cycleAt(C, 1, 0), c = cycleAt(C, 2, 0), d = cycleAt(C, 3, 0);
    near(a.T, TH); near(b.T, TH); rel(c.T, TL, 1e-12); rel(d.T, TL, 1e-12);
    rel(b.p * b.V ** GAMMA, c.p * c.V ** GAMMA, 1e-12);
    rel(d.p * d.V ** GAMMA, cycleAt(C, 3, 1).p * C.Va ** GAMMA, 1e-12);
    // entropy: rises by |Q_H|/T_H on ab, constant on bc and da, back to S_a after cd (Fig. 20.2.3)
    near(a.S, 0, 1e-12); rel(b.S, C.QH / TH, 1e-12);
    for (const u of [0.3, 0.7]) { rel(cycleAt(C, 1, u).S, b.S, 1e-9); near(cycleAt(C, 3, u).S, 0, 1e-9); }
    near(cycleAt(C, 3, 1).S, 0, 1e-9);
    // the area enclosed on the p-V plot is the net work (shoelace over a fine polygon)
    const pts = [];
    for (let leg = 0; leg < 4; leg++) for (let i = 0; i < 4000; i++) { const s = cycleAt(C, leg, i / 4000); pts.push([s.V, s.p]); }
    let A = 0;
    for (let i = 0; i < pts.length; i++) { const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length]; A += x1 * y2 - x2 * y1; }
    rel(-A / 2, C.W, 1e-4);                                  // clockwise loop
  }
  near(CV, 1.5 * R);
});
