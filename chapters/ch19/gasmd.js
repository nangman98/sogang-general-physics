// 19장 기체 분자 시뮬레이션 엔진(DOM 없음). 상자 [0, Lx]×[0, Ly]×[0, Lz] 안의 같은 질량 분자 N개를 시간 간격으로 움직인다.
// 길이는 m, 속도는 m/s, 시간은 s다. 분자 반지름 r는 벽과 분자끼리 부딪치는 거리에만 쓴다(r = 0이면 점 분자).
// 벽 규칙
//   멈춘 벽은 탄성 반사다. 벽에 수직인 속도 성분만 부호가 바뀐다(교재 19.3).
//   윗벽(y = Ly)은 피스톤이 될 수 있다. 속도 u로 움직이는 벽에 부딪치면 벽 기준계에서 탄성 반사라서 v_y′ = 2u − v_y다.
//   거친 단열 벽(rough)이면 피스톤이 아닌 벽에 닿은 분자의 속력은 그대로 두고 방향만 벽 안쪽으로 고르게 다시 고른다.
//   열 벽(thermal)이면 피스톤이 아닌 다섯 벽에 닿은 분자를 벽 온도의 맥스웰 분포로 다시 내보낸다(벽 기준 흘러나가는 분포).
// 분자끼리는 단단한 공 탄성 충돌이다. 두 공의 중심을 잇는 방향 성분만 서로 바꾼다(질량이 같을 때 운동량과 에너지 보존).
// 속도 제곱의 합으로 에너지를 잰다. 분자 하나의 질량을 곱하면 J이고, 화면은 이것을 몰수와 몰질량으로 바꾼다.

// 성분 3개를 한 배열에 둔다. i번 분자의 x, y, z는 3i, 3i + 1, 3i + 2다.
// inset이 참이면 벽이 분자 중심을 r만큼 안쪽에서 튕긴다(공 겉면이 벽에 닿는다). 거짓이면 중심이 벽에 닿을 때 튕겨서
// 분자 중심이 움직이는 부피가 상자 부피와 같다(부피에 따라 온도가 바뀌는 쪽에서 쓴다).
export function makeGas({ N, L, r = 0, inset = true }) {
  return { N, L: [...L], r, w: inset ? r : 0, x: new Float64Array(3 * N), v: new Float64Array(3 * N), collisions: 0 };
}

export const sumV2 = g => { let s = 0; for (let k = 0; k < 3 * g.N; k++) s += g.v[k] * g.v[k]; return s; };
export const speedOf = (g, i) => Math.hypot(g.v[3 * i], g.v[3 * i + 1], g.v[3 * i + 2]);
export const maxSpeed = g => { let m = 0; for (let i = 0; i < g.N; i++) m = Math.max(m, speedOf(g, i)); return m; };

// 평균 0, 표준편차 1인 정규 난수(Box–Muller).
const gauss = rand => Math.sqrt(-2 * Math.log(1 - rand())) * Math.cos(2 * Math.PI * rand());

// 분자들을 상자 안에 서로 겹치지 않게 놓는다(겹치면 다시 뽑는다, 최대 200번).
export function place(g, rand) {
  const { N, L, r, x } = g;
  for (let i = 0; i < N; i++) {
    for (let t = 0; t < 200; t++) {
      for (let a = 0; a < 3; a++) x[3 * i + a] = r + (L[a] - 2 * r) * rand();
      let ok = true;
      for (let j = 0; j < i && ok; j++) {
        const dx = x[3 * i] - x[3 * j], dy = x[3 * i + 1] - x[3 * j + 1], dz = x[3 * i + 2] - x[3 * j + 2];
        if (dx * dx + dy * dy + dz * dz < 4 * r * r) ok = false;
      }
      if (ok) break;
    }
  }
}

// 모든 분자의 속력을 v로 두고 방향만 고르게 뽑는다.
export function sameSpeed(g, v, rand) {
  for (let i = 0; i < g.N; i++) {
    const c = 2 * rand() - 1, s = Math.sqrt(1 - c * c), f = 2 * Math.PI * rand();
    g.v[3 * i] = v * s * Math.cos(f); g.v[3 * i + 1] = v * s * Math.sin(f); g.v[3 * i + 2] = v * c;
  }
}
// 성분마다 표준편차 s인 정규 분포(맥스웰 분포, s² = RT/M).
export function maxwellVel(g, s, rand) { for (let k = 0; k < 3 * g.N; k++) g.v[k] = s * gauss(rand); }

