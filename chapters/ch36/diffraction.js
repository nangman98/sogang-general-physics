// 36장 회절 계산(DOM 없음). 길이는 같은 단위로 넣는다(시뮬레이션은 µm, nm, mm를 맞춰 넣는다). 각은 rad. 세기는 중앙 극대를 1로 둔다.

const asin = s => (Math.abs(s) <= 1 ? Math.asin(s) : null);
const sinc2 = x => (Math.abs(x) < 1e-9 ? 1 : (Math.sin(x) / x) ** 2);

// 단일 슬릿. 극소 a sin θ = mλ (36.1.3), α = (πa/λ) sin θ (36.2.3), I/I_m = (sin α/α)² (36.2.2)
export const slitMin = (m, a, lam) => asin(m * lam / a);
export const alpha = (a, lam, th) => Math.PI * a / lam * Math.sin(th);
export const singleI = (a, lam, th) => sinc2(alpha(a, lam, th));

// 원형 구멍. 첫 극소 sin θ = 1.22 λ/d (36.3.1), 레일리 기준 θ_R = 1.22 λ/d (36.3.3)
export const circleMin = (lam, d) => asin(1.22 * lam / d);
export const rayleigh = (lam, d) => 1.22 * lam / d;
// 1차 베셀 함수 J1(x) = (1/π)∫₀^π cos(τ − x sin τ) dτ. 심프슨 200칸
export function J1(x) {
  const n = 200, hh = Math.PI / n;
  let s = 0;
  for (let i = 0; i <= n; i++) { const tau = i * hh, f = Math.cos(tau - x * Math.sin(tau)); s += (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * f; }
  return s * hh / 3 / Math.PI;
}
// 원형 구멍 회절무늬 세기 [2 J1(x)/x]², x = (πd/λ) sin θ (에어리 무늬)
export const airy = x => (Math.abs(x) < 1e-9 ? 1 : (2 * J1(x) / x) ** 2);
export const airyI = (d, lam, th) => airy(Math.PI * d / lam * Math.sin(th));

// 이중 슬릿 회절. β = (πd/λ) sin θ (36.4.2), I/I_m = cos²β (sin α/α)² (36.4.1)
export const beta = (d, lam, th) => Math.PI * d / lam * Math.sin(th);
export const doubleI = (d, a, lam, th) => Math.cos(beta(d, lam, th)) ** 2 * singleI(a, lam, th);
// 중앙 포락선(|a sin θ| < λ) 안의 밝은 무늬 수. d sin θ = mλ인 m 가운데 |m| < d/a인 것(포락선 극소와 겹친 무늬는 사라진다)
export const brightInEnvelope = (d, a) => 2 * Math.ceil(d / a - 1e-9) - 1;

// 회절 격자. 선 d sin θ = mλ (36.5.1), 반폭 Δθ_hw = λ/(N d cos θ) (36.5.4)
export const lineAngle = (m, d, lam) => asin(m * lam / d);
export const halfWidth = (N, d, lam, th) => lam / (N * d * Math.cos(th));
// 아주 좁은 슬릿 N개의 세기 [sin(Nβ)/(N sin β)]². 선에서 1
export function gratingI(N, d, lam, th) {
  const b = beta(d, lam, th), s = Math.sin(b);
  if (Math.abs(s) < 1e-9) return 1;
  return (Math.sin(N * b) / (N * s)) ** 2;
}

// ── 위상자 합(2026-12-08 다시 만듦). 시뮬레이션의 세기는 위 닫힌 식이 아니라 점 파원 위상자를 하나씩 더해 구한다(교재 36.2의 위상자 방법).
// 점 파원 자리 ys(슬릿 방향 좌표, λ와 같은 단위)에서 각 th로 가는 빛의 위상은 φ_j = 2π y_j sin θ/λ다. 파원마다 진폭 1/n.
export const slitSources = (a, n, c = 0) => Array.from({ length: n }, (_, j) => c + (j + 0.5) * a / n - a / 2);
export const doubleSources = (d, a, n) => [...slitSources(a, n, -d / 2), ...slitSources(a, n, d / 2)];
export const gratingSources = (N, d) => Array.from({ length: N }, (_, j) => (j - (N - 1) / 2) * d);
export function phasorSum(ys, lam, th) {
  const s = 2 * Math.PI * Math.sin(th) / lam, n = ys.length;
  let re = 0, im = 0;
  for (const y of ys) { re += Math.cos(s * y); im += Math.sin(s * y); }
  re /= n; im /= n;
  return { re, im, I: re * re + im * im };
}
// 위상자 사슬. 첫 파원부터 차례로 더한 끝점들(첫 점 (0, 0), 진폭 1/n씩, 첫 위상자를 오른쪽으로 둔다)
export function phasorChain(ys, lam, th) {
  const s = 2 * Math.PI * Math.sin(th) / lam, n = ys.length, out = [[0, 0]];
  let x = 0, y = 0;
  for (const yj of ys) { const p = s * (yj - ys[0]); x += Math.cos(p) / n; y += Math.sin(p) / n; out.push([x, y]); }
  return out;
}
// 함수 f의 [lo, hi] 안 극대(n칸 표본 뒤 황금 분할로 다듬음). 값이 floor 이하인 것은 뺀다. [[x, f(x)], …]
export function peaks(f, lo, hi, n = 2000, floor = 1e-4) {
  const out = [], h = (hi - lo) / n, v = Array.from({ length: n + 1 }, (_, i) => f(lo + i * h));
  for (let i = 1; i < n; i++) if (v[i] >= v[i - 1] && v[i] > v[i + 1] && v[i] > floor) {
    let a = lo + (i - 1) * h, b = lo + (i + 1) * h;
    for (let k = 0; k < 40; k++) { const m1 = b - 0.618 * (b - a), m2 = a + 0.618 * (b - a); if (f(m1) < f(m2)) a = m1; else b = m2; }
    const x = (a + b) / 2; out.push([x, f(x)]);
  }
  return out;
}
// 두 봉우리 사이 골의 깊이 1 − (골 바닥)/(낮은 봉우리). 봉우리가 하나로 합쳐졌으면 0. f는 [lo, hi]에서 두 봉우리를 품은 세기
export function dip(f, lo, hi, n = 1200) {
  const p = peaks(f, lo, hi, n, 0).sort((x, y) => y[1] - x[1]).slice(0, 2).sort((x, y) => x[0] - y[0]);
  if (p.length < 2) return 0;
  let m = Infinity; const h = (p[1][0] - p[0][0]) / 400;
  for (let i = 0; i <= 400; i++) m = Math.min(m, f(p[0][0] + i * h));
  return Math.max(0, 1 - m / Math.min(p[0][1], p[1][1]));
}
// 두 점 광원(각간격 sep)의 에어리 무늬를 더한 단면 세기와 그 골 깊이. 각은 두 상 가운데에서 잰다.
export const pairI = (sep, d, lam) => phi => airyI(d, lam, phi + sep / 2) + airyI(d, lam, phi - sep / 2);
export function pairDip(sep, d, lam) {
  const w = sep / 2 + 0.6 * rayleigh(lam, d);
  return dip(pairI(sep, d, lam), -w, w, 600);
}
// 격자 분광기. 두 선 광원 lams(nm)의 m차 선 자리(°), 두 선을 가르는 데 드는 슬릿 수 기준 N = λ̄/(mΔλ)
// (두 선의 각 간격 Δθ가 반폭 Δθ_hw = λ/(N d cos θ) (36.5.4)와 같아지는 N. 각 간격은 36.5.1을 λ로 미분한 Δθ = mΔλ/(d cos θ))
export const SOURCES = {
  Hg: { name: '수은 노랑 두 선', lams: [577.0, 579.1] },
  Na: { name: '나트륨 두 선', lams: [589.0, 589.6] },
  HD: { name: '수소·중수소 붉은 선', lams: [656.1, 656.3] },
};
export const needN = (lams, m) => (lams[0] + lams[1]) / 2 / (m * Math.abs(lams[1] - lams[0]));
export function spectrumLines(dnm, lams) {
  const out = [];
  for (let m = -Math.floor(dnm / lams[0]); m <= Math.floor(dnm / lams[0]); m++) {
    if (m === 0) continue;
    const t = lams.map(l => lineAngle(m, dnm, l));
    if (t.every(v => v !== null)) out.push({ m, deg: t.map(v => v * 180 / Math.PI) });
  }
  return out;
}
