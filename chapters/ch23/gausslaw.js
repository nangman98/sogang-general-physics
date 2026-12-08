// 23장 가우스 법칙 계산(DOM 없음). 길이 m, 전하 C, 전기장 N/C, 선속 N·m²/C.
// 전기 선속 (23.1.2, 23.1.3), 닫힌 원통의 마개별 선속 (교재 그림 23.1.6), 가우스 면의 알짜 선속을 면 적분으로 구한 값 (23.2.1),
// 고르게 대전된 구와 얇은 껍질이 만드는 전기장 (23.6.1, 23.6.2, 23.6.5, 23.6.6).
export const EPS0 = 8.85e-12;                 // C²/N·m² (21.1.6)
export const K = 1 / (4 * Math.PI * EPS0);    // 1/4πε0

const rad = d => d * Math.PI / 180;

// 균일한 전기장 E 속 평평한 면(넓이 A, 넓이 벡터와 E 사이 각 θ°)의 선속 Φ = (E cos θ)A (23.1.3)
export const plateFlux = (E, A, thDeg) => E * Math.cos(rad(thDeg)) * A;

// 축이 E와 나란한 닫힌 원통(마개 넓이 A). 넓이 벡터는 바깥으로. a 왼쪽 마개, b 옆면, c 오른쪽 마개.
export function cylinderFlux(E, A) {
  const a = plateFlux(E, A, 180), b = 0, c = plateFlux(E, A, 0);   // 옆면에서는 E가 넓이 벡터에 수직(θ = 90°)이라 0
  return { a, b, c, net: a + b + c };
}

// 점전하들 charges = [{ q, x, y }](평면 z = 0 위)가 점 (x, y, z)에 만드는 전기장
export function field(charges, x, y, z = 0) {
  let ex = 0, ey = 0, ez = 0;
  for (const c of charges) {
    const dx = x - c.x, dy = y - c.y, dz = z, r2 = dx * dx + dy * dy + dz * dz, f = K * c.q / (r2 * Math.sqrt(r2));
    ex += f * dx; ey += f * dy; ez += f * dz;
  }
  return [ex, ey, ez];
}

// 적응 심프슨 적분
function simpson(f, a, b, tol = 1e-10, depth = 0) {
  const m = (a + b) / 2, fa = f(a), fb = f(b), fm = f(m);
  const go = (a, b, fa, fm, fb, S, d) => {
    const m = (a + b) / 2, l = (a + m) / 2, r = (m + b) / 2, fl = f(l), fr = f(r);
    const L = (m - a) / 6 * (fa + 4 * fl + fm), R = (b - m) / 6 * (fm + 4 * fr + fb);
    if (d > 40 || Math.abs(L + R - S) < 15 * tol) return L + R + (L + R - S) / 15;
    return go(a, m, fa, fl, fm, L, d + 1) + go(m, b, fm, fr, fb, R, d + 1);
  };
  return go(a, b, fa, fm, fb, (b - a) / 6 * (fa + 4 * fm + fb), depth);
}

// 가우스 구(중심 (cx, cy, 0), 반지름 R)의 알짜 선속 ∮E·dA. 전하마다 극축을 그 전하 쪽으로 잡으면 면 위 E·dA가
// 극각 θ에만 달려 Φ_i = 2πR² ∫ E·n d(cos θ)가 된다. 이 적분을 수치로 하고 전하들의 값을 더한다(중첩).
export function fluxSphere(charges, cx, cy, R) {
  let sum = 0;
  for (const c of charges) {
    const d = Math.hypot(c.x - cx, c.y - cy);
    // 면 위 점(극각 θ, u = cos θ)에서 전하까지 거리 s, E·n = Kq (R − d u)/s³
    const f = u => { const s2 = R * R + d * d - 2 * R * d * u; return K * c.q * (R - d * u) / (s2 * Math.sqrt(s2)); };
    const scale = Math.abs(K * c.q) / (R * R) || 1;
    sum += 2 * Math.PI * R * R * simpson(f, -1, 1, 1e-9 * scale);
  }
  return sum;
}

// 꼭짓점 (x0, y0) … (x1, y1)인 직사각형을 높이 h 위의 점에서 본 입체각(부호 있는 h). 직사각형 위 E·dA 적분의 닫힌 꼴이다.
function rectAngle(x0, x1, y0, y1, h) {
  const g = (x, y) => Math.atan(x * y / (h * Math.hypot(x, y, h)));
  return g(x1, y1) - g(x0, y1) - g(x1, y0) + g(x0, y0);
}
// 가우스 정육면체(중심 (cx, cy, 0), 한 변 a)의 알짜 선속. 여섯 면마다 바깥 넓이 벡터로 ∫E·dA = (q/4πε0)·입체각을 더한다.
export function fluxCube(charges, cx, cy, a) {
  const s = a / 2;
  let sum = 0;
  for (const c of charges) {
    const p = [c.x - cx, c.y - cy, 0];
    let om = 0;
    for (let ax = 0; ax < 3; ax++) {
      const [i, j] = [0, 1, 2].filter(k => k !== ax);
      for (const sg of [1, -1]) {
        const h = s - sg * p[ax];   // 면(좌표 sg·s)까지 바깥 방향 거리. 전하가 안쪽이면 양수
        om += rectAngle(-s - p[i], s - p[i], -s - p[j], s - p[j], h);
      }
    }
    sum += K * c.q * om;
  }
  return sum;
}

