// 18장 시뮬레이션 계산. 교재 식 18.4.3, 18.4.5 (열의 흡수), 18.5.2–18.5.3 (기체가 하는 일, 열역학 제1법칙).

// 얼음과 물. 비열은 표 18.4.1, 녹는 열은 (18.4.7), 물이 끓는 온도는 표 18.4.2(373 K)다.
export const C_ICE = 2220, C_WATER = 4187, L_F = 333e3, T_MELT = 0, T_BOIL = 100;   // J/(kg·K), J/kg, °C
// 온도 Ti(°C, 0 이하)인 얼음 m(kg)을 100 °C 물로 만드는 세 단계의 열(J). 얼음 데우기, 녹이기(18.4.5), 물 데우기(18.4.3).
export const heatSteps = (m, Ti) => [C_ICE * m * (T_MELT - Ti), L_F * m, C_WATER * m * (T_BOIL - T_MELT)];
export const heatTotal = (m, Ti) => heatSteps(m, Ti).reduce((a, b) => a + b, 0);
// 열 Q(J)를 받은 뒤의 온도 T(°C)와 녹은 질량 melt(kg). 상이 바뀌는 동안에는 온도가 그대로다.
export function heatState(Q, m, Ti) {
  const [Q1, Q2, Q3] = heatSteps(m, Ti);
  if (Q <= Q1) return { T: Ti + Q / (C_ICE * m), melt: 0 };
  if (Q <= Q1 + Q2) return { T: T_MELT, melt: (Q - Q1) / L_F };
  return { T: T_MELT + Math.min(Q - Q1 - Q2, Q3) / (C_WATER * m), melt: m };
}

// 실린더 속 단원자 이상기체. E_int = (3/2)nRT (19.7.2)와 pV = nRT (19.2.1)에서 E_int = (3/2)pV다.
// 압력은 kPa, 부피는 L로 쓰면 pV가 곧 J이다.
export const eint = (p, V) => 1.5 * p * V;
// 경로 한 토막. 'line'은 p-V 도표의 곧은 선, 'curve'는 pV^k가 일정한 곡선이다.
// 기체가 하는 일 W = ∫p dV (18.5.2)는 경로 아래 넓이이고, 열은 제1법칙 (18.5.3)에서 Q = ΔE_int + W다.
export function segAt(seg, u) {
  const [V0, p0] = seg.from, [V1, p1] = seg.to, V = V0 + (V1 - V0) * u;
  if (seg.type === 'curve') {
    const p = p0 * (V0 / V) ** seg.k;
    return { V, p, W: (p * V - p0 * V0) / (1 - seg.k) };
  }
  const p = p0 + (p1 - p0) * u;
  return { V, p, W: (p0 + p) / 2 * (V - V0) };
}
// 교재 그림 18.5.2의 상태와 경로. [V(L), p(kPa)]
export const ST = { i: [1, 300], a: [4, 300], f: [4, 100], c: [1, 100] };
const K_CURVE = Math.log(ST.i[1] / ST.f[1]) / Math.log(ST.f[0] / ST.i[0]);   // i와 f를 지나는 곡선 pV^k = 일정
const line = (from, to) => ({ type: 'line', from, to }), curve = (from, to) => ({ type: 'curve', from, to, k: K_CURVE });
export const PATHS = {
  curve: [curve(ST.i, ST.f)],                                        // (a) 압력이 줄며 팽창
  iaf: [line(ST.i, ST.a), line(ST.a, ST.f)],                         // (b) 등압 팽창 뒤 등적
  icf: [line(ST.i, ST.c), line(ST.c, ST.f)],                         // (c) 등적 뒤 등압 팽창
  back: [curve(ST.f, ST.i)],                                         // (e) f에서 i로 압축
  cycle: [line(ST.i, ST.a), line(ST.a, ST.f), line(ST.f, ST.c), line(ST.c, ST.i)],   // (f) 시계 방향 순환
};
// 경로를 따라 s(0–1)만큼 간 상태와 그때까지의 W, Q, ΔE_int. 토막마다 p-V 도표 위 길이(V는 5 L, p는 400 kPa를 1로 본 길이)에 비례해 시간을 쓴다.
export const segLength = seg => Math.hypot((seg.to[0] - seg.from[0]) / 5, (seg.to[1] - seg.from[1]) / 400);
export function along(path, s) {
  const L = path.map(segLength), total = L.reduce((a, b) => a + b, 0);
  let left = Math.max(0, Math.min(1, s)) * total, W = 0, i = 0;
  for (; i < path.length - 1 && left > L[i]; i++) { W += segAt(path[i], 1).W; left -= L[i]; }
  const q = segAt(path[i], L[i] ? Math.min(1, left / L[i]) : 1), [Vi, pi] = path[0].from;
  W += q.W;
  const dE = eint(q.p, q.V) - eint(pi, Vi);
  return { V: q.V, p: q.p, W, dE, Q: dE + W, seg: i };
}
// 꺾은선 경로(직접 그린 경로)의 일. 꼭짓점 사이를 곧은 선으로 보고 사다리꼴 넓이를 더한다.
export const polyWork = pts => pts.slice(1).reduce((W, [V, p], j) => W + (pts[j][1] + p) / 2 * (V - pts[j][0]), 0);