// 세 성분의 제곱합을 각각 Σv²/3으로 맞추고 Σv²가 N·vr²이 되게 한다(rms 속력 vr, 방향 치우침 없음).
// 그러면 어느 벽이 받는 압력도 시간 평균이 (1/3)·(N m/V)·vr²가 된다(19.3.3).
export function isotropize(g, vr) {
  for (let a = 0; a < 3; a++) {
    let s = 0;
    for (let i = 0; i < g.N; i++) s += g.v[3 * i + a] ** 2;
    const f = Math.sqrt(g.N * vr * vr / 3 / s);
    for (let i = 0; i < g.N; i++) g.v[3 * i + a] *= f;
  }
}
export const scaleVel = (g, f) => { for (let k = 0; k < 3 * g.N; k++) g.v[k] *= f; };

// 한 걸음. 반환은 { work, heat } 이고 둘 다 분자 질량 1 kg당 에너지 합(½Σ Δv²)이다.
// work는 기체가 피스톤에 한 일, heat는 열 벽이 기체에 준 열이다.
// opt.piston = u이면 윗벽이 속도 u로 움직이고 Ly가 u·dt만큼 바뀐다. opt.thermal = s이면 열 벽(s² = RT_벽/M).
// opt.rough이면 피스톤이 아닌 벽이 거친 단열 벽이다(속력은 그대로, 방향만 고르게 바뀜).
// opt.onWall(a, side, dv, i)는 벽 충돌마다 불린다. a는 축(0 x, 1 y, 2 z), side는 0(낮은 벽) 또는 1(높은 벽), dv는 수직 속도 변화의 크기, i는 분자 번호.
export function step(g, dt, opt = {}) {
  const { collide = false, piston = null, thermal = null, rough = false, onWall = null, rand = Math.random } = opt;
  const out = { work: 0, heat: 0 };
  const vmax = maxSpeed(g) + Math.abs(piston ?? 0);
  const n = collide && g.r > 0 ? Math.max(1, Math.ceil(vmax * dt / (0.5 * g.r))) : Math.max(1, Math.ceil(vmax * dt / (0.25 * Math.min(...g.L))));
  const h = dt / n;
  for (let s = 0; s < n; s++) {
    if (piston !== null) g.L[1] += piston * h;
    move(g, h, piston, thermal, rough, onWall, rand, out);
    if (collide && g.r > 0) collideAll(g);
  }
  return out;
}

function move(g, h, u, thermal, rough, onWall, rand, out) {
  const { N, L, w, x, v } = g;
  for (let i = 0; i < N; i++) {
    for (let a = 0; a < 3; a++) {
      const k = 3 * i + a;
      x[k] += v[k] * h;
      const lo = w, hi = L[a] - w, top = a === 1 && u !== null;
      for (let guard = 0; guard < 8 && (x[k] < lo || x[k] > hi); guard++) {
        if (x[k] > hi && top) {   // 피스톤
          if (v[k] > u) {
            const before = v[k] * v[k], nv = 2 * u - v[k];
            out.work += 0.5 * (before - nv * nv);
            onWall?.(a, 1, Math.abs(nv - v[k]), i);
            v[k] = nv;
          }
          x[k] = Math.min(x[k], hi);
          break;
        }
        const side = x[k] > hi ? 1 : 0, wall = side ? hi : lo;
        if ((side && v[k] <= 0) || (!side && v[k] >= 0)) { x[k] = wall; break; }
        if (thermal) {
          const before = v[3 * i] ** 2 + v[3 * i + 1] ** 2 + v[3 * i + 2] ** 2, old = v[k];
          for (let b = 0; b < 3; b++) v[3 * i + b] = thermal * gauss(rand);
          v[k] = (side ? -1 : 1) * thermal * Math.sqrt(-2 * Math.log(1 - rand()));
          out.heat += 0.5 * (v[3 * i] ** 2 + v[3 * i + 1] ** 2 + v[3 * i + 2] ** 2 - before);
          onWall?.(a, side, Math.abs(v[k] - old), i);
          x[k] = wall;
          break;
        }
        if (rough) {
          // 거친 단열 벽. 속력은 그대로 두고 방향만 벽 안쪽 반구로 다시 고른다(코사인 법칙). 에너지는 그대로다.
          const sp = Math.hypot(v[3 * i], v[3 * i + 1], v[3 * i + 2]), old = v[k];
          const c = Math.sqrt(rand()), sn = Math.sqrt(1 - c * c), f = 2 * Math.PI * rand(), b1 = (a + 1) % 3, b2 = (a + 2) % 3;
          v[k] = (side ? -1 : 1) * sp * c; v[3 * i + b1] = sp * sn * Math.cos(f); v[3 * i + b2] = sp * sn * Math.sin(f);
          onWall?.(a, side, Math.abs(v[k] - old), i);
          x[k] = wall;
          break;
        }
        onWall?.(a, side, 2 * Math.abs(v[k]), i);
        v[k] = -v[k];
        x[k] = 2 * wall - x[k];
      }
    }
  }
}

