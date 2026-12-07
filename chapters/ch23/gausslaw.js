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
