import test from 'node:test';
import assert from 'node:assert/strict';
import { polar, torqueZ, smallAngle, splitF, momentArm, signedTurn, rad } from './torquevec.js';

const near = (x, y, e = 1e-9) => assert.ok(Math.abs(x - y) < e, `${x} vs ${y}`);

test('magnitude rF sin phi = rF_perp = r_perp F (11.4.2-11.4.4)', () => {
  for (const [r, ra, F, fa] of [[0.3, 30, 30, 90], [0.5, 200, 12, 15], [0.12, -40, 50, 170], [0.45, 90, 7, 91]]) {
    const R = polar(r, ra), Fv = polar(F, fa), phi = smallAngle(R, Fv);
    const tau = Math.abs(torqueZ(R, Fv));
    near(tau, r * F * Math.sin(rad(phi)));
    near(tau, r * splitF(R, Fv).perpMag);
    near(tau, momentArm(R, Fv).arm * F);
    near(momentArm(R, Fv).arm, r * Math.sin(rad(phi)));
  }
});

test('direction by the right-hand rule (11.4.1)', () => {
  assert.ok(torqueZ([1, 0], [0, 1]) > 0);    // x에서 y로 감으면 +z
  assert.ok(torqueZ([1, 0], [0, -1]) < 0);   // 반대로 감으면 −z
  near(torqueZ([0.3, 0], [20, 0]), 0);        // F가 r을 따라가면 0
  near(torqueZ([0.3, 0], [-20, 0]), 0);       // ϕ = 180°도 0
});

test('angles', () => {
  near(smallAngle([1, 0], [0, -1]), 90);
  near(smallAngle([1, 0], [-1, 0.0000001]), 180, 1e-4);
  near(signedTurn(350, 10), 20);
  near(signedTurn(10, 350), -20);
  near(signedTurn(0, 180), 180);
});

test('moment arm foot lies on the line of action and is perpendicular to it', () => {
  const A = polar(0.4, 25), F = polar(30, 80), { foot } = momentArm(A, F);
  near((foot[0] - A[0]) * F[1] - (foot[1] - A[1]) * F[0], 0);   // A와 같은 직선 위
  near(foot[0] * F[0] + foot[1] * F[1], 0);                      // OP ⊥ F
});
