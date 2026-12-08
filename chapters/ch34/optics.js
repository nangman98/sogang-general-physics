// 34장 시뮬레이션 계산. 교재 식 34.1.2 (평면 거울), 34.2.1 (f = r/2), 34.2.2 (거울 식), 34.2.4 (가로 배율), 34.4.1 (얇은 렌즈 식).
// 길이는 모두 cm다. 부호는 교재 규칙을 따른다. 실상은 i > 0, 허상은 i < 0, 오목 거울과 수렴 렌즈는 f > 0, 볼록 거울과 발산 렌즈는 f < 0.

// (34.2.1) 곡률 반지름의 크기 r인 거울의 초점 거리. 평면 거울은 r가 무한대라 f도 무한대다.
export function mirrorFocal(r, kind) {
  if (kind === 'plane') return Infinity;
  return kind === 'convex' ? -r / 2 : r / 2;
}
// 초점 거리의 크기 |f|와 렌즈 종류로 f를 정한다. 수렴 렌즈 f > 0, 발산 렌즈 f < 0.
export const lensFocal = (fAbs, kind) => (kind === 'diverging' ? -fAbs : fAbs);

// (34.2.2), (34.4.1) 1/p + 1/i = 1/f를 i에 대해 푼다. f가 무한대(평면 거울)면 i = −p (34.1.2). p = f면 상이 생기지 않는다(i = ±∞).
export function imageDistance(p, f) {
  if (!Number.isFinite(f)) return -p;
  if (Math.abs(p - f) < 1e-9) return Infinity;
  return 1 / (1 / f - 1 / p);
}
// (34.2.4) m = −i/p
export const magnification = (p, i) => -i / p;

// 한 번에. 실상이면 real = true.
export function image(p, f) {
  const i = imageDistance(p, f);
  return { i, m: Number.isFinite(i) ? magnification(p, i) : Infinity, real: i > 0 };
}

// 유효숫자 3자리 글(KaTeX). 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 지수 표기. 음수 부호는 KaTeX가 − (U+2212)로 그린다.
export function sig(x) {
  if (x === 0 || Math.abs(x) < 1e-12) return '0';
  const e = Math.floor(Math.log10(Math.abs(x)) + 1e-12);
  if (Math.abs(x) >= 1e4 || Math.abs(x) < 1e-2) {
    let m = x / 10 ** e, k = e;
    if (Math.abs(+m.toFixed(2)) >= 10) { m /= 10; k += 1; }
    return `${m.toFixed(2)}\\times10^{${k}}`;
  }
  if (e >= 2) return String(Math.round(x / 10 ** (e - 2)) * 10 ** (e - 2));
  const s = x.toFixed(2 - e);
  return Math.abs(+s) >= 10 ** (e + 1) ? (+s).toFixed(Math.max(0, 1 - e)) : s;
}

// ── 광선 추적(2026-12-08). 좌표는 cm, 거울·렌즈 꼭짓점이 x = 0, 중심축이 y = 0, 물체는 x = −p에 있다.
// 거울 앞면은 곡률 반지름 r인 구면 조각이다. 오목 거울은 곡률 중심이 x = −r(물체 쪽), 볼록 거울은 x = +r. 평면 거울은 x = 0.
export function mirrorSurfaceX(y, r, kind) {
  if (kind === 'plane') return 0;
  const s = r - Math.sqrt(Math.max(0, r * r - y * y));
  return kind === 'concave' ? -s : s;
}
// 물체 끝 (−p, h)에서 거울의 높이 −A…A에 닿는 광선 n개를 반사시킨다. 광선이 중심축과 작은 각을 이룬다고 보고(교재의 근축 광선)
// 반사점은 꼭짓점 면 x = 0에 두고 반사 법칙을 작은 각으로 쓴다. 높이 y에서 법선은 축과 y/r만큼 기울어 있어
// 들어온 기울기 u = dy/dx인 광선은 −x 쪽으로 단위 거리마다 u − 2y/R만큼 오르내리며 나간다(오목 R = r, 볼록 R = −r, 평면 R = ∞).
// 광선마다 반사점 hit와 반사 방향 dir(단위 벡터)을 돌려준다.
export function mirrorRays(p, h, r, kind, A, n = 7) {
  const out = [], inv = kind === 'plane' ? 0 : kind === 'concave' ? 1 / r : -1 / r;
  for (let j = 0; j < n; j++) {
    const y = -A + 2 * A * j / (n - 1), u = (y - h) / p, v = u - 2 * y * inv, L = Math.hypot(1, v);
    out.push({ hit: [0, y], dir: [-1 / L, v / L], from: [-p, h] });
  }
  return out;
}
// 얇은 렌즈. 물체 끝 (−p, h)에서 렌즈 면 높이 −A…A로 가는 광선 n개. 렌즈를 지나며 기울기가 y/f만큼 줄어든다(얇은 렌즈의 꺾임 규칙).
// block이면 위쪽 절반(y > 0)에 닿는 광선은 가려져 렌즈를 지나지 못한다(blocked = true).
export function lensRays(p, h, f, A, n = 7, block = false) {
  const out = [];
  for (let j = 0; j < n; j++) {
    const y = -A + 2 * A * j / (n - 1), u = (y - h) / p, u2 = u - y / f, L = Math.hypot(1, u2);
    out.push({ hit: [0, y], dir: [1 / L, u2 / L], from: [-p, h], blocked: block && y > 1e-9 });
  }
  return out;
}
// 광선(또는 그 연장선)이 세로면 x = X를 지나는 높이
export const heightsAt = (rays, X) => rays.filter(q => !q.blocked && Math.abs(q.dir[0]) > 1e-12).map(q => q.hit[1] + (X - q.hit[0]) * q.dir[1] / q.dir[0]);
// 세로면 x = X에서 광선 높이의 퍼짐(가장 높은 것 − 가장 낮은 것)
export function spreadAt(rays, X) { const ys = heightsAt(rays, X); return ys.length ? Math.max(...ys) - Math.min(...ys) : NaN; }
// 광선 높이의 분산이 가장 작은 X(광선이 가장 잘 모이는 면). 모든 광선이 나란하면 Infinity.
export function bestFocus(rays) {
  const R = rays.filter(q => !q.blocked && Math.abs(q.dir[0]) > 1e-12), a = R.map(q => q.hit[1] - q.hit[0] * q.dir[1] / q.dir[0]), b = R.map(q => q.dir[1] / q.dir[0]);
  const n = R.length, ma = a.reduce((s, v) => s + v, 0) / n, mb = b.reduce((s, v) => s + v, 0) / n;
  let cov = 0, vb = 0;
  for (let j = 0; j < n; j++) { cov += (a[j] - ma) * (b[j] - mb); vb += (b[j] - mb) ** 2; }
  return vb < 1e-18 ? Infinity : -cov / vb;
}