// 분자끼리 충돌. 격자 칸(한 변 ≥ 2r)에 나눠 이웃 칸끼리만 본다. 겹쳐 있고 다가가는 쌍만 튕긴다.
function collideAll(g) {
  const { N, L, r, x, v } = g, d = 2 * r, cs = Math.max(d, 1e-9);
  const nx = Math.max(1, Math.floor(L[0] / cs)), ny = Math.max(1, Math.floor(L[1] / cs)), nz = Math.max(1, Math.floor(L[2] / cs));
  const cell = (k, a, m) => Math.min(m - 1, Math.max(0, Math.floor(x[k] / L[a] * m)));
  const head = new Map(), next = new Int32Array(N).fill(-1), ci = new Int32Array(3 * N);
  for (let i = 0; i < N; i++) {
    const a = cell(3 * i, 0, nx), b = cell(3 * i + 1, 1, ny), c = cell(3 * i + 2, 2, nz);
    ci[3 * i] = a; ci[3 * i + 1] = b; ci[3 * i + 2] = c;
    const key = (a * ny + b) * nz + c;
    next[i] = head.has(key) ? head.get(key) : -1; head.set(key, i);
  }
  for (let i = 0; i < N; i++) {
    for (let da = -1; da <= 1; da++) for (let db = -1; db <= 1; db++) for (let dc = -1; dc <= 1; dc++) {
      const a = ci[3 * i] + da, b = ci[3 * i + 1] + db, c = ci[3 * i + 2] + dc;
      if (a < 0 || b < 0 || c < 0 || a >= nx || b >= ny || c >= nz) continue;
      for (let j = head.get((a * ny + b) * nz + c) ?? -1; j >= 0; j = next[j]) {
        if (j <= i) continue;
        const rx = x[3 * j] - x[3 * i], ry = x[3 * j + 1] - x[3 * i + 1], rz = x[3 * j + 2] - x[3 * i + 2], r2 = rx * rx + ry * ry + rz * rz;
        if (r2 >= d * d || r2 === 0) continue;
        const ux = v[3 * j] - v[3 * i], uy = v[3 * j + 1] - v[3 * i + 1], uz = v[3 * j + 2] - v[3 * i + 2], dot = ux * rx + uy * ry + uz * rz;
        if (dot >= 0) continue;   // 이미 멀어지는 중
        const f = dot / r2;
        v[3 * i] += f * rx; v[3 * i + 1] += f * ry; v[3 * i + 2] += f * rz;
        v[3 * j] -= f * rx; v[3 * j + 1] -= f * ry; v[3 * j + 2] -= f * rz;
        g.collisions++;
      }
    }
  }
}

// 그리지 않는 분자끼리의 충돌을 대신한다. 분자마다 확률 p로 속력은 그대로 두고 방향만 고르게 다시 고른다.
// 에너지는 그대로이고 세 성분 사이의 치우침이 풀린다(분자끼리 부딪치는 기체처럼).
export function scatter(g, p, rand = Math.random) {
  const v = g.v;
  for (let i = 0; i < g.N; i++) {
    if (rand() >= p) continue;
    const sp = Math.hypot(v[3 * i], v[3 * i + 1], v[3 * i + 2]), c = 2 * rand() - 1, sn = Math.sqrt(1 - c * c), f = 2 * Math.PI * rand();
    v[3 * i] = sp * sn * Math.cos(f); v[3 * i + 1] = sp * sn * Math.sin(f); v[3 * i + 2] = sp * c;
  }
}
