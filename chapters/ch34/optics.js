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
