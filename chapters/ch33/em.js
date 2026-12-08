// 33장 시뮬레이션 계산. 교재 식 33.1.1–33.1.5 (전자기파), 33.4.1–33.4.3 (편광판), 33.5.2 (스넬의 법칙), 33.6.2 (임계각).
export const C = 3.0e8;   // m/s, 진공에서 빛의 속력 (교재 33.1, 3.0 × 10⁸ m/s)
// 교재 표 33.5.1의 굴절률
export const MEDIA = { air: { name: '공기', n: 1.00029 }, water: { name: '물', n: 1.33 }, crown: { name: '크라운 유리', n: 1.52 }, diamond: { name: '다이아몬드', n: 2.42 }, unknown: { name: '미지 물질', n: 1.61, hide: true } };

const RAD = Math.PI / 180;

// 파장 λ(m)인 전자기파의 진동수 f = c/λ, 각파수 k = 2π/λ, 각진동수 ω = 2πf
export const frequency = lambda => C / lambda;
// (33.1.1), (33.1.2) 위치 x(m), 시각 t(s)에서 E = E_m sin(kx − ωt), B = B_m sin(kx − ωt), B_m = E_m/c (33.1.5)
export function fields(Em, lambda, x, t) {
  const k = 2 * Math.PI / lambda, w = 2 * Math.PI * frequency(lambda), ph = Math.sin(k * x - w * t);
  return { E: Em * ph, B: Em / C * ph };
}

// 송신 안테나. 안테나 전하는 진동수 f로 흔들리고 학생이 도중에 f를 바꿔도 위상이 이어지게 구간 [{ t0, f, ph0 }]으로 둔다(시각 s, f Hz).
// 안테나가 시각 τ에 내보낸 장은 E/E_m = −sin(위상)이고 흔들기 전(τ < 0)에는 0이다. 한 가지 진동수로만 흔들면 x에서 E/E_m = sin(kx − ωt) (33.1.1)가 된다.
export function antenna(f) { return { segs: [{ t0: 0, f, ph0: 0 }] }; }
export function phaseAt(ant, tau) {
  let s = ant.segs[0];
  for (const q of ant.segs) if (q.t0 <= tau) s = q;
  return s.ph0 + 2 * Math.PI * s.f * (tau - s.t0);
}
export function retune(ant, t, f) {
  const last = ant.segs[ant.segs.length - 1];
  if (last.t0 >= t) { last.f = f; return; }
  ant.segs.push({ t0: t, f, ph0: phaseAt(ant, t) });
}
export const emitted = (ant, tau) => (tau < 0 ? 0 : -Math.sin(phaseAt(ant, tau)));
// 안테나에서 x(m) 떨어진 점의 시각 t(s) 전기장 E/E_m. 장은 안테나의 상태를 x/c 늦게 옮긴다.
export const fieldAt = (ant, x, t) => emitted(ant, t - x / C);
// 문턱 thr를 처음 넘는 시각을 앞뒤 두 표본 (t0, v0), (t1, v1) 사이에서 직선으로 끼워 구한다. 넘지 않으면 null.
export function crossing(t0, v0, t1, v1, thr) {
  if (!(v0 < thr && v1 >= thr)) return null;
  return t0 + (t1 - t0) * (thr - v0) / (v1 - v0);
}

// (33.4.3) I = I_0 cos²θ. θ는 도.
export const cosSquared = (I0, thetaDeg) => { const c = Math.cos(thetaDeg * RAD); return Math.abs(c) < 1e-12 ? 0 : I0 * c * c; };
// (33.4.1) 편광되지 않은 빛은 I = I_0/2
export const oneHalf = I0 => I0 / 2;
// 두 편광 방향(수직에서 잰 각, 도) 사이 각을 0–90°로
export function between(a, b) {
  let d = Math.abs(a - b) % 180;
  return d > 90 ? 180 - d : d;
}
// 편광판 두 장. 들어오는 빛 세기 I0, 편광되지 않았으면 unpol = true, 아니면 수직 편광. th1, th2는 판의 편광 방향(수직에서 잰 각, 도).
export function twoSheets(I0, unpol, th1, th2) {
  const I1 = unpol ? oneHalf(I0) : cosSquared(I0, between(0, th1));
  const theta = between(th1, th2);
  return { I1, theta, I2: cosSquared(I1, theta) };
}

// 편광판 여러 장을 차례로 지난 세기. angles는 판의 편광 방향(수직에서 잰 각, 도)을 빛이 지나는 순서대로 둔 것이다.
// 처음 판은 편광되지 않은 빛이면 1/2 규칙(33.4.1), 수직으로 편광된 빛이면 코사인 제곱 규칙(33.4.3), 그다음 판들은 코사인 제곱 규칙.
// 돌려주는 배열의 j번째 값은 j번째 판을 지난 세기다.
export function throughSheets(I0, unpol, angles) {
  const out = [];
  let I = I0, pol = unpol ? null : 0;
  for (const a of angles) { I = pol === null ? oneHalf(I) : cosSquared(I, between(pol, a)); pol = a; out.push(I); }
  return out;
}

// (33.5.2) n_2 sin θ_2 = n_1 sin θ_1. 굴절 광선이 없으면(전반사) null. 각은 도.
export function refractAngle(n1, n2, th1) {
  const s = n1 * Math.sin(th1 * RAD) / n2;
  return s > 1 + 1e-12 ? null : Math.asin(Math.min(1, s)) / RAD;
}
// (33.6.2) θ_c = sin⁻¹(n_2/n_1). n_2 ≥ n_1이면 임계각이 없다(null).
export const criticalAngle = (n1, n2) => (n2 < n1 ? Math.asin(n2 / n1) / RAD : null);

// 유효숫자 3자리 글(KaTeX). 절댓값이 10⁴ 이상이거나 10⁻² 미만이면 지수 표기.
export function sig(x) {
  if (x === 0 || Math.abs(x) < 1e-300) return '0';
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