// 면이 둘러싼 전하. shape 'sphere'(반지름 size) 또는 'cube'(한 변 size)
export function inside(shape, cx, cy, size, x, y) {
  return shape === 'sphere' ? Math.hypot(x - cx, y - cy) < size : Math.max(Math.abs(x - cx), Math.abs(y - cy)) < size / 2;
}
export const qEnclosed = (charges, shape, cx, cy, size) =>
  charges.reduce((s, c) => s + (inside(shape, cx, cy, size, c.x, c.y) ? c.q : 0), 0);
export const netFlux = (charges, shape, cx, cy, size) =>
  shape === 'sphere' ? fluxSphere(charges, cx, cy, size) : fluxCube(charges, cx, cy, size);

// 반지름 R인 구에 고르게 퍼진 전하 q. 반지름 r인 가우스 구가 둘러싼 전하 (23.6.5)와 그 위 전기장.
// shell이 참이면 얇은 구 껍질(23.6.2). E는 바깥이 양수.
export function sphereEnc(q, R, r, shell = false) {
  if (r >= R) return q;
  return shell ? 0 : q * r ** 3 / R ** 3;
}
export function sphereField(q, R, r, shell = false) {
  if (r <= 0) return 0;
  if (r < R) return shell ? 0 : q / (4 * Math.PI * EPS0 * R ** 3) * r;   // (23.6.6)
  return K * q / (r * r);                                                // (23.6.1)
}

// 전기 선속 시뮬레이션의 전기력선(2026-12-08). 전기력선 한 가닥이 PER_LINE만큼의 선속을 나른다고 정하면
// E에 수직인 평면에서 선의 밀도가 E/PER_LINE (가닥/m²)이다. 한 변 d = √(PER_LINE/E)인 칸마다 선을 하나씩 두고
// 칸 안 자리는 칸 번호로 정한 고정된 흔들림으로 옮긴다(칸에 딱 맞춘 격자는 판 가장자리에서 한 줄씩 한꺼번에 들고 나서 셈이 튄다).
// 돌려주는 값은 [y, z] (m) 목록이고 |y|, |z| ≤ half 안만 둔다.
export const PER_LINE = 10;   // N·m²/C
const hash = (i, j, s) => { let h = Math.imul(i * 73856093 ^ j * 19349663 ^ s * 83492791, 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return (h % 100000) / 100000; };
export function fieldLines(E, half) {
  if (!(E > 0)) return [];
  const d = Math.sqrt(PER_LINE / E), n = Math.ceil(half / d), out = [];
  for (let i = -n; i < n; i++) for (let j = -n; j < n; j++) {
    const y = (i + 0.5 + 0.4 * (hash(i, j, 1) - 0.5)) * d, z = (j + 0.5 + 0.4 * (hash(i, j, 2) - 0.5)) * d;
    if (Math.abs(y) <= half && Math.abs(z) <= half) out.push([y, z]);
  }
  return out;
}
// 넓이 A인 정사각형 판(넓이 벡터가 E와 각 θ°)이 E 방향 선 [y, z]에 뚫리나. 판을 E에 수직인 평면에 비추면 √A × √A|cos θ| 직사각형이다.
export const pierces = (A, thDeg, [y, z]) => { const h = Math.sqrt(A) / 2; return Math.abs(y) <= h && Math.abs(z) <= h * Math.abs(Math.cos(rad(thDeg))); };
// 판을 뚫는 선의 수. 넓이 벡터 쪽으로 지나가면(cos θ > 0) +, 반대면 −
export function countPierce(E, A, thDeg, half = 0.62) {
  const c = Math.cos(rad(thDeg));
  if (Math.abs(c) < 1e-12) return 0;
  return Math.sign(c) * fieldLines(E, half).filter(p => pierces(A, thDeg, p)).length;
}

// 구 대칭 시뮬레이션의 전하 알갱이(2026-12-08). 꽉 찬 구는 단위 공 안에 부피가 고르게 n개를 둔다. i번째 알갱이의 중심 거리는
// ((i + 0.5)/n)^(1/3)이라 반지름 x 안의 개수가 n x³에 1개 안으로 맞고, 방향은 할턴 수열(2, 3)로 구면에 고르게 흩는다.
// 얇은 껍질은 단위 구면 위에 고르게(피보나치 나선) n개를 둔다. [x, y, z] 목록
function halton(i, b) { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }
export function grains(n, shell = false) {
  const out = [];
  if (shell) {
    const ga = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < n; i++) { const z = 1 - 2 * (i + 0.5) / n, r = Math.sqrt(1 - z * z); out.push([r * Math.cos(ga * i), r * Math.sin(ga * i), z]); }
    return out;
  }
  for (let i = 0; i < n; i++) {
    const r = Math.cbrt((i + 0.5) / n), z = 2 * halton(i + 1, 2) - 1, a = 2 * Math.PI * halton(i + 1, 3), s = Math.sqrt(1 - z * z);
    out.push([r * s * Math.cos(a), r * s * Math.sin(a), r * z]);
  }
  return out;
}
// 반지름 R 구의 알갱이 가운데 중심에서 r 안(r ≥ R인 껍질은 r = R도 안)에 있는 개수
export const countIn = (pts, R, r) => pts.filter(([x, y, z]) => Math.hypot(x, y, z) * R < r + 1e-9 * R).length;
// 가우스 법칙으로 구 대칭 전기장: ε0 E (4πr²) = q_enc (23.1.4와 23.6.1의 유도)
export const gaussE = (qenc, r) => (r > 0 ? qenc / (4 * Math.PI * EPS0 * r * r) : 0);
